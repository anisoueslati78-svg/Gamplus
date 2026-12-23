/* GAM+ site — i18n + catalogue + cart + search */
const WA = "https://wa.me/21698466656";

/* ---- product data (verified refs; prices shown as public indicative) ---- */
const PRODUCTS = [
 {id:1, fam:"Freinage", fr:"Plaquettes de frein avant", en:"Front brake pads", ar:"فحمات الفرامل الأمامية", oem:"1610489680", eq:"1682206780 · Valeo 301464A · TRW GDB2025 · ATE 13.0460-7202.2", veh:"Peugeot 208 I 1.2 VTi 82ch (2013-2019)", price:null, note:"Prix sur demande — mise à jour bientôt"},
 {id:2, fam:"Filtration", fr:"Filtre à huile", en:"Oil filter", ar:"فلتر الزيت", oem:"152089599R", eq:"152085488R · Bosch F 026 407 176 · Purflux LS946", veh:"Renault Clio 4 / Captur / Sandero 1.5 dCi (K9K)", price:null, note:"Prix sur demande — mise à jour bientôt"},
 {id:3, fam:"Distribution", fr:"Kit de distribution", en:"Timing belt kit", ar:"طقم توقيت المحرك", oem:"130C14613R", eq:"Gates KTB886 · Bosch 1 987 946 705 · SKF VKMA 06136", veh:"Renault Clio 4 1.5 dCi (K9K 612/626)", price:null, note:"Prix sur demande — mise à jour bientôt"},
 {id:4, fam:"Freinage", fr:"Plaquettes de frein avant", en:"Front brake pads", ar:"فحمات الفرامل الأمامية", oem:"8-97947-571-0", eq:"8-98079-104-0 · Bosch 0 986 460 070 · Jurid 573467J · Remsa 1407.00", veh:"Isuzu D-Max 2.5 163ch TFS86 (2012-2019)", price:null, note:"Prix sur demande — mise à jour bientôt"}
];

