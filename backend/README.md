# Backend API Documentation

This document describes the backend API for the Freelancer Workflows feature, including bidding, bid acceptance, and review systems.

## Table of Contents

- [Overview](#overview)
- [Setup](#setup)
- [API Endpoints](#api-endpoints)
  - [Bid Endpoints](#bid-endpoints)
  - [Review Endpoints](#review-endpoints)
- [Testing](#testing)
- [Migration](#migration)
- [Frontend Integration Examples](#frontend-integration-examples)

## Overview

The backend provides off-chain features to support the freelancer bidding workflow:

- **Bidding System**: Freelancers can submit bids for jobs
- **Bid Management**: Clients can view, accept, or reject bids
- **Freelancer Assignment**: Accepting a bid assigns the freelancer to the job
- **Review System**: Clients can leave reviews and ratings for freelancers after job completion

All features coordinate with the existing on-chain job lifecycle (fundJob, submitWork, approveWork remain unchanged).

## Setup

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or remote)
- npm or yarn

### Installation

```bash
cd backend
npm install
```

### Environment Variables

Create a `.env` file in the `backend` directory:

```env
MONGODB_URI=mongodb://localhost:27017/freelance-platform
PORT=5000
IPFS_API_URL=http://127.0.0.1:5001/api/v0
```

### Running the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000` (or the PORT specified in `.env`).

## API Endpoints

### Base URL

All endpoints are prefixed with `/api`.

### Response Format

All responses follow this format:

```json
{
  "success": true|false,
  "message": "Description of the result",
  "data": { ... },
  "error": "Error message (if success is false)"
}
```

### Bid Endpoints

#### 1. Create Bid

**POST** `/api/jobs/:jobId/bids`

Create a new bid for a job.

**Parameters:**
- `jobId` (path): Numeric job ID (on-chain job ID)

**Request Body:**
```json
{
  "bidderAddress": "0x1111111111111111111111111111111111111111",
  "amount": "1.5",
  "currency": "ETH",
  "coverLetter": "I am interested in this job...",
  "attachments": [
    {
      "url": "ipfs://QmExample123",
      "filename": "portfolio.pdf"
    }
  ]
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Bid created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "jobId": 1,
    "bidderAddress": "0x1111111111111111111111111111111111111111",
    "amount": "1.5",
    "currency": "ETH",
    "coverLetter": "I am interested in this job...",
    "status": "OPEN",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/api/jobs/1/bids \
  -H "Content-Type: application/json" \
  -d '{
    "bidderAddress": "0x1111111111111111111111111111111111111111",
    "amount": "1.5",
    "currency": "ETH",
    "coverLetter": "I am interested in this job"
  }'
```

#### 2. Get Bids for Job

**GET** `/api/jobs/:jobId/bids`

Get paginated list of bids for a job.

**Parameters:**
- `jobId` (path): Numeric job ID
- `page` (query, optional): Page number (default: 1)
- `size` (query, optional): Items per page (default: 10, max: 100)
- `sort` (query, optional): Sort field (`createdAt`, `-createdAt`, `amount`, `-amount`)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "bidderAddress": "0x1111111111111111111111111111111111111111",
      "amount": "1.5",
      "currency": "ETH",
      "coverLetter": "I am interested...",
      "status": "OPEN",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "size": 10,
    "total": 5,
    "totalPages": 1
  }
}
```

**cURL Example:**
```bash
curl http://localhost:5000/api/jobs/1/bids?page=1&size=10&sort=-createdAt
```

#### 3. Get Bid by ID

**GET** `/api/bids/:bidId`

Get a single bid by its MongoDB ObjectId.

**Parameters:**
- `bidId` (path): MongoDB ObjectId of the bid

**Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "jobId": 1,
    "bidderAddress": "0x1111111111111111111111111111111111111111",
    "amount": "1.5",
    "status": "OPEN",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### 4. Withdraw Bid

**PATCH** `/api/bids/:bidId/withdraw`

Bidder can withdraw their own bid.

**Parameters:**
- `bidId` (path): MongoDB ObjectId of the bid

**Request Body:**
```json
{
  "bidderAddress": "0x1111111111111111111111111111111111111111"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Bid withdrawn successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "status": "WITHDRAWN",
    ...
  }
}
```

#### 5. Reject Bid

**PATCH** `/api/bids/:bidId/reject`

Client can reject a bid.

**Parameters:**
- `bidId` (path): MongoDB ObjectId of the bid

**Request Body:**
```json
{
  "clientAddress": "0x1234567890123456789012345678901234567890"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Bid rejected successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "status": "REJECTED",
    ...
  }
}
```

#### 6. Accept Bid

**POST** `/api/jobs/:jobId/accept-bid`

Client accepts a bid and assigns the freelancer to the job. This operation:
- Sets the bid status to `ACCEPTED`
- Updates the job with `assignedFreelancer` and `acceptedBidId`
- Rejects all other open bids for the job (atomic operation)

**Parameters:**
- `jobId` (path): Numeric job ID

**Request Body:**
```json
{
  "bidId": "507f1f77bcf86cd799439011",
  "clientAddress": "0x1234567890123456789012345678901234567890"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Bid accepted successfully",
  "data": {
    "job": {
      "_id": "...",
      "jobIdOnChain": 1,
      "assignedFreelancer": "0x1111111111111111111111111111111111111111",
      "acceptedBidId": "507f1f77bcf86cd799439011",
      ...
    },
    "bid": {
      "_id": "507f1f77bcf86cd799439011",
      "status": "ACCEPTED",
      ...
    }
  }
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/api/jobs/1/accept-bid \
  -H "Content-Type: application/json" \
  -d '{
    "bidId": "507f1f77bcf86cd799439011",
    "clientAddress": "0x1234567890123456789012345678901234567890"
  }'
```

#### 7. Acknowledge Job (Optional)

**POST** `/api/jobs/:jobId/acknowledge`

Freelancer acknowledges they accept the assigned job.

**Parameters:**
- `jobId` (path): Numeric job ID

**Request Body:**
```json
{
  "freelancerAddress": "0x1111111111111111111111111111111111111111",
  "bidId": "507f1f77bcf86cd799439011"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Job acknowledged successfully",
  "data": {
    "job": { ... },
    "acknowledged": true,
    "acknowledgedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Review Endpoints

#### 1. Create Review

**POST** `/api/jobs/:jobId/reviews`

Client creates a review for a completed job.

**Parameters:**
- `jobId` (path): Numeric job ID

**Request Body:**
```json
{
  "reviewerAddress": "0x1234567890123456789012345678901234567890",
  "rating": 5,
  "comment": "Excellent work! The freelancer delivered high-quality results on time."
}
```

**Validation:**
- `rating` must be between 1 and 5
- Only the job client can create reviews
- Job must have an assigned freelancer
- Job status must be `Approved` or `Submitted`
- Only one review per job (enforced by unique index)

**Response (201):**
```json
{
  "success": true,
  "message": "Review created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "jobId": 1,
    "reviewerAddress": "0x1234567890123456789012345678901234567890",
    "revieweeAddress": "0x1111111111111111111111111111111111111111",
    "rating": 5,
    "comment": "Excellent work!",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/api/jobs/1/reviews \
  -H "Content-Type: application/json" \
  -d '{
    "reviewerAddress": "0x1234567890123456789012345678901234567890",
    "rating": 5,
    "comment": "Excellent work!"
  }'
```

#### 2. Get Reviews for Job

**GET** `/api/jobs/:jobId/reviews`

Get all reviews for a specific job.

**Parameters:**
- `jobId` (path): Numeric job ID

**Response (200):**
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "reviewerAddress": "0x1234567890123456789012345678901234567890",
      "revieweeAddress": "0x1111111111111111111111111111111111111111",
      "rating": 5,
      "comment": "Excellent work!",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### 3. Get Reviews for Freelancer

**GET** `/api/reviews/freelancer/:address`

Get paginated reviews for a freelancer (by wallet address).

**Parameters:**
- `address` (path): Freelancer wallet address
- `page` (query, optional): Page number (default: 1)
- `size` (query, optional): Items per page (default: 10, max: 100)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "jobId": 1,
      "reviewerAddress": "0x1234567890123456789012345678901234567890",
      "revieweeAddress": "0x1111111111111111111111111111111111111111",
      "rating": 5,
      "comment": "Excellent work!",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "size": 10,
    "total": 1,
    "totalPages": 1
  },
  "statistics": {
    "averageRating": 5.0,
    "totalReviews": 1
  }
}
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

### Test Coverage

The test suite includes:

- **Bid Tests** (`test/bid.test.js`):
  - Bid creation
  - Bid listing and pagination
  - Bid withdrawal
  - Bid rejection
  - Bid acceptance (with atomic updates)
  - Authorization checks

- **Review Tests** (`test/review.test.js`):
  - Review creation with validation
  - Rating validation (1-5)
  - Authorization checks
  - Duplicate review prevention
  - Review listing

Tests use `mongodb-memory-server` for in-memory MongoDB instances, so no external database is required.

### Example Test Output

```
PASS  test/bid.test.js
  Bid API
    POST /api/jobs/:jobId/bids
      ✓ should create a new bid (45ms)
      ✓ should reject bid with missing required fields (12ms)
      ✓ should prevent duplicate open bids from same bidder (23ms)
    ...
  ✓ 15 tests passed

PASS  test/review.test.js
  Review API
    POST /api/jobs/:jobId/reviews
      ✓ should create a new review (38ms)
      ✓ should reject review with invalid rating (15ms)
      ...
  ✓ 10 tests passed
```

## Migration

### Running the Migration Script

To add bidding workflow fields to existing Job documents:

```bash
node scripts/migrate_add_bid_fields.js
```

This script:
- Adds `assignedFreelancer: null` to jobs missing it
- Adds `acceptedBidId: null` to jobs missing it
- Adds `bidsCount: 0` to jobs missing it
- Is idempotent (safe to run multiple times)

## Frontend Integration Examples

### Fetch Bids for a Job

```javascript
// Using fetch
const fetchBids = async (jobId) => {
  const response = await fetch(`http://localhost:5000/api/jobs/${jobId}/bids?page=1&size=10`);
  const data = await response.json();
  return data.data; // Array of bids
};

// Using axios
import axios from 'axios';

const fetchBids = async (jobId) => {
  const response = await axios.get(`/api/jobs/${jobId}/bids`, {
    params: { page: 1, size: 10, sort: '-createdAt' }
  });
  return response.data.data;
};
```

### Submit a Bid

```javascript
// Using fetch
const submitBid = async (jobId, bidData) => {
  const response = await fetch(`http://localhost:5000/api/jobs/${jobId}/bids`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bidderAddress: bidData.bidderAddress,
      amount: bidData.amount,
      currency: 'ETH',
      coverLetter: bidData.coverLetter,
      attachments: bidData.attachments || []
    })
  });
  return await response.json();
};

