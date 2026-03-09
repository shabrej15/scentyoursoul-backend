const express = require("express");
const router = express.Router();
const controller = require("../controllers/aromaChemical.controller");
const pool = require("../db");

router.post("/", controller.create);
router.get("/", controller.getAll);
router.post("/match", controller.match);

// ✅ ADD THESE TWO
router.delete("/:id", controller.remove);
router.put("/:id", controller.update);
router.get("/deleted", controller.getDeleted);
router.put("/restore/:id", controller.restore);
router.delete("/permanent/:id", controller.permanentDelete);

router.post("/search", async (req, res) => {

  try {

    const { text } = req.body;

    if (!text) {
      return res.json([]);
    }

    const keywords = text
      .toLowerCase()
      .split(/[ ,]+/)
      .filter(k => k.length > 2);

    let conditions = [];
    let values = [];

    keywords.forEach(word => {

      conditions.push("(name LIKE ? OR smell_description LIKE ?)");
      values.push(`%${word}%`);
      values.push(`%${word}%`);

    });

    const sql = `
      SELECT * FROM aroma_chemicals
      WHERE ${conditions.join(" OR ")}
      AND is_deleted = 0
      LIMIT 20
    `;

    const [rows] = await pool.query(sql, values);

    res.json(rows);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Search failed"
    });

  }                 

});


module.exports = router;