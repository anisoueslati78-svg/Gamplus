// Cloudflare Pages Function — GAM+ catalogue browser
// /api/browse                      -> brands (name,count)
// /api/browse?brand=VALEO&page=1&q=plaquette -> refs of brand (50/page)
//
// P0: reads shards through forEachShard() (one shard at a time, max 2 parsed per
// isolate, LRU bounded) instead of holding 13 shards / the 9 MB embedded index.
import { forEachShard, json, json503 } from './catalogue_kv.mjs';

const norm = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function brandCounts(env) {
  if (!env || !env.GP_CATALOG) return null;
  const counts = {};
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) if (c.b) counts[c.b] = (counts[c.b] || 0) + 1;
  }, { concurrency: 2 });
  if (missing.length) return null;
  return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

async function brandItems(env, brand, q, page) {
  if (!env || !env.GP_CATALOG) return null;
  const need = (page - 1) * 50 + 50;
  const out = [];
  let total = 0;
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (c.b !== brand) continue;
      if (q && !(norm(c.r).includes(q) || norm(c.t).includes(q) || norm(c.o).includes(q))) continue;
      total++;
      if (out.length < need) out.push({ r: c.r, o: c.o, t: c.t, b: c.b, s: c.s, id: c.id });
    }
  }, { concurrency: 2 });
  if (missing.length) return null;
  return { brands: [], items: out.slice((page - 1) * 50, page * 50), total, page };
}

export async function onRequestGet({ request, env }) {
  const t0 = Date.now();
  try {
    const url = new URL(request.url);
    const brand = (url.searchParams.get('brand') || '').trim();
    const q = norm(url.searchParams.get('q') || '');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1);

    if (!brand) {
      const brands = await brandCounts(env);
      if (!brands) return json503('kv_or_shard_unavailable', t0, { route: 'browse' });
      return json({ brands, items: [], total: 0 }, t0, { 'x-gp-route': 'browse' });
    }

    const kv = await brandItems(env, brand, q, page);
    if (!kv) return json503('kv_or_shard_unavailable', t0, { route: 'browse' });
    return json(kv, t0, { 'x-gp-route': 'browse' });
  } catch (e) {
    return json503(e, t0, { route: 'browse' });
  }
}