/**
 * SYS-CRUM — Database Migration
 * Creates all tables. Safe to run multiple times (IF NOT EXISTS).
 *
 * Usage:  node migrate.js
 */

require("dotenv").config();
const pool = require("./db");

const tables = [
  // 1. users
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin','staff') NOT NULL DEFAULT 'staff',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  // 2. products (soft delete via deleted_at)
  `CREATE TABLE IF NOT EXISTS products (
    id BIGINT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    collection VARCHAR(100),
    variant_value VARCHAR(50),
    variant_unit VARCHAR(20),
    sku VARCHAR(100) UNIQUE,
    price DECIMAL(10,2) DEFAULT 0,
    stock INT DEFAULT 0,
    deleted_at TIMESTAMP NULL DEFAULT NULL
  )`,

  // 3. customers
  `CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(255),
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) DEFAULT ''
  )`,

  // 4. customers_meta (single-row counter)
  `CREATE TABLE IF NOT EXISTS customers_meta (
    id INT PRIMARY KEY DEFAULT 1,
    counter INT DEFAULT 1
  )`,

  // 5. orders (soft delete via deleted_at)
  `CREATE TABLE IF NOT EXISTS orders (
    id BIGINT PRIMARY KEY,
    order_id VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(255),
    customer_phone VARCHAR(20),
    customer_email VARCHAR(255),
    customer_type VARCHAR(10),
    payment_mode VARCHAR(20),
    paid_amount DECIMAL(10,2) DEFAULT 0,
    remaining_amount DECIMAL(10,2) DEFAULT 0,
    subtotal DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    final_total DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20),
    remark TEXT,
    order_date VARCHAR(20),
    created_time VARCHAR(20),
    deleted_at TIMESTAMP NULL DEFAULT NULL
  )`,

  // 6. order_items (junction table for order → products)
  `CREATE TABLE IF NOT EXISTS order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id VARCHAR(50) NOT NULL,
    product_id BIGINT,
    name VARCHAR(255),
    sku VARCHAR(100),
    collection VARCHAR(100),
    price DECIMAL(10,2),
    quantity INT,
    INDEX idx_order_id (order_id)
  )`,

  // 7. batches
  `CREATE TABLE IF NOT EXISTS batches (
    id INT PRIMARY KEY AUTO_INCREMENT,
    batch_id VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  // 8. batch_items (junction table for batch → products)
  `CREATE TABLE IF NOT EXISTS batch_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    batch_id VARCHAR(50) NOT NULL,
    product_id BIGINT,
    name VARCHAR(255),
    sku VARCHAR(100),
    added_qty INT,
    INDEX idx_batch_id (batch_id)
  )`,

  // 9. stock_adjustments
  `CREATE TABLE IF NOT EXISTS stock_adjustments (
    id BIGINT PRIMARY KEY,
    sku VARCHAR(100),
    product_name VARCHAR(255),
    type VARCHAR(20),
    quantity INT,
    reason TEXT,
    date VARCHAR(50)
  )`,
];

async function migrate() {
  try {
    console.log("Running migration...\n");

    for (const sql of tables) {
      // Extract table name from CREATE TABLE IF NOT EXISTS <name>
      const match = sql.match(/CREATE TABLE IF NOT EXISTS (\w+)/);
      const tableName = match ? match[1] : "unknown";

      await pool.query(sql);
      console.log(`  ✓ ${tableName}`);
    }

    // Seed the customers_meta counter row if empty
    const [rows] = await pool.query("SELECT COUNT(*) as cnt FROM customers_meta");
    if (rows[0].cnt === 0) {
      await pool.query("INSERT INTO customers_meta (id, counter) VALUES (1, 1)");
      console.log("  ✓ customers_meta seeded with counter = 1");
    }

    console.log("\nMigration complete — all tables ready.");
  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
