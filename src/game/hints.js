// The first time a system matters, one line that names the player's own key. Pure: the shell shows the text and remembers what was shown
// (settings.hintsSeen). The same words go into the Journal's item help.
import { prettyCode } from './bindings.js';
import { padGlyph } from './gamepad.js';
import { touchName } from './touch.js';
import { ENEMIES, WEAPONS, MELEE_ORDER } from '../engine/defs.js';
import { CLIPS, clipOf, clipSize } from '../engine/clips.js';
import { watched } from '../engine/gaze.js';
import { glassBetween } from '../engine/glass.js';
import { isShut, litK, podsOf } from '../engine/podbell.js';

// the basics, one at a time where they matter (the outside playtest of 2026-11-18: aim, sprint, melee, switching and ammunition were only ever in
// a legend). A hint with `known` is marked seen silently once the player has shown they know it, so it never lectures.
const isMelee = (w) => MELEE_ORDER.includes(w) || !!WEAPONS[w]?.melee;
const hostiles = (world, r) =>
  world.enemies.filter(
    (e) => e.state !== 'dead' && e.state !== 'idle' && !ENEMIES[e.kind]?.peaceful && Math.hypot(e.x - world.player.x, e.z - world.player.z) < r,
  );
// in the picture: within 50 degrees of where the player looks (forward = (-sin yaw, -cos yaw)). The first browser check, 2026-11-17: the melee
// lesson came while the player looked out to sea with the creature at their side, and "too close for the gun?" meant nothing
const inFront = (world, e) => {
  const p = world.player,
    dx = e.x - p.x,
    dz = e.z - p.z,
    d = Math.hypot(dx, dz) || 1;
  return (-Math.sin(p.yaw ?? 0) * dx - Math.cos(p.yaw ?? 0) * dz) / d > Math.cos((50 * Math.PI) / 180);
};
const facing = (world, r) => hostiles(world, r).filter((e) => inFront(world, e));

