const router = require("express").Router();
const batchesService = require("../services/batches.service");
const authMiddleware = require("../middleware/auth");

// All routes require authentication
router.use(authMiddleware);

// GET /api/batches
router.get("/", async (req, res) => {
  try {
    const batches = await batchesService.getAll();
    res.json({ success: true, data: batches });
  } catch (err) {
    console.error("Get batches error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch batches" });
  }
});

// POST /api/batches
router.post("/", async (req, res) => {
  try {
    const batch = await batchesService.addBatch(req.body);
    res.status(201).json({ success: true, data: batch });
  } catch (err) {
    console.error("Add batch error:", err);
    res.status(500).json({ success: false, error: "Failed to add batch" });
  }
});

module.exports = router;
