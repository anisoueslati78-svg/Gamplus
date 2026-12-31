// Cloudflare Pages Function — GAM+ multi-site live search (phase 2)
// Sources: our catalogue (KV shards) + vidange.tn / karhabtii.tn.
//
// P0: the old version loaded gp_all:0..2 (~44 MB) or the 9 MB embedded IDX_B64,
// then filtered/concatenated the whole 171k catalogue in memory. That produced
// 1102 under concurrency. This version streams shards through forEachShard(),
// retains the requested page (default 48, max 100), and has no embedded-index fallback.
import { forEachShard, json, json503, normRef, normVehicleModel } from './catalogue_kv.mjs';
import { loadFamMeta, famOrder, famSmallCfg } from '../famille_meta.mjs';

const SYNONYMS = { patin: 'plaquette', patins: 'plaquette', plaquettes: 'plaquette' };
const QBRANDS = ['PEUGEOT','RENAULT','CITROEN','MERCEDES','BMW','VOLKSWAGEN','OPEL','AUDI','DACIA','FIAT','SEAT','SKF','FORD','TOYOTA','NISSAN','HYUNDAI','KIA','SUZUKI','MITSUBISHI','ISUZU','MAZDA','HONDA','SSANGYONG','TATA','MAHINDRA','CHERY','GEELY','BYD','CHANGAN','DFSK','BAIC','JAC','HAVAL','JETOUR','GAC'];

function vehicleText(c) {
  const v = c && c.v;
  if (Array.isArray(v)) return v.join(' · ');
  if (v && typeof v === 'object') return JSON.stringify(v);
  return String(v || '');
}
function stem(w) { return w.length >= 6 ? w.slice(0, w.length - 2) : (w.length >= 5 ? w.slice(0, w.length - 1) : w); }
function textWords(q) {
  return q ? q.toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 3).map(w => SYNONYMS[w.replace(/s$/, '')] || w.replace(/s$/, '')) : [];
}
function matchesWords(c, words) {
  if (!words.length) return true;
  const hay = (c.t + ' ' + c.b + ' ' + (c.c || '')).toLowerCase();
  return words.every(w => hay.includes(stem(w)));
}

async function scanLimit(env, predicate, limit = 48) {
  const out = [];
  let total = 0;
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (!predicate(c)) continue;
      total++;
      if (out.length < limit) out.push(c);
    }
  }, { concurrency: 2 });
  return { items: out, total, missing };
}

async function scanPage(env, predicate, limit = 48, offset = 0) {
  const out = [];
  let total = 0;
  let skipped = 0;
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (!predicate(c)) continue;
      total++;
      if (skipped < offset) { skipped++; continue; }
      if (out.length < limit) out.push(c);
    }
  }, { concurrency: 2 });
  return { items: out, total, missing };
}

async function scanCatalogue(env, { words, nq, textLimit = 24, refLimit = 12 }) {
  const textHits = [], exact = [], partial = [];
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (textHits.length < textLimit && words.length && matchesWords(c, words)) textHits.push(c);
      if (exact.length < refLimit && c.r === nq) exact.push(c);
      else if (partial.length < refLimit && nq.length >= 7 && c.r.includes(nq)) partial.push(c);
    }
  }, { concurrency: 2 });
  return { textHits, exact: exact.length ? exact : partial, missing };
}

