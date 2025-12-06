# 🚀 Decentralized Freelancing Platform

A complete blockchain-based freelancing platform built with Solidity, Hardhat, Node.js, Express, MongoDB, and React. This platform enables trustless job posting, escrow funding, work submission, and automatic payment release using smart contracts.

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running Locally](#running-locally)
- [Deployment](#deployment)
- [Testing](#testing)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [Smart Contract Functions](#smart-contract-functions)

## ✨ Features

- **Smart Contract Escrow**: Secure ETH escrow using Solidity smart contracts
- **Job Posting**: Clients can post jobs with metadata stored on IPFS
- **Work Submission**: Freelancers can submit deliverables via IPFS
- **Automatic Payments**: Payments released automatically upon client approval
- **MetaMask Integration**: Seamless wallet connection and transaction signing
- **IPFS Storage**: Decentralized file storage for job metadata and deliverables
- **Full-Stack Application**: Complete backend API and React frontend

## 🏗 Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   React     │──────│   Express    │──────│   MongoDB    │
│  Frontend   │      │    Backend   │      │   Database   │
└──────┬──────┘      └──────┬───────┘      └─────────────┘
       │                   │
       │                   │
       ▼                   ▼
┌─────────────────────────────────────┐
│      MetaMask / ethers.js            │
└─────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│    FreelanceEscrow Smart Contract    │
│         (Ethereum / Sepolia)         │
└─────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│           IPFS Network               │
│    (Metadata & Deliverables)        │
└─────────────────────────────────────┘
```

## 🛠 Tech Stack

### Smart Contracts
- **Solidity** ^0.8.24
- **Hardhat** ^2.22.0
- **ethers.js** ^6.16.0

### Backend
- **Node.js** + **Express**
- **MongoDB** + **Mongoose**
- **IPFS** (ipfs-http-client)
- **Multer** (file uploads)

### Frontend
- **React** ^19.2.0
- **Vite** (build tool)
- **React Router** (routing)
- **ethers.js** (blockchain interaction)
- **Axios** (API calls)

## 📁 Project Structure

```
kha_project/
├── contracts/
│   └── FreelanceEscrow.sol          # Main smart contract
├── scripts/
│   └── deploy.js                     # Deployment script
├── test/
│   └── FreelanceEscrow.test.js       # Comprehensive tests
├── backend/
│   ├── src/
│   │   ├── models/
│   │   │   └── Job.js                # MongoDB job model
│   │   ├── controllers/
│   │   │   └── jobController.js      # API controllers
│   │   └── routes/
│   │       └── jobRoutes.js          # API routes
│   ├── server.js                     # Express server
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── ConnectWallet.jsx     # Wallet connection
│   │   ├── pages/
│   │   │   ├── PostJob.jsx          # Post job page
│   │   │   ├── JobList.jsx          # Job listing
│   │   │   └── JobDetails.jsx       # Job details & actions
│   │   ├── utils/
│   │   │   ├── contract.js           # Contract utilities
│   │   │   └── api.js                # API utilities
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── hardhat.config.js                 # Hardhat configuration
├── package.json
└── README.md
```

## 📦 Prerequisites

- **Node.js** >= 18.x
- **npm** or **yarn**
- **MongoDB** (local or MongoDB Atlas)
- **MetaMask** browser extension
- **Git**

Optional:
- **IPFS Node** (or use public gateway like Infura/Pinata)

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd kha_project
```

### 2. Install Root Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

### 4. Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

## ⚙️ Configuration

### Smart Contract Configuration

1. **Hardhat Config** (`hardhat.config.js`)
   - Already configured for Sepolia testnet
   - Update RPC URLs and private keys in `.env` (root directory)

2. **Environment Variables** (Root `.env`)
   ```env
   SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
   PRIVATE_KEY=your_private_key_here
   ETHERSCAN_API_KEY=your_etherscan_api_key
   ```

### Backend Configuration

1. **Create `.env` file** in `backend/` directory:
   ```env
   MONGODB_URI=mongodb://localhost:27017/freelance-platform
   PORT=5000
   IPFS_API_URL=https://ipfs.infura.io:5001/api/v0
   ```

   **IPFS Options:**
   - Infura: `https://ipfs.infura.io:5001/api/v0`
   - Pinata: `https://api.pinata.cloud`
   - Local: `http://localhost:5001/api/v0`

### Frontend Configuration

1. **Create `.env` file** in `frontend/` directory:
   ```env
   VITE_CONTRACT_ADDRESS=0x...  # Update after contract deployment
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

## 🚀 Running Locally

### 1. Start Local Hardhat Node (Terminal 1)

```bash
npm run node
```

This starts a local blockchain at `http://127.0.0.1:8545`

### 2. Deploy Contract Locally (Terminal 2)

```bash
npm run deploy:local
```

**Save the contract address** - you'll need it for frontend configuration.

### 3. Start MongoDB

**Option A: Local MongoDB**
```bash
# Windows
mongod

# macOS/Linux
sudo systemctl start mongod
```

**Option B: MongoDB Atlas**
- Use your MongoDB Atlas connection string in `backend/.env`

### 4. Start Backend Server (Terminal 3)

```bash
cd backend
npm run dev
```

Backend runs on `http://localhost:5000`

### 5. Start Frontend (Terminal 4)

```bash
cd frontend
npm run dev
```

Frontend runs on `http://localhost:3000`

### 6. Update Frontend Contract Address

After deployment, update `frontend/.env`:
```env
VITE_CONTRACT_ADDRESS=<deployed_contract_address>
```

## 🌐 Deployment

### Deploy to Sepolia Testnet

1. **Get Sepolia ETH**
   - Use a faucet: https://sepoliafaucet.com/

2. **Configure Environment**
   ```env
   SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
   PRIVATE_KEY=your_private_key
   ETHERSCAN_API_KEY=your_etherscan_key
   ```

3. **Deploy Contract**
   ```bash
   npm run deploy:sepolia
   ```

4. **Verify Contract** (automatic in deploy script)
   ```bash
   npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
   ```

5. **Update Frontend `.env`**
   ```env
   VITE_CONTRACT_ADDRESS=<deployed_address>
   ```

### Deploy Backend

**Option A: Heroku**
```bash
cd backend
heroku create
heroku addons:create mongolab
git push heroku main
```

**Option B: Railway / Render**
- Connect your repository
- Set environment variables
- Deploy

### Deploy Frontend

**Option A: Vercel**
```bash
cd frontend
vercel
```

**Option B: Netlify**
```bash
cd frontend
npm run build
netlify deploy --prod
```

## 🧪 Testing

### Run Smart Contract Tests

```bash
npm test
```

All 44 tests should pass, covering:
- ✅ Job posting
- ✅ Funding
- ✅ Work submission
- ✅ Approval & payment
- ✅ Cancellation
- ✅ Security & access control

### Test Coverage

- **postJob()**: 9 tests
- **fundJob()**: 8 tests
- **submitWork()**: 8 tests
- **approveWork()**: 8 tests
- **cancelJob()**: 9 tests
- **Helper Functions**: 2 tests

## 📖 Usage

### For Clients

1. **Connect Wallet**: Click "Connect Wallet" and approve MetaMask
2. **Post Job**: 
   - Navigate to "Post Job"
   - Enter freelancer address, title, description
   - Optionally upload attachment
   - Submit (creates metadata on IPFS, posts to contract)
3. **Fund Job**: 
   - View job details
   - Enter ETH amount
   - Click "Fund Job"
4. **Approve Work**: 
   - After freelancer submits
   - Review deliverable
   - Click "Approve Work" (payment released automatically)

### For Freelancers

1. **Connect Wallet**: Ensure your address matches the job's freelancer address
2. **View Jobs**: Check "My Jobs" to see assigned jobs
3. **Submit Work**: 
   - Open job details
   - Upload deliverable file
   - Click "Submit Work"
   - Wait for client approval

## 🔌 API Endpoints

### Backend API (`http://localhost:5000/api`)

#### POST `/api/jobs`
Create job metadata
```json
{
  "jobIdOnChain": 1,
  "title": "Web Development",
  "description": "Build a website",
  "clientAddress": "0x...",
  "freelancerAddress": "0x...",
  "metadataURI": "ipfs://Qm..."
}
```

#### GET `/api/jobs/:id`
Get job metadata by ID

#### GET `/api/jobs/address/:address?role=client|freelancer`
Get all jobs for an address

#### PATCH `/api/jobs/:id`
Update job status
```json
{
  "status": "Submitted",
  "deliverableURI": "ipfs://Qm..."
}
```

#### POST `/api/upload`
Upload file to IPFS
- Form data with `file` field

#### POST `/api/metadata`
Create metadata JSON and upload to IPFS
```json
{
  "title": "Job Title",
  "description": "Job Description",
  "attachmentCID": "Qm..." // optional
}
```

## 📝 Smart Contract Functions

### `postJob(address freelancer, string metadataURI)`
- Creates a new job
- Returns: `uint256 jobId`
- Emits: `JobPosted` event

### `fundJob(uint256 jobId) payable`
- Funds the escrow with ETH
- Requires: Job state = Open
- Emits: `JobFunded` event

### `submitWork(uint256 jobId, string deliverableURI)`
- Submits work deliverables
- Requires: Job state = Funded, caller = freelancer
- Emits: `WorkSubmitted` event

### `approveWork(uint256 jobId)`
- Approves work and releases payment
- Requires: Job state = Submitted, caller = client
- Transfers ETH to freelancer
- Emits: `WorkApproved` event

### `cancelJob(uint256 jobId)`
- Cancels job and refunds if funded
- Requires: Job state = Open or Funded, caller = client
- Emits: `JobCancelled` event

### View Functions
- `getJob(uint256 jobId)` - Get job details
- `getClientJobs(address client)` - Get client's job IDs
- `getFreelancerJobs(address freelancer)` - Get freelancer's job IDs
- `getJobCount()` - Get total job count
- `getContractBalance()` - Get contract ETH balance

## 🔒 Security Features

- ✅ Access control modifiers (onlyClient, onlyFreelancer)
- ✅ State validation (prevents invalid transitions)
- ✅ Reentrancy protection (using checks-effects-interactions)
- ✅ Input validation (addresses, URIs)
- ✅ Comprehensive test coverage

## 🐛 Troubleshooting

### MetaMask Connection Issues
- Ensure MetaMask is installed and unlocked
- Check network (should be Localhost 8545 or Sepolia)
- Reset account connection in MetaMask

### Contract Not Found
- Verify contract address in `frontend/.env`
- Ensure contract is deployed
- Check network matches

### IPFS Upload Fails
- Verify IPFS_API_URL in backend `.env`
- Check IPFS node is accessible
- Try alternative IPFS provider

### MongoDB Connection Error
- Ensure MongoDB is running
- Check connection string in `backend/.env`
- Verify network access for MongoDB Atlas

## 📄 License

ISC

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.

## 📧 Support

For issues or questions, please open a GitHub issue.

---

**Built with ❤️ using Solidity, Hardhat, Express, MongoDB, and React**

