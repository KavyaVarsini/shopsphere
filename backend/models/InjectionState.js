const mongoose = require("mongoose");

const injectionHistorySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["initial", "weekly", "three_day"],
      required: true
    },
    customersAdded: {
      type: Number,
      default: 0
    },
    ordersAdded: {
      type: Number,
      default: 0
    },
    note: {
      type: String,
      default: ""
    },
    executedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const injectionStateSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true
    },
    lastInitialRunAt: {
      type: Date,
      default: null
    },
    lastWeeklyRunAt: {
      type: Date,
      default: null
    },
    lastThreeDayRunAt: {
      type: Date,
      default: null
    },
    history: {
      type: [injectionHistorySchema],
      default: []
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("InjectionState", injectionStateSchema);
