// INES, DRAWN BY NODE ALONE (no browser, no graphics card): the model of src/render/ines.js under the creatures' light, then a node twin of post.js's finish (tone
// shoulder, ten painted value steps, paper tooth, tinted shadows and lights, the ink line) at the game's own 960 pixels, blown up without smoothing. A picture
// of SHAPE and PAINT: the level's own light, haze and sun shadows are not in it.
// node tools/dev/rast-ines.mjs <out.png> [--views=front,three,side,back,face,...] [--w=300] [--h=420] [--px=3] [--cols=5] [--ink=0]
//   a view may be name@degrees[@distance[@height]]: that pose from any side, as near as you like (slide@60@0.9@0.7)
//   --kept=flare|scattergun|mallet|fists|...: the drowned one instead (keptview.js), with that weapon; her views are called k...
//   --ghost: the ghost of your best run (ghostview.js), light laid over the picture; her views are called g...
//   --turn=N: N frames of a slow turn, into the folder <out>
/* global process, console */
import * as THREE from 'three';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { makeInes } from '../../src/render/ines.js';
import { makeKept } from '../../src/render/keptview.js';
import { makeFlareCannon } from '../../src/render/models.js';
import { GHOST, GhostView } from '../../src/render/ghostview.js';
import { GhostRun } from '../../src/game/ghost.js';
import { ALL_WEAPONS } from '../../src/engine/defs.js';
import { GLINT, glintAt } from '../../src/render/glint.js';

const args = process.argv.slice(2),
  out = args[0],
  flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => [a.slice(2).split('=')[0], a.split('=')[1] ?? '1'])),
  W = Number(flags.w ?? 300),
  H = Number(flags.h ?? 420),
  PX = Number(flags.px ?? 2),
  FOCAL = 540 / 2 / Math.tan((35 * Math.PI) / 180); // the game's: 960 x 540 at 70 degrees
const STAND = { t: 0.7 };
/** [the way she is turned, how far the eye is, its height, the height it looks at, her pose] */
const VIEWS = {
  front: [0, 1.75, 1.2, 0.9, STAND],
  three: [0.7, 1.75, 1.2, 0.9, STAND],
  side: [Math.PI / 2, 1.75, 1.2, 0.9, STAND],
  back: [Math.PI, 1.75, 1.2, 0.9, STAND],
  backthree: [Math.PI + 0.7, 1.75, 1.2, 0.9, STAND],
  face: [0, 0.62, 1.6, 1.57, STAND],
  face3: [0.62, 0.62, 1.6, 1.57, STAND],
  faceL: [-0.75, 0.62, 1.6, 1.57, STAND],
  profile: [Math.PI / 2, 0.66, 1.6, 1.57, STAND],
  bust: [0.45, 0.95, 1.5, 1.36, STAND],
  walk: [0.8, 1.85, 1.2, 0.9, { t: 0.7, walk: 1, phase: 1.2 }],
  run: [0.9, 1.95, 1.2, 0.9, { t: 0.7, run: 1, phase: 1.35 }],
  run2: [0.9, 1.95, 1.2, 0.9, { t: 0.7, run: 1, phase: 0.2 }],
  runside: [Math.PI / 2, 1.95, 1.0, 0.9, { t: 0.7, run: 1, phase: 1.35 }],
  runback: [Math.PI + 0.5, 1.95, 1.2, 0.9, { t: 0.7, run: 1, phase: 1.35 }],
  aim: [0.65, 1.85, 1.2, 0.95, { t: 0.7, aim: 1 }],
  aimside: [Math.PI / 2, 1.85, 1.2, 0.95, { t: 0.7, aim: 1 }],
  aimfront: [0.1, 1.85, 1.3, 0.95, { t: 0.7, aim: 1 }],
  crouch: [0.8, 1.85, 1.1, 0.7, { t: 0.7, crouch: 1, aim: 1 }],
  slide: [1.1, 2.1, 1.1, 0.55, { t: 0.7, slide: 1, aim: 1 }],
  air: [0.8, 1.95, 1.1, 1.0, { t: 0.7, air: 1 }],
};
const BLOW = { t: 0.7, awake: true, strike: 0.5, dur: 1.2 },
  die = (style, dead) => [2.2, 2.9, 1.9, 0.35, { t: 0.7, dead, die: { style, side: 1, dist: 0 } }];
