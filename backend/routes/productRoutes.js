const express = require("express");
const Product = require("../models/Product");
const { PRODUCT_CATEGORIES } = require("../models/Product");
const defaultProducts = require("../data/defaultProducts");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

let seedPromise = null;

async function ensureDefaultProducts() {
  const count = await Product.countDocuments();
  if (count > 0) return;

  if (!seedPromise) {
    seedPromise = Product.insertMany(defaultProducts, { ordered: false })
      .catch(() => {})
      .finally(() => {
        seedPromise = null;
      });
  }
  await seedPromise;
}

/**
 * GET /products
 * List catalog products (Authenticated users)
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    await ensureDefaultProducts();
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * POST /products
 * Create a new product (Admin only)
 */
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, sku, category, price, stock, description } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Product name is required" });
    }
    if (typeof sku !== "string" || !sku.trim()) {
      return res.status(400).json({ message: "Product SKU is required" });
    }
    if (!PRODUCT_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid product category" });
    }
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ message: "Price must be a non-negative number" });
    }
    const parsedStock = stock === undefined ? 0 : stock;
    if (typeof parsedStock !== "number" || !Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: "Stock must be a non-negative integer" });
    }

    const product = await Product.create({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      category,
      price,
      stock: parsedStock,
      description: typeof description === "string" ? description.trim() : ""
    });

    res.status(201).json(product);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "A product with this SKU already exists" });
    }
    res.status(500).json({ message: error.message });
  }
});

/**
 * PATCH /products/:id
 * Update product stock or price (Admin only)
 */
router.patch("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const updates = {};
    const { name, category, price, stock, description } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Product name cannot be empty" });
      }
      updates.name = name.trim();
    }
    if (category !== undefined) {
      if (!PRODUCT_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: "Invalid product category" });
      }
      updates.category = category;
    }
    if (price !== undefined) {
      if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: "Price must be a non-negative number" });
      }
      updates.price = price;
    }
    if (stock !== undefined) {
      if (typeof stock !== "number" || !Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({ message: "Stock must be a non-negative integer" });
      }
      updates.stock = stock;
    }
    if (description !== undefined && typeof description === "string") {
      updates.description = description.trim();
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * DELETE /products/:id
 * Delete a product (Admin only)
 */
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product deleted", id: deleted._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
