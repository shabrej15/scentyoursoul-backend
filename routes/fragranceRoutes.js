const express = require("express");
const router = express.Router();

const fragranceController = require("../controllers/fragranceController");

/* CREATE FORMULA */
router.post("/fragrance-formulas", fragranceController.createFragrance);

/* GET ALL FORMULAS */
router.get("/fragrance-formulas", fragranceController.getFragrances);

/* DELETE FORMULA */
router.delete("/fragrance-formulas/:id", fragranceController.deleteFragrance);

module.exports = router;