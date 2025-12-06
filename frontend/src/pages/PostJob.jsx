import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import { postJob, getContract } from '../utils/contract';
import { createMetadata, uploadToIPFS } from '../utils/api';

const PostJob = ({ account }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    freelancerAddress: '',
    title: '',
    description: '',
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate form
      if (!formData.freelancerAddress || !formData.title || !formData.description) {
        throw new Error('Please fill in all required fields');
      }

      if (!ethers.isAddress(formData.freelancerAddress)) {
        throw new Error('Invalid freelancer address');
      }

      // Upload file to IPFS if provided
      let attachmentCID = null;
      if (file) {
        const uploadResult = await uploadToIPFS(file);
        attachmentCID = uploadResult.data.cid;
      }

      // Create metadata and upload to IPFS
      const metadataResult = await createMetadata({
        title: formData.title,
        description: formData.description,
        attachmentCID,
      });

      const metadataURI = metadataResult.data.metadataURI;

      // Post job to smart contract
      const receipt = await postJob(formData.freelancerAddress, metadataURI);
      
      // Get job ID from event
      // postJob already returns the receipt, so we can parse events directly
      const contract = await getContract();
      
      // Parse logs to find JobPosted event
      let jobId = null;
      for (const log of receipt.logs) {
        try {
          const parsedLog = contract.interface.parseLog(log);
          if (parsedLog && parsedLog.name === 'JobPosted') {
            jobId = parsedLog.args.jobId.toString();
            break;
          }
        } catch (e) {
          // Not our event, continue
        }
      }
      
      if (!jobId) {
        throw new Error('Failed to get job ID from transaction');
      }

      setSuccess(`Job posted successfully! Job ID: ${jobId}`);
      
      // Redirect to job details after 2 seconds
      setTimeout(() => {
        navigate(`/job/${jobId}`);
      }, 2000);

    } catch (error) {
      console.error('Error posting job:', error);
      setError(error.message || 'Failed to post job');
    } finally {
      setLoading(false);
    }
  };

  if (!account) {
    return (
      <div className="card">
        <h2>Post a Job</h2>
        <p>Please connect your wallet to post a job.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Post a New Job</h2>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="freelancerAddress">Freelancer Address *</label>
          <input
            type="text"
            id="freelancerAddress"
            name="freelancerAddress"
            value={formData.freelancerAddress}
            onChange={handleChange}
            placeholder="0x..."
            required
          />
        </div>

        <div>
          <label htmlFor="title">Job Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Enter job title"
            required
          />
        </div>

        <div>
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the job requirements..."
            required
          />
        </div>

        <div>
          <label htmlFor="file">Attachment (Optional)</label>
          <input
            type="file"
            id="file"
            name="file"
            onChange={handleFileChange}
          />
          <small>Upload any additional files related to the job</small>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Posting Job...' : 'Post Job'}
        </button>
      </form>
    </div>
  );
};

export default PostJob;

