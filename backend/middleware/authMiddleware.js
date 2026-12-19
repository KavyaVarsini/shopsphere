const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Server auth configuration error" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    if (
      decoded.role === "demo_admin" &&
      !["GET", "HEAD", "OPTIONS"].includes(req.method)
    ) {
      return res.status(403).json({
        message: "Demo admin is read-only. Sign in with the main admin account to make changes."
      });
    }

    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};

module.exports = authMiddleware;
