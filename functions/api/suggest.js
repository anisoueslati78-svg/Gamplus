// Cloudflare Pages Function — search suggestions (autocomplete)
// /api/suggest?q=... -> up to 10 suggestions {label, sub, q}
//
// P0: shard-at-a-time scan; no 44 MB aggregate load and no 9 MB embedded index.
import { forEachShard, json, json503 } from './catalogue_kv.mjs';

export async function onRequestGet({ request, env }) {
  const t0 = Date.now();
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    if (q.length < 2) return json({ suggestions: [] }, t0, { 'x-gp-route': 'suggest' });
    const words = q.split(/[^a-z0-9àâçéèêëîïôûùüÿñ0-9]+/).filter(w => w.length >= 3).map(w => w.replace(/s$/, ''));
    if (!words.length) return json({ suggestions: [] }, t0, { 'x-gp-route': 'suggest' });
    const stem = w => w.length >= 6 ? w.slice(0, w.length - 2) : (w.length >= 5 ? w.slice(0, w.length - 1) : w);
    const seen = new Set();
    const out = [];
    const missing = await forEachShard(env, (shard) => {
      if (out.length >= 10) return;
      for (const c of shard.items) {
        const hay = (c.t + ' ' + c.b + ' ' + c.c + ' ' + (c.v || '')).toLowerCase();
        if (!words.every(w => hay.includes(stem(w)))) continue;
        const key = (c.t + '|' + c.b).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ label: c.t, sub: (c.b || '') + (c.c ? ' · ' + c.c : ''), q: (c.t + ' ' + (c.b || '')).trim() });
        if (out.length >= 10) return;
      }
    }, { concurrency: 2 });
    if (missing.length) return json503('kv_or_shard_unavailable', t0, { route: 'suggest' });
    return json({ suggestions: out }, t0, { 'x-gp-route': 'suggest' });
  } catch (e) {
    return json503(e, t0, { route: 'suggest' });
  }
}