const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
  getSchedulerStatus,
  runInitialBatch,
  runWeeklyBatch,
  runThreeDayBatch
} = require("../services/dataInjector");

const router = express.Router();

/**
 * GET /automation/status
 * View periodic injection status & history (Admin only)
 */
router.get("/status", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const status = await getSchedulerStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * POST /automation/run
 * Trigger an injection batch manually (Admin only)
 */
router.post("/run", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { mode } = req.body || {};
    let result;

    if (mode === "weekly") {
      result = await runWeeklyBatch(req.io);
    } else if (mode === "three_day") {
      result = await runThreeDayBatch(req.io);
    } else if (mode === "initial") {
      result = await runInitialBatch(req.io);
    } else {
      return res.status(400).json({
        message: "Mode must be 'three_day', 'weekly', or 'initial'"
      });
    }

    const status = await getSchedulerStatus();
    res.json({ result, status });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
