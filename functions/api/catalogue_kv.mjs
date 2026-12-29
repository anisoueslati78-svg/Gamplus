// Shared KV access for the GAM+ catalogue shards (gp_cat:0 … gp_cat:12).
//
// P0 capacity notes (see audit):
//  - Workers memory/CPU is per isolate and shared by concurrent requests (128 MB).
//  - gp_ref_index is ~7.4 MB / ~342k normalized refs; gp_all:0..2 are ~16/15/13 MB.
//    Parsing either on every cold request, or concatenating every shard into one
//    array, is what produced 1102. This module keeps one parsed index per isolate,
//    caps concurrent KV parses, and streams shards one batch at a time.
//  - Do not add full-catalogue arrays here. Use forEachShard() and retain only the
//    small page/result the caller needs.
export const CATALOG_KEYS = 13;

const KV_CONCURRENCY = 2;   // parallel KV parses per isolate
const SHARD_LRU_MAX = 2;    // parsed shards retained per isolate (~2 x 3 MB raw)

const shardCache = new Map();      // key -> parsed object (LRU, max 2)
const inflightShards = new Map();  // key -> in-flight parse promise (shared)
let refIndexPromise = null;        // Promise<Map|string-map|null>
let activeKv = 0;
const kvWaiters = [];

function acquireKv() {
  if (activeKv < KV_CONCURRENCY) { activeKv++; return Promise.resolve(); }
  return new Promise(resolve => kvWaiters.push(resolve));
}
function releaseKv() {
  activeKv = Math.max(0, activeKv - 1);
  const next = kvWaiters.shift();
  if (next) { activeKv++; next(); }
}
async function kvSlot(fn) {
  await acquireKv();
  try { return await fn(); } finally { releaseKv(); }
}

// Uncached reader retained for compatibility with older callers.
export async function getShard(env, i) {
  if (!env || !env.GP_CATALOG) return null;
  try {
    const raw = await kvSlot(() => env.GP_CATALOG.get(`gp_cat:${i}`));
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return Array.isArray(obj) ? { items: obj, grande: '', count: obj.length } : obj;
  } catch (e) { return null; }
}

// Cached, bounded reader. The promise is shared by concurrent requests, so a
// cold isolate parses each shard at most once; the LRU bounds retained shards.
export function getShardCached(env, i) {
  if (!env || !env.GP_CATALOG) return Promise.resolve(null);
  const key = `gp_cat:${i}`;
  const hit = shardCache.get(key);
  if (hit) return Promise.resolve(hit);
  const inflight = inflightShards.get(key);
  if (inflight) return inflight;
  const p = kvSlot(() => env.GP_CATALOG.get(key)).then(raw => {
    if (!raw) return null;
    try {
      const obj = JSON.parse(raw);
      return Array.isArray(obj) ? { items: obj, grande: '', count: obj.length } : obj;
    } catch (e) { return null; }
  }).catch(() => null);
  // One in-flight parse per key: concurrent requests share it instead of each
  // parsing the same multi-MB shard. Only resolved shards enter the 2-entry LRU.
  inflightShards.set(key, p);
  p.then(val => {
    inflightShards.delete(key);
    if (val) {
      shardCache.delete(key);
      shardCache.set(key, val);
      while (shardCache.size > SHARD_LRU_MAX) shardCache.delete(shardCache.keys().next().value);
    } else {
      shardCache.delete(key);
    }
  }).catch(() => {});
  return p;
}

// Parsed gp_ref_index map (normalized ref -> shard index), one parse per isolate.
// Returns null when the key is missing/corrupt so callers can emit an explicit
// 503 instead of falling back to a 13-shard scan or the embedded index.
export function getRefIndex(env) {
  if (refIndexPromise) return refIndexPromise;
  if (!env || !env.GP_CATALOG) return Promise.resolve(null);
  refIndexPromise = kvSlot(() => env.GP_CATALOG.get('gp_ref_index')).then(raw => {
    if (!raw) { refIndexPromise = null; return null; }
    try {
      const idx = JSON.parse(raw);
      return (idx && idx.complete && idx.map) ? idx.map : null;
    } catch (e) {
      refIndexPromise = null;
      return null;
    }
  }).catch(() => {
    refIndexPromise = null; // retry on the next invocation
    return null;
  });
  return refIndexPromise;
}

