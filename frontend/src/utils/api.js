import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Create job metadata
export const createJob = async (jobData) => {
  const response = await api.post('/jobs', jobData);
  return response.data;
};

// Get job by ID
export const getJob = async (jobId) => {
  const response = await api.get(`/jobs/${jobId}`);
  return response.data;
};

// Get jobs by address
export const getJobsByAddress = async (address, role = null) => {
  const params = role ? { role } : {};
  const response = await api.get(`/jobs/address/${address}`, { params });
  return response.data;
};

// Update job status
export const updateJobStatus = async (jobId, updates) => {
  const response = await api.patch(`/jobs/${jobId}`, updates);
  return response.data;
};

// Upload file to IPFS
export const uploadToIPFS = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Create metadata JSON and upload to IPFS
export const createMetadata = async (metadata) => {
  const response = await api.post('/metadata', metadata);
  return response.data;
};

export default api;

