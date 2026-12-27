// The Harpoon rifle (weapon 4): view model and world pickups. Kept in its own file, like the Riveter driver's.
// Same 4x4 painted atlas as the other guns (cells: 0/1 brass, 2 slate steel, 3 hide, 4 oilskin, 5 black iron, 6 teal, 7 wood).
import * as THREE from 'three';
import { atlas } from './atlasuv.js';
import { ironSights } from './weapon-sights.js';
import { slab, loft, screw, band as hoop, turned, trigger } from './gunshop.js';
import { dressHarpoon } from './gundress.js';
import { gunKit, lathe, fist, muzzleFlash, part, rod, busyHand } from './gunkit.js';

const PI = Math.PI,
  gripProfile = [
    [0.034, -0.09],
    [0.047, -0.055],
    [0.05, -0.005],
    [0.047, 0.045],
    [0.04, 0.09],
  ];

export function makeHarpoonRifle(tex, gunTex, o = {}) {
  const K = gunKit(tex, gunTex),
    { G } = K,
    g = new THREE.Group(),
    glow = new THREE.MeshLambertMaterial({ map: gunTex ?? tex, emissive: 0x0e5048 });
  glow.userData.atlas = 'guns';
  const barrel = G(new THREE.CylinderGeometry(0.021, 0.024, 0.84, 10), 8);
  barrel.rotation.x = -PI / 2;
  barrel.position.set(0, 0.005, -0.52);
  g.add(barrel); // black iron
  for (const z of [-0.2, -0.5, -0.8]) {
    g.add(hoop(K, 2, 0.0225, z, { w: 0.036, y: 0.005, h: 0.011 }));
  } // brass bands
  const CROWN = [
    [0.012, -0.05],
    [0.034, -0.05],
    [0.038, -0.044],
    [0.038, -0.028],
    [0.029, -0.024],
    [0.029, -0.008],
    [0.036, -0.004],
    [0.034, 0.03],
    [0.026, 0.045],
    [0.018, 0.045],
  ];
  g.add(turned(K, 15, CROWN, -0.93, 0.005));
  const IRON = [
    [-0.145, -0.02],
    [-0.12, -0.0625],
    [0.12, -0.0625],
    [0.185, -0.03],
    [0.185, 0.03],
    [0.165, 0.0525],
    [-0.13, 0.0525],
    [-0.145, 0.036],
  ];
  g.add(slab(K, 8, IRON, 0.095, { r: 0.008 }));
  for (const s of [-1, 1]) {
    g.add(
      slab(
        K,
        2,
        [
          [0.06, -0.036],
          [0.11, -0.036],
          [0.165, -0.01],
          [0.165, 0.012],
          [0.14, 0.03],
          [0.06, 0.03],
          [0.04, -0.003],
        ],
        0.007,
        { x: s * 0.048 },
      ),
    ); // the maker's plate
    for (const [y, z] of [
      [-0.024, 0.075],
      [0.018, 0.075],
      [0.002, 0.15],
    ])
      screw(K, g, s, 0.0525, y, z, 0.006);
  }
  const rail = G(new THREE.BoxGeometry(0.04, 0.012, 0.3), 2);
  rail.position.set(0, 0.058, 0.02);
  const slide = part(g, [rail]), // the brass cover runs back and the magazine lies open under it
    pit = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.003, 0.29), new THREE.MeshBasicMaterial({ color: 0x0b0a0c }));
  pit.position.set(0, 0.0525, 0.015);
  g.add(pit);
  // the cable reel under the action, wound with rope: it pays out line when the bolt leaves (spins about x)
  const spin = new THREE.Group();
  spin.position.set(0, -0.085, -0.22);
  g.add(spin);
  const drum = G(new THREE.CylinderGeometry(0.062, 0.062, 0.07, 14), 9);
  drum.rotation.z = PI / 2;
  spin.add(drum);
  for (const x of [-0.045, 0.045]) {
    const fl = G(new THREE.CylinderGeometry(0.078, 0.078, 0.012, 14), 8);
    fl.rotation.z = PI / 2;
    fl.position.x = x;
    spin.add(fl);
  }
  const hub = G(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), 2);
  hub.rotation.z = PI / 2;
  spin.add(hub);
  const crank = G(new THREE.BoxGeometry(0.01, 0.07, 0.012), 2);
  crank.position.set(0.075, 0.035, 0);
  spin.add(crank);
  // the bolt carriage slides back and forward after every shot (the view drives pump)
  const pump = new THREE.Group();
  g.add(pump);
  const carriage = G(new THREE.BoxGeometry(0.05, 0.05, 0.12), 8);
  carriage.position.set(0.055, 0.03, 0.0);
  pump.add(carriage);
  const knob = G(new THREE.SphereGeometry(0.02, 8, 6), 2);
  knob.position.set(0.1, 0.03, 0.04);
  pump.add(knob);
  // the harpoon in the muzzle: hidden while the action cycles (the view drives bolt), then it seats again
  const bolt = new THREE.Group();
  g.add(bolt);
  const shaft = G(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), 15);
  shaft.rotation.x = -PI / 2;
  shaft.position.set(0, 0.005, -1.0);
  bolt.add(shaft);
  const head = new THREE.Mesh(atlas(new THREE.ConeGeometry(0.026, 0.085, 6), 11), glow);
  head.rotation.x = -PI / 2;
  head.position.set(0, 0.005, -1.215);
  bolt.add(head);
  for (const a of [0, PI / 2]) {
    const barb = new THREE.Mesh(atlas(new THREE.BoxGeometry(0.05, 0.004, 0.03), 11), glow);
    barb.rotation.z = a;
    barb.position.set(0, 0.005, -1.17);
    bolt.add(barb);
  }
  // iron sights (weapon-sights.js): a blade at the muzzle and a peep ring behind; the pose lines the eye up through them
  const sights = ironSights(g, K.gmat, 15, { rearZ: 0.14, frontZ: -0.82, rearBase: 0.064, frontBase: 0.035, line: 0.103, gap: 0.02, post: 0.012, peep: true });
  const grip = lathe(K, 14, gripProfile);
  grip.position.set(0, -0.125, 0.16);
  grip.rotation.x = 0.3;
  g.add(grip); // leather-wrapped
  const OAK = [
    [0.165, -0.014, 0.038, 0.044],
    [0.225, -0.04, 0.029, 0.034],
    [0.32, -0.058, 0.034, 0.05],
    [0.44, -0.075, 0.037, 0.064],
    [0.535, -0.086, 0.037, 0.071],
  ];
  g.add(loft(K, 7, OAK, { grain: [0.4, 0.67] })); // bleached whaling oak
  if (o.dress ?? o.hands !== false) dressHarpoon(K, g, OAK, slide);
  g.add(
    loft(
      K,
      2,
      [
        [0.178, -0.017, 0.042, 0.047],
        [0.196, -0.025, 0.039, 0.044],
      ],
      { steps: 1 },
    ),
  );
  g.add(
    loft(
      K,
      6,
      [
        [0.533, -0.086, 0.039, 0.074],
        [0.558, -0.089, 0.037, 0.072],
      ],
      { steps: 1 },
    ),
  );
  const bow = G(new THREE.TorusGeometry(0.042, 0.006, 6, 14, PI), 8);
  bow.rotation.set(0, PI / 2, PI);
  bow.position.set(0, -0.06, 0.07);
  g.add(bow);
  trigger(K, g, 0.08, -0.062);
  const fore = lathe(K, 7, [
    [0.03, -0.13],
    [0.046, -0.1],
    [0.05, 0],
    [0.046, 0.1],
    [0.03, 0.13],
  ]);
  fore.rotation.x = PI / 2;
  fore.position.set(0, -0.075, -0.4);
  g.add(fore); // the oak fore-end
  let R = null,
    L = null,
    parts = null;
  if (o.hands !== false) {
    R = fist(K, g, { at: [0.0, -0.125, 0.16], rot: [0.3, PI / 2, 0], shoulder: [0.3, -0.85, 0.95], pole: [0.5, -1, 0.2] });
    L = busyHand(K, g, fist(K, g, { at: [0.0, -0.075, -0.4], rot: [PI / 2, 0, 0], shoulder: [-0.4, -0.8, 0.35], pole: [-0.5, -1, 0.1] }), ['pinch']);
    const dart = (on) => {
        const tip = new THREE.Mesh(atlas(new THREE.ConeGeometry(0.0165, 0.07, 10), 11), glow);
        tip.rotation.x = -PI / 2;
        tip.position.z = -0.145;
        return part(g, [rod(K, 15, 0.0075, 0.0075, 0.24, 0), rod(K, 2, 0.0115, 0.0115, 0.03, 0.1), tip], on);
      },
      fresh = [dart(false)],
      lying = dart(false);
    lying.position.set(0, 0.052, 0.03);
    parts = { slide, fresh, lying, held: [...fresh, lying] };
    parts.rest = () => {
      slide.position.z = 0;
      pump.position.z = 0;
      for (const m of parts.held) m.visible = false;
    };
  }
  const flash = new THREE.Group();
  flash.position.z = -1.0;
  flash.visible = false;
  g.add(flash);
  flash.add(muzzleFlash(0.1, 0x6ffff0, 0xf0fffc, { blades: 2, cone: 2.2, wide: 0.5 })); // look polish 7 (gunkit.js)
  return { group: g, flash, pump, spin, spinAxis: 'x', bolt, adsY: -0.048, sleeveMat: K.sleeveMat, sights, L, R, parts };
}

