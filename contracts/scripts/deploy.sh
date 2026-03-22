#!/usr/bin/env bash
set -e

# Requires: cargo-concordium, concordium-client, ADMIN_ACCOUNT set
# Install: https://developer.concordium.software/en/mainnet/smart-contracts/guides/setup-tools.html

ADMIN_ACCOUNT=${ADMIN_ACCOUNT:?"Set ADMIN_ACCOUNT to your Concordium testnet account address"}

echo "Building contracts..."
cd "$(dirname "$0")/.."

cargo concordium build --out ./target/authvoid_did.wasm.v1 -- -p authvoid-did
cargo concordium build --out ./target/voidsign_audit.wasm.v1 -- -p voidsign-audit
cargo concordium build --out ./target/authvoid_zk_verifier.wasm.v1 -- -p authvoid-zk-verifier

echo "Deploying modules..."

concordium-client module deploy ./target/authvoid_did.wasm.v1 \
    --sender "$ADMIN_ACCOUNT" --name authvoid_did --grpc-port 20000 \
    --grpc-ip node.testnet.concordium.com

concordium-client module deploy ./target/voidsign_audit.wasm.v1 \
    --sender "$ADMIN_ACCOUNT" --name voidsign_audit --grpc-port 20000 \
    --grpc-ip node.testnet.concordium.com

concordium-client module deploy ./target/authvoid_zk_verifier.wasm.v1 \
    --sender "$ADMIN_ACCOUNT" --name authvoid_zk_verifier --grpc-port 20000 \
    --grpc-ip node.testnet.concordium.com

echo ""
echo "Initialising contract instances..."

concordium-client contract init authvoid_did \
    --contract authvoid_did --energy 10000 \
    --sender "$ADMIN_ACCOUNT" --grpc-port 20000 \
    --grpc-ip node.testnet.concordium.com

concordium-client contract init voidsign_audit \
    --contract voidsign_audit --energy 10000 \
    --sender "$ADMIN_ACCOUNT" --grpc-port 20000 \
    --grpc-ip node.testnet.concordium.com

concordium-client contract init authvoid_zk_verifier \
    --contract authvoid_zk_verifier --energy 10000 \
    --sender "$ADMIN_ACCOUNT" --grpc-port 20000 \
    --grpc-ip node.testnet.concordium.com

echo ""
echo "Done. Copy the contract indices above into your .env.local:"
echo "  DID_CONTRACT_INDEX=<index>"
echo "  VOIDSIGN_CONTRACT_INDEX=<index>"
echo "  ZK_CONTRACT_INDEX=<index>"
