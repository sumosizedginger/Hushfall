// THE PLUG OF THE CISTERN AND ALL IT MOVES (engine/plug.js says when): the red hook, the stone it holds up, the chain over the jib and down to the plug in the middle of
// the black water, the hole under it; the water itself (blackwater.js), the candles on it (drift.js), the pump that never gets anywhere, and the root that climbs from the
// bottom of it all to the bell. What it looks like in a level is that level's `plug` in its WORKS table. Placed from the simulation's own times. Render only.
import * as THREE from 'three';
import { Pour } from './cellarrooms.js';
import { TICK } from '../engine/defs.js';
import { waterNow } from '../engine/tide.js';
import { drainTime, pumpAt } from '../engine/plug.js';
import { BlackWater } from './blackwater.js';
import { Drift } from './drift.js';
import { Kit, chance } from './props_quay.js';
import { IRON, pumpBeam } from './props_chandlery.js';
import { mergeStatic } from './merge.js';
import { RING } from './bellring.js';

const TAU = Math.PI * 2,
  O = new THREE.Object3D(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  X = new THREE.Vector3(1, 0, 0),
  LINK = 0.2;
export const PLUG_EVENTS = new Set(['plug_pull', 'plug_dry', 'arc', 'explode', 'impact']);
const V = (p) => new THREE.Vector3(...p);
/** how far the stone has fallen `t` seconds after the hook let go: free, then the water takes hold of it */
export const stoneFall = (t, far) => (t <= 0 ? 0 : Math.min(far, t < 0.62 ? 6.4 * t * t : 2.46 + 5.2 * (t - 0.62)));

/** a chain through points: links lying one flat, one on edge. `slack` lets it hang */
class Chain {
  constructor(scene, long, color = 0x5a5a60, size = 1) {
    this.n = Math.ceil(long / LINK) + 2;
    this.size = size;
    this.mesh = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.075, 0.022, 5, 9).scale(1.5, 0.85, 1),
      new THREE.MeshLambertMaterial({ color, emissive: 0x0a0c10 }),
      this.n,
    );
    this.mesh.frustumCulled = false;
    this.mesh.userData.dressing = true;
    scene.add(this.mesh);
  }
  set(pts, slip = 0) {
    let k = 0,
      left = ((slip % (LINK * 2)) + LINK * 2) % (LINK * 2);
    for (let i = 0; i + 1 < pts.length && k < this.n; i++) {
      A.copy(pts[i]);
      B.copy(pts[i + 1]).sub(A);
      const L = B.length();
      B.normalize();
      O.quaternion.setFromUnitVectors(X, B);
      const flat = O.quaternion.clone(),
        edge = flat.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2));
      for (; left < L && k < this.n; left += LINK, k++) {
        O.position.copy(A).addScaledVector(B, left);
        O.quaternion.copy(k % 2 ? flat : edge);
        O.scale.setScalar(this.size);
        O.updateMatrix();
        this.mesh.setMatrixAt(k, O.matrix);
      }
      left -= L;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