// Iterate shards without retaining them. The consumer must not keep `shard`
// beyond the callback (or keep only the small page/result it needs).
// Resolves with the indices of shards that were missing/unreadable.
export async function forEachShard(env, fn, options = {}) {
  if (!env || !env.GP_CATALOG) return [0,1,2,3,4,5,6,7,8,9,10,11,12];
  const concurrency = Math.max(1, Math.min(2, options.concurrency || 2));
  let next = 0;
  const missing = [];
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= CATALOG_KEYS) return;
      const shard = await getShardCached(env, i);
      if (!shard || !shard.items) { missing.push(i); continue; }
      await fn(shard, i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, CATALOG_KEYS) }, worker));
  return missing;
}

// Backwards-compatible full load. Deprecated: builds a ~45 MB array and is the
// old 1102 path. cats.js/suggest.js must switch to forEachShard.
export async function loadCatalogueKV(env) {
  if (!env || !env.GP_CATALOG) return null;
  const agg = [];
  for (let i = 0; i < 3; i++) {
    try {
      const raw = await env.GP_CATALOG.get(`gp_all:${i}`);
      if (!raw) return null;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return null;
      if (arr.length) agg.push(...arr);
    } catch (e) { return null; }
  }
  if (agg.length) return agg;

  const parts = [];
  for (let i = 0; i < CATALOG_KEYS; i++) {
    const shard = await getShard(env, i);
    if (!shard || !shard.items) return null;
    if (shard.items.length) parts.push(...shard.items);
  }
  return parts.length ? parts : null;
}

// Returns { hit, shard, complete }. If KV is complete and has no hit, hit is null.
export async function findInCatalogueKV(env, matcher) {
  if (!env || !env.GP_CATALOG) return null;
  for (let i = 0; i < CATALOG_KEYS; i++) {
    const shard = await getShardCached(env, i);
    if (!shard || !shard.items) return { hit: null, shard: null, complete: false };
    const hit = shard.items.find(matcher);
    if (hit) return { hit, shard, complete: true };
  }
  return { hit: null, shard: null, complete: true };
}

export const normRef = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const ROMAN_TO_ARABIC = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7', VIII: '8', IX: '9', X: '10' };

// CLIO IV -> CLIO 4; CLIO 4 stays. Longest Roman forms first.
export function normVehicleModel(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b(IX|IV|VIII|VII|VI|III|II|X|V|I)\b/g, m => ROMAN_TO_ARABIC[m] || m);
}

// --- P0 response helpers ----------------------------------------------------------
// Explicit JSON 503: never let the runtime's raw 17-byte "error code: 1102" be
// the only contract the client sees. OOM itself is not catchable; this covers
// missing KV, corrupt keys, shard gaps and unexpected exceptions.
export function json503(what, t0, extra = {}) {
  const ms = Date.now() - t0;
  const body = { error: 'temporarily_unavailable', message: 'catalogue temporarily unavailable', retryable: true };
  if (extra.route) body.route = extra.route;
  if (extra.what) body.what = String(what).slice(0, 120);
  console.log(JSON.stringify({ evt: 'gp_503', route: extra.route || null, what: String(what).slice(0, 120), ms }));
  return Response.json(body, {
    status: 503,
    headers: {
      'Retry-After': '5',
      'Cache-Control': 'no-store',
      'x-gp-ms': String(ms),
      ...(extra.headers || {})
    }
  });
}

export function json(o, t0, headers = {}) {
  return Response.json(o, {
    headers: {
      'Cache-Control': 'no-store',
      'x-gp-ms': String(Date.now() - t0),
      ...headers
    }
  });
}