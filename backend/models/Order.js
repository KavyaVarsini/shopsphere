const mongoose = require("mongoose");

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];
const ORDER_STATUSES = ["pending", "completed", "cancelled"];

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  product: {
    type: String,
    required: true,
    trim: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ORDER_STATUSES,
    default: "completed"
  },
  month: {
    type: String,
    enum: MONTHS,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

orderSchema.index({ status: 1, month: 1 });
orderSchema.index({ status: 1, userId: 1 });

module.exports = mongoose.model("Order", orderSchema);
