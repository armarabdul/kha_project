# Freelance Platform Frontend

A modern, responsive React frontend for the decentralized freelancing platform with escrow functionality.

## Tech Stack

- **React 19** with Vite
- **TailwindCSS** for styling
- **Framer Motion** for animations
- **Recharts** for data visualization
- **Ethers.js v6** for Web3 interactions
- **React Router** for navigation

## Features

### 🎨 UI/UX
- **Professional Theme**: Deep indigo primary, coral accent, soft cream background
- **Responsive Design**: Mobile-first with collapsible sidebar drawer
- **Smooth Animations**: Framer Motion for micro-interactions
- **Accessibility**: Keyboard navigation, ARIA labels, focus management

### 📊 Dashboard
- Real-time job statistics (Total, Open, Funded, Submitted, Approved, Cancelled)
- Interactive pie chart showing jobs by status
- Recent activity feed with last 6 jobs
- Quick action buttons
- Platform balance display

### 💼 Jobs Management
- **Job List**: 
  - Filter by role (All, Client, Freelancer)
  - Filter by status
  - Search by title, ID, or address
  - Sort by newest/oldest
  - Responsive card grid with hover effects
  
- **Job Details**:
  - Full metadata display
  - IPFS links for attachments and deliverables
  - Transaction history
  - Role-aware action panel
  - Share functionality

### 🔍 Search
- Global search in navbar
- Live dropdown results (debounced)
- Search across job titles, IDs, and addresses
- Navigate directly to job details

### 🔐 Authentication
- MetaMask wallet connection
- Display name management (localStorage)
- Session persistence
- Network status indicator

### 📤 Transaction Management
- Real-time transaction toasts
- Pending/success/error states
- Transaction hash links to block explorer
- Auto-dismiss on completion

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- MetaMask browser extension
- Local Hardhat node running (or configured network)
- Backend API running on `http://localhost:5000`

### Installation

```bash
cd frontend
npm install
```

### Environment Variables

Create a `.env` file in the `frontend` directory:

```env
VITE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
VITE_API_BASE_URL=http://localhost:5000/api
VITE_IPFS_GATEWAY=https://ipfs.io/ipfs/
VITE_BLOCK_EXPLORER=http://localhost:8545
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

## Testing Checklist

### 1. Connect Wallet
- [ ] Click "Connect Wallet" button
- [ ] MetaMask popup appears
- [ ] Account address displays in navbar
- [ ] Display name modal appears (first time)
- [ ] Can set/skip display name

### 2. Post Job
- [ ] Navigate to "Post Job"
- [ ] Fill in freelancer address, title, description
- [ ] Optionally upload file (max 10MB)
- [ ] See upload progress
- [ ] Metadata URI appears after creation
- [ ] Submit transaction via MetaMask
- [ ] Transaction toast appears
- [ ] Redirects to job details on success

### 3. View Jobs
- [ ] Dashboard shows job statistics
- [ ] Chart displays correctly
- [ ] Recent activity shows latest jobs
- [ ] Navigate to Jobs page
- [ ] Filters work (role, status)
- [ ] Search works
- [ ] Sort works
- [ ] Click job card opens details

### 4. Job Details
- [ ] All metadata displays correctly
- [ ] IPFS links work
- [ ] Share button copies link
- [ ] Copy metadata URI works
- [ ] Action panel shows correct buttons based on role

### 5. Fund Job (Client)
- [ ] Enter amount in ETH
- [ ] Click "Fund Job"
- [ ] MetaMask transaction
- [ ] Toast shows pending → success
- [ ] Job status updates to "Funded"

### 6. Submit Work (Freelancer)
- [ ] Upload deliverable file
- [ ] Click "Submit Work"
- [ ] Transaction toast appears
- [ ] Job status updates to "Submitted"

### 7. Approve Work (Client)
- [ ] Click "Approve Work"
- [ ] MetaMask confirmation
- [ ] Transaction toast
- [ ] Job status updates to "Approved"
- [ ] Payment released

### 8. Search
- [ ] Type in navbar search
- [ ] Dropdown appears with results
- [ ] Click result navigates to job
- [ ] Enter key navigates to filtered jobs list

### 9. Responsive Design
- [ ] Sidebar collapses on mobile
- [ ] Hamburger menu works
- [ ] Drawer opens/closes smoothly
- [ ] All pages responsive
- [ ] Keyboard navigation works (ESC closes drawer)

## Project Structure

```
src/
├── components/
│   ├── BrandIcon.jsx          # Custom SVG logo
│   ├── ConnectWallet.jsx      # Wallet connection UI
│   ├── Footer.jsx             # App footer
│   ├── NameModal.jsx         # Display name modal
│   ├── Navbar.jsx            # Top navigation
│   ├── SearchDropdown.jsx   # Search results dropdown
│   ├── Sidebar.jsx           # Navigation sidebar
│   ├── SkeletonLoader.jsx    # Loading skeletons
│   └── TransactionToast.jsx  # Transaction notifications
├── contexts/
│   ├── AccountContext.jsx    # Account/login state
│   └── TransactionContext.jsx # Transaction state
├── pages/
│   ├── Dashboard.jsx         # Main dashboard
│   ├── JobDetails.jsx        # Job detail page
│   ├── JobList.jsx           # Jobs listing
│   └── PostJob.jsx           # Post job form
└── utils/
    ├── api.js                # Backend API calls
    ├── constants.js          # App constants
    └── contract.js           # Smart contract interactions
```

## Key Features Implementation

### Theme
- Custom color palette in `tailwind.config.js`
- Consistent use of primary (indigo), accent (coral), and cream colors
- Soft shadows and rounded corners (2xl)

### State Management
- `AccountContext`: Manages wallet connection and display name
- `TransactionContext`: Tracks pending/successful/failed transactions
- LocalStorage for persistence

### Accessibility
- All interactive elements have ARIA labels
- Keyboard navigation (Tab, Enter, ESC)
- Focus management in modals/drawers
- Semantic HTML

### Performance
- Debounced search (300ms)
- Lazy loading for charts
- Optimistic UI updates
- Skeleton loaders during data fetch

## Notes

- All contract calls preserve existing ABI and method signatures
- Backend API routes unchanged
- IPFS integration uses local node at `http://127.0.0.1:5001/api/v0`
- Transaction tracking integrated into all blockchain operations
- Display name is purely UI (localStorage) - no backend integration

## Troubleshooting

### MetaMask Not Connecting
- Ensure MetaMask is installed and unlocked
- Check network is set to Localhost:8545
- Verify contract address in `.env`

### Search Not Working
- Check browser console for errors
- Verify backend API is running
- Search requires minimum 2 characters

### Sidebar Not Appearing
- Check localStorage for `sidebarOpen` state
- Try clearing browser cache
- Verify TailwindCSS is properly configured

### Transactions Not Showing
- Check TransactionContext is properly wrapped in App
- Verify transaction hash is being captured
- Check browser console for errors

## License

MIT
