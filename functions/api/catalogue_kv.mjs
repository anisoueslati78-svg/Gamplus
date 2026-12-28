// Shared KV access for the GAM+ catalogue shards (gp_cat:0 … gp_cat:12).
export const CATALOG_KEYS = 13;

export async function getShard(env, i) {
  if (!env || !env.GP_CATALOG) return null;
  try {
    const raw = await env.GP_CATALOG.get(`gp_cat:${i}`);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return Array.isArray(obj) ? { items: obj, grande: '', count: obj.length } : obj;
  } catch (e) { return null; }
}

export async function loadCatalogueKV(env) {
  if (!env || !env.GP_CATALOG) return null;
  // Prefer the 3 pre-aggregated shards (gp_all:0..2) to avoid 13 sequential KV reads.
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
    const shard = await getShard(env, i);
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