function vehicleContext(veh, vcat, modelOverride) {
  const vn = normVehicleModel(modelOverride || veh);
  const codes = (vn.match(/\(([^()]+)\)/g) || []).map(x => x.replace(/[()]/g, '').trim());
  const modelKey = vn.includes('(') ? vn.split(' (')[0].trim() : vn;
  const modelN = normVehicleModel(modelKey);
  let catFilter = () => true;
  let brandReq = '';
  if (vcat) {
    const { sm } = famSmallCfg();
    const bigKey = Object.keys(sm).find(k => k === vcat);
    const moyKey = bigKey ? null : Object.keys(sm).find(k => Object.keys(sm[k]).includes(vcat));
    const sources = moyKey ? sm[moyKey][vcat] : null;
    const bigFM = bigKey ? loadFamMeta() : null;
    catFilter = c => bigFM
      ? ((bigFM[c.c || ''] || 'Autres pièces') === vcat) || (c.c || '') === vcat || (c.cgrp || '') === vcat
      : sources
        ? sources.includes(c.c || '') || (c.c || '') === vcat || (c.cgrp || '') === vcat
        : ((c.c || '') === vcat || (c.cgrp || '') === vcat);
  }
  const vw = modelN.split(' ');
  if (vw.length > 1) brandReq = normVehicleModel(vw[0] || '');
  return { vn, codes, modelN, catFilter, brandReq };
}

function vehicleMatch(c, ctx) {
  const v = normVehicleModel(vehicleText(c));
  if (!v.includes(ctx.modelN)) return false;
  if (ctx.brandReq && !String(c.b || '').toUpperCase().includes(ctx.brandReq) && !v.toUpperCase().includes(ctx.brandReq)) return false;
  return ctx.codes.every(cd => v.includes(cd)) && ctx.catFilter(c);
}

async function scanVehicle(env, ctx, words = [], limit = 48) {
  return scanLimit(env, c => vehicleMatch(c, ctx) && matchesWords(c, words), limit);
}

async function scanGroups(env, predicate) {
  const FM = loadFamMeta();
  const { sm, smOrder } = famSmallCfg();
  const ord = famOrder();
  const counts = new Map();
  let total = 0;
  const missing = await forEachShard(env, (shard) => {
    for (const c of shard.items) {
      if (!predicate(c)) continue;
      total++;
      const m = FM[c.c || ''] || 'Autres pièces';
      if (!counts.has(m)) counts.set(m, new Map());
      const f = c.c || 'Autres';
      counts.get(m).set(f, (counts.get(m).get(f) || 0) + 1);
    }
  }, { concurrency: 2 });
  if (missing.length) return { groups: null, total: 0, missing };
  const groups = [...counts.entries()].map(([g, mm]) => {
    const byLabel = {};
    for (const [f, n] of mm.entries()) {
      const label = (sm && sm[g]) ? Object.keys(sm[g]).find(k => sm[g][k].includes(f)) || f : f;
      byLabel[label] = (byLabel[label] || 0) + n;
    }
    const so = (smOrder && smOrder[g]) || [];
    const sidx = f => { const i = so.indexOf(f); return i < 0 ? 999 : i; };
    const fams = Object.entries(byLabel).map(([c, n]) => ({ c, n })).sort((a, b) => sidx(a.c) - sidx(b.c) || b.n - a.n);
    return { g, total: fams.reduce((a, f) => a + f.n, 0), fams };
  }).sort((a, b) => {
    const oi = ord.indexOf(a.g), oj = ord.indexOf(b.g);
    return (oi < 0 ? 999 : oi) - (oj < 0 ? 999 : oj) || b.total - a.total;
  });
  return { groups, total, missing };
}

function addCheapest(out, c, limit) {
  if (out.length < limit) {
    out.push(c);
    if (out.length === limit) out.sort((a, b) => (a.p || 0) - (b.p || 0));
    return;
  }
  if ((c.p || 0) < (out[limit - 1].p || 0)) {
    out[limit - 1] = c;
    out.sort((a, b) => (a.p || 0) - (b.p || 0));
  }
}

function catalogueResult(c) {
  return {
    source: 'GAM+ Catalogue',
    title: c.t,
    ref: c.o || c.r,
    url: c.u || (c.id ? 'https://karhabtii.tn/products/' + c.id : ''),
    image: '',
    price: 'Prix sur demande',
    priceNum: c.p || 0,
    inStock: false,
    stock: false,
    brand: c.b,
    vehicles: vehicleText(c),
    fam: c.c || '',
    group: loadFamMeta()[c.c || ''] || 'Autres pièces'
  };
}

