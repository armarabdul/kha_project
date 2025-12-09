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
const {
  createBid,
  getBidsByJobId,
  getBidById,
  withdrawBid,
  rejectBid,
  acceptBid,
  acknowledgeJob,
} = require("../controllers/bidController");
const {
  createReview,
  getReviewsByJobId,
  getReviewsByFreelancer,
} = require("../controllers/reviewController");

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

// Bid routes
router.post("/jobs/:jobId/bids", createBid);
router.get("/jobs/:jobId/bids", getBidsByJobId);
router.get("/bids/:bidId", getBidById);
router.patch("/bids/:bidId/withdraw", withdrawBid);
router.patch("/bids/:bidId/reject", rejectBid);
router.post("/jobs/:jobId/accept-bid", acceptBid);
router.post("/jobs/:jobId/acknowledge", acknowledgeJob);

// Review routes
router.post("/jobs/:jobId/reviews", createReview);
router.get("/jobs/:jobId/reviews", getReviewsByJobId);
router.get("/reviews/freelancer/:address", getReviewsByFreelancer);

module.exports = router;

