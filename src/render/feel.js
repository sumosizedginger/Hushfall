// How the guns and the blows FEEL, as data. Pure: render only, the simulation never reads this. A new gun gets a row here or tests/feel.test.js
// fails.
export const GUN_FEEL = {
  flare: { recoil: 1, recover: 4.5, flash: 0.07, shake: 0.2, shakeT: 0.14, light: 1, fire: 0xffa848, muzzle: 0xff9040, casing: null },
  scattergun: {
    recoil: 1.6,
    recover: 3.2,
    flash: 0.09,
    shake: 0.3,
    shakeT: 0.3,
    light: 1.25,
    fire: 0xffb060,
    muzzle: 0xffc070,
    casing: null, // (its shells fall when it is broken open: LITTER)
  },
  rivet: { recoil: 0.35, recover: 7, flash: 0.045, shake: 0.05, shakeT: 0.14, light: 0.6, fire: 0xffa848, muzzle: 0xffe090, casing: 'pin', spin: true },
  harpoon: {
    recoil: 2.2,
    recover: 2.6,
    flash: 0.07,
    shake: 0.42,
    shakeT: 0.3,
    light: 0.9,
    fire: 0xcffff0,
    muzzle: 0xcffff0,
    casing: null,
    pump: true,
    spin: true,
  },
  arc: { recoil: 0.15, recover: 6, flash: 0.07, shake: 0.06, shakeT: 0.14, light: 0.5, fire: 0x6ffff0, muzzle: 0x6ffff0, casing: null },
  carbine: { recoil: 0.5, recover: 7, flash: 0.04, shake: 0.08, shakeT: 0.14, light: 0.6, fire: 0xffa848, muzzle: 0xffd090, casing: 'case' },
  linethrower: { recoil: 2.6, recover: 2.8, flash: 0.1, shake: 0.55, shakeT: 0.3, light: 1.25, fire: 0xffa848, muzzle: 0xff9030, casing: null, spin: true },
  mortar: { recoil: 2.6, recover: 2.8, flash: 0.1, shake: 0.55, shakeT: 0.3, light: 1.25, fire: 0xffa848, muzzle: 0xff9030, casing: null, spin: true },
};

/** a load colours the shot's light */
export const LOAD_LIGHT = { slag: { fire: 0xff7a2a, muzzle: 0xff7a2a }, rime: { fire: 0x9fdcff, muzzle: 0x9fdcff }, pen: { muzzle: 0xfff2c8 } };

/** what the fire key does to the view for this shot (`charge` 0..1 for the lamp, `mod` the barrel's mod) */
export function shotFeel(weapon, { charge = 0, mod = null, load = null } = {}) {
  const f = GUN_FEEL[weapon] ?? GUN_FEEL.flare,
    L = load ? LOAD_LIGHT[load] : null,
    arc = weapon === 'arc',
    held = arc && charge > 0;
  return {
    recoil: weapon === 'scattergun' && mod === 'doublebarrel' ? 2.6 : arc ? f.recoil + 1.4 * charge : f.recoil,
    recover: f.recover,
    flash: arc ? f.flash + 0.12 * charge : f.flash,
    shake: arc ? f.shake + 0.5 * charge : f.shake,
    shakeT: held ? 0.35 : f.shakeT,
    light: arc ? f.light + charge : f.light,
    fire: L?.fire ?? f.fire,
    muzzle: L?.muzzle ?? f.muzzle,
    casing: f.casing,
    casingAt: f.casingAt ?? 0,
    pump: !!f.pump,
    spin: !!f.spin,
  };
}

/** a burst where a shot stopped, by what it hit */
export const SURFACE_BURST = {
  wood: { colors: [0x8a6a44, 0x5e4630, 0xb08a5c], n: 6, speed: 3.2, life: 0.45, size: 0.8, gravity: 14 },
  stone: { colors: [0x9a9284, 0x6e6a62, 0xc4bcae], n: 5, speed: 2.8, life: 0.36, size: 0.65, gravity: 14 },
  metal: { colors: [0xfff0b0, 0xffc060, 0xffffff], n: 7, speed: 6, life: 0.22, size: 0.42, gravity: 8 },
  earth: { colors: [0x6e5a40, 0x4e4232, 0x8a7458], n: 5, speed: 2, life: 0.42, size: 0.75, gravity: 12 },
  soft: { colors: [0x6a5a50, 0x4c4038], n: 3, speed: 1.4, life: 0.34, size: 0.7, gravity: 10 },
  organic: { colors: [0x3fffe0, 0x7a5a80, 0xb0f0d8], n: 6, speed: 2.6, life: 0.5, size: 0.7, gravity: 11 },
  glass: { colors: [0xfff0c8, 0xd8f0f0, 0xffffff], n: 6, speed: 4, life: 0.5, size: 0.42, gravity: 13 },
  ember: { colors: [0xffc040, 0xff7a20, 0x3a2a26], n: 3, speed: 1.6, life: 0.7, size: 0.5, gravity: -3 },
  grit: { colors: [0xb0a48e, 0x8a7e6c, 0xd0c6b0], n: 5, speed: 0.35, life: 1.3, size: 0.38, gravity: 3 }, // dust off a beam
  hollow: { colors: [0xb8aa94, 0x9a8c78, 0xd8ccb4, 0x6e6458], n: 14, speed: 1.5, life: 0.8, size: 0.8, gravity: 5 }, // the dust of a wall with a room behind it
  water: { colors: [0xbfe8f0, 0xffffff, 0x8fc4d0], n: 7, speed: 3.2, life: 0.46, size: 0.6, gravity: 13 },
};

