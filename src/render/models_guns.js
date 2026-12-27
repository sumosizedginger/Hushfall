// The flare cannon (weapon 1) and the Tidewarden scattergun (weapon 2), rebuilt: each in its OWN materials (guns_atlas, via gunkit.js), a body with a
// silhouette of its own, a fat grip and a fore-end a hand can
// close on, and the finger-ring fists and swept sleeves of the melee weapons instead of two boxes and two cylinders. The contract with the view is
// unchanged: { group, flash, pump, adsY, sleeveMat, sights }, `rig.sights` for the
// sight-line pose, the muzzle flash group, the pump group that slides. Pass { hands: false } for a gun on the ground (a pickup carries no arms).
// flare cannon: signal-yellow enamel and brass, a copper bell at the muzzle, a glass flare tube, a walnut grip and fore-end scattergun: blued steel,
// brass, walnut; hammers, a rib, a pump
import * as THREE from 'three';
import { atlas } from './atlasuv.js';
import { ironSights } from './weapon-sights.js';
import { slab, loft, screw, band, turned, trigger } from './gunshop.js';
import { gunKit, lathe, fist, muzzleFlash, part, rod, busyHand } from './gunkit.js';
import { dressFlare, dressScatter } from './gundress.js';
import { hammer as falls, glows } from './gunaction.js';
import { makePuffs } from './reload-anim.js';

const PI = Math.PI;
/** a grip: a swell, a waist, a flare at the heel (cell = its material), tilted back like a pistol grip */
const gripProfile = [
  [0.034, -0.09],
  [0.047, -0.055],
  [0.05, -0.005],
  [0.047, 0.045],
  [0.04, 0.09],
];

