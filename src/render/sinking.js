// A HOLED BOAT GOES DOWN (engine/hulks.js says when). She heels to the side she was hit on, settles by the stern, and stops on the harbour's mud with her mast
// and the head of her sail still out of the water. Drawn from the time since she was holed, so a loaded save finds her where she is. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { sunkAt } from '../engine/hulks.js';

export const SINK = Object.freeze({ time: 11, heel: 0.42, trim: 0.2, down: 2.75 });
const ease = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** `t` seconds after she was holed: how far she has heeled, trimmed by the stern (radians) and gone down (metres) */
export function sinkPose(t, side = 1) {
  const s = SINK.time,
    lurch = 0.09 * Math.exp(-t * 0.5) * Math.sin(t * 2.6);
  return {
    heel: side * (0.12 * ease(0, 0.7, t) + (SINK.heel - 0.12) * ease(1.2, s, t) + lurch),
    trim: SINK.trim * (0.75 * ease(0.4, s * 0.55, t) + 0.25 * ease(s * 0.55, s, t)),
    down: SINK.down * (0.12 * ease(0, 1.5, t) + 0.88 * ease(1.5, s, t)),
  };
}

export class Sinking {
  /** `boats` = levelmesh's [{ i, group }]; `burst(family, x, y, z, k)` throws spray */
  constructor(boats, marks, burst, rnd, water) {
    this.boats = boats.map((b) => ({ ...b, home: b.group.position.clone(), yaw: b.group.rotation.y, side: b.i % 2 ? 1 : -1, next: 0 }));
    this.marks = marks;
    this.burst = burst;
    this.rnd = rnd;
    this.water = water;
  }
  update(w, alpha = 0) {
    for (const b of this.boats) {
      const at = sunkAt(w, b.i);
      if (at == null || b.done) continue;
      const t = (w.tick - at + alpha) * TICK,
        p = sinkPose(t, b.side);
      if (!b.down) {
        b.down = true;
        b.group.traverse((o) => (o.userData.adrift = true)); // she is no longer where the shots are traced (surfgrid.js)
        this.marks.holes.drop((o) => o.prop === 'boat:' + b.i);
      }
      b.group.position.set(b.home.x, b.home.y - p.down, b.home.z);
      b.group.rotation.set(p.heel, b.yaw, p.trim, 'YXZ');
      b.group.updateMatrixWorld(true);
      if (t < SINK.time && t >= b.next) {
        // the air leaves her
        b.next = t + 0.09 + 0.1 * this.rnd();
        const v = new THREE.Vector3(-3.6 + 7 * this.rnd() * (1 - 0.6 * (t / SINK.time)), 0, (this.rnd() < 0.5 ? -1 : 1) * (0.9 + 0.5 * this.rnd()));
        v.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw).add(b.home);
        this.burst('water', v.x, this.water + 0.05, v.z, 0.5 + this.rnd());
      }
      if (t > SINK.time + 1) b.done = true;
    }
  }
}
