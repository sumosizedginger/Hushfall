// What the five guns share, and nothing else: their own materials, and HANDS that look like hands. The outside critique: "the guns are still the same
// yellow glove on five thin sticks... Bigger in the frame.
// Different materials. A hand that looks like a hand." The guns' bodies are in models_guns.js / models_rivet.js / models_harpoon.js / models_arc.js;
// this is the kit they are made from.
// gunKit(tex, gunTex) tex = the weapon atlas (the hands, wraps and sleeves: cells 4, 8, 9), gunTex = guns_atlas (every gun's own steel, wood, brass,
// rubber...;). The gun material says userData.atlas = 'guns' so the
//                          node rasteriser can sample the right image when the rigs are built without textures.
// fist(K, ...) a sculpted hand (handshop.js) closed round a grip or a fore-end, and its arm (arms.js) from below the screen
import * as THREE from 'three';
import { atlas } from './atlasuv.js';
import { arm } from './arms.js';
import { bodyPaint, handGeometry, handMesh, wristOf } from './handshop.js';
import { chamfer, shade } from './gunshop.js';

const PI = Math.PI;

/**
 * every gun's materials: G(geometry, gunCell[, material]) a part of the gun, handMat the hands' paint, sleeveMat the forearms' (faded in the sights)
 */
export function gunKit(tex, gunTex) {
  const gmat = new THREE.MeshLambertMaterial({ map: gunTex ?? tex, emissive: 0x1a1410, vertexColors: true }); // (the corners carry the wear: gunshop.js)
  gmat.userData.atlas = 'guns';
  const G = (geom, cell, m = gmat) => new THREE.Mesh(atlas(smooth(geom), cell), m);
  return { G, gmat, handMat: bodyPaint(), sleeveMat: bodyPaint({ transparent: true, depthWrite: false }) };
}

/**
 * look polish 1: the held gun is drawn at the screen's resolution now, so a 10-sided barrel shows its facets: round parts get at least 20 sides
 * (cylinders, tori and lathes; everything else as it was)
 */
export function smooth(geom) {
  const g = rounder(geom);
  return g.attributes.color ? g : shade(g);
}
function rounder(geom) {
  const p = geom.parameters ?? {};
  if (geom.type === 'BoxGeometry') {
    geom.dispose();
    return chamfer(p.width, p.height, p.depth);
  }
  if (geom.type === 'CylinderGeometry' && p.radialSegments < 20) {
    geom.dispose();
    return new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, 20, p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength);
  }
  if (geom.type === 'TorusGeometry' && p.tubularSegments < 24) {
    geom.dispose();
    return new THREE.TorusGeometry(p.radius, p.tube, Math.max(p.radialSegments, 8), 24, p.arc);
  }
  if (geom.type === 'LatheGeometry' && p.segments < 20) {
    geom.dispose();
    return new THREE.LatheGeometry(p.points, 20, p.phiStart, p.phiLength);
  }
  return geom;
}

/**
 * LOOK POLISH 7: a muzzle flash that reads as fire, not two opaque balls (drawn crisp at the screen's resolution they showed every facet): a soft
 * glow, a flame cone thrown forward, five petals of fire
 * round the muzzle (the view turns the whole flash a random amount each shot, so no two are alike) and a white-hot core. All additive, none writes
 * depth. r = the old outer ball's radius.
 */
export function muzzleFlash(r, color, hot = 0xfff4d0, { blades = 5, cone = 1, wide = 1 } = {}) {
  const g = new THREE.Group(),
    add = (geom, c, op) => {
      const m = new THREE.Mesh(
        geom,
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      m.renderOrder = 5;
      g.add(m);
      return m;
    };
  for (const [k, op] of [
    [1.5, 0.09],
    [1.1, 0.12],
    [0.78, 0.18],
  ])
    add(new THREE.SphereGeometry(r * k, 16, 10), color, op); // the glow in three soft bands (one sphere showed a hard rim)
  const flame = add(new THREE.ConeGeometry(r * 0.62 * wide, r * 3.2 * cone, 14, 1, true), color, 0.4);
  flame.rotation.x = -Math.PI / 2;
  flame.position.z = -r * 1.5 * cone; // the flame thrown down the line of fire
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-r * 0.26, 0, 0, r * 0.26, 0, 0, 0, r * 2.1, 0], 3));
  for (let i = 0; i < blades; i++) {
    const m = add(blade, i % 2 ? hot : color, 0.62);
    m.rotation.z = i * ((Math.PI * 2) / blades) + (i % 2) * 0.35;
    m.scale.y = i % 2 ? 0.66 : 1;
  }
  add(new THREE.SphereGeometry(r * 0.5, 12, 8), hot, 1);
  g.userData.muzzle = true;
  return g;
}

