/**
 * Migration script to add bidding workflow fields to existing Job documents
 * 
 * This script adds:
 * - assignedFreelancer: null (default)
 * - acceptedBidId: null (default)
 * - bidsCount: 0 (default)
 * 
 * Run with: node scripts/migrate_add_bid_fields.js
 */

const mongoose = require("mongoose");
require("dotenv").config();

const Job = require("../src/models/Job");

async function migrate() {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/freelance-platform";
    console.log("📦 Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Find all jobs that don't have the new fields
    const jobsToUpdate = await Job.find({
      $or: [
        { assignedFreelancer: { $exists: false } },
        { acceptedBidId: { $exists: false } },
        { bidsCount: { $exists: false } },
      ],
    });

    console.log(`📊 Found ${jobsToUpdate.length} jobs to update`);

    if (jobsToUpdate.length === 0) {
      console.log("✅ No jobs need updating. Migration complete.");
      await mongoose.disconnect();
      return;
    }

    // Update jobs with default values (idempotent)
    let updated = 0;
    for (const job of jobsToUpdate) {
      const update = {};
      
      if (!job.assignedFreelancer) {
        update.assignedFreelancer = null;
      }
      if (!job.acceptedBidId) {
        update.acceptedBidId = null;
      }
      if (job.bidsCount === undefined || job.bidsCount === null) {
        update.bidsCount = 0;
      }

      if (Object.keys(update).length > 0) {
        await Job.updateOne({ _id: job._id }, { $set: update });
        updated++;
        console.log(`✅ Updated job ${job.jobIdOnChain} (${job._id})`);
      }
    }

    console.log(`\n✅ Migration complete! Updated ${updated} jobs.`);

    // Verify migration
    const jobsWithoutFields = await Job.find({
      $or: [
        { assignedFreelancer: { $exists: false } },
        { acceptedBidId: { $exists: false } },
        { bidsCount: { $exists: false } },
      ],
    });

    if (jobsWithoutFields.length > 0) {
      console.warn(`⚠️  Warning: ${jobsWithoutFields.length} jobs still missing fields`);
    } else {
      console.log("✅ All jobs have the required fields");
    }

    await mongoose.disconnect();
    console.log("✅ Disconnected from MongoDB");
  } catch (error) {
    console.error("❌ Migration error:", error);
    console.error("❌ Stack trace:", error.stack);
    await mongoose.disconnect();
    process.exit(1);
  }
}

// Run migration
migrate();

