const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    jobId: {
      type: Number,
      required: true,
      index: true,
    },
    reviewerAddress: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },
    revieweeAddress: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    // Only createdAt, no updatedAt for reviews (immutable)
  }
);

// Compound index to prevent duplicate reviews for same job
reviewSchema.index({ jobId: 1, reviewerAddress: 1, revieweeAddress: 1 }, { unique: true });

// Index for querying reviews by reviewee (freelancer)
reviewSchema.index({ revieweeAddress: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);

