// THE LAST BELL (2026-12-31; design/THE_LAST_BELL.md): the bell in the tower of Marrow Quay, the first thing one shoots at and the last thing one kills.
/**
 * It is a flower that has been shut for sixty-seven levels. Asleep it is the bell everybody knows: its petals are folded up inside the bronze, its pupil has
 * sunk into the light. Shut, the petals lock over the mouth with the teeth between them, and nothing hurts it. Open, it looks at you: bronze petals, violet
 * ones inside them, teeth like organ pipes, a ring of light, and the clapper is the pupil. ONE set of petals does all of it, each of three plates that slide
 * over one another; nothing is swapped.
 *
 * The body is made at a third of its size and worn three times as big, so that the paint is as coarse as a thing of six metres wants it. The root stands at the
 * foot of the tower; `HANG` is the beam. It is in no level yet, so it stands in no list of creatures (models_choir.js) and its sheet is not loaded.
 * What the pose reads: `wake` 0 the old bell .. 1 tipped up out of its tower, `open` 0 shut .. 1 wide, `look` [x, y] where the pupil goes (-1..1),
 * `throw` metres from the tower to where it comes down, `toll` 0..1 the blow of a stroke, `dead` 0..1 torn off, fallen, lying in the yard.
 */
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { cloth, lerp, times, worn } from './flesh.js';
import { smooth } from './figurekit.js';
import { along, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  RAD = PI / 180,
  mix = (a, b, k) => a + (b - a) * k,
  C = cellsOf('lastbell'),
  LIP = 0.967,
  TALL = 1.7,
  N = 9, // petals
  M = 11, // the violet ones inside them
  V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
export const SIZE = 3,
  HANG = 22; // metres: the beam of the tower (quaybell.js)

/** the outline of the bell of level 1 (quaybell.js) from the lip up, drawn through smoothly, with the mouldings a founder turns on it */
const OUT = [[0.967, 0], [0.917, 0.133], [0.683, 0.5], [0.567, 0.967], [0.483, 1.433], [0.317, 1.65], [0.12, 1.695], [0.004, 1.7]]; // prettier-ignore
const outline = new THREE.CatmullRomCurve3(OUT.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.4); // prettier-ignore
const wires = [0.05, 0.085, 0.42, 0.455, 0.69, 0.725, 0.86];
export const radius = (() => {
  const l = outline.getPoints(90);
  return (y) => {
    const i = l.findIndex((q) => q.y >= y);
    return i <= 0 ? l[i < 0 ? 90 : 0].x : mix(l[i - 1].x, l[i].x, (y - l[i - 1].y) / Math.max(1e-6, l[i].y - l[i - 1].y));
  };
})();
const turned = (n) =>
  outline.getPoints(n).map((q) => {
    const f = q.y / TALL;
    // prettier-ignore
    return new THREE.Vector2(Math.max(0.004, q.x + 0.035 * smooth(0.05, 0, f) + 0.017 * Math.max(0,
      ...wires.map((w) => smooth(0.014, 0.003, Math.abs(f - w))))), q.y);
  });

/** the letters cast on its waist, each a few strokes in a box 1 wide and 1 high. They say what the wall of level 1 says */
const GLYPH = {
  W: [[[0, 1], [0.25, 0], [0.5, 0.75], [0.75, 0], [1, 1]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  I: [[[0.5, 0], [0.5, 1]]],
  R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.75], [0.8, 0.5], [0, 0.5]], [[0.45, 0.5], [1, 0]]],
  G: [[[1, 0.8], [0.7, 1], [0.2, 1], [0, 0.7], [0, 0.3], [0.2, 0], [1, 0], [1, 0.45], [0.6, 0.45]]],
  C: [[[1, 0.8], [0.7, 1], [0.2, 1], [0, 0.7], [0, 0.3], [0.2, 0], [0.7, 0], [1, 0.2]]],
  O: [[[0.25, 0], [0, 0.3], [0, 0.7], [0.25, 1], [0.75, 1], [1, 0.7], [1, 0.3], [0.75, 0], [0.25, 0]]],
  M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]],
}; // prettier-ignore
export const WORDS = 'WHEN I RING COME HOME ';

