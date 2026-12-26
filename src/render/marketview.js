// THE MACHINE OF THE FISH MARKET, MOVING (engine/market.js says what, when and on whom): the sides of fish on their rail, the nets, the sluice with its weight, its
// board and the wall of water, the clock that sells and its twin, the scales. All of it is placed from the simulation's own times, so a loaded save finds it where
// it is. What stands still is works_market.js. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { northward, trolleyAt, trolleys, sideState, SIDE } from '../engine/fishrail.js';
import { NET, alongX, heldFor, ropeOf, stateOf } from '../engine/nets.js';
import { frontOf, fullK } from '../engine/sluice.js';
import { LOT, handK, lotOf } from '../engine/lotclock.js';
import { LAW } from '../engine/podbell.js';
import { floorAt } from '../engine/terrain.js';
import { mergeStatic } from './merge.js';
import { bas, lam } from './models.js';
import { Kit, chance } from './props_quay.js';
import { sideOfFish } from './props_market.js';
import { fishCurtain, shopWeight } from './marketrooms.js';
import { SHOP } from '../engine/shops.js';
import { doorAtCell } from '../engine/simcore.js';
import { dialMarks } from './works_market.js';
import { IceFolk } from './icefolk.js';

const TAU = Math.PI * 2,
  WOOD = [1.02, 0.84, 0.66],
  wood = (k) => () => WOOD.map((v) => v * k),
  ease = (t) => t * t * (3 - 2 * t),
  drop = (t, far, g = 26) => Math.min(far, (g / 2) * t * t);
const O = new THREE.Object3D();

/**
 * cords crossing on the slant, four meshes a metre: what is not cord is not there. Its smaller copies for far away are drawn too, coarser each time: made by
 * averaging, the holes and the cords come out as one thin grey that fails the alpha test, and the net is gone at fifteen metres
 */
function netCloth() {
  const at = (n) => {
    const d = new Uint8Array(n * n * 4),
      p = n / 2, // from one cord to the next
      wide = [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1.6][n] ?? 2.4;
    for (let i = 0; i < n * n; i++) {
      const x = i % n,
        y = Math.floor(i / n),
        u = (x + y) % p,
        v = (x - y + n) % p,
        knot = n > 8 && u < wide * 1.6 && v < wide * 1.6;
      d.set([...(knot ? [214, 190, 140] : [168, 146, 104]), u < wide || v < wide || knot ? 255 : 0], i * 4);
    }
    return { data: d, width: n, height: n };
  };
  const levels = [32, 16, 8, 4].map(at),
    t = new THREE.DataTexture(levels[0].data, 32, 32);
  t.mipmaps = levels;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapNearestFilter;
  t.needsUpdate = true;
  return new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, emissive: 0x6a5a3c, emissiveMap: t });
}
/** the events event() answers */
export const MARKET_EVENTS = new Set(
  'side_hit side_cut side_land net_cut net_land sluice_open shop_open lot_chain lot_bell lot_dull lot_clank lot_land washed_up thaw'.split(' '),
);
const FINE = [28, 20]; // the patches of a net that has come down

/** the crest of the sea, from far behind it to its foot: [metres from the front, height, colour] */
const WAVE = [
  [-9, 0.42, 0x1a4252],
  [-6, 0.62, 0x1e5266],
  [-3.6, 1.0, 0x226078],
  [-1.9, 1.5, 0x2a7288],
  [-0.9, 1.95, 0x4290a4],
  [-0.2, 2.2, 0x6fb0c8],
  [0.5, 2.15, 0xa6d2e6],
  [0.95, 1.85, 0xb8def0],
  [0.9, 1.45, 0x7fbcd2],
  [0.62, 1.0, 0x2c7e92],
  [0.7, 0.5, 0x1c5a70],
  [1.3, 0.06, 0x86bcd0],
];
const ACROSS = 24;

