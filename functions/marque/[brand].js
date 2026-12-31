// /marque/<BRAND> — SEO brand landing page (server-rendered)
import { VTREE_B64 } from '../vehicles_tree.mjs';
import { gunzipSync } from 'zlib';

let TREE=null;
function tree(){
  if(!TREE) TREE=JSON.parse(gunzipSync(Buffer.from(VTREE_B64,'base64')).toString('utf8'));
  return TREE;
}
const POPULAR=['RENAULT','DACIA','PEUGEOT','CITROËN','VOLKSWAGEN','FIAT','HYUNDAI','KIA','TOYOTA','ISUZU','SUZUKI','NISSAN','CHERY','MAHINDRA'];
const FAMS=[
  ['🛑','Freinage','Plaquettes · Disques · Étriers','plaquettes'],
  ['🧽','Filtration','Huile · Air · Carburant','filtre'],
  ['⚙️','Distribution','Kits · Courroies · Tendeurs','distribution'],
  ['🔧','Suspension','Amortisseurs · Rotules','amortisseur'],
  ['🔋','Électricité','Batteries · Alternateurs','batterie'],
  ['💨','Échappement','Silencieux · Catalyseurs','echappement'],
  ['🔩','Embrayage','Kits · Mécanismes','embrayage'],
  ['💡','Optiques','Phares · Ampoules','phare']
];
const head=`<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<style>:root{--navy:#1E3A8A;--navy-dark:#0F172A;--orange:#F59E0B}
*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#374151;background:#F3F4F6}
header{background:var(--navy-dark);color:#fff;position:sticky;top:0;z-index:100}
.topbar{max-width:1100px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:8px 14px}
.logo-wrap{display:flex;align-items:center;gap:8px;text-decoration:none;color:#fff}
.logo-wrap img{height:34px;border-radius:6px}
.brand{font-weight:800;font-size:1.05rem}.brand span{color:var(--orange)}
.topbar .spacer{flex:1}
nav{display:flex;gap:2px;flex-wrap:wrap}
nav a{color:#E5E7EB;text-decoration:none;padding:7px 10px;border-radius:6px;font-size:.88rem}
nav a:hover{background:var(--navy);color:#fff}
main{max-width:1100px;margin:0 auto;padding:18px 14px}
.crumbs{font-size:.82rem;color:#6B7280;margin-bottom:12px}
.crumbs a{color:var(--navy);text-decoration:none}
.hero{background:linear-gradient(135deg,var(--navy-dark),var(--navy));color:#fff;border-radius:14px;padding:24px 18px;margin-bottom:16px}
.hero h1{font-size:1.4rem}.hero h1 em{color:var(--orange);font-style:normal}
.hero p{opacity:.9;font-size:.9rem;margin-top:6px}
.section-title{font-size:1.15rem;color:var(--navy-dark);margin:22px 0 12px;border-bottom:3px solid var(--orange);display:inline-block;padding-bottom:4px}
.fam-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
.fam-card{background:#fff;border-radius:12px;padding:14px;box-shadow:0 2px 8px rgba(0,0,0,.06);text-decoration:none;color:var(--navy-dark)}
.fam-card .ic{font-size:1.5rem}.fam-card h3{font-size:.92rem;color:var(--navy);margin:6px 0 4px}
.fam-card p{font-size:.72rem;color:#6B7280}
.mdl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.mdl{background:#fff;border-radius:12px;padding:14px;box-shadow:0 2px 8px rgba(0,0,0,.06);display:flex;justify-content:space-between;align-items:center;gap:8px;text-decoration:none;color:var(--navy-dark)}
.mdl b{font-size:.92rem;color:var(--navy)}
.mdl small{color:#6B7280;font-size:.72rem;display:block}
.mdl .go{color:var(--orange);font-weight:800;font-size:.8rem;white-space:nowrap}
footer{background:var(--navy-dark);color:#9CA3AF;padding:24px 16px;margin-top:36px;text-align:center;font-size:.85rem}
footer a{color:var(--orange);text-decoration:none}
.wa-float{position:fixed;bottom:20px;right:20px;background:#25D366;color:#fff;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.5rem;box-shadow:0 4px 14px rgba(0,0,0,.3);text-decoration:none;z-index:99}
@media(max-width:640px){.hero h1{font-size:1.15rem}}
</style></head><body>
<header><div class="topbar">
  <a class="logo-wrap" href="/"><img src="/assets/logo_dark.jpg" alt="GAM+"><span class="brand" dir="ltr">GAM<span>+</span></span></a>
  <div class="spacer"></div>
  <nav><a href="/catalogue.html">Catalogue</a><a href="/vehicule2.html">🚗 Mon véhicule</a><a href="/familles.html">Familles</a><a href="/partenariat.html">Espace PRO</a></nav>
</div></header><main>`;
const foot=`</main><footer><strong style="color:#fff">GAM+ — Général Auto Moderne Plus</strong> · Ben Arous, Tunisie · 📞 <a href="https://wa.me/21698466656">98 466 656</a></footer>
<a class="wa-float" href="https://wa.me/21698466656">💬</a></body></html>`;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');

export async function onRequestGet({params}){
  const rawBrand=decodeURIComponent(params.brand||'');
  const brandKey=norm(rawBrand);
  const T=tree();
  const key=Object.keys(T).find(b=>norm(b)===brandKey);
  const brand=key||rawBrand.toUpperCase();
  const models=key?T[key]:null;
  if(!models){
    return new Response(head+`<div class="hero"><h1>Marque introuvable</h1><p>Voir toutes les marques sur la <a style="color:var(--orange)" href="/browse.html">liste des marques</a>.</p></div>`+foot,{status:404,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }
  const pops=POPULAR.filter(b=>b!==brand&&T[b]).map(b=>`<a class="mdl" href="/marque/${encodeURIComponent(b)}"><b>${esc(b)}</b><span class="go">Voir ›</span></a>`).join('');
  const mdlRows=Object.entries(models).map(([m,types])=>{
    const veh=encodeURIComponent(`${brand} ${m}`);
    return `<a class="mdl" href="/catalogue.html?veh=${veh}"><span><b>${esc(m)}</b><small>${types.length} type${types.length>1?'s':''} · pièces compatibles</small></span><span class="go">Voir les pièces ›</span></a>`;
  }).join('');
  const famCards=FAMS.map(([ic,t,d,q])=>`<a class="fam-card" href="/catalogue.html?q=${q}&veh=${encodeURIComponent(brand)}"><span class="ic">${ic}</span><h3>${t}</h3><p>${d}</p></a>`).join('');
  const nTypes=Object.values(models).reduce((a,x)=>a+x.length,0);
  const html=head+`
  <div class="crumbs"><a href="/">Accueil</a> › <a href="/browse.html">Marques</a> › ${esc(brand)}</div>
  <div class="hero">
    <h1>Pièces auto <em>${esc(brand)}</em> — origine &amp; adaptable</h1>
    <p>${Object.keys(models).length} modèles · ${nTypes} types référencés · vérifiés sur 2 sources · Grand Tunis 24h · Régions 48h</p>
  </div>
  <h2 class="section-title">Familles de pièces pour ${esc(brand)}</h2>
  <div class="fam-grid">${famCards}</div>
  <h2 class="section-title">Modèles ${esc(brand)} — trouvez vos pièces compatibles</h2>
  <div class="mdl-grid">${mdlRows}</div>
  <h2 class="section-title">Autres marques populaires</h2>
  <div class="mdl-grid">${pops}</div>
  `+foot;
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=86400'}});
}