/** each hint: `when(ctx)` is true the moment it matters; `known(ctx)`, when given, is true once the player plainly knows it; ctx = { world, events, firing, down } */
export const HINTS = [
  {
    id: 'podlit', // the law of the bell (podbell.js), the first time a pod in front of the player glows
    when: ({ world }) => {
      const near = (q) => Math.hypot(q.x - world.player.x, q.z - world.player.z) < 26,
        burns = (q) => litK(world, q) > 0.5 && isShut(world, q);
      return (
        !!world.map.bell && podsOf(world).some((q) => near(q) && burns(q) && inFront(world, q) && watched(world, q.x, q.z) && !glassBetween(world, q.x, q.z))
      );
    },
    text: (k) => `When the bell makes the pods glow, the nearest one opens. ${k('fire')} while it glows: what falls out is hurt and dazed.`,
  },
  {
    id: 'ram', // Big Bell Guy (heavy.js)
    when: ({ world }) => world.enemies.some((e) => e.heavy && e.state !== 'dead' && (e.chargeT ?? -1) >= 0),
    text: () => 'It lowers the bell and runs. Step aside with a wall behind you: when it hits the wall it is stuck open. Shoot then.',
  },
  {
    id: 'aim',
    known: ({ world, down }) => down.has('aim') || (world.player.ads ?? 0) > 0.5,
    when: ({ world }) => !isMelee(world.player.weapon) && facing(world, 24).length > 0,
    text: (k) => `Hold ${k('aim')} to aim down the sights: a tighter shot, a slower step.`,
  },
  {
    id: 'melee',
    known: ({ world }) => (world.player.swingT ?? -1) >= 0,
    when: ({ world }) => !isMelee(world.player.weapon) && facing(world, 3.2).length > 0,
    text: (k) => `Too close for the gun? ${k('melee')} strikes without putting it away.`,
  },
  {
    id: 'switch',
    // from what the player CARRIES, not the pickup's one-step event (outside review 2026-11-27: a gun found while another tip was up, or inside the
    // 20 s between tips, was never explained); a player who already presses a weapon key is marked silently
    known: ({ down }) => [...down].some((a) => /^weapon(\d+|Last|Next|Prev)$/.test(a)),
    when: ({ world }) => (world.player.weapons ?? []).filter((w) => !isMelee(w)).length >= 2,
    text: (k) =>
      k.pad || k.touch
        ? `A new gun. ${k('weaponLast')} swaps between the last two; hold it for all you carry.`
        : `A new gun. The number keys pick one and show what you carry, ${k('weaponLast')} swaps back.`,
  },
  {
    id: 'ammo',
    when: ({ world }) => {
      const t = WEAPONS[world.player.weapon]?.ammo;
      return !!t && (world.player.ammo?.[t] ?? 99) <= 2;
    },
    text: (k) => `Running low. A creature drops ammunition when it falls: walk over it. ${k('melee')} costs nothing.`,
  },
  {
    id: 'folk',
    when: ({ world }) =>
      world.enemies.some((e) => e.state === 'calm' && ENEMIES[e.kind]?.peaceful && Math.hypot(e.x - world.player.x, e.z - world.player.z) < 14),
    text: () => 'Not every Vael here fights. The ones that walk on and never turn on you are no threat, and killing one costs you rank.',
  },
  {
    id: 'run',
    known: ({ world }) => !!world.player.sprinting,
    when: ({ world }) => world.time > 30 && hostiles(world, 30).length === 0,
    text: (k) =>
      k.touch
        ? `Tap ${k('sprint')} to run. Let go of the stick and the run ends; the gun comes back up.`
        : `Hold ${k('sprint')} to run. The gun comes back up when you let go.`,
  },
  {
    id: 'sprint',
    when: ({ world, firing }) => firing && world.player.sprinting,
    text: (k) => `The gun is down while you run. Let go of ${k('sprint')} and it comes back up.`,
  },
  {
    id: 'parry', // said when a blow is on its way to somebody with a melee weapon in hand, in fight after fight, until one has been parried
    again: 45,
    known: ({ world }) => (world.player.parries ?? 0) > 0,
    when: ({ world }) => {
      const W = WEAPONS[world.player.weapon];
      return W?.kind === 'melee' && !W.noGuard && facing(world, 4).some((e) => e.attackT >= 0 && !e.struck && !ENEMIES[e.kind].ranged);
    },
    text: (k) => `Block: press ${k('aim')} when the white star flashes on it. It staggers, and your next hit or shot does double.`,
  },
  {
    id: 'arc',
    when: ({ world }) => world.player.weapon === 'arc',
    text: (k) => `Tap ${k('fire')} for an arc. Hold it to charge a forked bolt, and let go.`,
  },
  {
    id: 'fork',
    when: ({ world }) => world.player.weapon === 'fork',
    text: (k) => `Hold ${k('aim')} to lift a crate or drag a creature in. ${k('fire')} throws it.`,
  },
  {
    id: 'mortar',
    when: ({ world }) => world.player.weapon === 'mortar',
    text: () => 'The shell lands where the ring on the ground is. It cannot be fired at your feet.',
  },
  {
    id: 'saw',
    when: ({ world }) => world.player.weapon === 'chainsaw',
    text: (k) => `Hold ${k('fire')} to rev and cut. Cut too long and it stalls.`,
  },
  {
    id: 'reload',
    known: ({ world }) => !!world.player.rl,
    when: ({ world }) => {
      const p = world.player,
        n = CLIPS[p.weapon] ? clipOf(p, p.weapon, world.upgrades) : 9;
      return n > 0 && n < clipSize(p.weapon, world.upgrades) * 0.4 && p.ammo[WEAPONS[p.weapon].ammo] > n && hostiles(world, 12).length === 0;
    },
    text: (k) => `${k('reload')} reloads before the gun runs dry. A gun with rounds left in it is quicker to reload than an empty one.`,
  },
  {
    id: 'load',
    when: ({ world }) => !!world.player.loads && Object.keys(world.player.loads).length > 0,
    text: (k) => `You found a load for your gun. ${k('load')} turns the gun to it.`,
  },
  {
    id: 'mod',
    when: ({ world }) => Object.keys(world.player.mods ?? {}).length > 0, // what the player owns, so a busy moment only delays it (2026-11-27)
    text: (k) => `A mod stays with the gun for good. ${k('map')} opens the Journal: Items says what it does.`,
  },
  {
    id: 'lamp',
    when: ({ world }) => !!world.map.lantern && !!world.map.dark && !world.player.lamp?.on,
    text: (k) => `It is dark. ${k('lamp')} lights the lantern. The oil runs out, and some things hunt by light.`,
  },
  {
    id: 'key',
    when: ({ events }) => events.some((e) => e.type === 'door_locked'),
    text: (k) => `${k('map')} opens the map: a locked door shows in its key's colour.`,
  },
  {
    id: 'mirror',
    when: ({ world }) => (world.map.props ?? []).some((q) => q.kind === 'mirror' && Math.hypot(q.x - world.player.x, q.z - world.player.z) < 6),
    text: (k) => `${k('use')} turns a mirror a quarter. A beam leaves the bright face at a right angle; the black back stops it.`,
  },
  {
    id: 'wheel',
    when: ({ world }) => (world.player.weapons?.length ?? 0) >= 4,
    text: (k) => `Hold ${k('weaponLast')} for the weapon wheel: time slows while it is open.`,
  },
];

/**
 * the first hint due now that has not been shown: its id and its words; else { id, silent: true } for a hint the player plainly already knows
 * (the shell marks it seen without a word); else null
 */
export function nextHint({ world, events = [], firing = false, down = new Set(), seen = {}, last = {}, blockHelp = true, keyOf }) {
  if (!world?.player) return null;
  let known = null;
  for (const h of HINTS) {
    if (h.id === 'parry' && !blockHelp) continue; // (the setting Block help, off)
    if (seen[h.id]) continue;
    try {
      if (h.known?.({ world, events, firing, down })) {
        known ??= { id: h.id, silent: true };
        continue;
      }
    } catch {
      /* a hint that cannot read the world is not known yet */
    }
    let due = false;
    try {
      due = h.when({ world, events, firing, down });
    } catch {
      due = false;
    }
    if (due && h.again && world.time - (last[h.id] ?? -999) < h.again && world.time >= (last[h.id] ?? -999)) continue;
    if (due) return { id: h.id, text: h.text(keyOf), ...(h.again ? { again: true } : {}) };
  }
  return known;
}

/** the name of an action's key or button as the player has it */
export const keyNamer = ({ bindings = {}, padBindings = {}, family = 'xbox', pad = false, touch = false } = {}) =>
  Object.assign(
    (a) =>
      (touch
        ? touchName(a)
        : pad
          ? padGlyph((padBindings[a]?.length ? padBindings[a] : a === 'reload' ? padBindings.use : [])?.[0], family)
          : prettyCode(bindings[a]?.[0])) || a,
    { touch, pad },
  );

/** a text that says {key:action}, with the player's own keys in it */
export const withKeys = (text, keyOf) => String(text ?? '').replace(/\{key:([a-zA-Z0-9]+)\}/g, (_, a) => keyOf(a));
