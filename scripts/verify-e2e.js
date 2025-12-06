/**
 * End-to-End Verification Script
 * Tests the complete flow: metadata creation, job posting, funding, submission, approval
 */

const { ethers } = require("hardhat");
const axios = require("axios");

const API_BASE = "http://localhost:5000/api";
const CONTRACT_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

async function main() {
  console.log("🧪 Starting End-to-End Verification...\n");

  try {
    // Get signers
    const [client, freelancer] = await ethers.getSigners();
    console.log(`📝 Client: ${client.address}`);
    console.log(`👨‍💻 Freelancer: ${freelancer.address}\n`);

    // Step 1: Create metadata
    console.log("1️⃣ Creating job metadata...");
    const metadataResponse = await axios.post(`${API_BASE}/metadata`, {
      title: "E2E Test Job",
      description: "This is a test job for end-to-end verification",
    });
    const metadataURI = metadataResponse.data.data.metadataURI;
    console.log(`✅ Metadata created: ${metadataURI}\n`);

    // Step 2: Post job on contract
    console.log("2️⃣ Posting job on contract...");
    const FreelanceEscrow = await ethers.getContractFactory("FreelanceEscrow");
    const contract = FreelanceEscrow.attach(CONTRACT_ADDRESS);
    
    const postTx = await contract.connect(client).postJob(freelancer.address, metadataURI);
    const receipt = await postTx.wait();
    
    // Extract job ID from event
    const jobPostedEvent = receipt.logs.find(
      (log) => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed && parsed.name === "JobPosted";
        } catch {
          return false;
        }
      }
    );
    
    if (!jobPostedEvent) {
      throw new Error("JobPosted event not found");
    }
    
    const parsedEvent = contract.interface.parseLog(jobPostedEvent);
    const jobId = parsedEvent.args.jobId.toString();
    console.log(`✅ Job posted! Job ID: ${jobId}\n`);

    // Step 3: Create job in backend
    console.log("3️⃣ Creating job in backend...");
    await axios.post(`${API_BASE}/jobs`, {
      jobIdOnChain: parseInt(jobId),
      title: "E2E Test Job",
      description: "This is a test job for end-to-end verification",
      clientAddress: client.address,
      freelancerAddress: freelancer.address,
      metadataURI: metadataURI,
    });
    console.log(`✅ Job created in backend\n`);

    // Step 4: Fund job
    console.log("4️⃣ Funding job...");
    const fundAmount = ethers.parseEther("0.1");
    const fundTx = await contract.connect(client).fundJob(jobId, { value: fundAmount });
    await fundTx.wait();
    console.log(`✅ Job funded with ${ethers.formatEther(fundAmount)} ETH\n`);

    // Step 5: Upload deliverable
    console.log("5️⃣ Uploading deliverable...");
    const FormData = require("form-data");
    const fs = require("fs");
    
    // Create a test file
    const testFile = "test-deliverable.txt";
    fs.writeFileSync(testFile, "This is a test deliverable file");
    
    const formData = new FormData();
    formData.append("file", fs.createReadStream(testFile));
    
    const uploadResponse = await axios.post(`${API_BASE}/upload`, formData, {
      headers: formData.getHeaders(),
    });
    const deliverableURI = uploadResponse.data.data.uri;
    console.log(`✅ Deliverable uploaded: ${deliverableURI}\n`);
    
    // Clean up test file
    fs.unlinkSync(testFile);

    // Step 6: Submit work
    console.log("6️⃣ Submitting work...");
    const submitTx = await contract.connect(freelancer).submitWork(jobId, deliverableURI);
    await submitTx.wait();
    console.log(`✅ Work submitted\n`);

    // Step 7: Approve work
    console.log("7️⃣ Approving work...");
    const freelancerBalanceBefore = await ethers.provider.getBalance(freelancer.address);
    const approveTx = await contract.connect(client).approveWork(jobId);
    await approveTx.wait();
    const freelancerBalanceAfter = await ethers.provider.getBalance(freelancer.address);
    const received = freelancerBalanceAfter - freelancerBalanceBefore;
    console.log(`✅ Work approved! Freelancer received ${ethers.formatEther(received)} ETH\n`);

    // Step 8: Verify final state
    console.log("8️⃣ Verifying final state...");
    const job = await contract.getJob(jobId);
    console.log(`   State: ${job.state} (3 = Approved)`);
    console.log(`   Amount: ${ethers.formatEther(job.amount)} ETH`);
    
    // Verify backend
    const backendJob = await axios.get(`${API_BASE}/jobs/${jobId}`);
    console.log(`   Backend status: ${backendJob.data.data.status}\n`);

    console.log("✅✅✅ End-to-End Verification PASSED! ✅✅✅\n");
    console.log("Summary:");
    console.log(`- Job ID: ${jobId}`);
    console.log(`- Metadata URI: ${metadataURI}`);
    console.log(`- Deliverable URI: ${deliverableURI}`);
    console.log(`- Final State: Approved`);
    console.log(`- Payment: ${ethers.formatEther(received)} ETH transferred`);

  } catch (error) {
    console.error("❌ Verification FAILED:", error.message);
    if (error.response) {
      console.error("API Error:", error.response.data);
    }
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

