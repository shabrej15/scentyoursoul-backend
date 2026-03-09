const router = require("express").Router();
const adjustmentsService = require("../services/adjustments.service");
const authMiddleware = require("../middleware/auth");

// All routes require authentication
router.use(authMiddleware);

// GET /api/adjustments
router.get("/", async (req, res) => {
  try {
    const adjustments = await adjustmentsService.getAll();
    res.json({ success: true, data: adjustments });
  } catch (err) {
    console.error("Get adjustments error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch adjustments" });
  }
});

// POST /api/adjustments
router.post("/", async (req, res) => {
  try {
    const { sku, type, quantity, reason } = req.body;
    if (!sku || !type || quantity === undefined) {
      return res
        .status(400)
        .json({ success: false, error: "sku, type, and quantity are required" });
    }
    const result = await adjustmentsService.addAdjustment({
      sku,
      type,
      quantity: Number(quantity),
      reason,
    });
    if (result.error) {
      return res.status(404).json({ success: false, error: result.error });
    }
    res.status(201).json({ success: true, data: result.adjustment });
  } catch (err) {
    console.error("Add adjustment error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to add adjustment" });
  }
});

module.exports = router;
