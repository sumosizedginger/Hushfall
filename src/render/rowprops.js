// THE THINGS THAT GO OVER BY THE ROW (engine/topple.js), as they stand: which drawing a level has for each. How they fall: toppleview.js.
import { rowOf } from '../engine/topple.js';
import { luggageStack } from './ferryrooms.js';
import { luggageHill } from './luggagehill.js';
import { customsCasks, customsStack } from './props_customs.js';
import { WORKS } from './quayworks.js';
import { rack } from './signalkit.js';

/** at which ends of a stack its row ends, in its own space (-x, +x), and the letter the row goes by */
function rowEnds(map, p) {
  const x = Math.round(Math.cos(p.yaw ?? 0)),
    z = -Math.round(Math.sin(p.yaw ?? 0)),
    on = (s) => map.props.some((q) => q.row === p.row && Math.abs(q.x - p.x - s * x * map.cell) < 0.1 && Math.abs(q.z - p.z - s * z * map.cell) < 0.1);
  return { end: [!on(-1), !on(1)], mark: p.row.slice(0, 1).toUpperCase() };
}

/** the piece for prop `p`, the `nth` of the map (from 1): to be put on its floor at its place */
export function rowPiece(map, p, nth, tex) {
  if (p.kind === 'cases') return luggageHill(map, rowOf(map, p.row), nth - 1, rowOf(map, p.row).y);
  const W = WORKS[map.id],
    stack = () => (W?.racks ? rack(tex, nth) : W?.luggage ? luggageStack(tex, nth) : customsStack(tex, nth, rowEnds(map, p))),
    m = p.kind === 'casks' ? customsCasks(tex, nth, nth - 1) : stack();
  m.rotation.y = p.yaw ?? 0;
  return m;
}
