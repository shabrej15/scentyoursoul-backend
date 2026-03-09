const PDFDocument = require("pdfkit");
const path = require("path");
const pool = require("../db");

exports.generateInvoiceLive = async (req, res) => {
  try {
    const { orderId } = req.params;

    // ================= FETCH ORDER =================
    const [orderRows] = await pool.query(
      "SELECT * FROM orders WHERE order_id = ?",
      [orderId]
    );

    if (!orderRows.length) {
      return res.status(404).send("Order not found");
    }

    const order = orderRows[0];

    const [items] = await pool.query(
      "SELECT name, price, quantity, sku, collection FROM order_items WHERE order_id = ?",
      [orderId]
    );

    // ================= CREATE PDF =================
    const doc = new PDFDocument({
      size: "A4",
      margin: 50
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename=Invoice-${orderId}.pdf`
    );

    doc.pipe(res);

    // ================= LOAD FONTS =================
    const regularFont = path.join(__dirname, "../fonts/NotoSans-Regular.ttf");
    const boldFont = path.join(__dirname, "../fonts/NotoSans-Bold.ttf");

    doc.registerFont("regular", regularFont);
    doc.registerFont("bold", boldFont);

    // ================= HEADER =================

    doc.font("bold").fontSize(22).text("Scent Your Soul", {
      align: "center"
    });

    doc.moveDown(0.3);

    doc.font("regular").fontSize(11)
      .text("Shop No. 1, Ashirwad Complex, Sector 104, Noida - 201301", { align: "center" })
      .text("Gautam Budh Nagar, Uttar Pradesh (India)", { align: "center" })
      .text(`GST: ${order.gst_no || "09AXOPA3498K2ZS"}`, { align: "center" });

    doc.moveDown(0.7);

    doc.moveTo(50, doc.y)
       .lineTo(545, doc.y)
       .lineWidth(1)
       .stroke();

    doc.moveDown(1);

    // ================= ORDER DETAILS =================

    doc.font("bold").text("Order ID: ", { continued: true });
    doc.font("regular").text(order.order_id);

    doc.font("bold").text("Date: ", { continued: true });
    doc.font("regular").text(order.order_date || "-");

    doc.font("bold").text("Time: ", { continued: true });
    doc.font("regular").text(order.created_time || "-");

    doc.font("bold").text("Customer: ", { continued: true });
    doc.font("regular").text(order.customer_name || "-");

    doc.font("bold").text("Phone: ", { continued: true });
    doc.font("regular").text(order.customer_phone || "-");

    doc.moveDown(1.5);

    // ================= TABLE =================

    const tableLeft = 50;
    const tableWidth = 495;
    const rowHeight = 28;

    const colWidths = [240, 95, 35, 60, 70];
    const headers = ["Product", "SKU", "Qty", "Price", "Total"];

    let tableTop = doc.y;

    doc.rect(tableLeft, tableTop, tableWidth, rowHeight)
       .fillAndStroke("#eeeeee", "black");

    doc.fillColor("black");
    doc.font("bold").fontSize(11);

    let colX = [];
    let x = tableLeft;

    colWidths.forEach(w => {
      colX.push(x);
      x += w;
    });

    headers.forEach((header, i) => {
      doc.text(
        header,
        colX[i] + 6,
        tableTop + 9,
        { width: colWidths[i] - 12, lineBreak: false }
      );
    });

    let y = tableTop + rowHeight;

    doc.font("regular").fontSize(11);

    items.forEach(item => {

      const price = Number(item.price);
      const qty = Number(item.quantity);
      const total = price * qty;

      doc.rect(tableLeft, y, tableWidth, rowHeight).stroke();

      const rowData = [
        `${item.name}${item.collection ? " | " + item.collection : ""}`,
        item.sku || "-",
        qty.toString(),
        `₹${price.toFixed(2)}`,
        `₹${total.toFixed(2)}`
      ];

      rowData.forEach((val, i) => {
        doc.text(
          val,
          colX[i] + 6,
          y + 8,
          { width: colWidths[i] - 12, lineBreak: false }
        );
      });

      y += rowHeight;
    });

    colX.slice(1).forEach(xPos => {
      doc.moveTo(xPos, tableTop)
         .lineTo(xPos, y)
         .stroke();
    });

    // ================= SUMMARY =================

    doc.moveDown(1);

    const subtotal = items.reduce(
      (sum, p) => sum + Number(p.price) * Number(p.quantity),
      0
    );

    const discount = Number(order.discount) || 0;
    const finalTotal = subtotal - discount;

    const gstAmount = (finalTotal * 18) / 118;
    const taxableValue = finalTotal - gstAmount;

    const summaryRightEdge = tableLeft + tableWidth;

    const labelWidth = 150;
    const valueWidth = 50;

    function drawSummary(label, value, bold = false) {

      const currentY = doc.y;

      doc.font(bold ? "bold" : "regular");

      doc.text(
        label,
        summaryRightEdge - labelWidth - valueWidth,
        currentY,
        { width: labelWidth, align: "right" }
      );

      doc.text(
        `₹${value}`,
        summaryRightEdge - valueWidth,
        currentY,
        { width: valueWidth, align: "right" }
      );

      doc.moveDown(0.2);
    }

    drawSummary("Subtotal:", subtotal.toFixed(2));
    drawSummary("Discount:", discount.toFixed(2));
    drawSummary("Taxable Value:", taxableValue.toFixed(2));
    drawSummary("Grand Total:", finalTotal.toFixed(2), true);
    drawSummary("Including GST (18%):", gstAmount.toFixed(2));

    doc.end();

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to generate invoice");
  }
};