import { useState, useEffect } from 'react';
import { connectWallet, getCurrentAccount, formatAddress, isMetaMaskInstalled } from '../utils/contract';
import { useAccount } from '../contexts/AccountContext';

const ConnectWallet = () => {
  const { account, displayName, connectAccount, disconnectAccount } = useAccount();
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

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
      if (currentAccount && !account) {
        connectAccount(currentAccount);
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    }
  };

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      disconnectAccount();
    } else {
      connectAccount(accounts[0]);
    }
  };

  const handleConnect = async () => {
    if (!isMetaMaskInstalled()) {
      alert('MetaMask is not installed. Please install MetaMask to continue.');
      return;
    }

    setLoading(true);

    try {
      const address = await connectWallet();
      connectAccount(address);
    } catch (error) {
      console.error('Connection error:', error);
      alert(error.message || 'Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    disconnectAccount();
    setShowDropdown(false);
  };

  if (!isMetaMaskInstalled()) {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-secondary text-sm"
      >
        Install MetaMask
      </a>
    );
  }

  if (account) {
    return (
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-xl font-semibold hover:bg-primary-100 transition-colors"
          aria-label="Account menu"
        >
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="hidden sm:inline">
            {displayName || formatAddress(account)}
          </span>
          <span className="sm:hidden">{formatAddress(account)}</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showDropdown && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowDropdown(false)}
              aria-hidden="true"
            />
            <div className="absolute right-0 mt-2 w-48 bg-white border border-neutral-200 rounded-xl shadow-elevated z-20">
              <div className="p-3 border-b border-neutral-200">
                <div className="text-xs text-neutral-500 mb-1">Connected</div>
                <div className="font-mono text-sm">{formatAddress(account)}</div>
                {displayName && (
                  <div className="text-sm text-neutral-700 mt-1">{displayName}</div>
                )}
              </div>
              <button
                onClick={handleDisconnect}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                Disconnect
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <button
      className="btn btn-primary text-sm"
      onClick={handleConnect}
      disabled={loading}
      aria-label="Connect wallet"
    >
      {loading ? (
        <>
          <span className="spinner" />
          Connecting...
        </>
      ) : (
        'Connect Wallet'
      )}
    </button>
  );
};

export default ConnectWallet;
