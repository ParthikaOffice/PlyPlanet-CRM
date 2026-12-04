
const crypto = require("crypto");

exports.verifyIndiamartWebhook = (req, res, next) => {
  try {
    const expectedIdentifier =
      process.env.INDIAMART_WEBHOOK_IDENTIFIER;

    if (!expectedIdentifier) {
      console.error(
        "IndiaMART webhook identifier is not configured"
      );

      return res.status(500).json({
        success: false,
        message: "Webhook configuration error"
      });
    }

    const receivedIdentifier = req.params.identifier;

    if (
      !receivedIdentifier ||
      typeof receivedIdentifier !== "string"
    ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized webhook request"
      });
    }

    const expected = Buffer.from(expectedIdentifier);
    const received = Buffer.from(receivedIdentifier);

    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook identifier"
      });
    }

    next();
  } catch (error) {
    console.error(
      "IndiaMART authentication error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Webhook authentication failed"
    });
  }
};
