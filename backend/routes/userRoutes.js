const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

const ALLOWED_ROLES = ["admin", "user"];

/**
 * GET /users
 * List users without passwords (Admin only)
 */
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const filter = req.user.role === "demo_admin" ? { role: "user" } : {};
    const users = await User.find(filter).select("-password").sort({ name: 1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * POST /users/bulk
 * insertMany users (Admin only)
 */
router.post("/bulk", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = req.body;
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ message: "Expected a non-empty array of users" });
    }

    for (const user of users) {
      if (
        !user ||
        typeof user.name !== "string" || !user.name.trim() ||
        typeof user.email !== "string" || !user.email.trim() ||
        typeof user.password !== "string" || !user.password
      ) {
        return res.status(400).json({ message: "Each user requires name, email, and password" });
      }
      if (user.role !== undefined && !ALLOWED_ROLES.includes(user.role)) {
        return res.status(400).json({ message: "Invalid user role" });
      }
    }

    // Hash passwords before insertMany
    const hashedUsers = await Promise.all(
      users.map(async (user) => {
        const hashedPassword = await bcrypt.hash(user.password, 10);
        return {
          name: user.name.trim(),
          email: user.email.trim().toLowerCase(),
          password: hashedPassword,
          role: user.role || "user"
        };
      })
    );

    const result = await User.insertMany(hashedUsers);
    const sanitizedResult = result.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    }));

    res.status(201).json(sanitizedResult);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
