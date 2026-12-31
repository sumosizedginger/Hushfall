// THE HOUSE WAKES (Signal House, level 7; engine/wings.js says what has light and since when). A wing's lamps are dead until its fuse is in: then they stutter,
// catch, burn too bright and settle, the valves in its racks come up orange, and what the walls throw back is laid into the baked picture. The dynamo turns all the
// while; when the breaker goes in it labours, and the water under the cable is full of blue fire. Somebody sits in two windows. Placed from the simulation's own
// ticks, so a loaded save finds the house as it was left. Render only.
import * as THREE from 'three';
import { PLAYER, TICK } from '../engine/defs.js';
import { doorAtCell } from '../engine/simcore.js';
import { fallOf } from '../engine/falls.js';
import { rowState } from '../engine/topple.js';
import { liveFor, tripped, wingAt } from '../engine/wings.js';
import { Kit, chance } from './props_quay.js';
import { POST } from './listening.js';
import { Operator } from './operator.js';
import { PORCH } from './porchwindow.js';
import { SHAFT, aerialWire, brushfire, dialsOf, filament, rotor, valvesOf } from './signalkit.js';

/** seconds: a lamp stutters this long before it holds, the next one is this much later; how much of a lamp comes back off the walls, and
 * how far that reaches; a lamp here is `power` times a common one (it has a whole dark hall to fill) */
export const STRIKE = Object.freeze({ stutter: 0.55, apart: 0.3, bounce: 1.1, reach: 19, power: 1.7 });
/** seconds her lamp stutters when she leaves the glass */
const LEAVES = 0.9;
/** metres from which she is drawn: across the hall */
const SEES = 36;
const AMBER = new THREE.Color(1.7, 0.72, 0.2),
  smooth = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };
/** how bright a lamp is, `u` seconds after its current came: 0, a stutter, too much, 1. `calm` = no stutter */
export function strike(u, seed = 0, calm = false) {
  if (u <= 0) return 0;
  if (u < STRIKE.stutter) return calm ? u / STRIKE.stutter : chance(Math.floor(u * 22), seed) > 0.55 ? 0.8 : 0.08;
  return 1 + 0.9 * Math.exp(-(u - STRIKE.stutter) * 2.6);
}

/** a new level: the lamps of its wings are out, and are left out of the baked picture (levelmesh.js, tools/bake-light.mjs) */
export function darken(map, swing) {
  for (const l of map.wings ? (swing?.lamps ?? []) : []) {
    const wing = wingAt(map, l.pivot[0], l.pivot[2]);
    if (!wing) continue;
    Object.assign(l.light.userData, { wing, full: l.light.userData.base * STRIKE.power, base: 0 });
    l.light.intensity = 0;
    l.out = true;
    l.body?.traverse((o) => o.isMesh && o.material.isShaderMaterial && (o.visible = false));
  }
}

const lineOf = (pts, n, r, color) => {
  const k = new Kit();
  for (const p of pts) k.tube('glow', p, r, color, n, 4);
  const g = k.group();
  g.traverse((o) => (o.userData.keep = o.userData.dressing = true));
  return g;
};

