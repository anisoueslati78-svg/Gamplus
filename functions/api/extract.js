// GAM+ private extractor (Pages Function) — /api/extract?url=<enc>&text=1
function json(o, s = 200) { return new Response(JSON.stringify(o), {status: s, headers: {'content-type': 'application/json'}}); }
function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|table)>/gi, '\n')
    .replace(/<td[^>]*>|<th[^>]*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  const target = u.searchParams.get('url');
  const wantText = u.searchParams.get('text') === '1';
  if (!target) return json({error: 'missing url'}, 400);
  let parsed;
  try { parsed = new URL(target); } catch { return json({error: 'bad url'}, 400); }
  if (!/^https?:$/.test(parsed.protocol)) return json({error: 'bad protocol'}, 400);
  try {
    const r = await fetch(parsed.toString(), {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,fr;q=0.8,ar;q=0.7'
      }
    });
    let body = await r.text();
    if (wantText) body = htmlToText(body);
    return json({status: r.status, finalUrl: r.url || target, length: body.length, body: body.slice(0, 900000)});
  } catch (e) {
    return json({error: String(e).slice(0, 300)}, 502);
  }
}
export async function onRequest({ request }) { return onRequestGet({ request }); }
