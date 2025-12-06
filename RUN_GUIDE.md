# 🚀 Complete Run Guide - Local Development

**Project:** Decentralized Freelancing Platform  
**Last Updated:** Based on actual project structure

---

## 📋 Prerequisites

### Required Software

1. **Node.js** (v18+ or v20+)
   ```bash
   node --version  # Should show v18.x.x or v20.x.x
   ```

2. **MongoDB** (Local installation OR MongoDB Atlas account)
   - **Local:** Download from [mongodb.com](https://www.mongodb.com/try/download/community)
   - **Cloud:** Free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)

3. **MetaMask** browser extension
   - Install from [metamask.io](https://metamask.io/download/)

4. **Git** (for cloning, if needed)

---

## 1️⃣ Root Setup

### Install Dependencies

From the project root directory (`kha_project/`):

```bash
# Install root dependencies (Hardhat, testing tools)
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

**Expected output:** All packages installed without errors.

---

### Create Environment Variable Files

#### Backend Environment (`backend/.env`)

Create `backend/.env` file with:

```env
# MongoDB Connection
# Option 1: Local MongoDB
MONGODB_URI=mongodb://localhost:27017/freelance-platform

# Option 2: MongoDB Atlas (replace with your connection string)
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/freelance-platform

# Server Port
PORT=5000

# IPFS Configuration
# Option 1: Infura (requires credentials)
IPFS_API_URL=https://ipfs.infura.io:5001/api/v0
IPFS_PROJECT_ID=your_infura_project_id
IPFS_PROJECT_SECRET=your_infura_project_secret

# Option 2: Public Gateway (no auth, limited)
# IPFS_API_URL=https://ipfs.io/api/v0

# Option 3: Local IPFS Node (if you run one)
# IPFS_API_URL=http://localhost:5001/api/v0
```

**Note:** For Infura IPFS, get credentials from [infura.io](https://infura.io). If you don't have IPFS credentials, the backend will start but IPFS features will be disabled.

#### Frontend Environment (`frontend/.env`)

Create `frontend/.env` file with:

```env
# Contract Address (will be filled after deployment)
VITE_CONTRACT_ADDRESS=

# Backend API URL
VITE_API_BASE_URL=http://localhost:5000/api
```

**Note:** You'll update `VITE_CONTRACT_ADDRESS` after deploying the contract in step 3.

---

## 2️⃣ Start Local Blockchain (Hardhat Node)

### Start Hardhat Node

From the project root:

```bash
npm run node
```

**Expected output:**
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
...
```

**⚠️ Keep this terminal open!** The Hardhat node must stay running.

**Network Details:**
- **RPC URL:** `http://127.0.0.1:8545`
- **Chain ID:** `1337`
- **Network Name:** `localhost`

---

## 3️⃣ Deploy Smart Contract Locally

### Deploy Contract

Open a **new terminal** (keep Hardhat node running in the first terminal):

From project root:

```bash
npm run deploy:local
```

**Expected output:**
```
Deploying FreelanceEscrow contract...
FreelanceEscrow deployed to: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512

=== Deployment Summary ===
Network: localhost
Contract Address: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512

Save this address for your frontend and backend configuration!
```

### Update Frontend Environment

Copy the contract address from the output and update `frontend/.env`:

```env
VITE_CONTRACT_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
VITE_API_BASE_URL=http://localhost:5000/api
```

**Note:** The contract address will be different each time you deploy. Always update `frontend/.env` after deployment.

---

## 4️⃣ Start MongoDB

### Option A: Local MongoDB

**Windows:**
```bash
mongod
```

**macOS/Linux:**
```bash
sudo systemctl start mongod
# OR
mongod
```

**Verify MongoDB is running:**
```bash
# Windows PowerShell
Get-Process mongod

# macOS/Linux
ps aux | grep mongod
```

### Option B: MongoDB Atlas (Cloud)

1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Get your connection string
4. Update `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/freelance-platform
   ```

**No need to run `mongod` if using Atlas.**

---

## 5️⃣ Start Backend Server

### Start Backend

Open a **new terminal** (keep Hardhat node running):

```bash
cd backend
npm run dev
```

**Expected output:**
```
📦 Initializing IPFS client...
✅ IPFS client initialized
✅ Connected to MongoDB
🚀 Server running on port 5000
📡 Health check: http://localhost:5000/health
📝 API endpoints: http://localhost:5000/api
```

### Verify Backend is Working

Open a new terminal and test:

```bash
# Test health endpoint
curl http://localhost:5000/health
```

**Expected response:**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2025-12-06T...",
  "ipfsConfigured": true
}
```

**If `ipfsConfigured: false`:** IPFS is not configured (check `backend/.env`), but backend will still work for non-IPFS endpoints.

### Backend Status Indicators

✅ **MongoDB Connected:** "✅ Connected to MongoDB" message  
✅ **IPFS Configured:** "✅ IPFS client initialized" message  
✅ **Server Running:** "🚀 Server running on port 5000" message  

**If something fails:**
- **MongoDB error:** Check MongoDB is running or Atlas connection string is correct
- **IPFS error:** Check `IPFS_API_URL` in `backend/.env` (can be skipped if you don't need IPFS)
- **Port 5000 in use:** Change `PORT` in `backend/.env`

---

## 6️⃣ Start Frontend

### Start Frontend Development Server

Open a **new terminal** (keep Hardhat node and backend running):

```bash
cd frontend
npm run dev
```

**Expected output:**
```
  VITE v7.2.4  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

