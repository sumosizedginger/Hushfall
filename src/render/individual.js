// NO TWO ALIKE (2026-12-30). Nine in ten of the monsters of levels 1 to 8 are three kinds, and ten of a kind in a yard were ten copies. Each one now gets its own build and its
// own way of standing out of its number: a little paler or browner, thicker or thinner, its head on one side, a strip of its shirt gone. All of it drawn only: nobody is taller,
// what you can hit is what it was, and everybody still shares the same shapes (a joint is scaled, nothing is built again).
import { dress } from './wardrobe.js';

const rnd = (n) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/*
 * What may differ stands with the creature itself, in its `varies` (choir_kit.js): { wide: { joint: share }, rags: [joints that may be missing], tilt, lean, stoop, hat,
 * cloth: [coats], skins: [skins] } (a coat or a skin as wardrobe.js has it, by the square of the painting)
 */
/** who number `id` is: { tint: [r, g, b], wide, lost: [joints], tilt, lean, stoop, hat } */
export function whoIs(q, id) {
  const r = (k) => rnd(id * 31 + k) * 2 - 1,
    light = 1 + 0.13 * r(1),
    warm = 0.07 * r(2);
  const pick = (l, k) => l?.[Math.floor(rnd(id * 31 + k) * l.length)];
  return {
    cloth: pick(q.cloth, 30),
    skin: pick(q.skins, 31),
    tint: [light * (1 + warm), light, light * (1 - warm)],
    wide: Object.fromEntries(Object.entries(q.wide).map(([n, k], i) => [n, 1 + k * r(3 + i)])),
    lost: (q.rags ?? []).filter((_, i) => rnd(id * 31 + 11 + i) < 0.3),
    tilt: (q.tilt ?? 0) * r(20),
    lean: (q.lean ?? 0) * r(21),
    stoop: (q.stoop ?? 0) * r(22),
    hat: (q.hat ?? 0) * r(23),
  };
}
/** makes the rig `v` (choir_kit.js) into number `id` of its kind. What it is stays on `J.own`, where the poses read it */
export function individual(v, { id }) {
  if (!v.varies) return v;
  const who = whoIs(v.varies, id);
  v.mat.color.setRGB(...who.tint);
  dress(v.mat, who.cloth, who.skin);
  for (const [n, k] of Object.entries(who.wide)) v.J[n]?.scale.set(k, 1, k);
  for (const n of who.lost) v.J[n]?.scale.setScalar(0.0001); // (never `visible`: choir_kit.js)
  if (v.J.hatJ) v.J.hatJ.scale.y = 1 - 0.38 * Math.abs(who.hat / v.varies.hat) ** 2; // (some have been sat on)
  if (v.J.hatJ) v.J.hatJ.rotation.z += who.hat; // (no pose writes a hat: it sits as it was put on)
  v.J.own = who;
  return v;
}