/** light, not a thing: it is added to what is behind it and gets no ink round it */
const FIRE = new THREE.MeshBasicMaterial({ color: 0xb8f4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

export class SignalView {
  constructor(scene, map, W, lvl) {
    Object.assign(this, { map, W, lvl });
    const g = (this.group = new THREE.Group()),
      made = (f, p, r = [0, 0, 0]) => {
        const k = new Kit();
        f(k);
        const m = k.group();
        m.position.set(...p);
        m.rotation.set(...r);
        m.traverse((o) => (o.userData.keep = o.userData.dressing = true));
        g.add(m);
        return m;
      },
      light = (color, reach, at) => {
        const l = new THREE.PointLight(color, 0, reach, 2);
        Object.assign(l.userData, { base: 0, flicker: 'lamp', live: true });
        l.position.set(...at);
        g.add(l);
        lvl.lights.push(l);
        return l;
      };
    scene.add(g);
    this.wings = Object.keys(map.wings.by).map((id) => ({
      id,
      raised: false,
      lamps: (lvl.swing?.lamps ?? []).filter((l) => l.light.userData.wing === id),
      racks: map.props.flatMap((p, i) => (p.kind === 'stack' && wingAt(map, p.x, p.z) === id ? [{ p, i }] : [])),
    }));
    // the valves of every rack, and its dials with a lamp behind them: one draw for all
    const all = this.wings.flatMap((V) =>
      V.racks.flatMap((r) => [
        ...valvesOf(r.i + 1).map((at) => ({ r, V, at, size: [0.068, 0.15, 0.068] })),
        ...dialsOf(r.i + 1).map((at) => ({ r, V, at, size: [0.125, 0.125, 0.007] })),
      ]),
    );
    this.bulbs = new THREE.InstancedMesh(filament(), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), Math.max(1, all.length));
    this.bulbs.visible = this.bulbs.frustumCulled = false;
    this.bulbs.userData.keep = this.bulbs.userData.dressing = true;
    this.valves = all.map(({ r, V, at, size }, n) => {
      const m = new THREE.Matrix4()
        .makeRotationY(r.p.yaw ?? 0)
        .setPosition(r.p.x, map.floor(Math.floor(r.p.x / map.cell), Math.floor(r.p.z / map.cell)), r.p.z)
        .multiply(new THREE.Matrix4().makeTranslation(...at))
        .multiply(new THREE.Matrix4().makeScale(...size));
      return { m, row: r.p.row, V, shown: null, dead: chance(r.i * 31 + n, 9) < 0.14, warm: 0.62 + 0.5 * chance(r.i * 7 + n, 10) };
    });
    // (no two of them burn alike, and some are gone)
    this.valves.forEach((v, i) => this.bulbs.setColorAt(i, new THREE.Color(v.warm, v.warm * (0.8 + 0.25 * chance(i, 12)), v.warm)));
    g.add(this.bulbs);
    // the dynamo, and what the water does
    const D = W.dynamo;
    this.rotor = made(rotor, [D[0], D[1] + SHAFT, D[2]]);
    this.fire = made(brushfire, D);
    const R = map.wings.live.rect,
      S = map.cell;
    this.arcs = [0, 1, 2].map((q) => {
      const pts = Array.from({ length: 16 }, (_, i) => {
          const x = (R[0] + 0.3 + (R[2] - R[0]) * chance(i, q * 3 + 1)) * S,
            z = (R[1] + 0.3 + (R[3] + 0.4 - R[1]) * chance(i, q * 3 + 2)) * S;
          // a crawl over the water that wanders and hops: thin, many small kinks, never a rod
          return Array.from({ length: 12 }, (_, n) => [
            x + n * 0.13 * Math.cos(i * 2.4) + 0.12 * (chance(i, n * 5 + q) - 0.5),
            0.12 + (chance(i, n + q * 9) > 0.7 ? 0.22 : 0.05) * chance(i, n * 3 + q),
            z + n * 0.13 * Math.sin(i * 2.4) + 0.12 * (chance(i, n * 7 + q) - 0.5),
          ]);
        }),
        m = lineOf(pts, 22, 0.017, 0xffffff);
      m.traverse((o) => o.isMesh && (o.material = FIRE));
      m.visible = false;
      g.add(m);
      return m;
    });
    // the whole pool alight under them
    const sheet = new THREE.PlaneGeometry((R[2] - R[0] + 1) * S, (R[3] - R[1] + 1) * S, 24, 16).rotateX(-Math.PI / 2),
      p = sheet.attributes.position,
      c = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const rim = i % 25 === 0 || i % 25 === 24 || i < 25 || i >= p.count - 25;
      c.set([0.16, 0.62, 0.85, rim ? 0 : 0.25 + 0.55 * chance(i, 3) ** 2], i * 4);
    }
    sheet.setAttribute('color', new THREE.BufferAttribute(c, 4));
    this.pool = new THREE.Mesh(sheet, FIRE.clone());
    this.pool.material.vertexColors = true;
    this.pool.position.set(((R[0] + R[2] + 1) / 2) * S, 0.09, ((R[1] + R[3] + 1) / 2) * S);
    this.pool.renderOrder = 3;
    this.pool.visible = false;
    this.pool.userData.keep = this.pool.userData.dressing = true;
    g.add(this.pool);
    this.blue = [light(0x80e0ff, 14, [10, 1.1, 24]), light(0x80e0ff, 14, [20, 1.1, 21])];
    // her, in the window over the porch and behind the glass
    const P = W.porch;
    this.her = new Operator(); // (she has got up and come to the glass: operator.js)
    this.porch = new THREE.Vector3(P.x - 0.1 - PORCH.her[2], P.y + PORCH.her[1], P.z + PORCH.her[0]);
    this.porchLamp = new THREE.Vector3(P.x + 0.02, P.y + 2.55, P.z + 0.25);
    this.her.root.traverse((o) => (o.userData.keep = o.userData.dressing = true));
    g.add(this.her.root);
    this.desk = light(0xffc070, 7, [POST.lamp[0], POST.lamp[1] - 0.06, POST.lamp[2] + 0.1]);
    this.deskLamp = this.desk.position.clone();
    this.wire = made(aerialWire, W.aerial);
    this.hot = new THREE.MeshBasicMaterial({ color: 0x5a2c18 });
    this.wire.traverse((o) => o.isMesh && (o.material = this.hot));
    this.flood = light(0xffe8c8, 40, [101, 7.6, 46]);
    this.lens = light(0xa8ffe0, 12, [39, 2.4, 47]);
    this.lens.userData.hangs = 'lens';
    this.met = false;
    this.first = true;
  }
  update(w, dt, alpha = 0, calm = {}) {
    const now = w.tick + alpha,
      since = (t) => (t === undefined ? -1 : (now - t) * TICK),
      t = now * TICK,
      still = calm?.reducedMotion || calm?.reduceFlashes;
    let any = false,
      moved = false;
    for (const V of this.wings) {
      const u = since(w.wings?.on?.[V.id]);
      V.lamps.forEach((l, i) => {
        const L = l.light,
          k = L.userData.out ? 0 : strike(u - i * STRIKE.apart, i, still);
        L.userData.base = L.userData.full * k;
        const out = k <= 0.02;
        if (out === l.out) return;
        l.out = out;
        l.body?.traverse((o) => o.isMesh && o.material.isShaderMaterial && (o.visible = !out));
      });
      if (u > STRIKE.stutter + STRIKE.apart && !V.raised) {
        V.raised = true; // what the walls throw back
        for (const l of V.lamps) {
          Object.assign(l.light.userData, { bake: l.light.userData.full, reach: STRIKE.reach, gone: { more: -STRIKE.bounce, least: 0 } });
          this.lvl.field?.dim(this.map, [...l.light.position.toArray()], l.light);
        }
      }
      V.k = smooth((u - 0.5) / 1.6) * (0.94 + 0.06 * Math.sin(t * 3 + V.lamps.length));
      any ||= V.k > 0;
    }
    this.bulbs.visible = any;
    if (any)
      this.valves.forEach((v, i) => {
        const on = v.V.k > 0 && !v.dead && !rowState(w, v.row);
        if (on !== v.shown) {
          v.shown = on;
          moved = true;
          this.bulbs.setMatrixAt(i, on ? v.m : NOWHERE);
        }
      });
    if (moved) this.bulbs.instanceMatrix.needsUpdate = true;
    this.bulbs.material.color.copy(AMBER).multiplyScalar(Math.max(...this.wings.map((V) => V.k)));
    // the cellar
    const live = liveFor(w),
      on = live >= 0,
      n = Math.floor(t * 18),
      B = this.lvl.switchViews.get(this.map.wings.live.switch);
    this.spin = (this.spin ?? 0) + dt * (on ? 15 : 5);
    this.rotor.rotation.x = this.spin;
    this.fire.visible = on && n % 3 !== 0;
    this.arcs.forEach((a, i) => (a.visible = on && (still ? i === 0 : chance(n, i) > 0.45)));
    this.pool.visible = on;
    this.pool.material.opacity = still ? 0.6 : 0.45 + 0.55 * chance(n, 5);
    this.blue.forEach((l, i) => (l.userData.base = on ? 130 * (still ? 0.8 : 0.5 + 0.7 * chance(n, i + 7)) : 0));
    if (B) {
      B.live = on;
      B.lamp.material.color.setHex(on ? 0xb8f4ff : tripped(w, { id: this.map.wings.live.switch }) ? 0x5a1812 : 0xffb040);
    }
    // she sees you come; then she is at the glass, and stays there till the big one is dead and her door opens: then her lamp stutters, and she has gone up the ladder
    const bell = since(w.switchState['fuse-bell']?.used ? (this.rung ??= this.first ? -1e6 : w.tick) : undefined),
      left = since(doorAtCell(w, ...this.W.herDoor)?.open > 0 ? (this.went ??= this.first ? -1e6 : w.tick) : undefined),
      out = left > 0 && left < LEAVES;
    this.first = false;
    this.met ||= w.player.x > this.W.porch.x + 2 || !!w.wings?.on;
    // (one woman, in one place: at the window over the porch until you are in the house, then at the glass of the hall)
    if (this.met) this.her.root.position.set(...POST.her);
    else this.her.root.position.copy(this.porch);
    this.her.root.scale.setScalar(this.met ? 1 : PORCH.big);
    this.her.root.rotation.y = this.met ? 0 : -Math.PI / 2;
    this.desk.position.copy(this.met ? this.deskLamp : this.porchLamp); // (her lamp is where she is)
    const near = Math.hypot(w.player.x - POST.her[0], w.player.z - POST.her[2]) < SEES; // (no wing but the hall looks on her)
    this.her.root.visible = !this.met || (left < LEAVES / 2 && near);
    this.her.root.updateMatrixWorld();
    if (this.her.root.visible) this.her.update(t, dt, [w.player.x, w.player.y + PLAYER.eye, w.player.z], still);
    this.desk.userData.base = (this.met ? 58 : 11) * (out && !still ? (Math.floor(left * 18) % 3 === 0 ? 0.5 : 0) : 1);
    // the aerial talks: long, short, long
    const talk = bell > 0.8 ? (MORSE[Math.floor(t * 7) % MORSE.length] === 'x' ? 1 : 0.35) : 0;
    this.hot.color.setRGB(0.2 + 1.5 * talk, 0.09 + 0.62 * talk, 0.05 + 0.22 * talk);
    const glare = since(w.wings?.on?.[this.map.wings.glare]);
    this.flood.userData.base = glare < 0 ? 0 : 900 * Math.exp(-glare * 1.5) * (still ? 0.4 : 1);
    const lit = this.wings.find((V) => V.id === 'hall')?.k ?? 0;
    this.lens.userData.base = fallOf(w, 'bones:lens')?.at == null ? 26 * lit : 0;
  }
  dispose() {
    this.group.removeFromParent();
  }
}
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0),
  MORSE = 'xxx.x.xxx...x.xxx.x......';
