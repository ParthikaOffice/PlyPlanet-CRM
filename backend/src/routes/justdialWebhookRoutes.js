const express = require("express");
const router = express.Router();

const {
  receiveJustdialLead
} = require("../controllers/justdialWebhookController");

const {
  verifyJustdialWebhook
} = require("../middlewares/justdialWebhookAuth");

// No CRM JWT authentication here.
// External provider authentication is handled separately.

router.get("/", verifyJustdialWebhook, receiveJustdialLead);
router.post("/", verifyJustdialWebhook, receiveJustdialLead);

module.exports = router;