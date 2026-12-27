// CLIPS AND RELOADS. What the gun holds, and the hand that fills it. PURE: no DOM, no Three, no random numbers of the world's.
// `p.ammo[type]` stays what it always was: EVERYTHING the player carries of that ammunition. `p.clip[gun]` is how much of it is in the gun, so nothing
// that gives, caps, saves or counts ammunition had to change. A gun nobody has fired yet has no entry and is full.
// A reload is `p.rl = { gun, seg, t, dry, v, i, n, k }`, there only while it runs. Its steps (a drum torn off, a shell thumbed in) are the times below;
// the simulation, the hands (src/render/reload-anim.js) and the sounds all read this ONE table, so what is seen, heard and counted is the same thing.
import { DIFFICULTY, TICK, WEAPONS } from './defs.js';
import { activeLoad, loadCost, loadCount } from './ammoloads.js';
import { emit } from './simcore.js';

/** the pause between the last shot and the hand going for the next clip; how long a press of R is remembered (a sprint that is just ending) */
export const RELOAD = { pause: 0.2, latch: 0.4, minK: 0.4 };
/**
 * size   what the gun holds; `sizes` what the Locker's two bigger clips hold (a gun without them cannot hold more)
 * mag    the whole clip at once: `quick` with rounds left in it, `dry` when it was empty (the extra step). 'in' fills it.
 * shells 'in' puts one in (the scattergun: one or two)
 * each   one at a time: open, `one` for every round, close. It can be stopped after any of them (pull the trigger again).
 */
export const CLIPS = {
  flare: {
    size: 6,
    sizes: [8, 10],
    each: {
      open: { T: 0.3, steps: [[0.16, 'open']] },
      dryOpen: {
        T: 0.52,
        steps: [
          [0.16, 'open'],
          [0.3, 'husk'],
        ],
      },
      one: { T: 0.32, steps: [[0.2, 'in']] },
      close: { T: 0.28, steps: [[0.13, 'shut']] },
    },
  },
  scattergun: {
    size: 2,
    shells: true,
    quick: {
      T: 1.12,
      steps: [
        [0.15, 'open'],
        [0.23, 'out'],
        [0.62, 'in'],
        [0.9, 'shut'],
      ],
    },
    dry: {
      T: 1.35,
      steps: [
        [0.15, 'open'],
        [0.23, 'out'],
        [0.7, 'in'],
        [0.75, 'in'],
        [1.12, 'shut'],
      ],
    },
  },
  rivet: {
    size: 60,
    sizes: [75, 90],
    quick: {
      T: 1.5,
      steps: [
        [0.3, 'out'],
        [0.9, 'in'],
        [1.12, 'slap'],
      ],
    },
    dry: {
      T: 1.95,
      steps: [
        [0.32, 'out'],
        [0.92, 'in'],
        [1.12, 'slap'],
        [1.48, 'crank'],
      ],
    },
  },
  harpoon: {
    size: 5,
    sizes: [7, 10],
    each: {
      open: { T: 0.42, steps: [[0.26, 'open']] },
      dryOpen: { T: 0.55, steps: [[0.3, 'open']] },
      one: { T: 0.42, steps: [[0.28, 'in']] },
      close: { T: 0.4, steps: [[0.2, 'shut']] },
    },
  },
  arc: {
    size: 40,
    sizes: [50, 60],
    quick: {
      T: 1.35,
      steps: [
        [0.32, 'out'],
        [0.86, 'in'],
        [1.06, 'lock'],
      ],
    },
    dry: {
      T: 1.75,
      steps: [
        [0.4, 'out'],
        [0.98, 'in'],
        [1.18, 'lock'],
        [1.42, 'light'],
      ],
    },
  },
  carbine: {
    size: 45,
    sizes: [55, 65],
    quick: {
      T: 1.35,
      steps: [
        [0.27, 'out'],
        [0.82, 'in'],
        [1.0, 'slap'],
      ],
    },
    dry: {
      T: 1.85,
      steps: [
        [0.27, 'out'],
        [0.84, 'in'],
        [1.0, 'slap'],
        [1.38, 'back'],
        [1.5, 'fwd'],
      ],
    },
  },
  linethrower: {
    size: 1,
    dry: {
      T: 1.3,
      steps: [
        [0.62, 'in'],
        [0.84, 'ram'],
        [1.02, 'lock'],
      ],
    },
  },
  mortar: {
    size: 2,
    dry: {
      T: 2.0,
      steps: [
        [0.86, 'in'],
        [1.12, 'drop'],
        [1.5, 'lock'],
      ],
    },
  },
};
/** what the Locker does to one gun: two bigger clips, two pairs of quicker hands. (costs in salvage) */
export const GUN_UPS = {
  clip: { name: 'Bigger clip', costs: [4, 8] },
  hands: { name: 'Quicker reload', costs: [4, 8], k: [0.85, 0.72] },
};
const tierOf = (up, kind, gun) => Math.min(GUN_UPS[kind].costs.length, Math.max(0, up?.[kind]?.[gun] | 0));