/* ---- i18n ---- */
const I18N = {
 fr:{nav_home:"Accueil",nav_catalogue:"Catalogue",nav_about:"Qui sommes-nous",nav_pro:"Espace PRO",nav_contact:"Contact",
 findus_title:"Nous trouver",shop_addr:"📍 Rue de France, Ben Arous — GAM+",shop_hours:"Lun–Sam : 08:00–18:00 · Dim : Fermé",shop_dir:"🧭 Itinéraire",open_now:"🟢 Ouvert maintenant",closed_now:"🔴 Fermé actuellement",
 hero_title:"La bonne référence du premier coup — <em>au meilleur prix disponible</em>",
 hero_sub:"GAM+ — Général Auto Moderne Plus : pièces de rechange origine & adaptable, comparées entre nos fournisseurs partenaires. Livraison Grand Tunis 24h · Régions 48h.",
 tab_oem:"Réf. OEM",tab_model:"Modèle",tab_matricule:"Matricule / Carte grise",tab_vin:"VIN",
 search_ph:"Ex : 1610489680 ou plaquettes…",search_btn:"Rechercher",
 search_hint_oem:"Réf. constructeur ou équipementier (ex. 1610489680, Valeo 301464A)",
 search_hint_model:"Ex : Clio 4, 208, D-Max…",search_hint_matricule:"Entrez votre matricule OU envoyez la photo de la carte grise sur WhatsApp — on vous répond avec la référence exacte.",
 search_hint_vin:"17 caractères (ex. VF1RFB0056XXXXXXX)",
 featured:"Pièces sélectionnées",see_all:"Voir tout le catalogue",principles_title:"Nos principes",
 p1_t:"Précision de la référence",p1_d:"Chaque référence est vérifiée sur 2 sources indépendantes avant sa mise en ligne.",
 p2_t:"Transparence des prix",p2_d:"Le prix affiché = le meilleur prix disponible chez nos fournisseurs + notre marge. Rien de caché.",
 p3_t:"Rapidité 24h/48h",p3_d:"Grand Tunis en 24h, régions en 48h, confirmation WhatsApp avant expédition.",
 p4_t:"Honnêteté commerciale",p4_d:"L'équité est le fondement de notre entreprise : pas de pièce douteuse, pas de promesse non tenue.",
 partner_t:"🤝 Partenariat — la porte est ouverte",
 partner_d:"Mécaniciens, magasins de pièces, garages, fournisseurs : vous voulez grandir avec nous ? Notre espace PRO (prix de gros) et nos contrats de partenariat vous attendent.",
 partner_cta:"Découvrir le partenariat",cart:"Panier",order_wa:"Commander via WhatsApp",
 cod_note:"Paiement à la livraison (COD) — confirmation par téléphone avant expédition.",
 nav_familles:"Familles",nav_asiatiques:"Asiatiques",compat_t:"Assurez la compatibilité des pièces",compat_d:"en identifiant votre véhicule.",cta_ident:"Identifier mon véhicule",add:"Ajouter au panier",ask_wa:"Demander sur WhatsApp",empty_cart:"Votre panier est vide.",
 total:"Total",results:"Résultats",no_results:"Aucun résultat — envoyez votre demande sur WhatsApp, on la trouve pour vous.",
 more:"Plus de détails",catalogue_title:"Catalogue des pièces",matricule_btn:"Envoyer la photo sur WhatsApp",
 vin_wa:"Envoyer le VIN sur WhatsApp",matricule_wa:"Envoyer le matricule sur WhatsApp",nav_search:"Recherche avancée",gate_title:"Identifiez votre véhicule — la bonne référence du premier coup",gate_sub:"Pièces auto origine & adaptable, vérifiées sur 2 sources. Grand Tunis 24h · Régions 48h.",cta_veh:"Mon véhicule",cta_veh_sub:"سيارتي — باللائحة أو باللوحة",cta_fam:"Par famille de pièce",cta_fam_sub:"حسب عائلة القطعة",trust_ver:"✅ 4 264 réf. vérifiées ×2 sources · 171 249 en catalogue",trust_ship:"🚚 Grand Tunis 24h · Régions 48h",trust_wa:"💬 Réponse WhatsApp rapide",addr:"Ben Arous, Tunisie — siège en cours d'ouverture",},
 ar:{nav_home:"الرئيسية",nav_catalogue:"الكتالوغ",nav_about:"من نحن",nav_pro:"فضاء المهنيين",nav_contact:"اتصل بنا",
 findus_title:"موقعنا",shop_addr:"📍 شارع فرنسا، بن عروس — GAM+",shop_hours:"الاثنين–السبت: 08:00–18:00 · الأحد: مغلق",shop_dir:"🧭 الاتجاهات",open_now:"🟢 مفتوح الآن",closed_now:"🔴 مغلق الآن",
 hero_title:"المرجع الصحيح من المرة الأولى — <em>بأرخص سعر متوفر</em>",
 hero_sub:"GAM+ — قطع غيار أصلية ومعتمدة، مُقارنة بين موردينا. التوصيل: تونس الكبرى 24 ساعة · الولايات 48 ساعة.",
 tab_oem:"مرجع OEM",tab_model:"الموديل",tab_matricule:"رقم اللوحة / البطاقة الرمادية",tab_vin:"رقم الهيكل VIN",
 search_ph:"مثال: 1610489680 أو plaquettes…",search_btn:"بحث",
 search_hint_oem:"مرجع المصنع أو المُكوِّن (مثال: 1610489680، Valeo 301464A)",
 search_hint_model:"مثال: Clio 4، 208، D-Max…",search_hint_matricule:"أدخل رقم لوحتك أو أرسل صورة البطاقة الرمادية على واتساب — نجيبك بالمرجع الدقيق.",
 search_hint_vin:"17 حرفًا",featured:"قطع مختارة",see_all:"عرض كل الكتالوغ",principles_title:"مبادئنا",
 p1_t:"دقة المرجع",p1_d:"كل مرجع يُتحقق منه من مصدرين مستقلين قبل نشره.",
 p2_t:"شفافية الأسعار",p2_d:"السعر المعروض = أرخص سعر متوفر عند موردينا + هامشنا. لا شيء مخفي.",
 p3_t:"السرعة 24/48 ساعة",p3_d:"تونس الكبرى 24 ساعة، الولايات 48 ساعة، تأكيد واتساب قبل الشحن.",
 p4_t:"صدق التجارة",p4_d:"العدل أساس عملنا: لا قطعة مشكوك فيها، ولا وعد لا نفي به.",
 partner_t:"🤝 الشراكة — الباب مفتوح",
 partner_d:"ميكانيكيون، محلات قطع، مرآبات، موردون: تريدون أن تكبروا معنا؟ فضاء PRO بأسعار الجملة وعقود الشراكة بانتظاركم.",
 partner_cta:"اكتشف الشراكة",cart:"السلة",order_wa:"اطلب عبر واتساب",
 cod_note:"الدفع عند الاستلام — تأكيد هاتفي قبل الشحن.",
 nav_familles:"العائلات",nav_asiatiques:"الآسيوية",compat_t:"اضمن توافق القطع",compat_d:"بتحديد سيارتك.",cta_ident:"حدّد سيارتي",add:"أضف إلى السلة",ask_wa:"اطلب عبر واتساب",empty_cart:"سلتك فارغة.",
 total:"المجموع",results:"النتائج",no_results:"لا نتائج — أرسل طلبك على واتساب وسنجده لك.",
 more:"تفاصيل أكثر",catalogue_title:"كتالوغ القطع",matricule_btn:"أرسل الصورة على واتساب",
 vin_wa:"أرسل رقم الهيكل على واتساب",matricule_wa:"أرسل رقم اللوحة على واتساب",nav_search:"البحث المتقدم",gate_title:"حدّد سيارتك — المرجع الصحيح من المرة الأولى",gate_sub:"قطع غيار أصلية ومعتمدة، مُتحققة من مصدرين. تونس الكبرى 24 ساعة · الولايات 48 ساعة.",cta_veh:"سيارتي",cta_veh_sub:"بالبطاقة الرمادية أو باللوحة",cta_fam:"حسب عائلة القطعة",cta_fam_sub:"تصفح العائلات الكبرى",trust_ver:"✅ \u20664 264\u2069 مرجعًا مُتحقَّقًا من مصدرين · \u2066171 249\u2069 في الكتالوغ",trust_ship:"🚚 تونس الكبرى \u206624\u2069 ساعة · الولايات \u206648\u2069 ساعة",trust_wa:"💬 رد سريع على واتساب",addr:"بن عروس، تونس — المقر قيد الافتتاح",},
 en:{nav_home:"Home",nav_catalogue:"Catalogue",nav_about:"About us",nav_pro:"PRO area",nav_contact:"Contact",
 findus_title:"Find us",shop_addr:"📍 Rue de France, Ben Arous — GAM+",shop_hours:"Mon–Sat: 08:00–18:00 · Sun: Closed",shop_dir:"🧭 Directions",open_now:"🟢 Open now",closed_now:"🔴 Closed now",
 hero_title:"The right reference the first time — <em>at the best available price</em>",
 hero_sub:"GAM+ — original & aftermarket spare parts, compared across our partner suppliers. Delivery: Grand Tunis 24h · Regions 48h.",
 tab_oem:"OEM ref.",tab_model:"Model",tab_matricule:"Plate / Gray card",tab_vin:"VIN",
 search_ph:"e.g. 1610489680 or plaquettes…",search_btn:"Search",
 search_hint_oem:"Manufacturer or OEM reference (e.g. 1610489680, Valeo 301464A)",
 search_hint_model:"e.g. Clio 4, 208, D-Max…",search_hint_matricule:"Enter your plate number OR send the gray card photo on WhatsApp — we reply with the exact reference.",
 search_hint_vin:"17 characters",featured:"Selected parts",see_all:"See full catalogue",principles_title:"Our principles",
 p1_t:"Reference accuracy",p1_d:"Every reference is verified on 2 independent sources before publication.",
 p2_t:"Price transparency",p2_d:"Displayed price = best available supplier price + our margin. Nothing hidden.",
 p3_t:"Speed 24h/48h",p3_d:"Grand Tunis 24h, regions 48h, WhatsApp confirmation before shipping.",
 p4_t:"Business honesty",p4_d:"Fairness is the foundation of our company: no doubtful part, no broken promise.",
 partner_t:"🤝 Partnership — the door is open",
 partner_d:"Mechanics, parts shops, garages, suppliers: want to grow with us? Our PRO area (wholesale prices) and partnership contracts await you.",
 partner_cta:"Discover the partnership",cart:"Cart",order_wa:"Order via WhatsApp",
 cod_note:"Cash on delivery (COD) — phone confirmation before shipping.",
 nav_familles:"Families",nav_asiatiques:"Asian vehicles",compat_t:"Ensure parts compatibility",compat_d:"by identifying your vehicle.",cta_ident:"Identify my vehicle",add:"Add to cart",ask_wa:"Ask on WhatsApp",empty_cart:"Your cart is empty.",
 total:"Total",results:"Results",no_results:"No result — send your request on WhatsApp, we'll find it for you.",
 more:"More details",catalogue_title:"Parts catalogue",matricule_btn:"Send the photo on WhatsApp",
 vin_wa:"Send the VIN on WhatsApp",matricule_wa:"Send the plate number on WhatsApp",nav_search:"Advanced search",gate_title:"Identify your vehicle \u2014 the right reference the first time",gate_sub:"Original & aftermarket parts, verified on 2 sources. Grand Tunis 24h \u00b7 Regions 48h.",cta_veh:"My vehicle",cta_veh_sub:"By registration card or plate",cta_fam:"By part family",cta_fam_sub:"Browse the main families",trust_ver:"\u2705 4,264 refs verified \u00d72 sources \u00b7 171,249 in catalogue",trust_ship:"\ud83d\ude9a Grand Tunis 24h \u00b7 Regions 48h",trust_wa:"\ud83d\udcac Fast WhatsApp reply",addr:"Ben Arous, Tunisia — opening address not yet published"}
};
let LANG = localStorage.getItem('gamplus_lang') || 'fr';
let PAGE_MAP = null;
/* FUNNEL DISABLED 2026-12-25: full vehicle-identification funnel is off for now.
   Re-enable only after site/hierarchy/database work, via GP_FUNNEL_ENABLED. */
