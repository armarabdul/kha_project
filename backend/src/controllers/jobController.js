const Job = require("../models/Job");
const fs = require("fs");
const path = require("path");

/**
 * Create a new job metadata
 */
const createJob = async (req, res) => {
  try {
    const { jobIdOnChain, title, description, clientAddress, freelancerAddress, metadataURI } =
      req.body;

    // Validation
    if (!jobIdOnChain || !title || !description || !clientAddress || !freelancerAddress || !metadataURI) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // Check if job already exists
    const existingJob = await Job.findOne({ jobIdOnChain });
    if (existingJob) {
      return res.status(400).json({
        success: false,
        message: "Job with this ID already exists",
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

    res.status(201).json({
      success: true,
      message: "Job created successfully",
      data: job,
    });
  } catch (error) {
    console.error("Error creating job:", error);
    res.status(500).json({
      success: false,
      message: "Error creating job",
      error: error.message,
    });
  }
};

/**
 * Get job by ID (includes metadata + chain status)
 */
const getJobById = async (req, res) => {
  try {
    const { id } = req.params;

    const job = await Job.findOne({ jobIdOnChain: parseInt(id) });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    res.status(200).json({
      success: true,
      data: job,
    });
  } catch (error) {
    console.error("Error fetching job:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching job",
      error: error.message,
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

    res.status(200).json({
      success: true,
      count: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("Error fetching jobs:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching jobs",
      error: error.message,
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

    const job = await Job.findOne({ jobIdOnChain: parseInt(id) });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (status) {
      job.status = status;
    }

    if (deliverableURI) {
      job.deliverableURI = deliverableURI;
    }

    await job.save();

    res.status(200).json({
      success: true,
      message: "Job updated successfully",
      data: job,
    });
  } catch (error) {
    console.error("Error updating job:", error);
    res.status(500).json({
      success: false,
      message: "Error updating job",
      error: error.message,
    });
  }
};

/**
 * Upload file to IPFS
 */
const uploadToIPFS = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const ipfs = req.app.locals.ipfs;

    if (!ipfs) {
      // Clean up uploaded file
      if (req.file && req.file.path) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error cleaning up file:", unlinkError);
        }
      }

      return res.status(503).json({
        success: false,
        message: "IPFS service not configured. Please set IPFS_API_URL in environment variables.",
      });
    }

    const filePath = req.file.path;
    const fileContent = fs.readFileSync(filePath);

    // Add file to IPFS
    const result = await ipfs.add(fileContent);

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    // Construct IPFS URI
    const ipfsURI = `ipfs://${result.cid.toString()}`;

    res.status(200).json({
      success: true,
      message: "File uploaded to IPFS successfully",
      data: {
        cid: result.cid.toString(),
        uri: ipfsURI,
        size: result.size,
      },
    });
  } catch (error) {
    console.error("Error uploading to IPFS:", error);

    // Clean up file if it exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error("Error cleaning up file:", unlinkError);
      }
    }

    res.status(500).json({
      success: false,
      message: "Error uploading to IPFS",
      error: error.message,
    });
  }
};

/**
 * Create metadata JSON and upload to IPFS
 */
const createMetadata = async (req, res) => {
  try {
    const { title, description, attachmentCID } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required",
      });
    }

    const ipfs = req.app.locals.ipfs;

    if (!ipfs) {
      return res.status(503).json({
        success: false,
        message: "IPFS service not configured. Please set IPFS_API_URL in environment variables.",
      });
    }

    // Create metadata object
    const metadata = {
      title,
      description,
      createdAt: new Date().toISOString(),
      ...(attachmentCID && { attachment: `ipfs://${attachmentCID}` }),
    };

    // Convert to JSON
    const metadataJSON = JSON.stringify(metadata, null, 2);

    // Upload to IPFS
    const result = await ipfs.add(metadataJSON);

    const metadataURI = `ipfs://${result.cid.toString()}`;

    res.status(200).json({
      success: true,
      message: "Metadata created and uploaded to IPFS",
      data: {
        metadataURI,
        cid: result.cid.toString(),
        metadata,
      },
    });
  } catch (error) {
    console.error("Error creating metadata:", error);
    res.status(500).json({
      success: false,
      message: "Error creating metadata",
      error: error.message,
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

