import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getJob, fundJob, submitWork, approveWork, cancelJob, formatETH, getStateName, formatAddress } from '../utils/contract';
import { getJob as getJobMetadata, updateJobStatus, uploadToIPFS } from '../utils/api';
import { useAccount } from '../contexts/AccountContext';
import { useTransactions } from '../contexts/TransactionContext';
import { JOB_STATES, IPFS_GATEWAY, BLOCK_EXPLORER } from '../utils/constants';
import SkeletonLoader from '../components/SkeletonLoader';

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { account } = useAccount();
  const { addTransaction, updateTransaction } = useTransactions();
  const [job, setJob] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fundAmount, setFundAmount] = useState('');
  const [deliverableFile, setDeliverableFile] = useState(null);

  useEffect(() => {
    loadJob();
  }, [id]);

  const loadJob = async () => {
    try {
      setLoading(true);
      
      // Get job from blockchain
      const chainJob = await getJob(parseInt(id));
      setJob(chainJob);

      // Get metadata from backend
      try {
        const metadataResult = await getJobMetadata(id);
        setMetadata(metadataResult.data);
      } catch (error) {
        console.error('Error loading metadata:', error);
      }
    } catch (error) {
      console.error('Error loading job:', error);
      setError('Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setSuccess('Link copied to clipboard!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleCopyMetadataURI = async () => {
    if (job?.metadataURI) {
      try {
        await navigator.clipboard.writeText(job.metadataURI);
        setSuccess('Metadata URI copied to clipboard!');
        setTimeout(() => setSuccess(''), 3000);
      } catch (error) {
        console.error('Failed to copy:', error);
      }
    }
  };

  const handleFund = async () => {
    if (!fundAmount || parseFloat(fundAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const tx = await fundJob(parseInt(id), fundAmount);
      const txId = addTransaction({
        hash: tx.hash,
        type: 'Fund Job',
        message: 'Funding job...',
        status: 'pending',
      });

      const receipt = await tx.wait();
      updateTransaction(txId, {
        status: 'success',
        message: 'Job funded successfully!',
      });

      setSuccess('Job funded successfully!');
      setFundAmount('');
      await loadJob();
    } catch (error) {
      console.error('Error funding job:', error);
      setError(error.message || 'Failed to fund job');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitWork = async () => {
    if (!deliverableFile) {
      setError('Please select a file to upload');
      return;
    }

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      // Upload deliverable to IPFS
      const uploadResult = await uploadToIPFS(deliverableFile);
      const deliverableURI = uploadResult.data.uri;

      // Submit work to smart contract
      const tx = await submitWork(parseInt(id), deliverableURI);
      const txId = addTransaction({
        hash: tx.hash,
        type: 'Submit Work',
        message: 'Submitting work...',
        status: 'pending',
      });

      const receipt = await tx.wait();
      updateTransaction(txId, {
        status: 'success',
        message: 'Work submitted successfully!',
      });

      // Update backend
      await updateJobStatus(id, {
        status: 'Submitted',
        deliverableURI,
      });

      setSuccess('Work submitted successfully!');
      setDeliverableFile(null);
      await loadJob();
    } catch (error) {
      console.error('Error submitting work:', error);
      setError(error.message || 'Failed to submit work');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const tx = await approveWork(parseInt(id));
      const txId = addTransaction({
        hash: tx.hash,
        type: 'Approve Work',
        message: 'Approving work...',
        status: 'pending',
      });

      const receipt = await tx.wait();
      updateTransaction(txId, {
        status: 'success',
        message: 'Work approved! Payment released.',
      });

      // Update backend
      await updateJobStatus(id, { status: 'Approved' });

      setSuccess('Work approved! Payment released to freelancer.');
      await loadJob();
    } catch (error) {
      console.error('Error approving work:', error);
      setError(error.message || 'Failed to approve work');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this job?')) {
      return;
    }

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const tx = await cancelJob(parseInt(id));
      const txId = addTransaction({
        hash: tx.hash,
        type: 'Cancel Job',
        message: 'Cancelling job...',
        status: 'pending',
      });

      const receipt = await tx.wait();
      updateTransaction(txId, {
        status: 'success',
        message: 'Job cancelled successfully!',
      });

      // Update backend
      await updateJobStatus(id, { status: 'Cancelled' });

      setSuccess('Job cancelled successfully!');
      await loadJob();
    } catch (error) {
      console.error('Error cancelling job:', error);
      setError(error.message || 'Failed to cancel job');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <SkeletonLoader count={1} />;
  }

  if (!job) {
    return (
      <div className="card text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Job Not Found</h2>
        <p className="text-neutral-600 mb-6">The job you're looking for doesn't exist.</p>
        <button onClick={() => navigate('/jobs')} className="btn btn-primary">
          Back to Jobs
        </button>
      </div>
    );
  }

  const isClient = account && account.toLowerCase() === job.client.toLowerCase();
  const isFreelancer = account && account.toLowerCase() === job.freelancer.toLowerCase();
  const stateName = getStateName(job.state);
  const stateInfo = JOB_STATES[job.state] || { icon: '📋', color: 'neutral' };

  // Extract CID from IPFS URI
  const getIPFSLink = (uri) => {
    if (!uri) return null;
    const cid = uri.replace('ipfs://', '');
    return `${IPFS_GATEWAY}${cid}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">
            {metadata?.title || `Job #${job.jobId}`}
          </h1>
          <div className="flex items-center gap-3">
            <span className={`status-badge status-${stateName.toLowerCase()}`}>
              {stateInfo.icon} {stateName}
            </span>
            <span className="text-sm text-neutral-500">Job #{job.jobId}</span>
          </div>
        </div>
        <button
          onClick={handleShare}
          className="btn btn-secondary"
          aria-label="Share job"
        >
          🔗 Share
        </button>
      </div>

      {error && (
        <div className="card bg-red-50 border-red-200 text-red-800">
          {error}
        </div>
      )}
      
      {success && (
        <div className="card bg-green-50 border-green-200 text-green-800">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metadata */}
          {metadata && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card"
            >
              <h2 className="text-xl font-bold mb-4">Job Description</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-neutral-700 mb-2">Title</h3>
                  <p className="text-neutral-900">{metadata.title}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-700 mb-2">Description</h3>
                  <p className="text-neutral-600 whitespace-pre-line">{metadata.description}</p>
                </div>
                {metadata.attachment && (
                  <div>
                    <h3 className="font-semibold text-neutral-700 mb-2">Attachment</h3>
                    <a
                      href={getIPFSLink(metadata.attachment)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:underline"
                    >
                      View Attachment on IPFS →
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Contract Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <h2 className="text-xl font-bold mb-4">Contract Details</h2>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-neutral-200">
                <span className="text-neutral-600">Client</span>
                <span className="font-mono text-sm">{formatAddress(job.client)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-neutral-200">
                <span className="text-neutral-600">Freelancer</span>
                <span className="font-mono text-sm">{formatAddress(job.freelancer)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-neutral-200">
                <span className="text-neutral-600">Amount</span>
                <span className="font-bold text-primary-600">{formatETH(job.amount)} ETH</span>
              </div>
              <div className="flex justify-between py-2 border-b border-neutral-200">
                <span className="text-neutral-600">Status</span>
                <span className={`status-badge status-${stateName.toLowerCase()}`}>
                  {stateName}
                </span>
              </div>
              {job.metadataURI && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-neutral-600">Metadata URI</span>
                    <button
                      onClick={handleCopyMetadataURI}
                      className="text-sm text-primary-600 hover:underline"
                    >
                      Copy
                    </button>
                  </div>
                  <a
                    href={getIPFSLink(job.metadataURI)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-primary-600 hover:underline break-all block"
                  >
                    View on IPFS →
                  </a>
                </div>
              )}
              {job.deliverableURI && (
                <div className="pt-2">
                  <span className="text-neutral-600 block mb-2">Deliverable</span>
                  <a
                    href={getIPFSLink(job.deliverableURI)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:underline"
                  >
                    View Deliverable on IPFS →
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Action Panel */}
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card sticky top-24"
          >
            <h2 className="text-xl font-bold mb-4">Actions</h2>
            
            {isClient && (
              <div className="space-y-4">
                {job.state === 0 && (
                  <div>
                    <label htmlFor="fundAmount" className="label mb-2 block">
                      Fund Amount (ETH)
                    </label>
                    <input
                      className="input mb-3"
                      type="number"
                      id="fundAmount"
                      step="0.001"
                      min="0"
                      value={fundAmount}
                      onChange={(e) => setFundAmount(e.target.value)}
                      placeholder="0.1"
                      aria-required="true"
                    />
                    <button
                      className="btn btn-primary w-full"
                      onClick={handleFund}
                      disabled={actionLoading || !fundAmount}
                      aria-label="Fund job"
                    >
                      {actionLoading ? (
                        <>
                          <span className="spinner" />
                          Funding...
                        </>
                      ) : (
                        '💰 Fund Job'
                      )}
                    </button>
                  </div>
                )}

                {job.state === 2 && (
                  <button
                    className="btn btn-success w-full"
                    onClick={handleApprove}
                    disabled={actionLoading}
                    aria-label="Approve work"
                  >
                    {actionLoading ? (
                      <>
                        <span className="spinner" />
                        Approving...
                      </>
                    ) : (
                      '✅ Approve Work'
                    )}
                  </button>
                )}

                {(job.state === 0 || job.state === 1) && (
                  <button
                    className="btn btn-danger w-full"
                    onClick={handleCancel}
                    disabled={actionLoading}
                    aria-label="Cancel job"
                  >
                    {actionLoading ? (
                      <>
                        <span className="spinner" />
                        Cancelling...
                      </>
                    ) : (
                      '❌ Cancel Job'
                    )}
                  </button>
                )}
              </div>
            )}

            {isFreelancer && job.state === 1 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="deliverableFile" className="label mb-2 block">
                    Upload Deliverable
                  </label>
                  <input
                    className="file-input mb-3"
                    type="file"
                    id="deliverableFile"
                    onChange={(e) => setDeliverableFile(e.target.files[0])}
                    aria-describedby="deliverableFile-help"
                  />
                  {deliverableFile && (
                    <p className="text-sm text-neutral-600 mb-3">
                      Selected: {deliverableFile.name}
                    </p>
                  )}
                  <button
                    className="btn btn-primary w-full"
                    onClick={handleSubmitWork}
                    disabled={actionLoading || !deliverableFile}
                    aria-label="Submit work"
                  >
                    {actionLoading ? (
                      <>
                        <span className="spinner" />
                        Submitting...
                      </>
                    ) : (
                      '📤 Submit Work'
                    )}
                  </button>
                </div>
              </div>
            )}

            {!isClient && !isFreelancer && account && (
              <p className="text-neutral-600 text-sm">
                You are not the client or freelancer for this job.
              </p>
            )}

            {!account && (
              <p className="text-neutral-600 text-sm">
                Please connect your wallet to interact with this job.
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default JobDetails;
