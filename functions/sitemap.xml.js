// /sitemap.xml — main pages + brand pages + family categories + priced pieces
import { IDX_B64 } from './catalogue_index.mjs';
import { VTREE_B64 } from './vehicles_tree.mjs';
import { gunzipSync } from 'zlib';
const PAGES=['','catalogue.html','familles.html','asiatiques.html','vehicule2.html','recherche.html','browse.html','apropos.html','contact.html','partenariat.html','offres.html'];
export async function onRequestGet(){
  const B='https://gamplus.pages.dev/';
  let urls=PAGES.map(p=>`<url><loc>${B}${p}</loc></url>`);
  try{
    // brand landing pages (/marque/<BRAND>) — all brands in the tree
    const T=JSON.parse(gunzipSync(Buffer.from(VTREE_B64,'base64')).toString('utf8'));
    for(const b of Object.keys(T))
      urls.push(`<url><loc>${B}marque/${encodeURIComponent(b)}</loc></url>`);
    const cat=JSON.parse(gunzipSync(Buffer.from(IDX_B64,'base64')).toString('utf8'));
    const fams=new Set();
    for(const c of cat){ if(c.c) fams.add(c.c); if(c.p&&c.r&&c.t&&fams.size&&c.p<=900) break; }
    for(const f of [...fams].slice(0,500))
      urls.push(`<url><loc>${B}familles.html?cat=${encodeURIComponent(f)}</loc></url>`);
    const priced=cat.filter(c=>c.p&&c.p>=8&&c.p<=900&&c.r&&c.t).slice(0,2000);
    for(const c of priced)
      urls.push(`<url><loc>${B}piece.html?ref=${encodeURIComponent(c.r)}</loc><lastmod>2026-12-08</lastmod></url>`);
  }catch(e){}
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
    {headers:{'Content-Type':'application/xml'}});
}
