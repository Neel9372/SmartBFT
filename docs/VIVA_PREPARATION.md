# Viva Voce & Project Defense Preparation Guide

### Q1: What is the main problem your project addresses?
**Answer:** Permissioned blockchains like Hyperledger Fabric often experience queue poisoning and performance degradation when subjected to transaction flooding and malicious bursts. Our project designs a secure blockchain banking system with a custom **Smart Transaction Protection Engine (STPE)** middleware to shield the SmartBFT consensus ordering service from request overload.

---

### Q2: Why is SmartBFT used instead of standard Raft consensus?
**Answer:** Standard Raft (etcdraft) is **Crash Fault Tolerant (CFT)**; it handles node crashes and network disconnections ($2f+1$ nodes for $f$ faults) but assumes all nodes are honest. **SmartBFT is Byzantine Fault Tolerant (BFT)** ($3f+1$ nodes); it tolerates both crashes AND malicious/compromised nodes that might forge signatures, send conflicting proposals, or intentionally reorder transactions.

---

### Q3: How does the $3f+1$ formulation work in your network?
**Answer:** In our system, $N = 4$ ordering nodes (`orderer1` to `orderer4`).
$$f = \left\lfloor \frac{4 - 1}{3} \right\rfloor = 1$$
This means even if 1 orderer node is completely compromised or offline, the remaining 3 nodes achieve consensus and produce signed blocks without interruption.

---

### Q4: What is the role of STPE and how is it different from consensus?
**Answer:** STPE is an **application-layer middleware** sitting between the REST API / Gateway and the Fabric Network. It implements sliding-window rate limiting, bounded FIFO request queues, burst anomaly detection, and security logging. It acts as an outer defense perimeter so that flooding traffic never exhausts orderer queue memory or consensus timeouts.

---

### Q5: How do banking transactions get validated on the ledger?
**Answer:**
1. Client submits transaction (`Deposit`, `Withdraw`, `Transfer`) to Express API.
2. STPE verifies client rate limit and bounded queue capacity.
3. Node.js Gateway SDK connects via mutual TLS to Fabric Peer (`peer0.org1`).
4. Peer executes Go Smart Contract (`banking.go`), validating account existence, positive amount, and sufficient balance.
5. Endorsed proposal is submitted to SmartBFT Orderers.
6. Orderers batch transactions into a block and deliver to peers.
7. Peer validates signatures and commits the state to CouchDB / LevelDB ledger.

---

### Q6: How does the system prevent double-spending or overdrafts?
**Answer:** The Go smart contract enforces state checks during simulation:
`if account.Balance < amount { return error }`
Additionally, Fabric's Read-Write Set (MVCC - Multi-Version Concurrency Control) validation prevents conflicting concurrent updates to the same account key.
