// The Harbour carbine (weapon 7,): view model and world pickups. Its own file, like the other guns'. guns_atlas cells (gunkit.js): 0 walnut, 1 blued
// steel, 2 brass, 4 yellow enamel, 5 stamped steel, 6 black rubber, 8 pitted iron, 14 leather, 15 gunmetal.
// A harbour guard's rifle: blued steel and walnut, a yellow enamel band on the hand-guard (the guard's colour), a curved magazine, an aperture rear
// sight and a blade; the pose lines the eye up through them (weapon-sights.js).
import * as THREE from 'three';
import { atlas } from './atlasuv.js';
import { ironSights } from './weapon-sights.js';
import { slab, loft, screw, band as hoop, turned, trigger } from './gunshop.js';
import { dressCarbine } from './gundress.js';
import { cycle, glows } from './gunaction.js';
import { gunKit, lathe, fist, muzzleFlash, part, busyHand } from './gunkit.js';

const PI = Math.PI;

export function makeCarbine(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group();
  const FRAME = [
    [-0.15, -0.02],
    [-0.138, -0.048],
    [-0.074, -0.066],
    [0.046, -0.066],
    [0.062, -0.052],
    [0.15, -0.052],
    [0.192, -0.026],
    [0.192, 0.03],
    [0.174, 0.05],
    [-0.138, 0.05],
    [-0.15, 0.038],
  ];
  g.add(slab(K, 1, FRAME, 0.078, { r: 0.007 }));
  for (const s of [-1, 1])
    for (const [y, z] of [
      [-0.03, -0.12],
      [-0.034, 0.075],
      [0.0, 0.165],
    ])
      screw(K, g, s, 0.04, y, z, 0.0065);
  const lever = slab(
    K,
    2,
    [
      [-0.008, -0.008],
      [0.03, -0.004],
      [0.032, 0.004],
      [-0.008, 0.008],
    ],
    0.007,
    { x: -0.042 },
  );
  lever.position.y = -0.018;
  lever.position.z = 0.115;
  g.add(lever); // the safety, by the thumb // blued steel receiver
  const cover = G(new THREE.BoxGeometry(0.058, 0.02, 0.3), 15);
  cover.position.set(0, 0.056, 0.03);
  g.add(cover); // the dust cover along the top
  const port = G(new THREE.BoxGeometry(0.008, 0.045, 0.1), 8);
  port.position.set(0.04, 0.012, 0.0);
  g.add(port); // the ejection port, a dark slot on the right
  const barrel = G(new THREE.CylinderGeometry(0.0155, 0.0175, 0.62, 10), 1);
  barrel.rotation.x = -PI / 2;
  barrel.position.set(0, 0.012, -0.5);
  g.add(barrel);
  const guard = lathe(
    K,
    0,
    [
      [0.03, -0.18],
      [0.04, -0.15],
      [0.043, 0],
      [0.04, 0.15],
      [0.03, 0.18],
    ],
    12,
  );
  guard.rotation.x = PI / 2;
  guard.position.set(0, 0.0, -0.3);
  g.add(guard); // the walnut hand-guard
  const band = G(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 12), 4);
  band.rotation.x = -PI / 2;
  band.position.set(0, 0.0, -0.37);
  g.add(band); // the guard's yellow band
  const gas = G(new THREE.CylinderGeometry(0.0095, 0.0095, 0.34, 6), 15);
  gas.rotation.x = -PI / 2;
  gas.position.set(0, 0.043, -0.42);
  g.add(gas); // a gas tube over the barrel
  const block = G(new THREE.BoxGeometry(0.03, 0.03, 0.05), 15);
  block.position.set(0, 0.034, -0.62);
  g.add(block); // the front sight's block
  const BRAKE = [
    [0.012, -0.042],
    [0.024, -0.042],
    [0.0265, -0.038],
    [0.0265, -0.02],
    [0.0185, -0.018],
    [0.0185, -0.008],
    [0.0265, -0.006],
    [0.0265, 0.008],
    [0.0185, 0.01],
    [0.0185, 0.02],
    [0.0255, 0.022],
    [0.0245, 0.038],
    [0.015, 0.042],
  ];
  const glow = glows(K, g, [turned(K, 2, BRAKE, -0.84, 0.012)]);
  g.add(hoop(K, 15, 0.0175, -0.52, { w: 0.022, y: 0.012, h: 0.006 })); // a brass muzzle brake
  for (const s of [-1, 1])
    for (const z of [-0.2, -0.25, -0.3]) {
      const vent = G(new THREE.BoxGeometry(0.006, 0.011, 0.034), 8);
      vent.position.set(s * 0.0415, 0.012, z);
      g.add(vent);
    } // the hand-guard breathes
  const sights = ironSights(g, K.gmat, 15, { rearZ: 0.14, frontZ: -0.62, rearBase: 0.0475, frontBase: 0.049, line: 0.1, gap: 0.0185, post: 0.011, peep: true });
  // the curved magazine: three boxes stepping forward as they go down, stamped steel with a leather-wrapped base plate
  const SEAT = [0, -0.115, -0.025],
    magazine = (on, full) => {
      const list = [
        [-0.075, -0.015, 0.0],
        [-0.12, -0.03, 0.14],
        [-0.162, -0.05, 0.28],
      ].map(([y, z, rx]) => {
        const m = G(new THREE.BoxGeometry(0.052, 0.058, 0.084), 15);
        m.position.set(0, y - SEAT[1], z - SEAT[2]);
        m.rotation.x = rx;
        return m;
      });
      for (const [y, z, rx] of [
        [-0.12, -0.03, 0.14],
        [-0.158, -0.049, 0.28],
      ])
        for (const d of [-0.022, 0.022]) {
          const rib = G(new THREE.BoxGeometry(0.057, 0.05, 0.012), 1);
          rib.position.set(0, y - SEAT[1] - Math.sin(rx) * d, z - SEAT[2] + Math.cos(rx) * d);
          rib.rotation.x = rx;
          list.push(rib);
        } // pressed ribs
      const plate = G(new THREE.BoxGeometry(0.058, 0.014, 0.09), 14);
      plate.position.set(0, -0.196 - SEAT[1], -0.062 - SEAT[2]);
      plate.rotation.x = 0.28;
      list.push(plate);
      if (full)
        for (const x of [-0.009, 0.009]) {
          const r = G(new THREE.CylinderGeometry(0.008, 0.009, 0.07, 10), 2);
          r.rotation.x = -PI / 2;
          r.position.set(x, 0.074 + (x > 0 ? 0.005 : 0), 0.008);
          list.push(r);
        } // the top two rounds, seen in a full one
      const o = part(g, list, on);
      o.position.set(...SEAT);
      return o;
    },
    mag = magazine(true, false);
  const well = G(new THREE.BoxGeometry(0.064, 0.02, 0.098), 15);
  well.position.set(0, -0.062, -0.013);
  g.add(well);
  // the charging handle on the left: an empty rifle is cocked again by hand
  const stem = G(new THREE.BoxGeometry(0.03, 0.01, 0.014), 15),
    knob = G(new THREE.SphereGeometry(0.0125, 12, 8), 2);
  stem.position.set(-0.048, 0.034, -0.03);
  knob.position.set(-0.066, 0.034, -0.03);
  const handle = part(g, [stem, knob]);
  const slot = G(new THREE.BoxGeometry(0.004, 0.012, 0.14), 8);
  slot.position.set(-0.039, 0.034, 0.02);
  g.add(slot);
  const grip = lathe(K, 6, [
    [0.03, -0.09],
    [0.042, -0.06],
    [0.044, 0],
    [0.041, 0.05],
    [0.032, 0.09],
  ]);
  grip.position.set(0, -0.115, 0.15);
  grip.rotation.x = 0.32;
  g.add(grip); // black rubber, checkered
  const tg = G(new THREE.TorusGeometry(0.04, 0.006, 4, 10, PI), 1);
  tg.rotation.set(0, PI / 2, PI);
  tg.position.set(0, -0.065, 0.05);
  g.add(tg); // trigger guard
  trigger(K, g, 0.06, -0.05);
  const WOOD = [
    [0.18, -0.008, 0.031, 0.038],
    [0.235, -0.03, 0.024, 0.031],
    [0.31, -0.042, 0.029, 0.047],
    [0.42, -0.057, 0.032, 0.059],
    [0.545, -0.074, 0.033, 0.07],
  ];
  g.add(loft(K, 0, WOOD)); // one piece of walnut, from the receiver to the shoulder (it once hung 6 cm behind the gun: tests/gun-joined.test.js)
  g.add(
    loft(
      K,
      2,
      [
        [0.186, -0.008, 0.035, 0.043],
        [0.204, -0.015, 0.033, 0.041],
      ],
      { steps: 1 },
    ),
  ); // a brass collar where wood meets steel
  g.add(
    loft(
      K,
      6,
      [
        [0.543, -0.074, 0.035, 0.073],
        [0.57, -0.078, 0.033, 0.071],
      ],
      { steps: 1 },
    ),
  );
  const swivel = G(new THREE.TorusGeometry(0.014, 0.0035, 4, 8), 2);
  swivel.position.set(0.03, -0.075, 0.5);
  swivel.rotation.y = PI / 2;
  g.add(swivel);
  let R = null,
    L = null,
    parts = null;
  if (o.hands !== false) {
    R = fist(K, g, { at: [0.0, -0.115, 0.15], rot: [0.32, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    // the left hand under the hand-guard
    L = busyHand(K, g, fist(K, g, { at: [0.0, -0.035, -0.32], rot: [PI / 2, 0, 0], shoulder: [-0.4, -0.8, 0.4], pole: [-0.5, -1, 0.1] }), [
      'cup',
      'flat',
      'pinch',
    ]);
    const next = magazine(false, true);
    parts = { mag, next, handle, held: [next] };
    parts.rest = () => {
      mag.visible = true;
      mag.position.set(...SEAT);
      mag.rotation.set(0, 0, 0);
      next.visible = false;
      handle.position.z = 0;
    };
  }
  const loose = (o.dress ?? o.hands !== false) ? dressCarbine(K, g, WOOD) : null,
    action = (t) => (handle.position.z = 0.075 * cycle(t, 0.025, 0.06)); // the bolt goes back and home with every shot
  const flash = new THREE.Group();
  flash.position.z = -0.92;
  flash.visible = false;
  g.add(flash);
  flash.add(muzzleFlash(0.06, 0xffb040, 0xfff4c8, { blades: 3, cone: 1.5, wide: 0.7 })); // look polish 7 (gunkit.js)
  return { action, glow, loose, group: g, flash, pump: null, adsY: -0.048, sleeveMat: K.sleeveMat, sights, L, R, parts };
}

/** world pickups: the carbine and its rounds */
export function makePickupCarbine(kind, tex, weaponTex, gunTex) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x201810 }),
    g = new THREE.Group();
  const M = (geom, cell) => new THREE.Mesh(atlas(geom, cell), mat);
  if (kind === 'ammo_round') {
    const box = M(new THREE.BoxGeometry(0.3, 0.14, 0.2), 1);
    box.position.y = 0.09;
    g.add(box); // a cartridge box
    const lid = M(new THREE.BoxGeometry(0.31, 0.03, 0.21), 8);
    lid.position.y = 0.175;
    g.add(lid);
    for (const [x, z] of [
      [-0.07, -0.05],
      [0.0, -0.05],
      [0.07, -0.05],
      [-0.035, 0.05],
      [0.035, 0.05],
    ]) {
      const r = M(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 5), 2);
      r.position.set(x, 0.24, z);
      g.add(r);
    }
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    glow.position.y = 0.46;
    g.add(glow);
  } else if (kind === 'weapon_carbine') {
    const gun = makeCarbine(weaponTex || tex, gunTex, { hands: false }).group;
    gun.scale.setScalar(0.62);
    gun.rotation.set(0, Math.PI / 2, 0);
    gun.position.y = 0.34;
    g.add(gun);
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    glow.position.y = 0.8;
    g.add(glow);
  }
  return g;
}
