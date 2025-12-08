import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AccountContext = createContext(null);

export const AccountProvider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [displayName, setDisplayName] = useState(null);
  const [showNameModal, setShowNameModal] = useState(false);

  // Load display name from localStorage on mount
  useEffect(() => {
    const savedName = localStorage.getItem('userDisplayName');
    if (savedName) {
      setDisplayName(savedName);
    }
  }, []);

  // Load account from localStorage on mount
  useEffect(() => {
    const savedAccount = localStorage.getItem('connectedAccount');
    if (savedAccount) {
      setAccount(savedAccount);
    }
  }, []);

  const connectAccount = useCallback((address) => {
    setAccount(address);
    localStorage.setItem('connectedAccount', address);
    
    // Check if user has a display name, if not show modal
    const savedName = localStorage.getItem('userDisplayName');
    if (!savedName) {
      setShowNameModal(true);
    }
  }, []);

  const disconnectAccount = useCallback(() => {
    setAccount(null);
    localStorage.removeItem('connectedAccount');
    // Note: We keep displayName in localStorage even after disconnect
  }, []);

  const saveDisplayName = useCallback((name) => {
    setDisplayName(name);
    localStorage.setItem('userDisplayName', name);
    setShowNameModal(false);
  }, []);

  return (
    <AccountContext.Provider
      value={{
        account,
        displayName,
        showNameModal,
        connectAccount,
        disconnectAccount,
        saveDisplayName,
        setShowNameModal,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
};

export const useAccount = () => {
  const context = useContext(AccountContext);
  if (!context) {
    throw new Error('useAccount must be used within AccountProvider');
  }
  return context;
};

