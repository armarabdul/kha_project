const mongoose = require("mongoose");

const bidSchema = new mongoose.Schema(
  {
    jobId: {
      type: Number,
      required: true,
      index: true,
    },
    jobObjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      index: true,
    },
    bidderAddress: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },
    amount: {
      type: String,
      required: true,
    },
    currency: {
      type: String,
      default: "ETH",
    },
    coverLetter: {
      type: String,
      default: "",
    },
    attachments: [
      {
        url: String,
        filename: String,
      },
    ],
    status: {
      type: String,
      enum: ["OPEN", "WITHDRAWN", "ACCEPTED", "REJECTED"],
      default: "OPEN",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for common queries
bidSchema.index({ jobId: 1, status: 1 });
bidSchema.index({ bidderAddress: 1, status: 1 });

module.exports = mongoose.model("Bid", bidSchema);

