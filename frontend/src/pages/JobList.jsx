import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ethers } from 'ethers';
import { getClientJobs, getFreelancerJobs, getJob, getStateName, formatAddress } from '../utils/contract';
import { getJob as getJobMetadata } from '../utils/api';
import { useAccount } from '../contexts/AccountContext';
import { JOB_STATES } from '../utils/constants';
import SkeletonLoader from '../components/SkeletonLoader';
import { formatETH } from '../utils/contract';

const JobList = () => {
  const { account } = useAccount();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'client', 'freelancer'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'open', 'funded', etc.
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [sortBy, setSortBy] = useState('newest'); // 'newest', 'oldest'

  useEffect(() => {
    if (account) {
      loadJobs();
    } else {
      setLoading(false);
    }
  }, [account, filter]);

  useEffect(() => {
    applyFilters();
  }, [jobs, searchQuery, statusFilter, sortBy]);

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

  const applyFilters = () => {
    let filtered = [...jobs];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((job) => {
        const title = job.metadata?.title?.toLowerCase() || '';
        const description = job.metadata?.description?.toLowerCase() || '';
        const jobId = job.jobId.toString();
        const freelancer = job.freelancer.toLowerCase();
        const client = job.client.toLowerCase();
        
        return (
          title.includes(query) ||
          description.includes(query) ||
          jobId.includes(query) ||
          freelancer.includes(query) ||
          client.includes(query)
        );
      });
    }

    // Status filter
    if (statusFilter !== 'all') {
      const statusMap = {
        open: 0,
        funded: 1,
        submitted: 2,
        approved: 3,
        cancelled: 4,
      };
      filtered = filtered.filter((job) => job.state === statusMap[statusFilter]);
    }

    // Sort
    if (sortBy === 'newest') {
      filtered.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
    } else {
      filtered.sort((a, b) => Number(a.createdAt) - Number(b.createdAt));
    }

    setFilteredJobs(filtered);
  };

  if (!account) {
    return (
      <div className="card text-center py-12">
        <h2 className="text-2xl font-bold mb-4">My Jobs</h2>
        <p className="text-neutral-600 mb-6">Please connect your wallet to view your jobs.</p>
      </div>
    );
  }

  if (loading) {
    return <SkeletonLoader count={6} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 mb-2">My Jobs</h1>
        <p className="text-neutral-600">Filter by your role and inspect each job's status.</p>
      </div>

      {/* Filters and Search */}
      <div className="card space-y-4">
        {/* Role Filter */}
        <div>
          <label className="text-sm font-semibold text-neutral-700 mb-2 block">Filter by Role</label>
          <div className="flex flex-wrap gap-2">
            {['all', 'client', 'freelancer'].map((role) => (
              <button
                key={role}
                onClick={() => setFilter(role)}
                className={`px-4 py-2 rounded-xl font-semibold transition-all ${
                  filter === role
                    ? 'bg-primary-600 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
                aria-pressed={filter === role}
              >
                {role === 'all' ? 'All Jobs' : role === 'client' ? 'As Client' : 'As Freelancer'}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter and Search */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="statusFilter" className="text-sm font-semibold text-neutral-700 mb-2 block">
              Filter by Status
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="funded">Funded</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label htmlFor="search" className="text-sm font-semibold text-neutral-700 mb-2 block">
              Search
            </label>
            <input
              id="search"
              type="text"
              placeholder="Search by title, ID, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input"
            />
          </div>
        </div>

        {/* Sort */}
        <div>
          <label htmlFor="sortBy" className="text-sm font-semibold text-neutral-700 mb-2 block">
            Sort By
          </label>
          <select
            id="sortBy"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="card bg-red-50 border-red-200 text-red-800">
          {error}
        </div>
      )}

      {/* Jobs Grid */}
      {filteredJobs.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-neutral-600 mb-4">
            {searchQuery || statusFilter !== 'all'
              ? 'No jobs match your filters.'
              : 'No jobs found. Post your first job to get started!'}
          </p>
          {!searchQuery && statusFilter === 'all' && (
            <Link to="/post">
              <button className="btn btn-primary">Post Job</button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.map((job, index) => {
            const stateName = getStateName(job.state);
            const stateInfo = JOB_STATES[job.state] || { icon: '📋', color: 'neutral' };
            
            return (
              <motion.div
                key={job.jobId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="card job-card cursor-pointer"
                onClick={() => window.location.href = `/job/${job.jobId}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`status-badge status-${stateName.toLowerCase()}`}>
                    {stateInfo.icon} {stateName}
                  </span>
                  <span className="text-sm text-neutral-500">#{job.jobId}</span>
                </div>
                
                <h3 className="text-lg font-bold mb-2 line-clamp-1">
                  {job.metadata?.title || `Job #${job.jobId}`}
                </h3>
                
                <p className="text-sm text-neutral-600 mb-4 line-clamp-2">
                  {job.metadata?.description || 'No description available'}
                </p>
                
                <div className="flex items-center justify-between text-sm mb-4">
                  <div>
                    <span className="text-neutral-500">Freelancer: </span>
                    <span className="font-mono">{formatAddress(job.freelancer)}</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-neutral-200">
                  <div className="font-bold text-primary-600">
                    {formatETH(job.amount)} ETH
                  </div>
                  <Link
                    to={`/job/${job.jobId}`}
                    onClick={(e) => e.stopPropagation()}
                    className="btn btn-secondary text-sm"
                  >
                    View Details
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default JobList;