/** the stone: a mooring stone with an iron ring, a red band so that it is seen to belong to the hook */
function stone() {
  const k = new Kit(),
    paint = (x, y, z) => new THREE.Color(0x7c7a74).multiplyScalar(0.7 + 0.35 * chance(Math.round(x * 6), Math.round(y * 6 + z * 9))).toArray();
  k.add('plain', new THREE.CylinderGeometry(0.5, 0.66, 1.1, 10, 3), paint, [0, -0.85, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.605, 0.625, 0.16, 10), 0xa02a1c, [0, -0.95, 0]);
  k.add('plain', new THREE.TorusGeometry(0.19, 0.05, 6, 14), IRON, [0, -0.16, 0]);
  return k.group();
}
/** the hook on the wall: painted red, as long as an arm, because one day somebody would have to find it in the dark. It turns about its pin */
function hook() {
  const k = new Kit(),
    RED = (x, y) => new THREE.Color(0xd02c1a).multiplyScalar(0.8 + 0.3 * chance(Math.round(x * 9), Math.round(y * 9))).toArray();
  k.add('plain', new THREE.TorusGeometry(0.24, 0.062, 7, 16, 4.4), RED, [0, -0.42, 0], [0, 0, 2.5]);
  k.bar('plain', [0, 0.36, 0], [0, -0.2, 0], 0.13, RED);
  k.ball('plain', 0.12, RED, [0, 0.38, 0]);
  k.bar('plain', [0, 0.1, 0], [0.62, 0.2, 0], 0.085, RED);
  k.ball('plain', 0.085, 0xf0e0c0, [0.64, 0.2, 0]);
  return k.group();
}
/** the plug: a bronze lid as wide as a cart, a ring on it, the mark of the harbour, a skirt of weed */
function plugLid(r) {
  const k = new Kit(),
    bronze = (x, y, z) => {
      const a = Math.atan2(x, z),
        d = Math.hypot(x, z) / r,
        wet = y < -0.12 ? 0.1 : 0.7; // (its underside has not been dry for a hundred years)
      return new THREE.Color(d > 0.86 || (d > 0.3 && Math.cos(a * 8) > 0.82) ? 0x9a6a34 : 0x4a3a2c)
        .multiplyScalar(wet * (0.75 + 0.35 * chance(Math.round(x * 5), Math.round(z * 5))))
        .toArray();
    };
  k.add('plain', new THREE.CylinderGeometry(r, r * 0.88, 0.3, 28, 1), bronze, [0, 0, 0]);
  k.add('plain', new THREE.CylinderGeometry(r * 0.86, r * 0.84, 0.36, 28), bronze, [0, 0.02, 0]);
  k.add('plain', new THREE.TorusGeometry(0.26, 0.06, 6, 14), IRON, [0, 0.4, 0]);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU,
      L = 0.3 + 0.7 * chance(i, 5);
    k.box('plain', 0.07, L, 0.02, 0x0a120e, [Math.sin(a) * r * 0.93, -0.1 - L / 2, Math.cos(a) * r * 0.93], [0.1, a, 0]);
  }
  return k.group();
}
/** the hole it leaves: a collar of stone, and no bottom */
function hole(r) {
  const k = new Kit();
  k.add('plain', new THREE.CircleGeometry(r, 28), () => [0.004, 0.006, 0.01], [0, 0.03, 0], [-Math.PI / 2, 0, 0]);
  const collar = (x, y) => (Math.cos(Math.atan2(y, x) * 14) > 0.9 ? [0.1, 0.12, 0.11] : [0.32, 0.36, 0.33]);
  k.add('plain', new THREE.RingGeometry(r, r + 0.34, 28), collar, [0, 0.035, 0], [-Math.PI / 2, 0, 0]);
  return k.group();
}

const ROOT_HEAD = `uniform float uTime, uFlinch;\nattribute float aLong;\nvarying float vLong;`;
/** the root: three arms wound round one another, thick as a man at the bottom. Light goes up in it, from the water to the bell. When the bell rings it draws itself in */
function root(tex, paths) {
  const uniforms = { uTime: { value: 0 }, uFlinch: { value: 0 } },
    mat = new THREE.MeshLambertMaterial({ map: tex ?? null, color: 0x6a3f86, emissive: 0x07040c }),
    pos = [],
    uv = [],
    nor = [],
    long = [];
  for (const [n, { pts, r0, r1, wind }] of paths.entries()) {
    const c = new THREE.CatmullRomCurve3(pts.map(V)),
      seg = 60,
      round = 12,
      F = c.computeFrenetFrames(seg, false),
      at = (i, j) => {
        const v = i / seg,
          a = (j / round) * TAU,
          p = c.getPointAt(v),
          w = v * 9 + n * 2.1,
          r = (r0 + (r1 - r0) * v) * (1 + 0.16 * Math.sin(v * 47 + n) + 0.12 * Math.sin(a * 3 + v * 30)),
          d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a));
        p.addScaledVector(F.normals[i], Math.cos(w) * wind).addScaledVector(F.binormals[i], Math.sin(w) * wind);
        return [p.addScaledVector(d, r), d, v, j / round];
      };
    for (let i = 0; i < seg; i++)
      for (let j = 0; j < round; j++)
        for (const [a, b] of [
          [0, 0],
          [1, 1],
          [1, 0],
          [0, 0],
          [0, 1],
          [1, 1],
        ]) {
          // prettier-ignore
          const [p, d, v, u] = at(i + a, j + b);
          pos.push(p.x, p.y, p.z);
          nor.push(d.x, d.y, d.z);
          uv.push(u * 2, v * 14);
          long.push(v * 26 + n * 0.7);
        }
  }
  const g = new THREE.BufferGeometry();
  const parts = { position: [pos, 3], normal: [nor, 3], uv: [uv, 2], aLong: [long, 1] };
  for (const [name, [list, k]] of Object.entries(parts)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, k));
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${ROOT_HEAD}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvLong = aLong;\ntransformed += objectNormal * (0.05 * sin(aLong * 1.3 - uTime * 1.6) - 0.2 * uFlinch * (0.6 + 0.4 * sin(aLong * 5.0 + uTime * 40.0)));`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime, uFlinch;\nvarying float vLong;\nfloat vein;')
      // the skin of the pods, for they are its fruit: furrows that wind up it, black at the bottom, and in every third one the light runs
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float wind_ = vMapUv.x * 2.0 + 0.32 * sin(vMapUv.y * 1.7) + 0.13 * sin(vMapUv.y * 5.3 + 1.0),
  cut_ = abs(fract(wind_ * 2.0) - 0.5) * 2.0, thin_ = abs(fract(wind_ + 0.21 * sin(vMapUv.y * 0.9)) - 0.5) * 2.0;
diffuseColor.rgb *= mix(0.22, 1.0, smoothstep(0.02, 0.3, cut_)) * (0.8 + 0.35 * sin(vMapUv.y * 9.0 + wind_ * 4.0));
vein = smoothstep(0.17, 0.04, thin_);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\nfloat up = pow(0.5 + 0.5 * sin(vLong * 1.1 - uTime * 1.6), 10.0);\ntotalEmissiveRadiance += vec3(0.08, 0.95, 0.78) * (vein * (0.3 + 1.1 * up + 1.2 * uFlinch) + 0.10 * up + 0.12 * uFlinch);`,
      );
  };
  mat.customProgramCacheKey = () => 'root';
  const m = new THREE.Mesh(g, mat);
  m.userData.dressing = true;
  m.frustumCulled = false;
  return { m, uniforms };
}

