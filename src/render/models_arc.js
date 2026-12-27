// The Charge-arc lamp (weapon 5): view model and world pickups. Own file, like the other new guns'.
// Same 4x4 painted atlas as the other guns (cells: 0/1 brass, 2 slate steel, 3 hide, 4 oilskin, 5 black iron, 6 teal, 7 wood).
import * as THREE from 'three';
import { atlas } from './atlasuv.js';
import { ironSights } from './weapon-sights.js';
import { loft, band, turned, trigger } from './gunshop.js';
import { dressArc } from './gundress.js';
import { gunKit, lathe, fist, muzzleFlash, part, busyHand } from './gunkit.js';

const PI = Math.PI,
  gripProfile = [
    [0.034, -0.09],
    [0.047, -0.055],
    [0.05, -0.005],
    [0.047, 0.045],
    [0.04, 0.09],
  ];

export function makeArcLamp(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group();
  // the housing: a polished lantern body wound with copper coil, the glass bulb in a cage at the front on porcelain insulators, two electrodes beyond
  // it
  const body = G(new THREE.CylinderGeometry(0.058, 0.064, 0.34, 12), 10);
  body.rotation.x = -PI / 2;
  body.position.set(0, 0, -0.08);
  g.add(body);
  for (let i = 0; i < 9; i++) {
    const ring = G(new THREE.TorusGeometry(0.066, 0.0088, 6, 14), 3);
    ring.position.set(0, 0, -0.21 + i * 0.0205);
    g.add(ring);
  } // the coil: copper, wound turn against turn
  for (const z of [-0.232, -0.026]) g.add(band(K, 2, 0.063, z, { w: 0.018, h: 0.014 })); // the brass that holds it
  const CHINA = [
    [0.03, -0.034],
    [0.058, -0.034],
    [0.064, -0.028],
    [0.05, -0.02],
    [0.05, -0.016],
    [0.072, -0.01],
    [0.074, -0.004],
    [0.056, 0.004],
    [0.056, 0.008],
    [0.078, 0.014],
    [0.079, 0.021],
    [0.06, 0.03],
  ];
  g.add(turned(K, 13, CHINA, -0.27)); // a porcelain insulator, skirt over skirt, as on a power line
  // the back plate, and a gauge in it that looks at whoever holds the lamp: its needle drops with the charge
  const BACK = [
      [0.06, -0.012],
      [0.07, -0.008],
      [0.07, 0.006],
      [0.062, 0.012],
      [0.0, 0.012],
    ],
    BEZEL = [
      [0.02, -0.006],
      [0.034, -0.006],
      [0.034, 0.008],
      [0.0285, 0.012],
      [0.026, 0.006],
    ];
  g.add(turned(K, 2, BACK, 0.094), turned(K, 2, BEZEL, 0.112, 0.024));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.0275, 24), new THREE.MeshLambertMaterial({ color: 0xe8dcc0, emissive: 0x3a3428 }));
  face.material.userData.atlas = 'none';
  face.position.set(0, 0.024, 0.115);
  g.add(face);
  const ink = new THREE.MeshBasicMaterial({ color: 0x1a1210 });
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.9,
      t = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.006, 0.001), ink);
    t.position.set(-Math.sin(a) * 0.021, 0.024 + Math.cos(a) * 0.021, 0.1155);
    t.rotation.z = a;
    g.add(t);
  }
  const needle = new THREE.Group(),
    hand = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.022, 0.001), new THREE.MeshBasicMaterial({ color: 0xb02a18 }));
  hand.position.y = 0.007;
  needle.add(hand);
  needle.position.set(0, 0.024, 0.1165);
  g.add(needle);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshBasicMaterial({ color: 0xdfeaff }));
  core.position.set(0, 0, -0.35);
  g.add(core); // the bulb: it breathes, and flares when the arc fires
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4,
      rod = G(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 4), 15);
    rod.rotation.x = -PI / 2;
    rod.position.set(Math.cos(a) * 0.062, Math.sin(a) * 0.062, -0.35);
    g.add(rod);
  }
  for (const z of [-0.3, -0.43]) g.add(band(K, 2, 0.057, z, { w: 0.012, h: 0.012 })); // the cage's rings
  const cap = G(new THREE.CylinderGeometry(0.01, 0.06, 0.05, 10), 2);
  cap.rotation.x = -PI / 2;
  cap.position.set(0, 0, -0.46);
  g.add(cap);
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xbafff2 });
  for (const x of [-0.028, 0.028]) {
    const el = G(new THREE.CylinderGeometry(0.007, 0.01, 0.2, 6), 15);
    el.rotation.x = -PI / 2;
    el.position.set(x, 0, -0.58);
    g.add(el);
    const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014, 0), tipMat);
    tip.position.set(x, 0, -0.69);
    g.add(tip);
  }
  // the charge cell on the left, a brass drum with a glass band
  const SEAT = [-0.125, -0.02, 0.02],
    cell = (on, glass) => {
      const can = G(new THREE.CylinderGeometry(0.062, 0.062, 0.13, 12), 10),
        band = new THREE.Mesh(atlas(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 20), 11), glass),
        ears = [-1, 1].map((s) => {
          const e = G(new THREE.BoxGeometry(0.014, 0.02, 0.05), 12);
          e.position.set(-0.07, s * 0.03, 0);
          return e;
        }); // what the hand turns it by
      can.rotation.z = band.rotation.z = PI / 2;
      const o = part(g, [can, band, ...ears], on);
      o.position.set(...SEAT);
      return o;
    },
    glass = new THREE.MeshLambertMaterial({ color: 0x9ab4e8, emissive: 0x2a3a6a }),
    mag = cell(true, glass),
    cup = G(new THREE.CylinderGeometry(0.05, 0.056, 0.03, 16), 15);
  cup.rotation.z = PI / 2;
  cup.position.set(-0.062, -0.02, 0.02);
  g.add(cup); // the socket it twists into
  // how much life is in the lamp: 0 a dead bulb, 1 lit (the view sets it from the clip, the reload flickers it)
  const valves = (o.dress ?? o.hands !== false) ? dressArc(K, g) : null;
  const lit = { core: core.material.color.clone(), tip: tipMat.color.clone(), band: glass.color.clone(), glow: glass.emissive.clone() },
    power = (k) => {
      needle.rotation.z = 1.9 - 3.8 * Math.min(1, k * 0.86);
      core.material.color.copy(lit.core).multiplyScalar(0.1 + 0.9 * k);
      tipMat.color.copy(lit.tip).multiplyScalar(0.12 + 0.88 * k);
      glass.color.copy(lit.band).multiplyScalar(0.25 + 0.75 * k);
      glass.emissive.copy(lit.glow).multiplyScalar(k);
      valves?.(k);
      power.now = k;
    };
  power.now = 1;
  const saddle = G(new THREE.BoxGeometry(0.05, 0.03, 0.05), 15);
  saddle.position.set(0, 0.07, 0.02);
  g.add(saddle); // what the rear sight stands on
  const sights = ironSights(g, K.gmat, 15, { rearZ: 0.02, frontZ: -0.46, rearBase: 0.078, frontBase: 0.06, line: 0.113, gap: 0.024 });
  const conduit = G(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), 12);
  conduit.rotation.x = PI / 2 + 0.1;
  conduit.position.set(0, -0.035, 0.27);
  g.add(conduit); // a copper conduit runs back to the shoulder
  for (let i = 0; i < 4; i++) g.add(band(K, 2, 0.019, 0.15 + i * 0.075, { w: 0.014, y: -0.023 - i * 0.0075, h: 0.006 }));
  g.add(
    loft(
      K,
      14,
      [
        [0.4, -0.048, 0.03, 0.04],
        [0.418, -0.05, 0.038, 0.062],
        [0.445, -0.053, 0.037, 0.06],
      ],
      { steps: 2 },
    ),
  );
  const grip = lathe(K, 14, gripProfile);
  grip.position.set(0, -0.13, 0.12);
  grip.rotation.x = 0.3;
  g.add(grip); // stitched leather
  const bow = G(new THREE.TorusGeometry(0.04, 0.006, 6, 14, PI), 2);
  bow.rotation.set(0, PI / 2, PI);
  bow.position.set(0, -0.055, 0.03);
  g.add(bow);
  trigger(K, g, 0.045, -0.05);
  const handle = lathe(K, 14, [
    [0.03, -0.09],
    [0.043, -0.06],
    [0.046, 0],
    [0.043, 0.06],
    [0.03, 0.09],
  ]);
  handle.position.set(0, -0.12, -0.16);
  g.add(handle); // a carrying handle under the housing
  const strap = G(new THREE.TorusGeometry(0.06, 0.008, 4, 12, PI), 10);
  strap.rotation.set(0, PI / 2, 0);
  strap.position.set(0, -0.045, -0.16);
  g.add(strap);
  let R = null,
    L = null,
    parts = null;
  if (o.hands !== false) {
    R = fist(K, g, { at: [0.0, -0.13, 0.12], rot: [0.3, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    L = busyHand(K, g, fist(K, g, { at: [0.0, -0.12, -0.16], rot: [0, -PI / 2, 0], shoulder: [-0.4, -0.8, 0.5], pole: [-0.5, -1, 0.1] }), ['cup']);
    const next = cell(false, new THREE.MeshBasicMaterial({ color: 0xbcd4ff }));
    parts = { mag, next, power, held: [next] };
    parts.rest = () => {
      mag.visible = true;
      mag.position.set(...SEAT);
      mag.rotation.set(0, 0, 0);
      next.visible = false;
    };
  }
  const flash = new THREE.Group();
  flash.position.z = -0.7;
  flash.visible = false;
  g.add(flash);
  flash.add(muzzleFlash(0.09, 0x6ffff0, 0xf0fffc)); // look polish 7 (gunkit.js)
  return { group: g, flash, pump: null, core, adsY: -0.048, sleeveMat: K.sleeveMat, sights, L, R, parts };
}

/** world pickups for the lamp and its charge cells */
export function makePickupArc(kind, tex, weaponTex, gunTex) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x201810 }),
    g = new THREE.Group();
  const M = (geom, cell) => new THREE.Mesh(atlas(geom, cell), mat);
  if (kind === 'ammo_cell') {
    for (const [x, z] of [
      [-0.09, 0],
      [0.09, 0.02],
    ]) {
      const can = M(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 9), 1);
      can.position.set(x, 0.17, z);
      g.add(can);
      const band = M(new THREE.CylinderGeometry(0.074, 0.074, 0.07, 9), 6);
      band.position.set(x, 0.2, z);
      g.add(band);
      const cap = M(new THREE.CylinderGeometry(0.03, 0.04, 0.05, 7), 5);
      cap.position.set(x, 0.345, z);
      g.add(cap);
    }
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ color: 0xdfeaff }));
    glow.position.y = 0.5;
    g.add(glow);
  } else if (kind === 'weapon_arc') {
    const gun = makeArcLamp(weaponTex || tex, gunTex, { hands: false }).group;
    gun.scale.setScalar(0.7);
    gun.rotation.set(0, Math.PI / 2, 0);
    gun.position.y = 0.34;
    g.add(gun);
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xdfeaff }));
    glow.position.y = 0.8;
    g.add(glow);
  }
  return g;
}
