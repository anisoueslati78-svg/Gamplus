// Cloudflare Pages Function — family browsing for SEO pages
// /api/family?q=plaquette&page=1
//
// P0: shard-at-a-time scan with bounded LRU cache; no 13-shard retention and no
// embedded 9 MB index. Missing shards return an explicit JSON 503 + Retry-After.
import { forEachShard, json, json503 } from './catalogue_kv.mjs';

const norm = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function queryKV(env, nq, page) {
  if (!env || !env.GP_CATALOG) return null;
  let total = 0;
  const out = [];
  const need = (page - 1) * 50 + 50;
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (norm(c.t).includes(nq) || norm(c.o).includes(nq)) {
        total++;
        if (out.length < need) out.push({ r: c.r, o: c.o, t: c.t, b: c.b, s: !!c.s, id: c.id });
      }
    }
  }, { concurrency: 2 });
  if (missing.length) return null;
  return { items: out.slice((page - 1) * 50, page * 50), total, page, q: nq };
}

export async function onRequestGet({ request, env }) {
  const t0 = Date.now();
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1);
    if (!q) return json({ items: [], total: 0 }, t0, { 'x-gp-route': 'family' });

    const nq = norm(q);
    const kv = await queryKV(env, nq, page);
    if (!kv) return json503('kv_or_shard_unavailable', t0, { route: 'family' });
    return json(kv, t0, { 'x-gp-route': 'family' });
  } catch (e) {
    return json503(e, t0, { route: 'family' });
  }
}