// Cloudflare Pages Function — full piece page data
// /api/piece?ref=XXXX
import { IDX_B64 } from '../catalogue_index.mjs';
import { gunzipSync } from 'zlib';
import { loadFamMeta, famOrder } from '../famille_meta.mjs';

let CAT = null;
function loadEmbedded() {
  if (CAT) return CAT;
  try { CAT = JSON.parse(gunzipSync(Buffer.from(IDX_B64, 'base64')).toString('utf8')); }
  catch (e) { CAT = []; }
  return CAT;
}
const norm = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function hitMatches(c, nq) {
  return c.r === nq || norm(c.o) === nq || norm(c.e) === nq || norm(c.id) === nq;
}
async function getShard(env, i) {
  if (!env || !env.GP_CATALOG) return null;
  try {
    const raw = await env.GP_CATALOG.get(`gp_cat:${i}`);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return Array.isArray(obj) ? { items: obj, grande: '' } : obj;
  } catch (e) { return null; }
}
async function findHit(env, nq) {
  if (env && env.GP_CATALOG) {
    try {
      const idxRaw = await env.GP_CATALOG.get('gp_ref_index');
      if (idxRaw) {
        const idx = JSON.parse(idxRaw);
        if (idx && idx.complete && idx.map) {
          const si = idx.map[nq];
          if (si == null) return null; // complete ref index has no hit: avoid loading embedded/13 shards
          const shard = await getShard(env, si);
          if (shard && shard.items) {
            const hit = shard.items.find(c => hitMatches(c, nq));
            if (hit) return { hit, shard };
          }
        }
      }
    } catch (e) { /* fall back to full scan */ }

    let complete = true;
    for (let i = 0; i < 13; i++) {
      const shard = await getShard(env, i);
      if (!shard || !shard.items) { complete = false; break; }
      const hit = shard.items.find(c => hitMatches(c, nq));
      if (hit) return { hit, shard };
    }
    if (complete) return null;
  }
  const cat = loadEmbedded();
  const hit = cat.find(c => hitMatches(c, nq));
  return hit ? { hit, shard: null } : null;
}
async function equivalencesFor(env, hit, shard) {
  let items = shard && shard.items ? shard.items : null;
  if (!items && env && env.GP_CATALOG) {
    const g = loadFamMeta()[hit.c] || 'Autres pièces';
    const idx = famOrder().indexOf(g);
    if (idx >= 0) {
      const shard2 = await getShard(env, idx);
      if (shard2 && shard2.items) items = shard2.items;
    }
  }
  if (!items) items = loadEmbedded();
  let eq = items.filter(c => c.c === hit.c && c.r !== hit.r && c.b !== hit.b);
  eq.sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0) || (b.p ? 1 : 0) - (a.p ? 1 : 0));
  return eq.slice(0, 12).map(c => {
    const B = (c.b || '').toUpperCase();
    const origin = (B.includes('OEM') || B.includes('ORIGINE')) ? 'origine' : 'adaptable';
    return { r: c.o || c.r, nref: c.r, t: c.t, b: c.b, p: c.p || null, s: !!c.s, u: c.u || '', c: c.c || '', origin };
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('ref') || '').trim();
  const nq = norm(q);
  const found = await findHit(env, nq);
  if (!found) return Response.json({ hit: null, matches: [], equivalences: [] });
  const { hit, shard } = found;
  const eq = await equivalencesFor(env, hit, shard);
  const matches = [{
    r: hit.o || hit.r, nref: hit.r, t: hit.t, b: hit.b, p: hit.p || null, s: !!hit.s,
    c: hit.c || '', v: hit.v || ''
  }];
  const img = hit.id ? ('https://karhabtii.tn/uploads/piecesautos/' + hit.id + '.jpg') : '';
  const famCount = shard && shard.items ? shard.items.filter(c => c.c === hit.c).length : (hit.c ? loadEmbedded().filter(c => c.c === hit.c).length : 0);
  return Response.json({
    famCount,
    hit: {
      ref: hit.o || hit.r, nref: hit.r, oem: hit.e || null, t: hit.t, b: hit.b,
      p: hit.p || null, s: !!hit.s, c: hit.c || '', v: hit.v || '', g: hit.g || null,
      img, u: hit.u || (hit.id ? 'https://karhabtii.tn/products/' + hit.id : '')
    },
    matches,
    equivalences: eq
  });
}