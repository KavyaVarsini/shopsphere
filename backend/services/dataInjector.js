const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const InjectionState = require("../models/InjectionState");
const defaultProducts = require("../data/defaultProducts");

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Diya", "Ananya", "Rohan", "Priya", "Kabir",
  "Meera", "Ishaan", "Neha", "Siddharth", "Kavya", "Arjun", "Tanvi", "Nikhil",
  "Sanya", "Varun", "Pooja", "Karan", "Ritika", "Dev", "Shruti", "Harsh"
];

const LAST_NAMES = [
  "Sharma", "Patel", "Nair", "Reddy", "Verma", "Kapoor", "Iyer", "Mehta",
  "Gupta", "Joshi", "Malhotra", "Kulkarni", "Bhat", "Desai", "Rao", "Menon"
];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

async function ensureCatalogProducts() {
  const existing = await Product.find();
  if (existing.length > 0) {
    return existing;
  }
  await Product.insertMany(defaultProducts, { ordered: false }).catch(() => {});
  return Product.find();
}

async function getOrCreateState() {
  let state = await InjectionState.findOne({ key: "default" });
  if (!state) {
    state = await InjectionState.create({ key: "default" });
  }
  return state;
}

async function recordHistory(state, entry) {
  state.history = [entry, ...state.history].slice(0, 20);
  await state.save();
}

async function injectCustomers(count) {
  const existingEmails = new Set(
    (await User.find({}, "email")).map((u) => u.email.toLowerCase())
  );
  const hashedPassword = await bcrypt.hash("user123", 10);
  const batchTag = Date.now().toString(36).slice(-4);
  const newUsers = [];

  for (let i = 0; i < count; i++) {
    const first = pickRandom(FIRST_NAMES);
    const last = pickRandom(LAST_NAMES);
    const baseEmail = `${first.toLowerCase()}.${last.toLowerCase()}`;
    let email = `${baseEmail}@shopsphere.com`;
    let suffix = 1;

    while (existingEmails.has(email)) {
      email = `${baseEmail}.${batchTag}${suffix}@shopsphere.com`;
      suffix++;
    }

    existingEmails.add(email);
    newUsers.push({
      name: `${first} ${last}`,
      email,
      password: hashedPassword,
      role: "user"
    });
  }

  if (newUsers.length === 0) return [];
  return User.insertMany(newUsers);
}

async function injectOrders(count, { currentMonthOnly = false } = {}) {
  const [customers, products] = await Promise.all([
    User.find({ role: "user" }),
    ensureCatalogProducts()
  ]);

  let customerPool = customers;
  if (customerPool.length === 0) {
    customerPool = await injectCustomers(5);
  }

  const currentMonthIndex = new Date().getMonth();
  const newOrders = [];

  for (let i = 0; i < count; i++) {
    const customer = pickRandom(customerPool);
    const product = pickRandom(products);
    const roll = Math.random();
    const status = roll < 0.8 ? "completed" : roll < 0.94 ? "pending" : "cancelled";
    const month = currentMonthOnly
      ? MONTHS[currentMonthIndex]
      : pickRandom(MONTHS);

    newOrders.push({
      userId: customer._id,
      product: product.name,
      amount: product.price,
      status,
      month
    });
  }

  if (newOrders.length === 0) return [];
  return Order.insertMany(newOrders);
}

async function runInitialBatch(io = null) {
  await ensureCatalogProducts();
  const customers = await injectCustomers(15);
  const orders = await injectOrders(85, { currentMonthOnly: false });

  const now = new Date();
  const state = await getOrCreateState();
  state.lastInitialRunAt = now;
  state.lastWeeklyRunAt = now;
  state.lastThreeDayRunAt = now;

  await recordHistory(state, {
    type: "initial",
    customersAdded: customers.length,
    ordersAdded: orders.length,
    note: `Initial bulk load (${customers.length} customers + ${orders.length} orders)`,
    executedAt: now
  });

  if (io) {
    io.emit("new-order");
  }

  return {
    customersAdded: customers.length,
    ordersAdded: orders.length,
    totalInserted: customers.length + orders.length
  };
}

