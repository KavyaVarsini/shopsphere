const bcrypt = require("bcryptjs");
const User = require("../models/User");

const DEMO_ADMIN_USERNAME = "adminshopsphere";
const DEMO_ADMIN_EMAIL = "adminshopsphere@shopsphere.com";
const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || "shopsphere@2511";

async function ensureAdminAccounts() {
  try {
    // 1. Ensure Demo Admin (read-only) exists
    const existingDemo = await User.findOne({
      $or: [{ username: DEMO_ADMIN_USERNAME }, { email: DEMO_ADMIN_EMAIL }]
    });

    if (!existingDemo) {
      const hashedDemoPassword = await bcrypt.hash(DEMO_ADMIN_PASSWORD, 10);
      await User.create({
        name: "Demo Admin",
        username: DEMO_ADMIN_USERNAME,
        email: DEMO_ADMIN_EMAIL,
        password: hashedDemoPassword,
        role: "demo_admin"
      });
      console.log("✅ Provisioned Demo Admin account (adminshopsphere)");
    } else if (existingDemo.role !== "demo_admin" || existingDemo.username !== DEMO_ADMIN_USERNAME) {
      existingDemo.role = "demo_admin";
      existingDemo.username = DEMO_ADMIN_USERNAME;
      await existingDemo.save();
    }

    // 2. Ensure Main Admin exists when configured via environment variables
    const mainEmail = process.env.MAIN_ADMIN_EMAIL?.trim().toLowerCase();
    const mainPassword = process.env.MAIN_ADMIN_PASSWORD;

    if (mainEmail && mainPassword) {
      const hashedMainPassword = await bcrypt.hash(mainPassword, 10);
      const existingMain = await User.findOne({ email: mainEmail });

      if (!existingMain) {
        await User.create({
          name: "Main Admin",
          email: mainEmail,
          password: hashedMainPassword,
          role: "admin"
        });
        console.log(`✅ Provisioned Main Admin account (${mainEmail})`);
      } else {
        existingMain.role = "admin";
        existingMain.password = hashedMainPassword;
        await existingMain.save();
      }
    }
  } catch (error) {
    console.error("⚠️ Admin account bootstrap failed:", error.message);
  }
}

module.exports = { ensureAdminAccounts };
