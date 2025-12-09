const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const express = require("express");

// Import models
const Job = require("../src/models/Job");
const Review = require("../src/models/Review");
const jobRoutes = require("../src/routes/jobRoutes");

let mongoServer;
let app;

beforeAll(async () => {
  // Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // Setup Express app
  app = express();
  app.use(express.json());
  app.use("/api", jobRoutes);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clean up collections before each test
  await Job.deleteMany({});
  await Review.deleteMany({});
});

describe("Review API", () => {
  let testJob;
  const testClientAddress = "0x1234567890123456789012345678901234567890";
  const testFreelancerAddress = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd";

  beforeEach(async () => {
    // Create a test job with assigned freelancer
    testJob = new Job({
      jobIdOnChain: 1,
      title: "Test Job",
      description: "Test Description",
      clientAddress: testClientAddress.toLowerCase(),
      freelancerAddress: testFreelancerAddress.toLowerCase(),
      assignedFreelancer: testFreelancerAddress.toLowerCase(),
      metadataURI: "ipfs://test",
      status: "Approved", // Job must be completed to allow reviews
    });
    await testJob.save();
  });

  describe("POST /api/jobs/:jobId/reviews", () => {
    it("should create a new review", async () => {
      const reviewData = {
        reviewerAddress: testClientAddress,
        rating: 5,
        comment: "Great work!",
      };

      const response = await request(app)
        .post("/api/jobs/1/reviews")
        .send(reviewData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.rating).toBe(5);
      expect(response.body.data.reviewerAddress).toBe(testClientAddress.toLowerCase());
      expect(response.body.data.revieweeAddress).toBe(testFreelancerAddress.toLowerCase());
    });

    it("should reject review with invalid rating", async () => {
      const reviewData = {
        reviewerAddress: testClientAddress,
        rating: 6, // Invalid: should be 1-5
        comment: "Great work!",
      };

      const response = await request(app)
        .post("/api/jobs/1/reviews")
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Invalid rating");
    });

    it("should reject review with rating below 1", async () => {
      const reviewData = {
        reviewerAddress: testClientAddress,
        rating: 0,
        comment: "Bad work!",
      };

      const response = await request(app)
        .post("/api/jobs/1/reviews")
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it("should reject review from non-client", async () => {
      const reviewData = {
        reviewerAddress: "0x9999999999999999999999999999999999999999",
        rating: 5,
        comment: "Great work!",
      };

      const response = await request(app)
        .post("/api/jobs/1/reviews")
        .send(reviewData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Forbidden");
    });

    it("should reject review for job without assigned freelancer", async () => {
      // Create job without assigned freelancer
      const jobWithoutFreelancer = new Job({
        jobIdOnChain: 2,
        title: "Test Job 2",
        description: "Test Description",
        clientAddress: testClientAddress.toLowerCase(),
        freelancerAddress: testFreelancerAddress.toLowerCase(),
        // No assignedFreelancer
        metadataURI: "ipfs://test",
        status: "Approved",
      });
      await jobWithoutFreelancer.save();

      const reviewData = {
        reviewerAddress: testClientAddress,
        rating: 5,
        comment: "Great work!",
      };

      const response = await request(app)
        .post("/api/jobs/2/reviews")
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("no assigned freelancer");
    });

    it("should reject review for incomplete job", async () => {
      // Create job with status "Open"
      const openJob = new Job({
        jobIdOnChain: 3,
        title: "Test Job 3",
        description: "Test Description",
        clientAddress: testClientAddress.toLowerCase(),
        freelancerAddress: testFreelancerAddress.toLowerCase(),
        assignedFreelancer: testFreelancerAddress.toLowerCase(),
        metadataURI: "ipfs://test",
        status: "Open", // Not completed
      });
      await openJob.save();

      const reviewData = {
        reviewerAddress: testClientAddress,
        rating: 5,
        comment: "Great work!",
      };

      const response = await request(app)
        .post("/api/jobs/3/reviews")
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Job not completed");
    });

    it("should prevent duplicate reviews", async () => {
      const reviewData = {
        reviewerAddress: testClientAddress,
        rating: 5,
        comment: "Great work!",
      };

      // Create first review
      await request(app).post("/api/jobs/1/reviews").send(reviewData).expect(201);

      // Try to create duplicate review
      const response = await request(app)
        .post("/api/jobs/1/reviews")
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Review already exists");
    });
  });

  describe("GET /api/jobs/:jobId/reviews", () => {
    it("should return all reviews for a job", async () => {
      // Create multiple reviews (though normally only one per job)
      const review1 = new Review({
        jobId: 1,
        reviewerAddress: testClientAddress.toLowerCase(),
        revieweeAddress: testFreelancerAddress.toLowerCase(),
        rating: 5,
        comment: "Great work!",
      });
      await review1.save();

      const response = await request(app).get("/api/jobs/1/reviews").expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(1);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].rating).toBe(5);
    });

    it("should return empty array for job with no reviews", async () => {
      const response = await request(app).get("/api/jobs/1/reviews").expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(0);
      expect(response.body.data.length).toBe(0);
    });
  });

  describe("GET /api/reviews/freelancer/:address", () => {
    it("should return reviews for a freelancer", async () => {
      // Create reviews for the freelancer
      const review1 = new Review({
        jobId: 1,
        reviewerAddress: testClientAddress.toLowerCase(),
        revieweeAddress: testFreelancerAddress.toLowerCase(),
        rating: 5,
        comment: "Great work!",
      });
      await review1.save();

      const review2 = new Review({
        jobId: 2,
        reviewerAddress: "0x1111111111111111111111111111111111111111",
        revieweeAddress: testFreelancerAddress.toLowerCase(),
        rating: 4,
        comment: "Good work!",
      });
      await review2.save();

      const response = await request(app)
        .get(`/api/reviews/freelancer/${testFreelancerAddress}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(2);
      expect(response.body.statistics.totalReviews).toBe(2);
      expect(response.body.statistics.averageRating).toBe(4.5);
    });

    it("should handle pagination", async () => {
      // Create multiple reviews
      const reviews = [];
      for (let i = 0; i < 10; i++) {
        reviews.push(
          new Review({
            jobId: i + 1,
            reviewerAddress: `0x${i.toString().repeat(40)}`,
            revieweeAddress: testFreelancerAddress.toLowerCase(),
            rating: 5,
            comment: `Review ${i}`,
          })
        );
      }
      await Review.insertMany(reviews);

      const response = await request(app)
        .get(`/api/reviews/freelancer/${testFreelancerAddress}?page=1&size=5`)
        .expect(200);

      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination.total).toBe(10);
      expect(response.body.pagination.totalPages).toBe(2);
    });
  });
});

