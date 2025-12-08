import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAccount } from '../contexts/AccountContext';

const NameModal = () => {
  const { showNameModal, saveDisplayName, setShowNameModal } = useAccount();
  const [name, setName] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (showNameModal && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showNameModal]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) {
      saveDisplayName(name.trim());
    }
  };

  const handleSkip = () => {
    setShowNameModal(false);
  };

  return (
    <AnimatePresence>
      {showNameModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleSkip}
            className="fixed inset-0 bg-black/50 z-50"
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="name-modal-title"
          >
            <div className="bg-white rounded-2xl shadow-elevated max-w-md w-full p-6">
              <h2 id="name-modal-title" className="text-2xl font-bold mb-2">
                Welcome! Set Your Display Name
              </h2>
              <p className="text-neutral-600 mb-6">
                Choose a display name to personalize your experience (optional).
              </p>
              
              <form onSubmit={handleSubmit}>
                <input
                  ref={inputRef}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={30}
                  className="input mb-4"
                  aria-label="Display name"
                />
                
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="btn btn-primary flex-1"
                    disabled={!name.trim()}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="btn btn-secondary"
                  >
                    Skip
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default NameModal;