const GP_FUNNEL_ENABLED = false;

function t(k){return (I18N[LANG] && I18N[LANG][k]) || I18N.fr[k] || k}
function setLang(l){LANG=l;localStorage.setItem('gamplus_lang',l);applyI18n()}
function applyI18n(){
  document.documentElement.lang = LANG;
  document.documentElement.dir = (LANG==='ar') ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const k=el.dataset.i18n;
    const pm=PAGE_MAP&&PAGE_MAP[k];
    el.innerHTML=(pm&&((LANG==='ar'&&pm.ar)||pm.fr))||t(k);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{
      const k=el.dataset.i18nPh;
      const pm=PAGE_MAP&&PAGE_MAP[k];
      el.placeholder=(pm&&((LANG==='ar'&&pm.ar)||pm.fr))||t(k);
    });
  document.querySelectorAll('.lang-sel button').forEach(b=>b.classList.remove('active'));
  const btn=document.getElementById('l-'+LANG); if(btn)btn.classList.add('active');
  const tabs=document.getElementById('search-tabs'); if(tabs) switchHint(tabs.querySelector('.active')?.dataset.tab||'oem');
  if(document.getElementById('products')) loadProducts('products');
}
function initI18n(){applyI18n()}

/* ---- search ---- */
function norm(s){return (s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-\s.\u066c]/g,'')}
function productMatches(p,f){
  const hay=norm([p.fr,p.en,p.ar,p.oem,p.veh,p.fam,p.eq||''].join(' '));
  const toks=norm(f).split(' ').filter(Boolean);
  return toks.every(t=>hay.includes(t));
}
function switchHint(tab){
  const h=document.getElementById('search-hint'); if(!h)return;
  const map={oem:'search_hint_oem',model:'search_hint_model',matricule:'search_hint_matricule',vin:'search_hint_vin'};
  h.innerHTML=t(map[tab]||'search_hint_oem');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#search-tabs button'); if(!b)return;
  document.querySelectorAll('#search-tabs button').forEach(x=>x.classList.remove('active'));
  b.classList.add('active'); switchHint(b.dataset.tab);
});
function doSearch(e){
  e.preventDefault();
  const tab=document.querySelector('#search-tabs .active')?.dataset.tab||'oem';
  const q=(document.getElementById('search-input').value||'').trim();
  if(!q)return false;
  if(tab==='oem'||tab==='model'){
    const url='catalogue.html?q='+encodeURIComponent(q)+'&mode='+tab;
    window.location.href=url;
  } else if(tab==='matricule'){
    window.open(WA+'?text='+encodeURIComponent('Bonjour GAM+, matricule : '+q+' — je cherche la pièce exacte. السلام عليكم، رقم اللوحة: '+q),"_blank");
  } else {
    window.open(WA+'?text='+encodeURIComponent('Bonjour GAM+, VIN : '+q+' — référence exacte svp.'),"_blank");
  }
  return false;
}

