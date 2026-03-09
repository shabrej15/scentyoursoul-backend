const pool = require("../db");

async function getAll() {
  const [rows] = await pool.query("SELECT id, name, phone, email FROM customers");
  return rows;
}

async function getById(customerId) {
  const [rows] = await pool.query(
    "SELECT id, name, phone, email FROM customers WHERE id = ?",
    [customerId]
  );
  return rows[0] || null;
}

async function findByPhone(phone) {
  const [rows] = await pool.query(
    "SELECT id, name, phone, email FROM customers WHERE phone = ?",
    [phone]
  );
  return rows[0] || null;
}

async function upsertCustomer(customer) {
  const existing = await findByPhone(customer.phone);
  if (existing) {
    return { customer: existing, isNew: false };
  }

  // Read and increment counter
  const [metaRows] = await pool.query(
    "SELECT counter FROM customers_meta WHERE id = 1"
  );
  const counter = metaRows[0]?.counter || 1;
  const newId = String(counter).padStart(2, "0");

  const newCustomer = {
    id: newId,
    name: customer.name,
    phone: customer.phone,
    email: customer.email || "",
  };

  await pool.query(
    "INSERT INTO customers (id, name, phone, email) VALUES (?, ?, ?, ?)",
    [newCustomer.id, newCustomer.name, newCustomer.phone, newCustomer.email]
  );

  await pool.query(
    "UPDATE customers_meta SET counter = ? WHERE id = 1",
    [counter + 1]
  );

  return { customer: newCustomer, isNew: true };
}

module.exports = { getAll, getById, findByPhone, upsertCustomer };
