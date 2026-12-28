#!/usr/bin/env python3
"""Upload the GAM+ catalogue index to Cloudflare KV, sharded by grande (13 keys).

Usage:
  python3 scripts/upload_catalogue_kv.py --out-dir /tmp/gp_cat_keys
  CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... KV_NAMESPACE_ID=... \
    python3 scripts/upload_catalogue_kv.py --upload

Keys: gp_cat:0 ... gp_cat:12, in the same order as functions/famille_meta.mjs order.
The script never writes a token; it reads CLOUDFLARE_API_TOKEN from the environment.
"""
import argparse
import base64
import gzip
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX_PATH = os.path.join(ROOT, "functions", "catalogue_index.mjs")
META_PATH = os.path.join(ROOT, "functions", "famille_meta.mjs")
DEFAULT_KEY_PREFIX = "gp_cat:"
DEFAULT_AUTRES = "Autres pièces"


def norm_ref(s):
    return "".join(ch for ch in str(s or "").upper() if ch.isalnum())


def _export_b64(text: str, name: str) -> str:
    m = re.search(rf"export const {name}\s*=\s*\"([^\"]+)\"", text)
    if not m:
        raise RuntimeError(f"export const {name} not found")
    return "".join(m.group(1).split())


def _decode_gzip_json(b64: str):
    return json.loads(gzip.decompress(base64.b64decode(b64)).decode("utf-8"))


def build_payloads(index_path: str, meta_path: str, key_prefix: str):
    index_text = open(index_path, encoding="utf-8", errors="replace").read()
    meta_text = open(meta_path, encoding="utf-8", errors="replace").read()
    index = _decode_gzip_json(_export_b64(index_text, "IDX_B64"))
    meta = _decode_gzip_json(_export_b64(meta_text, "FAM_META_B64"))
    order = list(meta["order"])
    fmap = meta["map"]

    buckets = {g: [] for g in order}
    missing = set()
    for c in index:
        key = str(c.get("c") or c.get("t") or "").strip()
        grande = fmap.get(key)
        if not grande:
            missing.add(key)
            grande = DEFAULT_AUTRES
        buckets.setdefault(grande, []).append(c)

    payloads = []
    total = 0
    ref_index = {}
    for i, grande in enumerate(order):
        items = buckets.get(grande, [])
        total += len(items)
        for c in items:
            for k in ("r", "o", "e", "id"):
                v = c.get(k)
                if v:
                    ref_index[norm_ref(v)] = i
        payload = {"grande": grande, "order": i, "count": len(items), "items": items}
        data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        payloads.append((f"{key_prefix}{i}", payload, data))

    if total != len(index):
        raise RuntimeError(f"shard total {total} != index {len(index)}")

    # 3 pre-aggregated shards for list/search APIs (keeps KV reads low per request).
    all_items = []
    for i, grande in enumerate(order):
        all_items.extend(buckets.get(grande, []))
    n = len(all_items)
    thirds = [all_items[0:n // 3], all_items[n // 3:2 * n // 3], all_items[2 * n // 3:]]
    for i, arr in enumerate(thirds):
        data = json.dumps(arr, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        payloads.append((f"gp_all:{i}", {"count": len(arr)}, data))

    index_payload = {"version": 1, "complete": True, "count": len(ref_index), "map": ref_index}
    index_data = json.dumps(index_payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    payloads.append(("gp_ref_index", index_payload, index_data))
    return payloads, len(index), missing


def kv_put(token: str, account: str, namespace: str, key: str, value: bytes, timeout: int = 180):
    url = (
        "https://api.cloudflare.com/client/v4/accounts/"
        f"{account}/storage/kv/namespaces/{namespace}/values/{urllib.parse.quote(key, safe='')}"
    )
    req = urllib.request.Request(
        url,
        data=value,
        method="PUT",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                body = r.read().decode("utf-8", errors="replace")
                d = json.loads(body)
                if not d.get("success"):
                    raise RuntimeError(f"KV PUT failed: {d.get('errors')}")
                return d
        except urllib.error.HTTPError as e:
            last = e
            body = e.read().decode("utf-8", errors="replace")
            if e.code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(1 + attempt)
                continue
            raise RuntimeError(f"KV PUT HTTP {e.code}: {body[:1000]}")
        except Exception as e:
            last = e
            if attempt < 2:
                time.sleep(1 + attempt)
                continue
            raise
    raise RuntimeError(f"KV PUT failed: {last}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", help="write shard JSON files here instead of uploading")
    ap.add_argument("--upload", action="store_true", help="upload shards to KV")
    ap.add_argument("--key-prefix", default=DEFAULT_KEY_PREFIX)
    ap.add_argument("--index", default=INDEX_PATH)
    ap.add_argument("--meta", default=META_PATH)
    args = ap.parse_args()

    payloads, total, missing = build_payloads(args.index, args.meta, args.key_prefix)
    print(f"index_items={total} shards={len(payloads)} missing_family_values={len(missing)}")
    if missing:
        print("missing_examples=" + json.dumps(sorted(missing)[:10], ensure_ascii=False))

    for key, payload, data in payloads:
        print(f"{key} count={payload['count']} bytes={len(data)}")

    if args.out_dir:
        os.makedirs(args.out_dir, exist_ok=True)
        for key, payload, data in payloads:
            path = os.path.join(args.out_dir, key.replace(":", "_") + ".json")
            with open(path, "wb") as f:
                f.write(data)
        print(f"wrote={len(payloads)} out_dir={args.out_dir}")

    if args.upload:
        token = os.environ.get("CLOUDFLARE_API_TOKEN")
        account = os.environ.get("CLOUDFLARE_ACCOUNT_ID")
        namespace = os.environ.get("KV_NAMESPACE_ID")
        if not token or not account or not namespace:
            raise SystemExit("CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and KV_NAMESPACE_ID are required")
        for key, payload, data in payloads:
            d = kv_put(token, account, namespace, key, data)
            print(f"uploaded {key} count={payload['count']} bytes={len(data)} result={d.get('result')}")
        print("upload_complete")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)