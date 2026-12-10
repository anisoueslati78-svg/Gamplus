// Netlify Function — GAM+ multi-site live search (phase 2)
// Sources: our catalogue (bundled karhabtii slim index) + vidange.tn. Query-on-demand only, light caching.
import { readFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { IDX_B64 } = require('./catalogue_index.cjs');

let CAT = null; // our catalogue index: array of {r,t,b,s,id}
function loadCatalogue() {
  if (CAT) return CAT;
  try {
    CAT = JSON.parse(gunzipSync(Buffer.from(IDX_B64, 'base64')).toString('utf8'));
  } catch (e) { CAT = []; }
  return CAT;
}
function normRef(s) { return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

export async function handler(event) {
  const q = (event.queryStringParameters.q || '').trim();
  const mode = event.queryStringParameters.mode || 'ref';
  if (!q) return json({ results: [], sources: [] });
  const results = [];
  const sources = [];
  // --- our catalogue (bundled, 170k+ refs) — exact/norm-ref match first ---
  try {
    const cat = loadCatalogue();
    const nq = normRef(q);
    if (nq && cat.length) {
      const exact = cat.filter(c => c.r === nq).slice(0, 12);
      const partial = exact.length ? [] : cat.filter(c => nq.length >= 6 && c.r.includes(nq)).slice(0, 12);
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
            priceNum: 0,
            inStock: !!c.s,
            brand: c.b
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
        const found = parseVidange(html);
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
      const items = (kd.items || []).slice(0, 48);
      for (const it of items) {
        results.push({
          source: 'Karhabtii.tn',
          title: it.title || '',
          ref: it.reference || '',
          url: 'https://karhabtii.tn/products/' + (it.slug || ''),
          image: it.image ? 'https://karhabtii.tn' + it.image : '',
          price: it.price ? Number(it.price).toFixed(3).replace('.', ',') + ' TND' : 'Prix sur demande',
          priceNum: it.price ? Number(it.price) : 0,
          stock: !!it.inStock,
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
      price: price ? price[1] + ' TND' : 'Prix sur demande',
      priceNum,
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

function json(body) {
  return { statusCode: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' }, body: JSON.stringify(body) };
}
