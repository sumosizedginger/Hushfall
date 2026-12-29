// THE FOUNDRY, wet things. Skin is a bundle of fibres that give way one after another, each passing its load to the rest; a bag under pressure empties
// through the hole that is growing in it; slime is bubbles closing. Each is worked out as that, and the sound is what the air does about it.

/** skin torn over `sec`: fibres of unequal strength, pulled ever harder. f: the pitch of the patch still held; it falls as the patch comes loose */
export function tear(K, sec, { fibres = 900, f = 1400, to = 0.35, wet = 0.5, pull = 1.6 } = {}) {
  const y = K.buf(sec + 0.08),
    broke = [];
  // where along the pull each fibre goes: most in the middle, a few early, some stubborn
  for (let i = 0; i < fibres; i++) broke.push(Math.min(1, (-Math.log(1 - K.r() * 0.97)) ** (1 / 3.2) * 0.66));
  broke.sort((a, b) => a - b);
  let stuck = 0,
    held = 0;
  const hits = K.buf(sec + 0.08);
  for (let i = 0; i < fibres; i++) {
    // it holds, holds, and then a whole strip goes at once
    if (held-- <= 0) {
      held = Math.floor(3 * K.r() ** -0.8);
      stuck = broke[Math.min(fibres - 1, i + (held >> 1))] ** pull * sec;
    }
    const at = stuck + 0.0011 * -Math.log(1 - K.r() * 0.98),
      o = Math.floor(at * K.sr);
    if (o < hits.length) hits[o] += (K.r() < 0.5 ? -1 : 1) * K.u(0.25, 1) * (1 + 1.2 * Math.log1p(Math.min(60, held)) * 0.4);
  }
  const falling = (t) => f * to ** Math.min(1, t / sec);
  for (const [m, g, q] of [
    [1, 1, 1.6],
    [2.3, 0.75, 1.3],
    [4.9, 0.4 * (1.3 - wet), 0.9],
    [0.42, 0.9, 1.8],
  ])
    K.add(
      y,
      K.bp(hits, (t) => falling(t) * m, q),
      0,
      g,
    );
  return y;
}

/** a closed bag lets go: litres of air at `bar`, through a hole that opens to `hole` cm2 in `open` seconds. The thump and the rush are one event */
export function burst(K, sec, { litres = 60, bar = 0.12, hole = 700, open = 0.03 } = {}) {
  const n = K.n(sec),
    thump = new Float32Array(n),
    rush = new Float32Array(n),
    dt = 1 / K.sr,
    gust = K.drift(sec, 0.006);
  let p = bar * 1e5,
    was = 0,
    a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const t = i * dt,
      A = hole * 1e-4 * (t < open ? (t / open) ** 2 : 1),
      v = Math.sqrt((2 * Math.max(0, p)) / 1.2),
      U = 0.62 * A * v;
    p = Math.max(0, p - ((1.4 * 1.013e5 * U) / (litres * 1e-3)) * dt);
    thump[i] = (U - was) / dt;
    was = U;
    // the rush: its pitch is speed over width, so it drops as the hole grows and the push dies
    const hz = Math.min(9000, 60 + (0.35 * v) / Math.sqrt(A + 2e-4)),
      c = 1 - Math.exp((-6.283 * hz) / K.sr);
    a += c * (K.r() * 2 - 1 - a);
    b += c * (a - b);
    rush[i] = ((b * v * v * Math.sqrt(A)) / Math.sqrt(c)) * (1 + 0.6 * gust[i]);
  }
  const low = K.lp(thump, 900);
  const norm = (x) => {
    let m = 1e-9;
    for (const s of x) m = Math.max(m, Math.abs(s));
    for (let i = 0; i < n; i++) x[i] /= m;
    return x;
  };
  const y = norm(low);
  K.add(y, norm(rush), 0, 0.9);
  return y;
}

/** one bubble of radius r millimetres closing; thick = 1 water, 4 slime (it dies sooner and does not sing) */
export function pop(K, r, thick = 3) {
  const m = r / 1000,
    f = 3 / m,
    d = (0.13 / m + 0.0072 * m ** -1.5) * thick,
    sec = Math.min(0.2, 6.9 / d + 0.002),
    rise = K.r() < 0.35 ? K.u(0.02, 0.1) : 0,
    x = K.sine(sec, (t) => f * (1 + rise * d * t));
  return K.env(x, (t) => Math.min(1, t / 0.0007) * Math.exp(-d * t));
}
/** slime let go of: many bubbles, most small, crowded where `when(u)` puts them */
export function slime(K, sec, n, when, { lo = 1.2, hi = 14, thick = 3 } = {}) {
  const y = K.buf(sec + 0.2);
  for (let i = 0; i < n; i++) {
    const r = lo * (1 - K.r() * (1 - (lo / hi) ** 1.4)) ** (-1 / 1.4);
    K.add(y, pop(K, r, thick), when(K.r()), (0.16 + 0.05 * r) * K.u(0.3, 1));
  }
  return y;
}
/** a soft weight landing on stone: the skin meets it from the middle outward, squeezing the air and the wet out sideways */
export function slap(K, { kg = 8, wet = 0.6 } = {}) {
  const w = 0.004 * kg ** 0.33,
    y = K.buf(0.4),
    push = K.buf(0.03);
  for (let i = 0; i < push.length; i++) {
    const t = i / K.sr / w;
    push[i] = t < 3 ? t * Math.exp(1 - t) * Math.cos(t * 0.9) * (1 + 0.25 * (K.r() * 2 - 1)) : 0;
  }
  const f = 210 / kg ** 0.22;
  K.add(
    y,
    K.ring(
      push,
      [
        [f, 0.09, 1],
        [f * 1.9, 0.05, 0.7],
        [f * 3.3, 0.03, 0.5],
        [f * 6.1, 0.016, 0.35],
      ],
      0.3,
    ),
    0,
    0.05,
  );
  K.add(
    y,
    K.env(
      K.bp(K.white(0.09), (t) => 2600 * Math.exp(-t * 26) + 260, 0.7),
      (t) => Math.min(1, t / 0.0012) * Math.exp(-t * 60),
    ),
    0,
    0.55,
  );
  if (wet)
    K.add(
      y,
      slime(K, 0.14, 26 * wet, (u) => 0.006 + 0.12 * u * u, { hi: 7 }),
      0,
      wet,
    );
  return y;
}
/** something pulled out of something wet: the hollow behind it opens, so its note climbs, and the lips of it stick and let go all the way */
export function suck(K, sec, { from = 170, to = 620, g = 1 } = {}) {
  const x = K.buf(sec);
  let at = 0;
  while (at < sec * 0.94) {
    const u = at / sec;
    x[Math.floor(at * K.sr)] = K.u(0.4, 1) * (0.3 + 0.7 * u) * (K.r() < 0.5 ? -1 : 1);
    at += (0.012 - 0.0085 * u) * K.u(0.3, 1.9);
  }
  K.add(
    x,
    K.env(K.lp(K.white(sec), 2500), (t) => 0.1 * (t / sec)),
  );
  const hz = (t) => from * (to / from) ** ((t / sec) ** 1.7),
    y = K.bp(x, hz, 4);
  K.add(
    y,
    K.bp(x, (t) => hz(t) * 2.7, 3),
    0,
    0.6,
  );
  return K.env(y, (t) => g * Math.min(1, t / 0.02) * Math.min(1, (sec - t) / 0.004));
}