**Note:** Vite may use port `5173` instead of `3000` (check the output).

### Configure MetaMask

1. **Open browser** and navigate to `http://localhost:5173` (or the port shown)

2. **Add Localhost Network to MetaMask:**
   - Click MetaMask extension icon
   - Click network dropdown (top center)
   - Click "Add Network" → "Add a network manually"
   - Enter:
     - **Network Name:** `Localhost 8545`
     - **RPC URL:** `http://127.0.0.1:8545`
     - **Chain ID:** `1337`
     - **Currency Symbol:** `ETH`
   - Click "Save"

3. **Import Hardhat Account (Optional):**
   - In MetaMask, click account icon → "Import Account"
   - Use private key from Hardhat node output (Account #0)
   - This gives you test ETH for transactions

4. **Connect Wallet:**
   - On the frontend page, click "Connect Wallet"
   - Approve MetaMask connection
   - Ensure you're on "Localhost 8545" network

---

## 7️⃣ End-to-End Usage Flow

### Complete Job Lifecycle

#### Step 1: Post a Job (Client)

1. **Navigate to:** `http://localhost:5173/post`
2. **Fill the form:**
   - **Freelancer Address:** Use Account #1 address from Hardhat node (or another MetaMask account)
   - **Job Title:** e.g., "Build a Website"
   - **Description:** e.g., "Create a responsive landing page"
   - **Attachment (Optional):** Upload any file
3. **Click "Post Job"**
4. **Approve transaction** in MetaMask
5. **Wait for confirmation** → You'll be redirected to job details page

**What happens:**
- Frontend calls `POST /api/metadata` → Creates metadata JSON, uploads to IPFS
- Frontend calls `postJob()` on smart contract → Creates job on blockchain
- Frontend calls `POST /api/jobs` → Saves job metadata to MongoDB
- **Job ID** is displayed (e.g., "Job posted successfully! Job ID: 1")

#### Step 2: Fund the Job (Client)

1. **On job details page** (`/job/1`)
2. **Enter amount** in "Fund Amount (ETH)" field (e.g., `0.1`)
3. **Click "Fund Job"**
4. **Approve transaction** in MetaMask

**What happens:**
- Frontend calls `fundJob(jobId, amount)` on smart contract
- ETH is sent to contract escrow
- Job state changes: `Open` → `Funded`
- Backend can be updated: `PATCH /api/jobs/1` with `{"status": "Funded"}`

#### Step 3: Submit Work (Freelancer)

1. **Switch MetaMask account** to the freelancer address (Account #1)
2. **Navigate to job details** (`/job/1`)
3. **Upload deliverable file** in "Upload Deliverable" section
4. **Click "Submit Work"**
5. **Approve transaction** in MetaMask

**What happens:**
- Frontend calls `POST /api/upload` → File uploaded to IPFS, returns CID
- Frontend calls `submitWork(jobId, deliverableURI)` on smart contract
- Frontend calls `PATCH /api/jobs/1` → Updates backend with `{"status": "Submitted", "deliverableURI": "ipfs://..."}`
- Job state changes: `Funded` → `Submitted`

#### Step 4: Approve Work (Client)

1. **Switch MetaMask account** back to client address (Account #0)
2. **Navigate to job details** (`/job/1`)
3. **Review deliverable** (click IPFS link if available)
4. **Click "Approve Work"**
5. **Approve transaction** in MetaMask

**What happens:**
- Frontend calls `approveWork(jobId)` on smart contract
- Contract transfers escrowed ETH to freelancer address
- Frontend calls `PATCH /api/jobs/1` → Updates backend with `{"status": "Approved"}`
- Job state changes: `Submitted` → `Approved`
- **Payment is automatically released to freelancer**

---

### API Endpoints Triggered

During the flow, these backend endpoints are called:

1. **POST `/api/metadata`** - Create and upload metadata to IPFS
2. **POST `/api/jobs`** - Save job to MongoDB
3. **GET `/api/jobs/:id`** - Fetch job metadata
4. **POST `/api/upload`** - Upload deliverable file to IPFS
5. **PATCH `/api/jobs/:id`** - Update job status

---

## 8️⃣ Troubleshooting Guide

### IPFS Issues

**Problem:** "IPFS service not configured" or "project id required"

**Solutions:**
1. **Check `backend/.env`:**
   ```env
   IPFS_API_URL=https://ipfs.infura.io:5001/api/v0
   IPFS_PROJECT_ID=your_project_id
   IPFS_PROJECT_SECRET=your_project_secret
   ```

2. **Use public gateway (no auth):**
   ```env
   IPFS_API_URL=https://ipfs.io/api/v0
   # Remove IPFS_PROJECT_ID and IPFS_PROJECT_SECRET
   ```

3. **Skip IPFS (backend still works):**
   - Remove `IPFS_API_URL` from `backend/.env`
   - Backend will start but IPFS features disabled

**Verify:** Check backend logs for "✅ IPFS client initialized"

---

### MongoDB Connection Issues

**Problem:** "MongoDB connection error" or "MongooseServerSelectionError"

**Solutions:**

1. **Local MongoDB not running:**
   ```bash
   # Windows
   mongod
   
   # macOS/Linux
   sudo systemctl start mongod
   ```

2. **Wrong connection string:**
   - Check `MONGODB_URI` in `backend/.env`
   - Local: `mongodb://localhost:27017/freelance-platform`
   - Atlas: `mongodb+srv://user:pass@cluster.mongodb.net/freelance-platform`

3. **MongoDB Atlas firewall:**
   - Go to Atlas dashboard → Network Access
   - Add `0.0.0.0/0` (allow all) or your IP address

**Verify:** Check backend logs for "✅ Connected to MongoDB"

---

### MetaMask Network Mismatch

**Problem:** "Wrong network" or transactions failing

**Solutions:**

1. **Switch to Localhost 8545:**
   - Click MetaMask network dropdown
   - Select "Localhost 8545"
   - If not listed, add it (see step 6)

2. **Verify network settings:**
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency: `ETH`

3. **Reset account connection:**
   - MetaMask → Settings → Advanced → Reset Account

**Verify:** Network should show "Localhost 8545" in MetaMask

---

### Contract Address Mismatch

**Problem:** "Contract not found" or "call revert exception"

**Solutions:**

1. **Check `frontend/.env`:**
   ```env
   VITE_CONTRACT_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
   ```
   - Must match the address from `npm run deploy:local`

2. **Redeploy contract:**
   ```bash
   npm run deploy:local
   ```
   - Copy new address to `frontend/.env`
   - Restart frontend: `cd frontend && npm run dev`

3. **Verify contract is deployed:**
   - Check Hardhat node terminal for deployment transaction
   - Contract address should appear in node logs

**Verify:** Frontend should load without "Contract not found" errors

---

### ABI Mismatch

**Problem:** "Cannot read properties" or contract function errors

**Solutions:**

1. **Recompile and copy ABI:**
   ```bash
   npm run compile
   ```
   - This automatically runs `scripts/copy-abi.js`
   - ABI is copied to `frontend/src/utils/FreelanceEscrowABI.json`

2. **Verify ABI file exists:**
   ```bash
   ls frontend/src/utils/FreelanceEscrowABI.json
   ```

3. **Restart frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

**Verify:** Check browser console for ABI-related errors

---

### Frontend Failing to Connect to Backend

**Problem:** "Network Error" or "Failed to fetch"

**Solutions:**

1. **Check backend is running:**
   ```bash
   curl http://localhost:5000/health
   ```

2. **Verify `frontend/.env`:**
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

3. **Check CORS:**
   - Backend has CORS enabled in `backend/server.js`
   - Should allow `http://localhost:5173`

4. **Check browser console:**
   - Open DevTools (F12) → Console tab
   - Look for API call errors

**Verify:** Backend health endpoint should return JSON

---

### Port Already in Use

**Problem:** "Port 5000 already in use" or "Port 5173 already in use"

**Solutions:**

1. **Backend port (5000):**
   - Change `PORT=5000` to `PORT=5001` in `backend/.env`
   - Update `VITE_API_BASE_URL` in `frontend/.env` accordingly

2. **Frontend port (5173):**
   - Vite will automatically try next available port
   - Or specify in `frontend/vite.config.js`:
     ```javascript
     server: {
       port: 3000
     }
     ```

3. **Kill process using port:**
   ```bash
   # Windows
   netstat -ano | findstr :5000
   taskkill /PID <PID> /F
   
   # macOS/Linux
   lsof -ti:5000 | xargs kill
   ```

---

## 📝 Quick Reference Commands

### Start Everything (4 Terminals)

**Terminal 1 - Hardhat Node:**
```bash
npm run node
```

**Terminal 2 - Deploy Contract:**
```bash
npm run deploy:local
# Update frontend/.env with contract address
```

**Terminal 3 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 4 - Frontend:**
```bash
cd frontend
npm run dev
```

### Useful Commands

```bash
# Compile contracts + copy ABI
npm run compile

# Run tests
npm test

# Check backend health
curl http://localhost:5000/health

# Check MongoDB connection
# (Check backend logs for "✅ Connected to MongoDB")
```

---

## ✅ Verification Checklist

Before testing the full flow, verify:

- [ ] Hardhat node running on `http://127.0.0.1:8545`
- [ ] Contract deployed and address in `frontend/.env`
- [ ] MongoDB running (local or Atlas)
- [ ] Backend running on `http://localhost:5000`
- [ ] Frontend running on `http://localhost:5173` (or shown port)
- [ ] MetaMask connected to "Localhost 8545" network
- [ ] MetaMask account has ETH (from Hardhat node)
- [ ] Backend logs show: "✅ Connected to MongoDB" and "✅ IPFS client initialized"

---

## 🎯 Expected Behavior

### Successful Flow

1. **Post Job:** Transaction confirmed → Job ID displayed → Redirected to job page
2. **Fund Job:** Transaction confirmed → Job state shows "Funded"
3. **Submit Work:** Transaction confirmed → Job state shows "Submitted" → Deliverable link appears
4. **Approve Work:** Transaction confirmed → Job state shows "Approved" → Freelancer receives ETH

### Job States

- **Open** (0) - Job posted, not funded
- **Funded** (1) - Client funded escrow
- **Submitted** (2) - Freelancer submitted work
- **Approved** (3) - Client approved, payment released
- **Cancelled** (4) - Job cancelled by client

---

**Guide Complete!** Follow these steps in order, and you'll have the full platform running locally.

For additional help, see:
- `README.md` - Full project documentation
- `QUICKSTART.md` - Quick setup guide
- `VERIFICATION_REPORT.md` - Detailed verification results

