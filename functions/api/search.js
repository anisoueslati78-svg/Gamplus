// Netlify Function — GAM+ multi-site live search (phase 2)
// Sources: our catalogue (bundled karhabtii slim index) + vidange.tn. Query-on-demand only, light caching.
import { readFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import { IDX_B64, FAMS } from '../catalogue_index.mjs';
import { COMPAT_B64 } from '../compat_map.mjs';
import { loadFamMeta, famOrder, famSmallCfg } from '../famille_meta.mjs';

let CAT = null; // our catalogue index: array of {r,t,b,s,id}
async function ensureCatalogue(env) {
  if (CAT) return CAT;
  let items = [];
  let complete = true;
  try {
    if (env && env.GP_CATALOG) {
      const parts = [];
      for (let i = 0; i < 13; i++) {
        const raw = await env.GP_CATALOG.get(`gp_cat:${i}`);
        if (!raw) { complete = false; break; }
        const obj = JSON.parse(raw);
        const arr = Array.isArray(obj) ? obj : (obj.items || []);
        if (arr.length) parts.push(...arr);
      }
      if (complete && parts.length > 1000) items = parts;
    }
  } catch (e) { items = []; complete = false; }
  if (!items.length) {
    try { CAT = JSON.parse(gunzipSync(Buffer.from(IDX_B64, 'base64')).toString('utf8')); }
    catch (e) { CAT = []; }
  } else {
    CAT = items;
  }
  return CAT;
}
function loadCatalogue() { if (!CAT) CAT = []; return CAT; }
function vehicleText(c) {
  const v = c && c.v;
  if (Array.isArray(v)) return v.join(' · ');
  if (v && typeof v === 'object') return JSON.stringify(v);
  return String(v || '');
}
function normRef(s) { return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
let COMPAT = null;
let BYREF = null;
function loadCompat() {
  if (COMPAT) return COMPAT;
  try { COMPAT = JSON.parse(gunzipSync(Buffer.from(COMPAT_B64, 'base64')).toString('utf8')); } catch (e) { COMPAT = {}; }
  return COMPAT;
}

const SYNONYMS = { patin: 'plaquette', patins: 'plaquette', plaquettes: 'plaquette' };

export async function onRequestGet({ request, env }) {
  await ensureCatalogue(env);
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim();
  const group = (url.searchParams.get('group') || '').trim().toLowerCase();
  const veh = (url.searchParams.get('veh') || '').trim();
  const vcat = (url.searchParams.get('cat') || '').trim();
  const wantGroups = url.searchParams.get('groups') === '1';
  const mode0 = url.searchParams.get('mode') || 'ref';
  const results = [];
  const sources = [];
  // --- vehicle-scoped search: catalogue refs whose compat matches the selected type ---
  if (veh) {
    try {
      const cat = loadCatalogue();
      const vl = veh.toLowerCase();
      const words = q ? q.toLowerCase().split(/[^a-z0-9\u00c0-\u017f]+/).filter(w => w.length >= 3).map(w => { w = w.replace(/s$/, ''); return SYNONYMS[w] || w; }) : [];
      const stem = w => w.length >= 6 ? w.slice(0, w.length - 2) : (w.length >= 5 ? w.slice(0, w.length - 1) : w);
      // veh is a full type e.g. "RENAULT CLIO IV (BH_) 1.2 16V"; compat stored as model e.g. "RENAULT CLIO IV (BH_)"
      const vn = veh.toUpperCase().replace(/\s+/g, ' ').trim();
      const codes = (vn.match(/\(([^()]+)\)/g) || []).map(x => x.replace(/[()]/g, '').trim());
      const modelKey = vn.includes('(') ? vn.split(' (')[0].trim() : vn;
      const modelN = modelKey;
      let items = cat.filter(c => {
        const v = vehicleText(c).toUpperCase().replace(/\s+/g, ' ');
        if (!v.includes(modelN)) return false;
        return codes.every(cd => v.includes(cd));
      });
      if (!items.length && modelN.includes(' ')) {
        // fallback: drop the brand token — "MAHINDRA BOLERO" -> match "BOLERO"
        const rest = modelN.split(' ').slice(1).join(' ').trim();
        if (rest.length >= 4) {
          items = cat.filter(c => {
            const v = vehicleText(c).toUpperCase().replace(/\s+/g, ' ');
            if (!v.includes(rest)) return false;
            return codes.every(cd => v.includes(cd));
          });
        }
      }
      if (vcat) {
        const { sm } = famSmallCfg();
        const moySources = sm && sm[Object.keys(sm).find(k => Object.keys(sm[k]).includes(vcat))];
        const sources = moySources ? moySources[vcat] : null;
        items = items.filter(c => sources ? sources.includes(c.c || '') : ((c.c || '') === vcat || (c.cgrp || '') === vcat));
      }
      if (words.length) items = items.filter(c => words.every(w => (c.t + ' ' + c.b + ' ' + (c.c || '')).toLowerCase().includes(stem(w))));
      // enrich via compat_map: refs whose verified compat includes the base model
      // (gated: skip when index already returned 48 — saves CPU on the 503 guard)
      try {
        if (items.length >= 48) { }
        else {
        const comp = loadCompat();
        const baseKey = modelN.toUpperCase().replace(/\s+/g, ' ').trim();
        if (comp && Object.keys(comp).length) {
          const seenR = new Set(items.map(c => c.r));
          const extra = [];
          for (const nr in comp) {
            if (seenR.has(nr)) continue;
            if (comp[nr].some(mo => { const M = mo.toUpperCase(); return baseKey === M || baseKey.endsWith(' ' + M) || M.endsWith(' ' + baseKey); })) extra.push(nr);
            if (extra.length >= 200) break;
          }
          if (!BYREF) BYREF = new Map(cat.map(c => [normRef(c.r), c]));
      const byRef = BYREF;
          const extraItems = extra.map(r => byRef.get(r)).filter(Boolean);
          const catOk = c => sources ? sources.includes(c.c || '') : (vcat ? ((c.c || '') === vcat || (c.cgrp || '') === vcat) : true);
          for (const c of extraItems) { if (!catOk(c)) continue; if (words.length && !words.every(w => (c.t + ' ' + c.b + ' ' + (c.c || '') + ' ' + (c.cgrp || '')).toLowerCase().includes(stem(w)))) continue; items.push(c); }
          if (extraItems.length) sources.push('Compat vérifiée (+' + extraItems.length + ' réf)');
        }
        }
      } catch (e) { /* compat skip */ }
      if (wantGroups) {
        // GAM+ taxonomy: big family <- small famille <- piece (user doctrine). Use FAM_META map.
        const FM = loadFamMeta();
        let famsMeta = {};
        for (const c of items) { const m = FM[c.c || ''] || 'Autres pièces'; famsMeta[m] = famsMeta[m] || new Map(); const f = c.c || 'Autres'; famsMeta[m].set(f, (famsMeta[m].get(f) || 0) + 1); }
        const ord = famOrder();
        const oidx = g => { const i = ord.indexOf(g); return i < 0 ? 999 : i; };
        const { sm, smOrder } = famSmallCfg();
        const groups = Object.entries(famsMeta).map(([g, mm]) => {
          const byLabel = {};
          for (const [f, n] of mm.entries()) {
            const label = (sm && sm[g]) ? Object.keys(sm[g]).find(k => sm[g][k].includes(f)) || f : f;
            byLabel[label] = (byLabel[label] || 0) + n;
          }
          const so = (smOrder && smOrder[g]) || [];
          const sidx = f => { const i = so.indexOf(f); return i < 0 ? 999 : i; };
          const fams = Object.entries(byLabel).map(([c, n]) => ({ c, n })).sort((a, b) => sidx(a.c) - sidx(b.c) || b.n - a.n);
          return { g, total: fams.reduce((a, f) => a + f.n, 0), fams };
        }).sort((a, b) => oidx(a.g) - oidx(b.g) || b.total - a.total);
        return json({ vehicle: veh, total: items.length, groups });
      }
      items = items.slice(0, 48);
      sources.push('GAM+ Catalogue — véhicule (' + items.length + ' réf compatibles)');
      for (const c of items) {
        results.push({ source: 'GAM+ Catalogue', title: c.t, ref: c.o || c.r,
          url: c.u || (c.id ? 'https://karhabtii.tn/products/' + c.id : ''), image: '',
          price: 'Prix sur demande',
          priceNum: c.p || 0, inStock: false, stock: false, brand: c.b, vehicles: vehicleText(c) });
      }
      return json({ results, sources, vehicle: veh });
    } catch (e) { /* fallthrough */ }
  }
  // --- featured browse: real priced refs for the catalogue landing grid ---
  if (!q && !veh && !group && mode0 === 'featured') {
    try {
      const cat = loadCatalogue();
      const items = cat.filter(c => c.p && c.s && c.p >= 8 && c.p <= 800).sort((a, b) => a.p - b.p).slice(0, 48);
      sources.push('GAM+ Catalogue (' + items.length + ' réf prixées)');
      for (const c of items) {
        results.push({ source: 'GAM+ Catalogue', title: c.t, ref: c.r,
          url: c.u || (c.id ? 'https://karhabtii.tn/products/' + c.id : ''), image: '',
          price: 'Prix sur demande',
          priceNum: 0, inStock: false, stock: false, brand: c.b, vehicles: vehicleText(c) });
      }
      return json({ results, sources });
    } catch (e) { /* fallthrough */ }
  }
  // --- Asian group browse: catalogue entries tagged g=<group> ---
  if (group) {
    try {
      const cat = loadCatalogue();
      const inG = cat.filter(c => c.g === group);
      const gq = q.toLowerCase();
      const gWords = gq.split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 2);
      let items = gWords.length
        ? inG.filter(c => { const h = (c.t + ' ' + c.b + ' ' + (c.c || '') + ' ' + vehicleText(c)).toLowerCase(); return gWords.every(w => h.includes(w)); }).slice(0, 48)
        : inG.slice(0, 48);
      sources.push('GAM+ Catalogue Asiatique (' + inG.length + ' réf)');
      for (const c of items) {
        results.push({ source: 'GAM+ Catalogue', title: c.t, ref: c.r,
          url: c.u || (c.id ? 'https://karhabtii.tn/products/' + c.id : ''), image: '',
          price: 'Prix sur demande',
          priceNum: c.p || 0, inStock: false, brand: c.b, vehicles: vehicleText(c) });
      }
      return json({ results, sources, groupTotal: inG.length });
    } catch (e) { /* fallthrough */ }
  }
  // cat-only browse (no veh, no q): index refs of a big family or moyenne — powers moyennes.html
  if (!q && vcat) {
    try {
      const cat = loadCatalogue();
      const { sm } = famSmallCfg();
      const bigKey = Object.keys(sm).find(k => k === vcat);
      const moyKey = bigKey ? null : Object.keys(sm).find(k => Object.keys(sm[k]).includes(vcat));
      const sources = moyKey ? sm[moyKey][vcat] : null;
      const items = cat.filter(c => bigKey ? (FM2()[c.c || ''] || 'Autres pièces') === vcat : sources ? sources.includes(c.c || '') : ((c.c || '') === vcat || (c.cgrp || '') === vcat));
      function FM2() { return loadFamMeta(); }
      if (wantGroups) {
        const FM = FM2();
        const famsMeta = {};
        for (const c of items) { const m = FM[c.c || ''] || 'Autres pièces'; famsMeta[m] = famsMeta[m] || new Map(); const f = c.c || 'Autres'; famsMeta[m].set(f, (famsMeta[m].get(f) || 0) + 1); }
        const ord = famOrder();
        const oidx = g => { const i = ord.indexOf(g); return i < 0 ? 999 : i; };
        const groups = Object.entries(famsMeta).map(([g, mm]) => ({ g, total: [...mm.values()].reduce((a,b)=>a+b,0), fams: [...mm.entries()].map(([c,n]) => ({ c, n })).sort((a,b)=>b.n-a.n) })).sort((a,b)=>oidx(a.g)-oidx(b.g) || b.total-a.total);
        return json({ vehicle: '', total: items.length, groups });
      }
      return json({ results: items.slice(0, 48).map(c => ({ source: 'GAM+ Catalogue', title: c.t, ref: c.o || c.r, url: c.u || (c.id ? 'https://karhabtii.tn/products/' + c.id : ''), image: '', price: 'Prix sur demande', priceNum: c.p || 0, inStock: false, stock: false, brand: c.b, vehicles: vehicleText(c) })), sources: ['GAM+ Catalogue'], vehicle: '', total: items.length });
    } catch (e) { /* fallthrough */ }
  }
  if (!q) return json({ results: [], sources: [] });
  const mode = url.searchParams.get('mode') || 'ref';
  // --- our catalogue (bundled, 170k+ refs) — exact/norm-ref match first ---
  try {
    const cat = loadCatalogue();
    const nq = normRef(q);
    // full-text: match query words in title/brand/category — fixes relevance + surfaces our prices
    if (cat.length) {
      const words = q ? q.toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 3).map(w => w.replace(/s$/, '')) : [];
      let textHits = [];
      if (words.length) {
        const stem = w => w.length >= 6 ? w.slice(0, w.length - 2) : (w.length >= 5 ? w.slice(0, w.length - 1) : w);
        // strict: every query word must match (no loose fallback — garbage otherwise)
        textHits = cat.filter(c => {
          const hay = (c.t + ' ' + c.b + ' ' + (c.c || '')).toLowerCase();
          return words.every(w => hay.includes(stem(w)));
        }).slice(0, 24);
      }
      if (textHits.length) {
        sources.push('GAM+ Catalogue (' + textHits.length + ' réf)');
        for (const c of textHits) {
          results.push({
            source: 'GAM+ Catalogue',
            title: c.t,
            ref: c.o || c.r,
            url: c.u || (c.id ? 'https://karhabtii.tn/products/' + c.id : ''),
            image: '',
            price: 'Prix sur demande',
            priceNum: c.p || 0,
            inStock: false,
            stock: false,
            brand: c.b, vehicles: vehicleText(c)
          });
        }
      }
    }
    if (nq && cat.length) {
      const exact = cat.filter(c => c.r === nq).slice(0, 12);
      const partial = exact.length ? [] : cat.filter(c => nq.length >= 7 && c.r.includes(nq)).slice(0, 12);
      const hits = exact.length ? exact : partial;
      if (hits.length) {
        sources.push('GAM+ Catalogue (' + hits.length + ' réf)');
        for (const c of hits) {
          results.push({
            source: 'GAM+ Catalogue',
            title: c.t,
            ref: c.r,
            url: c.id ? 'https://karhabtii.tn/products/' + c.id : '',
            image: '',
            price: 'Prix sur demande',
            priceNum: c.p || 0,
            inStock: false,
            brand: c.b, vehicles: vehicleText(c)
          });
        }
      }
    }
  } catch (e) { /* catalogue skip */ }
  // --- vidange.tn --- ladder: original → normalized (no dots/dashes/spaces) → first token
  const variants = [q, q.replace(/[.\-\s\u066c]/g, ''), q.replace(/[.\-\s\u066c].*$/, '')].filter(Boolean);
  const seenVar = new Set();
  try {
    for (const v of variants) {
      if (!v || seenVar.has(v)) continue; seenVar.add(v);
      const url = 'https://vidange.tn/recherche?controller=search&s=' + encodeURIComponent(v) + '&results_per_page=48';
      const r = await fetch(url, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0 (GAM+ comparison; 1 req/user query)' } });
      if (r.ok) {
        const data = await r.json();
        const html = (data.rendered_products || '') + (data.rendered_products_top || '');
        let found = parseVidange(html);
        const vWords = q.toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 3);
        if (vWords.length) {
          const rel = found.filter(x => { const h=(x.title + ' ' + x.brand); return vWords.some(w => wordHit(h.toLowerCase(), w.toLowerCase())) && brandOK(q.split(/\s+/), h); });
          if (rel.length) found = rel; else found = [];
        }
        if (found.length) { results.push(...found); sources.push('vidange.tn (' + v + ')'); break; }
      }
    }
  } catch (e) { /* source down — skip */ }
  // --- karhabtii.tn (official JSON API) ---
  try {
    const ku = 'https://karhabtii.tn/api/products?q=' + encodeURIComponent(q) + '&pageSize=48';
    const kr = await fetch(ku, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0 (GAM+ comparison; 1 req/user query)' } });
    if (kr.ok) {
      const kd = await kr.json();
      const qWords = q.toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿñ]+/).filter(w => w.length >= 3);
      let items = (kd.items || []).slice(0, 48);
      // relevance filter: keep only karhabtii items sharing a query word (title or brand)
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
  } catch (e) { /* source down — skip */ }
  // sort: in-stock first, then price
  results.sort((a, b) => (a.stock === b.stock) ? (a.priceNum - b.priceNum) : (a.stock ? -1 : 1));
  return json({ query: q, mode, results: results.slice(0, 48), sources });
}

