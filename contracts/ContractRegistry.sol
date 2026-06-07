// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ContractRegistry
 * @dev Stores SHA-256 fingerprints of contracts on Monad blockchain
 * Deploy this to Monad testnet and set MONAD_CONTRACT_ADDRESS in .env.local
 */
contract ContractRegistry {
    struct ContractRecord {
        bytes32 hash;
        address submitter;
        uint256 timestamp;
        string metadata; // JSON: {fileName, contractType, size}
        bool exists;
    }

    mapping(bytes32 => ContractRecord) private records;
    mapping(address => bytes32[]) private userContracts;

    uint256 public totalContracts;

    event ContractRegistered(
        bytes32 indexed hash,
        address indexed submitter,
        uint256 timestamp,
        string metadata
    );

    /**
     * @dev Register a contract hash on-chain
     * @param hash SHA-256 hash of the PDF (as bytes32)
     * @param metadata JSON string with contract metadata
     */
    function registerContract(bytes32 hash, string calldata metadata) external {
        require(!records[hash].exists, "Contract already registered");

        records[hash] = ContractRecord({
            hash: hash,
            submitter: msg.sender,
            timestamp: block.timestamp,
            metadata: metadata,
            exists: true
        });

        userContracts[msg.sender].push(hash);
        totalContracts++;

        emit ContractRegistered(hash, msg.sender, block.timestamp, metadata);
    }

    /**
     * @dev Verify if a contract hash exists on-chain
     */
    function verify(bytes32 hash)
        external
        view
        returns (
            bool exists,
            uint256 timestamp,
            address submitter,
            string memory metadata
        )
    {
        ContractRecord storage record = records[hash];
        return (
            record.exists,
            record.timestamp,
            record.submitter,
            record.metadata
        );
    }

    /**
     * @dev Get all contracts registered by an address
     */
    function getContractsByUser(address user) external view returns (bytes32[] memory) {
        return userContracts[user];
    }
}
