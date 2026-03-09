const router = require("express").Router();
const authService = require("../services/auth.service");
const authMiddleware = require("../middleware/auth");

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, error: "Email and password required" });
    }
    const result = await authService.login(email, password);
    if (result.error) {
      return res.status(401).json({ success: false, error: result.error });
    }
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, error: "Login failed" });
  }
});

// GET /api/auth/me (protected)
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await authService.getUserFromToken(req.user);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    console.error("Get me error:", err);
    res.status(500).json({ success: false, error: "Failed to get user" });
  }
});

module.exports = router;