/** what this gun holds when it is full */
export const clipSize = (gun, up = null) => {
  const C = CLIPS[gun],
    t = C?.sizes ? tierOf(up, 'clip', gun) : 0;
  return !C ? 0 : t ? C.sizes[t - 1] : C.size;
};
/** everything the player carries that this gun would fire now (a chosen load is its own ammunition) */
export function poolOf(p, gun) {
  const W = WEAPONS[gun],
    id = p.loadSel ? activeLoad(p, gun) : null;
  return id ? Math.floor(loadCount(p, gun, id) / loadCost(id, gun)) * (W.cost ?? 1) : p.ammo[W.ammo] || 0;
}
/** how much of it is in the gun */
export const clipOf = (p, gun, up = null) => Math.min(p.clip?.[gun] ?? clipSize(gun, up), poolOf(p, gun));
/** a shot takes `n` out of the gun (call it BEFORE the ammunition is counted down) */
export function spendClip(p, gun, n, up = null) {
  if (CLIPS[gun]) (p.clip ??= {})[gun] = Math.max(0, clipOf(p, gun, up) - n);
}
/** is there room in the gun, and something in the pocket to put there? */
export const canFill = (p, gun, up = null) => {
  const c = CLIPS[gun] ? clipOf(p, gun, up) : 0;
  return !!CLIPS[gun] && c < clipSize(gun, up) && poolOf(p, gun) > c;
};
/** the part of a reload that is running: { T, steps } */
export function segOf(rl) {
  const C = CLIPS[rl?.gun];
  return C?.each ? C.each[rl.seg] : C?.[rl?.seg];
}
/** how long a whole reload of this gun takes from here, in seconds (the HUD, the robots, the tests) */
export function reloadTime(gun, dry, n = 1, k = 1) {
  const C = CLIPS[gun],
    E = C.each;
  return k * (E ? (dry ? E.dryOpen : E.open).T + n * E.one.T + E.close.T : (dry || !C.quick ? C.dry : C.quick).T);
}
/** how quick these hands are: the difficulty's, the Locker's, a mod's */
export function handSpeed(w, gun) {
  const t = tierOf(w.upgrades, 'hands', gun),
    mod = w.player.mods?.doublebarrel && gun === 'scattergun' ? (w.upgrades?.mods2?.doublebarrel ? 0.62 : 0.8) : 1;
  return Math.max(RELOAD.minK, (DIFFICULTY[w.difficulty]?.reload ?? 1) * (t ? GUN_UPS.hands.k[t - 1] : 1) * mod);
}

const free = (p) => p.hp > 0 && p.switchT <= 0 && !p.sprinting && p.swingT < 0;
function begin(w, held) {
  const p = w.player,
    gun = p.weapon,
    C = CLIPS[gun],
    have = clipOf(p, gun, w.upgrades),
    dry = have < (WEAPONS[gun].cost ?? 1),
    n = Math.min(clipSize(gun, w.upgrades), poolOf(p, gun)) - have;
  p.rl = {
    gun,
    seg: C.each ? (dry ? 'dryOpen' : 'open') : dry || !C.quick ? 'dry' : 'quick',
    t: 0,
    dry,
    v: Math.floor((Math.imul(w.tick, 2654435761) >>> 0) / 2 ** 30), // 0..3: which small thing the hands do this time (never how long it takes)
    i: 0,
    n,
    k: handSpeed(w, gun),
    held, // the trigger was already down: only a NEW pull stops a reload
  };
  p.charge = 0;
  p.queuedT = 0;
  delete p.dryT;
  delete p.askR;
  emit(w, 'reload_start', { gun, dry, v: p.rl.v, n });
}
/** the hands go back to the gun; what is in stays in */
export function stopReload(w) {
  const rl = w.player.rl;
  if (!rl) return;
  delete w.player.rl;
  emit(w, 'reload_stop', { gun: rl.gun });
}
function fill(w, rl) {
  const p = w.player,
    C = CLIPS[rl.gun],
    full = Math.min(clipSize(rl.gun, w.upgrades), poolOf(p, rl.gun)),
    have = clipOf(p, rl.gun, w.upgrades);
  if (have >= full) return false;
  (p.clip ??= {})[rl.gun] = C.each || C.shells ? have + 1 : full;
  return true;
}

