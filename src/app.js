
import express from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";

import prisma from "./config/database.js";
import swaggerSpec from "./config/swagger.js";

import authRoutes from "./routes/auth.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import debtRoutes from "./routes/debt.routes.js";

import {
  debtRepaymentRoutes,
  repaymentRoutes,
} from "./routes/repayment.routes.js";

import dashboardRoutes from "./routes/dashboard.routes.js";
import auditRoutes from "./routes/audit.routes.js";

import { authenticate } from "./middlewares/auth.middleware.js";

const app = express();

// ========================================
// Security and Global Middlewares
// ========================================

if (process.env.NODE_ENV === "production") {
  app.use(helmet());
} else {
  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
}

app.use(express.json({ limit: "100kb" }));

// ========================================
// Swagger API Documentation
// Development only
// ========================================

if (process.env.NODE_ENV !== "production") {
  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
  );
}

// ========================================
// Public Health Check
// ========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Debt Management API is running",
    timestamp: new Date().toISOString(),
  });
});

// ========================================
// Authentication Routes
// ========================================

app.use("/api/auth", authRoutes);

// ========================================
// Contacts Routes
// ========================================

app.use("/api/contacts", contactRoutes);

// ========================================
// Debts Routes
// ========================================

app.use("/api/debts", debtRoutes);

// ========================================
// Debt Repayment Routes
// ========================================

app.use("/api/debts", debtRepaymentRoutes);

// ========================================
// Repayment Management Routes
// ========================================

app.use("/api/repayments", repaymentRoutes);

// ========================================
// Dashboard Routes
// ========================================

app.use("/api/dashboard", dashboardRoutes);

// ========================================
// Audit Logs Routes
// ========================================

app.use("/api/audit", auditRoutes);

// ========================================
// Protected Current User Route
// ========================================

app.get("/api/auth/me", authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication successful",
    user: req.user,
  });
});

// ========================================
// Protected Database Check
// ========================================

app.get("/api/db-check", authenticate, async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "Database connected successfully",
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// 404 Not Found Handler
// ========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ========================================
// Global Error Handler
// ========================================

app.use((err, req, res, next) => {
  console.error("Global Error:", err);

  if (res.headersSent) {
    return next(err);
  }

  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    "body" in err
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON format",
    });
  }

  if (err.status === 413) {
    return res.status(413).json({
      success: false,
      message: "Request body is too large",
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode < 600
      ? err.statusCode
      : 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : err.message || "Request failed",
  });
});

export default app;