/** a turned part along +y: `prof` = [radius, y] pairs up the axis (a grip's swell, a fore-end's belly), spun into a lathe */
export function lathe(K, cell, prof, sides = 20, m) {
  return K.G(
    new THREE.LatheGeometry(
      prof.map(([r, y]) => new THREE.Vector2(r, y)),
      sides,
    ),
    cell,
    m,
  );
}

/**
 * A hand closed round a grip, and the forearm that comes up from below the screen to it. `at` = the hand's centre in the gun's space, `rot` = how the closed hand is
 * turned (what it holds runs along the hand's y, handshop.js), `shoulder` = where the arm starts (also gun space, far below and behind), `pole` = which way the elbow
 * bends.
 * Everything is in the
 * gun's space, which the view scales (about 0.7), so a hand is drawn `k` times its size. The left hand under a fore-end (`rot` a quarter turn about x) has its palm
 * UP and its thumb on the near side; the right hand's index finger lies along the frame.
 */
export function fist(K, parent, { at, rot, shoulder, pole, k = 1.3, armParent = parent }) {
  const right = shoulder[0] > 0,
    h = handMesh(K.handMat, right ? 'trigger' : 'grip', !right);
  if (!right && Math.abs(rot[0]) > 1) {
    h.geometry = cradle();
    h.userData.wrist = h.geometry.userData.wrist;
  }
  h.scale.setScalar(k);
  h.position.set(...at);
  h.rotation.set(...rot);
  parent.add(h);
  const a = arm(K.sleeveMat, 0.066, 0.9, 0.9); // the cuff fades with the sleeve in the sights
  const w = wristOf(h);
  a.aim(shoulder, at, pole, w); // (at rest the arm comes up from below, out of the picture: only a busy hand pulls its elbow round)
  armParent.add(a.mesh);
  armParent.add(a.cuff);
  return { hand: h, arm: a, at, rot, shoulder, pole }; // (where it lives: reload-anim.js takes it away and brings it back)
}
let under = null;
/** the left hand's grip, turned over: the palm up under a fore-end */
function cradle() {
  if (under) return under;
  const g = handGeometry('grip', true),
    [x, y, z] = g.userData.wrist;
  under = g.clone().rotateZ(PI);
  under.userData = { ...g.userData, wrist: [-x, -y, z] };
  return under;
}

/** the shapes a busy hand takes (handshop.js), beside the glove it is at rest: reload-anim.js shows one of them at a time */
export function busyHand(K, g, h, shapes = ['pinch', 'cup']) {
  h.shapes = { glove: h.hand };
  for (const s of shapes) {
    const m = handMesh(K.handMat, s);
    m.scale.setScalar(1.2);
    m.visible = false;
    g.add((h.shapes[s] = m));
  }
  return h;
}

/** a round part lying along the barrel (its axis on z), for the things a hand holds: a shell, a flare, a bolt */
export function rod(K, cell, r0, r1, len, z = 0, m) {
  const o = K.G(new THREE.CylinderGeometry(r0, r1, len, 14), cell, m);
  o.rotation.x = -Math.PI / 2;
  o.position.z = z;
  return o;
}
/** several parts that move as one, added to the gun and hidden or not */
export function part(g, meshes, on = true) {
  const o = new THREE.Group();
  for (const m of meshes) o.add(m);
  o.visible = on;
  g.add(o);
  return o;
}
