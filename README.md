# VoidFeed — Authvoid Demo

Privacy-first loginless identity on Concordium. No signup, no email, no password — one tap to interact.

## Stack

Next.js 14 | TypeScript | Tailwind | MongoDB | @concordium/web-sdk | iron-session

## On-Chain (3 Contracts on Concordium Testnet)

- **AuthvoidDID** — Decentralized identifiers from device fingerprint
- **VoidSignAudit** — Immutable signature and consent audit trails
- **AuthvoidZKVerifier** — Zero-knowledge attribute commitments and verification

## Pages

| Route | What it does |
|-------|-------------|
| `/` | Landing — traditional signup vs one-tap Authvoid comparison |
| `/feed` | Social feed — like, save, comment (all gated + tracked) |
| `/voidsign` | Sign a privacy consent document on-chain |
| `/prove` | Commit and verify an attribute without revealing it |
| `/identity` | Your full profile, consent toggles, GDPR export, withdraw |
| `/admin` | Developer dashboard — live activity, visitor table, on-chain stats |

## Setup

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in:

```
MONGODB_URI=
SESSION_SECRET=
ADMIN_WALLET_EXPORT=   # JSON export from Concordium Browser Wallet
DID_CONTRACT_INDEX=    # filled after deploying contracts
VOIDSIGN_CONTRACT_INDEX=
ZK_CONTRACT_INDEX=
```

Fund the admin wallet with testnet CCD: https://testnet-faucet.concordium.com

## Deploy Contracts

Requires: Rust, `cargo-concordium`, `concordium-client`

```bash
cd contracts
ADMIN_ACCOUNT=<your-testnet-account> ./scripts/deploy.sh
```

Copy the contract indices printed by the script into `.env.local`.

## Run

```bash
npm run dev
```

Open http://localhost:3000

## Flow

1. Visitor lands, browses content freely
2. Clicks "Enable Loginless" — fingerprint collected, DID minted on Concordium
3. Interacts with feed — all actions tracked under their identity
4. Signs a document via VoidSign — audit trail on Concordium
5. Proves an attribute via ZK commitment — verified without exposing data
6. Every on-chain action shows a CCDScan link for verification

No wallet required for visitors. Admin account pays all NRG fees.
