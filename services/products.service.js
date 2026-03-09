const pool = require("../db");

async function getAll() {
  const [rows] = await pool.query(
    "SELECT id, name, collection, variant_value AS variantValue, variant_unit AS variantUnit, sku, price, stock FROM products WHERE deleted_at IS NULL"
  );
  return rows;
}

async function getRecycleBin() {
  const [rows] = await pool.query(
    "SELECT id, name, collection, variant_value AS variantValue, variant_unit AS variantUnit, sku, price, stock, deleted_at AS deletedAt FROM products WHERE deleted_at IS NOT NULL"
  );
  return rows;
}

async function getById(productId) {
  const [rows] = await pool.query(
    "SELECT id, name, collection, variant_value AS variantValue, variant_unit AS variantUnit, sku, price, stock FROM products WHERE id = ? AND deleted_at IS NULL",
    [productId]
  );
  return rows[0] || null;
}

async function findBySku(sku) {
  const [rows] = await pool.query(
    "SELECT id, name, collection, variant_value AS variantValue, variant_unit AS variantUnit, sku, price, stock FROM products WHERE sku = ? AND deleted_at IS NULL",
    [sku]
  );
  return rows[0] || null;
}

async function addProduct(product) {
  const id = product.id || Date.now();
  await pool.query(
    "INSERT INTO products (id, name, collection, variant_value, variant_unit, sku, price, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      product.name,
      product.collection || null,
      product.variantValue || null,
      product.variantUnit || null,
      product.sku || null,
      product.price || 0,
      product.stock || 0,
    ]
  );
  return { id, ...product };
}

async function bulkImport(productsArray) {
  for (const p of productsArray) {
    await addProduct(p);
  }
  return await getAll();
}

async function updateProduct(productId, updatedData) {
  const existing = await getById(productId);
  if (!existing) return null;

  const merged = { ...existing, ...updatedData };
  await pool.query(
    "UPDATE products SET name=?, collection=?, variant_value=?, variant_unit=?, sku=?, price=?, stock=? WHERE id=?",
    [
      merged.name,
      merged.collection,
      merged.variantValue,
      merged.variantUnit,
      merged.sku,
      merged.price,
      merged.stock,
      productId,
    ]
  );
  return merged;
}

async function updateStock(productId, newStock) {
  return updateProduct(productId, { stock: newStock });
}

async function adjustStock(productId, quantity) {
  const product = await getById(productId);
  if (!product) return null;
  const newStock = Math.max(product.stock + quantity, 0);
  await pool.query("UPDATE products SET stock = ? WHERE id = ?", [
    newStock,
    productId,
  ]);
  return { ...product, stock: newStock };
}

async function deleteProduct(productId) {
  const product = await getById(productId);
  if (!product) return null;

  await pool.query("UPDATE products SET deleted_at = NOW() WHERE id = ?", [
    productId,
  ]);
  return product;
}

async function restoreProduct(productId) {
  const [rows] = await pool.query(
    "SELECT id, name, collection, variant_value AS variantValue, variant_unit AS variantUnit, sku, price, stock FROM products WHERE id = ? AND deleted_at IS NOT NULL",
    [productId]
  );
  if (rows.length === 0) return null;

  await pool.query("UPDATE products SET deleted_at = NULL WHERE id = ?", [
    productId,
  ]);
  return rows[0];
}

async function deleteProductPermanently(productId) {
  await pool.query("DELETE FROM products WHERE id = ? AND deleted_at IS NOT NULL", [
    productId,
  ]);
  return true;
}

module.exports = {
  getAll,
  getRecycleBin,
  getById,
  findBySku,
  addProduct,
  bulkImport,
  updateProduct,
  updateStock,
  adjustStock,
  deleteProduct,
  restoreProduct,
  deleteProductPermanently,
};
