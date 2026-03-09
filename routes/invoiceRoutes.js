const express = require("express");
const router = express.Router();
const { generateInvoiceLive } = require("../controllers/invoiceController");

// 🔥 Live invoice URL
router.get("/:orderId", generateInvoiceLive);

module.exports = router;