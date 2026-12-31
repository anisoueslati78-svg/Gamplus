// Cloudflare Pages Function — vehicle tree (Marque → Famille → Type)
// /api/vehicles                     -> {brands:[...]}
// /api/vehicles?brand=CITROEN       -> {familles:[...]}
// /api/vehicles?brand=X&famille=Y   -> {types:[...]}
import { VTREE_B64 } from '../vehicles_tree.mjs';
import { gunzipSync } from 'zlib';

let T = null;
function load(){ if (T) return T;
  try { T = JSON.parse(gunzipSync(Buffer.from(VTREE_B64,'base64')).toString('utf8')); } catch(e){ T = {}; }
  return T; }
const norm = s => (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');

// Tunisian fleet priority: most common model families per brand, in market order
// (public fleet + taxis + utilities). Fallback = alphabetical.
const FAM_PRIORITY = {
  RENAULT: ['CLIO','SYMBOL','KANGOO','MEGANE','MASTER','TRAFIC','LOGAN','SANDERO','DUSTER','CAPTUR','FLUENCE','LAGUNA','SCENIC','EXPRESS','DOKKER'],
  DACIA: ['LOGAN','SANDERO','DUSTER','DOKKER','DOKKER VAN','LODGY','PICK-UP'],
  PEUGEOT: ['208','206','207','301','PARTNER','EXPERT','BOXER','308','2008','306','406','407','508','3008','RAPTOR'],
  CITROËN: ['C3','C4','C-ELYSÉE','C-ELYSEE','XSARA','BERLINGO','JUMPY','JUMPER','C5','C4 CACTUS'],
  VOLKSWAGEN: ['POLO','GOLF','CADDY','TRANSPORTER','TIGUAN','PASSAT','CRAFTER','UP','T-CROSS','AMAROK'],
  FIAT: ['PUNTO','PANDA','DOBLO','DUCATO','500','TIPO','GRANDE PUNTO','FIORINO','SCUDO'],
  HYUNDAI: ['I10','I20','ACCENT','GETZ','TUCSON','H1','STARIA','ELANTRA','SANTA FE','I30'],
  KIA: ['PICANTO','RIO','CEED','SPORTAGE','CARNIVAL','CERATO','STONIC'],
  TOYOTA: ['COROLLA','YARIS','HILUX','LAND CRUISER','RAV 4','AURIS','CAMRY','HIACE'],
  ISUZU: ['D-MAX','NPR','NQR','NKR','MU-X'],
  SUZUKI: ['SWIFT','BALENO','JIMNY','SX4','VITARA','ERTIGA','CARRY'],
  NISSAN: ['MICRA','QASHQAI','NAVARA','NP300','X-TRAIL','SUNNY','NOTE','PATROL','CABSTAR'],
  CHERY: ['TIGGO','QQ','ARRIZO'],
  MAHINDRA: ['PICK-UP','BOLERO','MAXX','Q100','SCORPIO','THAR','XYLO','TUV','XUV','KUV'],
  GEELY: ['EMGRAND','COOLRAY'],
  OPEL: ['CORSA','ASTRA','VIVARO','MOVANO','COMBO'],
  FORD: ['FIESTA','FOCUS','TRANSIT','RANGER','ECOSPORT'],
  SKODA: ['FABIA','OCTAVIA','ROOMSTER','KODIAQ'],
  'MERCEDES-BENZ': ['SPRINTER','VITO','CLASSE C','CLASSE E','ACTROS','ATEGO'],
  BMW: ['SERIE 3','SERIE 5','SERIE 1','X3','X5'],
  AUDI: ['A3','A4','A6','Q3','Q5'],
  SEAT: ['IBIZA','LEON','ARONA'],
  CHEVROLET: ['SPARK','AVEO','CRUZE','CAPTIVA','LACETTI'],
  MAZDA: ['MAZDA 3','MAZDA 6','CX-5','BT-50'],
  HONDA: ['CIVIC','CR-V','JAZZ','ACCORD'],
};
const famScore = (brand, fam) => {
  const prio = FAM_PRIORITY[brand] || [];
  const fn = norm(fam).replace(/[^A-Z0-9]/g, '');
  for (let i = 0; i < prio.length; i++) {
    if (fn.startsWith(norm(prio[i]).replace(/[^A-Z0-9]/g, '')) || fn.includes(norm(prio[i]).replace(/[^A-Z0-9]/g, ''))) return i;
  }
  return 99;
};
const sortFams = (brand, fams) => fams.slice().sort((a, b) => {
  const d = famScore(brand, a) - famScore(brand, b);
  return d !== 0 ? d : a.localeCompare(b, 'fr');
});

export async function onRequestGet({ request }){
  const url = new URL(request.url);
  const brand = url.searchParams.get('brand') || '';
  const famille = url.searchParams.get('famille') || '';
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const tree = load();
  if (!brand) {
    let brands = Object.keys(tree);
    if (q) brands = brands.filter(b => norm(b).includes(norm(q)) || norm(b).startsWith(norm(q)));
    return Response.json({ brands });
  }
  const bt = Object.keys(tree).find(b => norm(b) === norm(brand));
  if (!bt) return Response.json({ familles: [] });
  if (!famille) {
    let fams = Object.keys(tree[bt]);
    if (q) fams = fams.filter(f => norm(f).includes(norm(q)));
    fams = sortFams(bt, fams);
    return Response.json({ brand: bt, familles: fams });
  }
  const fm = Object.keys(tree[bt]).find(f => norm(f) === norm(famille));
  if (!fm) return Response.json({ types: [] });
  let types = tree[bt][fm];
  if (q) types = types.filter(t => t.toLowerCase().includes(q));
  return Response.json({ brand: bt, famille: fm, types });
}
