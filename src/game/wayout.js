// WHAT COMES AFTER WHAT WHEN A LEVEL IS WON. Marrow Quay: the ferry ride, then the page with the results. Customs Hall the other way round: the page first, "so
// people can have a second, save, pause if needed, and see how they did" (the owner, 2026-12-24), and then the line takes her, she shoots herself loose and falls into
// the next level with nothing between. Everywhere else: the page. Pure; main.js does what it says. `manual` = the test hook owns the clock: no rides.
import { underSky } from '../engine/world.js';

/** the level is complete: 'ferry' (it leaves now), 'riding' (a ride is under way), 'over' (it has ended) or 'page' */
export function onWin(w, manual = false) {
  const r = w.ride ?? w.freight;
  if (r) return r.t < r.end ? 'riding' : 'over';
  return !manual && w.map.castoff ? 'ferry' : 'page';
}
/** "Next" was pressed on the page: 'lift' (the pod takes her out of this one) or 'next' */
export const onNext = (w, manual = false) => (!manual && w?.map.freight && !w.freight && w.status === 'complete' ? 'lift' : 'next');
/** a ride has ended: 'fall' (out of the sky into the next level), 'next' (she skipped it), or 'page' (the results have not been seen yet) */
export function onArrival(w, next) {
  if (!w.freight || !next) return 'page';
  return w.freight.cut != null && underSky(next) ? 'fall' : 'next';
}
