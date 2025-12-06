import { ethers } from 'ethers';
import FreelanceEscrowABI from './FreelanceEscrowABI.json';

// Contract address - Update this after deployment
const CONTRACT_ADDRESS = process.env.VITE_CONTRACT_ADDRESS || '';

// Get provider
export const getProvider = () => {
  if (typeof window.ethereum !== 'undefined') {
    return new ethers.BrowserProvider(window.ethereum);
  }
  throw new Error('MetaMask is not installed');
};

// Get signer
export const getSigner = async () => {
  const provider = getProvider();
  return await provider.getSigner();
};

// Get contract instance
export const getContract = async () => {
  const signer = await getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, FreelanceEscrowABI.abi, signer);
};

// Check if MetaMask is installed
export const isMetaMaskInstalled = () => {
  return typeof window.ethereum !== 'undefined';
};

// Connect to MetaMask
export const connectWallet = async () => {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed. Please install MetaMask to continue.');
  }

  try {
    const provider = getProvider();
    const accounts = await provider.send('eth_requestAccounts', []);
    return accounts[0];
  } catch (error) {
    throw new Error(`Failed to connect wallet: ${error.message}`);
  }
};

// Get current account
export const getCurrentAccount = async () => {
  if (!isMetaMaskInstalled()) {
    return null;
  }

  try {
    const provider = getProvider();
    const accounts = await provider.send('eth_accounts', []);
    return accounts.length > 0 ? accounts[0] : null;
  } catch (error) {
    console.error('Error getting current account:', error);
    return null;
  }
};

// Format address
export const formatAddress = (address) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

// Format ETH value
export const formatETH = (value) => {
  if (!value) return '0';
  return ethers.formatEther(value);
};

// Parse ETH value
export const parseETH = (value) => {
  return ethers.parseEther(value.toString());
};

// Contract helper functions
export const postJob = async (freelancerAddress, metadataURI) => {
  const contract = await getContract();
  const tx = await contract.postJob(freelancerAddress, metadataURI);
  const receipt = await tx.wait();
  return receipt;
};

export const fundJob = async (jobId, amount) => {
  const contract = await getContract();
  const tx = await contract.fundJob(jobId, { value: parseETH(amount) });
  const receipt = await tx.wait();
  return receipt;
};

export const submitWork = async (jobId, deliverableURI) => {
  const contract = await getContract();
  const tx = await contract.submitWork(jobId, deliverableURI);
  const receipt = await tx.wait();
  return receipt;
};

export const approveWork = async (jobId) => {
  const contract = await getContract();
  const tx = await contract.approveWork(jobId);
  const receipt = await tx.wait();
  return receipt;
};

export const cancelJob = async (jobId) => {
  const contract = await getContract();
  const tx = await contract.cancelJob(jobId);
  const receipt = await tx.wait();
  return receipt;
};

export const getJob = async (jobId) => {
  const contract = await getContract();
  const job = await contract.getJob(jobId);
  return {
    jobId: Number(job.jobId),
    client: job.client,
    freelancer: job.freelancer,
    amount: job.amount,
    metadataURI: job.metadataURI,
    deliverableURI: job.deliverableURI,
    state: Number(job.state), // 0: Open, 1: Funded, 2: Submitted, 3: Approved, 4: Cancelled
    createdAt: Number(job.createdAt),
    updatedAt: Number(job.updatedAt),
  };
};

export const getClientJobs = async (clientAddress) => {
  const contract = await getContract();
  const jobIds = await contract.getClientJobs(clientAddress);
  return jobIds.map(id => Number(id));
};

export const getFreelancerJobs = async (freelancerAddress) => {
  const contract = await getContract();
  const jobIds = await contract.getFreelancerJobs(freelancerAddress);
  return jobIds.map(id => Number(id));
};

// State names
export const getStateName = (state) => {
  const states = ['Open', 'Funded', 'Submitted', 'Approved', 'Cancelled'];
  return states[state] || 'Unknown';
};

