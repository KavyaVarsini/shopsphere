const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const defaultProducts = require("../data/defaultProducts");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mern-shopsphere-final";

const seedData = async () => {
  try {
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // Clear existing data
    console.log("🧹 Clearing existing Users, Products, and Orders...");
    await User.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
    console.log("✅ Collections cleared");

    // Seed Products
    console.log("🛍️ Seeding product catalog...");
    const products = await Product.insertMany(defaultProducts);
    console.log(`✅ Created ${products.length} products`);

    // Hash passwords
    const mainAdminEmail = (process.env.MAIN_ADMIN_EMAIL || "owner@shopsphere.com").trim().toLowerCase();
    const generatedFallback = `SS-${crypto.randomBytes(9).toString("base64url")}`;
    const mainAdminRawPassword = process.env.MAIN_ADMIN_PASSWORD || generatedFallback;
    const adminPassword = await bcrypt.hash(mainAdminRawPassword, 10);
    const demoAdminPassword = await bcrypt.hash(process.env.DEMO_ADMIN_PASSWORD || "shopsphere@2511", 10);
    const userPassword = await bcrypt.hash("user123", 10);

    // Create Users
    console.log("👤 Creating users...");
    const users = await User.insertMany([
      {
        name: "Main Admin",
        email: mainAdminEmail,
        password: adminPassword,
        role: "admin"
      },
      {
        name: "Demo Admin",
        username: "adminshopsphere",
        email: "adminshopsphere@shopsphere.com",
        password: demoAdminPassword,
        role: "demo_admin"
      },
      {
        name: "John Doe",
        email: "john@shopsphere.com",
        password: userPassword,
        role: "user"
      },
      {
        name: "Jane Smith",
        email: "jane@shopsphere.com",
        password: userPassword,
        role: "user"
      },
      {
        name: "Bob Johnson",
        email: "bob@shopsphere.com",
        password: userPassword,
        role: "user"
      },
      {
        name: "Alice Brown",
        email: "alice@shopsphere.com",
        password: userPassword,
        role: "user"
      }
    ]);
    console.log(`✅ Created ${users.length} users (Main Admin + Demo Admin + Customers)`);
    if (!process.env.MAIN_ADMIN_PASSWORD) {
      console.log(`🔑 Generated Main Admin credentials -> Email: ${mainAdminEmail} | Password: ${mainAdminRawPassword}`);
    }

    const admin = users[0];
    const john = users[2];
    const jane = users[3];
    const bob = users[4];
    const alice = users[5];

    // Create Sample Orders using seeded catalog products
    console.log("📦 Seeding orders...");
    const orders = [
      // John's orders
      { userId: john._id, product: "MacBook Pro 14 M4", amount: 169900, status: "completed", month: "Jan" },
      { userId: john._id, product: "iPhone 16 Pro", amount: 119900, status: "completed", month: "Feb" },
      { userId: john._id, product: "Keychron Q1 Pro Mechanical", amount: 18500, status: "completed", month: "Mar" },
      { userId: john._id, product: "Logitech MX Master 3S", amount: 9995, status: "completed", month: "Jul" },

      // Jane's orders (High Spender)
      { userId: jane._id, product: "iPad Pro 13 M4", amount: 129900, status: "completed", month: "Jan" },
      { userId: jane._id, product: "Apple Watch Ultra 2", amount: 89900, status: "completed", month: "May" },
      { userId: jane._id, product: "AirPods Max USB-C", amount: 59900, status: "completed", month: "May" },
      { userId: jane._id, product: "27-inch 4K Studio Monitor", amount: 42500, status: "completed", month: "Aug" },
      { userId: jane._id, product: "Samsung Galaxy S24 Ultra", amount: 124900, status: "completed", month: "Nov" },

      // Bob's orders
      { userId: bob._id, product: "Dell XPS 15 OLED", amount: 145000, status: "completed", month: "Mar" },
      { userId: bob._id, product: "Keychron Q1 Pro Mechanical", amount: 18500, status: "completed", month: "Apr" },
      { userId: bob._id, product: "Bose QuietComfort Ultra", amount: 35900, status: "completed", month: "Jun" },
      { userId: bob._id, product: "27-inch 4K Studio Monitor", amount: 42500, status: "completed", month: "Sep" },
      { userId: bob._id, product: "ThinkPad X1 Carbon Gen 12", amount: 152000, status: "completed", month: "Dec" },

      // Alice's orders
      { userId: alice._id, product: "Sony WH-1000XM5", amount: 29990, status: "completed", month: "Feb" },
      { userId: alice._id, product: "Google Pixel 9 Pro", amount: 99900, status: "completed", month: "Jun" },
      { userId: alice._id, product: "Standing Desk Pro", amount: 45000, status: "completed", month: "Oct" },
      { userId: alice._id, product: "Garmin Fenix 8 AMOLED", amount: 84900, status: "completed", month: "Nov" },

      // Admin & pending/cancelled samples for realistic order management
      { userId: admin._id, product: "Keychron Q1 Pro Mechanical", amount: 18500, status: "completed", month: "Apr" },
      { userId: admin._id, product: "Bose QuietComfort Ultra", amount: 35900, status: "completed", month: "Aug" },
      { userId: john._id, product: "Garmin Fenix 8 AMOLED", amount: 84900, status: "pending", month: "Dec" },
      { userId: alice._id, product: "Logitech MX Master 3S", amount: 9995, status: "cancelled", month: "Oct" }
    ];

    await Order.insertMany(orders);
    console.log(`✅ Seeded ${orders.length} orders across months`);

    console.log("🎉 Database seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error.message);
    process.exit(1);
  }
};

seedData();
