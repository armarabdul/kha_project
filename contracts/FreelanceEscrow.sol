// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title FreelanceEscrow
 * @dev A decentralized freelancing platform with escrow functionality
 */
contract FreelanceEscrow {
    // Enum for job states
    enum JobState {
        Open,
        Funded,
        Submitted,
        Approved,
        Cancelled
    }

    // Job structure
    struct Job {
        uint256 jobId;
        address client;
        address freelancer;
        uint256 amount;
        string metadataURI;
        string deliverableURI;
        JobState state;
        uint256 createdAt;
        uint256 updatedAt;
    }

    // State variables
    uint256 private jobCounter;
    mapping(uint256 => Job) public jobs;
    mapping(address => uint256[]) public clientJobs;
    mapping(address => uint256[]) public freelancerJobs;

    // Events
    event JobPosted(
        uint256 indexed jobId,
        address indexed client,
        address indexed freelancer,
        string metadataURI
    );

    event JobFunded(
        uint256 indexed jobId,
        address indexed client,
        uint256 amount
    );

    event WorkSubmitted(
        uint256 indexed jobId,
        address indexed freelancer,
        string deliverableURI
    );

    event WorkApproved(
        uint256 indexed jobId,
        address indexed client,
        address indexed freelancer,
        uint256 amount
    );

    event JobCancelled(
        uint256 indexed jobId,
        address indexed client,
        uint256 refundAmount
    );

    // Modifiers
    modifier onlyClient(uint256 _jobId) {
        require(jobs[_jobId].client == msg.sender, "Only client can perform this action");
        _;
    }

    modifier onlyFreelancer(uint256 _jobId) {
        require(jobs[_jobId].freelancer == msg.sender, "Only freelancer can perform this action");
        _;
    }

    modifier validJob(uint256 _jobId) {
        require(jobs[_jobId].jobId != 0, "Job does not exist");
        _;
    }

    modifier validState(uint256 _jobId, JobState _requiredState) {
        require(jobs[_jobId].state == _requiredState, "Invalid job state");
        _;
    }

    /**
     * @dev Post a new job
     * @param _freelancer Address of the freelancer
     * @param _metadataURI IPFS URI containing job metadata
     */
    function postJob(
        address _freelancer,
        string memory _metadataURI
    ) external returns (uint256) {
        require(_freelancer != address(0), "Invalid freelancer address");
        require(_freelancer != msg.sender, "Client cannot be freelancer");
        require(bytes(_metadataURI).length > 0, "Metadata URI cannot be empty");

        jobCounter++;
        uint256 newJobId = jobCounter;

        jobs[newJobId] = Job({
            jobId: newJobId,
            client: msg.sender,
            freelancer: _freelancer,
            amount: 0,
            metadataURI: _metadataURI,
            deliverableURI: "",
            state: JobState.Open,
            createdAt: block.timestamp,
            updatedAt: block.timestamp
        });

        clientJobs[msg.sender].push(newJobId);
        freelancerJobs[_freelancer].push(newJobId);

        emit JobPosted(newJobId, msg.sender, _freelancer, _metadataURI);

        return newJobId;
    }

    /**
     * @dev Fund a job with ETH
     * @param _jobId ID of the job to fund
     */
    function fundJob(uint256 _jobId) external payable validJob(_jobId) validState(_jobId, JobState.Open) onlyClient(_jobId) {
        require(msg.value > 0, "Amount must be greater than 0");

        jobs[_jobId].amount = msg.value;
        jobs[_jobId].state = JobState.Funded;
        jobs[_jobId].updatedAt = block.timestamp;

        emit JobFunded(_jobId, msg.sender, msg.value);
    }

    /**
     * @dev Submit work deliverables
     * @param _jobId ID of the job
     * @param _deliverableURI IPFS URI containing deliverable information
     */
    function submitWork(
        uint256 _jobId,
        string memory _deliverableURI
    ) external validJob(_jobId) validState(_jobId, JobState.Funded) onlyFreelancer(_jobId) {
        require(bytes(_deliverableURI).length > 0, "Deliverable URI cannot be empty");

        jobs[_jobId].deliverableURI = _deliverableURI;
        jobs[_jobId].state = JobState.Submitted;
        jobs[_jobId].updatedAt = block.timestamp;

        emit WorkSubmitted(_jobId, msg.sender, _deliverableURI);
    }

    /**
     * @dev Approve work and release payment
     * @param _jobId ID of the job
     */
    function approveWork(uint256 _jobId) external validJob(_jobId) validState(_jobId, JobState.Submitted) onlyClient(_jobId) {
        Job storage job = jobs[_jobId];
        uint256 amount = job.amount;

        job.state = JobState.Approved;
        job.updatedAt = block.timestamp;

        // Transfer payment to freelancer
        (bool success, ) = payable(job.freelancer).call{value: amount}("");
        require(success, "Transfer failed");

        emit WorkApproved(_jobId, msg.sender, job.freelancer, amount);
    }

    /**
     * @dev Cancel a job and refund the client
     * @param _jobId ID of the job to cancel
     */
    function cancelJob(uint256 _jobId) external validJob(_jobId) onlyClient(_jobId) {
        Job storage job = jobs[_jobId];
        require(
            job.state == JobState.Open || job.state == JobState.Funded,
            "Cannot cancel job in current state"
        );

        uint256 refundAmount = job.amount;
        job.state = JobState.Cancelled;
        job.updatedAt = block.timestamp;

        // Refund if job was funded
        if (refundAmount > 0) {
            (bool success, ) = payable(msg.sender).call{value: refundAmount}("");
            require(success, "Refund failed");
        }

        emit JobCancelled(_jobId, msg.sender, refundAmount);
    }

    /**
     * @dev Get job details
     * @param _jobId ID of the job
     */
    function getJob(uint256 _jobId) external view returns (Job memory) {
        require(jobs[_jobId].jobId != 0, "Job does not exist");
        return jobs[_jobId];
    }

    /**
     * @dev Get all job IDs for a client
     * @param _client Address of the client
     */
    function getClientJobs(address _client) external view returns (uint256[] memory) {
        return clientJobs[_client];
    }

    /**
     * @dev Get all job IDs for a freelancer
     * @param _freelancer Address of the freelancer
     */
    function getFreelancerJobs(address _freelancer) external view returns (uint256[] memory) {
        return freelancerJobs[_freelancer];
    }

    /**
     * @dev Get total number of jobs
     */
    function getJobCount() external view returns (uint256) {
        return jobCounter;
    }

    /**
     * @dev Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}

