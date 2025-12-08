import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import ConnectWallet from './components/ConnectWallet';
import PostJob from './pages/PostJob';
import JobList from './pages/JobList';
import JobDetails from './pages/JobDetails';
import { getCurrentAccount } from './utils/contract';
import './App.css';

const NavLink = ({ to, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link className={`nav-link ${isActive ? 'nav-link-active' : ''}`} to={to}>
      {label}
    </Link>
  );
};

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
        <header className="navbar">
          <div className="nav-inner">
            <Link to="/" className="brand">
              <span role="img" aria-label="logo">🚀</span>
              Freelance Platform
            </Link>
            <div className="nav-links">
              <NavLink to="/" label="Jobs" />
              <NavLink to="/post" label="Post Job" />
              <ConnectWallet onConnect={setAccount} />
            </div>
          </div>
        </header>

        <main className="layout">
          <Routes>
            <Route path="/" element={<JobList account={account} />} />
            <Route path="/post" element={<PostJob account={account} />} />
            <Route path="/job/:id" element={<JobDetails account={account} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
