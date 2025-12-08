import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const sidebarRef = useRef(null);
  const previousFocusRef = useRef(null);
  const [isDesktop, setIsDesktop] = useState(false);

  // Check if desktop on mount and resize
  useEffect(() => {
    const checkDesktop = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/jobs', label: 'Jobs', icon: '💼' },
    { path: '/post', label: 'Post Job', icon: '➕' },
    { path: '/messages', label: 'Messages', icon: '💬', disabled: true },
    { path: '/settings', label: 'Settings', icon: '⚙️', disabled: true },
  ];

  const isActive = (path) => location.pathname === path;

  // Keyboard accessibility: ESC closes drawer, focus trap
  useEffect(() => {
    if (!isOpen && !isDesktop) return;

    // Store previous focus
    previousFocusRef.current = document.activeElement;

    // Focus first focusable element in sidebar
    const firstFocusable = sidebarRef.current?.querySelector('a, button');
    if (firstFocusable && isOpen) {
      firstFocusable.focus();
    }

    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen && !isDesktop) {
        onClose();
        // Restore focus
        if (previousFocusRef.current) {
          previousFocusRef.current.focus();
        }
      }
    };

    // Focus trap: keep focus within sidebar (only on mobile when open)
    const handleTab = (e) => {
      if (!sidebarRef.current || !isOpen || isDesktop) return;

      const focusableElements = sidebarRef.current.querySelectorAll(
        'a, button, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.addEventListener('keydown', handleTab);

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('keydown', handleTab);
      // Restore focus on unmount
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose, isDesktop]);

  // On desktop, sidebar is always visible
  const shouldShow = isDesktop || isOpen;

  return (
    <>
      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && !isDesktop && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Sidebar - Desktop: always visible, Mobile: drawer */}
      <motion.aside
        ref={sidebarRef}
        initial={false}
        animate={{
          x: shouldShow ? 0 : -280,
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className={`
          fixed lg:sticky
          top-16 left-0
          h-[calc(100vh-4rem)]
          w-64
          bg-white
          border-r border-neutral-200
          z-50
          overflow-y-auto
          ${isOpen && !isDesktop ? 'shadow-elevated' : 'lg:shadow-none'}
        `}
        role="navigation"
        aria-label="Main navigation"
      >
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.disabled ? '#' : item.path}
                onClick={(e) => {
                  if (item.disabled) {
                    e.preventDefault();
                  } else if (!isDesktop) {
                    onClose();
                  }
                }}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all
                  focus:outline-none focus:ring-2 focus:ring-primary-500/20
                  ${
                    active
                      ? 'bg-primary-50 text-primary-600'
                      : item.disabled
                      ? 'text-neutral-400 cursor-not-allowed opacity-60'
                      : 'text-neutral-700 hover:bg-neutral-50'
                  }
                `}
                aria-disabled={item.disabled}
                aria-current={active ? 'page' : undefined}
                tabIndex={item.disabled ? -1 : 0}
              >
                <span className="text-xl" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
                {item.disabled && (
                  <span className="ml-auto text-xs bg-neutral-100 px-2 py-0.5 rounded">
                    Soon
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neutral-200 bg-neutral-50">
          <a
            href="https://github.com/your-repo"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 rounded-lg px-2 py-1"
            aria-label="View documentation on GitHub"
          >
            <span aria-hidden="true">📚</span>
            <span>Documentation</span>
          </a>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;
