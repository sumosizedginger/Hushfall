// A WEAPON FOR THE HANDS IS TAKEN, NOT RUN OVER (the owner, 2026-12-30: "I keep getting different melee weapons without picking them up or having a clue where they come
// from. they should be found just like everything else"). They had lain on the way like ammunition: whoever ran through a fight lost the gun out of her hands and held a
// mallet. Now each one stands stuck in the floor, and Use pulls it out. A second one of the same is nothing to take. Guns are still walked over: a gun left behind by
// mistake is a level spoilt, a boat hook is a choice.
import { PICKUPS } from './defs.js';
import { isMelee } from './simcore.js';

const REACH = 1.5; // metres from her to its foot
/** does this lie there until somebody pulls it out? */
export const byHand = (it) => PICKUPS[it.kind]?.type === 'weapon' && isMelee(PICKUPS[it.kind].weapon);
/** the one she could pull out where she stands, or undefined */
export function atHand(w) {
  const p = w.player,
    far = (it) => Math.hypot(it.x - p.x, it.z - p.z);
  return w.pickups
    .filter((it) => byHand(it) && !p.weapons.includes(PICKUPS[it.kind].weapon) && far(it) < REACH && Math.abs((it.y ?? 0) - p.y) < 1)
    .sort((a, b) => far(a) - far(b))[0];
}
