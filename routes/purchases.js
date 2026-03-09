const express = require("express");
const router = express.Router();
const multer = require("multer");
const db = require("../db");

/* ---------------------------------------------------
FILE UPLOAD CONFIG
--------------------------------------------------- */

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/bills");
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });


/* ---------------------------------------------------
ADD PURCHASE
--------------------------------------------------- */

router.post("/", upload.single("bill"), async (req, res) => {

  try {

    const { name, phone, alt_phone, address, purchase_date } = req.body;

    const billFile = req.file ? req.file.filename : null;

    const sql = `
      INSERT INTO purchases
      (name, phone, alt_phone, address, purchase_date, bill_file)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db.query(sql, [
      name,
      phone,
      alt_phone,
      address,
      purchase_date,
      billFile
    ]);

    res.json({
      success: true,
      purchaseId: result.insertId
    });

  } catch (err) {

    console.error("Purchase insert error:", err);

    res.status(500).json({
      error: "Purchase insert failed"
    });

  }

});


/* ---------------------------------------------------
GET PURCHASES (SEARCH + PAGINATION)
--------------------------------------------------- */

router.get("/", async (req, res) => {

  try {

    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || "";

    const limit = 5;
    const offset = (page - 1) * limit;

    const searchQuery = `%${search}%`;

    const [rows] = await db.query(`

      SELECT *,
      
      CONCAT(
        'PID-SYS-',
        DATE_FORMAT(COALESCE(purchase_date, created_at),'%d%m%y'),
        '-VID',
        (110 + id)
      ) AS purchase_code
      
      FROM purchases
      
      WHERE
        name LIKE ?
        OR phone LIKE ?
        OR alt_phone LIKE ?
        OR address LIKE ?
        OR id LIKE ?

        OR DATE_FORMAT(purchase_date,'%d%m%y') LIKE ?
        OR DATE_FORMAT(purchase_date,'%d/%m/%Y') LIKE ?
        OR DATE_FORMAT(purchase_date,'%Y-%m-%d') LIKE ?

        OR CONCAT(
            'PID-SYS-',
            DATE_FORMAT(COALESCE(purchase_date, created_at),'%d%m%y'),
            '-VID',
            (110 + id)
          ) LIKE ?
          
      ORDER BY purchase_date DESC, created_at DESC
      
      LIMIT ? OFFSET ?
      
    `, [

      searchQuery,
      searchQuery,
      searchQuery,
      searchQuery,
      searchQuery,

      searchQuery,
      searchQuery,
      searchQuery,

      searchQuery,

      limit,
      offset

    ]);


    const [count] = await db.query(`

      SELECT COUNT(*) as total
      
      FROM purchases
      
      WHERE
        name LIKE ?
        OR phone LIKE ?
        OR alt_phone LIKE ?
        OR address LIKE ?
        OR id LIKE ?

        OR DATE_FORMAT(purchase_date,'%d%m%y') LIKE ?
        OR DATE_FORMAT(purchase_date,'%d/%m/%Y') LIKE ?
        OR DATE_FORMAT(purchase_date,'%Y-%m-%d') LIKE ?

        OR CONCAT(
            'PID-SYS-',
            DATE_FORMAT(COALESCE(purchase_date, created_at),'%d%m%y'),
            '-VID',
            (110 + id)
          ) LIKE ?
          
    `, [

      searchQuery,
      searchQuery,
      searchQuery,
      searchQuery,
      searchQuery,

      searchQuery,
      searchQuery,
      searchQuery,

      searchQuery

    ]);


    const total = count[0].total;
    const totalPages = Math.ceil(total / limit);


    res.json({
      purchases: rows,
      totalPages,
      currentPage: page
    });

  } catch (err) {

    console.error("Purchase fetch error:", err);

    res.status(500).json({
      error: "Error loading purchases"
    });

  }

});


module.exports = router;