function parseVidange(html) {
  const out = [];
  // split into product blocks
  const blocks = html.split(/<div class="product-container|<article/);
  for (const b of blocks) {
    const link = b.match(/href="(https:\/\/vidange\.tn\/[^"]+\.html)"[^>]*>([^<]{6,90})</);
    if (!link) continue;
    const img = b.match(/<img[^>]+src="(https:\/\/vidange\.tn\/[^"]+)"[^>]*alt="([^"]*)"/);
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
  // dedupe by url
  const seen = new Set();
  return out.filter(x => !seen.has(x.url) && seen.add(x.url));
}

function extractBrand(t) {
  const brands = ['BOSCH','VALEO','VARTA','TRW','ATE','ELRING','SKF','GATES','DAYCO','PURFLUX','MAHLE','MANN','NGK','BREMBO','FERODO','JURID','REMSA','MEYLE','RIDEX','STARK','NTY','KAMOKA','SACHS','LUK','INA','DENCKERMANN','MAGNETI MARELLI','FEBI','SWAG','CORTECO','AJUSA','GOETZE','PIERBURG','HENGST','FRAM','CHAMPION','BOSAL','DELPHI','DENSO','TOYOTA','NISSAN','HYUNDAI','KIA','MERCEDES-BENZ','MERCEDES','BMW','VOLKSWAGEN','OPEL','RENAULT','CITROEN','PEUGEOT','EUROREPAR'];
  const up = (t || '').toUpperCase();
  for (const b of brands) if (up.includes(b)) return b.charAt(0) + b.slice(1).toLowerCase();
  // fallback: first all-caps word of the title (common brand naming)
  const first = (t || '').trim().split(/[\s,–—-]+/)[0] || '';
  if (/^[A-ZÀ-Ý0-9][A-ZÀ-Ý0-9&'-]{2,}$/.test(first)) return first;
  return '';
}

function decodeEntities(s) {
  return (s || '').replace(/&amp;/g, '&').replace(/&#039;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').trim();
}


function wordHit(hay, w) {
  if (/^\d+$/.test(w)) return new RegExp('\\b' + w + '\\b').test(hay); // numbers: word-boundary only
  return hay.includes(w.length >= 6 ? w.slice(0, w.length - 2) : w);
}

const QBRANDS = ['PEUGEOT','RENAULT','CITROEN','MERCEDES','BMW','VOLKSWAGEN','OPEL','AUDI','DACIA','FIAT','SEAT','SKF','FORD','TOYOTA','NISSAN','HYUNDAI','KIA','SUZUKI','MITSUBISHI','ISUZU','MAZDA','HONDA','SSANGYONG','TATA','MAHINDRA','CHERY','GEELY','BYD','CHANGAN','DFSK','BAIC','JAC','HAVAL','JETOUR','GAC'];
function brandOK(qWords, itemText) {
  const up = itemText.toUpperCase();
  const qBrand = QBRANDS.find(b => qWords.some(w => w.toUpperCase() === b || (w.length>=4 && b.startsWith(w.toUpperCase()))));
  if (!qBrand) return true; // no brand in query
  const other = QBRANDS.find(b => b !== qBrand && up.includes(b));
  return !other;
}
function json(o){return Response.json(o)}
