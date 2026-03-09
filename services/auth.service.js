const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const pool = require("../db");

// Called once at startup to seed admin if users table is empty
async function seedAdmin() {
  const [rows] = await pool.query("SELECT COUNT(*) as cnt FROM users");
  if (rows[0].cnt === 0) {
    const hash = await bcrypt.hash("Marham@#123", 10);
    await pool.query(
      "INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [
        uuidv4(),
        "Admin",
        process.env.ADMIN_EMAIL || "admin@scentyoursoul.in",
        hash,
        "admin",
      ]
    );
    console.log("Admin user seeded");
  }
}

async function login(email, password) {
  const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [
    email,
  ]);
  const user = rows[0];
  if (!user) return { error: "Invalid credentials" };

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return { error: "Invalid credentials" };

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

async function getUserFromToken(decoded) {
  const [rows] = await pool.query(
    "SELECT id, name, email, role FROM users WHERE id = ?",
    [decoded.id]
  );
  return rows[0] || null;
}

module.exports = { seedAdmin, login, getUserFromToken };
