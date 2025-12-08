const Footer = () => {
  return (
    <footer className="bg-white border-t border-neutral-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <span>Made with</span>
            <span className="text-red-500" aria-label="love">❤️</span>
            <span>by RKMN</span>
          </div>
          
          <div className="flex items-center gap-6 text-sm">
            <a
              href="https://github.com/your-repo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-600 hover:text-primary-600 transition-colors"
              aria-label="View source code on GitHub"
            >
              GitHub
            </a>
            <span className="text-neutral-400">•</span>
            <span className="text-neutral-500">Powered by Local Hardhat</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

