const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const productRoutes = require("./routes/productRoutes");
const automationRoutes = require("./routes/automationRoutes");
const { initSocket, getIO } = require("./sockets/socket");
const { startScheduler } = require("./services/dataInjector");
const { ensureAdminAccounts } = require("./services/ensureAdminAccounts");
const userRoutes = require("./routes/userRoutes");

dotenv.config();

const app = express();
const server = http.createServer(app);

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : null;

const corsOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  if (allowedOrigins) {
    return allowedOrigins.includes(origin)
      ? callback(null, true)
      : callback(new Error("Not allowed by CORS"));
  }
  if (
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
  ) {
    return callback(null, true);
  }
  return callback(new Error("Not allowed by CORS"));
};

// Middleware
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());

// Database
connectDB();

// Initialize Socket.IO before routes so req.io is available in handlers
initSocket(server, corsOrigin);
app.use((req, res, next) => {
  req.io = getIO();
  next();
});

// Routes
app.use("/auth", authRoutes);
app.use("/orders", orderRoutes);
app.use("/analytics", analyticsRoutes);
app.use("/users", userRoutes);
app.use("/products", productRoutes);
app.use("/automation", automationRoutes);

// Health / test route
app.get("/", (req, res) => {
  res.send("ShopSphere Backend API Running 🚀");
});

// Start server and scheduled 3-day / weekly injectors
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  ensureAdminAccounts();
  startScheduler(getIO);
});
