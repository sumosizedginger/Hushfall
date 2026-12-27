// The Riveter driver (weapon 3): view model and world pickups. Kept in its own file so models.js does not import it.
import * as THREE from 'three';
import { atlas } from './atlasuv.js';
import { ironSights } from './weapon-sights.js';
import { slab, loft, screw, band, trigger } from './gunshop.js';
import { dressRivet } from './gundress.js';
import { glows } from './gunaction.js';
import { gunKit, lathe, fist, muzzleFlash, part, busyHand } from './gunkit.js';

const PI = Math.PI,
  gripProfile = [
    [0.034, -0.09],
    [0.047, -0.055],
    [0.05, -0.005],
    [0.047, 0.045],
    [0.04, 0.09],
  ]; // a swelled grip (cell given per gun)

export function makeRivetDriver(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group();
  const BOX = [
    [-0.16, -0.028],
    [-0.128, -0.0625],
    [0.13, -0.0625],
    [0.2, -0.026],
    [0.2, 0.032],
    [0.18, 0.0525],
    [-0.142, 0.0525],
    [-0.16, 0.036],
  ];
  g.add(slab(K, 5, BOX, 0.11, { r: 0.008 }));
  for (const s of [-1, 1]) {
    g.add(
      slab(
        K,
        15,
        [
          [0.09, -0.045],
          [0.125, -0.045],
          [0.182, -0.016],
          [0.182, 0.022],
          [0.166, 0.038],
          [0.09, 0.038],
        ],
        0.008,
        { x: s * 0.056 },
      ),
    ); // the end plate
    for (const [y, z] of [
      [-0.033, 0.104],
      [0.025, 0.104],
      [0.01, 0.166],
      [0.03, -0.135],
    ])
      screw(K, g, s, y === 0.03 ? 0.056 : 0.061, y, z);
  } // stamped, perforated sheet steel
  const spine = G(new THREE.BoxGeometry(0.06, 0.02, 0.3), 15);
  spine.position.set(0, 0.062, 0.03);
  g.add(spine);
  const shroud = G(new THREE.CylinderGeometry(0.042, 0.048, 0.34, 10), 15);
  shroud.rotation.x = -PI / 2;
  shroud.position.set(0, 0.0, -0.3);
  g.add(shroud); // gunmetal
  for (const z of [-0.18, -0.46]) g.add(band(K, 2, 0.045, z, { w: 0.028, h: 0.01 })); // brass bands
  for (let i = 0; i < 7; i++) g.add(band(K, 15, 0.044, -0.222 - i * 0.032, { w: 0.013, h: 0.009 })); // cooling fins
  const pipes = [];
  const spin = new THREE.Group();
  spin.position.set(0, 0.0, -0.5);
  g.add(spin); // the barrel cluster turns while it fires
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2,
      b = G(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), 8);
    b.rotation.x = -PI / 2;
    b.position.set(Math.cos(a) * 0.026, Math.sin(a) * 0.026, -0.05);
    pipes.push(b);
  }
  const glow = glows(K, spin, pipes);
  const ring = G(new THREE.TorusGeometry(0.036, 0.008, 4, 10), 2);
  ring.position.z = -0.04;
  spin.add(ring);
  const SEAT = [-0.118, -0.015, 0.03],
    drum = (on) => {
      const body = G(new THREE.CylinderGeometry(0.078, 0.078, 0.11, 12), 5),
        cap = G(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), 2),
        rims = [-0.05, 0.05].map((x) => {
          const r = G(new THREE.TorusGeometry(0.078, 0.005, 6, 24), 15);
          r.rotation.y = PI / 2;
          r.position.x = x;
          return r;
        });
      body.rotation.z = cap.rotation.z = PI / 2;
      const face = new THREE.Group(), // it turns in its rims, a notch a rivet
        d = part(g, [body, ...rims, face], on);
      face.add(cap);
      d.userData.face = face;
      for (let i = 0; i < 6; i++) screw(K, face, -1, 0.0565, Math.sin((i * PI) / 3) * 0.054, Math.cos((i * PI) / 3) * 0.054, 0.0075, 2);
      d.position.set(...SEAT);
      return d;
    },
    mag = drum(true); // side-mounted so the sights stay clear; it comes off its peg (reload-guns.js)
  const peg = G(new THREE.CylinderGeometry(0.016, 0.02, 0.09, 10), 8);
  peg.rotation.z = PI / 2;
  peg.position.set(-0.085, -0.015, 0.03);
  g.add(peg);
  // the feed's hand crank, in front of the drum: an empty gun is wound once before it fires
  const throwArm = G(new THREE.BoxGeometry(0.012, 0.055, 0.014), 15),
    knob = G(new THREE.CylinderGeometry(0.011, 0.013, 0.04, 10), 2),
    axle = G(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), 2);
  throwArm.position.set(-0.012, 0.025, 0);
  knob.rotation.z = axle.rotation.z = PI / 2;
  knob.position.set(-0.034, 0.05, 0);
  const crank = part(g, [axle, throwArm, knob]);
  crank.position.set(-0.066, 0.018, -0.1);
  const hose = G(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.045, -0.045, 0.17),
        new THREE.Vector3(-0.2, -0.13, 0.2),
        new THREE.Vector3(-0.22, -0.3, 0.46),
        new THREE.Vector3(-0.12, -0.55, 0.9),
      ]),
      14,
      0.016,
      6,
    ),
    6,
  );
  g.add(hose); // the feed hose runs back and away
  const sights = ironSights(g, K.gmat, 15, { rearZ: 0.12, frontZ: -0.55, rearBase: 0.0475, frontBase: 0.045, line: 0.0825, gap: 0.022 });
  const grip = lathe(K, 6, gripProfile);
  grip.position.set(0, -0.125, 0.14);
  grip.rotation.x = 0.3;
  g.add(grip); // black rubber, checkered
  const guard = G(new THREE.TorusGeometry(0.042, 0.007, 4, 10, PI), 8);
  guard.rotation.set(0, PI / 2, PI);
  guard.position.set(0, -0.07, 0.05);
  g.add(guard);
  trigger(K, g, 0.06, -0.06);
  const handle = lathe(K, 6, [
    [0.03, -0.1],
    [0.045, -0.07],
    [0.048, 0],
    [0.045, 0.07],
    [0.03, 0.1],
  ]);
  handle.position.set(0, -0.12, -0.3);
  g.add(handle); // a vertical fore-handle under the shroud
  for (const s of [-1, 1]) {
    const t = G(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 5), 15);
    t.rotation.x = PI / 2 + 0.12;
    t.position.set(s * 0.03, -0.045, 0.37);
    g.add(t);
  } // a skeletal stock
  g.add(
    loft(
      K,
      6,
      [
        [0.505, -0.068, 0.036, 0.05],
        [0.52, -0.07, 0.041, 0.06],
        [0.545, -0.074, 0.04, 0.058],
      ],
      { steps: 2 },
    ),
  );
  const brace = G(new THREE.BoxGeometry(0.068, 0.014, 0.03), 15);
  brace.position.set(0, -0.049, 0.4);
  g.add(brace);
  let R = null,
    L = null,
    parts = null;
  if (o.hands !== false) {
    R = fist(K, g, { at: [0.0, -0.125, 0.14], rot: [0.3, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    L = busyHand(K, g, fist(K, g, { at: [0.0, -0.12, -0.3], rot: [0, -PI / 2, 0], shoulder: [-0.4, -0.8, 0.5], pole: [-0.5, -1, 0.1] }), ['cup', 'pinch']);
    const next = drum(false);
    parts = { mag, next, crank, held: [next] };
    parts.rest = () => {
      mag.visible = true;
      mag.position.set(...SEAT);
      mag.rotation.set(0, 0, 0);
      next.visible = false;
      crank.rotation.x = 0;
    };
  }
  const spinner = (o.dress ?? o.hands !== false) ? dressRivet(K, g) : null;
  const face = mag.userData.face,
    action = (t) => {
      if (t < action.was) action.to = (action.to ?? 0) + PI / 6;
      action.was = t;
      face.rotation.x += ((action.to ?? 0) - face.rotation.x) * 0.4;
    }; // the drum goes round a notch for every rivet
  action.was = 1e9;
  const flash = new THREE.Group();
  flash.position.z = -0.62;
  flash.visible = false;
  g.add(flash);
  flash.add(muzzleFlash(0.08, 0xffa030, 0xfff0c0, { blades: 4, cone: 0.8 })); // look polish 7 (gunkit.js)
  return { action, glow, spinner, group: g, flash, pump: null, spin, adsY: -0.048, sleeveMat: K.sleeveMat, sights, L, R, parts };
}

/** world pickups for the new weapon and its ammo */
export function makePickupRivet(kind, tex, weaponTex, gunTex) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x201810 }),
    g = new THREE.Group();
  const M = (geom, cell) => new THREE.Mesh(atlas(geom, cell), mat);
  if (kind === 'ammo_rivet') {
    const box = M(new THREE.BoxGeometry(0.34, 0.16, 0.22), 1);
    box.position.y = 0.1;
    g.add(box);
    for (let i = -2; i <= 2; i++) {
      const r = M(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 5), 4);
      r.rotation.z = Math.PI / 2;
      r.position.set(0, 0.22, i * 0.05);
      g.add(r);
    }
  } else if (kind === 'weapon_rivet') {
    const gun = makeRivetDriver(weaponTex || tex, gunTex, { hands: false }).group;
    gun.scale.setScalar(0.55);
    gun.rotation.set(0, Math.PI / 2, 0);
    gun.position.y = 0.3;
    g.add(gun);
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    glow.position.y = 0.62;
    g.add(glow);
  }
  return g;
}
