
const { PrismaClient } = require("@prisma/client");
const {
  deletePatternCache
} = require("../config/redisCache");

const prisma = new PrismaClient();

const ORGANIZATION_ID = process.env.JUSTDIAL_ORGANIZATION_ID;

const getValue = (data, keys) => {
  for (const key of keys) {
    const value = data?.[key];

    if (value !== undefined && value !== null && String(value).trim()) {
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

const receiveJustdialLead = async (req, res) => {
  try {
    if (!ORGANIZATION_ID) {
      return res.status(500).json({
        success: false,
        message: "Justdial organization is not configured"
      });
    }

    // Supports both GET query parameters and POST JSON body.
    const payload = {
      ...req.query,
      ...(req.body || {})
    };

    // Flexible field mapping. Confirm aliases against the actual payload.
    const externalLeadId = getValue(payload, [
      "leadid",
      "lead_id",
      "leadId",
      "enquiry_id",
      "enquiryId",
      "id"
    ]);

    const contactName = getValue(payload, [
      "customer_name",
      "customerName",
      "name",
      "contact_name",
      "contactName"
    ]);

    const phone = getValue(payload, [
      "mobile",
      "mobile_no",
      "mobile_number",
      "phone",
      "phone_number",
      "contact"
    ]);

    const email = getValue(payload, [
      "email",
      "email_id",
      "emailId"
    ]);

    const company = getValue(payload, [
      "company",
      "company_name",
      "companyName",
      "business_name"
    ]);

    const category = getValue(payload, [
      "category",
      "category_name",
      "service",
      "service_name"
    ]);

    const city = getValue(payload, [
      "city",
      "location",
      "customer_city"
    ]);

    const message = getValue(payload, [
      "message",
      "requirement",
      "description",
      "query"
    ]);

    if (!contactName && !phone && !email) {
      return res.status(400).json({
        success: false,
        message: "Customer name, phone or email is required"
      });
    }

    // Prevent duplicate enquiries from the same Justdial lead ID.
    if (externalLeadId) {
      const existingLead = await prisma.lead.findFirst({
        where: {
          organizationId: ORGANIZATION_ID,
          source: "JUSTDIAL",
          externalLeadId
        }
      });

      if (existingLead) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "This Justdial enquiry has already been received",
          leadId: existingLead.id
        });
      }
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

    // If no Admin exists, fall back to the organization's Super Admin.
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

    const leadData = {
      organizationId: ORGANIZATION_ID,
      contactName: contactName || "Justdial Enquiry",
      company,
      email,
      phone,
      category: category || "Justdial Enquiry",
      serviceType: "Service Based",
      assignedUser: assignee?.name || null,
      assignedUserId: assignee?.id || null,
      status: "New",
      dealValue: 0,
      source: "JUSTDIAL",
      externalLeadId: externalLeadId || null
    };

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
          description: message || "Lead received from Justdial",
          tags: []
        }
      });

      return { lead, opportunity };
    });

    // Cache invalidation should not undo a successfully created lead.
    try {
      await invalidateLeadCache(ORGANIZATION_ID);
    } catch (cacheError) {
      console.error("Justdial cache invalidation failed:", cacheError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Justdial lead created successfully",
      assignedTo: assignee?.name || null,
      lead: result.lead,
      opportunity: result.opportunity
    });

  } catch (error) {
    // Handles duplicate requests arriving simultaneously.
    if (error.code === "P2002") {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: "This Justdial enquiry has already been processed"
      });
    }

    console.error("Justdial webhook error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to process Justdial enquiry"
    });
  }
};

module.exports = {
  receiveJustdialLead
};