/** the petals. A leaf's half width at its length s (0..1), cut in plates [from, to] that lie over one another */
const leaf = (s) => 0.1 + 0.32 * smooth(0, 0.34, s) * Math.sqrt(Math.max(0, 1 - Math.max(0, (s - 0.36) / 0.65) ** 2.3)) - 0.1 * smooth(0.6, 1, s);
const PLATE = [
  [0, 0.42],
  [0.33, 0.74],
  [0.66, 1.0],
];
const LONG = 1.34; // a petal's length
/** plate `k`: it lies along +z from its hinge, its inner face down (-y, toward the light), its edges turned a little that way */
const plate = (k, light) => {
  const [a, b] = PLATE[k],
    n = [12, 11, 13][k];
  return {
    nu: 10,
    nv: light ? 8 : n,
    thick: 0.026,
    at: (u, v) => {
      const x = 1 - u * 2,
        s = mix(a, b, v),
        // torn where the sea and the shot have been at it, worst at the tip
        rag = (1 + 0.018 * S(s * 41 + k) * Math.abs(x)) * (k < 2 && v > 0.8 ? 1 - 0.42 * ((v - 0.8) / 0.2) ** 2 : 1),
        w = leaf(s) * rag * 1.12,
        rib = 0.03 * Math.exp(-((x / 0.09) ** 2)),
        side = 0.012 * smooth(0.55, 0.95, S((s * 9 - Math.abs(x) * 1.6) * PI * 1.6)) * smooth(0.02, 0.2, Math.abs(x)),
        cup = 0.13 * x * x * (0.5 + s);
      return [x * w, rib + side - cup + 0.012 * k, (s - a) * LONG + 0.05 * (1 - x * x) * v];
    },
    wears: (x, y, z, nx, ny) => (ny < -0.15 ? C.bronzeLt : C.bronze),
    tone: (u, v, inside) => {
      const x = Math.abs(1 - u * 2),
        s = mix(a, b, v),
        edge = smooth(0.8, 1, x);
      // (cloth darkens the inside to 0.45 by itself: that is the face it shows when it opens, so it is lit up again)
      const c = inside
        ? times(lerp([0.8, 1.15, 1.05], [2.3, 1.9, 1.5], smooth(0.0, 0.6, s)), 1 + 0.35 * edge)
        : lerp(lerp([1.1, 1.04, 0.98], [0.5, 0.95, 0.8], 0.7 * smooth(0.3, 0.9, S(x * 5 + s * 7) * S(s * 11 + 1))), [1.3, 1.2, 1.0], edge);
      return times(c, k ? mix(0.55, 1, smooth(0.02, 0.3, v)) : 1);
    },
  };
};
/** a violet one: `k` 0 the lower half, 1 the tip */
const frill = (k) => ({
  nu: 8,
  nv: 9,
  thick: 0.012,
  at: (u, v) => {
    const x = 1 - u * 2,
      s = (k + v) / 2,
      w = 0.19 * Math.pow(S(PI * Math.min(1, 0.16 + s * 0.86)), 0.75) * (s > 0.97 ? 0.3 : 1),
      wave = 0.045 * s * S(s * 17 + 2) * x * x * Math.sign(x);
    return [x * w, 0.02 * Math.exp(-((x / 0.14) ** 2)) - 0.07 * x * x + wave, v * 0.52];
  },
  wears: (x, y, z, nx, ny) => (ny < 0 ? C.petal : C.petalDk),
  tone: (u, v, inside) => {
    const s = (k + v) / 2;
    return times(lerp([0.75, 0.95, 1.1], [1.35, 0.95, 1.25], smooth(0.1, 0.8, s)), inside ? 2.1 : 0.8);
  },
});

