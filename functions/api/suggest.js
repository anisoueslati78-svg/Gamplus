// Cloudflare Pages Function — search suggestions (autocomplete)
// /api/suggest?q=... -> up to 10 suggestions {label, sub, q}
import { IDX_B64 } from '../catalogue_index.mjs';
import { gunzipSync } from 'zlib';
import { loadCatalogueKV } from './catalogue_kv.mjs';

let CAT=null;
async function load(env){
  const kv = await loadCatalogueKV(env);
  if (kv) return kv;
  if(CAT) return CAT;
  try{ CAT=JSON.parse(gunzipSync(Buffer.from(IDX_B64, 'base64')).toString('utf8')); }catch(e){ CAT=[]; }
  return CAT;
}

export async function onRequestGet({ request, env }){
  const url=new URL(request.url);
  const q=(url.searchParams.get('q')||'').trim().toLowerCase();
  if(q.length<2) return Response.json({suggestions:[]});
  const words=q.split(/[^a-z0-9àâçéèêëîïôûùüÿñ0-9]+/).filter(w=>w.length>=3).map(w=>w.replace(/s$/,''));
  if(!words.length) return Response.json({suggestions:[]});
  const stem=w=>w.length>=6?w.slice(0,w.length-2):(w.length>=5?w.slice(0,w.length-1):w);
  const cat=await load(env);
  const seen=new Set(); const out=[];
  // strict: every word matches title+brand+category+vehicles
  for(const c of cat){
    const hay=(c.t+' '+c.b+' '+c.c+' '+(c.v||'')).toLowerCase();
    if(words.every(w=>hay.includes(stem(w)))){
      const key=(c.t+'|'+c.b).toLowerCase();
      if(seen.has(key)) continue; seen.add(key);
      out.push({label:c.t,sub:(c.b||'')+(c.c?' · '+c.c:''),q:(c.t+' '+(c.b||'')).trim()});
      if(out.length>=10) break;
    }
  }
  return Response.json({suggestions:out});
}
