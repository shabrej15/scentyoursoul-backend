/**
 * SYS-CRUM — Admin Seeder
 * Seeds the default admin user if not exists.
 *
 * Usage:  node seed.js
 */

require("dotenv").config();
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const pool = require("./db");

async function seed() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || "admin@scentyoursoul.in";
    const adminPassword = "Marham@#123";

    // Check if admin exists
    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [adminEmail]
    );

    if (existing.length > 0) {
      console.log(`Admin user already exists (${adminEmail}). Skipping.`);
    } else {
      const hash = await bcrypt.hash(adminPassword, 10);
      await pool.query(
        "INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
        [uuidv4(), "Admin", adminEmail, hash, "admin"]
      );
      console.log(`Admin user seeded: ${adminEmail}`);
    }

    console.log("Seed complete.");
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
