
const { PrismaClient } = require("@prisma/client");
const {
  deletePatternCache
} = require("../config/redisCache");

const prisma = new PrismaClient();

const ORGANIZATION_ID = process.env.INDIAMART_ORGANIZATION_ID;

const getValue = (data, keys) => {
  for (const key of keys) {
    const value = data?.[key];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim()
    ) {
      return String(value).trim();
    }
  }

  return null;
};

const invalidateLeadCache = async (organizationId) => {
  const patterns = [
    `crm:leads:${organizationId}:*`,
    `crm:opportunities:${organizationId}:*`,
    `crm:bootstrap:${organizationId}:*`,
    `crm:dashboard:${organizationId}:*`
  ];

  await Promise.all(
    patterns.map((pattern) => deletePatternCache(pattern))
  );
};

const receiveIndiamartLead = async (req, res) => {
  try {
    if (!ORGANIZATION_ID) {
      return res.status(500).json({
        success: false,
        message: "IndiaMART organization is not configured"
      });
    }

    /*
      IndiaMART payload may contain:
      req.body.body.RESPONSE
      or req.body.RESPONSE

      Support both formats.
    */
    const payload =
      req.body?.body?.RESPONSE ||
      req.body?.RESPONSE ||
      req.body?.body ||
      req.body ||
      {};

    // IndiaMART unique enquiry ID
    const externalLeadId = getValue(payload, [
      "UNIQUE_QUERY_ID",
      "unique_query_id",
      "QUERY_ID",
      "query_id"
    ]);

    const contactName = getValue(payload, [
      "SENDER_NAME",
      "sender_name",
      "NAME",
      "name"
    ]);

    const phone = getValue(payload, [
      "SENDER_MOBILE",
      "sender_mobile",
      "SENDER_PHONE",
      "sender_phone",
      "MOBILE",
      "mobile"
    ]);

    const email = getValue(payload, [
      "SENDER_EMAIL",
      "sender_email",
      "EMAIL",
      "email"
    ]);

    const company = getValue(payload, [
      "SENDER_COMPANY",
      "sender_company",
      "COMPANY",
      "company"
    ]);

    const category = getValue(payload, [
      "QUERY_PRODUCT_NAME",
      "query_product_name",
      "QUERY_MCAT_NAME",
      "query_mcat_name"
    ]);

    const message = getValue(payload, [
      "QUERY_MESSAGE",
      "query_message",
      "SUBJECT",
      "subject"
    ]);

    const city = getValue(payload, [
      "SENDER_CITY",
      "sender_city"
    ]);

    const state = getValue(payload, [
      "SENDER_STATE",
      "sender_state"
    ]);

    const pincode = getValue(payload, [
      "SENDER_PINCODE",
      "sender_pincode"
    ]);

    const address = getValue(payload, [
      "SENDER_ADDRESS",
      "sender_address"
    ]);

    const queryType = getValue(payload, [
      "QUERY_TYPE",
      "query_type"
    ]);

    const queryTime = getValue(payload, [
      "QUERY_TIME",
      "query_time"
    ]);

    // Require a unique ID so duplicate enquiries can be prevented.
    if (!externalLeadId) {
      return res.status(400).json({
        success: false,
        message: "IndiaMART enquiry ID is missing"
      });
    }

    if (!contactName && !phone && !email) {
      return res.status(400).json({
        success: false,
        message: "Customer name, phone or email is required"
      });
    }

    // Check whether this IndiaMART enquiry was already received.
    const existingLead = await prisma.lead.findFirst({
      where: {
        organizationId: ORGANIZATION_ID,
        source: "INDIAMART",
        externalLeadId
      }
    });

    if (existingLead) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: "This IndiaMART enquiry has already been received",
        leadId: existingLead.id
      });
    }

    // Find an active Admin belonging to this organization.
    let assignee = await prisma.user.findFirst({
      where: {
        organizationId: ORGANIZATION_ID,
        role: "ADMIN",
        status: "Active"
      },
      orderBy: {
        createdAt: "asc"
      }
    });

    // Fall back to Super Admin if no active Admin exists.
    if (!assignee) {
      assignee = await prisma.user.findFirst({
        where: {
          organizationId: ORGANIZATION_ID,
          role: "SUPER_ADMIN",
          status: "Active"
        },
        orderBy: {
          createdAt: "asc"
        }
      });
    }

    // Build opportunity description using available enquiry details.
    const descriptionParts = [
      message,
      city && `City: ${city}`,
      state && `State: ${state}`,
      pincode && `Pincode: ${pincode}`,
      address && `Address: ${address}`,
      queryType && `Query Type: ${queryType}`,
      queryTime && `Query Time: ${queryTime}`
    ].filter(Boolean);

    const leadData = {
      organizationId: ORGANIZATION_ID,
      contactName: contactName || "IndiaMART Enquiry",
      company,
      email,
      phone,
      category: category || "IndiaMART Enquiry",
      serviceType: "Service Based",
      assignedUser: assignee?.name || null,
      assignedUserId: assignee?.id || null,
      status: "New",
      dealValue: 0,
      source: "INDIAMART",
      externalLeadId
    };

    // Create Lead and Opportunity together.
    const result = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: leadData
      });

      const opportunity = await tx.opportunity.create({
        data: {
          organizationId: ORGANIZATION_ID,
          leadId: lead.id,
          customerName: lead.contactName,
          company: lead.company,
          email: lead.email,
          phone: lead.phone,
          dealValue: 0,
          stage: "New",
          assignedSalesperson: assignee?.name || null,
          assignedSalespersonId: assignee?.id || null,
          description:
            descriptionParts.join("\n") ||
            "Lead received from IndiaMART",
          tags: []
        }
      });

      return { lead, opportunity };
    });

    // Invalidate related CRM caches.
    try {
      await invalidateLeadCache(ORGANIZATION_ID);
    } catch (cacheError) {
      console.error(
        "IndiaMART cache invalidation failed:",
        cacheError.message
      );
    }

    // IndiaMART should receive HTTP 200 for successful processing.
    return res.status(200).json({
      success: true,
      duplicate: false,
      message: "IndiaMART lead created successfully",
      assignedTo: assignee?.name || null,
      lead: result.lead,
      opportunity: result.opportunity
    });

  } catch (error) {
    // Handles simultaneous duplicate webhook requests.
    if (error.code === "P2002") {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: "This IndiaMART enquiry has already been processed"
      });
    }

    console.error("IndiaMART webhook error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to process IndiaMART enquiry"
    });
  }
};

module.exports = {
  receiveIndiamartLead
};