async function runWeeklyBatch(io = null) {
  await ensureCatalogProducts();
  const customerCount = randomInt(3, 5);
  const orderCount = randomInt(10, 15);

  const customers = await injectCustomers(customerCount);
  const orders = await injectOrders(orderCount, { currentMonthOnly: true });

  const now = new Date();
  const state = await getOrCreateState();
  state.lastWeeklyRunAt = now;

  await recordHistory(state, {
    type: "weekly",
    customersAdded: customers.length,
    ordersAdded: orders.length,
    note: `Weekly sync (${customers.length} new customers + ${orders.length} entries)`,
    executedAt: now
  });

  if (io) {
    io.emit("new-order");
  }

  return {
    customersAdded: customers.length,
    ordersAdded: orders.length
  };
}

async function runThreeDayBatch(io = null) {
  await ensureCatalogProducts();
  const entryCount = randomInt(10, 20);
  const orders = await injectOrders(entryCount, { currentMonthOnly: true });

  const now = new Date();
  const state = await getOrCreateState();
  state.lastThreeDayRunAt = now;

  await recordHistory(state, {
    type: "three_day",
    customersAdded: 0,
    ordersAdded: orders.length,
    note: `3-day entry batch (${orders.length} orders added)`,
    executedAt: now
  });

  if (io) {
    io.emit("new-order");
  }

  return {
    customersAdded: 0,
    ordersAdded: orders.length
  };
}

async function checkAndRunDueSchedules(io = null) {
  const state = await getOrCreateState();
  const now = Date.now();
  const results = [];

  if (!state.lastWeeklyRunAt || now - state.lastWeeklyRunAt.getTime() >= SEVEN_DAYS_MS) {
    const res = await runWeeklyBatch(io);
    results.push({ type: "weekly", ...res });
  }

  if (!state.lastThreeDayRunAt || now - state.lastThreeDayRunAt.getTime() >= THREE_DAYS_MS) {
    const res = await runThreeDayBatch(io);
    results.push({ type: "three_day", ...res });
  }

  return results;
}

let schedulerTimer = null;

function startScheduler(getIO) {
  if (schedulerTimer) return;

  const runCheck = async () => {
    try {
      const io = typeof getIO === "function" ? getIO() : null;
      const executed = await checkAndRunDueSchedules(io);
      if (executed.length > 0) {
        console.log("🕒 Scheduled data injection completed:", executed);
      }
    } catch (error) {
      console.error("⚠️ Scheduled injection check failed:", error.message);
    }
  };

  // Run initial due check shortly after startup, then hourly
  setTimeout(runCheck, 5000).unref();
  schedulerTimer = setInterval(runCheck, 60 * 60 * 1000);
  schedulerTimer.unref();
}

async function getSchedulerStatus() {
  const [state, totalUsers, totalOrders, totalProducts] = await Promise.all([
    getOrCreateState(),
    User.countDocuments({ role: "user" }),
    Order.countDocuments(),
    Product.countDocuments()
  ]);

  const nextWeeklyRunAt = state.lastWeeklyRunAt
    ? new Date(state.lastWeeklyRunAt.getTime() + SEVEN_DAYS_MS)
    : new Date();
  const nextThreeDayRunAt = state.lastThreeDayRunAt
    ? new Date(state.lastThreeDayRunAt.getTime() + THREE_DAYS_MS)
    : new Date();

  return {
    lastInitialRunAt: state.lastInitialRunAt,
    lastWeeklyRunAt: state.lastWeeklyRunAt,
    lastThreeDayRunAt: state.lastThreeDayRunAt,
    nextWeeklyRunAt,
    nextThreeDayRunAt,
    history: state.history,
    totals: {
      customers: totalUsers,
      orders: totalOrders,
      products: totalProducts
    }
  };
}

module.exports = {
  runInitialBatch,
  runWeeklyBatch,
  runThreeDayBatch,
  checkAndRunDueSchedules,
  startScheduler,
  getSchedulerStatus
};
