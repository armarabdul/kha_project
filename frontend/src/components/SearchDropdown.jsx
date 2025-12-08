import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const SearchDropdown = ({ searchQuery, onSelect }) => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (searchQuery.length < 2) {
      setResults([]);
      return;
    }

    const searchJobs = async () => {
      setLoading(true);
      try {
        // This is a placeholder - in real implementation, you'd call your API
        // For now, we'll simulate with empty results
        // You can enhance this to search through jobs from context or API
        setResults([]);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(searchJobs, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const handleSelect = (result) => {
    if (onSelect) {
      onSelect(result);
    } else {
      navigate(`/job/${result.id}`);
    }
  };

  if (!searchQuery || searchQuery.length < 2) {
    return null;
  }

  return (
    <AnimatePresence>
      {(results.length > 0 || loading) && (
        <motion.div
          ref={dropdownRef}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="absolute top-full left-0 right-0 mt-2 bg-white border border-neutral-200 rounded-xl shadow-elevated z-50 max-h-96 overflow-y-auto"
        >
          {loading ? (
            <div className="p-4 text-center text-neutral-500">Searching...</div>
          ) : results.length > 0 ? (
            <div className="py-2">
              {results.map((result) => (
                <button
                  key={result.id}
                  onClick={() => handleSelect(result)}
                  className="w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors"
                >
                  <div className="font-semibold text-sm">{result.title}</div>
                  <div className="text-xs text-neutral-500 mt-1">
                    Job #{result.id} • {result.address}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-neutral-500 text-sm">
              No jobs found matching "{searchQuery}"
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SearchDropdown;

