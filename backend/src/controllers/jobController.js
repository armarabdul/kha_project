const Job = require("../models/Job");
const fs = require("fs");
const path = require("path");

/**
 * Create a new job metadata
 */
const createJob = async (req, res) => {
  try {
    console.log("📝 Creating job with data:", JSON.stringify(req.body, null, 2));
    
    const { jobIdOnChain, title, description, clientAddress, freelancerAddress, metadataURI } =
      req.body;

    // Validation
    if (!jobIdOnChain || !title || !description || !clientAddress || !freelancerAddress || !metadataURI) {
      console.error("❌ Missing required fields:", {
        jobIdOnChain: !!jobIdOnChain,
        title: !!title,
        description: !!description,
        clientAddress: !!clientAddress,
        freelancerAddress: !!freelancerAddress,
        metadataURI: !!metadataURI,
      });
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        details: {
          jobIdOnChain: !jobIdOnChain ? "required" : "provided",
          title: !title ? "required" : "provided",
          description: !description ? "required" : "provided",
          clientAddress: !clientAddress ? "required" : "provided",
          freelancerAddress: !freelancerAddress ? "required" : "provided",
          metadataURI: !metadataURI ? "required" : "provided",
        },
      });
    }

    // Check if job already exists
    const existingJob = await Job.findOne({ jobIdOnChain });
    if (existingJob) {
      console.warn("⚠️  Job already exists:", jobIdOnChain);
      return res.status(400).json({
        success: false,
        message: "Job with this ID already exists",
        jobId: jobIdOnChain,
      });
    }

    // Create new job
    const job = new Job({
      jobIdOnChain,
      title,
      description,
      clientAddress: clientAddress.toLowerCase(),
      freelancerAddress: freelancerAddress.toLowerCase(),
      metadataURI,
      status: "Open",
    });

    await job.save();
    console.log("✅ Job created successfully:", jobIdOnChain);

    res.status(201).json({
      success: true,
      message: "Job created successfully",
      data: job,
    });
  } catch (error) {
    console.error("❌ Error creating job:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error creating job",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Get job by ID (includes metadata + chain status)
 */
const getJobById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("🔍 Fetching job:", id);

    const job = await Job.findOne({ jobIdOnChain: parseInt(id) });

    if (!job) {
      console.warn("⚠️  Job not found:", id);
      return res.status(404).json({
        success: false,
        message: "Job not found",
        jobId: id,
      });
    }

    res.status(200).json({
      success: true,
      data: job,
    });
  } catch (error) {
    console.error("❌ Error fetching job:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error fetching job",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Get all jobs for a specific address (client or freelancer)
 */
const getJobsByAddress = async (req, res) => {
  try {
    const { address } = req.params;
    const { role } = req.query; // 'client' or 'freelancer'
    console.log("🔍 Fetching jobs for address:", address, "role:", role);

    let query = {};
    if (role === "client") {
      query.clientAddress = address.toLowerCase();
    } else if (role === "freelancer") {
      query.freelancerAddress = address.toLowerCase();
    } else {
      // Get both
      query = {
        $or: [
          { clientAddress: address.toLowerCase() },
          { freelancerAddress: address.toLowerCase() },
        ],
      };
    }

    const jobs = await Job.find(query).sort({ createdAt: -1 });
    console.log("✅ Found", jobs.length, "jobs");

    res.status(200).json({
      success: true,
      count: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("❌ Error fetching jobs:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error fetching jobs",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Update job status
 */
const updateJobStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, deliverableURI } = req.body;
    console.log("📝 Updating job:", id, { status, deliverableURI });

    const job = await Job.findOne({ jobIdOnChain: parseInt(id) });

    if (!job) {
      console.warn("⚠️  Job not found:", id);
      return res.status(404).json({
        success: false,
        message: "Job not found",
        jobId: id,
      });
    }

    if (status) {
      job.status = status;
    }

    if (deliverableURI) {
      job.deliverableURI = deliverableURI;
    }

    await job.save();
    console.log("✅ Job updated successfully:", id);

    res.status(200).json({
      success: true,
      message: "Job updated successfully",
      data: job,
    });
  } catch (error) {
    console.error("❌ Error updating job:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error updating job",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Upload file to IPFS
 */
const uploadToIPFS = async (req, res) => {
  let filePath = null;
  try {
    console.log("📤 Upload request received");
    console.log("📤 File info:", req.file ? {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
    } : "No file");

    if (!req.file) {
      console.error("❌ No file in request");
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
        details: "Please ensure the file field is named 'file' and contains a valid file",
      });
    }

    filePath = req.file.path;
    const ipfs = req.app.locals.ipfs;

    if (!ipfs) {
      console.error("❌ IPFS not configured");
      // Clean up uploaded file
      if (filePath) {
        try {
          fs.unlinkSync(filePath);
        } catch (unlinkError) {
          console.error("❌ Error cleaning up file:", unlinkError);
        }
      }

      return res.status(503).json({
        success: false,
        message: "IPFS service not configured",
        details: "Please set IPFS_API_URL in environment variables. Expected: http://127.0.0.1:5001/api/v0",
        ipfsConfigured: false,
      });
    }

    console.log("📡 IPFS client available, reading file:", filePath);
    
    // Verify file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found at path: ${filePath}`);
    }

    const fileContent = fs.readFileSync(filePath);
    console.log("📡 File read successfully, size:", fileContent.length, "bytes");

    // Add file to IPFS
    console.log("📡 Uploading to IPFS...");
    const result = await ipfs.add(fileContent);
    console.log("📡 IPFS add result:", JSON.stringify(result, null, 2));

    // Handle different result structures
    let cid;
    if (result.cid) {
      cid = typeof result.cid.toString === 'function' ? result.cid.toString() : String(result.cid);
    } else if (result.path) {
      cid = result.path;
    } else {
      throw new Error("Invalid IPFS result: missing CID");
    }

    console.log("✅ File uploaded to IPFS, CID:", cid);

    // Clean up uploaded file
    try {
      fs.unlinkSync(filePath);
      console.log("✅ Temporary file cleaned up");
    } catch (unlinkError) {
      console.error("⚠️  Error cleaning up file (non-critical):", unlinkError);
    }

    // Construct IPFS URI
    const ipfsURI = `ipfs://${cid}`;

    res.status(200).json({
      success: true,
      message: "File uploaded to IPFS successfully",
      data: {
        cid: cid,
        uri: ipfsURI,
        size: result.size || fileContent.length,
      },
    });
  } catch (error) {
    console.error("❌ Error uploading to IPFS:", error);
    console.error("❌ Error message:", error.message);
    console.error("❌ Stack trace:", error.stack);
    console.error("❌ Error details:", {
      name: error.name,
      code: error.code,
      cause: error.cause,
    });

    // Clean up file if it exists
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
        console.log("✅ Cleaned up file after error");
      } catch (unlinkError) {
        console.error("❌ Error cleaning up file:", unlinkError);
      }
    }

    // Provide more specific error messages
    let errorMessage = error.message;
    let errorDetails = error.message;

    if (error.message && error.message.includes("ECONNREFUSED")) {
      errorMessage = "Cannot connect to IPFS node";
      errorDetails = `IPFS node is not running or not accessible at ${process.env.IPFS_API_URL}. Please ensure IPFS daemon is running.`;
    } else if (error.message && error.message.includes("ENOTFOUND")) {
      errorMessage = "IPFS node host not found";
      errorDetails = `Cannot resolve IPFS host. Check IPFS_API_URL: ${process.env.IPFS_API_URL}`;
    } else if (error.message && error.message.includes("project id")) {
      errorMessage = "Infura authentication error";
      errorDetails = "Backend is trying to use Infura. Ensure IPFS_API_URL points to local node: http://127.0.0.1:5001/api/v0";
    }

    res.status(500).json({
      success: false,
      message: "Error uploading to IPFS",
      error: errorMessage,
      details: errorDetails,
      ipfsUrl: process.env.IPFS_API_URL,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Create metadata JSON and upload to IPFS
 */
const createMetadata = async (req, res) => {
  try {
    console.log("📝 Creating metadata with data:", JSON.stringify(req.body, null, 2));
    
    const { title, description, attachmentCID } = req.body;

    if (!title || !description) {
      console.error("❌ Missing required fields:", { title: !!title, description: !!description });
      return res.status(400).json({
        success: false,
        message: "Title and description are required",
        details: {
          title: !title ? "required" : "provided",
          description: !description ? "required" : "provided",
        },
      });
    }

    const ipfs = req.app.locals.ipfs;

    if (!ipfs) {
      console.error("❌ IPFS not configured");
      return res.status(503).json({
        success: false,
        message: "IPFS service not configured",
        details: "Please set IPFS_API_URL in environment variables. Expected: http://127.0.0.1:5001/api/v0",
        ipfsConfigured: false,
      });
    }

    console.log("📡 IPFS client available");

    // Create metadata object
    const metadata = {
      title,
      description,
      createdAt: new Date().toISOString(),
      ...(attachmentCID && { attachment: `ipfs://${attachmentCID}` }),
    };

    console.log("📝 Metadata object created:", JSON.stringify(metadata, null, 2));

    // Convert to JSON string, then to Buffer
    const metadataJSON = JSON.stringify(metadata, null, 2);
    const buffer = Buffer.from(metadataJSON, 'utf-8');
    console.log("📝 Buffer created, size:", buffer.length, "bytes");

    // Upload to IPFS using buffer
    console.log("📡 Uploading metadata to IPFS...");
    const result = await ipfs.add(buffer);
    console.log("📡 IPFS add result:", JSON.stringify(result, null, 2));

    // Handle different result structures
    let cid;
    if (result.cid) {
      cid = typeof result.cid.toString === 'function' ? result.cid.toString() : String(result.cid);
    } else if (result.path) {
      cid = result.path;
    } else {
      throw new Error("Invalid IPFS result: missing CID");
    }

    console.log("✅ Metadata uploaded to IPFS, CID:", cid);

    const metadataURI = `ipfs://${cid}`;

    res.status(200).json({
      success: true,
      message: "Metadata created and uploaded to IPFS",
      data: {
        metadataURI,
        cid: cid,
        metadata,
      },
    });
  } catch (error) {
    console.error("❌ Error creating metadata:", error);
    console.error("❌ Error message:", error.message);
    console.error("❌ Stack trace:", error.stack);
    console.error("❌ Error details:", {
      name: error.name,
      code: error.code,
      cause: error.cause,
    });

    // Provide more specific error messages
    let errorMessage = error.message;
    let errorDetails = error.message;

    if (error.message && error.message.includes("ECONNREFUSED")) {
      errorMessage = "Cannot connect to IPFS node";
      errorDetails = `IPFS node is not running or not accessible at ${process.env.IPFS_API_URL}. Please ensure IPFS daemon is running.`;
    } else if (error.message && error.message.includes("ENOTFOUND")) {
      errorMessage = "IPFS node host not found";
      errorDetails = `Cannot resolve IPFS host. Check IPFS_API_URL: ${process.env.IPFS_API_URL}`;
    } else if (error.message && error.message.includes("project id")) {
      errorMessage = "Infura authentication error";
      errorDetails = "Backend is trying to use Infura. Ensure IPFS_API_URL points to local node: http://127.0.0.1:5001/api/v0";
    }

    res.status(500).json({
      success: false,
      message: "Error creating metadata",
      error: errorMessage,
      details: errorDetails,
      ipfsUrl: process.env.IPFS_API_URL,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

module.exports = {
  createJob,
  getJobById,
  getJobsByAddress,
  updateJobStatus,
  uploadToIPFS,
  createMetadata,
};

