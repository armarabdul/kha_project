const fs = require('fs');
const path = require('path');

// Paths
const artifactsPath = path.join(__dirname, '../artifacts/contracts/FreelanceEscrow.sol/FreelanceEscrow.json');
const frontendAbiPath = path.join(__dirname, '../frontend/src/utils/FreelanceEscrowABI.json');

try {
  // Read the artifact file
  const artifact = JSON.parse(fs.readFileSync(artifactsPath, 'utf8'));
  
  // Extract ABI
  const abi = artifact.abi;
  
  // Write ABI to frontend
  fs.writeFileSync(frontendAbiPath, JSON.stringify(abi, null, 2));
  
  console.log('✅ ABI copied to frontend successfully!');
  console.log(`   Location: ${frontendAbiPath}`);
} catch (error) {
  console.error('❌ Error copying ABI:', error.message);
  console.log('   Make sure to compile the contract first: npm run compile');
  process.exit(1);
}

