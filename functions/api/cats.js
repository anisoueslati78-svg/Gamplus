// Cloudflare Pages Function — category tree + category listing
// /api/cats                       -> {familles:{fam:{cat:count}}}
// /api/cats?cat=plaquette&page=1  -> refs of exact category
import { IDX_B64 } from '../catalogue_index.mjs';
import { CATS_B64 } from '../cats_tree.mjs';
import { gunzipSync } from 'zlib';
import { loadCatalogueKV } from './catalogue_kv.mjs';

let CAT=null, TREE=null;
async function load(env){
  const kv = await loadCatalogueKV(env);
  if (kv) return kv;
  if(CAT) return CAT;
  try{ CAT=JSON.parse(gunzipSync(Buffer.from(IDX_B64, 'base64')).toString('utf8')); }catch(e){ CAT=[]; }
  return CAT;
}
function tree(){ if(TREE) return TREE;
  try{ TREE=JSON.parse(gunzipSync(Buffer.from(CATS_B64, 'base64')).toString('utf8')); }catch(e){ TREE={}; }
  return TREE; }

export async function onRequestGet({ request, env }){
  const url=new URL(request.url);
  const cat=(url.searchParams.get('cat')||'').trim();
  const page=Math.max(1,parseInt(url.searchParams.get('page')||'1'));
  if(!cat) return Response.json({familles:tree()});
  const items=(await load(env)).filter(c=>c.c===cat);
  const slice=items.slice((page-1)*50,page*50).map(c=>({r:c.r,o:c.o,t:c.t,b:c.b,s:!!c.s,id:c.id}));
  return Response.json({items:slice,total:items.length,page,cat});
}
