// WHAT HANGS ARRIVES LATE (2026-12-30). Coat tails, rope ends, a bell on a strap: they don't know the body has stopped. Each named joint is a small spring on the angle its
// pose asks for (so it lags, swings past and comes to rest), and it is thrown about by what the body does under it: a turn flings it outward, a start leaves it behind, a stop
// throws it forward. Picture only: no blow, no tell and no hit area asks where a coat tail is. A cut in time (a still, a gap) puts everything straight to rest.
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const STEP = 1 / 120;

/**
 * `spec` = { joint: { f, damp, max, turn, push } }: its own swing in turns a second, how fast that dies (1 = never swings past), the furthest it may be from its pose
 * (radians), and how hard a turn (about z) and a start or stop (about x) throw it. Gives { off(), on(t) }: call `off` before the pose is written and `on` after.
 */
export function makeLate(J, root, spec) {
  const all = Object.entries(spec)
    .filter(([n]) => J[n])
    .map(([n, s]) => ({ o: J[n].rotation, f: 2, damp: 0.3, max: 0.4, turn: 0.1, push: 0.05, ...s, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, ax: 0, az: 0 }));
  let last = null,
    yaw = 0,
    px = 0,
    pz = 0,
    spin = 0,
    fwd = 0;
  return {
    off() {
      for (const c of all) {
        c.o.x -= c.ax;
        c.o.z -= c.az;
        c.ax = c.az = 0;
      }
    },
    on(t) {
      const dt = last == null || !Number.isFinite(t) ? NaN : t - last,
        cut = !(dt > 0 && dt <= 0.1),
        y = root.rotation.y,
        { x, z } = root.position;
      last = Number.isFinite(t) ? t : null;
      const s1 = cut ? 0 : clamp(wrap(y - yaw) / dt, 8),
        f1 = cut ? 0 : clamp(((x - px) * Math.sin(y) + (z - pz) * Math.cos(y)) / dt, 9),
        dSpin = cut ? 0 : clamp(s1 - spin, 6),
        dFwd = cut ? 0 : clamp(f1 - fwd, 6);
      [yaw, px, pz, spin, fwd] = [y, x, z, s1, f1];
      for (const c of all) {
        const tx = c.o.x,
          tz = c.o.z;
        if (cut) {
          c.x = tx;
          c.z = tz;
          c.vx = c.vz = 0;
          continue;
        }
        const w = 2 * Math.PI * c.f,
          n = Math.max(1, Math.round(dt / STEP)),
          h = dt / n;
        c.vx += dFwd * c.push * w; // (the body goes forward and this stays where it was: the lower end swings back, +x)
        c.vz -= dSpin * c.turn * w;
        for (let i = 0; i < n; i++) {
          c.vx += (w * w * (tx - c.x) - 2 * c.damp * w * c.vx) * h;
          c.vz += (w * w * (tz - c.z) - 2 * c.damp * w * c.vz) * h;
          c.x += c.vx * h;
          c.z += c.vz * h;
        }
        c.ax = clamp(c.x - tx, c.max);
        c.az = clamp(c.z - tz, c.max);
        c.x = tx + c.ax;
        c.z = tz + c.az;
        c.o.x += c.ax;
        c.o.z += c.az;
      }
    },
  };
}
