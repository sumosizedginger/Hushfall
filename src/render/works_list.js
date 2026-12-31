// The levels that are dressed in a file of their own: its table, and the function that builds what stands in it. quayworks.js holds level 1 and what they all share.
import { CUSTOMS, customsPieces } from './works_customs.js';
import { MARKET, marketPieces } from './works_market.js';
import { CHANDLERY, chandleryPieces } from './works_chandlery.js';
import { HILL, hillPieces } from './works_hill.js';
import { FERRY, ferryPieces } from './works_ferry.js';
import { SIGNAL, signalPieces, signalSwitch } from './works_signal.js';
import { TOWER, towerPieces } from './works_tower.js';
import { ropeSwitch } from './towerrooms.js';
import { CELLAR, cellarPieces } from './works_cellar.js';

export const DRESSED = {
  C1E1M02: CUSTOMS,
  C1E1M03: MARKET,
  C1E1M04: CHANDLERY,
  C1E1M05: HILL,
  C1E1M06: FERRY,
  C1E1M07: SIGNAL,
  C1E1M08: TOWER,
  C1E1S01: CELLAR,
};
/** @type {Map<any, Function>} */
const PIECES = new Map(
  /** @type {any} */ ([
    [MARKET, marketPieces],
    [CHANDLERY, chandleryPieces],
    [HILL, hillPieces],
    [FERRY, ferryPieces],
    [SIGNAL, signalPieces],
    [TOWER, towerPieces],
    [CELLAR, cellarPieces],
  ]),
);
/** what stands in the level whose table is `W`; `kit` = { M, slab } for the one that is built out of quayworks' own parts */
export function levelPieces(W, map, still, T, fronts, kit) {
  if (W === CUSTOMS) customsPieces(W, map, kit.M, kit.slab, still);
  else PIECES.get(W)?.(W, map, still, T, fronts);
}
/** a switch only this level has, or null: the plain iron one with its lever */
export const ownSwitch = (W, map, sw) =>
  W?.rope === sw.id ? ropeSwitch(map.ceilingAt(Math.floor(sw.x / map.cell), Math.floor(sw.z / map.cell)) - sw.fy) : signalSwitch(W, sw);
