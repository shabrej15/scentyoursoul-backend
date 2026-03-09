const router = require("express").Router();
const productsService = require("../services/products.service");
const authMiddleware = require("../middleware/auth");

// All routes require authentication
router.use(authMiddleware);

// GET /api/products
router.get("/", async (req, res) => {
  try {
    const products = await productsService.getAll();
    res.json({ success: true, data: products });
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch products" });
  }
});

// GET /api/products/recycle-bin
router.get("/recycle-bin", async (req, res) => {
  try {
    const bin = await productsService.getRecycleBin();
    res.json({ success: true, data: bin });
  } catch (err) {
    console.error("Get recycle bin error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch recycle bin" });
  }
});

// POST /api/products
router.post("/", async (req, res) => {
  try {
    const product = await productsService.addProduct(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    console.error("Add product error:", err);
    res.status(500).json({ success: false, error: "Failed to add product" });
  }
});

// POST /api/products/bulk-import (one-time migration)
router.post("/bulk-import", async (req, res) => {
  try {
    const { products } = req.body;
    if (!Array.isArray(products)) {
      return res
        .status(400)
        .json({ success: false, error: "products must be an array" });
    }
    const result = await productsService.bulkImport(products);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("Bulk import error:", err);
    res.status(500).json({ success: false, error: "Failed to bulk import" });
  }
});

// PUT /api/products/:id
router.put("/:id", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const updated = await productsService.updateProduct(productId, req.body);
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, error: "Product not found" });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Update product error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to update product" });
  }
});

// PUT /api/products/:id/stock
router.put("/:id/stock", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const { stock } = req.body;
    if (stock === undefined) {
      return res
        .status(400)
        .json({ success: false, error: "stock value required" });
    }
    const updated = await productsService.updateStock(productId, Number(stock));
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, error: "Product not found" });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Update stock error:", err);
    res.status(500).json({ success: false, error: "Failed to update stock" });
  }
});

// PUT /api/products/:id/adjust-stock
router.put("/:id/adjust-stock", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const { quantity } = req.body;
    if (quantity === undefined) {
      return res
        .status(400)
        .json({ success: false, error: "quantity value required" });
    }
    const updated = await productsService.adjustStock(productId, Number(quantity));
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, error: "Product not found" });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Adjust stock error:", err);
    res.status(500).json({ success: false, error: "Failed to adjust stock" });
  }
});

// DELETE /api/products/:id (soft delete)
router.delete("/:id", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const deleted = await productsService.deleteProduct(productId);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, error: "Product not found" });
    }
    res.json({ success: true, data: deleted });
  } catch (err) {
    console.error("Delete product error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete product" });
  }
});

// POST /api/products/:id/restore
router.post("/:id/restore", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const restored = await productsService.restoreProduct(productId);
    if (!restored) {
      return res
        .status(404)
        .json({ success: false, error: "Product not found in recycle bin" });
    }
    res.json({ success: true, data: restored });
  } catch (err) {
    console.error("Restore product error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to restore product" });
  }
});

// DELETE /api/products/:id/permanent
router.delete("/:id/permanent", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    await productsService.deleteProductPermanently(productId);
    res.json({ success: true, data: { message: "Permanently deleted" } });
  } catch (err) {
    console.error("Permanent delete error:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to permanently delete" });
  }
});

module.exports = router;
