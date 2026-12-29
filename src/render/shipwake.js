// SHE WAKES (the Ferry Terminal; after the owner's second play, 2026-12-29: the biggest lever of the level was a light switch and nothing answered it). Two hands let go
// of the chain, the great wheel spins, and across the water the last boat answers: her horn, then light after light along her side from the stern to the bow, her
// house over it, the lamp on her mast. Drawn only; the moment is the winch's own, and a loaded save finds her awake.
import * as THREE from 'three';
import { Kit } from './props_quay.js';

const IRON = 0x33363c,
  BRASS = 0xb08a48,
  RUST = 0x8a4a2c,
  WAKE = 3.2; // seconds until the last of her lamps burns

/** the winch on its wall: { group, lamp, lever, turn(used, dt) }, as a wall switch is (levelmesh.js): the origin 1.35 m over the floor, +z into the room */
export function winchWall() {
  const group = new THREE.Group(),
    k = new Kit({});
  // two timbers up the wall, the plate between them, and overhead the brackets that carry the drum
  for (const x of [-0.92, 0.92]) k.box('plain', 0.2, 3.35, 0.14, (_x, y) => [0.3, 0.2, 0.13].map((v) => v * (0.8 + 0.2 * Math.sin(y * 9))), [x, 0.34, 0.07]);
  k.box('plain', 1.64, 1.5, 0.05, 0x24282c, [0, 0, 0.03]);
  for (const x of [-0.74, 0.74]) for (const y of [-0.66, 0, 0.66]) k.ball('plain', 0.035, BRASS, [x, y, 0.06], [1, 1, 0.6], 6); // prettier-ignore
  for (const x of [-0.92, 0.92]) {
    k.bar('plain', [x, 1.32, 0.1], [x, 1.32, 0.72], 0.1, IRON);
    k.bar('plain', [x, 0.86, 0.12], [x, 1.3, 0.62], 0.07, IRON);
  }
  for (const x of [-0.3, 0.3]) k.box('plain', 0.18, 0.3, 0.1, IRON, [x, 1.86, 0.05]); // (where the chain goes out through the wall)
  k.box('plain', 0.3, 0.3, 0.06, IRON, [0, 0.86, 0.05]);
  k.add('plain', new THREE.TorusGeometry(0.1, 0.022, 8, 18), BRASS, [0, 0.86, 0.085]);
  k.bar('plain', [0.1, 0.96, 0.05], [0.3, 1.72, 0.05], 0.025, IRON); // its wire
  for (const x of [-0.92, 0.92]) k.box('plain', 0.34, 0.16, 0.26, IRON, [x, -1.27, 0.12]); // the shoes of the timbers
  group.add(k.group());
  // the drum with the chain on it, turning about x
  const d = new Kit({});
  d.add('plain', new THREE.CylinderGeometry(0.22, 0.22, 1.66, 14), 0x5a4030, [0, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 10; i++) d.add('plain', new THREE.TorusGeometry(0.26, 0.042, 6, 14), i % 2 ? RUST : IRON, [-0.62 + i * 0.138, 0, 0], [0, Math.PI / 2, 0]);
  for (const x of [-0.78, 0.78]) d.add('plain', new THREE.CylinderGeometry(0.4, 0.4, 0.06, 18), IRON, [x, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    d.box('plain', 0.07, 0.09, 0.09, BRASS, [0.78, Math.sin(a) * 0.42, Math.cos(a) * 0.42], [-a, 0, 0]);
  }
  const drum = d.group();
  drum.position.set(0, 1.32, 0.5);
  group.add(drum);
  // the wheel two hands turn, on the plate, and its one red grip
  const h = new Kit({});
  h.add('plain', new THREE.TorusGeometry(0.52, 0.05, 8, 28), BRASS, [0, 0, 0.16]);
  h.add('plain', new THREE.CylinderGeometry(0.11, 0.13, 0.2, 14), IRON, [0, 0, 0.12], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.26;
    h.bar('plain', [0, 0, 0.15], [Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.16], 0.045, i % 2 ? IRON : BRASS);
    h.ball('plain', 0.055, IRON, [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.16], [1, 1, 1], 8);
  }
  const lever = h.group(),
    knob = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), new THREE.MeshLambertMaterial({ color: 0xd02a1a, emissive: 0x5a0e06 }));
  knob.position.set(0, 0.52, 0.27);
  lever.add(knob);
  group.add(lever);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4a3a }));
  lamp.position.set(0, 0.86, 0.1);
  group.add(lamp);
  let spin = 0,
    was = null;
  return {
    group,
    lamp,
    lever: null,
    /** let go it runs away, and slows until the last of the chain is out */
    turn(used, dt) {
      if (used && was === false) spin = 15;
      was = !!used;
      if (spin <= 0.05) return;
      lever.rotation.z -= spin * dt;
      drum.rotation.x += spin * 0.8 * dt;
      spin *= Math.exp(-0.62 * dt);
    },
  };
}

/** the lamps of a ship as FERRY.ship measures her (works_ferry.js): [x, y, z, size, when 0..1] from the stern to the bow */
export function shipLamps(Q) {
  const [z0, z1] = Q.z,
    out = [],
    when = (z) => (z1 - z) / (z1 - z0);
  for (let z = z0 + 1.2; z < z1; z += 2.7) if (z < Q.gap[0] - 1 || z > Q.gap[1] + 1) out.push([Q.west - 0.15, 7.05, z, 0.29, when(z)]);
  for (let z = z0 + 4.2; z < z1 - 3.8; z += 1.9) out.push([Q.x[0] + 1.54, Q.roof + 2.15, z, 0.42, 0.25 + 0.6 * when(z)]);
  out.push([(Q.x[0] + Q.x[1]) / 2, Q.roof + 12.2, z0 + 3.6, 0.5, 1]);
  return out;
}

export class ShipWake {
  constructor(scene, Q, winch) {
    this.scene = scene;
    this.winch = winch;
    this.lamps = shipLamps(Q);
    this.at = null;
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffc468 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), this.mat, this.lamps.length);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    // over her ramp, for whoever comes up on the stage
    this.light = new THREE.PointLight(0xffb860, 0, 26, 2);
    this.light.position.set(Q.west - 2.4, 6.6, (Q.gap[0] + Q.gap[1]) / 2);
    this.m = new THREE.Matrix4();
    scene.add(this.mesh, this.light);
  }
  /** how far each lamp has come, 0..1, `s` seconds after the winch: a flicker, then it holds */
  static lit(s, when) {
    const t = s - 0.5 - when * (WAKE - 0.5);
    return t <= 0 ? 0 : t < 0.35 ? (Math.sin(t * 60) > 0 ? 0.9 : 0.25) : 1;
  }
  update(w, time) {
    const used = !!w.switchState?.[this.winch]?.used;
    if (this.first === undefined) {
      this.first = false;
      if (used) this.at = -99; // (a save from after it)
    }
    if (!used) return;
    this.at ??= time;
    const s = this.at < 0 ? 99 : time - this.at;
    this.light.intensity = 90 * ShipWake.lit(s, 0.5);
    if (this.done) return;
    this.mesh.visible = true;
    this.lamps.forEach(([x, y, z, r, when], i) => {
      const k = Math.max(1e-4, r * ShipWake.lit(s, when));
      this.m.makeScale(0.12 * Math.min(1, k * 20) + 1e-4, k, k).setPosition(x, y, z);
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.done = s > WAKE + 0.5;
  }
  dispose() {
    this.scene.remove(this.mesh, this.light);
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.dispose();
  }
}
