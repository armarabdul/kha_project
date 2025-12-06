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

// Routes
app.use("/api", jobRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
    ipfsConfigured: !!app.locals.ipfs,
  });
});

// Initialize IPFS and start server
(async () => {
  try {
    // Initialize IPFS client using dynamic import (ESM module)
    if (process.env.IPFS_API_URL) {
      console.log("📦 Initializing IPFS client...");
      const ipfsModule = await import("ipfs-http-client");
      const { create } = ipfsModule;
      
      // Configure IPFS client with authentication if provided
      const ipfsConfig = { url: process.env.IPFS_API_URL };
      
      // Add Infura authentication if credentials are provided
      if (process.env.IPFS_PROJECT_ID && process.env.IPFS_PROJECT_SECRET) {
        ipfsConfig.headers = {
          authorization: `Basic ${Buffer.from(
            `${process.env.IPFS_PROJECT_ID}:${process.env.IPFS_PROJECT_SECRET}`
          ).toString("base64")}`,
        };
      }
      
      const ipfs = create(ipfsConfig);
      app.locals.ipfs = ipfs;
      console.log("✅ IPFS client initialized");
    } else {
      console.log("⚠️  IPFS_API_URL not set - IPFS features will be disabled");
      app.locals.ipfs = null;
    }

    // MongoDB connection
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/freelance-platform";

    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Start server
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 Health check: http://localhost:${PORT}/health`);
      console.log(`📝 API endpoints: http://localhost:${PORT}/api`);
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
    process.exit(1);
  }
})();

