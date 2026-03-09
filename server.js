const express = require("express");
const cors = require("cors");
require("dotenv").config();

const logger = require("./logger");
const pool = require("./db");
const authService = require("./services/auth.service");

const fragranceRoutes = require("./routes/fragranceRoutes");
const collectionsRoute = require("./routes/collections");
const purchasesRoutes = require("./routes/purchases");
const aiFragranceRoutes = require("./routes/aiFragrance.routes");
const aiChemicalRoutes = require("./routes/aiChemical.routes");

const aromaRoutes = require("./routes/aromaChemical.routes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const chemicalDBRoutes = require("./routes/chemicalDB.routes");

const app = express();

/* ================= SERVER INFO ================= */

logger.info("Server starting...");
logger.info(`Node version: ${process.version}`);
logger.info(`CWD: ${process.cwd()}`);
logger.info(
  `ENV: PORT=${process.env.PORT}, DB_HOST=${process.env.DB_HOST}, DB_NAME=${process.env.DB_NAME}`
);

/* ================= CORS CONFIG ================= */

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : ["http://localhost:5173", "http://127.0.0.1:5173"];

logger.info(`CORS allowed origins: ${allowedOrigins.join(", ")}`);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  })
);

/* ================= BODY PARSER ================= */

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ================= REQUEST LOGGER ================= */

app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const ms = Date.now() - start;
    const origin = req.headers.origin || "-";

    const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms [origin: ${origin}]`;

    if (res.statusCode >= 500) {
      logger.error(line);
    } else if (res.statusCode >= 400) {
      logger.warn(line);
    } else {
      logger.info(line);
    }
  });

  next();
});

/* ================= STATIC FILES ================= */

app.use("/uploads", express.static("uploads"));

/* ================= API ROUTES ================= */

app.use("/api/collections", collectionsRoute);
app.use("/api/fragrance", fragranceRoutes);

app.use("/api/invoice", invoiceRoutes);
app.use("/api/aroma-chemicals", aromaRoutes);
app.use("/api/chemical-db", chemicalDBRoutes);
app.use("/api/purchases", purchasesRoutes);

app.use("/api/ai-fragrance", aiFragranceRoutes);
app.use("/api/ai-chemical", aiChemicalRoutes);

app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/products", require("./routes/products.routes"));
app.use("/api/customers", require("./routes/customers.routes"));
app.use("/api/orders", require("./routes/orders.routes"));
app.use("/api/batches", require("./routes/batches.routes"));
app.use("/api/adjustments", require("./routes/adjustments.routes"));
app.use("/api/staff", require("./routes/staff.routes"));

/* ================= HEALTH CHECK ================= */

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "SYS CRM Backend Running by SHAB" });
});

/* ================= GLOBAL ERROR HANDLER ================= */

app.use((err, req, res, next) => {
  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ success: false, error: "Internal server error" });
});

/* ================= SERVER START ================= */

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  try {
    await pool.query("SELECT 1");
    logger.info("Connected to MySQL");

    await authService.seedAdmin();
    logger.info("Admin seed check complete");

    logger.info(`Server running on port ${PORT}`);
  } catch (err) {
    console.error("Startup error:", err);
  }
});