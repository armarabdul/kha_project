const Bid = require("../models/Bid");
const Job = require("../models/Job");
const mongoose = require("mongoose");

/**
 * Create a new bid for a job
 * POST /api/jobs/:jobId/bids
 */
const createBid = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { bidderAddress, amount, currency, coverLetter, attachments } = req.body;

    console.log("📝 Creating bid for job:", jobId, "by:", bidderAddress);

    // Validation
    if (!bidderAddress || !amount) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        error: "bidderAddress and amount are required",
      });
    }

    const jobIdNum = parseInt(jobId);
    if (isNaN(jobIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid jobId",
        error: "jobId must be a number",
      });
    }

    // Check if job exists (optional - still allow bid creation even if job not in DB)
    let job = await Job.findOne({ jobIdOnChain: jobIdNum });
    let jobObjectId = null;
    if (job) {
      jobObjectId = job._id;
    }

    // Check if bidder already has an open bid for this job
    const existingBid = await Bid.findOne({
      jobId: jobIdNum,
      bidderAddress: bidderAddress.toLowerCase(),
      status: "OPEN",
    });

    if (existingBid) {
      return res.status(400).json({
        success: false,
        message: "Bid already exists",
        error: "You already have an open bid for this job",
        bidId: existingBid._id,
      });
    }

    // Create bid
    const bid = new Bid({
      jobId: jobIdNum,
      jobObjectId,
      bidderAddress: bidderAddress.toLowerCase(),
      amount: String(amount),
      currency: currency || "ETH",
      coverLetter: coverLetter || "",
      attachments: attachments || [],
      status: "OPEN",
    });

    await bid.save();

    // Atomically increment job bidsCount if job exists
    if (job) {
      await Job.updateOne(
        { _id: job._id },
        { $inc: { bidsCount: 1 } }
      );
    }

    console.log("✅ Bid created successfully:", bid._id);

    res.status(201).json({
      success: true,
      message: "Bid created successfully",
      data: bid,
    });
  } catch (error) {
    console.error("❌ Error creating bid:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error creating bid",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Get all bids for a job (paginated)
 * GET /api/jobs/:jobId/bids
 */
const getBidsByJobId = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { page = 1, size = 10, sort = "createdAt" } = req.query;

    const jobIdNum = parseInt(jobId);
    if (isNaN(jobIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid jobId",
        error: "jobId must be a number",
      });
    }

    const pageNum = Math.max(1, parseInt(page));
    const sizeNum = Math.min(100, Math.max(1, parseInt(size)));
    const skip = (pageNum - 1) * sizeNum;

    // Build sort object
    let sortObj = {};
    if (sort === "amount") {
      sortObj = { amount: 1 };
    } else if (sort === "-amount") {
      sortObj = { amount: -1 };
    } else if (sort === "-createdAt" || sort === "createdAt") {
      sortObj = { createdAt: sort.startsWith("-") ? -1 : 1 };
    } else {
      sortObj = { createdAt: -1 }; // default
    }

    const bids = await Bid.find({ jobId: jobIdNum })
      .sort(sortObj)
      .skip(skip)
      .limit(sizeNum)
      .select("bidderAddress amount currency coverLetter attachments status createdAt updatedAt");

    const total = await Bid.countDocuments({ jobId: jobIdNum });

    res.status(200).json({
      success: true,
      data: bids,
      pagination: {
        page: pageNum,
        size: sizeNum,
        total,
        totalPages: Math.ceil(total / sizeNum),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching bids:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error fetching bids",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Get single bid by ID
 * GET /api/bids/:bidId
 */
const getBidById = async (req, res) => {
  try {
    const { bidId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bidId",
        error: "bidId must be a valid MongoDB ObjectId",
      });
    }

    const bid = await Bid.findById(bidId).populate("jobObjectId", "title description clientAddress");

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: "Bid not found",
        bidId,
      });
    }

    res.status(200).json({
      success: true,
      data: bid,
    });
  } catch (error) {
    console.error("❌ Error fetching bid:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error fetching bid",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Withdraw a bid (bidder can withdraw their own bid)
 * PATCH /api/bids/:bidId/withdraw
 */
const withdrawBid = async (req, res) => {
  try {
    const { bidId } = req.params;
    const { bidderAddress } = req.body;

    if (!mongoose.Types.ObjectId.isValid(bidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bidId",
        error: "bidId must be a valid MongoDB ObjectId",
      });
    }

    if (!bidderAddress) {
      return res.status(400).json({
        success: false,
        message: "Missing required field",
        error: "bidderAddress is required",
      });
    }

    const bid = await Bid.findById(bidId);

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: "Bid not found",
        bidId,
      });
    }

    // Verify bidder owns this bid
    if (bid.bidderAddress.toLowerCase() !== bidderAddress.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
        error: "You can only withdraw your own bids",
      });
    }

    // Check if bid can be withdrawn
    if (bid.status !== "OPEN") {
      return res.status(400).json({
        success: false,
        message: "Bid cannot be withdrawn",
        error: `Bid status is ${bid.status}, only OPEN bids can be withdrawn`,
      });
    }

    bid.status = "WITHDRAWN";
    await bid.save();

    console.log("✅ Bid withdrawn successfully:", bidId);

    res.status(200).json({
      success: true,
      message: "Bid withdrawn successfully",
      data: bid,
    });
  } catch (error) {
    console.error("❌ Error withdrawing bid:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error withdrawing bid",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Reject a bid (client can reject a bid)
 * PATCH /api/bids/:bidId/reject
 */
const rejectBid = async (req, res) => {
  try {
    const { bidId } = req.params;
    const { clientAddress } = req.body;

    if (!mongoose.Types.ObjectId.isValid(bidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bidId",
        error: "bidId must be a valid MongoDB ObjectId",
      });
    }

    if (!clientAddress) {
      return res.status(400).json({
        success: false,
        message: "Missing required field",
        error: "clientAddress is required",
      });
    }

    const bid = await Bid.findById(bidId).populate("jobObjectId");

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: "Bid not found",
        bidId,
      });
    }

    // Verify client owns the job
    let job = null;
    if (bid.jobObjectId) {
      job = bid.jobObjectId;
    } else {
      // Fallback: find job by jobId
      job = await Job.findOne({ jobIdOnChain: bid.jobId });
    }

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
        error: "Cannot verify job ownership",
      });
    }

    if (job.clientAddress.toLowerCase() !== clientAddress.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
        error: "Only the job client can reject bids",
      });
    }

    // Check if bid can be rejected
    if (bid.status !== "OPEN") {
      return res.status(400).json({
        success: false,
        message: "Bid cannot be rejected",
        error: `Bid status is ${bid.status}, only OPEN bids can be rejected`,
      });
    }

    bid.status = "REJECTED";
    await bid.save();

    console.log("✅ Bid rejected successfully:", bidId);

    res.status(200).json({
      success: true,
      message: "Bid rejected successfully",
      data: bid,
    });
  } catch (error) {
    console.error("❌ Error rejecting bid:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error rejecting bid",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Accept a bid (client accepts a bid and assigns freelancer)
 * POST /api/jobs/:jobId/accept-bid
 */
const acceptBid = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { jobId } = req.params;
    const { bidId, clientAddress } = req.body;

    console.log("📝 Accepting bid:", bidId, "for job:", jobId);

    if (!bidId || !clientAddress) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        error: "bidId and clientAddress are required",
      });
    }

    const jobIdNum = parseInt(jobId);
    if (isNaN(jobIdNum)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Invalid jobId",
        error: "jobId must be a number",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(bidId)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Invalid bidId",
        error: "bidId must be a valid MongoDB ObjectId",
      });
    }

    // Find job
    const job = await Job.findOne({ jobIdOnChain: jobIdNum }).session(session);

    if (!job) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Job not found",
        jobId: jobIdNum,
      });
    }

    // Verify client owns the job
    if (job.clientAddress.toLowerCase() !== clientAddress.toLowerCase()) {
      await session.abortTransaction();
      return res.status(403).json({
        success: false,
        message: "Forbidden",
        error: "Only the job client can accept bids",
      });
    }

    // Find bid
    const bid = await Bid.findById(bidId).session(session);

    if (!bid) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Bid not found",
        bidId,
      });
    }

    // Verify bid belongs to this job
    if (bid.jobId !== jobIdNum) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Bid does not belong to this job",
        error: `Bid jobId (${bid.jobId}) does not match jobId (${jobIdNum})`,
      });
    }

    // Check if bid is open
    if (bid.status !== "OPEN") {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Bid cannot be accepted",
        error: `Bid status is ${bid.status}, only OPEN bids can be accepted`,
      });
    }

    // Check if job already has an accepted bid
    if (job.acceptedBidId) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Job already has an accepted bid",
        error: "A bid has already been accepted for this job",
        acceptedBidId: job.acceptedBidId,
      });
    }

    // Atomic transaction: accept bid, update job, reject other bids
    bid.status = "ACCEPTED";
    await bid.save({ session });

    job.assignedFreelancer = bid.bidderAddress;
    job.acceptedBidId = bid._id;
    await job.save({ session });

    // Reject all other open bids for this job
    await Bid.updateMany(
      {
        jobId: jobIdNum,
        _id: { $ne: bid._id },
        status: "OPEN",
      },
      {
        $set: { status: "REJECTED" },
      },
      { session }
    );

    await session.commitTransaction();
    console.log("✅ Bid accepted successfully:", bidId);

    // Fetch updated job with populated bid
    const updatedJob = await Job.findById(job._id).populate("acceptedBidId");
    const updatedBid = await Bid.findById(bidId);

    res.status(200).json({
      success: true,
      message: "Bid accepted successfully",
      data: {
        job: updatedJob,
        bid: updatedBid,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("❌ Error accepting bid:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error accepting bid",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  } finally {
    session.endSession();
  }
};

/**
 * Freelancer acknowledges they accept the job (optional)
 * POST /api/jobs/:jobId/acknowledge
 */
const acknowledgeJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { freelancerAddress, bidId } = req.body;

    if (!freelancerAddress) {
      return res.status(400).json({
        success: false,
        message: "Missing required field",
        error: "freelancerAddress is required",
      });
    }

    const jobIdNum = parseInt(jobId);
    if (isNaN(jobIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid jobId",
        error: "jobId must be a number",
      });
    }

    const job = await Job.findOne({ jobIdOnChain: jobIdNum });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
        jobId: jobIdNum,
      });
    }

    // Verify freelancer is assigned
    if (!job.assignedFreelancer || job.assignedFreelancer.toLowerCase() !== freelancerAddress.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
        error: "You are not the assigned freelancer for this job",
      });
    }

    // Verify bidId matches if provided
    if (bidId) {
      if (job.acceptedBidId && job.acceptedBidId.toString() !== bidId) {
        return res.status(400).json({
          success: false,
          message: "Bid ID mismatch",
          error: "The provided bidId does not match the accepted bid",
        });
      }
    }

    // Job is already assigned, acknowledgment is just a confirmation
    // In a real system, you might want to track this separately
    console.log("✅ Job acknowledged by freelancer:", freelancerAddress);

    res.status(200).json({
      success: true,
      message: "Job acknowledged successfully",
      data: {
        job,
        acknowledged: true,
        acknowledgedAt: new Date(),
      },
    });
  } catch (error) {
    console.error("❌ Error acknowledging job:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error acknowledging job",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

module.exports = {
  createBid,
  getBidsByJobId,
  getBidById,
  withdrawBid,
  rejectBid,
  acceptBid,
  acknowledgeJob,
};

