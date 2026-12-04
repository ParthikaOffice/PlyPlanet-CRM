
const express = require("express");
const router = express.Router();

const {
  receiveIndiamartLead
} = require("../controllers/indiamartWebhookController");

const {
  verifyIndiamartWebhook
} = require("../middlewares/indiamartWebhookAuth");

// IndiaMART sends new enquiries through POST.
router.post(
  "/:identifier",
  verifyIndiamartWebhook,
  receiveIndiamartLead
);

module.exports = router;