/* ---- products ---- */
function cardHTML(p){
  const name = LANG==='en' ? (p.fr+' / '+p.en) : p.fr;
  const veh = p.veh;
  const price = p.price ? p.price+' TND' : '<small>'+p.note+'</small>';
  const detail=encodeURIComponent('Bonjour GAM+, je demande : '+p.fr+' ('+p.en+') — réf. '+p.oem+' pour '+veh);
  return `<div class="card" data-search="${(p.fr+' '+p.en+' '+p.oem+' '+p.veh+' '+p.fam+' '+p.ar).toLowerCase()}">
    <span class="fam">${p.fam}</span>
    <h3>${name}</h3>
    <span class="badge">✓ 2 sources vérifiées</span>
    <span class="ref">OEM : ${p.oem}</span>
    <span class="veh">🚗 ${veh}</span>
    <span class="price">${price}</span>
    <div class="actions">
      <button class="btn btn-add" onclick="addToCart(${p.id})">${t('add')}</button>
      <a class="btn btn-wa" target="_blank" href="${WA}?text=${detail}">${t('ask_wa')}</a>
    </div>
  </div>`;
}
function liveCardHTML(r){
  const P=new URLSearchParams(location.search);
  const cardVeh=P.get('veh')||'';
  const cardEmb=P.get('embed')==='1'?'&embed=1':'';
  const RF0=r.ref||r.reference||'';
  const av=(window.gpAvail||{})[RF0];
  let price=r.price&&!isNaN(parseFloat(r.price))?parseFloat(r.price)+' TND':'<small>Prix sur demande</small>';
  let stock=r.inStock?'<span class="badge">✓ Disponible</span>':'<span class="badge">Sur commande</span>';
  let action='';
  if(av&&av.tier==='local'){ stock='<span class="badge badge-avail-local">🟢 متوفر — تسليم 24h · Disponible — livraison 24h</span>'; action='buy'; }
  else if(av&&av.tier==='supplier'){ stock='<span class="badge badge-avail-supplier">🟡 طلب الآن — تأكيد المورد خلال 24–48h، التسليم 48–72h · Sur commande — confirmation fournisseur sous 24–48h</span>'; price=(r.price&&!isNaN(parseFloat(r.price)))?parseFloat(r.price)+' TND':'<small>Prix sur demande</small>'; action='order'; }
  else if(av&&av.tier==='ask'){ stock='<span class="badge">Prix sur demande</span>'; price='<small>Prix sur demande</small>'; action=''; }
  let veh='';
  try{ veh=localStorage.getItem('gamplus_veh')||''; }catch(e){}
  const compat = (GP_FUNNEL_ENABLED && !veh) ? '<a class="badge badge-compat" href="javascript:void(0)" onclick="gpVehModal()" title="Identifiez votre véhicule">⚠ Compatibilité à confirmer</a>' : '';
  const waNote=(action==='order')?' ملاحظة: المورد لم يؤكد بعد — Note : fournisseur pas encore confirmé.':'';
  const detail=encodeURIComponent('Bonjour GAM+, je demande : '+r.title+' — réf. '+(r.ref||r.reference||'—')+(r.brand?' ('+r.brand+')':'')+(waNote?waNote.trim()+' ':'')+'. Url : '+(r.url||''));
  const BR=(r.brand||'').toUpperCase();
  const RF=r.ref||r.reference||'';
  const buyBtn=(action==='buy')?`<a class="btn btn-add" onclick="addToCartRef('${esc(RF0)}','${esc(r.title)}','${esc(r.brand)}',${r.priceNum||0},'${esc(String(r.vehicles||'').slice(0,60))}')">🛒 Panier</a>`:'';
  const orderBtn=(action==='order')?`<a class="btn btn-add" onclick="gpOrderConfirm('${esc(RF0)}','${esc(r.title)}','${esc(r.brand)}')">📋 Commander — تأكيد المورد</a>`:'';
  return `<div class="card gp-card" data-ref="${esc(RF0)}">
    <span class="fam">${r.source||'live'}</span>
    ${BR||RF?`<div class="brandline">${BR?BR:'GAM+'}${RF?` <span class="refbig">- ref. ${RF}</span>`:''}</div>`:''}
    <h3>${r.title}</h3>
    ${stock}
    ${compat}
    <span class="price">${price}</span>
    <div class="actions">
      <a class="btn" href="piece.html?ref=${encodeURIComponent(r.ref||r.reference||'')}${cardVeh?'&veh='+encodeURIComponent(cardVeh):''}${cardEmb}">Voir</a>
      ${buyBtn}${orderBtn}
      <a class="btn btn-wa" target="_blank" href="${WA}?text=${detail}">${t('ask_wa')}</a>
    </div>
  </div>`;
}
function gpOrderConfirm(ref,title,brand){
  gpEvt(ref,'order_click',{});
  const msg='Bonjour GAM+, طلب مع تأكيد المورد — Commande avec confirmation fournisseur : '+title+' — réf. '+ref+(brand?' ('+brand+')':'')+'. نأكد من المورد خلال 24–48 ساعة ثم نتواصل معك. Le fournisseur sera confirmé sous 24–48h puis nous vous contactons.';
  window.open(WA+'?text='+encodeURIComponent(msg),'_blank');
}
function fetchLive(filter,el){
  const P=new URLSearchParams(location.search);
  const veh=P.get('veh')||'';
  const cat=P.get('cat')||'';
  // when browsing inside a famille (cat present), the veh+cat call is authoritative — no generic live fetch
  if(cat)return;
  Promise.all([fetch('/api/search?q='+encodeURIComponent(filter)+'&mode=ref'+(veh?'&veh='+encodeURIComponent(veh):'')).then(r=>r.json()),(window.gpAvailReady||Promise.resolve())])
    .then(([d])=>{
      const res=(d.results||[]).slice(0,24);
      if(res.length){
        el.innerHTML='<div class="empty-state"><b>'+res.length+' résultat(s) en direct de nos sources — demande sur WhatsApp pour commander :</b></div>'+res.map(liveCardHTML).join('');
      }
    }).catch(()=>{});
}
function loadProducts(containerId,filter){
  const el=document.getElementById(containerId); if(!el)return;
  let list=PRODUCTS;
  if(filter) list=PRODUCTS.filter(p=>productMatches(p,filter));
  if(filter) fetchLive(filter,el); // live refs always: static demo cards never short-circuit the real catalogue
  if(!list.length && filter){
    const ask=WA+'?text='+encodeURIComponent('Bonjour GAM+, je cherche : '+filter+' — référence et prix svp. السلام عليكم، نبحث على: '+filter+' — المرجع والسعر من فضلكم.');
    el.innerHTML='<div class="empty-state">'+t('no_results')+'<br><small>'+escHtml(filter)+'</small><br><a class="btn btn-wa" style="margin-top:10px" target="_blank" href="'+ask+'">'+t('ask_wa')+'</a></div>';
    fetchLive(filter,el);
    return;
  }
  el.innerHTML = list.length ? '<div class="empty-state"><b>★ Quelques références de notre catalogue — prix sur demande sur WhatsApp</b></div>'+list.map(cardHTML).join('') : '<div class="empty-state">'+t('no_results')+'<br><a class="btn btn-wa" style="margin-top:10px" target="_blank" href="'+WA+'">WhatsApp</a></div>';
}