/** the back of the clock, z behind the dial: an open movement, wheels that drive each other round one great one, and lamplight through the holes of its plate */
function movement(k, r) {
  const z = -0.64,
    wheel = (x, y, R, teeth, hex, d) => {
      k.add('plain', new THREE.TorusGeometry(R * 0.86, R * 0.12, 5, 28), hex, [x, y, d], [0, 0, 0], [1, 1, 0.5]);
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        k.box('plain', R * 0.09, R * 0.16, 0.07, hex, [x + Math.sin(a) * R, y + Math.cos(a) * R, d], [0, 0, -a]);
      }
      for (let i = 0; i < 4; i++) k.box('plain', R * 0.11, R * 1.7, 0.05, hex, [x, y, d], [0, 0, (i / 4) * Math.PI + R]);
      k.add('plain', new THREE.CylinderGeometry(R * 0.2, R * 0.2, 0.2, 10), 0x5a4428, [x, y, d], [Math.PI / 2, 0, 0]);
    };
  k.add('plain', new THREE.CircleGeometry(r * 1.02, 36), 0x86602c, [0, 0, z - 0.005], [0, Math.PI, 0]);
  k.add('plain', new THREE.TorusGeometry(r * 1.06, 0.13, 6, 36), 0xd8a040, [0, 0, z]);
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * TAU;
    k.add('glow', new THREE.CircleGeometry(r * 0.075, 12), 0xffc878, [Math.sin(a) * r * 0.88, Math.cos(a) * r * 0.88, z - 0.012], [0, Math.PI, 0]);
  }
  wheel(0, -0.08 * r, 0.44 * r, 26, 0xffcc66, z - 0.1);
  wheel(0.5 * r, 0.32 * r, 0.24 * r, 15, 0xe09a40, z - 0.16);
  wheel(-0.46 * r, 0.36 * r, 0.27 * r, 17, 0xd8c494, z - 0.16);
  wheel(-0.34 * r, -0.56 * r, 0.2 * r, 13, 0xe09a40, z - 0.16);
  // the drum its rope winds on, and the bar that holds the lot
  k.add('plain', new THREE.CylinderGeometry(0.13 * r, 0.13 * r, 0.6, 14), 0xa87840, [0.42 * r, -0.46 * r, z - 0.3], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) k.add('plain', new THREE.TorusGeometry(0.14 * r, 0.025, 5, 16), 0xc8a868, [0.42 * r, -0.46 * r, z - 0.1 - i * 0.075]);
  k.box('plain', 1.9 * r, 0.12, 0.08, 0x70767e, [0, 0.36 * r, z - 0.3]);
  for (const s of [-1, 1]) k.bar('plain', [s * 0.92 * r, 0.36 * r, z - 0.3], [s * 0.92 * r, 0.36 * r, z], 0.06, 0x70767e);
}

export class MarketView {
  constructor(scene, map, { impacts, rnd }) {
    Object.assign(this, { map, impacts, rnd, Q: map.market });
    this.group = new THREE.Group();
    scene.add(this.group);
    if (this.Q.rail) this.fish();
    this.nets = (this.Q.nets ?? []).map((n) => this.net(n));
    this.shops = (this.Q.shops ?? []).map((s) => {
      const r = shopWeight(s, map);
      this.group.add(r.still, r.weight);
      return { s, ball: r.weight };
    });
    if (this.Q.hole) this.group.add((this.curtain = fishCurtain(this.Q.hole)).group);
    if (this.Q.sluice) this.sea();
    if (this.Q.lot) this.clock();
    if (this.Q.scales) this.scales();
    this.ice = new IceFolk(this.group, map);
    this.group.traverse((o) => (o.userData.dressing = true)); // nothing here is ground (floor truth)
  }

