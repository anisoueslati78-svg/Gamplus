// Cloudflare Pages Function — full piece page data
// /api/piece?ref=XXXX
import { IDX_B64, FAMS } from '../catalogue_index.mjs';
import { gunzipSync } from 'zlib';

let CAT=null;
function load(){ if(CAT) return CAT;
  try{ CAT=JSON.parse(gunzipSync(Buffer.from(IDX_B64,'base64')).toString('utf8')); }catch(e){ CAT=[]; }
  return CAT; }
const norm=s=>(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');

export async function onRequestGet({ request }){
  const url=new URL(request.url);
  const q=(url.searchParams.get('ref')||'').trim();
  const nq=norm(q);
  const cat=load();
  const hit=cat.find(c=>c.r===nq) || cat.find(c=>norm(c.o)===nq) || cat.find(c=>norm(c.e)===nq);
  if(!hit) return Response.json({hit:null,matches:[],equivalences:[]});
  // equivalences: same category, different brand — stock first (adaptable/offre cross-view)
  let eq=[];
  if(hit.c) eq=cat.filter(c=>c.c===hit.c && c.r!==hit.r && c.b!==hit.b);
  eq.sort((a,b)=>(b.s?1:0)-(a.s?1:0)||(b.p?1:0)-(a.p?1:0));
  eq=eq.slice(0,12).map(c=>{
  const B=(c.b||'').toUpperCase();
  const origin=(B.includes('OEM')||B.includes('ORIGINE'))?'origine':'adaptable';
  return {r:c.o||c.r,nref:c.r,t:c.t,b:c.b,p:c.p||null,s:!!c.s,u:c.u||'',c:c.c||'',origin};
});
  // image: karhabtii uploads by id
  const img=hit.id?('https://karhabtii.tn/uploads/piecesautos/'+hit.id+'.jpg'):'';
  const famCount=hit.c?cat.filter(c=>c.c===hit.c).length:0;
  return Response.json({
    famCount,
    hit:{ref:hit.o||hit.r,nref:hit.r,oem:hit.e||null,t:hit.t,b:hit.b,p:hit.p||null,s:!!hit.s,
         c:hit.c||'',v:hit.v||'',g:hit.g||null,img, u:hit.u||(hit.id?'https://karhabtii.tn/products/'+hit.id:'')},
    equivalences:eq
  });
}
