// WHAT COMES AFTER WHAT WHEN A LEVEL IS WON. Marrow Quay: the ferry ride, then the page with the results. Customs Hall: "picked up, taken to the line, shoot the
// flower, then end screen" (the owner, 2026-12-24): she shoots herself loose and falls, and in the middle of the fall time stops. The page comes up over the held
// picture, where anyone can read, save and spend; Next lets go, and she falls into the next level. Everywhere else: the page. Pure; main.js does what it says.
// `manual` = the test hook owns the clock: no rides.
import { underSky } from '../engine/world.js';

/** the level is complete: 'ferry' or 'line' (it leaves now), 'riding' (it is under way), 'over' (it has ended) or 'page' (there is none) */
export function onWin(w, manual = false) {
  const r = w.ride ?? w.freight;
  if (r) return r.t < r.end ? 'riding' : 'over';
  if (manual) return 'page';
  return w.map.castoff ? 'ferry' : w.map.freight ? 'line' : 'page';
}
/** is she in the air, with time stopped? Then the page lies over the picture, and not over the dark */
export const held = (w) => w?.freight?.cut != null;
/** "Next" was pressed on the page: 'fall' (out of the held picture into the next level) or 'next' (it simply begins) */
export const onNext = (w, next) => (held(w) && next && underSky(next) ? 'fall' : 'next');
