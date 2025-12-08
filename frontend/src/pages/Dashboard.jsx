import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { motion } from 'framer-motion';
import { getClientJobs, getFreelancerJobs, getJob, getContractBalance, getStateName, formatETH } from '../utils/contract';
import { useAccount } from '../contexts/AccountContext';
import { JOB_STATES } from '../utils/constants';
import SkeletonLoader from '../components/SkeletonLoader';

const Dashboard = () => {
  const navigate = useNavigate();
  const { account, displayName } = useAccount();
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    funded: 0,
    submitted: 0,
    approved: 0,
    cancelled: 0,
    balance: '0',
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (account) {
      loadDashboardData();
    } else {
      setLoading(false);
    }
  }, [account]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load jobs from contract
      let clientIds = [];
      let freelancerIds = [];
      
      try {
        clientIds = await getClientJobs(account);
      } catch (error) {
        console.error('Error loading client jobs:', error);
      }
      
      try {
        freelancerIds = await getFreelancerJobs(account);
      } catch (error) {
        console.error('Error loading freelancer jobs:', error);
      }
      
      const allIds = [...new Set([...clientIds, ...freelancerIds])];

      const jobs = await Promise.all(
        allIds.map(async (id) => {
          try {
            return await getJob(id);
          } catch {
            return null;
          }
        })
      );

      const validJobs = jobs.filter(Boolean);
      
      // Calculate stats
      const statsData = {
        total: validJobs.length,
        open: validJobs.filter((j) => j.state === 0).length,
        funded: validJobs.filter((j) => j.state === 1).length,
        submitted: validJobs.filter((j) => j.state === 2).length,
        approved: validJobs.filter((j) => j.state === 3).length,
        cancelled: validJobs.filter((j) => j.state === 4).length,
        balance: '0',
      };

      // Get contract balance
      try {
        const balance = await getContractBalance();
        statsData.balance = balance.toString();
      } catch (error) {
        console.error('Error loading balance:', error);
        // Keep default '0' if balance fetch fails
      }

      setStats(statsData);

      // Load recent activity (last 6 jobs, sorted by creation)
      const sortedJobs = validJobs
        .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
        .slice(0, 6);
      
      setRecentActivity(sortedJobs.map(job => ({
        id: job.jobId,
        type: 'Job Posted',
        jobId: job.jobId,
        address: job.client,
        timestamp: Number(job.createdAt) * 1000,
        state: getStateName(job.state),
      })));

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData = [
    { name: 'Open', value: stats.open, color: '#06b6d4' },
    { name: 'Funded', value: stats.funded, color: '#eab308' },
    { name: 'Submitted', value: stats.submitted, color: '#a855f7' },
    { name: 'Approved', value: stats.approved, color: '#10b981' },
    { name: 'Cancelled', value: stats.cancelled, color: '#ef4444' },
  ].filter((item) => item.value > 0);

  const formatRelativeTime = (timestamp) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (!account) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card text-center py-12"
      >
        <h1 className="text-3xl font-bold mb-4 text-neutral-900">Welcome to Freelance Platform</h1>
        <p className="text-neutral-600 mb-6">Please connect your wallet to view your dashboard.</p>
        <button
          onClick={() => navigate('/post')}
          className="btn btn-primary"
        >
          Get Started
        </button>
      </motion.div>
    );
  }

  if (loading) {
    return <SkeletonLoader count={6} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-neutral-900 mb-2">
          Welcome{displayName ? `, ${displayName}` : ''}!
        </h1>
        <p className="text-neutral-600">Overview of your jobs and platform activity</p>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Jobs"
          value={stats.total}
          icon="💼"
          color="primary"
          onClick={() => navigate('/jobs')}
        />
        <StatCard
          title="Open"
          value={stats.open}
          icon="📋"
          color="cyan"
        />
        <StatCard
          title="Funded"
          value={stats.funded}
          icon="💰"
          color="yellow"
        />
        <StatCard
          title="Approved"
          value={stats.approved}
          icon="✅"
          color="green"
        />
      </div>

      {/* Charts and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 card"
        >
          <h2 className="text-xl font-bold mb-4">Jobs by Status</h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-12 text-neutral-500">
              No jobs to display. <button onClick={() => navigate('/post')} className="text-primary-600 hover:underline">Post your first job!</button>
            </div>
          )}
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="card"
        >
          <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/post')}
              className="w-full btn btn-primary text-left justify-start"
              aria-label="Post new job"
            >
              ➕ Post New Job
            </button>
            <button
              onClick={() => navigate('/jobs')}
              className="w-full btn btn-secondary text-left justify-start"
              aria-label="View all jobs"
            >
              💼 View All Jobs
            </button>
            <div className="pt-4 border-t border-neutral-200">
              <div className="text-sm text-neutral-600 mb-2">Platform Balance</div>
              <div className="text-2xl font-bold text-primary-600">
                {formatETH(stats.balance)} ETH
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card"
        >
          <h2 className="text-xl font-bold mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <button
                key={activity.id}
                onClick={() => navigate(`/job/${activity.jobId}`)}
                className="w-full text-left p-4 rounded-xl hover:bg-neutral-50 transition-colors border border-neutral-200"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{JOB_STATES[activity.state]?.icon || '📋'}</span>
                    <div>
                      <div className="font-semibold">{activity.type}</div>
                      <div className="text-sm text-neutral-500">
                        Job #{activity.jobId} • {activity.address.substring(0, 6)}...{activity.address.substring(38)}
                      </div>
                    </div>
                  </div>
                  <span className="text-sm text-neutral-500">
                    {formatRelativeTime(activity.timestamp)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon, color, onClick }) => {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
  };

  const Component = onClick ? motion.button : motion.div;

  return (
    <Component
      whileHover={onClick ? { scale: 1.02, y: -2 } : {}}
      whileTap={onClick ? { scale: 0.98 } : {}}
      onClick={onClick}
      className={`card ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-neutral-600 mb-1">{title}</p>
          <p className="text-3xl font-bold">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </Component>
  );
};

export default Dashboard;
