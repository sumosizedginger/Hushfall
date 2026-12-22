// The great bell of Marrow Quay: the tower that stands over the yard, and how its bell swings, cracks, breaks loose and falls. The simulation owns
// WHAT happened (w.targets, src/engine/bells.js); this file only draws it. `bellPose` is pure, so a node test can check the fall lands on the tick the
// map shakes for it. ROUGH VERSION (the owner plays it before it is painted): plain shapes, the stone and bronze the level already has.
import * as THREE from 'three';
import { atlas } from './atlasuv.js';

export const BELL = {
  hang: 22, // the beam it swings from
  centre: 19, // the middle of the bell: the map's target stands here
  radius: 2.9,
  lurch: 0.3, // seconds it hangs by one side before it goes
  land: 1.4, // seconds from the last shot to the water (the map's `landed` trigger)
  look: 2.8, // seconds every head stays up after a toll
  out: 5.2, // metres a second it is thrown clear of the tower, to the east: the yard sees it go past the roofs
};
const G = (2 * (BELL.centre - 1)) / (BELL.land - BELL.lurch) ** 2; // the fall that reaches the water at `land`

/** where the bell is: { swing, x, y, tilt, cracks, gone, splash } at a time, from the target's state */
export function bellPose(s, time) {
  if (s.fell === null) {
    const since = time - Math.max(s.at, s.toll),
      hard = s.at > s.toll ? 0.3 : 0.42,
      swing = since < 9 ? hard * Math.exp(-since * 0.45) * Math.sin(since * 2.5) : 0;
    return { swing, x: 0, y: 0, tilt: 0, cracks: s.hits * 2, gone: false, splash: -1 };
  }
  const t = time - s.fell;
  if (t < BELL.lurch)
    return {
      swing: 0.12 * Math.sin(t * 24) * (1 - t),
      x: 0,
      y: -0.5 * (t / BELL.lurch) ** 2,
      tilt: -0.5 * (t / BELL.lurch) ** 2,
      cracks: 4,
      gone: false,
      splash: -1,
    };
  const q = Math.min(t, BELL.land) - BELL.lurch;
  return { swing: 0, x: BELL.out * q, y: -0.5 - 0.5 * G * q * q, tilt: -0.5 - 1.5 * q, cracks: 4, gone: t >= BELL.land, splash: t - BELL.land };
}

const keep = (m) => ((m.userData.keep = true), m);

export function makeQuayTower(stoneTex, atlasTex) {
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
    g.add(b);
    return b;
  };
  box(9.6, 5, 9.6, 0, 1.9, 0, stone);
  box(8.6, 10, 8.6, 0, 9, 0, stone);
  box(9.8, 0.8, 9.8, 0, 14.2, 0, stone);
  for (const x of [-4.1, 4.1]) for (const z of [-4.1, 4.1]) box(1.1, 9, 1.1, x, 19, z, stone);
  box(9.8, 0.8, 9.8, 0, 23.8, 0, stone);
  box(9.2, 0.7, 0.7, 0, BELL.hang + 0.4, 0, timber);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(7.4, 9, 4), roof);
  cap.position.y = 28.6;
  cap.rotation.y = Math.PI / 4;
  g.add(cap);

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
  // the first shot opens two of these: the green shows through the bronze
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x9dfff0, fog: false }),
    cracks = [];
  for (const [a, y0] of [
    [0.2, -4.9],
    [-0.75, -4.7],
    [1.0, -4.8],
  ]) {
    const c = keep(new THREE.Group());
    let y = y0,
      ang = a;
    for (let i = 0; i < 5; i++) {
      const r = 1.62 + Math.max(0, -y - 2.2) * 0.44,
        s = keep(new THREE.Mesh(new THREE.BoxGeometry(0.17 - i * 0.02, 1.0, 0.12), crackMat));
      s.position.set(Math.sin(ang) * r, y, Math.cos(ang) * r);
      s.rotation.set(0, ang, i % 2 ? 0.5 : -0.5);
      c.add(s);
      y += 0.78;
      ang += i % 2 ? 0.16 : -0.13;
    }
    c.visible = false;
    pivot.add(c);
    cracks.push(c);
  }
  // the water it throws up when it lands: a column that climbs over the roofs and drops back
  const splash = keep(
    new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 1.8, 1, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xdff6f0, transparent: true, side: THREE.DoubleSide, fog: false }),
    ),
  );
  splash.position.set(BELL.out * (BELL.land - BELL.lurch), 0, 0);
  splash.visible = false;
  g.add(splash);
  g.userData.bell = { pivot, lamp, cracks, splash };
  return g;
}

/**
 * how far a head is thrown back to look at the bell, 0..1: every creature near it stops and looks up as it tolls (view only: it is the level's whole hint
 * that the bell matters, and it is never said)
 */
export function lookUp(s, time) {
  if (!s || s.fell !== null) return 0;
  const t = time - Math.max(s.toll, s.at);
  return t < 0 || t > BELL.look ? 0 : Math.min(1, t / 0.35, (BELL.look - t) / 0.6);
}

/** once a frame: put the bell where the simulation says it is */
export function updateQuayBell(b, s, time) {
  const q = bellPose(s, time);
  b.pivot.visible = !q.gone;
  b.pivot.position.x = q.x;
  b.pivot.position.y = BELL.hang + q.y;
  b.pivot.rotation.z = q.tilt;
  b.pivot.rotation.x = q.swing;
  b.cracks.forEach((c, i) => (c.visible = q.cracks > i));
  b.lamp.scale.setScalar(1 + 0.16 * Math.sin(time * 1.7) + 0.9 * Math.exp(-Math.max(0, time - Math.max(s.at, s.toll)) * 2.2));
  const k = q.splash / 1.7;
  b.splash.visible = k >= 0 && k < 1;
  if (b.splash.visible) {
    const h = 15 * Math.sin(Math.PI * Math.min(1, k)) + 0.1;
    b.splash.scale.set(0.8 + k, h, 0.8 + k);
    b.splash.position.y = h / 2;
    b.splash.material.opacity = 0.85 * (1 - k);
  }
}
