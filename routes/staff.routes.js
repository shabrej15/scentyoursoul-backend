const router = require("express").Router();
const staffService = require("../services/staff.service");
const authMiddleware = require("../middleware/auth");
const adminOnly = require("../middleware/adminOnly");

// All routes require authentication + admin role
router.use(authMiddleware);
router.use(adminOnly);

// GET /api/staff
router.get("/", async (req, res) => {
  try {
    const staff = await staffService.getAll();
    res.json({ success: true, data: staff });
  } catch (err) {
    console.error("Get staff error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch staff" });
  }
});

// GET /api/staff/:id
router.get("/:id", async (req, res) => {
  try {
    const staff = await staffService.getById(req.params.id);
    if (!staff) {
      return res
        .status(404)
        .json({ success: false, error: "Staff not found" });
    }
    res.json({ success: true, data: staff });
  } catch (err) {
    console.error("Get staff member error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch staff member" });
  }
});

// POST /api/staff
router.post("/", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ success: false, error: "Name, email, and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ success: false, error: "Password must be at least 6 characters" });
    }
    const result = await staffService.create({ name, email, password });
    if (result.error) {
      return res.status(409).json({ success: false, error: result.error });
    }
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    console.error("Create staff error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to create staff member" });
  }
});

// PUT /api/staff/:id
router.put("/:id", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name && !email && !password) {
      return res
        .status(400)
        .json({ success: false, error: "At least one field required" });
    }
    if (password && password.length < 6) {
      return res
        .status(400)
        .json({ success: false, error: "Password must be at least 6 characters" });
    }
    const result = await staffService.update(req.params.id, {
      name,
      email,
      password,
    });
    if (!result) {
      return res
        .status(404)
        .json({ success: false, error: "Staff not found" });
    }
    if (result.error) {
      return res.status(409).json({ success: false, error: result.error });
    }
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("Update staff error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to update staff member" });
  }
});

// DELETE /api/staff/:id
router.delete("/:id", async (req, res) => {
  try {
    const result = await staffService.remove(req.params.id);
    if (!result) {
      return res
        .status(404)
        .json({ success: false, error: "Staff not found" });
    }
    if (result.error) {
      return res.status(400).json({ success: false, error: result.error });
    }
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("Delete staff error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete staff member" });
  }
});

module.exports = router;
