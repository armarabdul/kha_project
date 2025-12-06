const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const {
  createJob,
  getJobById,
  getJobsByAddress,
  updateJobStatus,
  uploadToIPFS,
  createMetadata,
} = require("../controllers/jobController");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../../uploads"));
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

// Routes
router.post("/jobs", createJob);
router.get("/jobs/:id", getJobById);
router.get("/jobs/address/:address", getJobsByAddress);
router.patch("/jobs/:id", updateJobStatus);
router.post("/upload", upload.single("file"), uploadToIPFS);
router.post("/metadata", createMetadata);

module.exports = router;

