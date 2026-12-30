// CLOTH THAT HANGS (drawn only, never the simulation): a net of points joined by threads that do not stretch, with weight and air, lying on the limbs under it.
// A point remembers where it was, so cloth lags and swings; the net may always be asked to begin again from its cut (`fresh`), and then the same pose gives the
// same folds every time. Pure numbers, no Three.js: tests/ines.test.js asks it questions.
const G = 9.8 / 3600, // what a sixtieth of a second adds
  AIR = 16 / 3600,
  KEEP = 0.93, // how much of its swing it keeps
  FAR = 0.3; // a limb that moved farther than this between two pictures did not move, it was put there

export class Drape {
  /** `cut(i, j)` = the cloth as it was sewn, lying still ([x, y, z]); row nv is the one held by the belt; `skin` = how far it keeps off a limb */
  constructor({ nu, nv, cut, skin = 0.012 }) {
    this.nu = nu;
    this.nv = nv;
    this.skin = skin;
    const w = nu + 1,
      n = w * (nv + 1);
    this.held = nv * w; // the first of the held points
    this.x = new Float64Array(n * 3);
    this.was = new Float64Array(n * 3);
    this.sewn = new Float64Array(n * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.sewn.set(cut(i, j), (j * w + i) * 3);
    const S = this.sewn,
      far = (a, b) => Math.hypot(S[a * 3] - S[b * 3], S[a * 3 + 1] - S[b * 3 + 1], S[a * 3 + 2] - S[b * 3 + 2]),
      T = [];
    // threads: along, down, both diagonals, and every second point (that is what makes stiff cloth stiff)
    for (const [di, dj, k] of [
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0.5],
      [-1, 1, 0.5],
      [2, 0, 0.22],
      [0, 2, 0.22],
    ])
      for (let j = nv; j >= 0; j--)
        for (let i = 0; i <= nu; i++) {
          const I = i + di,
            J = j - dj;
          if (I < 0 || I > nu || J < 0) continue;
          T.push([j * w + i, J * w + I, 0, k]);
        }
    for (const t of T) t[2] = far(t[0], t[1]);
    // (flat numbers: this list is walked some hundred times a picture)
    this.ends = Int32Array.from(T.flatMap(([a, b]) => [a * 3, b * 3]));
    this.long = Float64Array.from(T.flatMap(([, , len, k]) => [len, k]));
    // no point can be farther from the belt than its own length of cloth
    this.drop = new Float64Array(n);
    for (let j = nv - 1; j >= 0; j--) for (let i = 0; i <= nu; i++) this.drop[j * w + i] = this.drop[(j + 1) * w + i] + far(j * w + i, (j + 1) * w + i);
    this.bones = null;
  }
  /**
   * One picture later. `wind` = [x, y, z, apart]: `apart` blows its left half to the left and its right half to the right, so the flaps are never dragged through the back.
   * `bones` = [[a, b, radius at a, radius at b], ...] and `belt(i)` = where the held points are now; `calm` = the bones of somebody standing still
   */
  move({ bones, belt, wind = [0, 0, 0], calm, fresh = false }) {
    const flat = (B) => B.flatMap(([a, b, ra, rb]) => [...a, ...b, ra, rb]),
      to = flat(bones),
      held = [];
    for (let i = 0; i <= this.nu; i++) held.push(...belt(i));
    let from = this.bones,
      top = this.top,
      leap = from ? 0 : 9;
    if (from) for (let q = 0; q < to.length; q++) leap = Math.max(leap, Math.abs(to[q] - from[q]));
    let steps = Math.max(1, Math.ceil(leap / 0.04)),
      rest = 0;
    if (fresh || leap > FAR) {
      this.x.set(this.sewn);
      this.was.set(this.sewn);
      from = flat(calm);
      top = [...this.sewn.slice(this.held * 3)];
      steps = 26;
      rest = 44; // it is walked into the pose, so no leg is ever on the wrong side of it, and then hangs still
    }
    const B = new Float64Array(to.length);
    for (let s = 1; s <= steps + rest; s++) {
      const k = Math.min(1, s / steps);
      for (let q = 0; q < B.length; q++) B[q] = from[q] + (to[q] - from[q]) * k;
      for (let q = 0; q < held.length; q++) this.x[this.held * 3 + q] = top[q] + (held[q] - top[q]) * k;
      this.fall(wind);
      for (let r = 0; r < 4; r++) {
        this.pull();
        this.lie(B);
      }
    }
    this.bones = to;
    this.top = held;
  }
  fall(wind) {
    const { x, was } = this;
    for (let q = 0; q < this.held * 3; q += 3) {
      const low = this.drop[q / 3] / this.drop[0], // (the air has more to say at the hem)
        out = (wind[3] ?? 0) * Math.max(-1, Math.min(1, this.sewn[q] / 0.12));
      for (let e = 0; e < 3; e++) {
        const v = x[q + e] - was[q + e];
        was[q + e] = x[q + e];
        x[q + e] += Math.max(-0.03, Math.min(0.03, v * KEEP)) + (wind[e] + (e ? 0 : out)) * AIR * low - (e === 1 ? G : 0);
      }
    }
  }
  pull() {
    const { x, held, ends, long } = this,
      w = this.nu + 1,
      pinned = held * 3;
    for (let t = 0; t < ends.length; t += 2) {
      const A = ends[t],
        B = ends[t + 1],
        ma = A >= pinned ? 0 : 1,
        mb = B >= pinned ? 0 : 1;
      if (!(ma + mb)) continue;
      const dx = x[B] - x[A],
        dy = x[B + 1] - x[A + 1],
        dz = x[B + 2] - x[A + 2],
        l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9,
        f = ((l - long[t]) / l) * (long[t + 1] / (ma + mb));
      x[A] += dx * f * ma;
      x[A + 1] += dy * f * ma;
      x[A + 2] += dz * f * ma;
      x[B] -= dx * f * mb;
      x[B + 1] -= dy * f * mb;
      x[B + 2] -= dz * f * mb;
    }
    for (let p = 0; p < held; p++) {
      const h = (held + (p % w)) * 3,
        q = p * 3,
        dx = x[q] - x[h],
        dy = x[q + 1] - x[h + 1],
        dz = x[q + 2] - x[h + 2],
        l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (l <= this.drop[p]) continue;
      const f = this.drop[p] / l;
      x[q] = x[h] + dx * f;
      x[q + 1] = x[h + 1] + dy * f;
      x[q + 2] = x[h + 2] + dz * f;
    }
  }
  /** out of the limbs and off the ground */
  lie(B) {
    const { x, was, skin } = this;
    for (let q = 0; q < this.held * 3; q += 3) {
      for (let b = 0; b < B.length; b += 8) {
        const dx = B[b + 3] - B[b],
          dy = B[b + 4] - B[b + 1],
          dz = B[b + 5] - B[b + 2],
          px = x[q] - B[b],
          py = x[q + 1] - B[b + 1],
          pz = x[q + 2] - B[b + 2],
          h = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1e-9))),
          nx = px - dx * h,
          ny = py - dy * h,
          nz = pz - dz * h,
          r = B[b + 6] + (B[b + 7] - B[b + 6]) * h + skin,
          l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9;
        if (l >= r) continue;
        const f = (r - l) / l;
        x[q] += nx * f;
        x[q + 1] += ny * f;
        x[q + 2] += nz * f;
        for (let e = 0; e < 3; e++) was[q + e] += (x[q + e] - was[q + e]) * 0.25; // oiled cotton drags on what it lies on
      }
      if (x[q + 1] < skin) x[q + 1] = skin;
    }
  }
  at(i, j) {
    const q = (j * (this.nu + 1) + i) * 3;
    return [this.x[q], this.x[q + 1], this.x[q + 2]];
  }
}