/** one tick of the hands. -> true while the gun cannot fire (a reload runs, or the empty gun is about to begin one) */
export function reloadStep(w, cmd, dt = TICK) {
  const p = w.player,
    gun = p.weapon,
    up = w.upgrades;
  let rl = p.rl;
  if (rl && (rl.gun !== gun || !free(p) || !segOf(rl) || !(rl.t >= 0) || !(rl.k > 0))) {
    stopReload(w);
    rl = undefined;
  }
  if (!CLIPS[gun]) return false;
  if (!rl) {
    const dry = clipOf(p, gun, up) < (WEAPONS[gun].cost ?? 1),
      can = canFill(p, gun, up) && (!dry || poolOf(p, gun) >= (WEAPONS[gun].cost ?? 1));
    if (cmd.reload && can) p.askR = RELOAD.latch;
    else if (p.askR !== undefined && (p.askR -= dt) <= 0) delete p.askR;
    if (!can || (!dry && p.askR === undefined)) {
      if (p.dryT !== undefined) delete p.dryT;
      return false;
    }
    const auto = dry && !cmd.manual;
    if (!free(p)) return auto;
    if (auto) p.dryT = (p.dryT ?? 0) + dt;
    if (p.askR === undefined && !(auto && p.dryT >= RELOAD.pause - 1e-9)) return auto;
    begin(w, !!cmd.fire);
    return true;
  }
  if (!cmd.fire) rl.held = false;
  else if (!rl.held && CLIPS[gun].each && clipOf(p, gun, up) >= (WEAPONS[gun].cost ?? 1)) rl.stop = true;
  const S = segOf(rl),
    was = rl.t;
  rl.t += dt / rl.k;
  for (const [at, step] of S.steps)
    if (was < at && rl.t >= at && (step !== 'in' || fill(w, rl))) {
      emit(w, 'reload_step', { gun, step, v: rl.v, i: rl.i, dry: rl.dry });
      if (step === 'in') rl.i++;
    }
  if (rl.t < S.T) return true;
  if (CLIPS[gun].each && rl.seg !== 'close') {
    rl.t -= S.T;
    rl.seg = !rl.stop && canFill(p, gun, up) ? 'one' : 'close';
    return true;
  }
  delete p.rl;
  emit(w, 'reload_done', { gun });
  return false;
}

/** a save's clip and running reload: numbers the simulation could have made */
export function clipErrors(p) {
  const bad = [];
  if (p.clip !== undefined) {
    if (!p.clip || typeof p.clip !== 'object' || Array.isArray(p.clip)) bad.push('player.clip is not an object');
    else
      for (const [g, n] of Object.entries(p.clip))
        if (!Object.hasOwn(CLIPS, g) || !Number.isInteger(n) || n < 0 || n > Math.max(CLIPS[g].size, ...(CLIPS[g].sizes ?? [])))
          bad.push('player.clip.' + g + ' = ' + String(n));
  }
  if (p.rl !== undefined && (!p.rl || typeof p.rl !== 'object' || !Object.hasOwn(CLIPS, p.rl.gun ?? '') || !segOf(p.rl))) bad.push('player.rl is not a reload');
  return bad;
}
/** the Locker's gun tiers of a progress object: { clip: { gun: n }, hands: { gun: n } }, only what was bought */
export function sanitizeGunUps(up) {
  const out = {};
  for (const kind of Object.keys(GUN_UPS)) {
    const o = {};
    for (const gun of Object.keys(CLIPS)) {
      const n = Math.floor(Number(Object.hasOwn(Object(up?.[kind]), gun) ? up[kind][gun] : 0));
      if (n > 0 && (kind !== 'clip' || CLIPS[gun].sizes)) o[gun] = Math.min(GUN_UPS[kind].costs.length, n);
    }
    if (Object.keys(o).length) out[kind] = o;
  }
  return out;
}
