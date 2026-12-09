#!/usr/bin/env bash
set -euo pipefail

echo "=== MIP SENTINEL / Cloudflare Workers Free deployment ==="

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required. In Termux run: pkg install -y nodejs-lts"
  exit 1
fi

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if [ "${NODE_MAJOR}" -lt 24 ]; then
  echo "Node.js 24 or newer is required. Current version: $(node --version)"
  echo "Update Termux Node.js first: pkg update -y && pkg upgrade -y nodejs-lts"
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  if command -v pkg >/dev/null 2>&1; then
    pkg install -y curl
  else
    echo "curl is required for the final health check."
    exit 1
  fi
fi

echo "[1/6] Install exact locked dependencies"
npm ci --legacy-peer-deps

echo "[2/6] Run Worker type check"
npm run lint:worker

echo "[3/6] Build frontend assets"
npm run build

echo "[4/6] Authenticate Cloudflare account"
if ! npx --yes wrangler@latest whoami >/dev/null 2>&1; then
  npx --yes wrangler@latest login
  npx --yes wrangler@latest whoami
fi

echo "[5/6] Check required Gemini secret"
SECRET_LIST="$(npx --yes wrangler@latest secret list 2>/dev/null || true)"
if ! printf '%s' "${SECRET_LIST}" | grep -q 'GEMINI_API_KEY'; then
  echo "Enter the Gemini API key in the secure Wrangler terminal prompt."
  echo "Do not paste the key into ChatGPT or commit it to GitHub."
  npx --yes wrangler@latest secret put GEMINI_API_KEY
fi

echo "[6/6] Deploy Cloudflare Worker"
DEPLOY_LOG="$(mktemp)"
trap 'rm -f "${DEPLOY_LOG}"' EXIT
npx --yes wrangler@latest deploy 2>&1 | tee "${DEPLOY_LOG}"

WORKER_URL="$(grep -oE 'https://[A-Za-z0-9.-]+\.workers\.dev' "${DEPLOY_LOG}" | head -n 1 || true)"
if [ -z "${WORKER_URL}" ]; then
  read -r -p "Paste the workers.dev URL shown above: " WORKER_URL
fi

case "${WORKER_URL}" in
  https://*) ;;
  *) echo "Invalid Worker URL. Expected https://..."; exit 1 ;;
esac

echo "Health check:"
curl --fail --silent --show-error "${WORKER_URL}/health"
echo

API_STATUS="$(curl --silent --connect-timeout 5 --max-time 10 --output /dev/null --write-out '%{http_code}' "${WORKER_URL}/api/ai/status")"
if [ "${API_STATUS}" != "401" ]; then
  echo "Protected API gate check failed: expected HTTP 401, received ${API_STATUS}"
  exit 1
fi
echo "Protected API authentication gate: HTTP 401 (PASS)"

echo "DEPLOYMENT AND PUBLIC SMOKE CHECKS PASSED"
echo "Worker URL: ${WORKER_URL}"
echo "Use this URL as api_base_url when building the Android APK."
