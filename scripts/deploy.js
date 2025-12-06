const hre = require("hardhat");

async function main() {
  console.log("Deploying FreelanceEscrow contract...");

  const FreelanceEscrow = await hre.ethers.getContractFactory("FreelanceEscrow");
  const freelanceEscrow = await FreelanceEscrow.deploy();

  await freelanceEscrow.waitForDeployment();

  const contractAddress = await freelanceEscrow.getAddress();
  console.log("FreelanceEscrow deployed to:", contractAddress);

  // Wait for a few block confirmations before verifying on Etherscan
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("Waiting for block confirmations...");
    await freelanceEscrow.deploymentTransaction().wait(5);

    // Verify contract on Etherscan
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("Contract verified on Etherscan!");
    } catch (error) {
      console.log("Error verifying contract:", error.message);
    }
  }

  console.log("\n=== Deployment Summary ===");
  console.log("Network:", hre.network.name);
  console.log("Contract Address:", contractAddress);
  console.log("\nSave this address for your frontend and backend configuration!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

