const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const pool = require("../db");

async function getAll() {
  const [rows] = await pool.query(
    "SELECT id, name, email, role, created_at as createdAt FROM users WHERE role = 'staff'"
  );
  return rows;
}

async function getById(id) {
  const [rows] = await pool.query(
    "SELECT id, name, email, role, created_at as createdAt FROM users WHERE id = ? AND role = 'staff'",
    [id]
  );
  return rows[0] || null;
}

async function create({ name, email, password }) {
  const emailLower = email.trim().toLowerCase();

  // Check email uniqueness across ALL users
  const [existing] = await pool.query(
    "SELECT id FROM users WHERE email = ?",
    [emailLower]
  );
  if (existing.length > 0) return { error: "Email already in use" };

  const hash = await bcrypt.hash(password, 10);
  const id = uuidv4();

  await pool.query(
    "INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, 'staff')",
    [id, name.trim(), emailLower, hash]
  );

  return { id, name: name.trim(), email: emailLower, role: "staff" };
}

async function update(id, { name, email, password }) {
  // Check staff exists
  const [rows] = await pool.query(
    "SELECT id, email FROM users WHERE id = ? AND role = 'staff'",
    [id]
  );
  if (rows.length === 0) return null;

  // Email uniqueness check if changing
  if (email) {
    const emailLower = email.trim().toLowerCase();
    const [dup] = await pool.query(
      "SELECT id FROM users WHERE email = ? AND id != ?",
      [emailLower, id]
    );
    if (dup.length > 0) return { error: "Email already in use" };

    await pool.query("UPDATE users SET email = ? WHERE id = ?", [
      emailLower,
      id,
    ]);
  }

  if (name) {
    await pool.query("UPDATE users SET name = ? WHERE id = ?", [
      name.trim(),
      id,
    ]);
  }

  if (password) {
    const hash = await bcrypt.hash(password, 10);
    await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [
      hash,
      id,
    ]);
  }

  // Return updated user
  return await getById(id);
}

async function remove(id) {
  const [rows] = await pool.query("SELECT id, name, email, role FROM users WHERE id = ?", [id]);
  const user = rows[0];

  if (!user) return null;
  if (user.role === "admin") return { error: "Cannot delete admin user" };
  if (user.role !== "staff") return null;

  await pool.query("DELETE FROM users WHERE id = ?", [id]);
  return user;
}

module.exports = { getAll, getById, create, update, remove };
