const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const { runInitialBatch, getSchedulerStatus } = require("../services/dataInjector");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mern-shopsphere-final";

const run = async () => {
  try {
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    console.log("🚀 Injecting ~100 records (customers + orders)...");
    const result = await runInitialBatch(null);
    const status = await getSchedulerStatus();

    console.log(`✅ Inserted ${result.customersAdded} customers and ${result.ordersAdded} orders (${result.totalInserted} total).`);
    console.log("📊 Database totals:", status.totals);
    process.exit(0);
  } catch (error) {
    console.error("❌ Injection failed:", error.message);
    process.exit(1);
  }
};

run();
