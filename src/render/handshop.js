// THE HAND, SCULPTED (the owner, 2026-12-27: "Focus 100% on the arms, hands, melee weapons, and weapons"). The old hands were four rings on a ball. These have
// bones: a wrist, four long bones in the palm, three to a finger, a thumb that closes the other way; flesh is laid over them and melts together where flesh does (a
// finger into its
// knuckle) and not
// where it does not (a finger beside a finger). Skin, nails, scraped knuckles and the linen Ines winds round her palm are painted in the corners.
// How: every bone is a distance (how far is this point from the flesh?), the surface is where the distance is nothing, found on a fine grid only where the flesh is near
// ("surface nets"). A shape is worked out once in a session and shared by every gun.
//
// A RIGHT hand's space, closed (grip, trigger): what it holds runs along y, the thumb's side up; the knuckles are at +x, the wrist at -x and below, the back of the
// hand at +z.
// A busy LEFT hand's space (pinch, cup, flat): the palm looks down (-y), the fingers point forward (-z), the thumb is at +x. The FIST is a right one: the back of it
// up (+y), it strikes toward -z, the thumb at -x. `mirror` makes the other hand.
import * as THREE from 'three';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  clamp01 = (x) => Math.min(1, Math.max(0, x)),
  step = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const lin = (...c) =>
  c.map((x) => {
    x /= 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
const PAINT = {
  skin: lin(212, 150, 120),
  flush: lin(202, 108, 88), // knuckles, fingertips
  deep: lin(112, 58, 44), // where skin meets skin
  nail: lin(216, 168, 138),
  linen: lin(214, 199, 166),
  worn: lin(172, 150, 114), // the palm side, and where it rubs
  seam: lin(92, 70, 46), // the edge of a turn of linen
  tar: lin(74, 52, 38),
};

// ------------------------------------------------------------------------------------------------------------------------------------ the poses
const polar = (deg, r, y) => [Math.sin((deg * Math.PI) / 180) * r, y, Math.cos((deg * Math.PI) / 180) * r];
/** the middle joints of a finger that goes round a haft: angles from the back of the hand (+z) toward the knuckles (+x) and on */
const round = (y, [a, b, c, d], [ra, rb, rc, rd], drop = 0.004) => [
  polar(a, ra, y),
  polar(b, rb, y - drop * 0.4),
  polar(c, rc, y - drop),
  polar(d, rd, y - drop),
];
const GRIP = [
  round(0.037, [40, 88, 130, 172], [0.058, 0.055, 0.046, 0.041], 0.002),
  round(0.0125, [36, 88, 132, 176], [0.0595, 0.0575, 0.0475, 0.0415]),
  round(-0.012, [31, 84, 128, 170], [0.058, 0.0555, 0.046, 0.041]),
  round(-0.0345, [25, 74, 114, 150], [0.0545, 0.0515, 0.044, 0.04], 0.002),
];
/** a busy left hand: how far each joint of a finger turns down (knuckle, middle, tip) */
function busy({ curl, more, fan, thumb }) {
  const LEN = [0.94, 1.04, 1, 0.8];
  const fingers = LEN.map((k, n) => {
    let p = [0.031 - n * 0.0212, 0.006 - 0.003 * Math.abs(n - 1.2), -0.036 + (n === 3 ? 0.006 : 0)],
      down = 0;
    const side = fan * (1.4 - n),
      out = [p];
    [0.036, 0.027, 0.021].forEach((len, j) => {
      down += curl[j] + more * n * (j < 2 ? 1 : 0);
      p = [p[0] + Math.sin(side) * Math.cos(down) * len * k, p[1] - Math.sin(down) * len * k, p[2] - Math.cos(side) * Math.cos(down) * len * k];
      out.push(p);
    });
    return out;
  });
  return { fingers, thumb: [[0.022, -0.008, 0.036], ...thumb], wrist: [0, 0.002, 0.052], back: [0, 1, 0], along: [0, 0, 1] };
}
export const POSES = {
  grip: {
    fingers: GRIP,
    thumb: [
      [-0.03, 0.006, 0.042],
      [-0.047, 0.043, 0.012],
      [-0.036, 0.059, -0.022],
      [-0.008, 0.061, -0.043],
    ],
    wrist: [-0.047, -0.03, 0.046],
    back: [0.12, 0, 1],
    along: [-0.8, -0.55, 0.15],
  },
  // a fist shut round a haft: the fingers go all the way round it and the thumb comes the other way to meet them (the owner, of the hammer: "fix the fuckin' hands";
  // the grip above is a pistol's, with its thumb up)
  haft: {
    fingers: [
      round(0.033, [44, 92, 142, 190], [0.056, 0.053, 0.0445, 0.042], 0.001),
      round(0.0105, [40, 92, 144, 194], [0.0575, 0.0545, 0.045, 0.042], 0.001),
      round(-0.0125, [35, 88, 140, 188], [0.056, 0.053, 0.0445, 0.042], 0.001),
      round(-0.034, [29, 78, 126, 170], [0.053, 0.05, 0.043, 0.041], 0.001),
    ],
    thumb: [[-0.026, 0.004, 0.045], polar(-72, 0.053, 0.03), polar(-112, 0.049, 0.046), polar(-152, 0.0455, 0.05)],
    wrist: [-0.05, -0.018, 0.05],
    back: [0.12, 0, 1],
    along: [-0.9, -0.3, 0.2],
  },
  // (the index finger lies along the frame, ready)
  trigger: {
    fingers: [
      [
        [0.036, 0.038, 0.047],
        [0.077, 0.041, 0.039],
        [0.1, 0.037, 0.03],
        [0.12, 0.031, 0.022],
      ],
      ...GRIP.slice(1),
    ],
    thumb: [
      [-0.03, 0.006, 0.042],
      [-0.045, 0.046, 0.014],
      [-0.028, 0.06, -0.026],
      [0.004, 0.06, -0.04],
    ],
    wrist: [-0.047, -0.03, 0.046],
    back: [0.12, 0, 1],
    along: [-0.8, -0.55, 0.15],
  },
  fist: {
    fingers: [0, 1, 2, 3].map((n) => {
      const x = [-0.035, -0.0118, 0.0115, 0.0335][n],
        z = [-0.05, -0.056, -0.053, -0.045][n],
        y = [0.013, 0.016, 0.013, 0.008][n],
        k = [0.97, 1.05, 1, 0.84][n];
      return [
        [x, y, z],
        [x * 1.02, y - 0.036 * k, z - 0.014 * k],
        [x * 0.98, y - 0.05 * k, z + 0.012 * k],
        [x * 0.96, y - 0.033 * k, z + 0.026 * k],
      ];
    }),
    thumb: [
      [-0.026, -0.008, 0.024],
      [-0.052, -0.026, -0.012],
      [-0.044, -0.045, -0.047],
      [-0.014, -0.051, -0.058],
    ],
    wrist: [0, 0, 0.046],
    back: [0, 1, 0],
    along: [0, 0, 1],
  },
  pinch: busy({
    curl: [0.42, 0.62, 0.5],
    more: 0.16, // (each finger further from the thumb is bent a little more)
    fan: 0.05,
    thumb: [
      [0.042, -0.014, 0.01],
      [0.051, -0.034, -0.026],
      [0.036, -0.05, -0.06],
    ],
  }),
  cup: busy({
    curl: [0.3, 0.5, 0.45],
    more: 0.02,
    fan: 0.12,
    thumb: [
      [0.046, -0.012, 0.012],
      [0.071, -0.03, -0.014],
      [0.078, -0.057, -0.042],
    ],
  }),
  flat: busy({
    curl: [0.04, 0.1, 0.08],
    more: 0.02,
    fan: 0.05,
    thumb: [
      [0.046, -0.008, 0.012],
      [0.063, -0.012, -0.018],
      [0.07, -0.016, -0.05],
    ],
  }),
};

// ------------------------------------------------------------------------------------------------------------------------------------- the flesh
const THICK = [1, 1.05, 1, 0.88];
/** a bone with its flesh: from a to b, `ra` thick at a and `rb` at b */
const bone = (a, b, ra, rb) => {
  const d = sub(b, a);
  return { a, d, l: 1 / (dot(d, d) || 1e-9), ra, rk: rb - ra };
};
const far = (o, x, y, z) => {
  const px = x - o.a[0],
    py = y - o.a[1],
    pz = z - o.a[2],
    h = Math.min(1, Math.max(0, (px * o.d[0] + py * o.d[1] + pz * o.d[2]) * o.l)),
    qx = px - o.d[0] * h,
    qy = py - o.d[1] * h,
    qz = pz - o.d[2] * h;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - o.ra - o.rk * h;
};
const melt = (a, b, k) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
function flesh(P) {
  const back = unit(P.back),
    out = unit(P.along),
    palm = [],
    groups = [];
  const mcp = P.fingers.map((f) => f[0]),
    center = mid(mcp[1], mcp[2]),
    sideways = unit(sub(mcp[0], mcp[3]));
  P.fingers.forEach((f, n) => {
    const base = add(P.wrist, sideways, [0.016, 0.006, -0.005, -0.015][n]);
    palm.push(bone(base, f[0], 0.0135, 0.0122 * THICK[n])); // the long bone in the palm
    palm.push(bone(add(base, back, -0.01), add(mid(base, f[0], 0.86), back, -0.009), 0.013, 0.0115)); // the flesh under it
    palm.push(bone(add(f[0], back, 0.0026), add(f[0], back, 0.0028), 0.0128 * THICK[n], 0.0128 * THICK[n])); // the knuckle
    const r = 0.0118 * THICK[n];
    groups.push([
      bone(f[0], f[1], r * 1.02, r * 0.97),
      bone(f[1], f[1], r * 1.03, r * 1.03),
      bone(f[1], f[2], r * 0.95, r * 0.9),
      bone(f[2], f[3], r * 0.92, r * 0.82),
    ]);
  });
  const [c, m, i, t] = P.thumb;
  palm.push(bone(c, m, 0.0178, 0.0148)); // the ball of the thumb
  palm.push(bone(mid(P.wrist, c, 0.7), mid(c, center, 0.35), 0.015, 0.012));
  // (the wrist is wider than it is thick; the arm brings its own end: arms.js)
  palm.push(bone(add(P.wrist, sideways, 0.0085), add(add(P.wrist, sideways, 0.0095), out, 0.01), 0.0205, 0.0195));
  palm.push(bone(add(P.wrist, sideways, -0.0085), add(add(P.wrist, sideways, -0.0095), out, 0.01), 0.0205, 0.0195));
  const thumb = [bone(m, i, 0.0142, 0.0132), bone(i, i, 0.0141, 0.0141), bone(i, t, 0.0132, 0.0112)];
  return { palm, fingers: groups, thumb, back, out, center, sideways };
}
const list = (L, x, y, z, k) => {
  let d = 1e3;
  for (let i = 0; i < L.length; i++) d = d > 1 ? far(L[i], x, y, z) : melt(d, far(L[i], x, y, z), k);
  return d;
};
/** how far from the hand, and (in `S`) from its parts */
function measure(F, x, y, z, S) {
  const p = list(F.palm, x, y, z, 0.013);
  let f = 1e3,
    who = -1;
  for (let n = 0; n < F.fingers.length; n++) {
    const L = F.fingers[n];
    if (!L.length) continue;
    const d = list(L, x, y, z, 0.004);
    if (d < f) who = n;
    f = f > 1 ? d : melt(f, d, 0.0014);
  }
  const t = F.thumb.length ? list(F.thumb, x, y, z, 0.004) : 1e3;
  if (S) {
    S.palm = p;
    S.finger = f;
    S.thumb = t;
    S.who = t < f ? 4 : who;
  }
  const a = f > 1 ? p : p > 1 ? f : melt(p, f, 0.009);
  return t > 1 ? a : a > 1 ? t : Math.min(melt(p > 1 ? a : p, t, 0.012), melt(a, t, 0.0014));
}

/** where the linen is (1) and is not (0), and which turn of it: `turn` counts along the hand, a little on the slant */
function wound(F, P, x, y, z, S) {
  const q = [x - P.wrist[0], y - P.wrist[1], z - P.wrist[2]],
    len = dot(sub(F.center, P.wrist), F.fwd),
    s = dot(q, F.fwd),
    w = dot(q, F.sideways),
    b = dot(q, F.back),
    edge = len - 0.0125 + 0.0025 * Math.sin(w * 90),
    turn = (s + 0.28 * w * Math.sign(b + 0.004) + 0.004 * Math.sin(w * 60)) / 0.02;
  const onThumb = S.thumb < S.palm - 0.001;
  return { on: onThumb || S.finger < S.palm - 0.0015 ? 0 : step(edge + 0.0008, edge - 0.0008, s), turn, s, b };
}
const cloth = (turn) => {
  const f = turn - Math.floor(turn);
  return 0.0011 + 0.0016 * (1 - f) * step(0, 0.16, f);
};
const speck = (x, y, z) => {
  const s = Math.sin(x * 311.7 + y * 157.3 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** soft cloudy noise, about 1 cm wide */
const cloud = (x, y, z) => 0.5 + 0.25 * Math.sin(x * 210 + 3 * Math.sin(y * 130)) + 0.25 * Math.sin(y * 170 + z * 240 + 2 * Math.sin(x * 90));

const CELL = 0.0035,
  B = 5; // cells to a block: a block far from the flesh is never looked into
/** a pose becomes a surface: { pos, nor, col, idx } */
function sculpt(P) {
  const F = flesh(P);
  F.fwd = unit(sub(F.center, P.wrist));
  F.sideways = unit(
    sub(
      F.sideways,
      F.fwd.map((v) => v * dot(F.sideways, F.fwd)),
    ),
  );
  F.back = unit(cross(F.sideways, F.fwd));
  if (dot(F.back, P.back) < 0) F.back = F.back.map((v) => -v);
  const S = {},
    all = [...F.palm, ...F.fingers.flat(), ...F.thumb],
    lo = [1e3, 1e3, 1e3],
    hi = [-1e3, -1e3, -1e3];
  for (const o of all)
    for (const e of [o.a, add(o.a, o.d)])
      for (let c = 0; c < 3; c++) {
        lo[c] = Math.min(lo[c], e[c] - 0.028);
        hi[c] = Math.max(hi[c], e[c] + 0.028);
      }
  const nb = lo.map((v, c) => Math.ceil((hi[c] - v) / (CELL * B))),
    n = nb.map((v) => v * B + 1),
    D = new Float32Array(n[0] * n[1] * n[2]).fill(9),
    at = (i, j, k) => i + n[0] * (j + n[1] * k),
    half = (CELL * B * Math.sqrt(3)) / 2;
  const skin = (G, x, y, z) => {
    const d = measure(G, x, y, z, S);
    if (d > 0.006) return d;
    const w = wound(F, P, x, y, z, S);
    return w.on ? d - w.on * cloth(w.turn) : d;
  };
  const cells = [],
    meat = []; // (which bones are near each cell)
  for (let bk = 0; bk < nb[2]; bk++)
    for (let bj = 0; bj < nb[1]; bj++)
      for (let bi = 0; bi < nb[0]; bi++) {
        const c = [lo[0] + (bi + 0.5) * B * CELL, lo[1] + (bj + 0.5) * B * CELL, lo[2] + (bk + 0.5) * B * CELL],
          d = measure(F, ...c);
        if (Math.abs(d) > half + 0.005) continue;
        const near = (L, k) => L.filter((o) => far(o, ...c) < Math.max(d, 0) + 2 * half + k + 0.004),
          G = { palm: near(F.palm, 0.013), fingers: F.fingers.map((L) => near(L, 0.009)), thumb: near(F.thumb, 0.012) };
        for (let k = 0; k <= B; k++)
          for (let j = 0; j <= B; j++)
            for (let i = 0; i <= B; i++) {
              const a = at(bi * B + i, bj * B + j, bk * B + k);
              if (D[a] === 9) D[a] = skin(G, lo[0] + (bi * B + i) * CELL, lo[1] + (bj * B + j) * CELL, lo[2] + (bk * B + k) * CELL);
              if (i < B && j < B && k < B) {
                cells.push(bi * B + i, bj * B + j, bk * B + k);
                meat.push(G);
              }
            }
      }
  const own = new Map(),
    pos = [],
    near = [],
    idx = [],
    key = (i, j, k) => i + 1024 * (j + 1024 * k);
  for (let q = 0; q < cells.length; q += 3) {
    const [i, j, k] = [cells[q], cells[q + 1], cells[q + 2]],
      v = [];
    let inside = 0;
    for (let c = 0; c < 8; c++) inside += (v[c] = D[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) < 0 ? 1 : 0;
    if (inside === 0 || inside === 8) continue;
    const s = [0, 0, 0];
    let m = 0;
    for (let a = 0; a < 8; a++)
      for (const bit of [1, 2, 4]) {
        const b = a | bit;
        if (b === a || v[a] < 0 === v[b] < 0) continue;
        const t = v[a] / (v[a] - v[b]);
        s[0] += (a & 1) + (bit === 1 ? t : 0);
        s[1] += ((a >> 1) & 1) + (bit === 2 ? t : 0);
        s[2] += (a >> 2) + (bit === 4 ? t : 0);
        m++;
      }
    own.set(key(i, j, k), pos.length / 3);
    near.push(meat[q / 3]);
    pos.push(lo[0] + (i + s[0] / m) * CELL, lo[1] + (j + s[1] / m) * CELL, lo[2] + (k + s[2] / m) * CELL);
  }
  for (const id of own.keys()) {
    const i = id % 1024,
      j = Math.floor(id / 1024) % 1024,
      k = Math.floor(id / 1048576),
      a = D[at(i, j, k)] < 0;
    for (const [e, u, w] of [
      [at(i + 1, j, k), [0, 1, 0], [0, 0, 1]],
      [at(i, j + 1, k), [0, 0, 1], [1, 0, 0]],
      [at(i, j, k + 1), [1, 0, 0], [0, 1, 0]],
    ]) {
      if (D[e] < 0 === a) continue;
      const g = (x, y) => own.get(key(i - x * u[0] - y * w[0], j - x * u[1] - y * w[1], k - x * u[2] - y * w[2])),
        [p, q, r, s] = [g(0, 0), g(1, 0), g(1, 1), g(0, 1)];
      if (p === undefined || q === undefined || r === undefined || s === undefined) continue;
      if (a) idx.push(p, q, r, p, r, s);
      else idx.push(p, r, q, p, s, r);
    }
  }
  return paint(P, F, S, pos, idx, skin, near);
}

/** the inside of a finger's bend at its last joint: the nail is on the other side */
const nailOf = (f, back) => {
  const d = unit(sub(f[3], f[2])),
    raw = sub(f[2], mid(f[1], f[3])),
    b = Math.hypot(...raw) > 0.002 ? raw : back,
    n = unit(add(b, d, -dot(b, d)));
  return { at: add(mid(f[2], f[3], 0.86), n, 0.0085), n, d };
};
function paint(P, F, S, pos, idx, skin, near) {
  const nor = [],
    col = [],
    tips = [...P.fingers.map((f) => nailOf(f, F.back)), nailOf(P.thumb, add(F.back, F.sideways, 0.7))],
    joints = P.fingers.flatMap((f) => [
      [f[1], 1],
      [f[2], 0.6],
      [f[0], 1.15],
    ]),
    E = 0.0012;
  joints.push([P.thumb[2], 0.9]);
  for (let v = 0; v < pos.length; v += 3) {
    const [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]],
      G = near[v / 3],
      d = skin(G, x, y, z),
      N = unit([skin(G, x + E, y, z) - d, skin(G, x, y + E, z) - d, skin(G, x, y, z + E) - d]);
    nor.push(...N);
    // how shut in is this place: skin close in front of it
    let shut = 0;
    for (const h of [0.004, 0.011]) shut += clamp01((h - measure(G, x + N[0] * h, y + N[1] * h, z + N[2] * h)) / h) * 0.5;
    measure(G, x, y, z, S);
    const w = wound(F, P, x, y, z, S),
      c = cloud(x, y, z),
      base = [0, 0, 0],
      to = (paint, k) => {
        for (let q = 0; q < 3; q++) base[q] += (paint[q] - base[q]) * k;
      };
    if (w.on > 0.5) {
      const f = w.turn - Math.floor(w.turn);
      to(PAINT.linen, 1);
      to(PAINT.worn, clamp01(0.55 * step(0.35, 0.95, c) + 0.6 * step(0.002, -0.02, w.b)));
      to(PAINT.seam, 0.62 * step(0.3, 0.1, f) + 0.3 * step(0.8, 1, f));
      to(PAINT.flush, 0.35 * step(0.02, 0.002, dot(sub(F.center, [x, y, z]), F.fwd)) * step(0.55, 0.8, c)); // (it has bled through at the knuckles, once)
      to(PAINT.tar, 0.8 * shut);
    } else {
      to(PAINT.skin, 1);
      let hot = 0;
      for (const [j, k] of joints) hot = Math.max(hot, k * step(0.017, 0.007, Math.hypot(x - j[0], y - j[1], z - j[2])));
      to(PAINT.flush, 0.62 * hot);
      const tip = tips[S.who];
      if (tip) {
        const q = [x - tip.at[0], y - tip.at[1], z - tip.at[2]],
          l = dot(q, tip.d) / 0.0082,
          u = dot(q, tip.n),
          s = Math.sqrt(Math.max(0, dot(q, q) - (l * 0.0082) ** 2 - u * u)) / 0.0068,
          r = Math.hypot(l, s),
          top = dot(N, tip.n);
        to(PAINT.flush, 0.3 * step(2.2, 0.9, r));
        if (top > 0.2) {
          to(PAINT.tar, 0.75 * step(1.45, 1.1, r));
          to(PAINT.nail, step(1.12, 0.88, r));
        }
      }
      to(PAINT.tar, 0.22 * step(0.6, 1, c)); // harbour dirt
      to(PAINT.deep, clamp01(1.25 * shut));
    }
    const k = 0.93 + 0.14 * speck(x, y, z);
    col.push(base[0] * k, base[1] * k, base[2] * k);
  }
  return { pos, nor, col, idx };
}

// ------------------------------------------------------------------------------------------------------------------------------------- to order
const made = new Map();
/** the surface of a pose (`mirror`: the other hand), made once in a session and shared by all who ask */
export function handGeometry(pose, mirror = false) {
  const id = pose + (mirror ? '-' : '');
  if (made.has(id)) return made.get(id);
  const raw = made.get('raw ' + pose) ?? sculpt(POSES[pose]);
  made.set('raw ' + pose, raw);
  const g = new THREE.BufferGeometry(),
    flip = (a) => (mirror ? a.map((v, i) => (i % 3 ? v : -v)) : a),
    idx = mirror ? raw.idx.map((_, i) => raw.idx[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]) : raw.idx;
  g.setAttribute('position', new THREE.Float32BufferAttribute(flip(raw.pos), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(flip(raw.nor), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(raw.col, 3));
  g.setIndex(idx);
  const P = POSES[pose],
    m = (p) => [mirror ? -p[0] : p[0], p[1], p[2]];
  g.userData = { hand: pose, wrist: m(add(P.wrist, unit(P.along), 0.004)), fingers: P.fingers.map((f) => f.map(m)), thumb: P.thumb.map(m) };
  made.set(id, g);
  return g;
}
/** a hand as a thing to put somewhere. Its `userData.wrist` is where the forearm meets it (its own space) */
export function handMesh(mat, pose, mirror = false) {
  const m = new THREE.Mesh(handGeometry(pose, mirror), mat);
  m.userData = { hand: pose, wrist: m.geometry.userData.wrist };
  return m;
}
const V = new THREE.Vector3(),
  AX = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
  MX = new THREE.Matrix4();
/** which way the palm of a hand lies in its own space ({ at, turn }): the same bones in every shape, so one shape can take over where another was */
export function palmOf(hand) {
  const u = hand.geometry.userData;
  if (u.palm) return u.palm;
  const f = u.fingers.map((j) => j[0]),
    at = mid(f[1], f[2]),
    fwd = unit(sub(at, u.wrist)),
    side = sub(f[0], f[3]),
    up = unit(cross(side, fwd)),
    last = cross(fwd, up);
  [fwd, up, last].forEach((a, i) => AX[i].set(...a));
  u.palm = { at: new THREE.Vector3(...mid(at, u.wrist, 0.35)), turn: new THREE.Quaternion().setFromRotationMatrix(MX.makeBasis(...AX)) };
  return u.palm;
}
/** where a hand's wrist is, in the space its parent hangs in */
export const wristOf = (hand) => {
  hand.updateMatrix();
  return V.set(...hand.userData.wrist)
    .applyMatrix4(hand.matrix)
    .toArray();
};
/** the way the hand's own bones point past its wrist: where a forearm would like to be */
export function outOf(hand, wrist) {
  const palm = palmOf(hand),
    m = V.copy(palm.at).applyMatrix4(hand.matrix);
  return unit(sub(wrist, [m.x, m.y, m.z]));
}
/** the paint of bare skin, linen and cloth: no picture, the colour is in the corners */
export function bodyPaint(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x261811, ...o });
  m.userData.atlas = 'none';
  return m;
}
