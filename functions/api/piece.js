// Cloudflare Pages Function — full piece page data
// /api/piece?ref=XXXX
//
// P0: the old path parsed gp_ref_index (7.4 MB / ~342k refs) on every request and
// could fall back to the 9 MB embedded index or a 13-shard scan. That drove
// 1102 under concurrency. Now the index is parsed once per isolate, shards are
// bounded/LRU-cached, and there is no embedded-index fallback.
import { getRefIndex, getShardCached, json, json503 } from './catalogue_kv.mjs';
import { loadFamMeta, famOrder } from '../famille_meta.mjs';

const norm = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function hitMatches(c, nq) {
  return c.r === nq || norm(c.o) === nq || norm(c.e) === nq || norm(c.id) === nq;
}

async function findHit(env, nq) {
  if (!env || !env.GP_CATALOG) return { error: 'kv_binding_missing' };
  const map = await getRefIndex(env);
  if (!map) return { error: 'ref_index_unavailable' };

  const known = Object.prototype.hasOwnProperty.call(map, nq);
  if (!known) return { hit: null, shard: null }; // complete index: authoritative negative

  const si = map[nq];
  const shard = await getShardCached(env, si);
  if (!shard || !shard.items) return { error: 'shard_unavailable' };
  const hit = shard.items.find(c => hitMatches(c, nq));
  if (hit) return { hit, shard };

  // Stale index entry (should not happen with the build script): do a bounded
  // full scan, one shard at a time, rather than trusting a bad map entry.
  for (let i = 0; i < 13; i++) {
    if (i === si) continue;
    const s = await getShardCached(env, i);
    if (!s || !s.items) return { error: 'shard_unavailable' };
    const h = s.items.find(c => hitMatches(c, nq));
    if (h) return { hit: h, shard: s };
  }
  return { hit: null, shard: null };
}

async function equivalencesFor(env, hit, shard) {
  let items = shard && shard.items ? shard.items : null;
  if (!items && env && env.GP_CATALOG) {
    const g = loadFamMeta()[hit.c] || 'Autres pièces';
    const idx = famOrder().indexOf(g);
    if (idx >= 0) {
      const shard2 = await getShardCached(env, idx);
      if (shard2 && shard2.items) items = shard2.items;
    }
  }
  if (!items) return [];
  const eq = items.filter(c => c.c === hit.c && c.r !== hit.r && c.b !== hit.b);
  eq.sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0) || (b.p ? 1 : 0) - (a.p ? 1 : 0));
  return eq.slice(0, 12).map(c => {
    const B = (c.b || '').toUpperCase();
    const origin = (B.includes('OEM') || B.includes('ORIGINE')) ? 'origine' : 'adaptable';
    return { r: c.o || c.r, nref: c.r, t: c.t, b: c.b, p: c.p || null, s: !!c.s, u: c.u || '', c: c.c || '', origin };
  });
}

export async function onRequestGet({ request, env }) {
  const t0 = Date.now();
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('ref') || '').trim();
    const nq = norm(q);
    if (!nq) return json({ hit: null, equivalences: [] }, t0, { 'x-gp-route': 'piece' });

    const found = await findHit(env, nq);
    if (found.error) return json503(found.error, t0, { route: 'piece' });
    if (!found.hit) return json({ hit: null, equivalences: [] }, t0, { 'x-gp-route': 'piece' });

    const { hit, shard } = found;
    const eq = await equivalencesFor(env, hit, shard);
    const img = hit.id ? ('https://karhabtii.tn/uploads/piecesautos/' + hit.id + '.jpg') : '';
    const famCount = shard && shard.items ? shard.items.filter(c => c.c === hit.c).length : 0;
    return json({
      famCount,
      hit: {
        ref: hit.o || hit.r, nref: hit.r, oem: hit.e || null, t: hit.t, b: hit.b,
        p: hit.p || null, s: !!hit.s, c: hit.c || '', v: hit.v || '', g: hit.g || null,
        img, u: hit.u || (hit.id ? 'https://karhabtii.tn/products/' + hit.id : '')
      },
      equivalences: eq
    }, t0, { 'x-gp-route': 'piece' });
  } catch (e) {
    return json503(e, t0, { route: 'piece' });
  }
}