// SHOTS AND ACCURACY for the page after the level, gun by gun. It listens to the same events as the recorder and keeps a word for every shot, by its number (`atk`):
// it met a creature or a shut pod (on target), it only broke something (a crate, a window, a lamp: left out of the accuracy, a player who smashes the place is not
// a bad shot), or it met nothing (a miss). A level come back to from a save goes on counting; one begun again starts at nothing.
import { WEAPONS } from '../../engine/defs.js';

/** how many attempts at a target the shots of a tick are fewer (or, for one that broke a crate first and then met somebody, one more again) */
export const spared = (turned) => turned.map(([weapon, was, is]) => [weapon, is === THING ? 1 : was === THING ? -1 : 0]).filter((q) => q[1]);
const BROKE = new Set(['prop_hurt', 'prop_break', 'prop_lit', 'hung_hurt', 'hung_cut', 'side_hit', 'side_cut', 'lamp_lit', 'motor_hit', 'thaw']),
  POD = new Set(['pod_burst', 'pod_clank']),
  MISS = 0,
  THING = 1,
  TARGET = 2;
const panes = (w) => (w?.broken ? Object.keys(w.broken).length : 0);

export class ShotCount {
  constructor() {
    this.level = null;
    this.begin(null);
  }
  /** a level begins; `again` = come back to from a save, so what was fired before still counts */
  begin(level, again = false) {
    if (again && level === this.level) this.fold();
    else this.guns = new Map(); // weapon -> { fired, hit, broke }
    this.level = level;
    this.open = new Map(); // the number of a shot -> { weapon, met }
    this.glass = null;
    this.turned = []; // what the last tick made of a shot that was a miss until then: [weapon, was, is]
  }
  gun(id) {
    if (!this.guns.has(id)) this.guns.set(id, { fired: 0, hit: 0, broke: 0 });
    return this.guns.get(id);
  }
  /** the shots of this stretch go into the sums (a save winds the numbers back: the next shot may carry a number that was used) */
  fold() {
    for (const s of this.open.values()) {
      const g = this.gun(s.weapon);
      g.fired++;
      if (s.met === TARGET) g.hit++;
      else if (s.met === THING) g.broke++;
    }
    this.open.clear();
  }
  /** the events of one tick. A gun that hits at once says what it hit BEFORE it says it fired; what a flare did comes after its blast */
  events(list, world) {
    this.turned = [];
    let now = null;
    for (const e of list)
      if ((e.type === 'fire' || e.type === 'swing') && e.atk != null && e.weapon) {
        this.open.set(e.atk, { weapon: e.weapon, met: MISS });
        if (e.type === 'fire') now = e.atk;
        else this.blow = e.atk;
      }
    const meet = (atk, what) => {
      const s = this.open.get(atk);
      if (!s || s.met >= what) return;
      this.turned.push([s.weapon, s.met, what]);
      s.met = what;
    };
    let by = now;
    for (const e of list) {
      if (e.type === 'explode') by = e.atk ?? null;
      else if (e.type === 'dmg') meet(e.atk, TARGET);
      else if (POD.has(e.type)) {
        if (e.shot || e.type === 'pod_clank') meet(by ?? this.blow, TARGET);
      } else if (BROKE.has(e.type)) meet(e.how === 'blow' ? this.blow : by, THING);
    }
    const n = panes(world);
    if (this.glass != null && n > this.glass) meet(by, THING);
    this.glass = n;
  }
  /** { shots, accuracy, guns: [{ name, shots, accuracy, melee }] }, the most used first, or null when nothing was fired. Accuracy is null when every shot broke something */
  summary() {
    this.fold();
    const pc = (g) => (g.fired > g.broke ? Math.round((g.hit * 100) / (g.fired - g.broke)) : null),
      all = { fired: 0, hit: 0, broke: 0 },
      guns = [];
    for (const [id, g] of this.guns) {
      const melee = WEAPONS[id]?.kind === 'melee';
      if (!WEAPONS[id]) continue; // (the quick bash is not a gun: it opens crates)
      if (!melee) for (const k in all) all[k] += g[k];
      guns.push({ name: WEAPONS[id].name, shots: g.fired, accuracy: pc(g), melee });
    }
    guns.sort((a, b) => a.melee - b.melee || b.shots - a.shots);
    return guns.length ? { shots: all.fired, accuracy: pc(all), guns } : null;
  }
}