  // ---------------------------------------------------------------------------------------------------------------------------------- the fish
  fish() {
    const R = this.Q.rail,
      n = trolleys(this.map).length,
      mat = lam({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x161c22 }),
      k = new Kit();
    k.box('plain', 0.3, 0.16, 0.24, 0x3a3e42, [0, R.y + 0.2, 0]);
    for (const s of [-1, 1]) k.add('plain', new THREE.CylinderGeometry(0.09, 0.09, 0.07, 10), 0x6a6e72, [s * 0.1, R.y + 0.36, 0.13], [Math.PI / 2, 0, 0]);
    k.bar('plain', [0, R.y + 0.2, 0], [0, R.deck + 2.7, 0], 0.045, 0x8a8e92);
    k.add('plain', new THREE.TorusGeometry(0.1, 0.028, 5, 10, 4.4), 0x9a9ea2, [0, R.deck + 2.66, 0]);
    const hooks = k.group();
    mergeStatic(hooks);
    this.trolley = new THREE.InstancedMesh(hooks.children[0].geometry, mat, n);
    this.sides = new THREE.InstancedMesh(sideOfFish(), mat, n);
    this.jolt = new Float32Array(n);
    for (const m of [this.trolley, this.sides]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
  }
  moveFish(w, now, dt, alpha, still) {
    for (const { i, k, R } of trolleys(this.map)) {
      const at = trolleyAt(R, k, now),
        turned = northward(R) ? Math.PI / 2 : 0,
        s = sideState(w, i, at.lap),
        t = s?.at == null ? -1 : (w.tick - s.at + alpha) * TICK;
      O.scale.setScalar(1);
      O.rotation.set(0, turned, 0);
      O.position.set(at.x, R.deck - this.Q.rail.deck, at.z);
      O.updateMatrix();
      this.trolley.setMatrixAt(i, O.matrix);
      this.jolt[i] = Math.max(0, this.jolt[i] - dt * 1.6);
      const swing = still ? 0 : 0.035 * Math.sin(now * 1.9 + i * 1.7) + 0.2 * this.jolt[i] * Math.sin(this.jolt[i] * 26);
      if (t < 0) {
        O.position.set(at.x, R.y, at.z);
        O.rotation.set(swing, turned + i * 0.35, swing * 0.7 - 0.05); // (it hangs back a little: it is being pulled)
        O.translateY(R.deck + 0.02 - R.y);
      } else {
        // off its gaff: nose down on the boards, then over on its side with its open belly up
        const far = SIDE.lo,
          land = Math.sqrt((2 * far) / SIDE.g),
          over = ease(Math.min(1, Math.max(0, (t - land) / 0.42)));
        O.position.set(s.x, R.deck + 0.02 + over * 0.3 - drop(t, far, SIDE.g) * (1 - over), s.z ?? R.z);
        O.rotation.set(0, turned + i * 0.35, -over * 1.5);
      }
      O.updateMatrix();
      this.sides.setMatrixAt(i, O.matrix);
    }
    this.trolley.instanceMatrix.needsUpdate = this.sides.instanceMatrix.needsUpdate = true;
  }

  /** every fish that rides out lifts the leather, and it falls to and fro behind it */
  moveCurtain(now, still) {
    const { x, z, strips } = this.curtain;
    let by = 9;
    for (const { k, R } of trolleys(this.map)) {
      if (northward(R) || Math.abs(R.z - z) > 1) continue;
      const d = trolleyAt(R, k, now).x - x;
      if (d > -0.9 && d < 4) by = d;
    }
    for (const [i, g] of strips.entries()) {
      const t = by - 1.7,
        a = by < 1.7 ? 1.25 * ease(Math.min(1, (by + 0.9) / 0.8)) : 1.25 * Math.exp(-t * 1.5) * Math.cos(t * 3 + i * 0.35);
      g.rotation.z = by > 8 ? 0 : still ? Math.max(0, a) : a;
    }
  }
  moveShops(w) {
    for (const { s, ball } of this.shops) ball.position.y = -SHOP.drop * ease(Math.min(1, (doorAtCell(w, ...s.panel)?.open ?? 0) * 1.6));
  }

  // ---------------------------------------------------------------------------------------------------------------------------------- the nets
  net(n) {
    this.cloth ??= netCloth();
    const [x, y, z] = n.at,
      long = alongX(n),
      L = (long ? n.half[0] : n.half[1]) * 2,
      k = new Kit();
    // rolled: a fat sausage of cord with floats in it, and the ties that hold it to the boom
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9 - 0.5,
        r = 0.27 + 0.07 * chance(i, 3);
      k.add(
        'plain',
        new THREE.CylinderGeometry(r, r * 0.94, L / 9 + 0.04, 10),
        (px, py, pz) => new THREE.Color(0xa8905e).multiplyScalar(0.7 + 0.45 * chance(Math.round(Math.atan2(px, pz) * 3), Math.round(py * 7) + i)).toArray(),
        [u * L, 0.02 * (i % 2), 0],
        [0, 0, Math.PI / 2],
      );
      if (i % 2) k.ball('plain', 0.11, i % 4 === 1 ? 0xd8542c : 0xe8c060, [u * L, -r + 0.02, 0.1], [1, 1, 1], 8);
      k.add('plain', new THREE.TorusGeometry(r + 0.05, 0.026, 5, 12), 0x5a4a34, [(i / 9 - 0.5) * L, 0.06, 0], [0, Math.PI / 2, 0]);
    }
    const roll = k.group();
    roll.position.set(x, y, z);
    if (!long) roll.rotation.y = Math.PI / 2;
    mergeStatic(roll);
    const c = new Kit(),
      [a, b] = ropeOf(n);
    c.tube(
      'plain',
      [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.18, (a[2] + b[2]) / 2], b],
      0.045,
      (t) => new THREE.Color(0xc8a868).multiplyScalar(0.75 + 0.4 * (Math.round(t * 40) % 2)).toArray(),
      40,
      5,
    );
    // a red rag on it, at the height of the eyes: this is what you shoot
    const u = 0.5;
    c.sheet(
      'plain',
      3,
      3,
      (p, q) => [a[0] + (b[0] - a[0]) * u + 0.12 * Math.sin(p * 3) * q, a[1] + (b[1] - a[1]) * u - 0.2 - q * 0.5, a[2] + (b[2] - a[2]) * u + (p - 0.5) * 0.26],
      0xd03020,
    );
    const rope = c.group();
    mergeStatic(rope);
    const g = new THREE.PlaneGeometry(1, 1, ...FINE).rotateX(-Math.PI / 2),
      uv = g.attributes.uv,
      spread = new THREE.Mesh(g, this.cloth);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n.half[0] * 2 * 1.6, uv.getY(i) * n.half[1] * 2 * 1.6);
    spread.visible = false;
    spread.frustumCulled = false;
    this.group.add(roll, rope, spread);
    return { n, roll, rope, spread, at: null };
  }
  moveNets(w, alpha) {
    for (const q of this.nets) {
      const { n } = q,
        f = stateOf(w, n);
      if (!f) continue;
      q.roll.visible = q.rope.visible = false;
      q.spread.visible = true;
      const floor = floorAt(w, n.at[0], n.at[2]),
        t = (w.tick - f.at + alpha) * TICK,
        far = n.at[1] - floor - 0.3,
        k = f.down == null ? Math.min(1, drop(t, far, NET.g) / far) : 1,
        p = q.spread.geometry.attributes.position;
      if (f.down != null && q.at != null && w.tick - q.at < (w.tick - f.down < 600 ? 5 : 1e9)) continue;
      q.at = f.down == null ? null : w.tick;
      const open = 0.25 + 0.75 * ease(k),
        under = f.down == null ? [] : w.enemies.filter((e) => heldFor(w, n, e) > 0);
      q.spread.position.set(n.at[0], floor + (1 - k) * far, n.at[2]);
      for (let j = 0, i = 0; j <= FINE[1]; j++)
        for (let m = 0; m <= FINE[0]; m++, i++) {
          const a = (m / FINE[0]) * 2 - 1,
            b = (j / FINE[1]) * 2 - 1,
            X = a * n.half[0] * open,
            Z = b * n.half[1] * open;
          let y = 0.05 + 0.05 * chance(m, j) + (1 - k) * 0.7 * (Math.cos(a * 1.4) + Math.cos(b * 1.4) - 0.6);
          for (const e of under) {
            const d = Math.hypot(n.at[0] + X - e.x, n.at[2] + Z - e.z);
            if (d < 1.5) y = Math.max(y, 2.12 * (1 - ease(Math.min(1, d / 1.5))) ** 0.7);
          }
          p.setXYZ(i, X, y, Z);
        }
      p.needsUpdate = true;
      q.spread.geometry.computeVertexNormals();
    }
  }

  // ---------------------------------------------------------------------------------------------------------------------------------- the sea
  sea() {
    const S = this.Q.sluice,
      z = S.z[0] + 0.02,
      wide = S.x[1] - S.x[0],
      gate = new Kit(),
      ball = new Kit(),
      board = new Kit();
    for (let i = 0; i < 6; i++) gate.box('plain', wide / 6 - 0.03, 3.3, 0.22, wood(i % 2 ? 0.34 : 0.42), [S.x[0] + ((i + 0.5) * wide) / 6, 1.65, z]);
    for (const y of [0.5, 1.7, 2.9]) gate.box('plain', wide - 0.1, 0.2, 0.3, 0x3a3e42, [(S.x[0] + S.x[1]) / 2, y, z + 0.03]);
    for (const x of [S.x[0] + 1.4, S.x[1] - 1.4]) gate.bar('plain', [x, 3.3, z], [x, 6.4, z], 0.07, 0x4a4e54);
    // it leaks: the sea is right behind it
    for (let i = 0; i < 7; i++)
      gate.box(
        'glow',
        0.05,
        0.5 + 0.7 * chance(i, 1),
        0.03,
        0x9fd0dc,
        [S.x[0] + 0.5 + i * 0.85, 0.35 + 0.3 * chance(i, 1), z + 0.17],
        [0.12, 0, 0.1 * (chance(i, 2) - 0.5)],
      );
    const [wx, wy, wz] = S.weight;
    ball.ball('plain', 0.46, 0xd83020, [wx, wy, wz], [1, 1.08, 1], 14);
    ball.add('plain', new THREE.TorusGeometry(0.47, 0.05, 6, 20), 0xf0dcb0, [wx, wy, wz], [Math.PI / 2, 0, 0]);
    ball.add('plain', new THREE.TorusGeometry(0.13, 0.04, 6, 12), 0x2a2622, [wx, wy + 0.58, wz]);
    ball.bar('plain', [wx, wy + 0.65, wz], [wx, wy + 3.8, wz], 0.05, 0x2a2622);
    // (the board that says it is full rises out of the gutter beside the weight, flat on the side of the bank)
    const [bx, bz] = [wx - 0.16, wz + 1.5];
    for (let i = 0; i < 7; i++) board.box('plain', 0.08, 0.42, 0.62, i % 2 ? 0xf0e4c8 : 0xc83020, [bx, 0.4 + i * 0.42, bz]);
    board.add('plain', new THREE.ConeGeometry(0.4, 0.5, 4), 0xf0e4c8, [bx, 3.6, bz], [0, Math.PI / 4, 0], [0.3, 1, 1]);
    [this.gate, this.weight, this.board] = [gate, ball, board].map((k) => {
      const g = k.group();
      mergeStatic(g);
      this.group.add(g);
      return g;
    });
    const n = WAVE.length * (ACROSS + 1),
      g = new THREE.BufferGeometry(),
      col = new Float32Array(n * 3),
      idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    WAVE.forEach(([, , hex], j) => {
      for (let m = 0; m <= ACROSS; m++) {
        const i = j * (ACROSS + 1) + m;
        new THREE.Color(hex).multiplyScalar(0.84 + 0.3 * chance(m, j)).toArray(col, i * 3);
        if (m < ACROSS && j + 1 < WAVE.length) idx.push(i, i + ACROSS + 1, i + 1, i + 1, i + ACROSS + 1, i + ACROSS + 2);
      }
    });
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    // it carries its own light: under the warm lamps of the market a lit wave came out as custard
    this.wave = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.waveCol = col.slice();
    this.wave.visible = false;
    this.wave.frustumCulled = false;
    this.group.add(this.wave);
  }
  moveSea(w, dt, alpha, time) {
    const S = this.Q.sluice,
      s = w.market?.sluice,
      t = s ? (w.tick - s.at + alpha) * TICK : 99,
      full = fullK(w),
      f = frontOf(w, alpha);
    // the gate goes up at the pull of the weight, stands open while it runs, and comes down
    this.gate.position.y = 2.55 * ease(Math.min(1, t / 0.4)) * (1 - ease(Math.min(1, Math.max(0, (t - 3.4) / 1.4))));
    this.weight.position.y = s ? -1.1 * ease(Math.min(1, t / 0.25)) * (1 - full) : 0;
    this.board.position.y = -2.4 * (1 - full);
    this.wave.visible = f !== null;
    if (f === null) return;
    const p = this.wave.geometry.attributes.position,
      out = Math.max(0, f - S.z[1]), // past the mouth it spreads and sinks
      low = Math.max(0, 1 - out / 7) * Math.min(1, (f - S.z[0]) / 2 + 0.35);
    WAVE.forEach(([dz, h], j) => {
      const high = Math.min(1, h / 1.6);
      for (let m = 0; m <= ACROSS; m++) {
        const u = m / ACROSS,
          // it is wider than its bed: what does not fit in slops over the stones on both sides
          x = S.x[0] + (S.x[1] - S.x[0]) * u + (u - 0.5) * (out * 0.6 + (j > 3 && j < 10 ? 1.5 * high : 0)),
          swell = 0.5 + 0.5 * Math.sin(m * 0.55 + time * 5) * Math.sin(m * 0.23 - time * 3.1),
          lip = j > 2 && j < 10 ? 0.75 * swell + 0.22 * Math.sin(m * 2.1 - time * 13 + j) : 0,
          y = (j || f - 26 < S.z[0] ? h : 0) * low * (0.72 + 0.42 * swell + 0.16 * chance(m * 3 + j, Math.floor(time * 14)));
        p.setXYZ(j * (ACROSS + 1) + m, x, y + 0.02, Math.max(S.z[0], j ? f + dz + lip : f - 26));
      }
    });
    p.needsUpdate = true;
    this.wave.geometry.computeVertexNormals();
    const { normal: N, color: C } = this.wave.geometry.attributes;
    for (let i = 0; i < N.count; i++) {
      const k = 0.66 + 0.34 * Math.abs(N.getY(i)) + 0.16 * N.getX(i);
      C.setXYZ(i, this.waveCol[i * 3] * k, this.waveCol[i * 3 + 1] * k, this.waveCol[i * 3 + 2] * k);
    }
    C.needsUpdate = true;
    this.spray = (this.spray ?? 0) + dt;
    if (this.spray < 0.035 || f > S.z[1]) return;
    this.spray = 0;
    this.impacts?.burst('water', S.x[0] + this.rnd() * (S.x[1] - S.x[0]), 1.7 * low + 0.3, f + 0.4, 0.8);
  }

  // ---------------------------------------------------------------------------------------------------------------------------------- the clock
  /** what turns on a face of r metres at its middle, facing +z: the hand, and what is left of the ten seconds in red */
  works(r) {
    const g = new THREE.Group(),
      left = new THREE.Mesh(new THREE.CircleGeometry(r * 0.66, 80, Math.PI / 2, TAU), bas({ color: 0xd06030 })),
      hand = new THREE.Group(),
      dark = bas({ color: 0x1c1410 });
    left.position.z = 0.02;
    hand.add(new THREE.Mesh(new THREE.PlaneGeometry(0.1 * r, 0.9 * r).translate(0, 0.37 * r, 0.05), dark));
    hand.add(new THREE.Mesh(new THREE.CircleGeometry(0.17 * r, 3, Math.PI / 6).translate(0, 0.82 * r, 0.05), dark));
    hand.add(new THREE.Mesh(new THREE.CircleGeometry(0.1 * r, 18).translate(0, 0, 0.055), dark));
    mergeStatic(hand);
    g.add(left, hand);
    return { g, set: (k) => ((hand.rotation.z = k * TAU), left.geometry.setDrawRange(0, 3 * Math.round(80 * k))) };
  }
  clock() {
    const Q = this.Q.lot,
      [x, y, z] = Q.dial;
    this.front = this.works(Q.r);
    this.front.g.position.set(x - 0.56, y, z);
    this.front.g.rotation.y = -Math.PI / 2;
    // its twin in the hall: a tonne of brass on two chains
    const [hx, hy, hz] = Q.hall,
      r = Q.hr,
      body = new Kit(),
      turn = (g) => ((g.rotation.y = -Math.PI / 2), g);
    body.add('plain', new THREE.CylinderGeometry(r * 1.14, r * 1.14, 0.62, 32), () => [0.34, 0.23, 0.1], [0, 0, -0.33], [Math.PI / 2, 0, 0]);
    body.add('plain', new THREE.TorusGeometry(r * 1.08, 0.15, 8, 36), 0xc8923a, [0, 0, -0.02]);
    body.add('glow', new THREE.CircleGeometry(r, 40), 0xffdc98, [0, 0, 0]);
    for (const s of [-1, 1]) body.add('plain', new THREE.TorusGeometry(0.2, 0.06, 6, 12), 0x4a4e54, [s * 1.35, r * 0.98, -0.3], [0, Math.PI / 2, 0]);
    dialMarks(body, r);
    movement(body, r);
    this.twin = new THREE.Group();
    this.back = this.works(r);
    this.back.g.position.z = 0.015;
    const b = body.group();
    mergeStatic(b);
    this.twin.add(b, this.back.g);
    this.twin.position.set(hx - 0.3, hy, hz);
    turn(this.twin);
    this.chains = Q.chains.map((dz, c) => {
      const k = new Kit(),
        y0 = hy + r * 0.98;
      for (let i = 0; i < 9; i++)
        k.bar(
          'plain',
          [hx, y0 + ((Q.roof + 0.2 - y0) * i) / 9, hz + dz],
          [hx, y0 + ((Q.roof + 0.2 - y0) * (i + 1)) / 9, hz + dz],
          i % 2 ? 0.16 : 0.05,
          0x6a6e74,
          i % 2 ? 0.05 : 0.16,
        );
      if (Q.ties) this.tie(k, [hx, Q.roof - 0.25, hz + dz], Q.ties[c]);
      const g = k.group();
      mergeStatic(g);
      return g;
    });
    // the little bell under it, on its own bracket: that is the one you ring
    const [bx, by, bz] = Q.bell,
      k = new Kit();
    k.add(
      'plain',
      new THREE.LatheGeometry(
        [
          [0.44, 0],
          [0.4, 0.07],
          [0.31, 0.26],
          [0.25, 0.5],
          [0.14, 0.64],
          [0, 0.68],
        ].map((p) => new THREE.Vector2(...p)),
        18,
      ),
      (px, py) => new THREE.Color(0xe8b04a).multiplyScalar(0.75 + 0.6 * py).toArray(),
      [0, -0.68, 0],
    );
    k.ball('plain', 0.09, 0x3a2a1a, [0, -0.68, 0]);
    k.bar('plain', [0, 0, 0], [0, 0.4, 0], 0.05, 0x4a4e54);
    this.little = k.group();
    mergeStatic(this.little);
    this.little.position.set(bx, by + 0.34, bz);
    const arm = new Kit();
    arm.bar('plain', [bx, by + 0.74, bz], [bx, hy - r * 1.1, bz], 0.07, 0x4a4e54);
    this.arm = arm.group();
    this.group.add(this.front.g, this.twin, ...this.chains, this.little, this.arm);
  }
  /** a chain of the clock goes on as a rope: over a wheel in the roof, down the corner of a pillar, and round a cleat at eye height with a red rag on it */
  tie(k, from, [x, z]) {
    const floor = this.map.floor(Math.floor(x / this.map.cell), Math.floor(z / this.map.cell)),
      top = from[1],
      cord = (t) => new THREE.Color(0xe8c884).multiplyScalar(0.75 + 0.4 * (Math.round(t * 60) % 2)).toArray();
    k.tube('plain', [from, [(from[0] + x) / 2, top - 0.22, (from[2] + z) / 2], [x, top, z]], 0.07, cord, 40, 5);
    k.tube('plain', [[x, top, z], [x, (top + floor) / 2, z], [x, floor + 1.1, z]], 0.07, cord, 60, 5); // prettier-ignore
    for (const p of [from, [x, top, z]]) k.add('plain', new THREE.TorusGeometry(0.17, 0.06, 6, 14), 0x4a4e54, p);
    k.bar('plain', [x - 0.2, floor + 1.1, z - 0.2], [x + 0.2, floor + 1.1, z + 0.2], 0.09, 0xc8923a);
    for (let i = 0; i < 3; i++) k.add('plain', new THREE.TorusGeometry(0.12, 0.04, 5, 12), 0xc8a868, [x, floor + 1.02 + i * 0.075, z], [Math.PI / 2, 0, 0]);
    // the red rag, knotted round it at the height of your eyes: two tails and the knot
    k.ball('plain', 0.13, 0xe03424, [x, floor + 1.9, z], [1, 0.8, 1], 8);
    k.box('plain', 0.04, 0.72, 0.34, 0xe03424, [x + 0.08, floor + 1.55, z + 0.16], [0.2, 0.5, 0.12]);
    k.box('plain', 0.04, 0.56, 0.28, 0xb82418, [x - 0.1, floor + 1.62, z - 0.14], [-0.25, 0.9, -0.16]);
  }
  moveClock(w, alpha) {
    const Q = this.Q.lot,
      s = lotOf(w),
      k = handK(w, LAW.toll, alpha * TICK);
    this.front.set(s?.at == null ? k : (s.stop ?? 0.37)); // the one outside stops with its twin
    // struck: it swings, and dies away
    const since = w.time + alpha * TICK - (s?.struck ?? -99);
    this.little.rotation.x = since < 6 ? 0.7 * Math.exp(-since * 0.8) * Math.sin(since * 9) : 0;
    for (const [c, g] of this.chains.entries()) g.visible = !s?.cut?.includes(c);
    if (s?.at == null) {
      this.back.set(k);
      this.twin.rotation.z = s?.cut?.length ? (s.cut[0] ? -0.16 : 0.16) : 0; // on one chain it hangs askew
      return;
    }
    this.back.set(s.stop ?? 0.37); // it tells the moment it was shot, from now on
    this.arm.visible = this.little.visible = false;
    const [hx, hy, hz] = Q.hall,
      far = hy - Q.hr * LOT.foot - floorAt(w, hx, hz),
      t = (w.tick - s.at + alpha) * TICK,
      over = s.down == null ? 0 : ease(Math.min(1, ((w.tick - s.down + alpha) * TICK) / 0.5));
    if (over > 0) this.douse();
    // on its rim, and then over on its back, dial to the roof
    this.twin.position.set(hx - 0.3 + over * 1.3, hy - drop(t, far, LOT.g) - over * (Q.hr * LOT.foot - 1.05), hz);
    this.twin.rotation.set(0, -Math.PI / 2, 0.12 + over * 0.2);
    this.twin.rotateX(-over * 1.2);
  }

  /** the lamp behind the dial has gone out */
  douse() {
    if (this.dark) return;
    this.dark = true;
    this.twin.traverse((m) => {
      if (!m.isMesh || !m.material.isMeshBasicMaterial) return;
      m.material = m.material.clone();
      m.material.color.multiplyScalar(0.3);
    });
  }

  // ---------------------------------------------------------------------------------------------------------------------------------- the scales
  /** the plate in the floor of the scales room, and its dial: it moves when you stand on it */
  scales() {
    const { plate, dial } = this.Q.scales,
      k = new Kit(),
      [x, y, z, sx, sz] = plate;
    k.box(
      'plain',
      sx,
      0.05,
      sz,
      (px, py, pz) => new THREE.Color(0x5a5e64).multiplyScalar(0.8 + 0.3 * chance(Math.round(px * 4), Math.round(pz * 4))).toArray(),
      [x, y + 0.03, z],
    );
    for (const s of [-1, 1]) k.box('plain', sx + 0.1, 0.07, 0.08, 0xc8923a, [x, y + 0.035, z + (s * sz) / 2]);
    const [dx, dy, dz, r] = dial;
    k.place([dx, dy, dz], [0, -Math.PI / 2, 0]);
    k.add('plain', new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.14, 26), 0x9a6a2a, [0, 0, -0.07], [Math.PI / 2, 0, 0]);
    k.add('glow', new THREE.CircleGeometry(r, 28), 0xe8dcb8, [0, 0, 0.005]);
    for (let i = 0; i <= 12; i++) {
      const a = -2.2 + (i / 12) * 4.4;
      k.box('plain', 0.03, i % 3 ? 0.08 : 0.15, 0.01, 0x2a1c14, [Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.012], [0, 0, -a]);
    }
    const g = k.group();
    mergeStatic(g);
    this.needle = new THREE.Mesh(new THREE.PlaneGeometry(0.05, r * 0.86).translate(0, r * 0.32, 0.02), bas({ color: 0xb02818 }));
    const at = new THREE.Group();
    at.position.set(dx, dy, dz);
    at.rotation.y = -Math.PI / 2;
    at.add(this.needle);
    this.group.add(g, at);
    this.load = 0;
    this.push = 0;
  }
  moveScales(w, dt) {
    const { plate } = this.Q.scales,
      p = w.player,
      on = Math.abs(p.x - plate[0]) < plate[3] / 2 && Math.abs(p.z - plate[2]) < plate[4] / 2 ? 0.71 : 0,
      h = Math.min(dt, 0.05);
    this.push += ((on - this.load) * 60 - this.push * 5) * h;
    this.load += this.push * h;
    this.needle.rotation.z = 2.2 - this.load * 4.4;
  }

  update(w, dt, alpha = 0, calm = false) {
    const now = w.time + alpha * TICK;
    if (this.sides) this.moveFish(w, now, dt, alpha, calm);
    if (this.curtain) this.moveCurtain(now, calm);
    this.moveShops(w);
    this.moveNets(w, alpha);
    if (this.gate) this.moveSea(w, dt, alpha, now);
    if (this.front) this.moveClock(w, alpha);
    if (this.needle) this.moveScales(w, dt);
    this.ice.update(w, (this.now = now));
  }
  /** what is thrown up when a part of it is hit or lands; the shake it gives, 0..1 */
  event(e) {
    const I = this.impacts,
      at = (k, y = 0, n = 1) => I?.burst(k, e.x, (e.y ?? 0) + y, e.z, n);
    if (e.type === 'side_hit') {
      this.jolt[e.i] = 1;
      at('soft', 0, 1.2);
    } else if (e.type === 'side_cut') at('metal', 1.2, 1);
    else if (e.type === 'side_land') {
      at('soft', 0.3, 4);
      at('water', 0.2, 2);
      return 0.35;
    } else if (e.type === 'net_cut') at('soft', 0, 2);
    else if (e.type === 'net_land') {
      at('soft', 0.3, 4);
      return 0.15;
    } else if (e.type === 'shop_open') return (at('metal', 0, 1.2), 0.2);
    else if (e.type === 'sluice_open') return (at('metal', 0, 1.5), 0.6);
    else if (e.type === 'lot_chain') return (at('metal', 0, 2), 0.2);
    else if (e.type === 'lot_bell' || e.type === 'lot_dull' || e.type === 'lot_clank') at('metal', 0, 0.8);
    else if (e.type === 'lot_land') {
      at('metal', 0.6, 5);
      at('stone', 0.3, 5);
      at('soft', 0.4, 6);
      return 1;
    } else if (e.type === 'washed_up') at('water', 0.6, 8);
    else if (e.type === 'thaw') {
      at('water', 1.4, 6);
      this.ice.thaw(e, this.now ?? 0);
    }
    return 0;
  }
}