async function fetchJson(url, ms = 1800) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0 (GAM+ comparison; 1 req/user query)' }, signal: ctrl.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequestGet({ request, env }) {
  const t0 = Date.now();
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim();
    const group = (url.searchParams.get('group') || '').trim().toLowerCase();
    const veh = (url.searchParams.get('veh') || '').trim();
    const vcat = (url.searchParams.get('cat') || '').trim();
    const wantGroups = url.searchParams.get('groups') === '1';
    const mode0 = url.searchParams.get('mode') || 'ref';
    const results = [];
    const sources = [];
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '48', 10) || 48));
    const offset = (page - 1) * limit;

    // --- vehicle-scoped search: catalogue refs compatible with the selected type
    if (veh) {
      const ctx = vehicleContext(veh, vcat);
      const words = textWords(q);
      if (wantGroups) {
        const g = await scanGroups(env, c => vehicleMatch(c, ctx));
        if (!g.groups) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
        return json({ vehicle: veh, total: g.total, groups: g.groups }, t0, { 'x-gp-route': 'search' });
      }
      let scan = await scanPage(env, c => vehicleMatch(c, ctx) && matchesWords(c, words), limit, offset);
      let used = ctx;
      if (!scan.items.length && ctx.modelN.includes(' ')) {
        const rest = normVehicleModel(ctx.modelN.split(' ').slice(1).join(' ').trim());
        if (rest.length >= 4) {
          used = vehicleContext(veh, vcat, rest);
          scan = await scanPage(env, c => vehicleMatch(c, used) && matchesWords(c, words), limit, offset);
        }
      }
      if (scan.missing.length) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
      const total = scan.total;
      const capped = page * limit < total;
      sources.push('GAM+ Catalogue — véhicule (' + scan.items.length + (capped ? '/' + total : '') + ' réf compatibles)');
      for (const c of scan.items) results.push(catalogueResult(c));
      return json({ results, sources, vehicle: veh, total, page, limit, hasMore: capped }, t0, { 'x-gp-route': 'search' });
    }

    // --- featured browse: real priced refs for the catalogue landing grid
    if (!q && !veh && !group && mode0 === 'featured') {
      const out = [];
      const missing = await forEachShard(env, (shard) => {
        for (const c of shard.items) {
          if (c.p && c.s && c.p >= 8 && c.p <= 800) addCheapest(out, c, 48);
        }
      }, { concurrency: 2 });
      if (missing.length) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
      sources.push('GAM+ Catalogue (' + out.length + ' réf prixées)');
      for (const c of out) results.push(catalogueResult(c));
      return json({ results, sources }, t0, { 'x-gp-route': 'search' });
    }

    // --- Asian group browse: catalogue entries tagged g=<group>
    if (group) {
      const gq = q.toLowerCase();
      const gWords = gq.split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 2);
      const scan = await scanLimit(env, c => {
        if (c.g !== group) return false;
        if (!gWords.length) return true;
        const h = (c.t + ' ' + c.b + ' ' + (c.c || '') + ' ' + vehicleText(c)).toLowerCase();
        return gWords.every(w => h.includes(w));
      }, 48);
      if (scan.missing.length) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
      sources.push('GAM+ Catalogue Asiatique (' + scan.total + ' réf)');
      for (const c of scan.items) results.push(catalogueResult(c));
      return json({ results, sources, groupTotal: scan.total }, t0, { 'x-gp-route': 'search' });
    }

    // cat-only browse (no veh, no q): powers moyennes.html
    if (!q && vcat) {
      const { sm } = famSmallCfg();
      const bigKey = Object.keys(sm).find(k => k === vcat);
      const moyKey = bigKey ? null : Object.keys(sm).find(k => Object.keys(sm[k]).includes(vcat));
      const sourcesList = moyKey ? sm[moyKey][vcat] : null;
      const predicate = c => bigKey
        ? (loadFamMeta()[c.c || ''] || 'Autres pièces') === vcat
        : sourcesList
          ? sourcesList.includes(c.c || '')
          : ((c.c || '') === vcat || (c.cgrp || '') === vcat);

      if (wantGroups) {
        const g = await scanGroups(env, predicate);
        if (!g.groups) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
        return json({ vehicle: '', total: g.total, groups: g.groups }, t0, { 'x-gp-route': 'search' });
      }
      const scan = await scanPage(env, predicate, limit, offset);
      if (scan.missing.length) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
      return json({
        results: scan.items.map(catalogueResult),
        sources: ['GAM+ Catalogue'],
        vehicle: '',
        total: scan.total,
        page,
        limit,
        hasMore: page * limit < scan.total
      }, t0, { 'x-gp-route': 'search' });
    }

    if (!q) return json({ results: [], sources: [] }, t0, { 'x-gp-route': 'search' });

    // --- our catalogue (KV shards): text hits then exact/normalized ref match
    const words = textWords(q);
    const nq = normRef(q);
    const scan = await scanCatalogue(env, { words, nq });
    if (scan.missing.length) return json503('kv_or_shard_unavailable', t0, { route: 'search' });
    for (const c of scan.textHits) results.push(catalogueResult(c));
    for (const c of scan.exact) results.push(catalogueResult(c));

    // --- vidange.tn: ladder original → normalized (no dots/dashes/spaces) → first token
    const variants = [q, q.replace(/[.\-\s\u066c]/g, ''), q.replace(/[.\-\s\u066c].*$/, '')].filter(Boolean);
    const seenVar = new Set();
    for (const v of variants) {
      if (!v || seenVar.has(v)) continue; seenVar.add(v);
      const data = await fetchJson('https://vidange.tn/recherche?controller=search&s=' + encodeURIComponent(v) + '&results_per_page=48');
      if (!data) continue;
      const html = (data.rendered_products || '') + (data.rendered_products_top || '');
      let found = parseVidange(html);
      const vWords = q.toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 3);
      if (vWords.length) {
        const rel = found.filter(x => {
          const h = (x.title + ' ' + x.brand);
          return vWords.some(w => wordHit(h.toLowerCase(), w.toLowerCase())) && brandOK(q.split(/\s+/), h);
        });
        if (rel.length) found = rel; else found = [];
      }
      if (found.length) { results.push(...found); sources.push('vidange.tn (' + v + ')'); break; }
    }

    // --- karhabtii.tn (official JSON API)
    const kd = await fetchJson('https://karhabtii.tn/api/products?q=' + encodeURIComponent(q) + '&pageSize=48');
    if (kd) {
      const qWords = q.toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 3);
      let items = (kd.items || []).slice(0, 48);
      if (qWords.length) {
        const rel = items.filter(it => {
          const hay = ((it.title || '') + ' ' + ((it.brand && it.brand.name) || ''));
          return qWords.some(w => wordHit(hay.toLowerCase(), w.toLowerCase())) && brandOK(q.split(/\s+/), hay);
        });
        items = rel.length ? rel.slice(0, 24) : [];
      }
      for (const it of items) {
        results.push({
          source: 'Karhabtii.tn',
          title: it.title || '',
          ref: it.reference || '',
          url: 'https://karhabtii.tn/products/' + (it.slug || ''),
          image: it.image ? 'https://karhabtii.tn' + it.image : '',
          price: 'Prix sur demande',
          priceNum: 0,
          stock: false,
          brand: (it.brand && it.brand.name) || extractBrand(it.title || '')
        });
      }
      if (items.length) sources.push('karhabtii.tn');
    }

    results.sort((a, b) => (a.stock === b.stock) ? (a.priceNum - b.priceNum) : (a.stock ? -1 : 1));
    return json({ query: q, mode: mode0, results: results.slice(0, 48), sources }, t0, { 'x-gp-route': 'search' });
  } catch (e) {
    return json503(e, t0, { route: 'search' });
  }
}