/** the light in its mouth: a shallow eye of many threads, brightest round the pupil. Coloured corner by corner: it is lit by nothing but itself */
function iris(light) {
  const seg = light ? 48 : 96,
    rows = light ? 8 : 16,
    pos = [],
    col = [],
    idx = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= seg; i++) {
      const r = j / rows,
        a = (i / seg) * 2 * PI,
        q = i % seg,
        thread = 0.5 + 0.5 * S(q * 2.4 + 2 * S(q * 0.37)) * S(q * 0.9 + r * 5),
        deep = thread * smooth(0.25, 0.6, r) * (1 - smooth(0.92, 1, r));
      pos.push(S(a) * r, -Math.sqrt(1 - r * r * 0.94) - 0.05 * deep, K(a) * r);
      let c = lerp([0.93, 1, 0.86], [0.09, 0.95, 0.72], smooth(0.3, 0.62, r));
      c = lerp(c, [0.02, 0.4, 0.42], smooth(0.62, 0.86, r));
      c = lerp(c, [0.1, 0.02, 0.18], smooth(0.86, 1, r));
      col.push(...times(c, mix(0.55, 1.12, thread) * mix(1, 0.94, r)));
    }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i,
        b = a + seg + 1;
      idx.push(a, a + 1, b + 1, a, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** where a petal points: 0 out from the lip, 90 the way the mouth looks, 180 across it, 240 up inside the bell. [hinge, what each further plate adds] */
const WAY = { asleep: [212, 24], shut: [122, 29], open: [4, -13] },
  FRILL = { asleep: [230, 16], shut: [226, 20], open: [27, -28] },
  TOOTH = { asleep: 236, shut: 93, open: 46 };
/** from asleep to awake and shut (`wake`), from shut to open (`open`) */
const way = (T, wake, open) => T.asleep.map((v, i) => mix(mix(v, T.shut[i], wake), T.open[i], open));

/**
 * Shut it is a mouth, not a shutter: five petals come down and four come up and meet at `GAP`, a little under the middle. Each petal: [its turn on the hinge
 * so that it hangs straight, how big, how wide, fold at the hinge, fold at each further plate]
 */
const GAP = -0.12,
  LID = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * 360,
      b = a > 180 ? a - 360 : a,
      u = Math.abs(b),
      s = Math.sign(b);
    if (u < 10) return [0, 0.8, 1.35, 116, 30];
    if (u < 50) return [s * 30, 0.74, 1.35, 118, 28];
    if (u < 90) return [s * 30, 0.44, 1.3, 124, 24];
    if (u < 130) return [s * -46, 0.5, 1.4, 124, 26];
    return [s * -9, 0.55, 1.6, 118, 34];
  }),
  /** the teeth at that slit, a pair each: [x, hanging (1) or standing (-1)] */
  BITE = [[0.2, 1], [0.6, 1], [0.7, -1], [0.36, -1], [0, -1], [-0.36, -1], [-0.7, -1], [-0.6, 1], [-0.2, 1]]; // prettier-ignore

const NECK = 11;
/** the four roots it holds its tower with: over the lintel, round the post, down the stone */
const GRIP = [
  [-1.4, 1.53],
  [1.4, 1.53],
  [-1.53, -1.2],
  [1.53, -1.2],
];

