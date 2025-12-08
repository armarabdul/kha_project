import { useState, useEffect } from 'react';
import { connectWallet, getCurrentAccount, formatAddress, isMetaMaskInstalled } from '../utils/contract';

const ConnectWallet = ({ onConnect }) => {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    checkConnection();
    
    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', () => window.location.reload());
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, []);

  const checkConnection = async () => {
    try {
      const currentAccount = await getCurrentAccount();
      if (currentAccount) {
        setAccount(currentAccount);
        if (onConnect) onConnect(currentAccount);
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    }
  };

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      setAccount(null);
      if (onConnect) onConnect(null);
    } else {
      setAccount(accounts[0]);
      if (onConnect) onConnect(accounts[0]);
    }
  };

  const handleConnect = async () => {
    if (!isMetaMaskInstalled()) {
      setError('MetaMask is not installed. Please install MetaMask to continue.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const address = await connectWallet();
      setAccount(address);
      if (onConnect) onConnect(address);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isMetaMaskInstalled()) {
    return (
      <div className="error">
        <p>MetaMask is not installed. Please install MetaMask to use this application.</p>
        <a href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
          Install MetaMask
        </a>
      </div>
    );
  }

  if (account) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
        <span className="status-badge status-approved" style={{ fontSize: 12 }}>Connected</span>
        <span className="muted">{formatAddress(account)}</span>
      </div>
    );
  }

  return (
    <div>
      <button className="btn btn-primary" onClick={handleConnect} disabled={loading}>
        {loading ? <span className="spinner" /> : null}
        {loading ? 'Connecting...' : 'Connect Wallet'}
      </button>
      {error && <div className="error">{error}</div>}
    </div>
  );
};

export default ConnectWallet;

