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
        <p>Please connect your wallet to view your jobs.</p>
      </div>
    );
  }

  if (loading) {
    return <div className="loading">Loading jobs...</div>;
  }

  return (
    <div>
      <div className="card">
        <h2>My Jobs</h2>
        
        <div style={{ marginBottom: '20px' }}>
          <button
            className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('all')}
          >
            All Jobs
          </button>
          <button
            className={`btn ${filter === 'client' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('client')}
          >
            As Client
          </button>
          <button
            className={`btn ${filter === 'freelancer' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('freelancer')}
          >
            As Freelancer
          </button>
        </div>

        {error && <div className="error">{error}</div>}

        {jobs.length === 0 ? (
          <p>No jobs found.</p>
        ) : (
          <div>
            {jobs.map((job) => {
              const stateName = getStateName(job.state);
              return (
                <div key={job.jobId} className="card" style={{ marginBottom: '15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3>
                        <Link to={`/job/${job.jobId}`}>
                          {job.metadata?.title || `Job #${job.jobId}`}
                        </Link>
                      </h3>
                      <p style={{ color: '#6b7280', marginTop: '8px' }}>
                        {job.metadata?.description?.substring(0, 100) || 'No description'}
                        {job.metadata?.description?.length > 100 ? '...' : ''}
                      </p>
                      <div style={{ marginTop: '12px' }}>
                        <span className={`status-badge status-${stateName.toLowerCase()}`}>
                          {stateName}
                        </span>
                        <span style={{ marginLeft: '10px' }}>
                          Amount: {ethers.formatEther(job.amount)} ETH
                        </span>
                      </div>
                    </div>
                    <Link to={`/job/${job.jobId}`}>
                      <button className="btn btn-primary">View Details</button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobList;

