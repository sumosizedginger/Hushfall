// THE PARTS OF THE GUNS (mods): the numbers only. defs.js hands them on, so whoever reads the tunables finds them there as before.
/**
 * MODS (R9; design/WEAPONS_AND_CONTROLS_PLAN.md section 16): a permanent upgrade to ONE gun, found on a map (a pickup `mod_<id>`) and carried like a
 * weapon. Tier 2 is bought with salvage at the Locker (`tier2.cost`, progress.js `buyMod`). Lazy state: `p.mods` ({ id: 1 }) exists once a mod is
 * found; the tier two a player has bought rides in `w.upgrades.mods2` (only once any is bought). `src/engine/mods.js` turns a gun's definition into
 * the modded one at the moment of the shot. Every number a first guess, nothing played.
 * DOUBLE BARREL: both barrels at once (`pellets` x2 for `cost` 2 shells, a cycle of `cooldown` s; tier two `cooldown2`); with one shell left it fires
 * one barrel as before. SPIN-UP: the rate climbs while the trigger is held (`rate` x the cooldown at full speed after `time` s) and the spread
 * tightens (`tighten`);
 * tier two stops the heat bloom. LONG CHAIN: the lamp chains `chain` more jumps (tier two one more). BARBED BOLT: the harpoon pins a lunging or
 * charging creature for `pin` s and staggers a Bulwark (tier two: `pin2` s and a bleed of `bleed.dps` for `bleed.t` s). PHOSPHOR: a flare's ground
 * burns `t` x as long and its light reaches
 * further (tier two: `r2` x the radius). AIRBURST (optional, the mortar): `r` x the blast radius and no ground effect (tier two: `r2`).
 */
export const MODS = {
  doublebarrel: {
    name: 'Double barrel',
    gun: 'scattergun',
    mark: 'DB',
    line: 'Both barrels at once: twice the pellets for two shells, and a quicker reload.',
    pellets: 2,
    cost: 2, // (how much quicker the hands are: clips.js handSpeed)
    tier2: { cost: 8, line: 'A quicker reload still.' },
  },
  spinup: {
    name: 'Spin-up',
    gun: 'rivet',
    mark: 'SU',
    line: 'The rate climbs while you hold the trigger, and the spread tightens at full speed.',
    time: 1.2,
    rate: 0.55,
    tighten: 0.4,
    tier2: { cost: 12, line: 'The spread no longer grows as you fire.' },
  },
  longchain: {
    name: 'Long chain',
    gun: 'arc',
    mark: 'LC',
    line: 'The arc chains two more jumps.',
    chain: 2,
    tier2: { cost: 12, line: 'One more jump.', chain: 1 },
  },
  barbed: {
    name: 'Barbed bolt',
    gun: 'harpoon',
    mark: 'BB',
    line: 'A bolt pins a lunging or charging creature for a moment and staggers a Bulwark.',
    pin: 1.2,
    tier2: { cost: 12, line: 'A longer pin, and the wound bleeds.', pin: 1.8, bleed: { dps: 5, t: 3 } },
  },
  phosphor: {
    name: 'Phosphor',
    gun: 'flare',
    mark: 'PH',
    line: 'The burning ground lasts twice as long, and its light reaches further.',
    t: 2,
    tier2: { cost: 12, line: 'A wider light.', r: 1.3 },
  },
  airburst: {
    name: 'Airburst',
    gun: 'mortar',
    mark: 'AB',
    line: 'The shell bursts a little wider.',
    r: 1.2,
    tier2: { cost: 12, line: 'Wider again.', r: 1.4 },
  },
};
export const MOD_ORDER = ['doublebarrel', 'spinup', 'longchain', 'barbed', 'phosphor', 'airburst'];