/** world pickups for the weapon and its ammunition */
export function makePickupHarpoon(kind, tex, weaponTex, gunTex) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x201810 }),
    g = new THREE.Group();
  const M = (geom, cell) => new THREE.Mesh(atlas(geom, cell), mat);
  if (kind === 'ammo_bolt') {
    const rack = M(new THREE.BoxGeometry(0.34, 0.1, 0.2), 1);
    rack.position.y = 0.08;
    g.add(rack);
    for (const z of [-0.06, 0, 0.06]) {
      const shaft = M(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 5), 2);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0, 0.17, z);
      g.add(shaft);
      const head = M(new THREE.ConeGeometry(0.03, 0.09, 6), 6);
      head.rotation.z = -Math.PI / 2;
      head.position.set(0.27, 0.17, z);
      g.add(head);
    }
    const band = M(new THREE.BoxGeometry(0.03, 0.14, 0.22), 5);
    band.position.set(-0.08, 0.15, 0);
    g.add(band);
  } else if (kind === 'weapon_harpoon') {
    const gun = makeHarpoonRifle(weaponTex || tex, gunTex, { hands: false }).group;
    gun.scale.setScalar(0.62);
    gun.rotation.set(0, Math.PI / 2, 0);
    gun.position.y = 0.34;
    g.add(gun);
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0x6ffff0 }));
    glow.position.y = 0.8;
    g.add(glow);
  }
  return g;
}