Object.assign(VIEWS, {
  kstand: [0, 2.6, 1.4, 1.12, { t: 0.7, awake: true }],
  kwalk: [0.5, 2.6, 1.4, 1.12, { t: 1.7, awake: true, walk: 1, phase: 1.2 }],
  kwalk2: [0.5, 2.6, 1.4, 1.12, { t: 2.2, awake: true, walk: 1, phase: 4.4 }],
  kraise: [0.45, 2.6, 1.4, 1.12, { ...BLOW, attack: 0.36 }],
  kfire: [0.45, 2.6, 1.4, 1.12, { ...BLOW, attack: 0.5 }],
  kreel: [0.45, 2.6, 1.4, 1.12, { t: 0.7, awake: true, reel: 1 }],
  kface: [0, 0.62, 1.55, 1.52, { t: 0.7, awake: true }],
  kthrown2: die('thrown', 0.2),
  kthrown: die('thrown', 1),
  kcrumple3: die('crumple', 0.3),
  kcrumple6: die('crumple', 0.55),
  kcrumple: die('crumple', 1),
  ktopple: die('topple', 1),
});
/** a ghost's view: [speed, weapon, what she does (ghost.js: 1 fires, 2 slides, 4 ducks, 8 flies), seconds into it] */
const g = (speed, gun, does, t) => [0.75, 2.6, 1.4, 0.95, { speed, gun, does, t }];
Object.assign(VIEWS, {
  gstand: g(0, 'flare', 0, 1),
  grun: g(9, 'flare', 0, 1.07),
  grun2: g(9, 'flare', 0, 1.2),
  gwalk: g(3.4, 'flare', 0, 1.1),
  gfire: g(5, 'scattergun', 1, 1),
  gswing: g(6, 'mallet', 1, 1.05),
  gblow: g(6, 'mallet', 1, 1.24),
  gcarry: g(6, 'mallet', 0, 1.07),
  gaxe: g(0, 'axe', 0, 1),
  gspear: g(0, 'boathook', 0, 1),
  gsaw: g(0, 'chainsaw', 0, 1),
  gup: g(0, 'mallet', 1, 0.95),
  gslide: g(9, 'rivet', 3, 1),
  gair: g(9, 'flare', 8, 1),
});
const png = (f) => PNG.sync.read(fs.readFileSync(new URL('../../assets/baked/' + f, import.meta.url))),
  atlases = { weapon: png('flarecannon_atlas.png'), guns: png('guns_atlas.png') };
const toLin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4),
  sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k,
  luma = (c) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
/** the paper: soft noise that does not move */
const grain = (x, y, s) => {
  const h = (i, j) => {
      const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453;
      return q - Math.floor(q);
    },
    f = (k) => {
      const X = x / k,
        Y = y / k,
        i = Math.floor(X),
        j = Math.floor(Y),
        u = sm(0, 1, X - i),
        v = sm(0, 1, Y - j);
      return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v);
    };
  return 0.5 * f(1.3) + 0.3 * f(3.1) + 0.2 * f(7);
};
const KEY = new THREE.Vector3(-0.75, 1.15, 1.1).normalize(),
  SKY = [0.62, 0.74, 0.86].map((x) => x * 0.36),
  GND = [0.3, 0.22, 0.24].map((x) => x * 0.34),
  KEYC = [1, 0.85, 0.64].map((x) => x * 0.62);

