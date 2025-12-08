const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const jobRoutes = require("./src/routes/jobRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body ? `Body: ${JSON.stringify(req.body).substring(0, 100)}` : '');
  next();
});

// Routes
app.use("/api", jobRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
    ipfsConfigured: !!app.locals.ipfs,
    ipfsUrl: process.env.IPFS_API_URL || "not set",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("❌ Unhandled error:", err);
  console.error("❌ Stack trace:", err.stack);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: err.message,
    details: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

// Initialize IPFS and start server
(async () => {
  try {
    // Initialize IPFS client using dynamic import (ESM module)
    if (process.env.IPFS_API_URL) {
      console.log("📦 Initializing IPFS client...");
      console.log("📡 IPFS_API_URL:", process.env.IPFS_API_URL);
      
      const ipfsModule = await import("ipfs-http-client");
      const { create } = ipfsModule;
      
      // Configure IPFS client - use ONLY local IPFS node
      const ipfs = create({ url: process.env.IPFS_API_URL });
      app.locals.ipfs = ipfs;
      
      // Test IPFS connection
      try {
        const testResult = await ipfs.version();
        console.log("✅ IPFS client initialized");
        console.log("✅ IPFS version:", testResult.version);
        console.log("✅ IPFS connected to:", process.env.IPFS_API_URL);
      } catch (testError) {
        console.error("⚠️  IPFS client created but connection test failed:", testError.message);
        console.error("⚠️  Ensure IPFS daemon is running at:", process.env.IPFS_API_URL);
      }
    } else {
      console.log("⚠️  IPFS_API_URL not set - IPFS features will be disabled");
      app.locals.ipfs = null;
    }

    // MongoDB connection
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/freelance-platform";
    console.log("📦 Connecting to MongoDB:", MONGODB_URI.replace(/\/\/.*@/, '//***@'));

    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Start server
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 Health check: http://localhost:${PORT}/health`);
      console.log(`📝 API endpoints: http://localhost:${PORT}/api`);
      console.log(`📤 Upload endpoint: http://localhost:${PORT}/api/upload`);
      console.log(`📝 Metadata endpoint: http://localhost:${PORT}/api/metadata`);
    });

    // Graceful shutdown
    process.on("SIGTERM", async () => {
      console.log("SIGTERM signal received: closing HTTP server");
      if (app.locals.ipfs) {
        // IPFS client cleanup if needed
      }
      await mongoose.connection.close();
      process.exit(0);
    });
  } catch (error) {
    console.error("❌ Error starting server:", error);
    console.error("❌ Stack trace:", error.stack);
    process.exit(1);
  }
})();