function parseVidange(html) {
  const out = [];
  const blocks = html.split(/<div class="product-container|<article/);
  for (const b of blocks) {
    const link = b.match(/href="(https:\/\/vidange\.tn\/[^"]+\.html)"[^>]*>([^<]{6,90})</);
    if (!link) continue;
    const img = b.match(/<img[^>]+src="(https:\/\/vidange\.tn\/[^"]+)"[^>]+alt="([^"]*)"/);
    const linkText = decodeEntities(link[2]).replace(/^Ref:\s*/i, '').trim();
    const altText = img ? decodeEntities(img[2]) : '';
    const title = (altText.length > linkText.length + 2 ? altText : (linkText.length > 5 ? linkText : altText)) || '';
    const price = b.match(/itemprop="price"[^>]*class="price"[^>]*>([0-9.,]+)\s*(?:TND|DT)</) || b.match(/>([0-9]{1,3}(?:,\d{3})*\.\d{3})\s*TND</);
    const stock = !/Hors Stock/i.test(b) && !/Out of Stock/i.test(b);
    const ref = (b.match(/Ref:\s*([^<]{2,40})</) || [])[1] || '';
    if (!title && !price) continue;
    let priceNum = 0;
    if (price) priceNum = parseFloat(price[1].replace(/\s/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
    out.push({
      source: 'Vidange.tn',
      title: decodeEntities(title || ref),
      ref: decodeEntities(ref).trim(),
      url: link[1],
      image: img ? img[1] : '',
      price: 'Prix sur demande',
      priceNum: 0,
      stock,
      brand: extractBrand(title || ref)
    });
  }
  const seen = new Set();
  return out.filter(x => !seen.has(x.url) && seen.add(x.url));
}

function extractBrand(t) {
  const brands = ['BOSCH','VALEO','VARTA','TRW','ATE','ELRING','SKF','GATES','DAYCO','PURFLUX','MAHLE','MANN','NGK','BREMBO','FERODO','JURID','REMSA','MEYLE','RIDEX','STARK','NTY','KAMOKA','SACHS','LUK','INA','DENCKERMANN','MAGNETI MARELLI','FEBI','SWAG','CORTECO','AJUSA','GOETZE','PIERBURG','HENGST','FRAM','CHAMPION','BOSAL','DELPHI','DENSO','TOYOTA','NISSAN','HYUNDAI','KIA','MERCEDES-BENZ','MERCEDES','BMW','VOLKSWAGEN','OPEL','RENAULT','CITROEN','PEUGEOT','EUROREPAR'];
  const up = (t || '').toUpperCase();
  for (const b of brands) if (up.includes(b)) return b.charAt(0) + b.slice(1).toLowerCase();
  const first = (t || '').trim().split(/[\s,–—-]+/)[0] || '';
  if (/^[A-ZÀ-Ý0-9][A-ZÀ-Ý0-9&'-]{2,}$/.test(first)) return first;
  return '';
}

function decodeEntities(s) {
  return (s || '').replace(/&amp;/g, '&').replace(/&#039;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').trim();
}

function wordHit(hay, w) {
  if (/^\d+$/.test(w)) return new RegExp('\\b' + w + '\\b').test(hay);
  return hay.includes(w.length >= 6 ? w.slice(0, w.length - 2) : w);
}

function brandOK(qWords, itemText) {
  const up = itemText.toUpperCase();
  const qBrand = QBRANDS.find(b => qWords.some(w => w.toUpperCase() === b || (w.length >= 4 && b.startsWith(w.toUpperCase()))));
  if (!qBrand) return true;
  const other = QBRANDS.find(b => b !== qBrand && up.includes(b));
  return !other;
}