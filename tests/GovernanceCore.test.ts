import { describe, it, expect, beforeEach } from "vitest";
import { ClarityValue, noneCV, stringUtf8CV, uintCV, booleanCV, principalCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_PROPOSAL = 101;
const ERR_PROPOSAL_NOT_FOUND = 102;
const ERR_ALREADY_VOTED = 103;
const ERR_VOTING_CLOSED = 104;
const ERR_INSUFFICIENT_STAKE = 105;
const ERR_INVALID_TITLE = 106;
const ERR_INVALID_DESCRIPTION = 107;
const ERR_INVALID_WAGE_AMOUNT = 108;
const ERR_INVALID_POLICY_TYPE = 123;
const ERR_INVALID_INTEREST_RATE = 124;
const ERR_INVALID_GRACE_PERIOD = 125;
const ERR_MAX_PROPOSALS_EXCEEDED = 117;
const ERR_QUORUM_NOT_MET = 111;
const ERR_PROPOSAL_EXPIRED = 112;
const ERR_INVALID_STATUS = 113;
const ERR_INVALID_VOTE = 114;
const ERR_TOKEN_TRANSFER_FAILED = 115;

interface Proposal {
  creator: string;
  title: string;
  description: string;
  wageAmount: number;
  startBlock: number;
  endBlock: number;
  status: string;
  votesFor: number;
  votesAgainst: number;
  stakeLocked: number;
  policyType: string;
  interestRate: number;
  gracePeriod: number;
}

interface Vote {
  vote: boolean;
  weight: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class GovernanceCoreMock {
  state: {
    proposalCounter: number;
    minStake: number;
    quorumPercent: number;
    votingDuration: number;
    maxProposals: number;
    tokenContract: string;
    authority: string;
    proposals: Map<number, Proposal>;
    votes: Map<string, Vote>;
  } = {
    proposalCounter: 0,
    minStake: 1000,
    quorumPercent: 60,
    votingDuration: 1440,
    maxProposals: 1000,
    tokenContract: "SP000000000000000000002Q6VF78.union-token",
    authority: "ST1TEST",
    proposals: new Map(),
    votes: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  tokenTransfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      proposalCounter: 0,
      minStake: 1000,
      quorumPercent: 60,
      votingDuration: 1440,
      maxProposals: 1000,
      tokenContract: "SP000000000000000000002Q6VF78.union-token",
      authority: "ST1TEST",
      proposals: new Map(),
      votes: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.tokenTransfers = [];
  }

  getProposal(id: number): Proposal | undefined {
    return this.state.proposals.get(id);
  }

  getVote(id: number, voter: string): Vote | undefined {
    return this.state.votes.get(`${id}-${voter}`);
  }

  getProposalCount(): Result<number> {
    return { ok: true, value: this.state.proposalCounter };
  }

  hasVoted(id: number, voter: string): boolean {
    return this.state.votes.has(`${id}-${voter}`);
  }

  setMinStake(newStake: number): Result<boolean> {
    if (this.caller !== this.state.authority) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newStake <= 0) return { ok: false, value: ERR_INVALID_PROPOSAL };
    this.state.minStake = newStake;
    return { ok: true, value: true };
  }

  setQuorumPercent(newQuorum: number): Result<boolean> {
    if (this.caller !== this.state.authority) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newQuorum <= 0 || newQuorum > 100) return { ok: false, value: ERR_INVALID_PROPOSAL };
    this.state.quorumPercent = newQuorum;
    return { ok: true, value: true };
  }

  setVotingDuration(newDuration: number): Result<boolean> {
    if (this.caller !== this.state.authority) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newDuration <= 0) return { ok: false, value: ERR_INVALID_PROPOSAL };
    this.state.votingDuration = newDuration;
    return { ok: true, value: true };
  }

  setTokenContract(newContract: string): Result<boolean> {
    if (this.caller !== this.state.authority) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.tokenContract = newContract;
    return { ok: true, value: true };
  }

  createProposal(
    title: string,
    description: string,
    wageAmount: number,
    stake: number,
    policyType: string,
    interestRate: number,
    gracePeriod: number
  ): Result<number> {
    if (this.state.proposalCounter >= this.state.maxProposals) return { ok: false, value: ERR_MAX_PROPOSALS_EXCEEDED };
    if (!title || title.length > 100) return { ok: false, value: ERR_INVALID_TITLE };
    if (!description || description.length > 500) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (wageAmount <= 0) return { ok: false, value: ERR_INVALID_WAGE_AMOUNT };
    if (stake < this.state.minStake) return { ok: false, value: ERR_INSUFFICIENT_STAKE };
    if (!["wage", "fee-share", "subsidy"].includes(policyType)) return { ok: false, value: ERR_INVALID_POLICY_TYPE };
    if (interestRate > 20) return { ok: false, value: ERR_INVALID_INTEREST_RATE };
    if (gracePeriod > 30) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };

    this.tokenTransfers.push({ amount: stake, from: this.caller, to: "contract" });

    const id = this.state.proposalCounter + 1;
    const start = this.blockHeight;
    const end = this.blockHeight + this.state.votingDuration;
    this.state.proposals.set(id, {
      creator: this.caller,
      title,
      description,
      wageAmount,
      startBlock: start,
      endBlock: end,
      status: "active",
      votesFor: 0,
      votesAgainst: 0,
      stakeLocked: stake,
      policyType,
      interestRate,
      gracePeriod,
    });
    this.state.proposalCounter = id;
    return { ok: true, value: id };
  }

  voteOnProposal(id: number, vote: boolean, weight: number): Result<boolean> {
    const prop = this.state.proposals.get(id);
    if (!prop) return { ok: false, value: ERR_PROPOSAL_NOT_FOUND };
    if (this.blockHeight > prop.endBlock) return { ok: false, value: ERR_VOTING_CLOSED };
    if (this.hasVoted(id, this.caller)) return { ok: false, value: ERR_ALREADY_VOTED };
    if (weight <= 0) return { ok: false, value: ERR_INVALID_VOTE };

    this.tokenTransfers.push({ amount: weight, from: this.caller, to: "contract" });

    this.state.votes.set(`${id}-${this.caller}`, { vote, weight });
    if (vote) {
      prop.votesFor += weight;
    } else {
      prop.votesAgainst += weight;
    }
    this.state.proposals.set(id, prop);
    return { ok: true, value: true };
  }

  finalizeProposal(id: number): Result<boolean> {
    const prop = this.state.proposals.get(id);
    if (!prop) return { ok: false, value: ERR_PROPOSAL_NOT_FOUND };
    if (this.blockHeight <= prop.endBlock) return { ok: false, value: ERR_PROPOSAL_EXPIRED };
    if (prop.status !== "active") return { ok: false, value: ERR_INVALID_STATUS };
    const totalVotes = prop.votesFor + prop.votesAgainst;
    const quorumMet = (totalVotes * this.state.quorumPercent) >= (totalVotes * 100);
    if (!quorumMet) return { ok: false, value: ERR_QUORUM_NOT_MET };
    const passed = prop.votesFor > prop.votesAgainst;
    prop.status = passed ? "passed" : "rejected";
    this.state.proposals.set(id, prop);
    if (passed) {
      this.tokenTransfers.push({ amount: prop.stakeLocked, from: "contract", to: prop.creator });
    }
    return { ok: true, value: passed };
  }
}

