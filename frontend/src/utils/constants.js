// Theme and configuration constants
export const THEME = {
  primary: '#6366f1',
  accent: '#10b981',
  neutral: '#64748b',
};

// IPFS Gateway (use local or public gateway)
export const IPFS_GATEWAY = import.meta.env.VITE_IPFS_GATEWAY || 'https://ipfs.io/ipfs/';

// Local block explorer (for transaction links)
export const BLOCK_EXPLORER = import.meta.env.VITE_BLOCK_EXPLORER || 'http://localhost:8545';

// Job states mapping
export const JOB_STATES = {
  0: { name: 'Open', color: 'cyan', icon: '📋' },
  1: { name: 'Funded', color: 'yellow', icon: '💰' },
  2: { name: 'Submitted', color: 'purple', icon: '📤' },
  3: { name: 'Approved', color: 'green', icon: '✅' },
  4: { name: 'Cancelled', color: 'red', icon: '❌' },
};

// Max file size for uploads (10MB)
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
