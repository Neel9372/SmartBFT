# A Secure Blockchain Banking Application Using Hyperledger Fabric with SmartBFT Transaction Protection

[![Hyperledger Fabric](https://img.shields.io/badge/Hyperledger_Fabric-v2.5_LTS-blue.svg)](https://www.hyperledger.org/projects/fabric)
[![SmartBFT](https://img.shields.io/badge/Consensus-SmartBFT_/_BFT-emerald.svg)](https://github.com/hyperledger/fabric)
[![React](https://img.shields.io/badge/Frontend-React_18_+_Vite-cyan.svg)](https://react.dev/)
[![Express](https://img.shields.io/badge/Backend-Node.js_/_Express-green.svg)](https://expressjs.com/)

---

## 📌 Project Overview
A full-stack, enterprise-grade blockchain banking application demonstrating Byzantine Fault Tolerant (BFT) transaction processing and middleware-level DDoS / flooding protection using a custom **Smart Transaction Protection Engine (STPE)**.

---

## 🏛️ System Architecture
- **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Lucide Icons (`http://localhost:3000`)
- **Backend API:** Node.js, Express, Fabric Gateway SDK v1.5 (`http://localhost:5000`)
- **Blockchain Consensus:** Hyperledger Fabric v2.5 with 4 SmartBFT Orderers ($3f+1$, tolerating $f=1$ Byzantine fault)
- **Peer Organizations:** Org1 (Bank A), Org2 (Bank B) with CouchDB state databases
- **Smart Contract:** Go Chaincode (`chaincode/banking/banking.go`) supporting Account Creation, Deposits, Withdrawals, Transfers, and Key-History Audits

---

## 🚀 Quick Start Guide

### 1. Start the Blockchain Network & Deploy Chaincode (in WSL2 Ubuntu)
```bash
cd /mnt/d/SmartBFT/network

# 1. Bring up 4 SmartBFT Orderers, 2 Bank Peers, and CouchDB
./network.sh up

# 2. Create the banking channel and join peer nodes
./network.sh createChannel -c bankingchannel

# 3. Deploy and initialize the Banking Smart Contract
./network.sh deployCC -c bankingchannel -ccn banking -ccp ../chaincode/banking
```

### 2. Start Backend API
```bash
cd /mnt/d/SmartBFT/backend
npm install
npm start
# API available at http://localhost:5000/api/health
```

### 3. Start Frontend Dashboard
```bash
cd /mnt/d/SmartBFT/frontend
npm install
npm run dev
# Open http://localhost:3000 in your browser
```

---

## 📊 Performance Benchmarking & Attack Simulation
Run the automated multi-scenario benchmark:
```bash
cd /mnt/d/SmartBFT
node simulation/benchmark.js
```

---

## 📁 Repository Structure
```
SmartBFT/
├── network/          # Fabric network scripts, cryptogen, configtx, docker-compose
├── chaincode/        # Go smart contract (Banking Chaincode)
├── backend/          # Express API + STPE Engine + Fabric Gateway SDK
├── frontend/         # React + Vite + Tailwind CSS Fintech UI & Admin Dashboard
├── simulation/       # Flooding Workload Generator & Benchmark Script
└── docs/             # Project Report & Viva Preparation Guide
```
