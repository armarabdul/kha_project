import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTransactions } from '../contexts/TransactionContext';
import { BLOCK_EXPLORER } from '../utils/constants';

const TransactionToast = () => {
  const { transactions, removeTransaction } = useTransactions();

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return '⏳';
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      default:
        return '📋';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-neutral-50 border-neutral-200 text-neutral-800';
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-md">
      <AnimatePresence>
        {transactions.slice(0, 5).map((tx) => (
          <motion.div
            key={tx.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            className={`p-4 rounded-xl border shadow-lg ${getStatusColor(tx.status)}`}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl">{getStatusIcon(tx.status)}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{tx.message || tx.type}</p>
                {tx.hash && (
                  <a
                    href={`${BLOCK_EXPLORER}/tx/${tx.hash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs underline mt-1 block truncate"
                  >
                    View on Explorer
                  </a>
                )}
              </div>
              <button
                onClick={() => removeTransaction(tx.id)}
                className="text-lg hover:opacity-70"
                aria-label="Close"
              >
                ×
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default TransactionToast;
