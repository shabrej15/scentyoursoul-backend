const db = require("../db");

// SAVE FORMULA
exports.createFragrance = async (req, res) => {
  try {

    const {
      customer_name,
      customer_phone,
      top_notes,
      middle_notes,
      base_notes,
      formula
    } = req.body;

    const today = new Date();

    const dd = String(today.getDate()).padStart(2,"0");
    const mm = String(today.getMonth()+1).padStart(2,"0");
    const yy = today.getFullYear().toString().slice(-2);

    // get last formula id
    const [rows] = await db.execute(
      "SELECT id FROM fragrance_formulas ORDER BY id DESC LIMIT 1"
    );

    let nextNumber = 110;

    if(rows.length > 0){
      nextNumber = 110 + rows[0].id;
    }

    const formula_id = `CF-SYS-${dd}${mm}${yy}-01-${nextNumber}`;

    const sql = `
    INSERT INTO fragrance_formulas
    (formula_id, customer_name, customer_phone, top_notes, middle_notes, base_notes, formula)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db.execute(sql, [
      formula_id,
      customer_name,
      customer_phone,
      JSON.stringify(top_notes),
      JSON.stringify(middle_notes),
      JSON.stringify(base_notes),
      JSON.stringify(formula)
    ]);

    res.json({
      success: true,
      formula_id
    });

  } catch(error){

    console.error(error);
    res.status(500).json({error:"Failed to save fragrance formula"});

  }
};

// GET ALL FORMULAS
exports.getFragrances = async (req, res) => {

  try {

    const [rows] = await db.execute(
  "SELECT * FROM fragrance_formulas WHERE is_deleted = 0 ORDER BY created_at DESC"
);

    res.json(rows);

  } catch (error) {

    console.error(error);
    res.status(500).json({ error: "Failed to fetch formulas" });

  }

};

// DELETE FORMULA
exports.deleteFragrance = async (req, res) => {

  try {

    const { id } = req.params;

    await db.execute(
      "UPDATE fragrance_formulas SET is_deleted = 1 WHERE id = ?",
      [id]
    );

    res.json({
      success: true,
      message: "Formula deleted successfully"
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Failed to delete formula"
    });

  }

};