export function lastbell(tex) {
  const eyeMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    made = makeCreature(
      tex,
      (R) => {
        const fine = R.light ? 6 : 10;
        R.joint('big', null, [0, 0, 0]);
        J3(R.J.big);
        R.joint('bell', 'big', [0, 0, 0]);
        // the bronze: weather runs down it, verdigris sits under every wire
        const weather = (a, f) => {
          const run = smooth(0.25, 0.95, S(a * 11 + 2 * S(f * 5)) * 0.5 + 0.5 * S(a * 4 + 1)) * smooth(0.95, 0.3, f),
            under = Math.max(...wires.map((w) => smooth(0.05, 0.0, w - f) * (f < w ? 1 : 0)));
          return times(lerp([1.12, 1.06, 1], [0.45, 0.95, 0.8], Math.min(1, 0.75 * run + 0.4 * under)), 0.62 + 0.42 * smooth(0, 0.22, f));
        };
        R.prim('bell', worn(turned(R.light ? 26 : 52), R.light ? 28 : 56, { dent: 0.006, tone: weather }), C.bronze, { pos: [0, -TALL, 0] });
        // prettier-ignore
        R.lathe('bell', [[0.55, -0.55], [0.6, -0.95], [0.7, -1.28], [0.84, -1.5], [0.93, -1.64],
          [0.985, -1.7]].map(([x, y]) => ({ x, y })), 40, C.throat, { inside: true });
        // what is cast on it
        const y0 = 0.5 * TALL,
          tall = 0.17;
        if (!R.light)
          [...WORDS].forEach((ch, i) => {
            for (const line of GLYPH[ch] ?? []) {
              const pts = line.map(([x, y]) => {
                const yy = y0 + y * tall,
                  r = radius(yy) + 0.008,
                  a = ((i + (x - 0.5) * 0.62) / WORDS.length) * 2 * PI;
                return [S(a) * r, yy - TALL, K(a) * r];
              });
              R.tube('bell', pts, pts.map(() => 0.021), 5, C.bronzeLt); // prettier-ignore
            }
          });
        // the crown it was hung by
        for (let i = 0; i < 4; i++) R.tor('bell', 0.1, 0.028, 7, 14, C.iron, { pos: [0, 0.05, 0], rot: [0, i * 0.785, 0], scale: [1, 1.25, 1] });
        R.cyl('bell', 0.14, 0.16, 0.07, 12, C.iron, { pos: [0, 0.0, 0] });
        // the roots under its bronze: asleep they are in it, awake they have come through the shoulder and hold it
        R.joint('claws', 'bell', [0, 0, 0]);
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + 0.25 * S(i * 3),
            l = 0.75 + 0.4 * Math.abs(S(i * 2.3)),
            pts = [0, 0.12, 0.3, 0.5, 0.72, 1].map((q) => {
              const d = q * l,
                b = a + 0.22 * S(q * 6 + i),
                r = d < 0.1 ? 0.13 : radius(TALL - d) + 0.03;
              return [S(b) * r, 0.07 - d, K(b) * r];
            });
          R.tube('claws', soft(pts, fine), along([0.06, 0.075, 0.06, 0.05, 0.035, 0.008], fine), 7, i % 2 ? C.root : C.rootDk);
        }

        // the petals, each on its hinge at the lip
        for (let i = 0; i < N; i++) {
          const a = (i / N) * 2 * PI;
          R.joint('at' + i, 'bell', [S(a) * LIP * 0.965, -TALL + 0.015, K(a) * LIP * 0.965], [0, a, 0]);
          let on = 'at' + i;
          for (let k = 0; k < 3; k++) {
            const me = 'p' + i + k;
            R.joint(me, on, [0, 0, k ? (PLATE[k][0] - PLATE[k - 1][0]) * LONG : 0]);
            cloth(R, me, 'lastbell-plate' + k, plate(k, R.light));
            // light runs up its inner face: a rib and what branches from it
            const [s0, s1] = PLATE[k],
              z = (s) => (s - s0) * LONG,
              low = (x) => -0.034 - 0.13 * x * x * (0.5 + s0);
            const q = Math.min(s1, 0.93);
            // prettier-ignore
            R.tube(me, [[0, low(0), z(s0 + 0.03)], [0, low(0), z(mix(s0, q, 0.5))], [0, low(0) + 0.006, z(q)]],
              along([0.017, 0.015, 0.011].map((v) => v * (1 - 0.25 * k)), 2), 4, 'glow');
            for (const d of [-1, 1])
              for (const f of k === 2 ? [0.12, 0.42] : [0.2, 0.55]) {
                const s = mix(s0, s1, f),
                  w = leaf(Math.min(0.97, s + 0.12)) * 0.78;
                R.tube(me, [[0, low(0), z(s)], [d * w * 0.5, low(0.45), z(s + 0.075)], [d * w, low(0.85), z(s + 0.13)]], [0.01, 0.008, 0.002], 3, 'glow'); // prettier-ignore
              }
            // the pin it hangs on
            if (!k) R.cyl(me, 0.034, 0.034, 0.4, 8, C.iron, { pos: [0, 0.0, 0], rot: [0, 0, PI / 2] });
            on = me;
          }
        }
        for (let i = 0; i < M; i++) {
          const a = ((i + 0.5) / M) * 2 * PI;
          R.joint('fa' + i, 'bell', [S(a) * 0.86, -TALL + 0.03, K(a) * 0.86], [0, a, 0]);
          R.joint('f' + i, 'fa' + i, [0, 0, 0]);
          cloth(R, 'f' + i, 'lastbell-frill0', frill(0));
          R.joint('g' + i, 'f' + i, [0, 0, 0.52]);
          cloth(R, 'g' + i, 'lastbell-frill1', frill(1));
        }
        // teeth: two pipes to every gap between two petals, none as long as its neighbour
        for (let i = 0; i < N; i++) {
          const a = ((i + 0.5) / N) * 2 * PI;
          R.joint('ta' + i, 'bell', [0, -TALL + 0.02, 0], [0, a, 0]);
          R.joint('t' + i, 'ta' + i, [0, 0, 0.83]);
          for (const s of [-1, 1]) {
            const l = 0.5 + 0.18 * Math.abs(S(i * 1.9 + s)),
              x = s * 0.125;
            // prettier-ignore
            R.tube('t' + i, soft([[x, 0.02, -0.04], [x, 0, l * 0.4], [x * 0.9, -0.05, l * 0.72],
              [x * 0.55, -0.19, l]], 6), along([0.066, 0.068, 0.042, 0.004], 6), 9, C.bone);
            R.tor('t' + i, 0.064, 0.018, 6, 12, C.bronzeLt, { pos: [x, 0, 0.05] });
            R.box('t' + i, 0.05, 0.03, 0.045, C.throat, { pos: [x, -0.05, 0.14] }); // the mouth of the pipe
          }
        }
        // threads of light between the teeth and the eye
        R.joint('stamen', 'bell', [0, -TALL + 0.12, 0]);
        for (let i = 0; i < 16; i++) {
          const a = i * 0.3927 + 0.1,
            l = 0.3 + 0.13 * (i % 3),
            tip = [S(a + 0.08) * (0.7 + 0.05 * (i % 2)), -l, K(a + 0.08) * (0.7 + 0.05 * (i % 2))];
          R.tube('stamen', [[S(a) * 0.8, 0, K(a) * 0.8], [S(a) * 0.78, -l * 0.6, K(a) * 0.78], tip], [0.022, 0.016, 0.01], 5, C.petal); // prettier-ignore
          R.sph('stamen', 0.034, 7, 6, 'glow', { pos: tip, scale: [1, 1.5, 1] });
        }
        // shut, its light stands between its teeth
        R.joint('seam', 'bell', [0, -TALL, 0]);
        const slit = [-0.94, -0.72, -0.4, 0, 0.4, 0.72, 0.94].map((x) => [x, -0.46 * Math.sqrt(1 - x * x) - 0.02, GAP - 0.02 + 0.14 * x * x]);
        R.tube('seam', soft(slit, 16), along([0.01, 0.08, 0.125, 0.14, 0.125, 0.08, 0.01], 16), 8, 'glow');
        // the eye and its pupil
        R.joint('eye', 'bell', [0, -1.36, 0]);
        R.J.eye.add(new THREE.Mesh(iris(R.light), eyeMat));
        R.joint('clap', 'bell', [0, -0.25, 0]);
        R.joint('ball', 'clap', [0, -1.6, 0]);
        // prettier-ignore
        R.lathe('ball', [[0.004, -0.27], [0.1, -0.255], [0.19, -0.2], [0.255, -0.1], [0.275, 0], [0.25, 0.11],
          [0.15, 0.21], [0.07, 0.27], [0.06, 0.6]].map(([x, y]) => ({ x, y })), 26, C.pupil);
        R.tor('ball', 0.279, 0.012, 6, 26, C.iron, { rot: [PI / 2, 0, 0] });
        R.sph('ball', 0.045, 10, 8, 'glow', { pos: [-0.1, -0.235, 0.1], scale: [1.25, 0.4, 1] }); // one window of light in it
        R.sph('ball', 0.02, 8, 6, 'glow', { pos: [0.1, -0.245, -0.08], scale: [1, 0.4, 1] });

        // the stalk: a plait of three roots, in short lengths that are laid along whatever way it goes
        for (let i = 0; i < NECK; i++) {
          R.joint('n' + i, 'big');
          for (let s = 0; s < 3; s++) {
            const pts = [-0.12, 0.2, 0.5, 0.8, 1.12].map((v) => {
              const a = ((s + v + i) / 3) * 2 * PI;
              return [S(a) * 0.085, v, K(a) * 0.085];
            });
            R.tube('n' + i, pts, [0.05, 0.088, 0.092, 0.088, 0.05], 7, s ? C.root : C.rootDk);
          }
        }
        // what holds the tower
        for (const [i, [x, z]] of GRIP.entries()) {
          const j = 'grip' + i,
            s = Math.sign(x),
            q = Math.sign(z),
            // prettier-ignore
            line = [[0, 0.32, 0], [x * 0.5, 0.42, z * 0.45], [x * 0.98, 0.2, z * 0.9], [x + s * 0.26, -0.5, z + q * 0.12],
              [x + s * 0.1, -1.4, z + q * 0.3], [x + s * 0.3, -2.5, z + q * 0.12], [x + s * 0.12, -3.6, z + q * 0.26], [x + s * 0.32, -4.7 + 0.3 * i, z + q * 0.2]],
            m = fine * 2,
            way3 = soft(line, m),
            r3 = along([0.1, 0.14, 0.15, 0.13, 0.12, 0.1, 0.075, 0.012], m);
          R.joint(j, 'big', [0, 0, 0]);
          R.tube(j, way3, r3, 8, i % 2 ? C.root : C.rootDk);
          for (let w = 0; w < 2; w++)
            // prettier-ignore
            R.tube(j, way3.map((p, n) => [p[0] + S(n * 0.8 + w * PI) * r3[n], p[1],
              p[2] + K(n * 0.8 + w * PI) * r3[n]]), r3.map((v) => v * 0.5), 5, w ? C.rootDk : C.root);
          for (const [n, l] of [
            [0.52, 0.34],
            [0.68, 0.42],
            [0.86, 0.3],
          ]) {
            // its fruit
            const p = way3[Math.round(n * (way3.length - 1))],
              c = [p[0] + s * 0.24, p[1] - 0.34, p[2] + q * 0.12];
            R.tube(j, [p, [p[0] + s * 0.2, p[1] + 0.02, p[2] + q * 0.08], [c[0], c[1] + l * 0.5, c[2]]], [0.04, 0.03, 0.03], 5, C.root); // prettier-ignore
            // prettier-ignore
            R.lathe(j, [[0.004, -l * 0.62], [0.05, -l * 0.5], [0.15, -l * 0.16], [0.16, l * 0.1], [0.09, l * 0.4],
              [0.03, l * 0.55]].map(([a, b]) => ({ x: a, y: b })), 18, C.petal, { pos: c });
            R.sph(j, 0.075, 8, 6, 'glow', { pos: [c[0], c[1] - l * 0.05, c[2] + q * 0.112], scale: [0.8, 2.1, 0.55] });
          }
        }
      },
      pose,
      { sculpted: 'lastbell', maxLift: 0, afterGround: (p, J) => (J.rig.position.y = HANG) },
    );
  made.glow.fog = false; // (like the lamp of the old bell: it is seen through the haze of the whole yard)
  // its light is its life: it goes out with it
  const lit = [eyeMat.color.clone(), made.glow.color.clone()],
    put = made.pose;
  // (the green shimmer of the bell of level 1 while it sleeps; awake, its bronze is warm from its own light)
  const old = new THREE.Color(0x14403a),
    warm = new THREE.Color(0x2c190c),
    now = new THREE.Color();
  made.pose = (p) => {
    put(p);
    now.copy(old).lerp(warm, ease(clamp01(p.wake ?? 0))).multiplyScalar(1 - 0.8 * clamp01(p.dead ?? 0)); // prettier-ignore
    made.mat.emissive.add(now);
    const k = 1 - 0.93 * ease(clamp01(((p.dead ?? 0) - 0.55) / 0.45));
    eyeMat.color.copy(lit[0]).multiplyScalar(k * mix(2.4, 1, ease(clamp01(p.wake ?? 0))));
    made.glow.color.copy(lit[1]).multiplyScalar(k);
  };
  return made;
}
const J3 = (j) => j.scale.setScalar(SIZE);

