// GET /api/fammap — { map: {famille: grande}, order: [grandes] } for client-side breadcrumbs
import { loadFamMeta, famOrder } from '../famille_meta.mjs';
export function onRequestGet() {
  return Response.json({ map: loadFamMeta(), order: famOrder() });
}
