// GAM+ event collector — phase 0/1 measurement pipeline
// events: card_view | buy_click | order_click | wa_click | supplier_confirm | stockout_cancel | delivered | returned
// storage: prefers env.GP_EVENTS (KV) or env.GP_DB (D1); without binding, accepts and flags stored:false
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const evts = Array.isArray(body) ? body : [body];
    const clean = evts.filter(e => e && e.ref && e.event_type).map(e => ({
      event_id: e.event_id || crypto.randomUUID(),
      ref: String(e.ref).slice(0, 64),
      timestamp: e.timestamp || new Date().toISOString(),
      session: String(e.session || '').slice(0, 64),
      event_type: String(e.event_type).slice(0, 32),
      supplier_id: e.supplier_id || '',
      price: e.price ?? null,
      lead_time: e.lead_time ?? null,
      status: e.status || '',
      order_id: e.order_id || '',
      outcome: e.outcome || ''
    }));
    let stored = false;
    try {
      if (env.GP_EVENTS) {
        for (const ev of clean) {
          await env.GP_EVENTS.put('evt:' + ev.event_id, JSON.stringify(ev));
        }
        stored = true;
      } else if (env.GP_DB) {
        for (const ev of clean) {
          await env.GP_DB.prepare(
            'INSERT INTO events (event_id, ref, timestamp, session, event_type, supplier_id, price, lead_time, status, order_id, outcome) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
          ).bind(ev.event_id, ev.ref, ev.timestamp, ev.session, ev.event_type, ev.supplier_id, ev.price, ev.lead_time, ev.status, ev.order_id, ev.outcome).run();
        }
        stored = true;
      }
    } catch (e) { stored = false; }
    return new Response(JSON.stringify({ ok: true, stored, count: clean.length }), {
      headers: { 'content-type': 'application/json' }
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: 'bad payload' }), { status: 400, headers: { 'content-type': 'application/json' } });
  }
}
