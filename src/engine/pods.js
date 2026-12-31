// The Vael's pods: what a map may say about them, where they hang and what comes out. WHEN one opens is podbell.js. No world import here: the map
// format, the save checks and the view all read this file.
// A prop { kind: 'pod', hatch: '<creature>', n, waits: '<key>', strung } holds creatures; { kind: 'pod', torn: true } has been empty for a while; a plain one is scenery.
import { DEFAULT_CEILING, ENEMIES } from './defs.js';

export const podKey = (cx, cz) => Math.floor(cx) + ',' + Math.floor(cz);

/** what a creature grows in, told apart by SHAPE first (a green room eats a colour): small sacs on the floor, a man-sized husk, a long amber one */
/** (`heavy`: heavy.js; `grave`: whoever digs the dead up comes out of the ground himself, 2026-12-25). A creature that changes a fight has a pod you know from across a yard */
export const POD_LOOK = {
  gaunt: 'sacs',
  tollbearer: 'husk',
  bellhand: 'amber',
  bulwark: 'heavy',
  sexton: 'grave',
  gill: 'float',
  marksman: 'spear',
  wardengraft: 'ribcage',
  mender: 'snowdrops',
};
/** the height of the middle over the floor (a hanging one: under what it hangs from), the radius a shot has to find, and how tall it is against that */
const VOLUME = {
  sacs: { up: 0.5, r: 0.8, tall: 1 },
  grave: { up: 1.15, r: 0.72, tall: 1.6 }, // (it stands in a hole of its own)
  float: { up: 1.95, r: 0.56, tall: 1.05 }, // (it rises on a cord from the floor)
  spear: { up: 1.6, r: 0.4, tall: 3.9 },
  ribcage: { up: 1.75, r: 0.82, tall: 1.9 }, // (it stands on its own spine)
  snowdrops: { up: 1.3, r: 0.6, tall: 1.75 },
  husk: { down: 1.9, r: 0.62, tall: 1.6 },
  amber: { down: 1.75, r: 0.5, tall: 2.3 },
  kept: { down: 1.9, r: 0.62, tall: 1.6 },
  heavy: { down: 2, r: 1.12, tall: 1.45, long: 6 }, // (`long`: he hangs higher, over your head)
};
const LONGEST = 4.3; // metres from the floor to where a pod hangs from
/**
 * a pod that hangs OUT over a drop (`out: 'n' | 's' | 'e' | 'w'`, a map with `edges`): its stalk stands at the edge, and what is shot out of it falls (podbell.js). What
 * climbs out by itself, because the bell rang, steps on to the ground the stalk stands on
 */
export const OUT = Object.freeze({ far: 1.62, n: [0, -1, 's'], s: [0, 1, 'n'], e: [1, 0, 'w'], w: [-1, 0, 'e'] });
/** (`was`: whose a torn one was, for whoever is awake at his work when you come: he came from somewhere too) */
export const lookOfPod = (p) => (p.kept ? 'kept' : p.iron ? 'heavy' : (POD_LOOK[p.hatch ?? p.was] ?? 'husk'));
/** a float lies on the water, however deep that is as the level begins: its cord goes down to the ground, and is seen when the water is let out (tide.js) */
const afloat = (map, cx, cz, floor) => {
  const t = map.tide,
    r = t?.rect;
  if (!t?.levels || (r && (cx < r[0] || cx > r[2] || cz < r[1] || cz > r[3]))) return 0;
  return Math.max(0, t.levels[0][1] - floor);
};

/** what a map's pods are, in a form the rules and the view share */
export function mapPods(map) {
  if (!map._pods) {
    const list = map.props.filter((p) => p.kind === 'pod' && p.hatch).map((p) => podFrom(map, p));
    Object.defineProperty(map, '_pods', { value: list, enumerable: false });
  }
  return map._pods;
}
/** a pod's place: under the open sky it hangs from a stalk of its own as high as an ordinary ceiling */
export function podFrom(map, p) {
  const cx = Math.floor(p.x / map.cell),
    cz = Math.floor(p.z / map.cell),
    look = lookOfPod(p),
    v = VOLUME[look],
    floor = map.floor(cx, cz),
    over = OUT[p.out],
    open = map.kind(cx, cz) === 'outdoor',
    roof = map.ceilingAt(cx, cz),
    // in a tall room it comes down on a long cord, to where a face is level with yours
    top = open ? floor + DEFAULT_CEILING : Math.min(roof, floor + (v.long ?? LONGEST));
  return {
    key: podKey(cx, cz),
    x: p.x + (over ? over[0] * OUT.far : 0),
    z: p.z + (over ? over[1] * OUT.far : 0),
    ...(over ? { out: p.out, home: [p.x, p.z], under: map.floor(cx + over[0], cz + over[1]) } : {}),
    floor,
    top,
    cord: open ? 0 : roof - top, // metres of cord over it
    open,
    look,
    y: v.up != null ? floor + v.up + (look === 'float' ? afloat(map, cx, cz, floor) : 0) : top - v.down,
    stands: v.up != null, // on the ground: it hangs from nothing
    r: v.r,
    tall: v.tall,
    hatch: p.hatch,
    n: p.n ?? 1,
    waits: p.waits ?? null, // the key whose ring opens it, and no other ring
    guards: !!p.guards, // it hangs by the door of that key, and opens when the player brings it there
    sealed: look === 'heavy', // bound in iron: nothing but its key opens it (`iron: true`: whoever is in it, level 7)
    strung: !!p.strung, // it hangs on one line with its neighbours: a shot shakes them open too
    kept: p.kept ?? null,
  };
}
/** is a point inside it */
export const inPod = (q, x, y, z) => (x - q.x) ** 2 + (z - q.z) ** 2 + ((y - q.y) / q.tall) ** 2 <= q.r * q.r;

