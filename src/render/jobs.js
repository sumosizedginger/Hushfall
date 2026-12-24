// THEIR OLD JOBS (2026-12-23, Marrow Quay round 3): they were harbour people an hour ago, and until something wakes them the hands go on. One hauls a rope that
// is not there, one counts the cases, one scrubs the stones. `job` on an enemy of the map (engine/falls.js JOBS); drawn only, over the sleeper's own pose, and
// gone the moment it wakes: its senses, its size and the time of its blows are what they always were.
const S = Math.sin,
  ease = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  },
  set = (o, x, y, z) => o && o.rotation.set(x, y ?? o.rotation.y, z ?? o.rotation.z);

export const JOB_POSES = {
  /** a great cracked bell stood on the floor, and nothing under it: the lip down, the arms drawn in. Once in a while it settles */
  bell(t, J) {
    const settle = ease((S(t * 0.37) - 0.93) / 0.06) * S(t * 21) * 0.012;
    J.shell.rotation.set(settle, 0, settle * 0.6);
    J.shell.position.set(0, 0.02, -0.98);
    J.hips.position.set(0, 0.24, -0.1);
    for (const n of ['armA', 'armB', 'legA', 'legB']) J[n].scale.setScalar(0.01);
    J.spine.scale.setScalar(0.7);
    J.eye.scale.setScalar(0.01);
  },
  /** hand over hand, the weight thrown back at each pull; now and then it stops and looks up along the rope */
  haul(t, J) {
    const c = t * 0.62,
      u = c - Math.floor(c),
      side = Math.floor(c) % 2 ? -1 : 1,
      reach = ease(u / 0.35) * (1 - ease((u - 0.4) / 0.5)),
      pull = ease((u - 0.4) / 0.5),
      rest = ease((S(t * 0.21) - 0.86) / 0.1);
    const a = (s) => (s === side ? -1.35 - 0.75 * reach + 0.55 * pull : -1.5 + 0.5 * reach - 0.3 * pull);
    set(J.spine, 0.1 + 0.24 * reach - 0.3 * pull * (1 - rest), side * (0.16 * reach - 0.12 * pull), 0.02);
    set(J.armA, a(-1), 0, 0.16);
    set(J.armB, a(1), 0, -0.16);
    set(J.armAM, -0.45 - (side < 0 ? 0.7 * pull : 0.2), 0, 0);
    set(J.armBM, -0.45 - (side > 0 ? 0.7 * pull : 0.2), 0, 0);
    if (J.legA) J.legA.rotation.x = -0.3;
    if (J.legB) J.legB.rotation.x = 0.26;
    set(J.head, 0.25 - 0.75 * rest, 0, 0);
  },
  /** one arm goes along the row, a tap in the air for each; it loses count and starts again */
  count(t, J) {
    const c = (t * 0.8) % 11,
      n = Math.floor(c),
      u = c - n,
      lost = n > 8 ? ease(c - 9) * (1 - ease(c - 10)) : 0,
      along = n > 8 ? 0.55 * (1 - ease(c - 9)) : -0.6 + 0.145 * (n + ease(u / 0.4)),
      tap = n > 8 ? 0 : S(Math.min(1, Math.max(0, (u - 0.4) / 0.35)) * Math.PI);
    set(J.spine, 0.12, along * 0.35, 0);
    set(J.armA, -1.25 + 0.2 * tap + 0.9 * lost, along * 0.6, 0.12);
    set(J.armAM, -0.18 - 0.35 * tap, 0, 0);
    set(J.armB, -0.15, 0, -0.1);
    set(J.head, 0.1 + 0.5 * lost, along * 0.5, lost * 0.35);
  },
  /** down over the stones, both hands together, in and out and a little sideways; every so often it stops to look at the place */
  scrub(t, J) {
    const look = ease((S(t * 0.33) - 0.8) / 0.12),
      go = (1 - look) * S(t * 5.2),
      drift = 0.2 * S(t * 0.7);
    set(J.spine, 1.12 + 0.05 * go, drift * 0.6, 0);
    // (the Gaunt's forearm is as long as its leg: the elbows ride high and the hands come down in front of it)
    set(J.armA, -2.75 + 0.2 * go, 0, 0.12 + drift);
    set(J.armB, -2.75 + 0.2 * go, 0, -0.12 + drift);
    set(J.armAM, 0.78 - 0.34 * go, 0, 0);
    set(J.armBM, 0.78 - 0.34 * go, 0, 0);
    if (J.legA) J.legA.rotation.x = -0.5;
    if (J.legB) J.legB.rotation.x = -0.15;
    if (J.legAM) J.legAM.rotation.x = 1.0;
    if (J.legBM) J.legBM.rotation.x = 0.75;
    set(J.head, 0.35 - 0.5 * look, 0.5 * look * S(t * 0.9), 0);
  },
};
export const jobPose = (job, t, J) => JOB_POSES[job]?.(t, J);
