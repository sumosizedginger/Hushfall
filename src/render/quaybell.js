// The great bell of Marrow Quay: the tower that stands over the yard, and how its bell swings when it rings and shivers when it is shot. The simulation
// owns WHEN (w.targets, src/engine/podbell.js and bells.js); this file only draws it.
import * as THREE from 'three';
import { LAW } from '../engine/podbell.js';
import { atlas } from './atlasuv.js';

export const BELL = {
  hang: 22, // the beam it swings from
  centre: 19, // the middle of the bell: the map's target stands here
  radius: 2.9,
  look: 2.8, // seconds every head stays up after it rings
};

/**
 * how far it swings at a time, in radians: a ring is a long swing, a toll half of one, a shot only makes it shiver. `lean`: when it began to draw back for
 * the next toll (podbell.js), or null: slowly away, and through the middle as it strikes
 */
export function bellSwing(s, time, lean = null) {
  const ring = time - s.toll,
    shot = time - s.at,
    a = ring >= 0 && ring < 9 ? (s.soft ? 0.2 : 0.42) * Math.exp(-ring * 0.45) * Math.sin(ring * 2.5) : 0;
  const back = lean == null ? 0 : Math.min(1, Math.max(0, (time - lean) / LAW.lead)),
    pull = -0.34 * back * Math.sin(Math.PI * back);
  return a + pull + (shot >= 0 && shot < 2 ? 0.035 * Math.exp(-shot * 3) * Math.sin(shot * 30) : 0);
}

const keep = (m) => ((m.userData.keep = true), m);

/** `bare`: the bell and nothing round it (level 4 looks up at it through a hole, and has built its own shaft) */
export function makeQuayTower(stoneTex, atlasTex, bare = false) {
  const g = new THREE.Group(),
    stone = new THREE.MeshLambertMaterial({ map: stoneTex }),
    roof = new THREE.MeshLambertMaterial({ color: 0x3a3438 }),
    timber = new THREE.MeshLambertMaterial({ color: 0x35261f });
  const box = (w, h, d, x, y, z, m, tile = 5) => {
    const geo = new THREE.BoxGeometry(w, h, d),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.max(w, d)) / tile, (uv.getY(i) * h) / tile);
    const b = new THREE.Mesh(geo, m);
    b.position.set(x, y, z);
    if (!bare) g.add(b);
    return b;
  };
  box(9.6, 5, 9.6, 0, 1.9, 0, stone);
  box(8.6, 10, 8.6, 0, 9, 0, stone);
  box(9.8, 0.8, 9.8, 0, 14.2, 0, stone);
  for (const x of [-4.1, 4.1]) for (const z of [-4.1, 4.1]) box(1.1, 9, 1.1, x, 19, z, stone);
  box(9.8, 0.8, 9.8, 0, 23.8, 0, stone);
  box(9.2, 0.7, 0.7, 0, BELL.hang + 0.4, 0, timber);
  for (const x of [-4.1, 4.1]) box(0.6, 0.8, 7.6, x, BELL.hang - 0.3, 0, timber); // (from post to post: what the beam lies on)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(7.4, 9, 4), roof);
  cap.position.y = 28.6;
  cap.rotation.y = Math.PI / 4;
  if (!bare) g.add(cap);

  // the bell hangs from a pivot at the beam; everything on it is drawn by updateQuayBell, never merged into the level
  const pivot = keep(new THREE.Group());
  pivot.position.y = BELL.hang;
  g.add(pivot);
  const bronze = new THREE.MeshLambertMaterial({ map: atlasTex, emissive: 0x16483f, side: THREE.DoubleSide });
  const prof = [
    [0.01, 0],
    [0.95, -0.15],
    [1.45, -0.8],
    [1.7, -2.2],
    [2.05, -3.6],
    [2.75, -4.7],
    [2.9, -5.1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = keep(new THREE.Mesh(atlas(new THREE.LatheGeometry(prof, 18), 6), bronze));
  pivot.add(body);
  const lamp = keep(new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: 0x3fffe0, fog: false })));
  lamp.position.y = -4.7;
  pivot.add(lamp);
  const iron = new THREE.MeshLambertMaterial({ color: 0x1c1a20 });
  for (const [r, h, y] of [
    [0.13, 4.4, -2.4],
    [0.42, 0.5, 0.02],
  ]) {
    const rod = keep(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 8), iron)); // the rod its light hangs on, the crown it hangs by
    rod.position.y = y;
    pivot.add(rod);
  }
  g.userData.bell = { pivot, lamp };
  return g;
}

/**
 * how far a head is thrown back to look at the bell, 0..1: every creature near it stops and looks up as it RINGS (view only); a ten-second toll turns no heads
 */
export function lookUp(s, time) {
  if (!s || s.soft) return 0;
  const t = time - s.toll;
  return t < 0 || t > BELL.look ? 0 : Math.min(1, t / 0.35, (BELL.look - t) / 0.6);
}

/** once a frame: put the bell where the simulation says it is */
/**
 * It has noticed you (design/THE_LAST_BELL.md: the bell of level 1 is the last boss, and it looks at you with its mouth). From level 3 on, the light in its mouth is
 * never quite in the middle: it leans, slowly, to where you stand. Nobody in the game says so before C2M29. On the first two levels it has no reason to look
 */
export const WATCH = Object.freeze({ blind: ['C1E1M01', 'C1E1M02'], out: 0.95, ease: 0.9 });
const V = new THREE.Vector3();
function watch(b, who, time) {
  const jump = !(Math.abs(time - b.seen) < 0.5), // (its first look, or a loaded game: it has been watching all along)
    dt = Math.min(0.1, Math.max(0, time - (b.seen ?? time)));
  b.seen = time;
  b.pivot.updateWorldMatrix(true, false);
  b.pivot.worldToLocal(V.set(who.x, who.y, who.z)).setY(0);
  if (V.lengthSq() > 1) V.setLength(WATCH.out);
  const k = jump ? 1 : 1 - Math.exp(-dt * WATCH.ease);
  b.lamp.position.x += (V.x - b.lamp.position.x) * k;
  b.lamp.position.z += (V.z - b.lamp.position.z) * k;
}
/** `who` = where the player is, on a level where it looks (null: it does not) */
export function updateQuayBell(b, s, time, lean = null, who = null) {
  if (who) watch(b, who, time);
  b.pivot.rotation.x = bellSwing(s, time, lean);
  b.lamp.scale.setScalar(1 + 0.16 * Math.sin(time * 1.7) + 0.9 * Math.exp(-Math.max(0, time - s.toll) * 2.2));
}
