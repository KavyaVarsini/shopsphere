const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

/**
 * POST /auth/register
 * Register a new customer account
 */
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" || !name.trim() ||
    typeof email !== "string" || !email.trim() ||
    typeof password !== "string" || password.length < 6
  ) {
    return res.status(400).json({
      message: "Name, email, and a password of at least 6 characters are required"
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Server auth configuration error" });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "user"
    });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * POST /auth/login
 * Accepts email or username
 */
router.post("/login", async (req, res) => {
  const { identifier, email, password } = req.body || {};
  const rawLogin = typeof identifier === "string" ? identifier : email;

  if (typeof rawLogin !== "string" || typeof password !== "string" || !rawLogin.trim() || !password) {
    return res.status(400).json({ message: "Email or username and password are required" });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Server auth configuration error" });
  }

  try {
    const loginId = rawLogin.trim().toLowerCase();
    const user = await User.findOne({
      $or: [{ email: loginId }, { username: loginId }]
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
