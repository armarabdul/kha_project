# 🚀 Quick Start Guide

Get the platform running in 5 minutes!

## Prerequisites Check

- [ ] Node.js installed (`node --version`)
- [ ] MongoDB running locally OR MongoDB Atlas account
- [ ] MetaMask browser extension installed
- [ ] Git installed

## Step-by-Step Setup

### 1. Install Dependencies (2 minutes)

```bash
# Root dependencies
npm install

# Backend dependencies
cd backend
npm install
cd ..

# Frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Configure Environment Variables

**Backend** (`backend/.env`):
```env
MONGODB_URI=mongodb://localhost:27017/freelance-platform
PORT=5000
IPFS_API_URL=https://ipfs.infura.io:5001/api/v0
```

**Frontend** (`frontend/.env`):
```env
VITE_CONTRACT_ADDRESS=
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Start Local Blockchain

```bash
npm run node
```

Keep this terminal open! This runs a local Hardhat node.

### 4. Deploy Contract (New Terminal)

```bash
npm run deploy:local
```

**Copy the contract address** and update `frontend/.env`:
```env
VITE_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### 5. Start MongoDB

**Windows:**
```bash
mongod
```

**macOS/Linux:**
```bash
sudo systemctl start mongod
```

**Or use MongoDB Atlas** (cloud) - update `MONGODB_URI` in `backend/.env`

### 6. Start Backend (New Terminal)

```bash
cd backend
npm run dev
```

Backend should be running on `http://localhost:5000`

### 7. Start Frontend (New Terminal)

```bash
cd frontend
npm run dev
```

Frontend should open at `http://localhost:3000`

## 🎉 You're Ready!

1. Open `http://localhost:3000` in your browser
2. Click "Connect Wallet" and approve MetaMask
3. Switch MetaMask to "Localhost 8545" network
4. Start posting jobs!

## Testing the Flow

### As a Client:

1. **Post a Job**
   - Click "Post Job"
   - Enter freelancer address (use another MetaMask account)
   - Add title and description
   - Submit

2. **Fund the Job**
   - View job details
   - Enter amount (e.g., 0.1 ETH)
   - Click "Fund Job"
   - Approve transaction in MetaMask

### As a Freelancer:

1. **Switch MetaMask Account**
   - Use the address you specified as freelancer

2. **Submit Work**
   - View job details
   - Upload a file
   - Click "Submit Work"

3. **Switch Back to Client Account**
   - Approve the work
   - Payment is released automatically!

## Common Issues

### "Contract not found"
- Make sure you deployed the contract
- Check `VITE_CONTRACT_ADDRESS` in `frontend/.env`
- Ensure MetaMask is on Localhost 8545 network

### "MongoDB connection error"
- Start MongoDB: `mongod`
- Or use MongoDB Atlas connection string

### "IPFS upload failed"
- Check `IPFS_API_URL` in `backend/.env`
- Try a different IPFS provider

### MetaMask not connecting
- Refresh the page
- Reset MetaMask account connection
- Ensure MetaMask is unlocked

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Deploy to Sepolia testnet (see README)
- Customize the UI and add features

Happy freelancing! 🎊

