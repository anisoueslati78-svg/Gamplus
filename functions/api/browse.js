// Cloudflare Pages Function — GAM+ catalogue browser
// /api/browse                      -> brands (name,count)
// /api/browse?brand=VALEO&page=1&q=plaquette -> refs of brand (50/page)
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
const norm = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function brandCounts(env) {
  if (!env || !env.GP_CATALOG) return null;
  const counts = {};
  for (let i = 0; i < 13; i++) {
    const shard = await getShard(env, i);
    if (!shard || !shard.items) return null;
    for (const c of shard.items) if (c.b) counts[c.b] = (counts[c.b] || 0) + 1;
  }
  return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

async function brandItems(env, brand, q, page) {
  if (!env || !env.GP_CATALOG) return null;
  const need = (page - 1) * 50 + 50;
  const out = [];
  let total = 0;
  for (let i = 0; i < 13; i++) {
    const shard = await getShard(env, i);
    if (!shard || !shard.items) return null;
    for (const c of shard.items) {
      if (c.b !== brand) continue;
      if (q && !(norm(c.r).includes(q) || norm(c.t).includes(q) || norm(c.o).includes(q))) continue;
      total++;
      if (out.length < need) out.push({ r: c.r, o: c.o, t: c.t, b: c.b, s: c.s, id: c.id });
    }
  }
  return { brands: [], items: out.slice((page - 1) * 50, page * 50), total, page };
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const brand = (url.searchParams.get('brand') || '').trim();
  const q = norm(url.searchParams.get('q') || '');
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));

  if (!brand) {
    const brands = await brandCounts(env);
    if (brands) return Response.json({ brands, items: [], total: 0 });
    const cat = await loadEmbedded();
    const counts = {};
    for (const c of cat) if (c.b) counts[c.b] = (counts[c.b] || 0) + 1;
    const list = Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    return Response.json({ brands: list, items: [], total: 0 });
  }

  const kv = await brandItems(env, brand, q, page);
  if (kv) return Response.json(kv);
  const cat = await loadEmbedded();
  let items = cat.filter(c => c.b === brand);
  if (q) items = items.filter(c => norm(c.r).includes(q) || norm(c.t).includes(q) || norm(c.o).includes(q));
  const total = items.length;
  const slice = items.slice((page - 1) * 50, page * 50).map(c => ({ r: c.r, o: c.o, t: c.t, b: c.b, s: c.s, id: c.id }));
  return Response.json({ brands: [], items: slice, total, page });
}