# Changelog

## [1.1.0] - Freelancer Workflows Feature

### Added

#### Models
- **Bid Model** (`src/models/Bid.js`)
  - Fields: `jobId`, `jobObjectId`, `bidderAddress`, `amount`, `currency`, `coverLetter`, `attachments`, `status`
  - Status enum: `OPEN`, `WITHDRAWN`, `ACCEPTED`, `REJECTED`
  - Indexes for efficient querying

- **Review Model** (`src/models/Review.js`)
  - Fields: `jobId`, `reviewerAddress`, `revieweeAddress`, `rating` (1-5), `comment`
  - Unique index to prevent duplicate reviews
  - Indexes for freelancer review queries

- **Job Model Updates** (`src/models/Job.js`)
  - Added `assignedFreelancer` field (wallet address)
  - Added `acceptedBidId` field (reference to Bid)
  - Added `bidsCount` field (maintains count of bids)

#### Controllers
- **Bid Controller** (`src/controllers/bidController.js`)
  - `createBid`: Create new bid for a job
  - `getBidsByJobId`: Get paginated bids for a job
  - `getBidById`: Get single bid by ID
  - `withdrawBid`: Bidder withdraws their bid
  - `rejectBid`: Client rejects a bid
  - `acceptBid`: Client accepts a bid (atomic transaction)
  - `acknowledgeJob`: Freelancer acknowledges job assignment

- **Review Controller** (`src/controllers/reviewController.js`)
  - `createReview`: Client creates review for completed job
  - `getReviewsByJobId`: Get all reviews for a job
  - `getReviewsByFreelancer`: Get paginated reviews for a freelancer with statistics

#### Routes
- **Bid Routes** (added to `src/routes/jobRoutes.js`)
  - `POST /api/jobs/:jobId/bids` - Create bid
  - `GET /api/jobs/:jobId/bids` - List bids (paginated)
  - `GET /api/bids/:bidId` - Get bid by ID
  - `PATCH /api/bids/:bidId/withdraw` - Withdraw bid
  - `PATCH /api/bids/:bidId/reject` - Reject bid
  - `POST /api/jobs/:jobId/accept-bid` - Accept bid
  - `POST /api/jobs/:jobId/acknowledge` - Acknowledge job

- **Review Routes** (added to `src/routes/jobRoutes.js`)
  - `POST /api/jobs/:jobId/reviews` - Create review
  - `GET /api/jobs/:jobId/reviews` - Get reviews for job
  - `GET /api/reviews/freelancer/:address` - Get reviews for freelancer

#### Testing
- **Unit Tests** (`test/bid.test.js`, `test/review.test.js`)
  - Comprehensive test coverage for bid operations
  - Test coverage for review operations
  - Uses `mongodb-memory-server` for in-memory testing
  - Tests authorization, validation, and atomic operations

#### Documentation
- **Backend README** (`README.md`)
  - Complete API documentation
  - Request/response examples
  - cURL examples
  - Frontend integration snippets
  - Testing instructions

- **Postman Collection** (`postman/Freelancer_Workflows.postman_collection.json`)
  - All endpoints with example requests
  - Ready to import and test

#### Migration
- **Migration Script** (`scripts/migrate_add_bid_fields.js`)
  - Adds new fields to existing Job documents
  - Idempotent (safe to run multiple times)
  - Updates: `assignedFreelancer`, `acceptedBidId`, `bidsCount`

#### Dependencies
- Added `jest` for testing
- Added `mongodb-memory-server` for in-memory MongoDB in tests
- Added `supertest` for HTTP testing

### Changed

- **package.json**: Updated test script to use Jest
- **Job Model**: Added new fields for bidding workflow (backward compatible)

### Technical Details

#### Atomic Operations
- Bid acceptance uses MongoDB transactions to ensure:
  - Bid status is set to `ACCEPTED`
  - Job is updated with `assignedFreelancer` and `acceptedBidId`
  - All other open bids are rejected
  - All operations succeed or fail together

#### Validation
- Bid amount stored as string to support wei or human-readable values
- Rating validation: 1-5 (enforced at model and controller level)
- Address verification: Compares requester address to stored job/client addresses
- Duplicate prevention: Unique indexes prevent duplicate bids and reviews

#### Security Considerations
- Address-based authorization (off-chain verification)
- TODO comments added for future signature verification implementation
- All sensitive operations require address verification

### Assumptions

1. **Job Ownership**: Job documents include `clientAddress` field for ownership verification. If on-chain verification is needed, implement message signing/verification (see TODO comments in controllers).

2. **Review Timing**: Reviews can only be created for jobs with status `Approved` or `Submitted` (completed jobs).

3. **Bid Uniqueness**: Each bidder can only have one `OPEN` bid per job at a time.

4. **Review Uniqueness**: Only one review per job (enforced by unique database index on `jobId`, `reviewerAddress`, `revieweeAddress`).

5. **Backward Compatibility**: Existing job documents are compatible. Migration script adds new fields with default values.

### Breaking Changes

None. All changes are additive and backward compatible.

### Migration Guide

1. Run the migration script to update existing jobs:
   ```bash
   node scripts/migrate_add_bid_fields.js
   ```

2. Install new dependencies:
   ```bash
   npm install
   ```

3. Run tests to verify everything works:
   ```bash
   npm test
   ```

### Future Enhancements

- [ ] Add message signing/verification for sensitive operations
- [ ] Add bid expiration dates
- [ ] Add bid modification (before acceptance)
- [ ] Add review editing (with time limits)
- [ ] Add review responses (freelancer can respond to reviews)
- [ ] Add notification system for bid status changes
- [ ] Add analytics endpoints (average bid amounts, review statistics)