/** what a map file may say about a pod and about the bell that opens them: `bell: { first: [cx, cz] }` puts a level under the law */
export function podRules(src, err) {
  const pods = (src.entities || []).filter((e) => e.type === 'prop' && e.kind === 'pod'),
    seen = new Set();
  for (const p of pods) {
    const tag = `pod at ${p.at}`;
    if (p.hatch == null && !p.torn) continue;
    if (p.hatch != null && (!POD_LOOK[p.hatch] || !ENEMIES[p.hatch])) err(`${tag}: hatch must be one of ${Object.keys(POD_LOOK).join(', ')}`);
    if (p.hatch != null && p.torn) err(`${tag}: a torn pod is empty`);
    if (p.was != null && !(p.torn && POD_LOOK[p.was])) err(`${tag}: was says whose a torn pod was`);
    if (p.n != null && !(Number.isInteger(p.n) && p.n >= 1 && p.n <= 4)) err(`${tag}: n must be a whole number from 1 to 4`);
    // (the last fuse, wings.js; a flight's bell and his call, choir.js)
    const signal = (p.waits === 'signal' && src.wings?.answer) || src.choir?.flights?.[p.waits] || src.choir?.calls?.some((c) => c.waits === p.waits);
    if (p.waits != null && !signal && !(src.entities || []).some((e) => e.type === 'pickup' && (e.kind === 'key_' + p.waits || e.kind === 'weapon_' + p.waits)))
      err(`${tag}: it waits for the ${p.waits} (a key or a weapon), and there is none`);
    if (p.guards && p.waits == null) err(`${tag}: it guards the door of a key: say which (waits)`);
    if ((p.iron || POD_LOOK[p.hatch] === 'heavy') && p.waits == null) err(`${tag}: a sealed pod opens for its key alone: say which (waits)`);
    if (p.out != null && (!OUT[p.out]?.length || !src.edges || lookOfPod(p) === 'heavy' || VOLUME[POD_LOOK[p.hatch]]?.up != null))
      err(`${tag}: out must be n, s, e or w, on a map with edges, for a pod that hangs`);
    if (p.hatch != null && !src.bell) err(`${tag}: a pod that hatches needs a map with a bell`);
    const k = podKey(...(p.at ?? [NaN, NaN]));
    if (seen.has(k)) err(`${tag}: two pods in one cell`);
    seen.add(k);
  }
  if (src.bell == null) return;
  const f = src.bell?.first;
  // (nothing here may change what a blow is worth: a creature hits the same on every level, tests/finished-levels.test.js)
  const known = ['first', 'more', 'quiet', 'flash', 'late', 'dusk'];
  for (const k of Object.keys(src.bell)) if (!known.includes(k)) err(`bell: '${k}' is not one of ${known.join(', ')}`);
  for (const how of ['flash', 'late'])
    for (const [k, r] of Object.entries(src.bell[how] ?? {}))
      if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isInteger)) err(`bell.${how}.${k}: needs [x0, z0, x1, z1]`);
  if (src.bell.dusk !== undefined && !Array.isArray(src.bell.dusk)) err('bell.dusk: needs a list of keys');
  if (src.bell.quiet && f === undefined) return; // it keeps quiet until something is taken: nobody opens as you arrive
  if (typeof src.bell !== 'object' || !Array.isArray(f) || !pods.some((p) => p.hatch && podKey(...p.at) === podKey(...f)))
    err('bell: needs first: [cx, cz], the pod that opens in plain sight as the player arrives');
}

const num = Number.isFinite;
/** what is wrong with the pods, the bell and the kept body of a save */
export function podErrors(snap) {
  const bad = Object.entries(snap.pods ?? {})
    .filter(([, p]) => !p || !num(p.stir) || !num(p.due) || !(p.open === null || num(p.open)) || !num(p.out))
    .map(([k]) => 'pod ' + k + ' has a bad value');
  const b = snap.bell,
    k = snap.kept;
  // (a save from before the ten-second toll has fewer fields: podbell.js fills them in)
  if (b != null && ![b.last, b.rang, b.rings, b.tolls, b.dark, b.lean, b.felt, b.met, b.dusk].every((v) => v == null || num(v)))
    bad.push('the bell has a bad value');
  if (b?.owed != null && typeof b.owed !== 'string') bad.push('what the bell owes has a bad value');
  if (b?.held != null && (typeof b.held.key !== 'string' || !snap.pods)) bad.push('what the bell holds back has a bad value');
  if (b?.flash != null && ![b.flash.from, b.flash.at, b.flash.x, b.flash.y, b.flash.z].every(num)) bad.push('the flash has a bad value');
  if (k != null && (!num(k.x) || !num(k.z) || typeof k.gun !== 'string' || !k.ammo || typeof k.ammo !== 'object')) bad.push('the kept body has a bad value');
  return bad;
}
