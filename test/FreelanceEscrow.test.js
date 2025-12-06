const { expect } = require("chai");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");
const { ethers } = require("hardhat");

describe("FreelanceEscrow", function () {
  // Deploy contract fixture
  async function deployFreelanceEscrowFixture() {
    const [owner, client, freelancer, other] = await ethers.getSigners();

    const FreelanceEscrow = await ethers.getContractFactory("FreelanceEscrow");
    const freelanceEscrow = await FreelanceEscrow.deploy();

    return { freelanceEscrow, owner, client, freelancer, other };
  }

  describe("Deployment", function () {
    it("Should deploy successfully", async function () {
      const { freelanceEscrow } = await loadFixture(deployFreelanceEscrowFixture);
      expect(await freelanceEscrow.getAddress()).to.be.properAddress;
    });

    it("Should have zero jobs initially", async function () {
      const { freelanceEscrow } = await loadFixture(deployFreelanceEscrowFixture);
      expect(await freelanceEscrow.getJobCount()).to.equal(0);
    });
  });

  describe("postJob()", function () {
    it("Should create new job with correct metadataURI", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      const tx = await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);
      await tx.wait();

      const job = await freelanceEscrow.getJob(1);
      expect(job.metadataURI).to.equal(metadataURI);
      expect(job.jobId).to.equal(1);
    });

    it("Should set client and freelancer addresses correctly", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const job = await freelanceEscrow.getJob(1);
      expect(job.client).to.equal(client.address);
      expect(job.freelancer).to.equal(freelancer.address);
    });

    it("Should set job state to Open", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(0); // JobState.Open = 0
    });

    it("Should emit JobPosted event", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await expect(
        freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI)
      )
        .to.emit(freelanceEscrow, "JobPosted")
        .withArgs(1, client.address, freelancer.address, metadataURI);
    });

    it("Should revert if freelancer address is zero", async function () {
      const { freelanceEscrow, client } = await loadFixture(deployFreelanceEscrowFixture);

      await expect(
        freelanceEscrow.connect(client).postJob(ethers.ZeroAddress, "ipfs://QmTest123")
      ).to.be.revertedWith("Invalid freelancer address");
    });

    it("Should revert if client is same as freelancer", async function () {
      const { freelanceEscrow, client } = await loadFixture(deployFreelanceEscrowFixture);

      await expect(
        freelanceEscrow.connect(client).postJob(client.address, "ipfs://QmTest123")
      ).to.be.revertedWith("Client cannot be freelancer");
    });

    it("Should revert if metadataURI is empty", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      await expect(
        freelanceEscrow.connect(client).postJob(freelancer.address, "")
      ).to.be.revertedWith("Metadata URI cannot be empty");
    });

    it("Should track jobs for client and freelancer", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const clientJobs = await freelanceEscrow.getClientJobs(client.address);
      const freelancerJobs = await freelanceEscrow.getFreelancerJobs(freelancer.address);

      expect(clientJobs.length).to.equal(1);
      expect(freelancerJobs.length).to.equal(1);
      expect(clientJobs[0]).to.equal(1);
      expect(freelancerJobs[0]).to.equal(1);
    });
  });

  describe("fundJob()", function () {
    it("Client can fund ETH", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      const job = await freelanceEscrow.getJob(1);
      expect(job.amount).to.equal(fundAmount);
    });

    it("Contract balance increases", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      const contractBalance = await ethers.provider.getBalance(await freelanceEscrow.getAddress());
      expect(contractBalance).to.equal(fundAmount);
    });

    it("Job state changes from Open → Funded", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      let job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(0); // Open

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(1); // Funded
    });

    it("Should emit JobFunded event", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await expect(freelanceEscrow.connect(client).fundJob(1, { value: fundAmount }))
        .to.emit(freelanceEscrow, "JobFunded")
        .withArgs(1, client.address, fundAmount);
    });

    it("Should revert if amount is zero", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      await expect(
        freelanceEscrow.connect(client).fundJob(1, { value: 0 })
      ).to.be.revertedWith("Amount must be greater than 0");
    });

    it("Should revert if non-client tries to fund", async function () {
      const { freelanceEscrow, client, freelancer, other } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await expect(
        freelanceEscrow.connect(other).fundJob(1, { value: fundAmount })
      ).to.be.revertedWith("Only client can perform this action");
    });

    it("Should revert if job state is not Open", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      // Try to fund again (double funding)
      await expect(
        freelanceEscrow.connect(client).fundJob(1, { value: fundAmount })
      ).to.be.revertedWith("Invalid job state");
    });

    it("Should revert if job does not exist", async function () {
      const { freelanceEscrow, client } = await loadFixture(deployFreelanceEscrowFixture);

      const fundAmount = ethers.parseEther("1.0");
      await expect(
        freelanceEscrow.connect(client).fundJob(999, { value: fundAmount })
      ).to.be.revertedWith("Job does not exist");
    });
  });

  describe("submitWork()", function () {
    async function createFundedJobFixture() {
      const { freelanceEscrow, client, freelancer, other } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      return { freelanceEscrow, client, freelancer, other };
    }

    it("Only freelancer can submit", async function () {
      const { freelanceEscrow, freelancer } = await loadFixture(createFundedJobFixture);

      const deliverableURI = "ipfs://QmDeliverable123";
      await freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI);

      const job = await freelanceEscrow.getJob(1);
      expect(job.deliverableURI).to.equal(deliverableURI);
    });

    it("State changes from Funded → Submitted", async function () {
      const { freelanceEscrow, freelancer } = await loadFixture(createFundedJobFixture);

      let job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(1); // Funded

      const deliverableURI = "ipfs://QmDeliverable123";
      await freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI);

      job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(2); // Submitted
    });

    it("Deliverable URI stored correctly", async function () {
      const { freelanceEscrow, freelancer } = await loadFixture(createFundedJobFixture);

      const deliverableURI = "ipfs://QmDeliverable123";
      await freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI);

      const job = await freelanceEscrow.getJob(1);
      expect(job.deliverableURI).to.equal(deliverableURI);
    });

    it("Should emit WorkSubmitted event", async function () {
      const { freelanceEscrow, freelancer } = await loadFixture(createFundedJobFixture);

      const deliverableURI = "ipfs://QmDeliverable123";
      await expect(freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI))
        .to.emit(freelanceEscrow, "WorkSubmitted")
        .withArgs(1, freelancer.address, deliverableURI);
    });

    it("Should revert if non-freelancer submits", async function () {
      const { freelanceEscrow, client, other } = await loadFixture(createFundedJobFixture);

      const deliverableURI = "ipfs://QmDeliverable123";
      await expect(
        freelanceEscrow.connect(other).submitWork(1, deliverableURI)
      ).to.be.revertedWith("Only freelancer can perform this action");
    });

    it("Should revert if client tries to submit", async function () {
      const { freelanceEscrow, client } = await loadFixture(createFundedJobFixture);

      const deliverableURI = "ipfs://QmDeliverable123";
      await expect(
        freelanceEscrow.connect(client).submitWork(1, deliverableURI)
      ).to.be.revertedWith("Only freelancer can perform this action");
    });

    it("Should revert if job state is not Funded", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const deliverableURI = "ipfs://QmDeliverable123";
      await expect(
        freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI)
      ).to.be.revertedWith("Invalid job state");
    });

    it("Should revert if deliverable URI is empty", async function () {
      const { freelanceEscrow, freelancer } = await loadFixture(createFundedJobFixture);

      await expect(
        freelanceEscrow.connect(freelancer).submitWork(1, "")
      ).to.be.revertedWith("Deliverable URI cannot be empty");
    });
  });

  describe("approveWork()", function () {
    async function createSubmittedJobFixture() {
      const { freelanceEscrow, client, freelancer, other } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      const deliverableURI = "ipfs://QmDeliverable123";
      await freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI);

      return { freelanceEscrow, client, freelancer, other, fundAmount };
    }

    it("Only client can approve", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        createSubmittedJobFixture
      );

      await freelanceEscrow.connect(client).approveWork(1);

      const job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(3); // Approved
    });

    it("Transfers escrow to freelancer", async function () {
      const { freelanceEscrow, client, freelancer, fundAmount } = await loadFixture(
        createSubmittedJobFixture
      );

      const freelancerBalanceBefore = await ethers.provider.getBalance(freelancer.address);

      await freelanceEscrow.connect(client).approveWork(1);

      const freelancerBalanceAfter = await ethers.provider.getBalance(freelancer.address);
      const balanceIncrease = freelancerBalanceAfter - freelancerBalanceBefore;

      // Account for gas costs, so check if balance increased by at least the fund amount
      expect(balanceIncrease).to.be.gte(fundAmount - ethers.parseEther("0.01")); // Allow for gas
    });

    it("State changes to Approved", async function () {
      const { freelanceEscrow, client } = await loadFixture(createSubmittedJobFixture);

      await freelanceEscrow.connect(client).approveWork(1);

      const job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(3); // Approved
    });

    it("Should emit WorkApproved event", async function () {
      const { freelanceEscrow, client, freelancer, fundAmount } = await loadFixture(
        createSubmittedJobFixture
      );

      await expect(freelanceEscrow.connect(client).approveWork(1))
        .to.emit(freelanceEscrow, "WorkApproved")
        .withArgs(1, client.address, freelancer.address, fundAmount);
    });

    it("Should revert if non-client approves", async function () {
      const { freelanceEscrow, freelancer, other } = await loadFixture(
        createSubmittedJobFixture
      );

      await expect(
        freelanceEscrow.connect(other).approveWork(1)
      ).to.be.revertedWith("Only client can perform this action");
    });

    it("Should revert if freelancer tries to approve", async function () {
      const { freelanceEscrow, freelancer } = await loadFixture(createSubmittedJobFixture);

      await expect(
        freelanceEscrow.connect(freelancer).approveWork(1)
      ).to.be.revertedWith("Only client can perform this action");
    });

    it("Should revert if job state is not Submitted", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      // Try to approve before submission
      await expect(
        freelanceEscrow.connect(client).approveWork(1)
      ).to.be.revertedWith("Invalid job state");
    });

    it("Contract balance should be zero after approval", async function () {
      const { freelanceEscrow, client } = await loadFixture(createSubmittedJobFixture);

      await freelanceEscrow.connect(client).approveWork(1);

      const contractBalance = await ethers.provider.getBalance(await freelanceEscrow.getAddress());
      expect(contractBalance).to.equal(0);
    });
  });

  describe("cancelJob()", function () {
    it("Only client can cancel", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      await freelanceEscrow.connect(client).cancelJob(1);

      const job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(4); // Cancelled
    });

    it("Refunds ETH if already funded", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      const clientBalanceBefore = await ethers.provider.getBalance(client.address);

      await freelanceEscrow.connect(client).cancelJob(1);

      const clientBalanceAfter = await ethers.provider.getBalance(client.address);
      const balanceIncrease = clientBalanceAfter - clientBalanceBefore;

      // Account for gas costs
      expect(balanceIncrease).to.be.gte(fundAmount - ethers.parseEther("0.01"));
    });

    it("State changes to Cancelled", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      await freelanceEscrow.connect(client).cancelJob(1);

      const job = await freelanceEscrow.getJob(1);
      expect(job.state).to.equal(4); // Cancelled
    });

    it("Should emit JobCancelled event", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      await expect(freelanceEscrow.connect(client).cancelJob(1))
        .to.emit(freelanceEscrow, "JobCancelled")
        .withArgs(1, client.address, 0);
    });

    it("Should emit JobCancelled with refund amount when funded", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      await expect(freelanceEscrow.connect(client).cancelJob(1))
        .to.emit(freelanceEscrow, "JobCancelled")
        .withArgs(1, client.address, fundAmount);
    });

    it("Should revert if non-client cancels", async function () {
      const { freelanceEscrow, client, freelancer, other } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      await expect(
        freelanceEscrow.connect(other).cancelJob(1)
      ).to.be.revertedWith("Only client can perform this action");
    });

    it("Should revert if cancel after approval", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      const deliverableURI = "ipfs://QmDeliverable123";
      await freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI);

      await freelanceEscrow.connect(client).approveWork(1);

      // Try to cancel after approval
      await expect(
        freelanceEscrow.connect(client).cancelJob(1)
      ).to.be.revertedWith("Cannot cancel job in current state");
    });

    it("Should revert if cancel after submission", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      const deliverableURI = "ipfs://QmDeliverable123";
      await freelanceEscrow.connect(freelancer).submitWork(1, deliverableURI);

      // Try to cancel after submission (but before approval)
      await expect(
        freelanceEscrow.connect(client).cancelJob(1)
      ).to.be.revertedWith("Cannot cancel job in current state");
    });
  });

  describe("Helper Functions", function () {
    it("getJobCount should return correct count", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      expect(await freelanceEscrow.getJobCount()).to.equal(0);

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      expect(await freelanceEscrow.getJobCount()).to.equal(1);

      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      expect(await freelanceEscrow.getJobCount()).to.equal(2);
    });

    it("getContractBalance should return correct balance", async function () {
      const { freelanceEscrow, client, freelancer } = await loadFixture(
        deployFreelanceEscrowFixture
      );

      expect(await freelanceEscrow.getContractBalance()).to.equal(0);

      const metadataURI = "ipfs://QmTest123";
      await freelanceEscrow.connect(client).postJob(freelancer.address, metadataURI);

      const fundAmount = ethers.parseEther("1.0");
      await freelanceEscrow.connect(client).fundJob(1, { value: fundAmount });

      expect(await freelanceEscrow.getContractBalance()).to.equal(fundAmount);
    });
  });
});

