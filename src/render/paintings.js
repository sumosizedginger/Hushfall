// EACH LEVEL WAITS FOR ITS OWN PAINTINGS. The game has 13 MB of them and a level wears 1 to 3; a stranger on a phone line used to wait for all of them
// before the first level. Now a painting is handed out at once, empty, and its picture follows: first what the level in hand wears, then, behind the
// player's back, the rest in the order the levels are played. The loading page lifts when everything the level touched is here.
//   tex.crate_wood_a      the painting (three.js draws nothing with it until its picture is in; nobody sees that, the loading page is still up)
//   tex.light_C1E1M01     a level's baked light as plain numbers, or { coming }, a promise of them (lightfield.js pours them in)
// No list to keep: which paintings a level wears is read from its file (`paintingsOf`), and one it asks for beyond that is fetched when it asks.
import { WALL_SKINS, FLOOR_SKINS } from '../engine/defs.js';
import { choirAtlasName } from './choir_cells.js';

/** what every level wears: the guns, the marks, the paper, water, doors, and the plain wood and iron most of them have somewhere */
export const ALWAYS = [
  'paper_grain',
  'wall_timber_a',
  'wall_iron_a',
  'floor_planks_a',
  'ceiling_a',
  'crate_wood_a',
  'water_dusk',
  'door_hatch_a',
  'decals_atlas',
  'decals_floor_atlas',
  'props_atlas',
  'guns_atlas',
  'flarecannon_atlas',
];
const KIN = [(w) => w, (w) => 'sky_' + w, (w) => 'sky_' + w + '_below', (w) => choirAtlasName(w)];
/** the paintings a level's file speaks of: every word in it that is a skin, a sky or a creature, and what every level wears */
export function paintingsOf(src, has) {
  const out = new Set(['light_' + src.id, ...ALWAYS]), // (the biggest is sent for first)
    seen = new Set();
  const read = (v) => {
    if (typeof v === 'string') seen.add(v);
    else if (v && typeof v === 'object') for (const k in v) read(v[k]);
  };
  read(src);
  for (const row of src.grid ?? []) for (const c of row) out.add(WALL_SKINS[c]).add(FLOOR_SKINS[c]?.tex); // (the plan: a letter is a skin)
  for (const w of seen) if (/^\w{2,24}$/.test(w)) for (const of of KIN) out.add(of(w));
  return [...out].filter(has);
}

export class Paintings {
  /**
   * `names` = every painting there is; `load(name, soon)` -> a promise of its picture; `make(name)` -> { value, fill(picture) }, the empty painting and
   * what to do when its picture comes; `read(picture)` -> what a level's light is asked for; `spare` = names the game can do without
   */
  constructor({ names, load, make, read, spare = [] }) {
    Object.assign(this, { load, make, read });
    this.names = new Set(names);
    this.spare = new Set(spare);
    this.pictures = new Map(); // name -> its picture (null: it never came, and the game goes on without it)
    this.trips = new Map(); // name -> the promise of it, while it is under way
    this.lost = new Set(); // needed, and it did not come
    this.made = new Map(); // name -> { value, fill }: what somebody asked for
    this.wants = new Map(); // level -> its names
    this.tex = {};
    for (const n of names) Object.defineProperty(this.tex, n, { enumerable: true, configurable: true, get: () => this.ask(n) });
  }
  /** somebody wants to wear it, now */
  ask(name) {
    if (name.startsWith('light_')) {
      // (13 MB a level once opened, so it is not kept: read again whenever its level is built)
      const open = () => this.read(this.pictures.get(name));
      return this.pictures.has(name) ? open() : { coming: this.fetch(name).then(() => (this.pictures.has(name) ? open() : new Promise(() => {}))) };
    }
    let m = this.made.get(name);
    if (!m) {
      this.made.set(name, (m = this.make(name)));
      if (this.pictures.get(name)) m.fill(this.pictures.get(name));
      else this.fetch(name);
      Object.defineProperty(this.tex, name, { value: m.value, enumerable: true, configurable: true }); // (from here on it is a plain word)
    }
    return m.value;
  }
  /** a picture on its way, once however often it is asked for */
  fetch(name, soon = true) {
    if (this.pictures.has(name)) return Promise.resolve();
    if (!this.trips.has(name)) {
      this.lost.delete(name);
      const done = (picture) => {
        this.trips.delete(name);
        this.pictures.set(name, picture);
        if (picture) this.made.get(name)?.fill(picture);
      };
      this.trips.set(
        name,
        this.load(name, soon).then(done, (e) => {
          console.warn(name + ' did not come:', e);
          if (this.spare.has(name)) return done(null);
          this.trips.delete(name);
          this.lost.add(name);
        }),
      );
    }
    return this.trips.get(name);
  }
  of(src) {
    if (!this.wants.has(src.id))
      this.wants.set(
        src.id,
        paintingsOf(src, (n) => this.names.has(n)),
      );
    return this.wants.get(src.id);
  }
  /** everything the level of this file wears, on its way; settles when it is all here or given up */
  want(src, soon = true) {
    return Promise.all(this.of(src).map((n) => this.fetch(n, soon)));
  }
  /** may the level be shown? What it wears by its file, and what anybody has asked for since */
  here(src) {
    return this.of(src).every((n) => this.pictures.has(n)) && [...this.made.keys()].every((n) => this.pictures.has(n));
  }
  /** how much of what it wears is here, 0 to 1 */
  share(src) {
    const all = [...new Set([...this.of(src), ...this.made.keys()])];
    return all.filter((n) => this.pictures.has(n)).length / all.length;
  }
  /** a painting the level cannot do without and that did not come: its name, or null */
  missing(src) {
    return [...this.of(src), ...this.made.keys()].find((n) => this.lost.has(n)) ?? null;
  }
  /** the rest, a level at a time in the order they are played, quietly */
  async rest(files) {
    for (const src of files) await this.want(src, false);
  }
  all() {
    return Promise.all([...this.names].map((n) => this.fetch(n)));
  }
}