function pose(p, J) {
  const t = p.t,
    d = ease(clamp01(p.dead ?? 0)),
    fell = ease(clamp01((p.dead ?? 0) / 0.6)),
    wake = Math.max(ease(clamp01(p.wake ?? 0)), d),
    open = ease(clamp01(p.open ?? 0)) * (1 - 0.0 * d),
    toll = p.toll ?? 0,
    live = 1 - d,
    [lx, ly] = p.look ?? [0, 0];
  // asleep it hangs true; awake its stalk has let it out between the posts and it holds its mouth up to you; torn off, it lies on its side in the yard
  const sway = 0.03 * S(t * 0.7) * wake * live,
    lie = -(PI / 2 + 0.29);
  J.bell.position.set(
    0.05 * S(t * 0.5) * wake * live,
    mix(-0.4 * wake + 0.03 * S(t * 1.1) * wake, 0.79 - HANG / SIZE, fell ** 2),
    mix(1.07 * wake, (p.throw ?? 14) / SIZE, fell),
  );
  J.bell.rotation.set(mix(-1.06 * wake - 0.12 * ly * wake + 0.3 * toll, lie, fell), 0.18 * lx * wake * live + 0.5 * d, sway + 0.35 * fell);
  J.claws.scale.set(mix(0.66, 1, wake), 1, mix(0.66, 1, wake));

  const P = way(WAY, wake, open),
    F = way(FRILL, wake, open),
    T = mix(mix(TOOTH.asleep, TOOTH.shut, wake), TOOTH.open, open);
  const bite = smooth(0.35, 1, wake) * (1 - open) * live; // how much of a mouth it is
  for (let i = 0; i < N; i++) {
    const L = LID[i],
      [bx, up] = BITE[i],
      a = (i / N) * 2 * PI + 0.35,
      c = K(a),
      // fallen: the ones on top hang over its mouth like a lid, the ones under it lie flat before it, the others droop
      limp = (c > 0 ? 112 : 91) * c * c + 40 * (1 - c * c),
      breath = (3.2 * S(t * 1.6 + i * 0.7) * open + 1.2 * S(t * 2.3 + i * 2.1) * (1 - open)) * wake * live,
      h = mix(mix(P[0], L[3], bite) + breath + (i % 2 ? 2.5 : -2.5) * wake * open - 26 * toll * open, limp, d),
      q = mix(mix(P[1], L[4], bite) + breath * 0.6, c > 0 ? 9 : 2, d) + open * live * 5 * S(i * 2.4);
    J['p' + i + 0].rotation.set(h * RAD, L[0] * RAD * bite, (0.15 * (1 - open) * (1 - bite) + 0.1 * S(i * 1.7) * open) * wake);
    J['p' + i + 1].rotation.set(q * RAD, 0, 0);
    J['p' + i + 2].rotation.set(q * 1.15 * RAD, 0, 0);
    // asleep they are small and folded away; shut, narrow enough to leave a seam of light; open, as wide as they will go
    const small = mix(mix(0.36, 1 + 0.07 * S(i * 3.1) * open, smooth(0.05, 0.6, wake)), L[1], bite),
      w = [0.62, 0.62, 0.62].map((v) => mix(mix(mix(v * mix(0.6, 1, wake), 1, open), L[2], bite), 1, d));
    for (let k = 0; k < 3; k++) J['p' + i + k].scale.set((k ? 1 : small) * w[k], k ? 1 : small, k ? 1 : small);
    J['t' + i].scale.setScalar(mix(mix(0.45, 1, smooth(0.1, 0.7, wake)), up > 0 ? 0.78 : 0.6, bite));
    const b = a + PI / N,
      tc = K(b);
    const home = up > 0 ? (a - 0.35 > PI ? 2 * PI : 0) : PI,
      at = J['ta' + i];
    at.rotation.y = mix(a - 0.35 + PI / N, home, bite);
    at.position.set(bx * bite, -TALL + 0.02 - 0.53 * Math.sqrt(1 - bx * bx) * bite, GAP * bite);
    J['t' + i].position.z = mix(0.83, up > 0 ? 0.3 : 0.2, bite);
    J['t' + i].rotation.set(mix(mix(T + 2.5 * S(t * 2 + i) * wake, up > 0 ? 160 : 158, bite), tc > 0 ? 100 : 72, d) * RAD, 0, 0);
  }
  for (let i = 0; i < M; i++) {
    const c = K(((i + 0.5) / M) * 2 * PI + 0.35),
      br = 5 * S(t * 1.9 + i * 1.3) * open * live;
    J['f' + i].rotation.x = mix(F[0] + br, (c > 0 ? 120 : 88) * c * c + 62 * (1 - c * c), d) * RAD;
    J['f' + i].scale.setScalar(mix(0.5, 0.98 + 0.17 * S(i * 2.7), Math.max(open, d)));
    J['g' + i].rotation.x = mix(F[1] + br * 1.6 + 9 * S(i * 2.9) * open, 14, d) * RAD;
  }
  J.seam.scale.setScalar(Math.max(0.001, smooth(0.6, 1, wake) * (1 - smooth(0.02, 0.25, open)) * (1 - d) * (1 + 0.02 * S(t * 1.7))));
  const seen = mix(0.54, 1, wake),
    beat = 1 + 0.03 * S(t * 1.7);
  J.stamen.scale.setScalar(Math.max(0.001, open * (1 - 0.4 * d)));
  J.eye.position.y = mix(-1.22, -1.36, wake);
  J.eye.scale.set(0.8 * seen * beat, mix(0.78, 0.3, wake), 0.8 * seen * beat);
  // the pupil comes up out of the light as it wakes, and goes where you go
  J.clap.rotation.set(-0.17 * ly * wake * live + 0.1 * d, 0, 0.17 * lx * wake * live + 0.16 * d);
  J.ball.position.y = mix(-1.18, mix(-1.53, -1.05, bite), smooth(0.25, 0.8, wake));

  // the stalk, laid from the roof to the crown
  const torn = smooth(0.02, 0.2, p.dead ?? 0);
  J.bell.updateMatrix();
  W.set(0, 0.1, 0).applyMatrix4(J.bell.matrix);
  V.set(0, 1, 0).applyQuaternion(J.bell.quaternion);
  const A = [0, 0.62, -0.05],
    B = torn ? [0.12 * S(t), -0.75, 0.5] : [W.x, W.y, W.z],
    out = torn ? [0, 0.4, 0.5] : [V.x * 0.55 * wake, V.y * 0.55 * wake + 0.02, V.z * 0.55 * wake],
    at = (s) => {
      const u = 1 - s;
      // (out of the roof backwards and down, into the crown from behind it)
      return [0, 1, 2].map((e) => u ** 3 * A[e] + 3 * u * u * s * (A[e] + [0, -0.12, -0.3 * wake][e]) + 3 * u * s * s * (B[e] + out[e]) + s ** 3 * B[e]);
    };
  for (let i = 0; i < NECK; i++) {
    const a = at(i / NECK),
      b = at((i + 1) / NECK),
      n = J['n' + i],
      thick = mix(0.32, 1, wake) * (torn ? mix(1, 0.25, i / NECK) : 1);
    V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    n.position.set(...a);
    n.scale.set(thick, V.length() || 0.001, thick);
    n.quaternion.setFromUnitVectors(UP, V.normalize());
  }
  for (let i = 0; i < 4; i++) J['grip' + i].scale.setScalar(Math.max(0.001, smooth(0.1 + 0.08 * i, 0.75 + 0.06 * i, wake)));
}
