// The Vael tuning-fork (weapon 9,): the gravity tool. view model and its world pickup. Everything the Vael make is an instrument, and a recovered
// tuning rig is the one that moves things: a brass resonator on a leather grip, a copper-wound
// coil, a hammered copper charge drum, and two long tines that sing, a teal orb between them that swells as the beam takes hold. guns_atlas cells
// (gunkit.js): 3 hammered copper, 8 iron, 10 polished lantern brass, 11 teal glass, 12 copper coil, 14 leather, 15 gunmetal.
// `tick(st)` is the view's per-frame hook for a rig that animates a part of itself (the tines and the orb): st = { t, beam 0..1 (the tractor is on),
// hold 0|1 (it holds something), punt 0..1 (the shock just went out) }.
import * as THREE from 'three';
import { gunKit, lathe, fist } from './gunkit.js';
import { slab, loft, screw, band, turned, trigger } from './gunshop.js';
import { bar, post } from './forge.js';

const PI = Math.PI;

export function makeFork(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group(),
    glow = new THREE.MeshLambertMaterial({ map: gunTex ?? tex, emissive: 0x168a7c });
  glow.userData.atlas = 'guns';
  // the resonator: a turned brass drum, open at the back like a horn
  g.add(
    turned(
      K,
      10,
      [
        [0.03, -0.2],
        [0.05, -0.2],
        [0.058, -0.19],
        [0.058, -0.165],
        [0.05, -0.155],
        [0.05, 0.085],
        [0.064, 0.095],
        [0.064, 0.115],
        [0.054, 0.125],
        [0.056, 0.15],
        [0.066, 0.185],
        [0.082, 0.21],
        [0.086, 0.214],
        [0.086, 0.222],
        [0.078, 0.222],
        [0.05, 0.17],
        [0.02, 0.16],
      ],
      0,
    ),
  );
  for (let i = 0; i < 15; i++) {
    const ring = G(new THREE.TorusGeometry(0.0555, 0.0074, 8, 26), 12);
    ring.position.z = -0.142 + i * 0.0152;
    g.add(ring);
  } // the copper coil, wound turn by turn
  // the spine the coil is clamped to: it carries the grip, the fore-handle and the drum
  const SPINE = [
    [-0.19, -0.05],
    [-0.19, -0.078],
    [-0.09, -0.086],
    [0.07, -0.086],
    [0.16, -0.076],
    [0.17, -0.05],
  ];
  g.add(slab(K, 15, SPINE, 0.036, { r: 0.005 }));
  for (const s of [-1, 1]) for (const z of [-0.16, 0.0, 0.14]) screw(K, g, s, 0.0185, -0.066, z, 0.006);
  trigger(K, g, 0.075, -0.082, { cell: 10 });
  // the yoke: where one bar of bronze becomes two
  g.add(band(K, 8, 0.05, -0.205, { w: 0.03, h: 0.01 }));
  g.add(
    bar(
      K,
      10,
      [
        [-0.066, 0, -0.33],
        [-0.064, 0, -0.27],
        [-0.04, 0, -0.232],
        [0, 0, -0.222],
        [0.04, 0, -0.232],
        [0.064, 0, -0.27],
        [0.066, 0, -0.33],
      ],
      [0.02, 0.025, 0.029, 0.025, 0.02],
      { n: 44 },
    ),
  );
  // the tines: square bars drawn thin toward a teal glass tip; they hum (tick drives their sway)
  const tines = [-1, 1].map((s) => {
    const t = new THREE.Group();
    t.position.set(s * 0.064, 0.0, -0.29);
    t.rotation.y = -s * 0.05;
    g.add(t); // splayed: a tine on the left leans left
    t.add(
      loft(
        K,
        10,
        [
          [-0.5, 0, 0.0125, 0.017],
          [-0.3, 0, 0.0145, 0.02],
          [-0.08, 0, 0.019, 0.026],
          [0, 0, 0.022, 0.028],
        ],
        { sq: 5 },
      ),
    );
    for (const z of [-0.1, -0.125, -0.15]) t.add(band(K, 12, 0.021, z, { w: 0.014, h: 0.005 }));
    t.add(band(K, 8, 0.017, -0.49, { w: 0.034, h: 0.008 }));
    const TIP = [
      [0.004, -0.13],
      [0.013, -0.115],
      [0.021, -0.085],
      [0.022, -0.04],
      [0.015, 0],
    ];
    t.add(turned(K, 11, TIP, -0.5, 0, glow));
    return t;
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshBasicMaterial({ color: 0x6ffff0 }));
  core.position.set(0, 0.0, -0.5);
  g.add(core); // the orb the beam is made in
  // the gimbal it hangs in: two brass arms off the yoke and a ring, clear of the tines
  for (const s of [-1, 1])
    g.add(
      bar(
        K,
        10,
        [
          [0, s * 0.02, -0.24],
          [0, s * 0.05, -0.32],
          [0, s * 0.052, -0.42],
          [0, s * 0.046, -0.5],
        ],
        [0.008, 0.006, 0.005],
        { n: 18, sides: 8 },
      ),
    );
  const ring = G(new THREE.TorusGeometry(0.046, 0.0055, 8, 28), 10);
  ring.rotation.y = PI / 2;
  ring.position.set(0, 0, -0.5);
  g.add(ring);
  // a hammered copper charge drum on the left, with a window of teal glass and a pipe into the coil
  const side = (o, x = -0.104) => {
    o.rotation.y = PI / 2;
    o.position.set(x, -0.03, 0.03);
    g.add(o);
  };
  side(
    turned(
      K,
      3,
      [
        [0.012, -0.062],
        [0.036, -0.058],
        [0.05, -0.044],
        [0.054, -0.026],
        [0.054, 0.026],
        [0.05, 0.044],
        [0.03, 0.056],
        [0.012, 0.06],
      ],
      0,
    ),
  );
  side(turned(K, 11, [[0.05, -0.012], [0.0565, -0.01], [0.0565, 0.01], [0.05, 0.012]], 0, 0, glow)); // prettier-ignore
  for (const x of [-0.12, -0.088]) side(band(K, 10, 0.053, 0, { w: 0.01, h: 0.006 }), x);
  g.add(
    bar(
      K,
      12,
      [
        [-0.158, -0.03, 0.03],
        [-0.176, -0.025, 0.0],
        [-0.16, 0.0, -0.09],
        [-0.1, 0.01, -0.15],
        [-0.05, 0.005, -0.175],
      ],
      [0.0085, 0.0085],
      { n: 28, sides: 10 },
    ),
  );
  const grip = lathe(K, 14, [
    [0.026, -0.098],
    [0.036, -0.09],
    [0.041, -0.055],
    [0.043, -0.01],
    [0.039, 0.035],
    [0.03, 0.075],
  ]);
  grip.position.set(0, -0.145, 0.125);
  grip.rotation.x = 0.3;
  g.add(grip); // stitched leather
  const butt = post(K, 10, [
    [0.004, -0.115],
    [0.026, -0.112],
    [0.033, -0.104],
    [0.033, -0.095],
    [0.027, -0.09],
  ]);
  butt.position.copy(grip.position);
  butt.rotation.x += 0.3;
  g.add(butt);
  const handle = lathe(K, 14, [
    [0.028, -0.085],
    [0.037, -0.07],
    [0.039, 0],
    [0.035, 0.05],
    [0.026, 0.066],
  ]);
  handle.position.set(0, -0.145, -0.125);
  g.add(handle); // the fore-handle
  if (o.hands !== false) {
    fist(K, g, { at: [0.0, -0.14, 0.12], rot: [0.3, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    fist(K, g, { at: [0.0, -0.14, -0.12], rot: [0, -PI / 2, 0], shoulder: [-0.4, -0.8, 0.5], pole: [-0.5, -1, 0.1] });
  }
  const flash = new THREE.Group();
  flash.position.z = -0.7;
  flash.visible = false;
  g.add(flash); // the punt's shock: two rings and a bright core
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xbafff2, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  for (const r of [0.12, 0.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 4, 20), ringMat);
    flash.add(ring);
  }
  flash.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xf0fffc })));
  const rig = { group: g, flash, pump: null, core, adsY: -0.048, sleeveMat: K.sleeveMat, tines, parts: { tines } };
  rig.tick = (st) => {
    // the tines hum, harder in the beam; the orb swells when it holds something
    const beam = st.beam ?? 0,
      hum = Math.sin((st.t ?? 0) * 46) * (0.012 + 0.05 * beam) + Math.sin((st.t ?? 0) * 71) * 0.02 * beam;
    tines.forEach((t, i) => {
      t.rotation.y = (i ? -1 : 1) * (0.05 + 0.04 * beam) + hum * (i ? 1 : -1);
      t.rotation.x = hum * 0.4;
    });
    core.scale.setScalar(1 + 0.12 * Math.sin((st.t ?? 0) * 9) + 0.5 * beam + 0.5 * (st.hold ?? 0) + 1.4 * (st.punt ?? 0));
  };
  return rig;
}

/** world pickup: the tuning rig lying where it was found */
export function makePickupFork(kind, tex, weaponTex, gunTex) {
  const g = new THREE.Group();
  if (kind === 'weapon_fork') {
    const gun = makeFork(weaponTex || tex, gunTex, { hands: false }).group;
    gun.scale.setScalar(0.6);
    gun.rotation.set(0, Math.PI / 2, 0);
    gun.position.y = 0.34;
    g.add(gun);
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0x6ffff0 }));
    glow.position.y = 0.8;
    g.add(glow);
  }
  return g;
}
