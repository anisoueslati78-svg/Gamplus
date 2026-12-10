// Cloudflare Pages Function — GAM+ catalogue browser
// /api/browse                      -> brands (name,count)
// /api/browse?brand=VALEO&page=1&q=plaquette -> refs of brand (50/page)
import { IDX_B64 } from '../catalogue_index.mjs';
import { gunzipSync } from 'zlib';

let CAT=null;
function load(){
  if(CAT) return CAT;
  try{ CAT=JSON.parse(gunzipSync(Buffer.from(IDX_B64,'base64')).toString('utf8')); }catch(e){ CAT=[]; }
  return CAT;
}
const norm=s=>(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');

export async function onRequestGet({ request }){
  const url=new URL(request.url);
  const brand=(url.searchParams.get('brand')||'').trim();
  const q=norm(url.searchParams.get('q')||'');
  const page=Math.max(1,parseInt(url.searchParams.get('page')||'1'));
  const cat=load();
  if(!cat.length) return Response.json({brands:[],items:[],total:0});
  if(!brand){
    const counts={};
    for(const c of cat){ if(c.b) counts[c.b]=(counts[c.b]||0)+1; }
    const brands=Object.entries(counts).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count);
    return Response.json({brands,items:[],total:0});
  }
  let items=cat.filter(c=>c.b===brand);
  if(q) items=items.filter(c=>c.r.includes(q)||norm(c.t).includes(q)||norm(c.o).includes(q));
  const total=items.length;
  const slice=items.slice((page-1)*50,page*50).map(c=>({r:c.r,o:c.o,t:c.t,b:c.b,s:c.s,id:c.id}));
  return Response.json({brands:[],items:slice,total,page});
}