const cannon = makeFlareCannon(null, null, { hands: false }).group;
/** the ghost, shown in a film made for the view */
function ghostly() {
  const scene = new THREE.Scene(),
    made = {};
  let v = null;
  return {
    root: scene,
    pose({ speed, gun, does, t }) {
      const rows = Array.from({ length: 40 }, (_, i) => [0, 0, (-speed * i) / 10, Math.PI, ALL_WEAPONS.indexOf(gun), does & 1 && i !== 10 ? does - 1 : does]);
      v?.ines.root.removeFromParent();
      v = made[speed + gun + does] ??= new GhostView(new GhostRun({ rows, marks: [], time: 4 }), {});
      scene.add(v.ines.root);
      for (let i = 9; i >= 0; i--) v.update(t - i / 60, { x: 9, z: 0 }, 1 / 60);
      v.ines.root.position.set(0, 0, 0);
      v.ines.root.rotation.y = 0;
    },
  };
}
const ines = flags.ghost ? ghostly() : flags.kept ? makeKept({}, flags.kept) : makeInes({ gun: cannon, light: process.argv.includes('--light') });

let DIST = 0;
function draw(view, turn = 0) {
  const [name, deg, near, high] = view.split('@'),
    V0 = VIEWS[name],
    yaw = deg === undefined ? V0[0] : (Number(deg) * Math.PI) / 180,
    dist = Number(near ?? V0[1]),
    look = Number(high ?? V0[3]),
    eye = high === undefined ? V0[2] : look + 0.12 * dist,
    p = V0[4];
  DIST = dist;
  ines.root.rotation.y = yaw + turn;
  ines.pose({ ...p, fresh: true });
  ines.root.updateMatrixWorld(true);
  const cam = new THREE.Object3D();
  cam.position.set(0, eye, dist);
  const f = new THREE.Vector3(0, look - eye, -dist).normalize(),
    r = new THREE.Vector3(1, 0, 0),
    u = new THREE.Vector3().crossVectors(r, f),
    zb = new Float32Array(W * H), // 1 / distance; 0 = nothing there
    col = new Float32Array(W * H * 3),
    front = [],
    veil = new Float32Array(W * H), // how much light lies over it
    A = new THREE.Vector3(),
    N = new THREE.Vector3(),
    NM = new THREE.Matrix3();
  ines.root.traverse((m) => {
    if (!m.isMesh) return;
    for (let o = m; o; o = o.parent) if (!o.visible) return;
    const g = m.geometry,
      pos = g.attributes.position,
      nor = g.attributes.normal,
      c = m.material.vertexColors ? g.attributes.color : null, // (a gun has both: paint from the picture, wear in the corners)
      uv = g.attributes.uv,
      n = pos.count,
      S = new Float32Array(n * 6),
      mat = m.material,
      flat = !!mat.isMeshBasicMaterial,
      atlas = flat || mat.userData.atlas === 'none' ? null : (atlases[mat.userData.atlas] ?? atlases.weapon);
    NM.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) {
      A.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).sub(cam.position);
      const z = A.dot(f);
      S[i * 6] = W / 2 + (A.dot(r) / z) * FOCAL;
      S[i * 6 + 1] = H / 2 - (A.dot(u) / z) * FOCAL;
      S[i * 6 + 2] = z > 0.05 ? 1 / z : -1;
      N.fromBufferAttribute(nor, i).applyMatrix3(NM).normalize();
      S.set([N.x, N.y, N.z], i * 6 + 3);
    }
    const idx = g.index?.array,
      count = idx ? idx.length : n;
    for (let q = 0; q < count; q += 3) {
      const [a, b, d] = idx ? [idx[q], idx[q + 1], idx[q + 2]] : [q, q + 1, q + 2],
        [ax, ay, aw, bx, by, bw, dx, dy, dw] = [
          S[a * 6],
          S[a * 6 + 1],
          S[a * 6 + 2],
          S[b * 6],
          S[b * 6 + 1],
          S[b * 6 + 2],
          S[d * 6],
          S[d * 6 + 1],
          S[d * 6 + 2],
        ];
      if (aw < 0 || bw < 0 || dw < 0) continue;
      const area = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay);
      if (mat.side === THREE.DoubleSide ? area === 0 : area >= 0) continue;
      const x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx))),
        y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, dy)));
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, dy))); y <= y1; y++)
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx, dx))); x <= x1; x++) {
          const X = x + 0.5,
            Y = y + 0.5,
            w0 = ((bx - X) * (dy - Y) - (dx - X) * (by - Y)) / area,
            w1 = ((dx - X) * (ay - Y) - (ax - X) * (dy - Y)) / area,
            w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const iw = w0 * aw + w1 * bw + w2 * dw,
            o = y * W + x;
          if (mat.userData.ghost) {
            if (iw <= zb[o] || iw <= (front[o] ?? 0)) continue;
            front[o] = iw;
            const [k0, k1, k2] = [(w0 * aw) / iw, (w1 * bw) / iw, (w2 * dw) / iw],
              [nx, ny, nz] = [3, 4, 5].map((e) => k0 * S[a * 6 + e] + k1 * S[b * 6 + e] + k2 * S[d * 6 + e]),
              ray = new THREE.Vector3()
                .copy(f)
                .addScaledVector(r, (X - W / 2) / FOCAL)
                .addScaledVector(u, (H / 2 - Y) / FOCAL),
              face = Math.abs(nx * ray.x + ny * ray.y + nz * ray.z) / (Math.hypot(nx, ny, nz) * ray.length()),
              tall = cam.position.y + ray.y / iw,
              lit = Math.max(0, nx * -0.45 + ny * 0.72 + nz * 0.53) / Math.hypot(nx, ny, nz);
            veil[o] = 0.88 * sm(-0.05, 0.6, tall) * (GHOST.body + GHOST.lit * lit + GHOST.edge * (1 - face) ** GHOST.sharp);
            continue;
          }
          if (iw <= zb[o]) continue;
          zb[o] = iw;
          const [k0, k1, k2] = [(w0 * aw) / iw, (w1 * bw) / iw, (w2 * dw) / iw],
            at = (arr, s, e) => k0 * arr[a * s + e] + k1 * arr[b * s + e] + k2 * arr[d * s + e];
          let paint;
          if (atlas && uv) {
            const px = Math.min(atlas.width - 1, Math.max(0, Math.floor(at(uv.array, 2, 0) * atlas.width))),
              py = Math.min(atlas.height - 1, Math.max(0, Math.floor((1 - at(uv.array, 2, 1)) * atlas.height))),
              t = (py * atlas.width + px) * 4;
            paint = [0, 1, 2].map((e) => toLin(atlas.data[t + e] / 255) * mat.color.toArray()[e] * (c ? at(c.array, 3, e) : 1));
          } else if (c) paint = [0, 1, 2].map((e) => at(c.array, 3, e));
          else paint = mat.color.toArray();
          let lit = paint;
          if (!flat) {
            let nn = [at(S, 6, 3), at(S, 6, 4), at(S, 6, 5)];
            const l = Math.hypot(...nn) || 1;
            nn = nn.map((v) => v / l);
            const up = 0.5 + 0.5 * nn[1],
              k = Math.max(0, nn[0] * KEY.x + nn[1] * KEY.y + nn[2] * KEY.z),
              em = mat.emissive?.toArray() ?? [0, 0, 0];
            lit = paint.map((v, e) => v * (SKY[e] * up + GND[e] * (1 - up) + KEYC[e] * k) + em[e] * 0.35);
            if (atlas) lit = glintAt(lit, paint, nn, [0, 0, 1], { k: GLINT.gun, steel: true });
            const rim = sm(0.72, 0.82, 1 - Math.abs(nn[0] * -f.x + nn[1] * -f.y + nn[2] * -f.z));
            lit = lit.map((v, e) => v + [0.48, 0.6, 0.74][e] * rim * 0.05);
          } else lit = paint.map((v) => v * 1.6);
          col.set(lit, o * 3);
        }
    }
  });
  return finish(zb, col, { f, u, eye }, veil);
}
/** post.js in node: what it does to a picture's colours, and its ink */
function finish(zb, col, { f, u, eye }, veil) {
  const img = new Float32Array(W * H * 3),
    z = (x, y) => zb[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))] || 0.12;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = y * W + x,
        p1 = grain(x, y, 1),
        p2 = grain(x, y, 2);
      let c;
      if (zb[o]) c = [col[o * 3], col[o * 3 + 1], col[o * 3 + 2]];
      else {
        const h = y / H,
          sx = (x + 0.5 - W / 2) / FOCAL,
          sy = (H / 2 - y - 0.5) / FOCAL,
          dy = f.y + u.y * sy,
          far = dy < 0 ? -eye / dy : 1e9, // where this ray meets the ground
          floor = far * (f.z + u.z * sy) > -4.2 && dy < 0 ? 1 : 0;
        c = [mix(0.05, 0.05, floor), mix(0.075, 0.044, floor), mix(0.095, 0.05, floor)].map((v) => v * (1.15 - 0.5 * Math.abs(x / W - 0.5)) * (0.75 + 0.5 * h));
        if (floor) {
          const X = far * sx,
            Z = far * (f.z + u.z * sy) + DIST;
          c = c.map((v) => v * (1 - 0.62 * sm(0.62, 0.12, Math.hypot(X, Z * 1.1))));
        }
      }
      c = c.map((v, e) => 1 - (1 - v) * (1 - veil[o] * GHOST.color[e]));
      c = c.map((v) => v * 2.2 * 0.55).map((v) => (v * 2) / (1 + v));
      c = c.map((v) => Math.max(0, v) ** (1 / 2.2) * (0.9 + 0.2 * p1));
      const l0 = luma(c),
        lq = Math.max(0.05, Math.floor((l0 + (p2 - 0.5) / 10) * 10 + 0.5) / 10),
        k = lq / Math.max(l0, 0.02),
        w = sm(0.15, 0.7, lq);
      c = c.map((v, e) => Math.min(1, v * k) * mix([0.9, 1, 1.08][e], [1.07, 1, 0.93][e], w));
      if (flags.ink !== '0') {
        const m = z(x, y),
          e = (Math.abs(z(x - 1, y) + z(x + 1, y) - 2 * m) + Math.abs(z(x, y - 1) + z(x, y + 1) - 2 * m)) / Math.max(m, 1e-4),
          edge = sm(0.1, 0.3, e) * Math.min(1, 0.45 + 1.1 * p1),
          fine = sm(0.018, 0.05, e) * 0.5 * Math.min(1, 0.45 + 1.1 * p1); // (post.js draws a fainter inner line for the level only: kept faint)
        c = c.map((v, q) => mix(v, [0.035, 0.04, 0.06][q], Math.max(edge, zb[o] ? fine * 0.6 : 0) * 0.94));
      }
      img.set(c, o * 3);
    }
  return img;
}
function save(frames, cols, file) {
  const rows = Math.ceil(frames.length / cols),
    P = new PNG({ width: cols * W * PX, height: rows * H * PX });
  frames.forEach((im, n) => {
    const ox = (n % cols) * W * PX,
      oy = Math.floor(n / cols) * H * PX;
    for (let y = 0; y < H * PX; y++)
      for (let x = 0; x < W * PX; x++) {
        const s = (Math.floor(y / PX) * W + Math.floor(x / PX)) * 3,
          o = ((oy + y) * P.width + ox + x) * 4;
        for (let e = 0; e < 3; e++) P.data[o + e] = Math.min(255, Math.max(0, img8(im[s + e])));
        P.data[o + 3] = 255;
      }
  });
  fs.writeFileSync(file, PNG.sync.write(P));
}
const img8 = (v) => Math.round(v * 255);
const list = (flags.views ?? 'front,three,side,back,run').split(',');
if (flags.turn) {
  fs.mkdirSync(out, { recursive: true });
  const n = Number(flags.turn);
  for (let i = 0; i < n; i++) save([draw(list[0], (i / n) * Math.PI * 2)], 1, `${out}/${String(i).padStart(3, '0')}.png`);
} else
  save(
    list.map((v) => draw(v)),
    Math.min(list.length, Number(flags.cols ?? 5)),
    out,
  );
console.log('wrote', out);
