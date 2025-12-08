import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { TransactionProvider } from './contexts/TransactionContext';
import { AccountProvider } from './contexts/AccountContext';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import TransactionToast from './components/TransactionToast';
import Footer from './components/Footer';
import NameModal from './components/NameModal';
import Dashboard from './pages/Dashboard';
import PostJob from './pages/PostJob';
import JobList from './pages/JobList';
import JobDetails from './pages/JobDetails';
import './App.css';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    // On desktop (lg), sidebar should be open by default
    // On mobile, closed by default
    if (typeof window !== 'undefined') {
      const isDesktop = window.innerWidth >= 1024;
      const saved = localStorage.getItem('sidebarOpen');
      if (saved !== null) {
        return JSON.parse(saved);
      }
      return isDesktop; // Open on desktop, closed on mobile
    }
    return false;
  });

  // Sync sidebar state with localStorage
  useEffect(() => {
    localStorage.setItem('sidebarOpen', JSON.stringify(sidebarOpen));
  }, [sidebarOpen]);

  // Handle ESC key to close sidebar
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen]);

  return (
    <ErrorBoundary>
      <AccountProvider>
        <TransactionProvider>
          <Router>
            <div className="min-h-screen bg-gradient-to-br from-cream-50 via-white to-cream-100 flex flex-col">
              <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
              
              <div className="flex flex-1 overflow-hidden">
                <Sidebar
                  isOpen={sidebarOpen}
                  onClose={() => setSidebarOpen(false)}
                />
                
                <main className="flex-1 lg:ml-0 overflow-y-auto">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/jobs" element={<JobList />} />
                      <Route path="/post" element={<PostJob />} />
                      <Route path="/job/:id" element={<JobDetails />} />
                    </Routes>
                  </div>
                </main>
              </div>

              <Footer />
              <TransactionToast />
              <NameModal />
            </div>
          </Router>
        </TransactionProvider>
      </AccountProvider>
    </ErrorBoundary>
  );
}

export default App;
