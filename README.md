# Tokenomics Copilot

> **"Audit BNB Chain tokenomics, LP locks, whale concentration, and smart contract risks in under 30 seconds."**  
> *Copilot audit risiko on-chain & tokenomics berbasis AI untuk investor ritel Web3 di BSC & opBNB.*

[![BNB Chain](https://img.shields.io/badge/Network-BSC%20%26%20opBNB-F0B90B?style=for-the-badge&logo=binance)](https://bscscan.com)
[![Live App](https://img.shields.io/badge/Frontend-Vercel%20Live-000000?style=for-the-badge&logo=vercel)](https://tokenomics-copilot.vercel.app)
[![Live API](https://img.shields.io/badge/Backend-Railway%20Live-0B0D0E?style=for-the-badge&logo=railway)](https://backend-api-production-5cb69587.up.railway.app)
[![Runtime](https://img.shields.io/badge/Runtime-Bun%20%2B%20Hono-F472B6?style=for-the-badge)](https://hono.dev)
[![Web3](https://img.shields.io/badge/Web3-Viem%20EVM-22C55E?style=for-the-badge)](https://viem.sh)
[![Gemini AI](https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=for-the-badge&logo=google)](https://ai.google.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-A1A1AA?style=for-the-badge)](https://opensource.org/licenses/MIT)

---

## Live Production & Submission Links

| Resource | Target Link | Description |
| :--- | :--- | :--- |
| **Live dApp (Frontend)** | [tokenomics-copilot.vercel.app](https://tokenomics-copilot.vercel.app) | Production React 18 + Vite app on Vercel |
| **Live API (Backend)** | [backend-api-production-5cb69587.up.railway.app](https://backend-api-production-5cb69587.up.railway.app) | Production Bun + Hono Docker service on Railway |
| **Documentation** | [uni-046fa477.mintlify.site](https://uni-046fa477.mintlify.site) | Mintlify documentation portal |
| **Demo Video** | [Watch 3-Min Pitch Video](https://youtu.be/fNKD4S2iWVw) | Problem, walkthrough, and architecture overview |
| **Mainnet Payment Vault** | [`0x89baD366EFc3B23cB26EB85f864cF528d8E6210C`](https://bscscan.com/address/0x89baD366EFc3B23cB26EB85f864cF528d8E6210C) | Active BSC (`56`) & opBNB (`204`) micropayment vault (`0.001 BNB`) |
| **Escrow Contract (Testnet)** | [`0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D`](https://testnet.bscscan.com/address/0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D) | `TokenomicsAuditEscrow.sol` on BSC Testnet (`97`) |
| **Source Code** | [github.com/eldpaa/Tokenomics-Copilot](https://github.com/eldpaa/Tokenomics-Copilot) | Public monorepo |

---

## The Problem & Solution

### The Problem
- **Hidden Tokenomics Traps:** Retail Web3 traders routinely lose funds to unlocked liquidity pools, concentrated whale holdings, unrenounced owner privileges, honeypot mechanics, and stealth dilution.
- **Slow & Expensive Audits:** Institutional smart contract audits take weeks and cost thousands of dollars, leaving retail traders blind before swapping.

### The Solution
**Tokenomics Copilot** delivers a 3-step retail audit loop on **BNB Smart Chain (`56`)** and **opBNB (`204`)**:
1. **Scan:** Search any supported BNB Chain token (e.g. `CAKE`, `FLOKI`, `BSW`, `BIFI`) via Spotlight Search (`/`).
2. **Analyze:** View an algorithmic **Risk Score (0–100)**, on-chain LP lock, whale distribution, contract ownership signals (Viem + GoPlus + DexScreener), and an AI executive summary (Google Gemini).
3. **Unlock VIP:** Pay a `0.001 BNB` / `opBNB` on-chain micropayment (verified directly on-chain with persistent anti-replay protection) to unlock the full **Bento Grid Executive Forensic Report**, PDF export, and **BNB Greenfield** VIP access (`vip-reports`).

---

## System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (Vercel — React 18 + Vite 5)"]
        UI["Apple-Inspired Monochrome Dark UI"]
        Search["Spotlight Search ('/' Shortcut)"]
        Wallet["EVM Wallet Context (BSC 56 & opBNB 204)"]
        Report["Always-Open VIP Bento Grid + PDF Export"]
    end

    subgraph Backend ["Backend API (Railway Docker — Bun + Hono)"]
        API["Hono REST API (Port 3000)"]
        Risk["Risk Engine (Viem + GoPlus + DexScreener)"]
        Verify["On-Chain Payment Verifier + Anti-Replay"]
        AI["Gemini AI Forensic Summarizer"]
        Store["JSON Stores (batch-result.json, used-payments.json)"]
    end

    subgraph Chain ["BNB Chain & Decentralized Storage"]
        RPC["BSC Mainnet (56) & opBNB (204) RPCs"]
        Vault["Protocol Payment Vault (0.001 BNB)"]
        GNFD["BNB Greenfield (vip-reports)"]
    end

    UI --> Search
    UI --> Wallet
    UI --> Report
    Wallet -->|0.001 BNB / opBNB Transfer| Vault
    UI -->|GET /results, GET /audit/:symbol| API
    UI -->|POST /api/premium/unlock| API
    API --> Risk
    Risk --> RPC
    Risk --> AI
    API --> Verify
    Verify --> RPC
    Verify --> Store
    Verify --> GNFD
```

---

## Key Features

1. **Monochrome Apple-Inspired Interface:**
   - High-contrast dark palette (`#121212` canvas, `#1A1A1C` cards, subtle `8%` borders, frosted-glass sticky top bar, `tabular-nums`, and custom geometric `TC` squircle mark).
   - Contrast-based risk indicators without visual noise, plus a 2-column executive audit header designed to fit above the fold.
2. **Algorithmic Risk Score (0–100) + On-Chain Telemetry:**
   - Combines Viem RPC checks, GoPlus Security signals (honeypot, mintable, owner privileges, tax), and DexScreener liquidity/FDV metrics.
3. **Always-Open VIP Bento Grid & Demo Mode:**
   - Unlocked executive reports render immediately in a full-width scannable Bento Grid (zero extra clicks) with one-click PDF export and a built-in **Demo Mode** toggle for instant previewing.
4. **Hardened Multichain Micropayment Verification:**
   - Verifies native `0.001 BNB` transfers on **BSC Mainnet (`56`)** and **opBNB Mainnet (`204`)** directly via RPC receipt + sender/recipient/value checks.
   - Protected by atomic disk persistence (`backend/data/used-payments.json`) against replay attacks and in-memory lock guards against concurrent TOCTOU double-spends.
5. **BNB Greenfield Integration:**
   - Supports granting `READ` access to the `vip-reports` Greenfield group via `gnfd-cmd` (`MOCK_GREENFIELD=false`), or safe cloud fallback (`MOCK_GREENFIELD=true`) while keeping on-chain payment verification 100% live.

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS v3 | Fast SPA with monochrome design system |
| **UI & State** | TanStack Query, React Router v7, Motion, Radix UI | Data caching, routing, accessible primitives |
| **Backend** | Bun, Hono, TypeScript | Low-latency REST API & audit orchestration |
| **Blockchain** | Viem, BSC (`56`), opBNB (`204`), Solidity (`TokenomicsAuditEscrow.sol`) | On-chain telemetry & micropayment verification |
| **AI & Security Data** | Google Gemini (`@google/generative-ai`), GoPlus Security, DexScreener | Tokenomics & forensic risk summarization |
| **Storage** | JSON stores (`batch-result.json`, `used-payments.json`), BNB Greenfield | Cached audits, anti-replay ledger, VIP reports |
| **Deployment** | Railway (Docker `oven/bun:1-alpine`) + Vercel (`frontend/vercel.json`) | Live production hosting & SPA routing |

---

## Core API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Healthcheck & active `vaultAddress` config |
| `GET` | `/results` | Returns all cached token audit results (`batch-result.json`) |
| `GET` | `/audit/:symbol` | Returns cached or freshly computed audit report for a token symbol |
| `POST` | `/api/premium/unlock` | Verifies `txHash` on BSC (`56`) / opBNB (`204`), prevents replay, and unlocks VIP report |

---

## Quick Start (Local Development)

### Prerequisites
- [Bun](https://bun.sh) v1.1+
- MetaMask or Trust Wallet connected to **BNB Smart Chain (`56`)** or **opBNB (`204`)**
- Google Gemini API Key

### Setup & Run

```bash
# 1. Clone the repository
git clone https://github.com/eldpaa/Tokenomics-Copilot.git
cd Tokenomics-Copilot

# 2. Install backend and frontend dependencies
bun install
cd frontend && bun install && cd ..

# 3. Configure backend environment variables
cp backend/.env.example backend/.env
# Or run the interactive wizard:
# bash backend/scripts/setup-live-env.sh

# 4. Configure frontend environment variables (optional; defaults to http://localhost:3000)
cp frontend/.env.example frontend/.env

# 5. Start the backend API (http://localhost:3000)
bun run server

# 6. In a new terminal, start the frontend (http://localhost:5173)
bun run dev:frontend
```

### Verification Commands

```bash
# Backend typecheck & unit/security tests (21 tests across 3 suites)
bunx tsc --noEmit
bun test

# Frontend typecheck & production build
cd frontend && bun run build
```

---

## Production Deployment

- **Backend (Railway):** Uses the root [`Dockerfile`](Dockerfile) (`oven/bun:1-alpine`, `CMD ["bun", "run", "backend/server.ts"]`). Set `GEMINI_API_KEY`, `BSCSCAN_API_KEY`, `BSC_RPC_URL`, `OPBNB_RPC_URL`, `CORS_ORIGINS`, `PROTOCOL_VAULT_ADDRESS`, and `MOCK_GREENFIELD` in Railway environment variables.
- **Frontend (Vercel):** Deployed with `rootDirectory: "frontend"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`, SPA rewrites in [`frontend/vercel.json`](frontend/vercel.json), and `VITE_API_URL` pointing to the Railway service URL.

---

## Business Model & Roadmap

### Monetization
- **B2C Micro-Audits:** `0.001 BNB` / `opBNB` per deep VIP forensic report.
- **B2B API Licensing:** REST risk-scoring API for DEX aggregators, wallets, and launchpads.
- **Whale & LP Monitoring:** Real-time alerts for liquidity removal and large holder dumps.

### Roadmap
- **V1 (Live — Dec 2026):** Production launch on Vercel & Railway with BSC (`56`) + opBNB (`204`) micropayments, AI forensic Bento Grid reports, and anti-replay protection.
- **V2 (Q1 2027):** Full live BNB Greenfield storage pipeline + real-time Telegram/Discord whale alerts.
- **V3 (Q2 2027):** Multi-chain expansion & B2B API tier for DeFi protocols.

---

## License
This project is licensed under the [MIT License](LICENSE).