export function makeFlareCannon(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group(),
    // the flare in its glass glows signal red (it was the atlas's teal glass, the Hush's colour, which the art bible keeps for the Vael)
    glassMat = new THREE.MeshLambertMaterial({ color: 0xc0482a, emissive: 0x5a160a });
  const dbl = K.gmat.clone();
  dbl.side = THREE.DoubleSide;
  dbl.userData.atlas = 'guns';
  const barrel = G(new THREE.CylinderGeometry(0.052, 0.064, 0.62, 10), 2);
  barrel.rotation.x = -PI / 2;
  barrel.position.z = -0.3;
  g.add(barrel); // brass
  for (const z of [-0.16, -0.38]) {
    g.add(band(K, 2, 0.062, z, { w: 0.034, h: 0.012 }));
  } // brass bands
  const COLLAR = [
    [0.05, -0.045],
    [0.074, -0.045],
    [0.082, -0.037],
    [0.082, -0.012],
    [0.074, -0.006],
    [0.074, 0.006],
    [0.078, 0.012],
    [0.074, 0.035],
    [0.05, 0.04],
  ];
  g.add(turned(K, 3, COLLAR, -0.6)); // the front-sight seat: copper
  const HORN = [
    [0.094, -0.082],
    [0.104, -0.082],
    [0.109, -0.076],
    [0.109, -0.068],
    [0.1, -0.06],
    [0.086, -0.03],
    [0.076, 0.01],
    [0.071, 0.05],
    [0.068, 0.11],
  ];
  g.add(turned(K, 3, HORN, -0.74)); // rolled at the lip
  const bell = G(new THREE.CylinderGeometry(0.096, 0.05, 0.16, 12, 1, true), 8, dbl);
  bell.rotation.x = -PI / 2;
  bell.position.z = -0.74;
  g.add(bell); // the bell muzzle: it flares past the sight, below the sight line
  const FRAME = [
    [-0.145, -0.055],
    [-0.105, -0.095],
    [0.1, -0.095],
    [0.18, -0.045],
    [0.18, 0.03],
    [0.152, 0.055],
    [-0.125, 0.055],
    [-0.145, 0.035],
  ];
  g.add(slab(K, 4, FRAME, 0.17, { r: 0.009 })); // signal-yellow enamel, chipped
  const plate = G(new THREE.BoxGeometry(0.12, 0.025, 0.25), 2);
  plate.position.set(0, 0.065, 0.02);
  g.add(plate);
  for (const s of [-1, 1]) {
    const CHEEK = [
      [-0.095, -0.05],
      [-0.07, -0.075],
      [0.085, -0.075],
      [0.14, -0.035],
      [0.14, 0.012],
      [0.115, 0.035],
      [-0.08, 0.035],
      [-0.095, 0.015],
    ];
    g.add(slab(K, 2, CHEEK, 0.012, { x: s * 0.088 }));
    for (const [y, z] of [
      [-0.057, -0.06],
      [0.02, -0.077],
      [0.02, 0.112],
      [-0.057, 0.08],
    ])
      screw(K, g, s, 0.095, y, z);
  } // brass side plates
  const sights = ironSights(g, K.gmat, 15, { rearZ: 0.1, frontZ: -0.62, rearBase: 0.0775, frontBase: 0.082, line: 0.112 });
  // the stock drops from the back of the frame: with the gun at the eye you look down along it (it was a brass plank)
  const DROP = [
    [0.15, 0.036, 0.046, 0.038],
    [0.21, 0.01, 0.036, 0.034],
    [0.32, -0.052, 0.037, 0.044],
    [0.46, -0.138, 0.042, 0.062],
    [0.6, -0.222, 0.044, 0.078],
  ];
  g.add(loft(K, 0, DROP));
  g.add(
    loft(
      K,
      2,
      [
        [0.146, 0.034, 0.052, 0.043],
        [0.168, 0.026, 0.049, 0.041],
      ],
      { steps: 1 },
    ),
  ); // a brass ferrule
  g.add(
    loft(
      K,
      2,
      [
        [0.598, -0.222, 0.046, 0.081],
        [0.614, -0.23, 0.045, 0.08],
      ],
      { steps: 1 },
    ),
  );
  if (o.dress ?? o.hands !== false) dressFlare(K, g, DROP);
  const tube = new THREE.Mesh(atlas(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 8), 11), glassMat);
  tube.rotation.x = PI / 2;
  tube.position.set(-0.11, -0.02, 0.03);
  g.add(tube); // the flare tube
  const cap = G(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), 2);
  cap.rotation.x = PI / 2;
  cap.position.set(-0.11, -0.02, -0.085);
  g.add(cap);
  // the loading gate at the back of the tube: a brass lid on a hinge, a black mouth behind it
  const lid = G(new THREE.CylinderGeometry(0.031, 0.031, 0.012, 16), 2),
    nub = G(new THREE.SphereGeometry(0.009, 10, 8), 3),
    mouth = new THREE.Mesh(new THREE.CircleGeometry(0.0235, 18), new THREE.MeshBasicMaterial({ color: 0x0b0a0c })),
    collar = G(new THREE.TorusGeometry(0.028, 0.006, 8, 24), 2);
  lid.rotation.x = PI / 2;
  lid.position.set(-0.031, 0, 0.006);
  nub.position.set(-0.054, 0, 0.016);
  const gate = part(g, [lid, nub]);
  gate.position.set(-0.079, -0.02, 0.146);
  mouth.position.set(-0.11, -0.02, 0.1435);
  collar.position.set(-0.11, -0.02, 0.138);
  g.add(mouth, collar);
  const grip = lathe(K, 0, gripProfile);
  grip.position.set(0, -0.15, 0.12);
  grip.rotation.x = 0.3;
  g.add(grip); // walnut
  const guard = G(new THREE.TorusGeometry(0.042, 0.007, 4, 10, PI), 8);
  guard.rotation.set(0, PI / 2, PI);
  guard.position.set(0, -0.085, 0.045);
  g.add(guard);
  trigger(K, g, 0.055, -0.088);
  const fore = lathe(K, 0, [
    [0.032, -0.13],
    [0.05, -0.1],
    [0.055, 0],
    [0.05, 0.1],
    [0.032, 0.13],
  ]);
  fore.rotation.x = PI / 2;
  fore.position.set(0, -0.105, -0.24);
  g.add(fore); // a fore-end to cup
  let R = null,
    L = null,
    parts = null;
  if (o.hands !== false) {
    R = fist(K, g, { at: [0.0, -0.15, 0.12], rot: [0.3, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    L = busyHand(K, g, fist(K, g, { at: [0.0, -0.105, -0.24], rot: [PI / 2, 0, 0], shoulder: [-0.38, -0.8, 0.5], pole: [-0.5, -1, 0.1] }), ['pinch']);
    const wax = new THREE.MeshLambertMaterial({ color: 0xb8381e, emissive: 0x3a0c04 }),
      soot = new THREE.MeshLambertMaterial({ color: 0x2a2220, emissive: 0x080605 }),
      flare = (m, on) =>
        part(g, [rod(K, 2, 0.0225, 0.0225, 0.105, -0.018, m), rod(K, 2, 0.024, 0.024, 0.022, 0.044), rod(K, 2, 0.012, 0.02, 0.018, -0.079, m)], on),
      fresh = [flare(wax, false)],
      husk = flare(soot, false);
    parts = { gate, fresh, husk, held: [...fresh, husk] };
    parts.rest = () => {
      gate.rotation.y = 0;
      for (const m of parts.held) m.visible = false;
    };
  }
  const flash = new THREE.Group();
  flash.position.z = -0.86;
  flash.visible = false;
  g.add(flash);
  flash.add(muzzleFlash(0.13, 0xffb040, 0xfff4d0)); // look polish 7 (gunkit.js)
  const action = (t) => (gate.rotation.y = t < 0.4 ? 0.3 * Math.abs(Math.sin(t * 26)) * (1 - t / 0.4) ** 2 : 0); // the lid jumps on its hinge
  return { action, group: g, flash, pump: null, adsY: -0.067, sleeveMat: K.sleeveMat, sights, L, R, parts };
}

/** where on a hammer its spur goes: the outside of each */
const pin = (h, i) => {
  const o = new THREE.Group();
  o.position.set((i ? 1 : -1) * 0.034, 0, 0);
  h.add(o);
  return o;
};
/** a scattergun shell along z: a waxed red case, a brass head behind (the end the hammer strikes) */
const shell = (K, g, red, on) => part(g, [rod(K, 2, 0.0268, 0.0268, 0.1, -0.02, red), rod(K, 2, 0.0285, 0.0285, 0.03, 0.044)], on);

/** Double-barrelled shotgun: blued steel, walnut, brass; hammers on the receiver, a rib between the barrels, which hang on a hinge and break open. */
export function makeScattergun(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group();
  // everything in front of the hinge (the barrels, the rib, the bead, the fore-end) turns on it: `open` holds it, its parts keep the gun's own numbers
  const HINGE = [0, -0.05, -0.085],
    open = new THREE.Group(),
    barrels = new THREE.Group();
  open.position.set(...HINGE);
  barrels.position.set(-HINGE[0], -HINGE[1], -HINGE[2]);
  open.add(barrels);
  g.add(open);
  const black = new THREE.MeshBasicMaterial({ color: 0x0b0a0c }),
    lips = [],
    hammers = [];
  for (const x of [-0.032, 0.032]) {
    const b = G(new THREE.CylinderGeometry(0.029, 0.031, 0.605, 10), 1);
    b.rotation.x = -PI / 2;
    b.position.set(x, 0.005, -0.3775);
    barrels.add(b); // blued
    const MUZZLE = [
      [0.0225, -0.004],
      [0.0325, -0.004],
      [0.0345, -0.001],
      [0.0345, 0.016],
      [0.029, 0.02],
    ];
    const lip = turned(K, 1, MUZZLE, -0.68, 0.005),
      bore = new THREE.Mesh(new THREE.CircleGeometry(0.0235, 18), black);
    lip.position.x = x;
    bore.rotation.y = PI;
    bore.position.set(x, 0.005, -0.6805);
    barrels.add(lip, bore);
    lips.push(lip);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0245, 18), black);
    hole.position.set(x, 0.005, -0.0738);
    barrels.add(hole); // the chamber, seen when it hangs open
  }
  const glow = glows(K, barrels, lips);
  const breech = G(new THREE.BoxGeometry(0.128, 0.074, 0.05), 1);
  breech.position.set(0, -0.008, -0.1);
  barrels.add(breech);
  const rib = G(new THREE.BoxGeometry(0.03, 0.012, 0.58), 15);
  rib.position.set(0, 0.038, -0.39);
  barrels.add(rib);
  for (const z of [-0.52, -0.24]) {
    const HOOP = [
      [z - 0.015, 0.005, 0.069, 0.037],
      [z - 0.012, 0.005, 0.072, 0.04],
      [z + 0.012, 0.005, 0.072, 0.04],
      [z + 0.015, 0.005, 0.069, 0.037],
    ];
    barrels.add(loft(K, 2, HOOP, { sq: 3.4, steps: 1 }));
  } // brass bands
  const ACTION = [
    [-0.085, -0.07],
    [0.07, -0.07],
    [0.13, -0.052],
    [0.152, -0.02],
    [0.15, 0.022],
    [0.128, 0.05],
    [-0.085, 0.05],
  ];
  g.add(slab(K, 1, ACTION, 0.135, { r: 0.012, curve: 2 })); // the action body, rounded where it runs into the wood
  for (const s of [-1, 1]) {
    const LOCK = [
        [-0.06, -0.03],
        [-0.045, -0.054],
        [0.05, -0.054],
        [0.105, -0.034],
        [0.13, -0.006],
        [0.1, 0.018],
        [0.04, 0.034],
        [-0.045, 0.034],
        [-0.06, 0.015],
      ],
      COCK = [
        [0.0, -0.022],
        [0.024, -0.022],
        [0.022, 0.004],
        [0.03, 0.022],
        [0.046, 0.034],
        [0.04, 0.042],
        [0.018, 0.034],
        [0.002, 0.012],
      ];
    g.add(slab(K, 2, LOCK, 0.01, { x: s * 0.069 }));
    g.add(
      slab(
        K,
        2,
        LOCK.map(([z, y]) => [z * 0.72 + 0.008, y * 0.66 - 0.004]),
        0.005,
        { x: s * 0.0745, r: 0.0016 },
      ),
    ); // the engraved panel stands proud
    for (const [y, z] of [
      [-0.041, -0.044],
      [0.022, -0.046],
      [-0.005, 0.115],
    ])
      screw(K, g, s, 0.075, y, z, 0.006);
    const hammer = slab(K, 8, COCK, 0.016, { x: s * 0.034 });
    const cock = part(g, [hammer]); // it turns on its pin
    cock.position.set(0, 0.052, 0.112);
    hammer.position.y = 0.01;
    hammer.position.z = -0.012;
    hammers.push(cock);
  } // engraved plates, the hammers
  const sights = ironSights(g, K.gmat, 15, { rearZ: 0.1, frontZ: -0.66, rearBase: 0.0475, frontBase: 0.044, line: 0.0825, gap: 0.022 });
  for (const m of g.children.filter((c) => c.position.z === -0.66)) barrels.add(m); // the bead rides the barrels
  const lever = part(g, [G(new THREE.BoxGeometry(0.018, 0.012, 0.075), 2)]); // the top lever: the thumb pushes it over and the barrels drop
  lever.children[0].position.z = 0.03;
  lever.position.set(0, 0.056, 0.03);
  const fore = lathe(K, 0, [
    [0.03, -0.11],
    [0.052, -0.08],
    [0.058, 0],
    [0.052, 0.08],
    [0.03, 0.11],
  ]);
  fore.rotation.x = PI / 2;
  fore.scale.set(1, 1, 0.8);
  fore.position.set(0, -0.058, -0.26);
  barrels.add(fore);
  const grooves = G(new THREE.BoxGeometry(0.11, 0.012, 0.16), 15);
  grooves.position.set(0, -0.012, -0.26);
  barrels.add(grooves); // walnut fore-end under the barrels
  const WOOD = [
    [0.12, -0.02, 0.05, 0.05],
    [0.17, -0.032, 0.037, 0.043],
    [0.225, -0.046, 0.032, 0.036],
    [0.31, -0.06, 0.037, 0.05],
    [0.42, -0.078, 0.041, 0.065],
    [0.535, -0.095, 0.042, 0.077],
  ];
  g.add(loft(K, 0, WOOD)); // a wrist, a comb, a heel
  if (o.dress ?? o.hands !== false)
    dressScatter(
      K,
      g,
      WOOD,
      hammers.map((h, i) => pin(h, i)),
    );
  g.add(
    loft(
      K,
      8,
      [
        [0.533, -0.095, 0.044, 0.08],
        [0.549, -0.097, 0.043, 0.079],
      ],
      { steps: 1 },
    ),
  ); // the iron butt plate
  const bow = G(new THREE.TorusGeometry(0.044, 0.006, 6, 14, PI), 8);
  bow.rotation.set(0, PI / 2, PI);
  bow.position.set(0, -0.066, 0.055);
  g.add(bow);
  for (const z of [0.045, 0.075]) trigger(K, g, z, -0.07, { cell: 2, k: 0.85 }); // two barrels, two triggers
  const grip = lathe(K, 0, gripProfile);
  grip.position.set(0, -0.125, 0.14);
  grip.rotation.x = 0.3;
  g.add(grip);
  let R = null,
    L = null;
  let parts = null;
  if (o.hands !== false) {
    R = fist(K, g, { at: [0.0, -0.125, 0.14], rot: [0.3, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    L = busyHand(K, g, fist(K, g, { at: [0.0, -0.058, -0.26], rot: [PI / 2, 0, 0], shoulder: [-0.38, -0.8, 0.45], pole: [-0.5, -1, 0.1] }), ['pinch']);
    const red = new THREE.MeshLambertMaterial({ color: 0x8e2a1e, emissive: 0x240805 }),
      spent = [0, 1].map(() => shell(K, g, red, false)),
      fresh = [0, 1].map(() => shell(K, g, red, false)),
      puffs = makePuffs();
    for (const m of puffs) g.add(m);
    parts = { barrels: open, lever, spent, fresh, puffs, hammers, held: [...spent, ...fresh] };
    parts.rest = () => {
      open.rotation.x = 0;
      lever.rotation.y = 0;
      for (const h of hammers) h.rotation.x = 0;
      for (const m of [...parts.held, ...puffs]) m.visible = false;
    };
  }
  const flash = new THREE.Group();
  flash.position.z = -0.78;
  flash.visible = false;
  g.add(flash);
  flash.add(muzzleFlash(0.16, 0xffa030, 0xfff0c0, { blades: 8, cone: 0.6, wide: 1.5 })); // look polish 7 (gunkit.js)
  const action = (t) => hammers.forEach((h, i) => (h.rotation.x = -0.75 * falls(t - 0.012 * i, 0.3, 0.52)));
  return { action, glow, group: g, flash, pump: null, adsY: -0.048, sleeveMat: K.sleeveMat, sights, L, R, parts };
}