// Using axios
const submitBid = async (jobId, bidData) => {
  const response = await axios.post(`/api/jobs/${jobId}/bids`, {
    bidderAddress: bidData.bidderAddress,
    amount: bidData.amount,
    currency: 'ETH',
    coverLetter: bidData.coverLetter,
    attachments: bidData.attachments || []
  });
  return response.data;
};
```

### Accept a Bid

```javascript
// Using fetch
const acceptBid = async (jobId, bidId, clientAddress) => {
  const response = await fetch(`http://localhost:5000/api/jobs/${jobId}/accept-bid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bidId: bidId,
      clientAddress: clientAddress
    })
  });
  return await response.json();
};

// Using axios
const acceptBid = async (jobId, bidId, clientAddress) => {
  const response = await axios.post(`/api/jobs/${jobId}/accept-bid`, {
    bidId: bidId,
    clientAddress: clientAddress
  });
  return response.data;
};
```

### Post a Review

```javascript
// Using fetch
const postReview = async (jobId, reviewData) => {
  const response = await fetch(`http://localhost:5000/api/jobs/${jobId}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reviewerAddress: reviewData.reviewerAddress,
      rating: reviewData.rating, // 1-5
      comment: reviewData.comment
    })
  });
  return await response.json();
};

// Using axios
const postReview = async (jobId, reviewData) => {
  const response = await axios.post(`/api/jobs/${jobId}/reviews`, {
    reviewerAddress: reviewData.reviewerAddress,
    rating: reviewData.rating,
    comment: reviewData.comment
  });
  return response.data;
};
```

### Submit Bid with File Upload (Multipart)

If you need to upload files as part of the bid:

```javascript
// First, upload file to get IPFS URL
const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch('http://localhost:5000/api/upload', {
    method: 'POST',
    body: formData
  });
  const data = await response.json();
  return data.data; // Contains cid and uri
};

