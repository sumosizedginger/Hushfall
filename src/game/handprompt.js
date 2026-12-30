// WHAT THE HAND WOULD DO: the words under the crosshair for everything that is not a door (doors, locks and airlocks: `doorPrompt` in main.js). Pure, for the node tests.
// (2026-12-30, the first look at level 7 in the running game: every switch in the game said "open", and went on saying it once it had been thrown for good.)
import { PICKUPS, WEAPONS } from '../engine/defs.js';
import { handAt } from '../engine/cracks.js';
import { noCurrent, socketFor, tripped } from '../engine/wings.js';

/** null = not mine, ask about doors; '' = nothing to do here any more; `use: false` = said without the key to press */
export function handPrompt(w, t) {
  if (!t) return null;
  const does = (text) => ({ use: true, text });
  if (t.lamp !== undefined) return does('light the lamp');
  if (handAt(w, t)) return does(handAt(w, t));
  if (t.mirrorId) return does('turn the mirror');
  if (t.chimeProp) return does(t.chimeProp.kind === 'chime' ? 'strike the chime' : 'hear the tree');
  if (t.take !== undefined) return does(`take the ${WEAPONS[PICKUPS[t.kind].weapon].name.toLowerCase()}`);
  if (t.says && t.remote && !t.target) return { use: false, text: t.says };
  if (!t.switchId) return null;
  const seen = w.map.switches.find((s) => s.id === t.switchId),
    sw = socketFor(w, seen); // (any socket takes any fuse: it goes where it belongs)
  if ((sw === seen && t.used && t.once) || tripped(w, sw)) return { use: false, text: '' };
  if (noCurrent(w, sw)) return { use: false, text: 'Dead: no current yet' };
  if (!sw.board) return does(w.map.wings ? 'throw the switch' : 'use it');
  const lacks = (sw.needs ?? []).find((k) => !w.player.keys.includes(k));
  return lacks ? { use: false, text: `Empty. It takes the ${(w.map.keyLabels?.[lacks] ?? lacks).toLowerCase()}` } : does('put the fuse in');
}
