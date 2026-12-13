// GAM+ availability — single source of truth: the inventory sheet (availability.json), never prediction.
// Tiers: "local" (green, confirmed+dated ≤48h) | "supplier" (yellow, supplier-backed 24-48h) | "ask" (no price) | "pending" (internal, never shown)
// Empty file => endpoint returns {} => client keeps current display (no badges, no buy buttons).
import availability from '../../availability.json';

export async function onRequestGet({ env }) {
  let data = availability || {};
  try {
    if (env.GP_EVENTS) {
      const kv = await env.GP_EVENTS.get('availability');
      if (kv) data = JSON.parse(kv);
    }
  } catch (e) { /* keep file fallback */ }
  // safety: never expose internal 'pending' to the client
  const out = {};
  for (const [ref, v] of Object.entries(data)) {
    if (v && v.tier && v.tier !== 'pending') {
      out[ref] = { tier: v.tier, confirmed_at: v.confirmed_at || null, supplier: v.supplier || '', lead_time: v.lead_time || '' };
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json' } });
}
