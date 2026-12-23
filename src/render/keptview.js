// THE KEPT: your own body, back out of the pod (src/engine/podbell.js). It is an ordinary creature's rig dressed as Ines: her sou'wester, her lantern at
// the hip, and in the hand the gun you died holding. No bell on it: it drops the gun. Render only.
import * as THREE from 'three';

const lam = (color) => new THREE.MeshLambertMaterial({ color }),
  OIL = 0xd8a32c, // the yellow of her oilskin: nothing else in the game that walks is this colour
  IRON = 0x3c4450,
  WOOD = 0x7a4a26;

function gunOf(id) {
  const g = new THREE.Group(),
    add = (geo, color, x, y, z, rx = 0) => {
      const m = new THREE.Mesh(geo, lam(color));
      m.position.set(x, y, z);
      m.rotation.x = rx;
      g.add(m);
    },
    tube = (r, len) => new THREE.CylinderGeometry(r, r, len, 7).rotateX(Math.PI / 2);
  if (id === 'flare') {
    add(tube(0.055, 0.42), 0xc8552a, 0, 0, 0.2);
    add(tube(0.075, 0.08), IRON, 0, 0, 0.42);
    add(new THREE.BoxGeometry(0.05, 0.2, 0.08), WOOD, 0, -0.12, 0);
  } else {
    for (const x of [-0.035, 0.035]) add(tube(0.034, 0.85), IRON, x, 0.02, 0.45);
    add(new THREE.BoxGeometry(0.11, 0.09, 0.3), WOOD, 0, -0.04, 0.35);
    add(new THREE.BoxGeometry(0.09, 0.12, 0.42), WOOD, 0, -0.06, -0.2, 0.25);
  }
  return g;
}
const hide = (o) => o && (o.visible = false);

export function dressKept(v, kind, gun) {
  const J = v.J,
    hand = J[kind === 'bellhand' ? 'hb' : 'bell'];
  for (const c of [...(hand?.children ?? [])]) hide(c);
  for (const c of [...(J.hatJ?.children ?? [])]) hide(c);
  if (hand && kind === 'bellhand') {
    const g = gunOf(gun);
    g.position.y = -0.04;
    g.rotation.x = Math.PI / 2; // along the arm: it points where the arm does
    g.scale.setScalar(gun === 'flare' ? 0.9 : 0.78);
    g.updateMatrix();
    for (const m of [...g.children]) {
      m.applyMatrix4(g.matrix);
      hand.add(m);
    } // straight on the hand: it falls out of it as his bell would (impactfx.js)
  }
  // the sou'wester: a dome, a brim that is long behind
  const hat = new THREE.Group(),
    dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), lam(OIL)),
    brim = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.235, 0.1, 12, 1, true), new THREE.MeshLambertMaterial({ color: OIL, side: THREE.DoubleSide }));
  brim.position.set(0, -0.045, -0.05);
  brim.rotation.x = -0.22; // up over the eyes, down over the collar
  brim.scale.z = 1.35;
  hat.add(dome, brim);
  hat.position.set(0, kind === 'bellhand' ? 0.15 : 0.12, -0.01);
  hat.rotation.x = -0.1;
  J.head?.add(hat);
  // the cape of the oilskin over the shoulders
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.3, 10, 1, true), new THREE.MeshLambertMaterial({ color: OIL, side: THREE.DoubleSide }));
  cape.position.set(0, 0.55, 0);
  cape.scale.z = 0.8;
  J.spine?.add(cape);
  const lamp = new THREE.Group();
  lamp.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), new THREE.MeshBasicMaterial({ color: 0xffdf9a })));
  for (const y of [-0.09, 0.09]) lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 8).translate(0, y, 0), lam(IRON)));
  lamp.position.set(-0.24, -0.12, 0.08);
  J.hips?.add(lamp);
}
