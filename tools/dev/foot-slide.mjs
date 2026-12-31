// DO ITS FEET SLIDE? node tools/dev/foot-slide.mjs [kind...]
// Walks every creature with two legs in place, at its own gait and its own speed, and asks of the foot that carries it (the lower one): how fast does it go over the ground?
// 0 = planted. 1 = it glides along with the body like a chess piece. More than 1 = it moonwalks (the planted foot runs FORWARD). `footSlide` is what tests/feet.test.js asks.
import * as THREE from 'three';
import { pathToFileURL } from 'node:url';
import { FACTORIES } from '../../src/render/models_choir.js';
import { ENEMIES } from '../../src/engine/defs.js';

/** the foot: what lies in the lowest seventh of the leg's lower half. Its lowest corner, and where its middle is, in the root's space (+z is the way it looks) */
function footOf(v, name) {
  const inv = v.J[name].matrixWorld.clone().invert(),
    all = [];
  v.J[name].traverse((m) => {
    if (!m.isMesh) return;
    const P = m.geometry.attributes.position,
      to = inv.clone().multiply(m.matrixWorld);
    for (let i = 0; i < P.count; i++) all.push(new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(to));
  });
  const low = Math.min(...all.map((p) => p.y)),
    top = Math.max(...all.map((p) => p.y));
  return all.filter((p) => p.y < low + (top - low) / 7);
}
const p = new THREE.Vector3();
function foot(corners, m) {
  let y = Infinity,
    z = 0;
  for (const c of corners) {
    p.copy(c).applyMatrix4(m);
    y = Math.min(y, p.y);
    z += p.z / corners.length;
  }
  return { y, z };
}
export function footSlide(kind, { steps = 48, limb = 'leg' } = {}) {
  const v = FACTORIES[kind](null),
    def = ENEMIES[kind];
  if (!v.J.legAM || !v.J.legBM || !def?.gait || !def.speed) return null;
  v.root.updateMatrixWorld(true);
  const feet = ['A', 'B'].map((q) => (v.J[limb + q + 'F'] ? limb + q + 'F' : limb + q + 'M')),
    corners = feet.map((n) => footOf(v, n));
  const perRad = def.speed / def.gait, // metres it goes for each radian of its walk
    at = (i) => {
      const phase = (i / steps) * Math.PI * 2;
      v.pose({ t: 5, cut: true, walk: 1, phase, pace: perRad, attack: -1, lunge: 0, dead: 0, flash: 0, awake: 1 });
      v.root.updateMatrixWorld(true);
      return feet.map((n, k) => foot(corners[k], v.J[n].matrixWorld));
    };
  const walk = Array.from({ length: steps + 1 }, (_, i) => at(i)),
    floor = Math.min(...walk.flat().map((q) => q.y));
  let sum = 0,
    n = 0,
    lift = 0;
  for (let i = 1; i <= steps; i++) {
    const was = walk[i - 1],
      now = walk[i],
      k = was[0].y + now[0].y < was[1].y + now[1].y ? 0 : 1; // the one that carries it
    lift = Math.max(lift, now[1 - k].y - now[k].y);
    if (now[k].y > floor + 0.08) continue; // (in the middle of a bound nothing carries it)
    sum += Math.abs(perRad + (now[k].z - was[k].z) / ((Math.PI * 2) / steps)) / perRad;
    n++;
  }
  return { slide: sum / n, lift, perRad, down: n / steps };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const kind of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(FACTORIES)) {
    const r = footSlide(kind);
    if (r)
      console.log(
        kind.padEnd(14),
        'slides',
        r.slide.toFixed(2),
        ' lifts a foot',
        r.lift.toFixed(2),
        'm   goes',
        (r.perRad * Math.PI * 2).toFixed(2),
        'm a cycle',
      );
    if (kind === 'gaunt' || kind === 'bulwark') console.log('  its hands', footSlide(kind, { limb: 'arm' }).slide.toFixed(2));
  }
