const router = require("express").Router();
const ordersService = require("../services/orders.service");
const authMiddleware = require("../middleware/auth");

// All routes require authentication
router.use(authMiddleware);

// GET /api/orders
router.get("/", async (req, res) => {
  try {
    const orders = await ordersService.getAll();
    res.json({ success: true, data: orders });
  } catch (err) {
    console.error("Get orders error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch orders" });
  }
});

// GET /api/orders/recycle-bin
router.get("/recycle-bin", async (req, res) => {
  try {
    const bin = await ordersService.getRecycleBin();
    res.json({ success: true, data: bin });
  } catch (err) {
    console.error("Get recycle bin error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch recycle bin" });
  }
});

// GET /api/orders/:orderId
router.get("/:orderId", async (req, res) => {
  try {
    const order = await ordersService.getByOrderId(req.params.orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, error: "Order not found" });
    }
    res.json({ success: true, data: order });
  } catch (err) {
    console.error("Get order error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch order" });
  }
});

// POST /api/orders
router.post("/", async (req, res) => {
  try {
    const order = await ordersService.addOrder(req.body);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    console.error("Add order error:", err);
    res.status(500).json({ success: false, error: "Failed to create order" });
  }
});

// PUT /api/orders/:orderId
router.put("/:orderId", async (req, res) => {
  try {
    const updated = await ordersService.updateOrder(req.params.orderId, req.body);
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, error: "Order not found" });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Update order error:", err);
    res.status(500).json({ success: false, error: "Failed to update order" });
  }
});

// DELETE /api/orders/:orderId (soft delete)
router.delete("/:orderId", async (req, res) => {
  try {
    const deleted = await ordersService.deleteOrder(req.params.orderId);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, error: "Order not found" });
    }
    res.json({ success: true, data: deleted });
  } catch (err) {
    console.error("Delete order error:", err);
    res.status(500).json({ success: false, error: "Failed to delete order" });
  }
});

// POST /api/orders/:orderId/restore
router.post("/:orderId/restore", async (req, res) => {
  try {
    const restored = await ordersService.restoreOrder(req.params.orderId);
    if (!restored) {
      return res
        .status(404)
        .json({ success: false, error: "Order not found in recycle bin" });
    }
    res.json({ success: true, data: restored });
  } catch (err) {
    console.error("Restore order error:", err);
    res.status(500).json({ success: false, error: "Failed to restore order" });
  }
});

// DELETE /api/orders/:orderId/permanent
router.delete("/:orderId/permanent", async (req, res) => {
  try {
    await ordersService.deleteOrderPermanently(req.params.orderId);
    res.json({ success: true, data: { message: "Permanently deleted" } });
  } catch (err) {
    console.error("Permanent delete error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to permanently delete" });
  }
});

module.exports = router;
