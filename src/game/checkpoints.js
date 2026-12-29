// When the game keeps a checkpoint by itself: a gate opened, a key or a new gun taken, a bell silenced, a secret found, or a long stretch fought through;
// never in a fight it would trap you in.
// Pure: the shell writes the save.
import { PICKUPS } from '../engine/defs.js';

export const CHECKPOINT = {
  every: 25, // seconds of play at least between two
  minHp: 25, // never save a player about to die
  safeR: 7, // metres: nothing hunting this close
  // Levels 3 to 5 have their first door or key half way in: whoever died before it lost fifty kills (2026-12-29). So a stretch of fighting earns one too
  long: 45, // seconds since the last one (or since the level began)
  kills: 10, // and so many dead since then
};

/** did something happen this tick that earns a checkpoint? */
export const earnsCheckpoint = (events) =>
  events.some(
    (e) =>
      (e.type === 'door_open' && !e.breath && !e.secret) ||
      (e.type === 'pickup' && !!PICKUPS[e.kind]?.key) ||
      e.type === 'node_severed' ||
      e.type === 'secret' ||
      (e.type === 'weapon_pickup' && !e.kind.startsWith('mod_')),
  );

/** has she fought far enough since the last one? `last` = { at, kills } */
export const earnedByFighting = (world, last) =>
  world.time - Math.max(0, last.at) >= CHECKPOINT.long && world.stats.kills - (last.kills ?? 0) >= CHECKPOINT.kills;

/** is this a moment that can be saved? */
export function safeToSave(world, lastAt) {
  const p = world.player;
  if (world.map.range || world.status !== 'playing' || p.hp < CHECKPOINT.minHp || p.air) return false;
  if (world.time - lastAt < CHECKPOINT.every) return false;
  return !world.enemies.some(
    (e) => e.state !== 'dead' && e.state !== 'idle' && e.state !== 'calm' && e.state !== 'flee' && Math.hypot(e.x - p.x, e.z - p.z) < CHECKPOINT.safeR,
  );
}
