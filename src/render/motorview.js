// A MOTOR CAR GOES UP (engine/motors.js says when). Alight: fire out of the bonnet, higher every moment. Then the tank: she jumps a man's height, turns a little in the
// air and comes down as a wreck, black, her roof in, her bonnet up, and burns for a while where she lies (on the water, when the sea is over her). Everything is drawn from
// the time since, so a loaded save finds the wreck. The wreck is the car itself, bent and painted over once: nothing is built while people are shooting.
import { TICK } from '../engine/defs.js';
import { MOTOR, burnt, motorState } from '../engine/motors.js';
import { waterNow } from '../engine/tide.js';
import { makeFire } from './fire.js';
import { chance } from './props_quay.js';

export const WRECK = Object.freeze({ up: 7.2, g: 19, roll: 0.5, lies: 0.07, burns: 24, fades: 5 });
const AIR = (2 * WRECK.up) / WRECK.g;

/** `t` seconds after the burst: metres off the ground, and how far she is turned about her length and across it */
export function wreckPose(t, side = 1) {
  const k = Math.min(1, Math.max(0, t / AIR)),
    y = k < 1 ? WRECK.up * t - (WRECK.g * t * t) / 2 : 0,
    turn = Math.sin(Math.PI * k) * WRECK.roll,
    // (she rocks once on her springs)
    rock = k < 1 ? 0 : 0.05 * Math.exp(-(t - AIR) * 5) * Math.sin((t - AIR) * 17);
  return { y: Math.max(0, y), roll: side * (turn + WRECK.lies * k + rock), pitch: 0.4 * turn };
}

const noise = (x, y, z) => {
  const v = Math.sin(Math.round(x * 24) * 12.9898 + Math.round(y * 24) * 78.233 + Math.round(z * 24) * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
/** a mesh of the car, in her own space, bent and burnt in place */
export function wreck(geo) {
  const p = geo.attributes.position,
    c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = noise(x, y, z),
      s = Math.sin(x * 5.1 + z * 3.7) * Math.cos(z * 4.3 - x * 2.2);
    if (c) {
      const lum = 0.3 * c.getX(i) + 0.5 * c.getY(i) + 0.2 * c.getZ(i),
        rust = n > 0.7 ? 1 : 0.15 * n;
      c.setXYZ(i, 0.012 + 0.045 * lum + 0.055 * rust, 0.012 + 0.043 * lum + 0.02 * rust, 0.014 + 0.046 * lum + 0.008 * rust);
    }
    if (x > 0.5 && y > 0.92 && Math.abs(z) < 0.5)
      y += (1.55 - x) * 0.42 * Math.min(1, (y - 0.92) / 0.12); // the bonnet stands open
    else if (y > 1.08) y = 1.08 + (y - 1.08) * (0.5 + 0.16 * s); // and the roof is in
    const bend = Math.min(1, Math.max(0, (y - 0.3) / 0.5));
    p.setXYZ(i, x + 0.05 * s * bend, y + 0.05 * Math.sin(x * 6.3 - z * 5) * bend, z + 0.07 * Math.sin(x * 7.9 + y * 5) * bend);
  }
  p.needsUpdate = true;
  if (c) c.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

/** the tongues of the fire of car `i`: always the same ones, or a loaded save burns otherwise than the one that was saved */
const tongues = (i) => {
  let n = 0;
  return () => chance(++n, 71 + i);
};

export class MotorView {
  /** `cars` = levelmesh's [{ i, group }]; `fx`: { impacts, marks, rnd } */
  constructor(scene, cars, fx) {
    this.scene = scene;
    this.fx = fx;
    this.cars = cars.map(({ i, group }) => {
      const fire = makeFire({ r: 0.55, rnd: tongues(i) });
      fire.group.visible = false; // (made at the start: its shader is ready before the first tank goes)
      scene.add(fire.group);
      return { i, group, fire, home: group.position.clone(), rot: group.rotation.clone(), side: i % 2 ? 1 : -1, smoke: 0 };
    });
  }
  update(w, time, dt, alpha = 0) {
    for (const c of this.cars) {
      const s = motorState(w, c.i);
      if (!s) continue;
      const sea = w.map.tide ? waterNow(w) : -Infinity,
        t = burnt(w, c.i, alpha);
      if (t >= 0) {
        if (!c.black) {
          c.black = true;
          c.group.traverse((o) => {
            o.userData.adrift = true; // (not where the shots are traced any more: surfgrid.js)
            if (o.isMesh && o.geometry.attributes.color) wreck(o.geometry);
            else if (o.isMesh) o.visible = false; // (the name on the van)
          });
          this.fx.marks?.holes.drop((o) => o.prop === 'motor:' + c.i);
        }
        if (t < 3 || !c.still) {
          const p = wreckPose(t, c.side);
          c.group.position.set(c.home.x, c.home.y + p.y, c.home.z);
          c.group.rotation.set(c.rot.x + p.roll, c.rot.y, c.rot.z + p.pitch);
          c.group.updateMatrixWorld(true);
          c.still = t >= 3;
        }
      }
      const k = t >= 0 ? Math.min(1, (WRECK.burns + WRECK.fades - t) / WRECK.fades) : s.due != null ? 1 - (s.due - w.tick - alpha) / MOTOR.slow : 0;
      c.fire.group.visible = k > 0;
      if (k <= 0) continue;
      const nose = t >= 0 ? 0.1 : 1.05,
        y = Math.max(c.group.position.y + (t >= 0 ? 0.75 : 1.05), sea + 0.04);
      c.fire.group.position.set(c.home.x + Math.cos(c.rot.y) * nose, y, c.home.z - Math.sin(c.rot.y) * nose);
      c.fire.group.scale.setScalar(t >= 0 ? 1.7 : 0.5 + 0.8 * k * k);
      c.fire.update(time * (t >= 0 ? 1 : 1 + k), Math.max(0.05, t >= 0 ? k : 0.6 + 0.4 * k));
      c.smoke -= dt;
      if (c.smoke <= 0) {
        c.smoke = 0.14;
        this.fx.impacts?.burst('ember', c.fire.group.position.x, y + 0.5, c.fire.group.position.z, 0.8 + k);
      }
    }
  }
  /** a hit, or the burst: sparks and torn iron */
  event(e) {
    const hit = e.type === 'motor_hit';
    if (hit && e.how !== 'shot') return;
    this.fx.impacts?.burst('metal', e.x, e.y, e.z, hit ? 0.6 : 7);
    if (e.type === 'motor_blow') this.fx.impacts?.burst('soft', e.x, e.y + 0.4, e.z, 7);
  }
  dispose() {
    for (const c of this.cars) {
      this.scene.remove(c.fire.group);
      c.fire.dispose();
    }
  }
}
export const landsAfter = Math.round(AIR / TICK); // ticks
