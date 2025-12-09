const Review = require("../models/Review");
const Job = require("../models/Job");

/**
 * Create a review for a completed job
 * POST /api/jobs/:jobId/reviews
 */
const createReview = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { reviewerAddress, rating, comment } = req.body;

    console.log("📝 Creating review for job:", jobId, "by:", reviewerAddress);

    // Validation
    if (!reviewerAddress || !rating) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        error: "reviewerAddress and rating are required",
      });
    }

    if (typeof rating !== "number" || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Invalid rating",
        error: "Rating must be a number between 1 and 5",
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

    // Find job
    const job = await Job.findOne({ jobIdOnChain: jobIdNum });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
        jobId: jobIdNum,
      });
    }

    // Verify reviewer is the client
    if (job.clientAddress.toLowerCase() !== reviewerAddress.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
        error: "Only the job client can leave reviews",
      });
    }

    // Verify job has an assigned freelancer
    if (!job.assignedFreelancer) {
      return res.status(400).json({
        success: false,
        message: "Job has no assigned freelancer",
        error: "Cannot review a job without an assigned freelancer",
      });
    }

    // Verify job is completed (status should be Approved or at least Submitted)
    // Note: This is a business logic decision - you might want to allow reviews only after approval
    if (job.status !== "Approved" && job.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "Job not completed",
        error: `Job status is ${job.status}. Reviews can only be created for completed jobs (Approved or Submitted)`,
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({
      jobId: jobIdNum,
      reviewerAddress: reviewerAddress.toLowerCase(),
      revieweeAddress: job.assignedFreelancer.toLowerCase(),
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "Review already exists",
        error: "You have already reviewed this job",
        reviewId: existingReview._id,
      });
    }

    // Create review
    const review = new Review({
      jobId: jobIdNum,
      reviewerAddress: reviewerAddress.toLowerCase(),
      revieweeAddress: job.assignedFreelancer.toLowerCase(),
      rating,
      comment: comment || "",
    });

    await review.save();

    console.log("✅ Review created successfully:", review._id);

    res.status(201).json({
      success: true,
      message: "Review created successfully",
      data: review,
    });
  } catch (error) {
    // Handle duplicate key error (unique index violation)
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Review already exists",
        error: "You have already reviewed this job",
      });
    }

    console.error("❌ Error creating review:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error creating review",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Get all reviews for a job
 * GET /api/jobs/:jobId/reviews
 */
const getReviewsByJobId = async (req, res) => {
  try {
    const { jobId } = req.params;

    const jobIdNum = parseInt(jobId);
    if (isNaN(jobIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid jobId",
        error: "jobId must be a number",
      });
    }

    const reviews = await Review.find({ jobId: jobIdNum })
      .sort({ createdAt: -1 })
      .select("reviewerAddress revieweeAddress rating comment createdAt");

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    console.error("❌ Error fetching reviews:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error fetching reviews",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * Get all reviews for a freelancer (by address)
 * GET /api/reviews/freelancer/:address
 */
const getReviewsByFreelancer = async (req, res) => {
  try {
    const { address } = req.params;
    const { page = 1, size = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const sizeNum = Math.min(100, Math.max(1, parseInt(size)));
    const skip = (pageNum - 1) * sizeNum;

    const reviews = await Review.find({
      revieweeAddress: address.toLowerCase(),
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(sizeNum)
      .select("jobId reviewerAddress revieweeAddress rating comment createdAt");

    const total = await Review.countDocuments({
      revieweeAddress: address.toLowerCase(),
    });

    // Calculate average rating
    const avgRatingResult = await Review.aggregate([
      { $match: { revieweeAddress: address.toLowerCase() } },
      { $group: { _id: null, avgRating: { $avg: "$rating" } } },
    ]);

    const avgRating = avgRatingResult.length > 0 ? avgRatingResult[0].avgRating : 0;

    res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        page: pageNum,
        size: sizeNum,
        total,
        totalPages: Math.ceil(total / sizeNum),
      },
      statistics: {
        averageRating: Math.round(avgRating * 100) / 100,
        totalReviews: total,
      },
    });
  } catch (error) {
    console.error("❌ Error fetching freelancer reviews:", error);
    console.error("❌ Stack trace:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error fetching freelancer reviews",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

module.exports = {
  createReview,
  getReviewsByJobId,
  getReviewsByFreelancer,
};

