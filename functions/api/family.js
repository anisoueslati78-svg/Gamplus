// Cloudflare Pages Function — family browsing for SEO pages
// /api/family?q=plaquette&page=1
import { IDX_B64 } from '../catalogue_index.mjs';
import { gunzipSync } from 'zlib';
import { getShard } from './catalogue_kv.mjs';

let CAT = null;
async function loadEmbedded() {
  if (CAT) return CAT;
  try { CAT = JSON.parse(gunzipSync(Buffer.from(IDX_B64, 'base64')).toString('utf8')); }
  catch (e) { CAT = []; }
  return CAT;
}
const norm = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function queryKV(env, nq, page) {
  if (!env || !env.GP_CATALOG) return null;
  let total = 0;
  const out = [];
  const need = (page - 1) * 50 + 50;
  for (let i = 0; i < 13; i++) {
    const shard = await getShard(env, i);
    if (!shard || !shard.items) return null;
    for (const c of shard.items) {
      if (norm(c.t).includes(nq) || norm(c.o).includes(nq)) {
        total++;
        if (out.length < need) out.push({ r: c.r, o: c.o, t: c.t, b: c.b, s: !!c.s, id: c.id });
      }
    }
  }
  return { items: out.slice((page - 1) * 50, page * 50), total, page, q: nq };
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
  if (!q) return Response.json({ items: [], total: 0 });
  const nq = norm(q);
  const kv = await queryKV(env, nq, page);
  if (kv) return Response.json(kv);
  const cat = await loadEmbedded();
  let items = cat.filter(c => norm(c.t).includes(nq) || norm(c.o).includes(nq));
  const total = items.length;
  const slice = items.slice((page - 1) * 50, page * 50).map(c => ({ r: c.r, o: c.o, t: c.t, b: c.b, s: !!c.s, id: c.id }));
  return Response.json({ items: slice, total, page, q });
}