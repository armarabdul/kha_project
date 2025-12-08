import { ethers } from 'ethers';
import FreelanceEscrowABI from './FreelanceEscrowABI.json';

// Resolve ABI regardless of shape (some builds export { abi }, others are raw ABI arrays)
const RESOLVED_ABI = Array.isArray(FreelanceEscrowABI?.abi)
  ? FreelanceEscrowABI.abi
  : Array.isArray(FreelanceEscrowABI)
    ? FreelanceEscrowABI
    : FreelanceEscrowABI?.default || FreelanceEscrowABI;

// Contract address from Vite env
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '';

const assertAddress = () => {
  if (!CONTRACT_ADDRESS) {
    throw new Error('Contract address is missing. Set VITE_CONTRACT_ADDRESS in frontend/.env');
  }
};

// Provider
export const getProvider = () => {
  if (typeof window !== 'undefined' && window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum);
  }
  throw new Error('MetaMask is not installed or window.ethereum is unavailable');
};

// Contract factory
export const getContract = async (signerOrProvider) => {
  assertAddress();
  const provider = signerOrProvider || (await getProvider());
  const signer = provider.getSigner ? await provider.getSigner() : provider;
  return new ethers.Contract(CONTRACT_ADDRESS, RESOLVED_ABI, signer);
};

// Convenience: signer & actions
const getSigner = async () => {
  const provider = getProvider();
  return await provider.getSigner();
};

export const postJob = async (freelancerAddress, metadataURI) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.postJob(freelancerAddress, metadataURI);
  // Return transaction object, not receipt (caller will await tx.wait())
  return tx;
};

// Helper function to extract jobId from receipt - ROBUST VERSION
export const extractJobIdFromReceipt = (receipt, contract) => {
  if (!receipt || !contract) {
    console.error("❌ extractJobIdFromReceipt: Missing receipt or contract");
    return null;
  }

  console.log("🔍 Extracting jobId from receipt...");
  console.log("Receipt:", receipt);
  console.log("Receipt logs:", receipt.logs);
  console.log("Receipt logs length:", receipt.logs?.length);
  console.log("Contract address:", CONTRACT_ADDRESS);

  if (!receipt.logs || receipt.logs.length === 0) {
    console.error("❌ No logs in receipt");
    return null;
  }

  try {
    // Get the JobPosted event definition from ABI
    const jobPostedEvent = contract.interface.getEvent('JobPosted');
    const eventTopicHash = jobPostedEvent.topicHash;
    
    console.log("JobPosted event topic hash:", eventTopicHash);

    // Filter logs by contract address and event signature
    for (const log of receipt.logs) {
      // Check if log is from our contract
      const logAddress = log.address?.toLowerCase() || log.address;
      const contractAddressLower = CONTRACT_ADDRESS.toLowerCase();
      
      if (logAddress !== contractAddressLower) {
        console.log(`Skipping log from different address: ${logAddress}`);
        continue;
      }

      // Check if this log matches JobPosted event signature (first topic)
      if (log.topics && log.topics.length > 0 && log.topics[0] === eventTopicHash) {
        console.log("✅ Found JobPosted event log:", log);
        
        try {
          // Parse the log using contract interface
          const parsed = contract.interface.parseLog({
            topics: log.topics,
            data: log.data || '0x'
          });
          
          console.log("Parsed event:", parsed);
          
          if (parsed && parsed.name === 'JobPosted') {
            // Extract jobId - it's the first indexed parameter (args[0])
            // In ethers v6, args can be accessed by index or name
            let jobId = null;
            
            if (parsed.args && parsed.args.length > 0) {
              // Try accessing by index first (most reliable)
              jobId = parsed.args[0]?.toString();
              console.log("Extracted jobId from args[0]:", jobId);
            }
            
            // Fallback: try accessing by name
            if (!jobId && parsed.args?.jobId) {
              jobId = parsed.args.jobId.toString();
              console.log("Extracted jobId from args.jobId:", jobId);
            }
            
            if (jobId) {
              console.log("✅ Successfully extracted jobId:", jobId);
              return jobId;
            } else {
              console.error("❌ Could not extract jobId from parsed args:", parsed.args);
            }
          }
        } catch (parseError) {
          console.error("❌ Error parsing log:", parseError);
          console.error("Log topics:", log.topics);
          console.error("Log data:", log.data);
        }
      } else {
        console.log("Log does not match JobPosted signature. Topic[0]:", log.topics?.[0]);
      }
    }
    
    console.error("❌ JobPosted event not found in receipt logs");
    console.error("Available logs:", receipt.logs.map((l, i) => ({
      index: i,
      address: l.address,
      topics: l.topics,
      topic0: l.topics?.[0]
    })));
    
  } catch (error) {
    console.error("❌ Error extracting jobId:", error);
    console.error("Error stack:", error.stack);
  }
  
  return null;
};

export const fundJob = async (jobId, amount) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.fundJob(jobId, { value: parseETH(amount) });
  // Return transaction object for tracking
  return tx;
};

export const submitWork = async (jobId, deliverableURI) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.submitWork(jobId, deliverableURI);
  // Return transaction object for tracking
  return tx;
};

export const approveWork = async (jobId) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.approveWork(jobId);
  // Return transaction object for tracking
  return tx;
};

export const cancelJob = async (jobId) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.cancelJob(jobId);
  // Return transaction object for tracking
  return tx;
};

// Views
export const getJob = async (jobId) => {
  const contract = await getContract(await getSigner());
  const job = await contract.getJob(jobId);
  return {
    jobId: Number(job.jobId),
    client: job.client,
    freelancer: job.freelancer,
    amount: job.amount,
    metadataURI: job.metadataURI,
    deliverableURI: job.deliverableURI,
    state: Number(job.state),
    createdAt: Number(job.createdAt),
    updatedAt: Number(job.updatedAt),
  };
};

export const getClientJobs = async (clientAddress) => {
  const contract = await getContract(await getSigner());
  const jobIds = await contract.getClientJobs(clientAddress);
  return jobIds.map((id) => Number(id));
};

export const getFreelancerJobs = async (freelancerAddress) => {
  const contract = await getContract(await getSigner());
  const jobIds = await contract.getFreelancerJobs(freelancerAddress);
  return jobIds.map((id) => Number(id));
};

export const getContractBalance = async () => {
  const contract = await getContract(await getSigner());
  const balance = await contract.getContractBalance();
  return balance;
};

export const getJobCount = async () => {
  const contract = await getContract(await getSigner());
  const count = await contract.getJobCount();
  return Number(count);
};

// Wallet helpers
export const isMetaMaskInstalled = () => typeof window !== 'undefined' && !!window.ethereum;

export const connectWallet = async () => {
  if (!isMetaMaskInstalled()) throw new Error('MetaMask is not installed.');
  const provider = getProvider();
  const accounts = await provider.send('eth_requestAccounts', []);
  return accounts[0];
};

export const getCurrentAccount = async () => {
  if (!isMetaMaskInstalled()) return null;
  try {
    const provider = getProvider();
    const accounts = await provider.send('eth_accounts', []);
    return accounts.length > 0 ? accounts[0] : null;
  } catch (err) {
    console.error('Error getting current account:', err);
    return null;
  }
};

// Format helpers
export const formatAddress = (address) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

export const formatETH = (value) => {
  if (!value) return '0';
  return ethers.formatEther(value);
};

export const parseETH = (value) => ethers.parseEther(value?.toString?.() || '0');

// State names
export const getStateName = (state) => {
  const states = ['Open', 'Funded', 'Submitted', 'Approved', 'Cancelled'];
  return states[state] || 'Unknown';
};

