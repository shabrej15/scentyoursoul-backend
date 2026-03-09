const pool = require("../db");
const customersService = require("./customers.service");
const productsService = require("./products.service");

/* ---------------- STATUS DERIVATION ---------------- */

function deriveStatus(paymentMode) {
  if (paymentMode === "Credit") return "Credit";
  if (paymentMode === "Partial") return "Partial";
  return "Paid";
}

/* ---------- HELPER: attach items to orders ---------- */

async function attachItems(orders) {
  if (orders.length === 0) return orders;

  const orderIds = orders.map((o) => o.orderId);
  const [items] = await pool.query(
    "SELECT order_id AS orderId, product_id AS id, name, sku, collection, price, quantity FROM order_items WHERE order_id IN (?)",
    [orderIds]
  );

  const itemMap = {};
  for (const item of items) {
    if (!itemMap[item.orderId]) itemMap[item.orderId] = [];
    const { orderId: _, ...rest } = item;
    itemMap[item.orderId].push(rest);
  }

  return orders.map((o) => ({
    ...o,
    products: itemMap[o.orderId] || [],
  }));
}

/* ---------------- CRUD ---------------- */

async function getAll() {
  const [rows] = await pool.query(
    `SELECT id, order_id AS orderId, customer_name AS customerName, customer_phone AS customerPhone,
      customer_email AS customerEmail, customer_type AS customerType, payment_mode AS paymentMode,
      paid_amount AS paidAmount, remaining_amount AS remainingAmount, subtotal, discount,
      final_total AS finalTotal, status, remark, order_date AS orderDate, created_time AS createdTime
    FROM orders WHERE deleted_at IS NULL`
  );
  return await attachItems(rows);
}

async function getRecycleBin() {
  const [rows] = await pool.query(
    `SELECT id, order_id AS orderId, customer_name AS customerName, customer_phone AS customerPhone,
      customer_email AS customerEmail, customer_type AS customerType, payment_mode AS paymentMode,
      paid_amount AS paidAmount, remaining_amount AS remainingAmount, subtotal, discount,
      final_total AS finalTotal, status, remark, order_date AS orderDate, created_time AS createdTime,
      deleted_at AS deletedAt
    FROM orders WHERE deleted_at IS NOT NULL`
  );
  return await attachItems(rows);
}

async function getByOrderId(orderId) {
  const [rows] = await pool.query(
    `SELECT id, order_id AS orderId, customer_name AS customerName, customer_phone AS customerPhone,
      customer_email AS customerEmail, customer_type AS customerType, payment_mode AS paymentMode,
      paid_amount AS paidAmount, remaining_amount AS remainingAmount, subtotal, discount,
      final_total AS finalTotal, status, remark, order_date AS orderDate, created_time AS createdTime
    FROM orders WHERE order_id = ? AND deleted_at IS NULL`,
    [orderId]
  );
  if (rows.length === 0) return null;
  const result = await attachItems(rows);
  return result[0];
}

async function addOrder(order) {
  const id = Date.now();
  const status = deriveStatus(order.paymentMode);

  await pool.query(
    `INSERT INTO orders (id, order_id, customer_name, customer_phone, customer_email, customer_type,
      payment_mode, paid_amount, remaining_amount, subtotal, discount, final_total, status, remark,
      order_date, created_time)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      order.orderId,
      order.customerName,
      order.customerPhone,
      order.customerEmail || "",
      order.customerType || "",
      order.paymentMode,
      order.paidAmount || 0,
      order.remainingAmount || 0,
      order.subtotal || 0,
      order.discount || 0,
      order.finalTotal || 0,
      status,
      order.remark || "",
      order.orderDate,
      order.createdTime,
    ]
  );

  // Insert order items
  if (Array.isArray(order.products)) {
    for (const p of order.products) {
      await pool.query(
        "INSERT INTO order_items (order_id, product_id, name, sku, collection, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [order.orderId, p.id, p.name, p.sku || "", p.collection || "", p.price || 0, p.quantity]
      );
    }
  }

  // Side-effect: upsert customer
  if (order.customerPhone) {
    await customersService.upsertCustomer({
      name: order.customerName,
      phone: order.customerPhone,
      email: order.customerEmail || "",
    });
  }

  // Side-effect: adjust stock for each product
  if (Array.isArray(order.products)) {
    for (const product of order.products) {
      if (product.id && product.quantity) {
        await productsService.adjustStock(product.id, -Number(product.quantity));
      }
    }
  }

  return { id, ...order, status };
}

async function updateOrder(orderId, updatedData) {
  const existing = await getByOrderId(orderId);
  if (!existing) return null;

  const merged = { ...existing, ...updatedData };
  const status = updatedData.paymentMode
    ? deriveStatus(updatedData.paymentMode)
    : existing.status;

  await pool.query(
    `UPDATE orders SET customer_name=?, customer_phone=?, customer_email=?, customer_type=?,
      payment_mode=?, paid_amount=?, remaining_amount=?, subtotal=?, discount=?, final_total=?,
      status=?, remark=?, order_date=?, created_time=?
    WHERE order_id=? AND deleted_at IS NULL`,
    [
      merged.customerName,
      merged.customerPhone,
      merged.customerEmail,
      merged.customerType,
      merged.paymentMode,
      merged.paidAmount,
      merged.remainingAmount,
      merged.subtotal,
      merged.discount,
      merged.finalTotal,
      status,
      merged.remark,
      merged.orderDate,
      merged.createdTime,
      orderId,
    ]
  );

  // If products array was updated, replace order items
  if (Array.isArray(updatedData.products)) {
    await pool.query("DELETE FROM order_items WHERE order_id = ?", [orderId]);
    for (const p of updatedData.products) {
      await pool.query(
        "INSERT INTO order_items (order_id, product_id, name, sku, collection, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [orderId, p.id, p.name, p.sku || "", p.collection || "", p.price || 0, p.quantity]
      );
    }
  }

  return { ...merged, status };
}

async function deleteOrder(orderId) {
  const order = await getByOrderId(orderId);
  if (!order) return null;

  await pool.query("UPDATE orders SET deleted_at = NOW() WHERE order_id = ?", [
    orderId,
  ]);
  return order;
}

async function restoreOrder(orderId) {
  const [rows] = await pool.query(
    "SELECT order_id AS orderId FROM orders WHERE order_id = ? AND deleted_at IS NOT NULL",
    [orderId]
  );
  if (rows.length === 0) return null;

  await pool.query("UPDATE orders SET deleted_at = NULL WHERE order_id = ?", [
    orderId,
  ]);

  // Return full order with items
  const [restored] = await pool.query(
    `SELECT id, order_id AS orderId, customer_name AS customerName, customer_phone AS customerPhone,
      customer_email AS customerEmail, customer_type AS customerType, payment_mode AS paymentMode,
      paid_amount AS paidAmount, remaining_amount AS remainingAmount, subtotal, discount,
      final_total AS finalTotal, status, remark, order_date AS orderDate, created_time AS createdTime
    FROM orders WHERE order_id = ?`,
    [orderId]
  );
  const result = await attachItems(restored);
  return result[0];
}

async function deleteOrderPermanently(orderId) {
  await pool.query("DELETE FROM order_items WHERE order_id = ?", [orderId]);
  await pool.query("DELETE FROM orders WHERE order_id = ? AND deleted_at IS NOT NULL", [orderId]);
  return true;
}

module.exports = {
  getAll,
  getRecycleBin,
  getByOrderId,
  addOrder,
  updateOrder,
  deleteOrder,
  restoreOrder,
  deleteOrderPermanently,
};
