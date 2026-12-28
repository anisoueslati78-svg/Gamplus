#!/usr/bin/env bash
# Run the OEM->compat joiner, then repush the catalogue to KV.
set -euo pipefail

ROOT="${GAMPLUS_ROOT:-/home/gamplus/Bureau/gamplus/gamplus}"
export GAMPLUS_ROOT="$ROOT"
export CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-$(cat /tmp/.cf_token)}"
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-919402fb018c91c328c4131b0b881425}"
export KV_NAMESPACE_ID="${KV_NAMESPACE_ID:-90012a69ae2d4e49b6186ca0e786f9d4}"

echo "== joiner =="
python3 "$ROOT/db/join_compat.py"
echo "== KV upload =="
python3 "$ROOT/website-cf/scripts/upload_catalogue_kv.py" --upload