export class PlugView {
  /** `Q` = the level's `plug` in WORKS; `tex` = the loaded textures */
  constructor(scene, map, Q, tex, { impacts, rnd }) {
    Object.assign(this, { map, Q, impacts, rnd });
    this.H = V(map.tide.plug.hook);
    this.group = new THREE.Group();
    scene.add(this.group);
    this.water = new BlackWater(map, Q.at);
    scene.add(this.water.group);
    this.drift = new Drift(map, Q.drift, Q.at, map.tide.levels[0][1]);
    scene.add(this.drift.group);
    const put = (g, p) => (mergeStatic(g), g.traverse((o) => (o.userData.dressing = true)), g.position.copy(V(p)), this.group.add(g), g);
    this.hook = put(hook(), map.tide.plug.hook);
    this.stone = put(stone(), [Q.end[0], Q.hang, Q.end[2]]);
    this.lid = put(plugLid(Q.r), [Q.at[0], Q.floor + 0.2, Q.at[1]]);
    this.hole = put(hole(Q.r * 0.92), [Q.at[0], Q.floor, Q.at[1]]);
    this.hole.visible = false;
    this.far = Q.hang - 1.4 - Q.floor; // how far the stone goes down: as far as the plug comes up
    const E = V(Q.end),
      F = V(Q.foot);
    this.short = [this.H.clone().setY(this.H.y + 0.4), F, E, V([Q.end[0], Q.hang, Q.end[2]])];
    this.chains = [new Chain(this.group, 14, 0x6a4a44), new Chain(this.group, 16)];
    this.root = root(tex.pod_organic_a, Q.root);
    this.group.add(this.root.m);
    if (Q.pump) {
      const p = map.props.find((q) => q.kind === 'pump');
      this.pump = { at: [p.x, map.floor(Math.floor(p.x / map.cell), Math.floor(p.z / map.cell)) + 2.26, p.z], k: 1 };
      this.beam = put(pumpBeam({ crate_wood_a: tex.crate_wood_a }), this.pump.at);
    }
    const pour = map.secrets.find((s) => s.look === 'pour');
    this.pour = pour ? new Pour(scene, map, pour, { impacts, rnd }) : null;
    this.placed = null;
    this.first = true;
  }
  /** the chains, the stone and the lid, `t` seconds after the pull (under 0: not yet) */
  place(t, calm) {
    const Q = this.Q,
      down = stoneFall(t, this.far),
      E = V(Q.end),
      way = V([Q.at[0], Q.floor + 0.5, Q.at[1]]).sub(E),
      L = way.length(),
      rest = down >= this.far - 1e-6;
    this.stone.position.y = Q.hang - down;
    this.stone.rotation.set(rest ? 0.12 : 0, rest ? 0.5 : 0, rest ? -0.16 : 0);
    way.normalize();
    // up the slant it came down, by as much as the stone went down, and it swings
    const sway = t > 0 && !calm ? Math.exp(-t * 0.25) * Math.sin(t * 2.1) * 0.35 : 0,
      ring = E.clone().addScaledVector(way, L - Math.min(down, L - 1.6));
    ring.x += sway * Math.min(1, down / 3);
    if (down > 0) this.lid.position.set(ring.x, ring.y - 0.5, ring.z);
    this.lid.rotation.set(
      down > 0 ? 0.5 * Math.min(1, down) + sway * 0.4 : 0,
      t > 0 ? 0.4 * sway + Math.min(1, down / 4) * 0.8 : 0,
      down > 0 ? 0.3 * Math.min(1, down) : 0,
    );
    this.hole.visible = down > 0.3;
    if (this.hook) this.hook.rotation.z = t < 0 ? 0 : -1.9 * Math.min(1, t / 0.12) + 0.3 * Math.exp(-t * 5) * Math.sin(t * 30);
    if (t < 0) this.chains[0].set(this.short, 0);
    else {
      // its end has whipped up over the wheel, and hangs from the jib
      const g = Math.min(1, t / 0.45),
        end = this.short[0].clone().lerp(V(Q.foot), g);
      this.chains[0].set(
        g < 1 ? [end, ...this.short.slice(1, 3)] : [E.clone().add(A.set(0.1, 0, 0.1)), E.clone().add(B.set(0.12 + 0.1 * sway, -2.4, 0.1))],
        down,
      );
    }
    this.chains[1].set([V([Q.end[0], Q.hang - down - 0.02, Q.end[2]]), E, ring], -down);
  }
  /** `bell` = { x, z, since } of the last ring or toll, or null */
  update(w, dt, time, bell, calm = {}) {
    const t = w.plug ? (w.tick - w.plug.at) * TICK : -1,
      L = waterNow(w),
      still = calm?.reducedMotion;
    if (this.first && t > drainTime(this.map)) this.drift.settle(L);
    if (this.first || (t >= 0 && t < 16) || (this.placed ?? -1) < 0 !== t < 0) this.place(t, still);
    this.placed = t;
    this.first = false;
    const r = bell && bell.since < 5 ? RING.start + RING.speed * bell.since : 0;
    this.water.update(w, dt, time, r ? { x: bell.x, z: bell.z, r, k: 0.8 * Math.exp(-bell.since * 0.5) } : null, calm?.reduceFlashes);
    this.drift.update(w, dt, time, L, still);
    this.pour?.update(w, dt, time, still);
    this.root.uniforms.uTime.value = time;
    this.root.uniforms.uFlinch.value = bell && !still ? Math.min(1, Math.max(0, bell.since) * 9) * Math.exp(-Math.max(0, bell.since) * 1.5) : 0;
    if (t > 0 && t < 5 && (this.wetT = (this.wetT ?? 0) - dt) < 0) {
      // it comes up streaming
      this.wetT = 0.05;
      const p = this.lid.position;
      this.impacts.burst('splash', p.x + (this.rnd() - 0.5) * 2, p.y - 0.3, p.z + (this.rnd() - 0.5) * 2, 1);
    }
    if (this.pump) {
      const P = this.pump,
        now = pumpAt(w);
      this.beam.visible = !!now;
      P.k += ((now?.works ? 1 : 0) - P.k) * Math.min(1, dt * 2);
      const a = now && now.phase < 3 ? Math.cos(now.phase * TAU) : 1; // three strokes and a breath
      this.beam.rotation.x = 0.26 * (1 - P.k + P.k * a);
    }
  }
  event(w, e) {
    if (e.type === 'arc') {
      const run = this.water.shock(w, e);
      if (run) {
        this.drift.spark(run, ...e.wet[0]);
        for (const [x, z] of e.wet) this.impacts.burst('spark', x, this.water.at(x, z) + 0.1, z, 7);
        return true;
      }
    } else if (e.type === 'explode') {
      this.drift.blow(e.x, e.y, e.z, e.r ?? 3.4);
      if (this.water.isWet(e.x, e.z) && e.y < this.water.at(e.x, e.z) + 1.6) this.water.ring(e.x, e.z, 2.2);
    } else if (e.type === 'impact') {
      this.drift.blow(e.x, e.y, e.z, 0.24);
      if (Math.abs(e.y - this.water.at(e.x, e.z)) < 0.3 && this.water.isWet(e.x, e.z)) this.water.ring(e.x, e.z, 0.7);
    } else if (e.type === 'plug_pull') {
      this.impacts.burst('metal', e.x, e.y, e.z - 0.2, 10);
      this.water.ring(this.Q.end[0], this.Q.end[2], 2.4);
    }
    return false;
  }
  inView(sight) {
    return this.water.inView(sight);
  }
  /** before the picture: what the water shows. `size` null: no mirror */
  reflect(renderer, scene, cam, size) {
    return this.water.reflect(renderer, scene, cam, size, scene.fog);
  }
  dispose() {
    this.water.dispose();
    this.drift.dispose();
    this.chains.forEach((c) => c.dispose());
    this.root.m.geometry.dispose();
    this.root.m.material.dispose();
  }
}
