#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-8787}"
BASE_URL="http://127.0.0.1:${PORT}"
LOG_FILE="${TMPDIR:-/tmp}/mip-sentinel-wrangler-smoke.log"
BODY_FILE="${TMPDIR:-/tmp}/mip-sentinel-smoke-body.json"
HEADERS_FILE="${TMPDIR:-/tmp}/mip-sentinel-smoke-headers.txt"

npx wrangler@latest dev --local --ip 127.0.0.1 --port "${PORT}" >"${LOG_FILE}" 2>&1 &
WRANGLER_PID=$!

cleanup() {
  kill "${WRANGLER_PID}" >/dev/null 2>&1 || true
  wait "${WRANGLER_PID}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

READY=0
for _ in $(seq 1 20); do
  if curl --silent --show-error --fail --connect-timeout 2 --max-time 2 "${BASE_URL}/health" >"${BODY_FILE}" 2>/dev/null; then
    READY=1
    break
  fi
  sleep 1
done

if [ "${READY}" -ne 1 ]; then
  echo "FAIL: Worker did not become ready. Wrangler log:"
  cat "${LOG_FILE}"
  exit 1
fi

grep -q '"status":"ok"' "${BODY_FILE}"
grep -q '"service":"mip-sentinel"' "${BODY_FILE}"
echo "PASS: /health"

ROOT_STATUS=$(curl --silent --connect-timeout 2 --max-time 5 --output /dev/null --write-out '%{http_code}' "${BASE_URL}/")
[ "${ROOT_STATUS}" = "200" ]
echo "PASS: static SPA root (HTTP 200)"

AUTH_STATUS=$(curl --silent --connect-timeout 2 --max-time 5 --output "${BODY_FILE}" --write-out '%{http_code}' "${BASE_URL}/api/ai/status")
[ "${AUTH_STATUS}" = "401" ]
grep -q 'Sign-In required' "${BODY_FILE}"
echo "PASS: protected API rejects unauthenticated requests (HTTP 401)"

for ROUTE in \
  "/api/ai/triage" \
  "/api/ai/scan-document" \
  "/api/ai/translate-counter" \
  "/api/ai/transcribe" \
  "/api/ai/tts" \
  "/api/ask-law"; do
  ROUTE_STATUS=$(curl --silent --connect-timeout 2 --max-time 5 --output "${BODY_FILE}" --write-out '%{http_code}' \
    --request POST "${BASE_URL}${ROUTE}" \
    --header 'Content-Type: application/json' \
    --data '{}')
  [ "${ROUTE_STATUS}" = "401" ]
  echo "PASS: ${ROUTE} rejects unauthenticated requests (HTTP 401)"
done

curl --silent --show-error --connect-timeout 2 --max-time 5 --dump-header "${HEADERS_FILE}" --output /dev/null \
  --request OPTIONS "${BASE_URL}/api/ai/status" \
  --header 'Origin: https://localhost' \
  --header 'Access-Control-Request-Method: GET' \
  --header 'Access-Control-Request-Headers: authorization,content-type'
grep -qi '^access-control-allow-origin: https://localhost' "${HEADERS_FILE}"
echo "PASS: Android WebView CORS preflight"

echo "ALL WORKER SMOKE TESTS PASSED"
