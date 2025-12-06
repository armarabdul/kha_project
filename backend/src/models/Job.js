const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    jobIdOnChain: {
      type: Number,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    clientAddress: {
      type: String,
      required: true,
      lowercase: true,
    },
    freelancerAddress: {
      type: String,
      required: true,
      lowercase: true,
    },
    metadataURI: {
      type: String,
      required: true,
    },
    deliverableURI: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Open", "Funded", "Submitted", "Approved", "Cancelled"],
      default: "Open",
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
jobSchema.index({ clientAddress: 1 });
jobSchema.index({ freelancerAddress: 1 });
jobSchema.index({ jobIdOnChain: 1 });

module.exports = mongoose.model("Job", jobSchema);

