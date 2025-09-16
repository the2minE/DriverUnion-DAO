# 🚗 DriverUnion DAO: Empowering Fair Wages for Gig Economy Drivers

Welcome to DriverUnion DAO, a decentralized autonomous organization built on the Stacks blockchain using Clarity smart contracts! This project addresses the real-world problem of unfair wages and lack of collective bargaining power in the gig economy, particularly for ride-sharing and delivery drivers. By forming a union-like DAO, drivers can collectively propose, vote on, and enforce fair wage policies using governance tokens. Tokens are earned through participation, membership dues, or staking, enabling democratic decision-making without centralized intermediaries.

## ✨ Features

🚀 Token-based governance for proposing and voting on wage policies (e.g., minimum hourly rates, surge pricing shares)  
🤝 Membership registration with verification to ensure only real drivers join  
💰 Treasury management for collecting dues and distributing rewards based on voted policies  
📊 Staking mechanism to incentivize long-term participation and prevent spam voting  
⚖️ Dispute resolution for handling wage-related conflicts within the union  
🔒 Immutable records of proposals, votes, and policy executions  
📈 Oracle integration for real-world data like average market wages  
🛡️ 8 interconnected smart contracts for robust, modular functionality  

## 🛠 How It Works

DriverUnion DAO leverages 8 Clarity smart contracts to create a secure, transparent system. Drivers interact via a simple dApp interface, but all logic is on-chain.

### Key Smart Contracts
1. **UnionToken (SIP-010 Fungible Token)**: Manages the governance token (DUT). Tokens are minted for new members, staked for voting power, and burned if needed.  
2. **MembershipRegistry**: Handles driver registration, including basic verification (e.g., submitting proof of driving history via hash). Tracks active members and issues initial tokens.  
3. **GovernanceCore**: Allows token holders to create proposals for wage policies (e.g., "Set minimum wage to 15 STX/hour"). Defines proposal thresholds like quorum and duration.  
4. **VotingMechanism**: Executes votes on proposals using weighted token voting. Supports yes/no/abstain and prevents double-voting.  
5. **TreasuryVault**: Securely holds funds from membership dues or donations. Funds can be allocated via passed proposals (e.g., for legal advocacy or driver subsidies).  
6. **PolicyExecutor**: Automatically enacts approved policies, such as updating on-chain wage guidelines or triggering payouts from the treasury.  
7. **DisputeResolver**: Enables members to file disputes over wage violations, with voting on resolutions and potential token penalties.  
8. **WageOracle**: Integrates external data feeds (via Clarity's read-only functions) for real-time wage benchmarks, ensuring proposals are data-informed.

### For Drivers (Members)
- **Join the Union**: Call `register-member` in MembershipRegistry with your details (e.g., hashed ID proof). Receive initial DUT tokens.  
- **Stake for Power**: Use UnionToken and Staking (integrated) to lock tokens for boosted voting weight.  
- **Propose a Policy**: Submit a proposal via GovernanceCore, e.g., "Increase platform fee share to 20%." Pay a small token fee to prevent spam.  
- **Vote**: During the voting window, call `cast-vote` in VotingMechanism with your staked tokens.  
- **Resolve Disputes**: If underpaid, file via DisputeResolver; the community votes on compensation from the treasury.  

### For Verifiers/Observers
- **Check Proposals**: Use `get-proposal-details` in GovernanceCore to view active or historical policies.  
- **Verify Membership**: Query MembershipRegistry for ownership proofs.  
- **Monitor Treasury**: Call `get-balance` in TreasuryVault for transparency.  

Once a policy passes, PolicyExecutor updates the DAO's state, and members can reference it in real-world negotiations (e.g., with ride-sharing apps). Funds from TreasuryVault could subsidize strikes or legal actions.

## 📚 Getting Started
1. Set up a Stacks wallet (e.g., Hiro Wallet).  
2. Deploy the contracts using Clarity tools (e.g., Clarinet).  
3. Interact via the Stacks explorer or build a frontend dApp.  

This DAO empowers drivers to collectively fight for fair wages, reducing exploitation in centralized platforms. Join the revolution! 🚀