describe("GovernanceCore", () => {
  let contract: GovernanceCoreMock;

  beforeEach(() => {
    contract = new GovernanceCoreMock();
    contract.reset();
  });

  it("creates a proposal successfully", () => {
    const result = contract.createProposal(
      "Increase Wage",
      "Set min wage to 15",
      15,
      1000,
      "wage",
      5,
      7
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1);
    const prop = contract.getProposal(1);
    expect(prop?.title).toBe("Increase Wage");
    expect(prop?.wageAmount).toBe(15);
    expect(prop?.stakeLocked).toBe(1000);
    expect(contract.tokenTransfers).toEqual([{ amount: 1000, from: "ST1TEST", to: "contract" }]);
  });

  it("rejects proposal with insufficient stake", () => {
    const result = contract.createProposal(
      "Low Stake",
      "Test",
      10,
      999,
      "wage",
      5,
      7
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INSUFFICIENT_STAKE);
  });

  it("rejects invalid policy type", () => {
    const result = contract.createProposal(
      "Invalid Type",
      "Test",
      10,
      1000,
      "invalid",
      5,
      7
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_POLICY_TYPE);
  });

  it("votes on proposal successfully", () => {
    contract.createProposal(
      "Vote Test",
      "Test voting",
      10,
      1000,
      "wage",
      5,
      7
    );
    const result = contract.voteOnProposal(1, true, 500);
    expect(result.ok).toBe(true);
    const prop = contract.getProposal(1);
    expect(prop?.votesFor).toBe(500);
    expect(contract.tokenTransfers.length).toBe(2);
  });

  it("rejects vote after closing", () => {
    contract.createProposal(
      "Closed Vote",
      "Test",
      10,
      1000,
      "wage",
      5,
      7
    );
    contract.blockHeight = 1441;
    const result = contract.voteOnProposal(1, true, 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VOTING_CLOSED);
  });

  it("rejects finalize before expiration", () => {
    contract.createProposal(
      "Early Finalize",
      "Test",
      10,
      1000,
      "wage",
      5,
      7
    );
    const result = contract.finalizeProposal(1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PROPOSAL_EXPIRED);
  });

  it("sets min stake successfully", () => {
    const result = contract.setMinStake(2000);
    expect(result.ok).toBe(true);
    expect(contract.state.minStake).toBe(2000);
  });

  it("rejects set min stake by non-authority", () => {
    contract.caller = "ST2FAKE";
    const result = contract.setMinStake(2000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("gets proposal count correctly", () => {
    contract.createProposal(
      "Count1",
      "Test1",
      10,
      1000,
      "wage",
      5,
      7
    );
    contract.createProposal(
      "Count2",
      "Test2",
      15,
      1000,
      "fee-share",
      10,
      14
    );
    const result = contract.getProposalCount();
    expect(result.value).toBe(2);
  });

  it("checks if voted correctly", () => {
    contract.createProposal(
      "Voted Check",
      "Test",
      10,
      1000,
      "wage",
      5,
      7
    );
    contract.voteOnProposal(1, true, 500);
    expect(contract.hasVoted(1, "ST1TEST")).toBe(true);
    expect(contract.hasVoted(1, "ST2FAKE")).toBe(false);
  });

  it("rejects duplicate vote", () => {
    contract.createProposal(
      "Duplicate Vote",
      "Test",
      10,
      1000,
      "wage",
      5,
      7
    );
    contract.voteOnProposal(1, true, 500);
    const result = contract.voteOnProposal(1, false, 300);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_VOTED);
  });

  it("rejects max proposals exceeded", () => {
    contract.state.maxProposals = 1;
    contract.createProposal(
      "Max1",
      "Test1",
      10,
      1000,
      "wage",
      5,
      7
    );
    const result = contract.createProposal(
      "Max2",
      "Test2",
      15,
      1000,
      "fee-share",
      10,
      14
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_PROPOSALS_EXCEEDED);
  });

  it("rejects finalize without quorum", () => {
    contract.createProposal(
      "No Quorum",
      "Test",
      10,
      1000,
      "wage",
      5,
      7
    );
    contract.voteOnProposal(1, true, 100);
    contract.blockHeight = 1441;
    const result = contract.finalizeProposal(1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_QUORUM_NOT_MET);
  });

  it("sets quorum percent successfully", () => {
    const result = contract.setQuorumPercent(70);
    expect(result.ok).toBe(true);
    expect(contract.state.quorumPercent).toBe(70);
  });

  it("sets voting duration successfully", () => {
    const result = contract.setVotingDuration(2880);
    expect(result.ok).toBe(true);
    expect(contract.state.votingDuration).toBe(2880);
  });

  it("sets token contract successfully", () => {
    const result = contract.setTokenContract("STNEWTOKEN");
    expect(result.ok).toBe(true);
    expect(contract.state.tokenContract).toBe("STNEWTOKEN");
  });
});