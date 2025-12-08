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
  return tx.wait();
};

export const fundJob = async (jobId, amount) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.fundJob(jobId, { value: parseETH(amount) });
  return tx.wait();
};

export const submitWork = async (jobId, deliverableURI) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.submitWork(jobId, deliverableURI);
  return tx.wait();
};

export const approveWork = async (jobId) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.approveWork(jobId);
  return tx.wait();
};

export const cancelJob = async (jobId) => {
  const contract = await getContract(await getSigner());
  const tx = await contract.cancelJob(jobId);
  return tx.wait();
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

