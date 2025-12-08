import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getJob, fundJob, submitWork, approveWork, cancelJob, formatETH, getStateName } from '../utils/contract';
import { getJob as getJobMetadata, updateJobStatus, uploadToIPFS } from '../utils/api';

const JobDetails = ({ account }) => {
  const { id } = useParams();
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

  const handleFund = async () => {
    if (!fundAmount || parseFloat(fundAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      await fundJob(parseInt(id), fundAmount);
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
      await submitWork(parseInt(id), deliverableURI);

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
      await approveWork(parseInt(id));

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
      await cancelJob(parseInt(id));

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
    return <div className="loading">Loading job details...</div>;
  }

  if (!job) {
    return <div className="error">Job not found</div>;
  }

  const isClient = account && account.toLowerCase() === job.client.toLowerCase();
  const isFreelancer = account && account.toLowerCase() === job.freelancer.toLowerCase();
  const stateName = getStateName(job.state);

  return (
    <div className="section">
      <div className="card section">
        <div>
          <h2>Job Details</h2>
          <p className="muted">Review on-chain data and off-chain metadata.</p>
        </div>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <div className="grid">
          <div className="section">
            <div className="job-meta">
              <span className={`status-badge status-${stateName.toLowerCase()}`}>{stateName}</span>
              <span className="muted">Job #{job.jobId}</span>
            </div>
            {metadata && (
              <div className="section">
                <div>
                  <div className="label">Title</div>
                  <div>{metadata.title}</div>
                </div>
                <div>
                  <div className="label">Description</div>
                  <p className="muted" style={{ whiteSpace: 'pre-line' }}>{metadata.description}</p>
                </div>
              </div>
            )}
            <div className="section">
              <div><span className="label">Client</span><div className="muted">{job.client}</div></div>
              <div><span className="label">Freelancer</span><div className="muted">{job.freelancer}</div></div>
              <div><span className="label">Amount</span><div><strong>{formatETH(job.amount)} ETH</strong></div></div>
              {job.deliverableURI && (
                <div>
                  <span className="label">Deliverable</span>
                  <div><a href={job.deliverableURI} target="_blank" rel="noopener noreferrer">View Deliverable</a></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Client Actions */}
      {isClient && (
        <div className="card section">
          <h3>Client Actions</h3>
          <div className="section">
            {job.state === 0 && (
              <div className="section">
                <div className="field">
                  <label className="label" htmlFor="fundAmount">Fund Amount (ETH)</label>
                  <input
                    className="input"
                    type="number"
                    id="fundAmount"
                    step="0.001"
                    min="0"
                    value={fundAmount}
                    onChange={(e) => setFundAmount(e.target.value)}
                    placeholder="0.1"
                  />
                </div>
                <div className="action-row">
                  <button
                    className="btn btn-primary"
                    onClick={handleFund}
                    disabled={actionLoading || !fundAmount}
                  >
                    {actionLoading ? <span className="spinner" /> : null}
                    {actionLoading ? 'Funding...' : 'Fund Job'}
                  </button>
                </div>
              </div>
            )}

            {job.state === 2 && (
              <button
                className="btn btn-success"
                onClick={handleApprove}
                disabled={actionLoading}
              >
                {actionLoading ? <span className="spinner" /> : null}
                {actionLoading ? 'Approving...' : 'Approve Work'}
              </button>
            )}

            {(job.state === 0 || job.state === 1) && (
              <button
                className="btn btn-danger"
                onClick={handleCancel}
                disabled={actionLoading}
              >
                {actionLoading ? <span className="spinner" /> : null}
                {actionLoading ? 'Cancelling...' : 'Cancel Job'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Freelancer Actions */}
      {isFreelancer && job.state === 1 && (
        <div className="card section">
          <h3>Freelancer Actions</h3>
          <div className="section">
            <div className="field">
              <label className="label" htmlFor="deliverableFile">Upload Deliverable</label>
              <input
                className="file-input"
                type="file"
                id="deliverableFile"
                onChange={(e) => setDeliverableFile(e.target.files[0])}
              />
            </div>
            <div className="action-row">
              <button
                className="btn btn-primary"
                onClick={handleSubmitWork}
                disabled={actionLoading || !deliverableFile}
              >
                {actionLoading ? <span className="spinner" /> : null}
                {actionLoading ? 'Submitting...' : 'Submit Work'}
              </button>
            </div>
          </div>
        </div>
      )}

      {!isClient && !isFreelancer && account && (
        <div className="card">
          <p className="muted">You are not the client or freelancer for this job.</p>
        </div>
      )}

      {!account && (
        <div className="card">
          <p className="muted">Please connect your wallet to interact with this job.</p>
        </div>
      )}
    </div>
  );
};

export default JobDetails;

