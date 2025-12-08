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
        const uploadData = uploadResult?.data || uploadResult;
        attachmentCID = uploadData?.cid || uploadData?.data?.cid || null;
        if (file && !attachmentCID) {
          throw new Error('File upload failed: missing CID');
        }
      }

      // Create metadata and upload to IPFS
      const metadataResult = await createMetadata({
        title: formData.title,
        description: formData.description,
        attachmentCID,
      });

      const metadataData = metadataResult?.data || metadataResult;
      const metadataURI =
        metadataData?.metadataURI ||
        metadataData?.data?.metadataURI ||
        null;

      if (!metadataURI) {
        throw new Error('Metadata creation failed: metadataURI not returned');
      }

      // Post job to smart contract
      const receipt = await postJob(formData.freelancerAddress, metadataURI);

      // Get job ID from event (supports ethers v6 EventLog or raw logs)
      const contract = await getContract();
      let jobId = null;
      for (const log of receipt?.logs || []) {
        try {
          if (log?.fragment?.name === 'JobPosted' && log?.args?.jobId) {
            jobId = log.args.jobId.toString();
            break;
          }
          if (log?.topics && log?.data) {
            const parsed = contract.interface.parseLog(log);
            if (parsed?.name === 'JobPosted' && parsed.args?.jobId) {
              jobId = parsed.args.jobId.toString();
              break;
            }
          }
        } catch (err) {
          // ignore non-matching logs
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
        <p className="muted">Please connect your wallet to post a job.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="section">
        <div>
          <h2>Post a New Job</h2>
          <p className="muted">Create a job, attach an optional file, and publish to the network.</p>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <form onSubmit={handleSubmit} className="section">
          <div className="field">
            <label className="label" htmlFor="freelancerAddress">Freelancer Address *</label>
            <input
              className="input"
              type="text"
              id="freelancerAddress"
              name="freelancerAddress"
              value={formData.freelancerAddress}
              onChange={handleChange}
              placeholder="0x..."
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="title">Job Title *</label>
            <input
              className="input"
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter job title"
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="description">Description *</label>
            <textarea
              className="textarea"
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the job requirements..."
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="file">Attachment (Optional)</label>
            <input
              className="file-input"
              type="file"
              id="file"
              name="file"
              onChange={handleFileChange}
            />
            <small className="muted">
              Upload supporting files (images, docs, archives). Optional.
            </small>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : null}
              {loading ? 'Posting Job...' : 'Post Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostJob;

