const router = require("express").Router();
const customersService = require("../services/customers.service");
const authMiddleware = require("../middleware/auth");

// All routes require authentication
router.use(authMiddleware);

// GET /api/customers
router.get("/", async (req, res) => {
  try {
    const customers = await customersService.getAll();
    res.json({ success: true, data: customers });
  } catch (err) {
    console.error("Get customers error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch customers" });
  }
});

// GET /api/customers/phone/:phone
// NOTE: This must come before /:id to avoid matching "phone" as an id
router.get("/phone/:phone", async (req, res) => {
  try {
    const customer = await customersService.findByPhone(req.params.phone);
    if (!customer) {
      return res
        .status(404)
        .json({ success: false, error: "Customer not found" });
    }
    res.json({ success: true, data: customer });
  } catch (err) {
    console.error("Find by phone error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to find customer" });
  }
});

// GET /api/customers/:id
router.get("/:id", async (req, res) => {
  try {
    const customer = await customersService.getById(req.params.id);
    if (!customer) {
      return res
        .status(404)
        .json({ success: false, error: "Customer not found" });
    }
    res.json({ success: true, data: customer });
  } catch (err) {
    console.error("Get customer error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch customer" });
  }
});

// POST /api/customers/upsert
router.post("/upsert", async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    if (!phone) {
      return res
        .status(400)
        .json({ success: false, error: "Phone number is required" });
    }
    const result = await customersService.upsertCustomer({ name, phone, email });
    res
      .status(result.isNew ? 201 : 200)
      .json({ success: true, data: result.customer });
  } catch (err) {
    console.error("Upsert customer error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to upsert customer" });
  }
});

module.exports = router;
