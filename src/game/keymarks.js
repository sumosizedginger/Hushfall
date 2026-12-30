// The key a locked door wants, marked on both maps once the player has tried that door (the owner, on the Bell Tower: "I have been up and down this level 3
// times and haven't found a key"). Pure: the world in, plain data out. The simulation is not touched: which doors were tried is the shell's, for this attempt.
import { KEYS } from '../engine/defs.js';

const keyName = (key) => KEYS[key]?.name.toLowerCase() || 'key';

/** the keys still lying on the map that the player has been told they need: [{ x, z, key, color }], in metres */
export function keyMarks(world, asked) {
  if (!asked?.size) return [];
  const held = world.player.keys ?? [],
    marks = [];
  for (const it of world.pickups) {
    const key = /^key_(.+)$/.exec(it.kind)?.[1];
    if (key && asked.has(key) && !held.includes(key)) marks.push({ x: it.x, z: it.z, key, color: KEYS[key]?.color ?? '#c9a44c' });
  }
  return marks;
}

/** and the socket the fuse in her hand goes into, once she has it (the owner, 2026-12-30, on level 7 with two fuses in her hand at a shut door: "here I am stuck") */
export const socketMarks = (world) =>
  world.map.switches
    .filter((s) => s.board && !world.switchState[s.id].used && s.needs.every((k) => world.player.keys.includes(k)))
    .map((s) => ({ x: s.px, z: s.pz, key: s.needs[0], color: KEYS[s.needs[0]]?.color ?? '#c9a44c' }));
/** everything the maps mark for whoever is on an errand */
export const errandMarks = (world, asked) => [...keyMarks(world, asked), ...socketMarks(world)];

export const lockedPrompt = (key, marked) => `Locked: needs the ${keyName(key)}${marked ? ' (marked on your map)' : ''}`;
export const keyObjective = (key) => `Find the ${keyName(key)}: it is marked on your map`;
