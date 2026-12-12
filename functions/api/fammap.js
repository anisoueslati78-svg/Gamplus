// GET /api/fammap — taxonomy config for client pages: map, order, sm, smOrder
import { loadFamMeta, famOrder, famSmallCfg, famLabels } from '../famille_meta.mjs';
export function onRequestGet() {
  const { sm, smOrder } = famSmallCfg();
  return Response.json({ map: loadFamMeta(), order: famOrder(), sm: sm || {}, smOrder: smOrder || {}, labels: famLabels() || {} });
}
