const pool = require("../db");

/* ================= CREATE CHEMICAL ================= */
async function createChemical(data) {
  const {
    name,
    cas_number,
    molecular_weight,
    odor_strength,
    smell_description,
    dilution
  } = data;

  await pool.query(
    `
    INSERT INTO aroma_chemicals
    (name, cas_number, molecular_weight, odor_strength, smell_description, dilution)
    VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      name,
      cas_number,
      molecular_weight,
      odor_strength,
      smell_description,
      dilution
    ]
  );
}

/* ================= GET ALL CHEMICALS ================= */
async function getAllChemicals() {
  const [rows] = await pool.query(`
    SELECT *
    FROM aroma_chemicals
    WHERE is_deleted = 0
    ORDER BY name ASC
  `);

  return rows;
}
async function getDeletedChemicals() {
  const [rows] = await pool.query(`
    SELECT *
    FROM aroma_chemicals
    WHERE is_deleted = 1
    ORDER BY name ASC
  `);

  return rows;
}
async function restoreChemical(id) {
  await pool.query(
    "UPDATE aroma_chemicals SET is_deleted = 0 WHERE id = ?",
    [id]
  );
}

async function permanentDeleteChemical(id) {
  await pool.query(
    "DELETE FROM aroma_chemicals WHERE id = ?",
    [id]
  );
}
/* ================= DELETE CHEMICAL ================= */
async function deleteChemical(id) {
  await pool.query(
    "UPDATE aroma_chemicals SET is_deleted = 1 WHERE id = ?",
    [id]
  );
}

/* ================= MATCH CHEMICALS ================= */
async function matchChemicals(query) {
  const searchQuery = `%${query}%`;

  const [rows] = await pool.query(
    `
    SELECT *
    FROM aroma_chemicals
    WHERE name LIKE ?
       OR smell_description LIKE ?
    ORDER BY name ASC
    `,
    [searchQuery, searchQuery]
  );

  return rows;
}

async function updateChemical(id, data) {
  await pool.query(
    `UPDATE aroma_chemicals SET
      name = ?,
      cas_number = ?,
      molecular_weight = ?,
      odor_strength = ?,
      smell_description = ?,
      dilution = ?
     WHERE id = ?`,
    [
      data.name,
      data.cas_number,
      data.molecular_weight,
      data.odor_strength,
      data.smell_description,
      data.dilution,
      id
    ]
  );
}

module.exports = {
  createChemical,
  getAllChemicals,
  deleteChemical,
  updateChemical,
  matchChemicals,
  getDeletedChemicals,
  restoreChemical,
  permanentDeleteChemical
};