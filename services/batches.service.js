const pool = require("../db");
const productsService = require("./products.service");

async function getAll() {
  const [batches] = await pool.query(
    "SELECT id, batch_id AS batchId, date, remark FROM batches ORDER BY id DESC"
  );

  if (batches.length === 0) return [];

  const result = [];

  for (const batch of batches) {
    const [items] = await pool.query(
      `
      SELECT 
        product_id AS id,
        name,
        collection,
        sku,
        SUM(added_qty) AS addedQty,
        price
      FROM batch_items
      WHERE batch_id = ?
      GROUP BY product_id, name, collection, sku, price
      `,
      [batch.batchId]
    );

    result.push({
      batchId: batch.batchId,
      date: batch.date ? batch.date.toISOString().split("T")[0] : null,
      remark: batch.remark,
      items: items
    });
  }

  return result;
}
async function addBatch(batch) {
  let batchId = batch.batchId;

  // Insert batch with date & remark
  await pool.query(
    "INSERT INTO batches (batch_id, date, remark) VALUES (?, ?, ?)",
    [
      batchId,
      batch.date || null,
      batch.remark || null
    ]
  );

  // Insert items
  if (Array.isArray(batch.items)) {
    for (const item of batch.items) {
      await pool.query(
        "INSERT INTO batch_items (batch_id, product_id, name, collection, sku, added_qty, price) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          batchId,
          item.id,
          item.name || "",
          item.collection || "",
          item.sku || "",
          item.addedQty || 0,
          item.price || 0
        ]
      );

      if (item.id && item.addedQty) {
        await productsService.adjustStock(item.id, Number(item.addedQty));
      }
    }
  }

  return batch;
}

module.exports = { getAll, addBatch };
