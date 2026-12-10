// Cloudflare Pages Function — family browsing for SEO pages
// /api/family?q=plaquette&page=1
import { IDX_B64 } from '../catalogue_index.mjs';
import { gunzipSync } from 'zlib';

let CAT=null;
function load(){ if(CAT) return CAT;
  try{ CAT=JSON.parse(gunzipSync(Buffer.from(IDX_B64,'base64')).toString('utf8')); }catch(e){ CAT=[]; }
  return CAT; }
const norm=s=>(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');

export async function onRequestGet({ request }){
  const url=new URL(request.url);
  const q=(url.searchParams.get('q')||'').trim().toLowerCase();
  const page=Math.max(1,parseInt(url.searchParams.get('page')||'1'));
  const cat=load();
  if(!q) return Response.json({items:[],total:0});
  const nq=norm(q);
  let items=cat.filter(c=>norm(c.t).includes(nq)||norm(c.o).includes(nq));
  const total=items.length;
  const slice=items.slice((page-1)*50,page*50).map(c=>({r:c.r,o:c.o,t:c.t,b:c.b,s:!!c.s,id:c.id}));
  return Response.json({items:slice,total,page,q});
}
