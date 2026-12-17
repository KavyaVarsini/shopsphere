const express = require("express");
const Order = require("../models/Order");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const { getIO } = require("../sockets/socket");

const router = express.Router();

const ALLOWED_STATUSES = ["pending", "completed", "cancelled"];
const ALLOWED_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

function sanitizeOrderInput(body, defaultUserId) {
  if (!body || typeof body !== "object") {
    return { error: "Invalid order payload" };
  }
  const { product, amount, status, month, userId } = body;
  if (typeof product !== "string" || !product.trim()) {
    return { error: "Product name is required" };
  }
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
    return { error: "Amount must be a non-negative number" };
  }
  if (!ALLOWED_MONTHS.includes(month)) {
    return { error: "Month must be a valid 3-letter abbreviation (Jan-Dec)" };
  }
  if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
    return { error: "Invalid order status" };
  }

  return {
    data: {
      userId: userId || defaultUserId,
      product: product.trim(),
      amount,
      status: status || "completed",
      month
    }
  };
}

/**
 * POST /orders
 * Create new order + emit socket event
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const requestedUserId =
      req.user.role === "admin" && req.body?.userId ? req.body.userId : req.user.id;
    const { data, error } = sanitizeOrderInput(
      { ...req.body, userId: requestedUserId },
      req.user.id
    );
    if (error) {
      return res.status(400).json({ message: error });
    }

    const order = await Order.create(data);
    const populatedOrder = await Order.findById(order._id).populate("userId", "name email");

    // Emit real-time event
    getIO().emit("new-order", populatedOrder || order);

    res.status(201).json(populatedOrder || order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * GET /orders/my
 * List orders belonging to the authenticated user
 */
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * GET /orders
 * List all orders (Admin only)
 */
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * PATCH /orders/:id/status
 * Update a single order's status (Admin only)
 */
router.patch("/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate("userId", "name email");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    req.io.emit("new-order", order);
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * DELETE /orders/delete
 * Delete cancelled orders (Admin only)
 */
router.delete("/delete", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await Order.deleteMany({ status: "cancelled" });
    req.io.emit("new-order");
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * DELETE /orders/:id
 * Delete a single order (Admin only)
 */
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Order not found" });
    }

    req.io.emit("new-order");
    res.json({ message: "Order deleted", id: deleted._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * PUT /orders/update-status
 * Bulk update order status (Admin only)
 */
router.put("/update-status", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, currentStatus } = req.body || {};
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const filter = currentStatus && ALLOWED_STATUSES.includes(currentStatus)
      ? { status: currentStatus }
      : {};

    const result = await Order.updateMany(filter, { $set: { status } });
    req.io.emit("new-order");
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * POST /orders/bulk
 * Bulk insert orders (Admin only)
 */
router.post("/bulk", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    if (!Array.isArray(req.body) || req.body.length === 0) {
      return res.status(400).json({
        message: "Expected a non-empty array of orders"
      });
    }

    const sanitizedOrders = [];
    for (const item of req.body) {
      const { data, error } = sanitizeOrderInput(item, req.user.id);
      if (error) {
        return res.status(400).json({ message: error });
      }
      sanitizedOrders.push(data);
    }

    const orders = await Order.insertMany(sanitizedOrders);

    // Emit one socket event after bulk insert
    req.io.emit("new-order");

    res.status(201).json({
      message: "Bulk orders inserted successfully",
      count: orders.length
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;
