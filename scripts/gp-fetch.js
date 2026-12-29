// GAM+ read-only API retry helper.
// Retries 502/503/504 (including Cloudflare 1102 returned as 503) and network
// errors with jittered exponential backoff, respects Retry-After, and caps
// attempts. Never retries non-GET requests. Load before app.js / inline scripts.
(function (global) {
  const RETRY = new Set([502, 503, 504]);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function gpFetch(url, options) {
    options = options || {};
    if (options.method && options.method !== 'GET') return fetch(url, options);
    const attempts = Math.max(1, Math.min(3, options.retries == null ? 2 : options.retries));
    const timeout = options.timeout || 20000;
    let last;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      try {
        const res = await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
        if (res.ok) return res;
        if (!RETRY.has(res.status)) return res;
        last = new Error('HTTP ' + res.status);
        if (attempt >= attempts - 1) break;
        const ra = Number(res.headers.get('Retry-After'));
        const delay = ra > 0
          ? Math.min(ra * 1000, 8000)
          : Math.min(300 * Math.pow(2, attempt) + Math.random() * 250, 4000);
        await sleep(delay);
      } catch (e) {
        last = e;
        if (attempt >= attempts - 1) break;
        await sleep(Math.min(300 * Math.pow(2, attempt) + Math.random() * 250, 4000));
      } finally {
        clearTimeout(timer);
      }
    }
    throw last || new Error('request failed');
  }

  global.gpFetch = gpFetch;
})(window);