const express = require("express");
const router = express.Router();
const pool = require("../db");
const PDFDocument = require("pdfkit");

router.get("/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;

    // Fetch order
    const [orders] = await pool.query(
      "SELECT * FROM orders WHERE order_id = ?",
      [orderId]
    );

    if (!orders.length) {
      return res.status(404).send("Invoice not found");
    }

    const order = orders[0];

    const [items] = await pool.query(
      "SELECT * FROM order_items WHERE order_id = ?",
      [order.id]
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename=Invoice-${orderId}.pdf`
    );

    const doc = new PDFDocument();
    doc.pipe(res);

    doc.fontSize(18).text("Scent Your Soul", { align: "center" });
    doc.moveDown();

    doc.fontSize(12).text(`Order ID: ${order.order_id}`);
    doc.text(`Customer: ${order.customer_name}`);
    doc.text(`Phone: ${order.customer_phone}`);
    doc.moveDown();

    items.forEach((item) => {
      doc.text(
        `${item.product_name} | Qty: ${item.quantity} | ₹${item.price}`
      );
    });

    doc.moveDown();
    doc.text(`Total: ₹${order.final_total}`, { align: "right" });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).send("Error generating invoice");
  }
});

module.exports = router;