/* ---- cart ---- */
function getCart(){try{return JSON.parse(localStorage.getItem('gamplus_cart')||'[]')}catch(e){return[]}}
function saveCart(c){localStorage.setItem('gamplus_cart',JSON.stringify(c));renderCartBadge()}
function addToCart(id){const c=getCart();if(!c.includes(id))c.push(id);saveCart(c);openCart()}
function addToCartRef(ref,title,brand,price,veh){
  const c=getCart().filter(x=>typeof x==='object');
  if(c.some(x=>x.ref===ref)) {openCart();return}
  c.push({ref,title,brand:brand||'',price:price||null,veh:veh||''});
  saveCart(c); openCart();
}
function removeFromCart(id){
  const c=getCart().filter(x=>(typeof x==='object'?x.ref:x)!==id);
  saveCart(c);renderCartItems();
}
function renderCartBadge(){const el=document.getElementById('cart-count');if(el)el.textContent=getCart().length}

/* ===== shared cart drawer — injected on every page ===== */
function ensureCartDrawer(){
  if(document.getElementById('cart-drawer'))return;
  const d=document.createElement('div');
  d.id='cart-drawer';
  d.innerHTML='<div class="cart-head"><h3><span data-i18n="cart">Panier</span><button onclick="closeCart()">\u2715</button></h3><div id="cart-items"></div><button onclick="checkoutWhatsApp()" data-i18n="order_wa">Commander via WhatsApp</button></div>';
  document.body.appendChild(d);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ensureCartDrawer);else ensureCartDrawer();

