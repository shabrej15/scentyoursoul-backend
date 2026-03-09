const pool = require("../db");
const productsService = require("./products.service");

async function getAll() {
  const [rows] = await pool.query(
    "SELECT id, sku, product_name AS productName, type, quantity, reason, date FROM stock_adjustments ORDER BY id DESC"
  );
  return rows;
}

async function addAdjustment({ sku, type, quantity, reason }) {
  const product = await productsService.findBySku(sku);
  if (!product) return { error: "Product not found for SKU: " + sku };

  // Calculate delta: Correction adds, Damage/Loss subtracts
  const delta = type === "Correction" ? quantity : -Math.abs(quantity);

  // Adjust stock on the product
  await productsService.adjustStock(product.id, delta);

  // Record the adjustment
  const id = Date.now();
  const date = new Date().toLocaleString();

  await pool.query(
    "INSERT INTO stock_adjustments (id, sku, product_name, type, quantity, reason, date) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, sku, product.name, type, quantity, reason || "", date]
  );

  const adjustment = { id, sku, productName: product.name, type, quantity, reason, date };
  return { adjustment };
}

module.exports = { getAll, addAdjustment };