// Then submit bid with attachment reference
const submitBidWithFile = async (jobId, bidData, file) => {
  // Upload file first
  const uploadResult = await uploadFile(file);
  
  // Submit bid with attachment metadata
  return await submitBid(jobId, {
    ...bidData,
    attachments: [{
      url: uploadResult.uri,
      filename: file.name
    }]
  });
};
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `403`: Forbidden (authorization errors)
- `404`: Not Found
- `500`: Internal Server Error

## Security Notes

- **Address Verification**: Currently, the API verifies addresses by comparing them to stored job/client addresses. For production, consider implementing message signing/verification for enhanced security.
- **TODO**: Add signature verification for sensitive operations (accept-bid, withdraw-bid, create-review). See controller files for TODO comments.

## Postman Collection

A Postman collection is available at `postman/Freelancer_Workflows.postman_collection.json`. Import it into Postman to test all endpoints with example requests.

## Changelog

### New Features (v1.1.0)

- **Bidding System**: Freelancers can submit bids for jobs with amount, cover letter, and attachments
- **Bid Management**: Clients can view, accept, or reject bids
- **Freelancer Assignment**: Accepting a bid automatically assigns the freelancer to the job
- **Review System**: Clients can leave reviews and ratings (1-5) for freelancers after job completion
- **Atomic Operations**: Bid acceptance uses MongoDB transactions to ensure data consistency

### Assumptions

- Job documents include `clientAddress` field for ownership verification
- If on-chain verification is needed, implement message signing/verification (see TODO comments in controllers)
- Reviews can only be created for jobs with status `Approved` or `Submitted`
- Only one review per job (enforced by unique database index)

