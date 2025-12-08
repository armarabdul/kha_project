import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import { motion } from 'framer-motion';
import { postJob, getContract } from '../utils/contract';
import { createMetadata, uploadToIPFS } from '../utils/api';
import { useAccount } from '../contexts/AccountContext';
import { useTransactions } from '../contexts/TransactionContext';
import { extractJobIdFromReceipt } from '../utils/contract';
import { MAX_FILE_SIZE } from '../utils/constants';

const PostJob = () => {
  const navigate = useNavigate();
  const { account } = useAccount();
  const { addTransaction, updateTransaction } = useTransactions();
  const [formData, setFormData] = useState({
    freelancerAddress: '',
    title: '',
    description: '',
  });
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [metadataURI, setMetadataURI] = useState('');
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
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.size > MAX_FILE_SIZE) {
        setError(`File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`);
        return;
      }
      setFile(selectedFile);
      setError('');
    }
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
        setUploadProgress(30);
        const uploadResult = await uploadToIPFS(file);
        const uploadData = uploadResult?.data || uploadResult;
        attachmentCID = uploadData?.cid || uploadData?.data?.cid || null;
        if (file && !attachmentCID) {
          throw new Error('File upload failed: missing CID');
        }
        setUploadProgress(60);
      }

      // Create metadata and upload to IPFS
      const metadataResult = await createMetadata({
        title: formData.title,
        description: formData.description,
        attachmentCID,
      });

      const metadataData = metadataResult?.data || metadataResult;
      const finalMetadataURI =
        metadataData?.metadataURI ||
        metadataData?.data?.metadataURI ||
        null;

      if (!finalMetadataURI) {
        throw new Error('Metadata creation failed: metadataURI not returned');
      }

      setMetadataURI(finalMetadataURI);
      setUploadProgress(80);

      // Post job to smart contract
      const txResponse = await postJob(formData.freelancerAddress, finalMetadataURI);
      
      // Add transaction to toast system
      const txId = addTransaction({
        hash: txResponse.hash,
        type: 'Post Job',
        message: 'Posting job to blockchain...',
        status: 'pending',
      });

      const receipt = await txResponse.wait();
      setUploadProgress(100);

      // Update transaction status
      updateTransaction(txId, {
        status: 'success',
        message: 'Job posted successfully!',
      });

      // Get job ID from event
      const contract = await getContract();
      let jobId = extractJobIdFromReceipt(receipt, contract);
      
      // Fallback: use getJobCount() if event parsing fails
      if (!jobId) {
        console.warn("⚠️ Could not extract jobId from event, using getJobCount() fallback");
        try {
          const jobCount = await contract.getJobCount();
          jobId = jobCount.toString();
        } catch (fallbackError) {
          console.error("❌ Fallback also failed:", fallbackError);
          throw new Error('Failed to get job ID from transaction.');
        }
      }

      setSuccess(`Job posted successfully! Job ID: ${jobId}`);

      // Redirect to job details after 2 seconds
      setTimeout(() => {
        navigate(`/job/${jobId}`);
      }, 2000);
    } catch (error) {
      console.error('Error posting job:', error);
      setError(error.message || 'Failed to post job');
      if (error.transactionHash) {
        addTransaction({
          hash: error.transactionHash,
          type: 'Post Job',
          message: 'Job posting failed',
          status: 'error',
        });
      }
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  if (!account) {
    return (
      <div className="card text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Post a Job</h2>
        <p className="text-neutral-600 mb-6">Please connect your wallet to post a job.</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto"
    >
      <div className="card">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Post a New Job</h1>
          <p className="text-neutral-600">Create a job, attach an optional file, and publish to the network.</p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-800">
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800">
            {success}
          </div>
        )}

        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-neutral-700">Upload Progress</span>
              <span className="text-sm text-neutral-600">{uploadProgress}%</span>
            </div>
            <div className="w-full bg-neutral-200 rounded-full h-2">
              <motion.div
                className="bg-primary-600 h-2 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${uploadProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="freelancerAddress" className="label mb-2 block">
              Freelancer Address *
            </label>
            <input
              className="input"
              type="text"
              id="freelancerAddress"
              name="freelancerAddress"
              value={formData.freelancerAddress}
              onChange={handleChange}
              placeholder="0x..."
              required
              aria-required="true"
              aria-describedby="freelancerAddress-help"
            />
            <p id="freelancerAddress-help" className="text-sm text-neutral-500 mt-1">
              Enter the Ethereum address of the freelancer
            </p>
          </div>

          <div>
            <label htmlFor="title" className="label mb-2 block">
              Job Title *
            </label>
            <input
              className="input"
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter job title"
              required
              aria-required="true"
              maxLength={100}
            />
          </div>

          <div>
            <label htmlFor="description" className="label mb-2 block">
              Description *
            </label>
            <textarea
              className="textarea"
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the job requirements..."
              required
              aria-required="true"
              rows={6}
              maxLength={2000}
            />
            <p className="text-sm text-neutral-500 mt-1">
              {formData.description.length}/2000 characters
            </p>
          </div>

          <div>
            <label htmlFor="file" className="label mb-2 block">
              Attachment (Optional)
            </label>
            <input
              className="file-input"
              type="file"
              id="file"
              name="file"
              onChange={handleFileChange}
              aria-describedby="file-help"
            />
            {file && (
              <div className="mt-2 p-3 bg-neutral-50 rounded-xl flex items-center justify-between">
                <span className="text-sm text-neutral-700">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            )}
            <p id="file-help" className="text-sm text-neutral-500 mt-1">
              Upload supporting files (max {MAX_FILE_SIZE / 1024 / 1024}MB). Optional.
            </p>
          </div>

          {metadataURI && (
            <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl">
              <p className="text-sm font-semibold text-primary-700 mb-1">Metadata URI:</p>
              <p className="text-xs font-mono text-primary-600 break-all">{metadataURI}</p>
            </div>
          )}

          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={loading}
              aria-label="Post job"
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Posting Job...
                </>
              ) : (
                'Post Job'
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};

export default PostJob;
