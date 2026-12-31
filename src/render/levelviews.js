// What a single level has that moves: the lamps on the hill, the wings of Signal House, the roots of the tower. view.js (which any game could use) asks this file for the
// level's own views and knows none of them by name; a new one is a line here.
import { WORKS } from './quayworks.js';
import { HillView } from './hillview.js';
import { SignalView } from './signalview.js';
import { TowerView } from './towerview.js';

export class LevelViews {
  constructor(scene, map, lvl, opts) {
    const W = WORKS[map.id] ?? {};
    this.hill = map.hill && W.beacon ? new HillView(scene, map, W, lvl, opts) : null; // (engine/hill.js)
    this.signal = map.wings && W.switches ? new SignalView(scene, map, W, lvl) : null; // (engine/wings.js)
    this.tower = map.choir && W.tower ? new TowerView(scene, map, lvl, opts) : null; // (engine/choir.js)
  }
  update(w, dt, alpha, calm) {
    this.hill?.update(w, alpha);
    this.signal?.update(w, dt, alpha, calm);
    this.tower?.update(w, dt, alpha, calm);
  }
  dispose() {
    for (const v of [this.hill, this.signal, this.tower]) v && 'dispose' in v && v.dispose();
  }
}
