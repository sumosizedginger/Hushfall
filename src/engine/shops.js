// A SHUTTER THAT STOPPED HALFWAY (Fishmarket Rows, 2026-12-25): a shop on the gutting deck, its shutter half a metre off the boards with the lamp still burning behind
// it. What pulls it up hangs beside it on a chain: a red weight, and red is what one shoots here. Hit it and it drops, and the shutter runs up and stays up.
// A map says where: `market.shops`: [{ weight: [x, y, z] (metres), panel: [cx, cz] }], the panel of a secret that says open: 'sea', look: 'shop'. Nothing new is
// kept in a save: the door is open or it is not.
import { doorAtCell, emit } from './simcore.js';

export const SHOP = Object.freeze({ r: 0.6, drop: 1.5 }); // the weight, and how far it comes down (metres)
export function shopAt(w, x, y, z) {
  return (
    (w.map.market.shops ?? []).find((s) => Math.hypot(x - s.weight[0], y - s.weight[1], z - s.weight[2]) < SHOP.r && !doorAtCell(w, ...s.panel)?.target) ?? null
  );
}
export function openShop(w, s) {
  const d = doorAtCell(w, ...s.panel),
    [x, y, z] = s.weight;
  if (!d || d.target) return;
  d.target = 1;
  d.hold = 0;
  emit(w, 'shop_open', { x, y, z });
}
/** what is wrong with a map's shops */
export function shopErrors(src) {
  const bad = [];
  for (const s of src.market?.shops ?? []) {
    const room = (src.secrets ?? []).find((q) => q.panel?.join() === s?.panel?.join());
    if (!Array.isArray(s?.weight) || s.weight.length !== 3 || !s.weight.every(Number.isFinite) || room?.open !== 'sea' || room.look !== 'shop')
      bad.push("market.shops: { weight: [x, y, z], panel: the panel of a secret that says open: 'sea', look: 'shop' }");
  }
  return bad;
}
