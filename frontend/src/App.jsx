import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import ConnectWallet from './components/ConnectWallet';
import PostJob from './pages/PostJob';
import JobList from './pages/JobList';
import JobDetails from './pages/JobDetails';
import { getCurrentAccount } from './utils/contract';
import './App.css';

function App() {
  const [account, setAccount] = useState(null);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    const currentAccount = await getCurrentAccount();
    if (currentAccount) {
      setAccount(currentAccount);
    }
  };

  return (
    <Router>
      <div className="App">
        <nav style={{
          background: 'white',
          padding: '20px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          marginBottom: '20px'
        }}>
          <div className="container" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <Link to="/" style={{ textDecoration: 'none', color: '#667eea' }}>
              <h1 style={{ margin: 0 }}>🚀 Freelance Platform</h1>
            </Link>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
              <Link to="/" style={{ textDecoration: 'none', color: '#374151' }}>
                Jobs
              </Link>
              <Link to="/post" style={{ textDecoration: 'none', color: '#374151' }}>
                Post Job
              </Link>
              <ConnectWallet onConnect={setAccount} />
            </div>
          </div>
        </nav>

        <div className="container">
          <Routes>
            <Route path="/" element={<JobList account={account} />} />
            <Route path="/post" element={<PostJob account={account} />} />
            <Route path="/job/:id" element={<JobDetails account={account} />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
