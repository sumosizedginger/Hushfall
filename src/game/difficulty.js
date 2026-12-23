// what a difficulty changes, in words, derived from the numbers the sim uses (DIFFICULTY in defs.js) so the copy cannot drift from the game. Easy is the
// measure the other two are set from, so the other two are described against it. Pure: no DOM, no sim.
import { DIFFICULTY } from '../engine/defs.js';

/** a short promise for each choice (the sentence the player decides on); the facts below it are computed */
const LINE = {
  easy: 'For a first run: challenging, not overwhelming.',
  normal: 'You know the guns. About half as hard again as Easy.',
  hard: 'About twice as hard as Easy. Cover and movement matter from the first room.',
};
/** "25% more" / "33% less" of something, against Easy */
export const against = (value, easy, more = 'more', less = 'less') => {
  const k = Math.round((value / easy - 1) * 100);
  return k === 0 ? 'as much as' : `${Math.abs(k)}% ${k > 0 ? more : less} than`;
};

/** -> { key, name, line, facts: [string] } for 'easy' | 'normal' | 'hard' (null for anything else) */
export function difficultyCopy(key) {
  const d = DIFFICULTY[key],
    e = DIFFICULTY.easy;
  if (!d) return null;
  const facts =
    key === 'easy'
      ? ['Every creature stands where it was placed.', 'Ammunition is generous, and creatures give you time between attacks.']
      : [
          `Creatures do ${against(d.enemyDamage, e.enemyDamage)} on Easy with each hit and take ${against(d.enemyHp, e.enemyHp)} on Easy to kill.`,
          `They wait ${against(d.reaction, e.reaction, 'longer', 'less')} on Easy between attacks.`,
          `Ammunition boxes hold ${against(d.ammoPickup, e.ammoPickup)} on Easy, and the dead leave them less often.`,
          ...(key === 'hard' ? ['More creatures stand in most maps.'] : []),
        ];
  facts.push(`A box is certain after ${d.drop.pity} kills without one.`);
  return { key, name: d.name, line: LINE[key] ?? '', facts };
}

/** the note under the three buttons, as HTML text (the numbers are the game's own) */
export function difficultyNote(key) {
  const c = difficultyCopy(key);
  if (!c) return 'Pick a difficulty. Point at one to see what it changes.';
  return `<b>${c.name}.</b> ${c.line}<br>${c.facts.join(' ')}`;
}