function openCart(){ensureCartDrawer();document.getElementById('cart-drawer').classList.add('open');renderCartItems()}
function closeCart(){document.getElementById('cart-drawer').classList.remove('open')}
function fmtPrice(v){return new Intl.NumberFormat('fr-TN',{minimumFractionDigits:3,maximumFractionDigits:3}).format(v)+' TND'}
function esc(s){return String(s||'').replace(/'/g,"\\'").replace(/"/g,'&quot;')}
function escHtml(s){return String(s||'').replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function renderCartItems(){
  const box=document.getElementById('cart-items');if(!box)return;
  const c=getCart();
  if(!c.length){box.innerHTML='<div class="empty-state">'+t('empty_cart')+'</div>';document.getElementById('cart-total').textContent='';return}
  let total=0;
  box.innerHTML=c.map(x=>{
    if(typeof x==='object'){
      if(x.price)total+=x.price;
      return `<div class="cart-item"><div><strong>${x.title}</strong><br><small>${x.brand} · réf. ${x.ref}${x.veh?' · '+x.veh:''}</small></div><button onclick="removeFromCart('${esc(x.ref)}')">✕</button></div>`;
    }
    const p=PRODUCTS.find(y=>y.id===x); if(!p)return '';
    return `<div class="cart-item"><div><strong>${p.fr}</strong><br><small>${p.oem} · ${p.veh}</small></div><button onclick="removeFromCart(${p.id})">✕</button></div>`;
  }).join('');
  document.getElementById('cart-total').textContent = t('total')+' : '+c.length+' article(s)'+(total?' — '+fmtPrice(total)+' (indicatif)':'');
}
function checkoutWhatsApp(){
  const c=getCart();
  if(!c.length)return;
  const name=document.getElementById('cust-name')?.value||'';
  const veh=document.getElementById('cust-veh')?.value||'';
  let total=0;
  const lines=c.map(x=>{
    if(typeof x==='object'){ if(x.price)total+=x.price; return '• '+x.title+' — marque '+(x.brand||'?')+' — réf. '+x.ref+(x.price?' ('+fmtPrice(x.price)+' indicatif)':''); }
    const p=PRODUCTS.find(y=>y.id===x); return p?'• '+p.fr+' — réf. '+p.oem:'';
  }).filter(Boolean).join('\n');
  const msg='🛒 Commande GAM+\n'+(name?'Nom : '+name+'\n':'')+(veh?'Véhicule : '+veh+'\n':'')+lines+(total?'\nTotal indicatif : '+fmtPrice(total):'')+'\n— Paiement à la livraison (COD)\n— Prix confirmés avant facturation';
  window.open(WA+'?text='+encodeURIComponent(msg),'_blank');
}
/* ===== vehicule bar + compatibility card (Oscaro-style) — injecté global ===== */
(function(){
  // veh-bar injection removed — replaced by timed reminder banner (gp-remind)
})();

/* ===== CREAM MESSAGE (restored): small cream card at top of browse pages ===== */
(function(){
  if(!GP_FUNNEL_ENABLED) return;
  const isBrowse = /moyennes|famille|catalogue|piece|recherche/.test(location.pathname) && !/grandes-veh|moyennes-veh/.test(location.pathname);
  if(!isBrowse) return;
  const hasVeh = () => { try { return !!localStorage.getItem('gamplus_veh'); } catch(e){ return true; } };
  let el=null, timer=null;
  function build(){
    if(el) return;
    el=document.createElement('div');
    el.id='veh-nudge';
    el.style.cssText='position:relative;background:#FEF3C7;border-radius:12px;margin:12px;padding:14px;display:flex;gap:12px;align-items:center;font-family:inherit';
    el.innerHTML='<div style="font-size:1.6rem">🚗</div>'+
      '<div style="flex:1;font-size:.85rem;color:#1F2937;line-height:1.4">Assurez la compatibilit\u00e9 des pi\u00e8ces en identifiant votre v\u00e9hicule.</div>'+
      '<button id="veh-nudge-x" aria-label="Fermer" style="background:none;border:none;font-size:.9rem;width:24px;height:24px;display:grid;place-items:center;color:#92400E;cursor:pointer;padding:0;line-height:1">\u2715</button>'+
            '<a href="javascript:void(0)" onclick="gpStartVehiclePage()" style="position:absolute;left:88px;bottom:10px;background:#1E3A8A;color:#fff;border-radius:8px;padding:7px 14px;font-size:.8rem;font-weight:700;text-decoration:none">Identifier mon vehicule</a>';
    el.style.paddingBottom='38px';
    document.body.insertBefore(el, document.body.firstChild);
    el.querySelector('#veh-nudge-x').onclick=()=>{ el.style.display='none'; };
  }
  function maybe(){ build(); el.style.display='flex'; }
  maybe();
  timer=setInterval(maybe, 60000);
})();

function gpStartVehiclePage(){
  const box=document.getElementById('veh-nudge');
  if(!box || document.getElementById('veh-inline')) return;
  const trigger=box.querySelector('a[onclick*="gpStartVehiclePage"]');
  if(trigger) trigger.style.display='none';
  const wrap=document.createElement('div');
  wrap.id='veh-inline';
  wrap.style.cssText='flex:1 1 100%;margin-top:10px;min-width:0';
  const iframe=document.createElement('iframe');
  iframe.src='vehicule2.html?embed=1';
  iframe.style.cssText='width:100%;height:520px;border:1px solid #cbd5e1;border-radius:10px;background:#fff';
  iframe.title='اختيار السيارة';
  const close=document.createElement('button');
  close.type='button';
  close.textContent='إغلاق اختيار السيارة';
  close.style.cssText='margin-top:6px;padding:8px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;cursor:pointer;font:inherit';
  close.onclick=function(){
    wrap.remove();
    if(trigger) trigger.style.display='';
  };
  wrap.appendChild(iframe);
  wrap.appendChild(close);
  box.appendChild(wrap);
  box.style.flexWrap='wrap';
  box.style.alignItems='flex-start';
}
/* VEHICLE NUDGE removed — replaced by TIMED OVERLAY (10s / 60s / 10min) */


/* ===== VEHICLE MODAL (two-tab identification, overlay on any page) ===== */



/* Homepage visit = new visit: reset reminder state */
(function(){
  if(/index\.html$|\/$/.test(location.pathname)){
    try{ sessionStorage.setItem('gp_remind_closes','0'); }catch(e){}
  }
})();

/* ===== TIMED OVERLAY: full vehicle page after 10s; close#1 -> 60s, close#2+ -> 10min ===== */
(function(){
  if(!GP_FUNNEL_ENABLED) return;
  const onHome=/index\.html$|\/$/.test(location.pathname);
  const onVehiclePath=/\/(vehicule2|vehicule|grandes-veh|moyennes-veh|familles-veh)(?:\.html)?\/?$/.test(location.pathname);
  const embedMode=new URLSearchParams(location.search).get('embed')==='1';
  if(onHome||onVehiclePath||embedMode)return;
  window.gpRemindSchedule=function(){
    let closes=0;try{closes=parseInt(sessionStorage.getItem('gp_remind_closes')||'0',10)||0}catch(e){}
    const delay=closes===0?10000:(closes===1?60000:600000);
    setTimeout(function(){
      if(document.getElementById('veh-inline')) return; // the user is already selecting inside the cream message
      gpVehModal();
    }, delay);
  };
  window.gpRemindSchedule();
})();
function gpVehModal(){
  if(document.getElementById('gp-veh-modal'))return;
  const ov=document.createElement('div');
  ov.id='gp-veh-modal';
  ov.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px';
  ov.innerHTML='<div style="position:relative;width:100%;max-width:440px;height:78vh;max-height:640px;background:#fff;border-radius:16px;overflow:hidden"><iframe src="vehicule2.html?embed=1" style="width:100%;height:100%;border:none"></iframe></div>';
  const x=document.createElement('button');
  x.type='button';
  x.className='gp-x';
  x.textContent='✕';
  x.setAttribute('aria-label','إغلاق');
  x.style.cssText='position:absolute;top:8px;right:8px;width:24px;height:24px;border:none;border-radius:50%;background:#fff;color:#1E3A8A;font-size:14px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2);z-index:20';
  ov.appendChild(x);
  function closeModal(){ try{const n=(parseInt(sessionStorage.getItem('gp_remind_closes')||'0',10)||0)+1;sessionStorage.setItem('gp_remind_closes',String(n));}catch(e){} ov.remove(); window.gpRemindSchedule&&window.gpRemindSchedule(); }
  ov.onclick=(e)=>{ if(e.target===ov) closeModal(); };
  x.onclick=closeModal;
  document.body.appendChild(ov);
  window.addEventListener('message',(ev)=>{ if(ev.data&&ev.data.gpvehclose){ if(!ev.data.gpvehset){try{const n=parseInt(sessionStorage.getItem('gp_remind_closes')||'0',10)||0}catch(e){const n=0} sessionStorage.setItem('gp_remind_closes',String(n)); } closeModal(); } });
}

/* ===== Homepage return: offer last vehicle, never preselect it ===== */
(function(){
  if(!GP_FUNNEL_ENABLED) return;
  if(!/^(\/|index\.html?)$/.test(location.pathname)) return;
  try{
    const last=localStorage.getItem('gamplus_veh')||'';
    if(!last) return;
    const main=document.querySelector('main');
    if(!main || document.getElementById('veh-return')) return;
    const box=document.createElement('div');
    box.id='veh-return';
    box.style.cssText='display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#EEF2FF;border:1px solid #C7D2FE;border-radius:12px;padding:14px;margin:12px 0;font-family:inherit';
    const text=document.createElement('div');
    text.style.cssText='font-size:.9rem;color:#1E3A8A;line-height:1.4';
    const strong=document.createElement('strong');
    strong.textContent='سيارتك السابقة: ';
    text.appendChild(strong);
    text.appendChild(document.createTextNode(last));
    const actions=document.createElement('div');
    actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
    const resume=document.createElement('button');
    resume.type='button';
    resume.textContent='استمر بسيارتك';
    resume.style.cssText='background:#1E3A8A;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:700;cursor:pointer';
    resume.onclick=function(){ location.href='grandes-veh.html?veh='+encodeURIComponent(last); };
    const fresh=document.createElement('button');
    fresh.type='button';
    fresh.textContent='اختيار سيارة جديدة';
    fresh.style.cssText='background:#fff;color:#1E3A8A;border:1px solid #1E3A8A;border-radius:8px;padding:9px 12px;font-weight:700;cursor:pointer';
    fresh.onclick=function(){ location.href='vehicule2.html'; };
    actions.appendChild(resume);
    actions.appendChild(fresh);
    box.appendChild(text);
    box.appendChild(actions);
    main.prepend(box);
  }catch(e){}
})();

/* ================= PHASE 0/1 : measurement pipeline + availability (single source: inventory sheet) ================= */
(function(){
  function gpSid(){ try{ let s=sessionStorage.getItem('gp_sid'); if(!s){ s=Date.now().toString(36)+Math.random().toString(36).slice(2,8); sessionStorage.setItem('gp_sid',s);} return s;}catch(e){return 'nosession'} }
  window.gpEvt=function(ref,type,extra){
    try{
      const ev={event_id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),ref:ref||'',timestamp:new Date().toISOString(),session:gpSid(),event_type:type,supplier_id:(extra&&extra.supplier_id)||'',price:(extra&&extra.price)??null,lead_time:(extra&&extra.lead_time)??null,status:(extra&&extra.status)||'',order_id:(extra&&extra.order_id)||'',outcome:(extra&&extra.outcome)||''};
      const q=JSON.parse(localStorage.getItem('gp_evt_q')||'[]'); q.push(ev); localStorage.setItem('gp_evt_q',JSON.stringify(q.slice(-200)));
      gpFlush();
    }catch(e){}
  };
  window.gpFlush=function(){
    try{
      const q=JSON.parse(localStorage.getItem('gp_evt_q')||'[]'); if(!q.length)return;
      const body=JSON.stringify(q);
      if(navigator.sendBeacon){ navigator.sendBeacon('/api/evt',new Blob([body],{type:'application/json'})); localStorage.setItem('gp_evt_q','[]'); }
      else fetch('/api/evt',{method:'POST',headers:{'content-type':'application/json'},body,keepalive:true}).then(()=>localStorage.setItem('gp_evt_q','[]')).catch(()=>{});
    }catch(e){}
  };
  window.addEventListener('beforeunload',gpFlush);
  // client buffer note: server without KV/D1 binding answers stored:false — buffer stays local; a cron export path is prepared
  document.addEventListener('click',function(e){
    const card=e.target.closest&&e.target.closest('.gp-card'); const ref=card?card.getAttribute('data-ref'):'';
    if(!ref)return;
    if(e.target.closest&&e.target.closest('.btn-add')) gpEvt(ref,'buy_click',{});
    if(e.target.closest&&e.target.closest('.btn-wa')) gpEvt(ref,'wa_click',{});
    const v=e.target.closest&&e.target.closest('.gp-card'); if(v&&!card.dataset.viewed){ card.dataset.viewed='1'; gpEvt(ref,'card_view',{}); }
  },true);
  fetch('/api/availability').then(r=>r.json()).then(m=>{ window.gpAvail=m||{}; document.dispatchEvent(new Event('gp-avail')); }).catch(()=>{});
  window.gpAvailReady=fetch('/api/availability').then(r=>r.json()).then(m=>{ window.gpAvail=m||{}; }).catch(()=>{});
})();
