const express = require("express");
const router = express.Router();
const db = require("../db");

/* GET COLLECTIONS */
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, prefix FROM collections ORDER BY name ASC"
    );
    res.json(rows);
  } catch (err) {
    console.error("GET collections error:", err);
    res.status(500).json({ error: "Failed to load collections" });
  }
});

/* ADD COLLECTION */
router.post("/", async (req, res) => {
  try {
    console.log("POST body:", req.body);   // debug line

    const name = req.body?.name;
    const prefix = req.body?.prefix;

    if (!name || !prefix) {
      return res.status(400).json({
        error: "Collection name and prefix required"
      });
    }

    const [result] = await db.query(
      "INSERT INTO collections (name, prefix) VALUES (?, ?)",
      [name, prefix]
    );

    res.json({
      id: result.insertId,
      name,
      prefix
    });

  } catch (err) {
    console.error("ADD collection error:", err);
    res.status(500).json({ error: "Insert failed" });
  }
});

/* DELETE COLLECTION */
router.delete("/:id", async (req, res) => {
  try {
    await db.query(
      "DELETE FROM collections WHERE id = ?",
      [req.params.id]
    );

    res.json({ success: true });

  } catch (err) {
    console.error("DELETE collection error:", err);
    res.status(500).json({ error: "Delete failed" });
  }
});

module.exports = router;