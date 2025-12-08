import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { getClientJobs, getFreelancerJobs, getJob, getStateName } from '../utils/contract';
import { getJob as getJobMetadata } from '../utils/api';

const JobList = ({ account }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'client', 'freelancer'

  useEffect(() => {
    if (account) {
      loadJobs();
    }
  }, [account, filter]);

  const loadJobs = async () => {
    try {
      setLoading(true);
      setError('');

      let jobIds = [];
      
      if (filter === 'all') {
        const clientIds = await getClientJobs(account);
        const freelancerIds = await getFreelancerJobs(account);
        jobIds = [...new Set([...clientIds, ...freelancerIds])];
      } else if (filter === 'client') {
        jobIds = await getClientJobs(account);
      } else if (filter === 'freelancer') {
        jobIds = await getFreelancerJobs(account);
      }

      // Fetch job details and metadata
      const jobsData = await Promise.all(
        jobIds.map(async (jobId) => {
          try {
            const chainJob = await getJob(jobId);
            let metadata = null;
            
            try {
              const metadataResult = await getJobMetadata(jobId);
              if (metadataResult.data) {
                metadata = metadataResult.data;
              }
            } catch (error) {
              console.error('Error loading metadata:', error);
            }

            return {
              ...chainJob,
              metadata,
            };
          } catch (error) {
            console.error(`Error loading job ${jobId}:`, error);
            return null;
          }
        })
      );

      setJobs(jobsData.filter(job => job !== null));
    } catch (error) {
      console.error('Error loading jobs:', error);
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  if (!account) {
    return (
      <div className="card">
        <h2>My Jobs</h2>
        <p className="muted">Please connect your wallet to view your jobs.</p>
      </div>
    );
  }

  if (loading) {
    return <div className="loading">Loading jobs...</div>;
  }

  return (
    <div className="section">
      <div className="card">
        <div className="section">
          <div>
            <h2>My Jobs</h2>
            <p className="muted">Filter by your role and inspect each job’s status.</p>
          </div>

          <div className="pill-group" style={{ width: 'fit-content' }}>
            <button
              className={`pill ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All Jobs
            </button>
            <button
              className={`pill ${filter === 'client' ? 'active' : ''}`}
              onClick={() => setFilter('client')}
            >
              As Client
            </button>
            <button
              className={`pill ${filter === 'freelancer' ? 'active' : ''}`}
              onClick={() => setFilter('freelancer')}
            >
              As Freelancer
            </button>
          </div>

          {error && <div className="error">{error}</div>}

          {jobs.length === 0 ? (
            <p className="muted">No jobs found.</p>
          ) : (
            <div className="grid">
              {jobs.map((job) => {
                const stateName = getStateName(job.state);
                return (
                  <div key={job.jobId} className="card job-card">
                    <div className="job-meta">
                      <span className={`status-badge status-${stateName.toLowerCase()}`}>{stateName}</span>
                      <span className="muted">Job #{job.jobId}</span>
                    </div>
                    <div>
                      <h3 style={{ marginBottom: '6px' }}>
                        <Link to={`/job/${job.jobId}`}>
                          {job.metadata?.title || `Job #${job.jobId}`}
                        </Link>
                      </h3>
                      <p className="muted">
                        {job.metadata?.description?.substring(0, 110) || 'No description'}
                        {job.metadata?.description?.length > 110 ? '...' : ''}
                      </p>
                    </div>
                    <div className="job-meta">
                      <strong>{ethers.formatEther(job.amount)} ETH</strong>
                    </div>
                    <div className="action-row">
                      <Link to={`/job/${job.jobId}`}>
                        <button className="btn btn-secondary">View Details</button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobList;

