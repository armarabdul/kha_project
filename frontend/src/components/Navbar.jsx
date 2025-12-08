import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTransactions } from '../contexts/TransactionContext';
import { useAccount } from '../contexts/AccountContext';
import BrandIcon from './BrandIcon';
import ConnectWallet from './ConnectWallet';
import SearchDropdown from './SearchDropdown';

const Navbar = ({ onMenuToggle }) => {
  const navigate = useNavigate();
  const { transactions } = useTransactions();
  const { account } = useAccount();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef(null);
  const pendingCount = transactions.filter((tx) => tx.status === 'pending').length;

  // Handle search submission
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/jobs?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setShowSearchDropdown(false);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-lg bg-white/90 border-b border-neutral-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Hamburger + Brand */}
          <div className="flex items-center gap-4">
            <button
              onClick={onMenuToggle}
              className="p-2 rounded-lg hover:bg-neutral-100 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              aria-label="Toggle menu"
              aria-expanded="false"
            >
              <svg className="w-6 h-6 text-neutral-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            
            <Link
              to="/"
              className="flex items-center gap-2 text-xl font-extrabold text-primary-600 hover:text-primary-700 transition-colors"
              aria-label="Home"
            >
              <BrandIcon className="w-8 h-8" />
              <div className="flex flex-col">
                <span className="hidden sm:inline leading-tight">Freelance Platform</span>
                <span className="text-xs font-normal text-neutral-500 hidden sm:block">
                  by RKMN
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Search (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <form
              ref={searchRef}
              onSubmit={handleSearch}
              className="relative w-full"
            >
              <input
                type="text"
                placeholder="Search jobs by title, ID, or address..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchDropdown(e.target.value.length >= 2);
                }}
                onFocus={() => setShowSearchDropdown(searchQuery.length >= 2)}
                className="w-full px-4 py-2 pl-10 pr-4 border border-neutral-300 rounded-xl bg-neutral-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white transition-colors"
                aria-label="Search jobs"
              />
              <svg
                className="absolute left-3 top-2.5 w-5 h-5 text-neutral-400 pointer-events-none"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {showSearchDropdown && (
                <SearchDropdown
                  searchQuery={searchQuery}
                  onSelect={(result) => {
                    navigate(`/job/${result.id}`);
                    setSearchQuery('');
                    setShowSearchDropdown(false);
                  }}
                />
              )}
            </form>
          </div>

          {/* Right: Account Status + Connect */}
          <div className="flex items-center gap-3">
            {account && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-green-50 rounded-lg text-sm border border-green-200">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-green-700 font-medium">Connected</span>
              </div>
            )}
            
            {pendingCount > 0 && (
              <div className="relative" title={`${pendingCount} pending transaction${pendingCount > 1 ? 's' : ''}`}>
                <div className="flex items-center justify-center w-8 h-8 bg-yellow-100 rounded-full border-2 border-yellow-300">
                  <span className="text-yellow-700 font-bold text-xs">{pendingCount}</span>
                </div>
              </div>
            )}
            
            <ConnectWallet />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