/**
 * what comes off a body where a shot met it (view.js wound, impactfx.js spurt): streaks that fly on the way the shot was going, some straight back; sparks and
 * hardly any blood where the shot met the brass (`brass` = from this share of its height up, on a creature with a bell for a head); dust at reduced gore
 */
export const WOUND = {
  blood: [0xb0140e, 0x780b0a, 0xd02216],
  ichor: [0x2ad0a8, 0x178a78, 0x9ff4d8],
  dust: SURFACE_BURST.grit.colors,
  sparks: [0xfff4c0, 0xffc850, 0xff8a30],
  brass: 0.74,
  n: [4, 13], // streaks for a scratch, for the biggest blow
  share: 0.5, // of its health in one blow: the biggest
  speed: [2.2, 6.5],
  back: 0.25, // how many come back at whoever fired
  kill: 0.5, // the view's own punch on a kill; on a burst body
  burst: 1,
};
/**
 * THE SPRAY (the owner, 2026-12-24: "a more pronounced spray of blood would be savage"). A hit is three things: strands (beads along one line, the front one the
 * fastest, so they draw out into a rope that breaks), a fan of fine drops out of the far side with some back at whoever fired, and a few heavy gouts. What is
 * heavy leaves a mark where it lands, on the floor or a wall, and a big one on a wall runs. A kill opens the body: a jet from the neck of a ringer whose bell came
 * off, from the wound of the rest, in beats that weaken while it falls. All of it is off at reduced gore
 */
export const SPRAY = {
  strands: [1, 5], // for a scratch, for the biggest blow
  beads: 8, // in each
  drops: [7, 34],
  crown: 0.45, // the share that goes up and out to the sides of the shot: what goes through him he hides from whoever fired
  rise: [2.6, 5.2], // how fast that goes (m/s)
  gouts: [1, 5],
  speed: [4.2, 9.5],
  jet: { beats: 5, beat: 0.27, per: 7, speed: 5.4, open: 0.55 }, // how often, how long each, drops a frame at its height, how much of a beat is open
  burst: { strands: 12, drops: 70, gouts: 14 }, // a body that is blown apart
  marks: 7, // new marks a frame at most
  cap: 1100,
};
/** how strong a blow is, 0..1: a scratch, or half its health and more in one go */
export const blowPower = (amount, hp) => Math.min(1, Math.max(0, amount) / Math.max(1, hp) / WOUND.share);
const between = ([a, b], k) => Math.round(a + (b - a) * k);
export const sprayOf = (k) => ({ strands: between(SPRAY.strands, k), drops: between(SPRAY.drops, k), gouts: between(SPRAY.gouts, k), k });
/** how hard a jet runs `t` seconds after the kill, 0..1: beats that weaken; -1 = it is over */
export function jetAt(t) {
  const J = SPRAY.jet,
    n = Math.floor(t / J.beat);
  if (n >= J.beats) return -1;
  const u = t / J.beat - n;
  return u > J.open ? 0 : Math.sin((u / J.open) * Math.PI) * (1 - n / J.beats);
}
/** how many streaks a blow of `amount` throws off a body with `hp` */
export const woundCount = (amount, hp) => Math.round(WOUND.n[0] + (WOUND.n[1] - WOUND.n[0]) * Math.min(1, Math.max(0, amount) / Math.max(1, hp) / WOUND.share));

/** a body burst into its parts: what kills that way, and how far past dead it has to be */
export const GIBS = {
  guns: { flare: 0.35, linethrower: 0.25, mortar: 0.25, harpoon: 0.6, axe: 0.15, chainsaw: 0.1, mallet: 0.5, scattergun: 0.55 },
  anything: 1.2, // any gun, this far past dead
  maxParts: 14, // parts one body breaks into
  cap: 84, // parts in the room at once (the oldest go first)
  life: [3.5, 5.5],
  speed: 4.2,
};

