#!/usr/bin/env bash
# End-to-end deposit test on a throwaway Anvil chain (chain id 99901) against the copilot_test database.
# Run on the VPS from the app directory after uploading contracts/. Cleans up its processes on exit.
set -euo pipefail

APP_DIR=/workspace_m/project/copilot
cd "$APP_DIR"
export PATH="/root/.foundry/bin:/opt/node22/bin:$PATH"

RPC=http://127.0.0.1:8545
PORT=7745
BASE="http://127.0.0.1:$PORT"
OWNER_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
OWNER=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
USER_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
USER=0x70997970C51812dc3A010C7d01b50e0d17dc79C8
TEST_DB_URL=$(grep '^DATABASE_URL=' .env | cut -d= -f2- | sed 's#/copilot$#/copilot_test#')

PIDS=()
cleanup() { for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT

psql "$TEST_DB_URL" -qc "drop schema public cascade; create schema public;"

anvil --chain-id 99901 --port 8545 --silent &
PIDS+=($!)
sleep 2

VAULT=$(cd contracts && forge create src/CopilotVault.sol:CopilotVault --rpc-url $RPC --private-key $OWNER_KEY --broadcast \
  --constructor-args $OWNER 10000000000000000 0x0000000000000000000000000000000000000000 0 | awk '/Deployed to:/ {print $3}')
START=$(cast block-number --rpc-url $RPC)
echo "vault $VAULT at block $START"

cast send "$VAULT" "depositNative(address)" $USER --value 1ether --rpc-url $RPC --private-key $USER_KEY >/dev/null
cast send "$VAULT" --value 0.5ether --rpc-url $RPC --private-key $USER_KEY >/dev/null
if cast send "$VAULT" "depositNative(address)" $USER --value 0.001ether --rpc-url $RPC --private-key $USER_KEY >/dev/null 2>&1; then
  echo "FAIL: below-minimum deposit accepted"; exit 1
fi
cast rpc anvil_mine 3 --rpc-url $RPC >/dev/null

run_server() {
  env -i PATH="$PATH" HOST=127.0.0.1 PORT=$PORT STATIC_DIR=/nonexistent APP_ORIGIN=$BASE DATABASE_URL="$TEST_DB_URL" \
    ELYSIUM_RPC_URL=$RPC VAULT_ADDRESS="$VAULT" VAULT_START_BLOCK="$START" DEPOSIT_CONFIRMATIONS=2 \
    node server/index.ts > /tmp/copilot-e2e.log 2>&1 &
  SERVER=$!
  PIDS+=($SERVER)
  sleep 4
}

run_server
echo "--- sign in as depositor"
SMOKE_PRIVATE_KEY=$USER_KEY node scripts/smoke-signin.ts $BASE

echo "--- restart server, must not double-credit"
kill $SERVER; sleep 1
run_server
psql "$TEST_DB_URL" -Atc "select 'deposits=' || count(*) || ' ledger=' || (select count(*) from ledger_entries) || ' usd=' || coalesce(sum(usd_micros),0)/1e6 from deposits"
echo "--- server log"
cat /tmp/copilot-e2e.log
