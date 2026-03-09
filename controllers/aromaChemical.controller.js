const aromaService = require("../services/aromaChemical.service");
const pool = require("../db");

// CREATE
async function create(req, res) {
  try {
    await aromaService.createChemical(req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET ALL
async function getAll(req, res) {
  try {
    const data = await aromaService.getAllChemicals();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// MATCH
async function match(req, res) {
  try {
    const data = await aromaService.matchChemicals(req.body.query);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ✅ DELETE
async function remove(req, res) {
  try {
   await aromaService.deleteChemical(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getDeleted(req, res) {
  try {
    const data = await aromaService.getDeletedChemicals();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function restore(req, res) {
  try {
    await aromaService.restoreChemical(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function permanentDelete(req, res) {
  try {
    await aromaService.permanentDeleteChemical(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ✅ UPDATE
async function update(req, res) {
  try {
    const {
      name,
      cas_number,
      molecular_weight,
      odor_strength,
      smell_description,
      dilution
    } = req.body;

    await pool.query(
      `UPDATE aroma_chemicals 
       SET name=?, cas_number=?, molecular_weight=?, 
           odor_strength=?, smell_description=?, dilution=? 
       WHERE id=?`,
      [
        name,
        cas_number,
        molecular_weight,
        odor_strength,
        smell_description,
        dilution,
        req.params.id
      ]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  create,
  getAll,
  match,
  remove,
  update,
  getDeleted,
  restore,
  permanentDelete
};