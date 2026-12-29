// Cloudflare Pages Function — category tree + category listing
// /api/cats                       -> {familles:{fam:{cat:count}}}
// /api/cats?cat=plaquette&page=1  -> refs of exact category
//
// P0: shard-at-a-time scan; no 44 MB aggregate load and no 9 MB embedded index.
import { forEachShard, json, json503 } from './catalogue_kv.mjs';
import { CATS_B64 } from '../cats_tree.mjs';
import { gunzipSync } from 'zlib';

let TREE = null;
function tree() {
  if (TREE) return TREE;
  try { TREE = JSON.parse(gunzipSync(Buffer.from(CATS_B64, 'base64')).toString('utf8')); }
  catch (e) { TREE = {}; }
  return TREE;
}

async function categoryItems(env, cat, page) {
  if (!env || !env.GP_CATALOG) return null;
  const need = (page - 1) * 50 + 50;
  const out = [];
  let total = 0;
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (c.c !== cat) continue;
      total++;
      if (out.length < need) out.push({ r: c.r, o: c.o, t: c.t, b: c.b, s: !!c.s, id: c.id });
    }
  }, { concurrency: 2 });
  if (missing.length) return null;
  return { items: out.slice((page - 1) * 50, page * 50), total, page, cat };
}

export async function onRequestGet({ request, env }) {
  const t0 = Date.now();
  try {
    const url = new URL(request.url);
    const cat = (url.searchParams.get('cat') || '').trim();
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1);
    if (!cat) return json({ familles: tree() }, t0, { 'x-gp-route': 'cats' });
    const items = await categoryItems(env, cat, page);
    if (!items) return json503('kv_or_shard_unavailable', t0, { route: 'cats' });
    return json(items, t0, { 'x-gp-route': 'cats' });
  } catch (e) {
    return json503(e, t0, { route: 'cats' });
  }
}