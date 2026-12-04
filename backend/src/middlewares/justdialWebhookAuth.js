const crypto = require("crypto");

exports.verifyJustdialWebhook = (req, res, next) => {
  try {
    const expectedToken = process.env.JUSTDIAL_WEBHOOK_TOKEN;

    if (!expectedToken) {
      console.error("Justdial webhook token is not configured");
      return res.status(500).json({
        success: false,
        message: "Webhook configuration error"
      });
    }

    const receivedToken =
      req.headers["x-justdial-token"] ||
      req.query.token;

    if (!receivedToken || typeof receivedToken !== "string") {
      return res.status(401).json({
        success: false,
        message: "Unauthorized webhook request"
      });
    }

    const expected = Buffer.from(expectedToken);
    const received = Buffer.from(receivedToken);

    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook token"
      });
    }

    next();
  } catch (error) {
    console.error("Justdial authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook authentication failed"
    });
  }
};