/**
 * does this kill burst the body? `over` = how far past dead the blow went, as a share of the creature's health. Never a boss, a node or the innocent;
 * never at reduced gore
 */
export function bursts({ weapon, over = 0, def = {}, gore = 'full' }) {
  if (gore !== 'full' || def.boss || def.node || def.peaceful || def.brood || def.spawner || (def.height ?? 2) > 3.2) return false;
  if (over >= GIBS.anything) return true;
  const need = GIBS.guns[weapon];
  return need != null && over >= need;
}

/** the drawn lean of a body that was just hit: a flick away from the blow that is gone within a third of a second (t in s since the hit). Radians. */
export const FLINCH = { rise: 0.05, fall: 0.3, min: 0.07, max: 0.34, perShare: 0.55 };
export function flinchAt(t, strength) {
  if (!(t >= 0) || t > FLINCH.fall) return 0;
  return strength * (t < FLINCH.rise ? t / FLINCH.rise : (1 - (t - FLINCH.rise) / (FLINCH.fall - FLINCH.rise)) ** 2);
}
export const flinchStrength = (amount, maxHp) => Math.min(FLINCH.max, FLINCH.min + (FLINCH.perShare * Math.max(0, amount)) / Math.max(1, maxHp));

/** a hit that took this share of a body's health in one go knocks it off balance (deathpose.js reelPose), unless it is in the middle of a blow: the
 * tell always stays readable */
export const REEL = { share: 0.3, rise: 0.06, fall: 0.5 };
export function reelAt(t) {
  if (!(t >= 0) || t > REEL.fall) return 0;
  return t < REEL.rise ? t / REEL.rise : (1 - (t - REEL.rise) / (REEL.fall - REEL.rise)) ** 1.6;
}

/** how a body goes down: 'thrown' | 'crumple' | 'topple' (deathpose.js), by the gun and how far off it was fired (m) */
const THROWS = { scattergun: 8, linethrower: 99, mortar: 99, harpoon: 99, mallet: 99, axe: 99 };
const FOLDS = new Set(['flare', 'rivet', 'carbine', 'arc', 'scattergun', 'chainsaw', 'knife']);
export function deathStyle(weapon, dist = 99) {
  if (dist <= (THROWS[weapon] ?? -1)) return 'thrown';
  return FOLDS.has(weapon) ? 'crumple' : 'topple';
}

/** (a Chorister drops its own head, which does not ring) */
/** the bell a dead ringer drops: it lands `land` s after the death, hops twice more (s), lies on its side. The joint it hangs from, by creature */
export const BELL_DROP = {
  land: 0.5,
  hops: [0.26, 0.15],
  cap: 10,
  joint: { tollbearer: ['bell', 0.38], bellhand: ['hb', 0.19], chorister: ['head', 0.16, 'silent'] },
};

/** the turn of the rig that makes a backwards topple fall away from the blow: (dx, dz) is the blow's direction in the world, `yaw` the root's */
export function fallTurn(dx, dz, yaw) {
  const lx = Math.cos(yaw) * dx - Math.sin(yaw) * dz,
    lz = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
  return Math.atan2(-lx, -lz);
}

/** a spent case: its size in metres, its colour */
export const CASINGS = {
  shell: { size: [0.024, 0.024, 0.07], color: 0xb0342a, life: 4, speed: 2.4 },
  pin: { size: [0.012, 0.012, 0.04], color: 0x8a8a88, life: 2.2, speed: 2.6 },
  case: { size: [0.016, 0.016, 0.05], color: 0xc8a048, life: 3, speed: 2.8 },
  // what a reload lets go of lies there a while
  husk: { size: [0.03, 0.03, 0.085], color: 0x3a302c, life: 20, speed: 0.6 },
  drum: { size: [0.1, 0.1, 0.07], color: 0x6a6e70, life: 20, speed: 0.5 },
  mag: { size: [0.05, 0.034, 0.12], color: 0x5c6064, life: 20, speed: 0.5 },
  cell: { size: [0.08, 0.08, 0.085], color: 0x8a6a30, life: 20, speed: 0.5 },
};
/** the step of a reload that lets something go -> [what, how many, seconds until it has left the picture] (reload-guns.js draws it until then) */
export const LITTER = {
  scattergun: { out: ['shell', (e) => (e.dry ? 2 : 1), 0.3] },
  flare: { husk: ['husk', () => 1, 0.3] },
  rivet: { out: ['drum', () => 1, 0.3] },
  carbine: { out: ['mag', () => 1, 0.24] },
  arc: { out: ['cell', () => 1, 0.3] },
};
