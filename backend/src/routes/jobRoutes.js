const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const {
  createJob,
  getJobById,
  getJobsByAddress,
  updateJobStatus,
  uploadToIPFS,
  createMetadata,
} = require("../controllers/jobController");

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log("📁 Created uploads directory:", uploadsDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept all file types
    cb(null, true);
  },
});

// Error handling middleware for multer errors
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    console.error("❌ Multer error:", err);
    return res.status(400).json({
      success: false,
      message: `File upload error: ${err.message}`,
      error: err.code === "LIMIT_FILE_SIZE" ? "File too large (max 10MB)" : err.message,
    });
  }
  if (err) {
    console.error("❌ Upload error:", err);
    return res.status(500).json({
      success: false,
      message: "File upload failed",
      error: err.message,
    });
  }
  next();
};

// Routes
router.post("/jobs", createJob);
router.get("/jobs/:id", getJobById);
router.get("/jobs/address/:address", getJobsByAddress);
router.patch("/jobs/:id", updateJobStatus);
router.post("/upload", upload.single("file"), handleMulterError, uploadToIPFS);
router.post("/metadata", createMetadata);

module.exports = router;

