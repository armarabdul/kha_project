const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const express = require("express");

// Import models and controllers
const Job = require("../src/models/Job");
const Bid = require("../src/models/Bid");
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
  await Bid.deleteMany({});
});

describe("Bid API", () => {
  let testJob;
  const testClientAddress = "0x1234567890123456789012345678901234567890";
  const testFreelancerAddress = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd";

  beforeEach(async () => {
    // Create a test job
    testJob = new Job({
      jobIdOnChain: 1,
      title: "Test Job",
      description: "Test Description",
      clientAddress: testClientAddress.toLowerCase(),
      freelancerAddress: testFreelancerAddress.toLowerCase(),
      metadataURI: "ipfs://test",
      status: "Open",
    });
    await testJob.save();
  });

  describe("POST /api/jobs/:jobId/bids", () => {
    it("should create a new bid", async () => {
      const bidData = {
        bidderAddress: "0x1111111111111111111111111111111111111111",
        amount: "1.5",
        currency: "ETH",
        coverLetter: "I am interested in this job",
      };

      const response = await request(app)
        .post("/api/jobs/1/bids")
        .send(bidData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.bidderAddress).toBe(bidData.bidderAddress.toLowerCase());
      expect(response.body.data.amount).toBe("1.5");
      expect(response.body.data.status).toBe("OPEN");

      // Verify job bidsCount was incremented
      const updatedJob = await Job.findById(testJob._id);
      expect(updatedJob.bidsCount).toBe(1);
    });

    it("should reject bid with missing required fields", async () => {
      const response = await request(app)
        .post("/api/jobs/1/bids")
        .send({ bidderAddress: "0x1111111111111111111111111111111111111111" })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Missing required fields");
    });

    it("should prevent duplicate open bids from same bidder", async () => {
      const bidData = {
        bidderAddress: "0x1111111111111111111111111111111111111111",
        amount: "1.5",
      };

      await request(app).post("/api/jobs/1/bids").send(bidData).expect(201);
      const response = await request(app).post("/api/jobs/1/bids").send(bidData).expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Bid already exists");
    });
  });

  describe("GET /api/jobs/:jobId/bids", () => {
    it("should return paginated list of bids", async () => {
      // Create multiple bids
      const bids = [];
      for (let i = 0; i < 5; i++) {
        bids.push(
          new Bid({
            jobId: 1,
            jobObjectId: testJob._id,
            bidderAddress: `0x${i.toString().repeat(40)}`,
            amount: `${i + 1}`,
            status: "OPEN",
          })
        );
      }
      await Bid.insertMany(bids);

      const response = await request(app).get("/api/jobs/1/bids").expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination.total).toBe(5);
    });

    it("should handle pagination correctly", async () => {
      // Create 10 bids
      const bids = [];
      for (let i = 0; i < 10; i++) {
        bids.push(
          new Bid({
            jobId: 1,
            jobObjectId: testJob._id,
            bidderAddress: `0x${i.toString().repeat(40)}`,
            amount: `${i + 1}`,
            status: "OPEN",
          })
        );
      }
      await Bid.insertMany(bids);

      const response = await request(app)
        .get("/api/jobs/1/bids?page=1&size=5")
        .expect(200);

      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.size).toBe(5);
      expect(response.body.pagination.total).toBe(10);
      expect(response.body.pagination.totalPages).toBe(2);
    });
  });

  describe("GET /api/bids/:bidId", () => {
    it("should return a single bid", async () => {
      const bid = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: "0x1111111111111111111111111111111111111111",
        amount: "1.5",
        status: "OPEN",
      });
      await bid.save();

      const response = await request(app).get(`/api/bids/${bid._id}`).expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id.toString()).toBe(bid._id.toString());
    });

    it("should return 404 for non-existent bid", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app).get(`/api/bids/${fakeId}`).expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Bid not found");
    });
  });

  describe("PATCH /api/bids/:bidId/withdraw", () => {
    it("should allow bidder to withdraw their bid", async () => {
      const bidderAddress = "0x1111111111111111111111111111111111111111";
      const bid = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: bidderAddress.toLowerCase(),
        amount: "1.5",
        status: "OPEN",
      });
      await bid.save();

      const response = await request(app)
        .patch(`/api/bids/${bid._id}/withdraw`)
        .send({ bidderAddress })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe("WITHDRAWN");

      const updatedBid = await Bid.findById(bid._id);
      expect(updatedBid.status).toBe("WITHDRAWN");
    });

    it("should reject withdrawal by non-owner", async () => {
      const bid = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: "0x1111111111111111111111111111111111111111",
        amount: "1.5",
        status: "OPEN",
      });
      await bid.save();

      const response = await request(app)
        .patch(`/api/bids/${bid._id}/withdraw`)
        .send({ bidderAddress: "0x2222222222222222222222222222222222222222" })
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Forbidden");
    });
  });

  describe("POST /api/jobs/:jobId/accept-bid", () => {
    it("should accept a bid and assign freelancer", async () => {
      const bidderAddress = "0x1111111111111111111111111111111111111111";
      const bid = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: bidderAddress.toLowerCase(),
        amount: "1.5",
        status: "OPEN",
      });
      await bid.save();

      const response = await request(app)
        .post("/api/jobs/1/accept-bid")
        .send({
          bidId: bid._id.toString(),
          clientAddress: testClientAddress,
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.job.assignedFreelancer).toBe(bidderAddress.toLowerCase());
      expect(response.body.data.job.acceptedBidId.toString()).toBe(bid._id.toString());
      expect(response.body.data.bid.status).toBe("ACCEPTED");

      // Verify other open bids were rejected
      const otherBids = await Bid.find({
        jobId: 1,
        _id: { $ne: bid._id },
        status: "OPEN",
      });
      expect(otherBids.length).toBe(0);
    });

    it("should reject acceptance by non-client", async () => {
      const bid = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: "0x1111111111111111111111111111111111111111",
        amount: "1.5",
        status: "OPEN",
      });
      await bid.save();

      const response = await request(app)
        .post("/api/jobs/1/accept-bid")
        .send({
          bidId: bid._id.toString(),
          clientAddress: "0x9999999999999999999999999999999999999999",
        })
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Forbidden");
    });

    it("should prevent accepting multiple bids", async () => {
      const bid1 = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: "0x1111111111111111111111111111111111111111",
        amount: "1.5",
        status: "OPEN",
      });
      await bid1.save();

      // Accept first bid
      await request(app)
        .post("/api/jobs/1/accept-bid")
        .send({
          bidId: bid1._id.toString(),
          clientAddress: testClientAddress,
        })
        .expect(200);

      // Try to accept another bid
      const bid2 = new Bid({
        jobId: 1,
        jobObjectId: testJob._id,
        bidderAddress: "0x2222222222222222222222222222222222222222",
        amount: "2.0",
        status: "OPEN",
      });
      await bid2.save();

      const response = await request(app)
        .post("/api/jobs/1/accept-bid")
        .send({
          bidId: bid2._id.toString(),
          clientAddress: testClientAddress,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("already has an accepted bid");
    });
  });
});

