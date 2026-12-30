// THE GHOST OF YOUR BEST RUN (the owner, 2026-12-29: "how hard it would be to do a "ghost run" against your best runs?"). While a level is played, where she is, which
// way she looks, what she holds and whether she shoots is written down ten times a second. A finished run that beats the one kept (more points, or as many in less
// time) becomes the ghost of that level at that difficulty; play the level again from the Levels page and it runs with you (render/ghostview.js), and every
// key and door says how many seconds you are apart.
// It is a film, not the game played again: it touches nothing, nothing touches it, and a change to a monster cannot break it. A level that is built differently
// (`shapeOf`) has no ghost any more. Kept on this computer only. Pure: the shell hands over the storage; it only reads the world.
import { ALL_WEAPONS } from '../engine/defs.js';

export const EVERY = 6; // ticks between two notes: ten a second
const HZ = 60 / EVERY,
  VERSION = 1,
  LIST = 'hushfall.ghosts',
  KEY = 'hushfall.ghost.',
  /** all of them together may take this many letters of the browser's store (it holds about five million, and the saves must never go short) */
  ROOM = 1_200_000,
  LONGEST = 45 * 60 * HZ; // a run nobody will race
const FIRES = 1,
  SLIDES = 2,
  DUCKS = 4,
  FLIES = 8;

/** what a level is built like, as a short word: another floor or another door = another word. From the level's FILE: the map being played changes as walls open */
export function shapeOf(src) {
  if (!Array.isArray(src.grid)) throw new Error('not the file of a level');
  const text = JSON.stringify([src.grid, src.heights ?? null, (src.doors ?? []).map((d) => d.at)]);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// ---- the film as text: a note is five bytes (how far she came in x, y and z in centimetres, her facing, her weapon and what she does); a jump farther than a note
// can say is written out in full ----
const JUMP = -128;
export function pack(rows) {
  const out = [];
  let at = [0, 0, 0];
  rows.forEach(([x, y, z, yaw, gun, does], i) => {
    const to = [x, y, z].map((v) => Math.round(v * 100)),
      d = to.map((v, e) => v - at[e]);
    if (!i || d.some((v) => Math.abs(v) > 127)) {
      out.push(JUMP & 255);
      for (const v of to) {
        const c = Math.max(-32768, Math.min(32767, v)) & 65535;
        out.push(c >> 8, c & 255);
      }
    } else out.push(...d.map((v) => v & 255));
    at = to;
    const turn = ((yaw / (2 * Math.PI)) % 1) + 1;
    out.push(Math.round(turn * 256) & 255, ((gun & 15) << 4) | (does & 15));
  });
  let s = '';
  for (let i = 0; i < out.length; i += 4096) s += String.fromCharCode(...out.slice(i, i + 4096));
  return btoa(s);
}
export function unpack(text) {
  const s = atob(text),
    rows = [],
    int = (i, bits) => {
      const v = bits === 8 ? s.charCodeAt(i) : (s.charCodeAt(i) << 8) | s.charCodeAt(i + 1);
      return v >= 1 << (bits - 1) ? v - (1 << bits) : v;
    };
  let at = [0, 0, 0],
    i = 0;
  while (i < s.length) {
    if (int(i, 8) === JUMP) {
      at = [int(i + 1, 16), int(i + 3, 16), int(i + 5, 16)];
      i += 7;
    } else {
      at = at.map((v, e) => v + int(i + e, 8));
      i += 3;
    }
    if (i + 2 > s.length) throw new Error('a ghost that breaks off');
    const last = s.charCodeAt(i + 1);
    rows.push([at[0] / 100, at[1] / 100, at[2] / 100, (s.charCodeAt(i) / 256) * 2 * Math.PI, last >> 4, last & 15]);
    i += 2;
  }
  return rows;
}

/** the places where two runs are compared: the first time a key is taken, a weapon is found, a door that is no secret opens */
export function markOf(e) {
  if (e.type === 'pickup' && e.kind?.startsWith('key_')) return e.kind;
  if (e.type === 'weapon_pickup' && !e.kind?.startsWith('mod_')) return e.kind;
  if (e.type === 'door_open' && !e.secret && !e.cracked) return 'door' + e.cx + ',' + e.cz;
  return null;
}

/** writes a run down. `begin` at the first tick of a level, `rejoin` when a save made in this same run is loaded; anything else breaks the film */
export class GhostRecorder {
  constructor() {
    this.stop();
  }
  stop() {
    this.rows = null;
    this.marks = [];
  }
  begin(w) {
    this.stop();
    if (w.tick !== 0 || w.map.range || w.map.dev || w.map.training) return;
    this.rows = [];
    this.of = [w.mapId, w.difficulty, w.seed].join();
    this.acted = false;
    this.swing = -1;
    this.note(w);
  }
  /** back to an earlier moment of this run: what came after it did not happen */
  rejoin(w) {
    const n = Math.floor(w.tick / EVERY),
      then = this.rows?.[n],
      p = w.player,
      same = then && this.of === [w.mapId, w.difficulty, w.seed].join() && Math.hypot(then[0] - p.x, then[2] - p.z) < 1.5;
    if (!same) return this.stop();
    this.rows.length = n + 1;
    this.marks = this.marks.filter(([, t]) => t <= w.tick / 60);
  }
  /** after every tick; `events` = what happened in it. Returns the marks passed for the first time */
  tick(w, events = []) {
    if (!this.rows) return [];
    const swing = w.player.swingT ?? -1;
    if (w._fireTick === w.tick || (swing >= 0 && !(this.swing >= 0 && swing >= this.swing))) this.acted = true; // (a shot, or a swing that begins)
    this.swing = swing;
    if (w.tick % EVERY === 0) this.note(w);
    const fresh = [];
    for (const e of events) {
      const m = markOf(e);
      if (m && !this.marks.some(([k]) => k === m)) {
        this.marks.push([m, w.tick / 60]);
        fresh.push(m);
      }
    }
    return fresh;
  }
  note(w) {
    if (this.rows.length !== w.tick / EVERY || this.rows.length > LONGEST) return this.stop(); // (a tick went by unseen: this film has a hole)
    const p = w.player;
    this.rows.push([
      p.x,
      p.y ?? 0,
      p.z,
      p.yaw,
      Math.max(0, ALL_WEAPONS.indexOf(p.weapon)),
      (this.acted ? FIRES : 0) | (p.slide ? SLIDES : 0) | ((p.duck ?? 0) > 0.25 ? DUCKS : 0) | (p.air ? FLIES : 0),
    ]);
    this.acted = false;
  }
  /** the finished run as something to keep, or null */
  finish(w, score, src) {
    if (!this.rows || this.rows.length < 2 * HZ) return null;
    return {
      v: VERSION,
      map: w.mapId,
      diff: w.difficulty,
      shape: shapeOf(src),
      score,
      time: w.tick / 60,
      marks: this.marks.map(([k, t]) => [k, Math.round(t * 100) / 100]),
      n: this.rows.length,
      film: pack(this.rows),
    };
  }
}

/** is `a` the run to race from now on? More points; as many points in less time */
export const beats = (a, b) => !b || a.score > b.score || (a.score === b.score && a.time < b.time);

/** the ghosts of this computer, one for a level and a difficulty */
export class GhostShelf {
  constructor(storage) {
    this.s = storage;
  }
  list() {
    try {
      const l = JSON.parse(this.s.getItem(LIST) ?? '[]');
      return Array.isArray(l) ? l.filter((x) => typeof x?.id === 'string' && x.size > 0) : [];
    } catch {
      return [];
    }
  }
  /** the one to race on `map` (its file); one of a level that has been rebuilt, or that cannot be read, is thrown away */
  read(map, difficulty) {
    const id = map.id + '.' + difficulty;
    try {
      const g = JSON.parse(this.s.getItem(KEY + id) ?? 'null');
      if (!g) return null;
      if (g.v !== VERSION || g.shape !== shapeOf(map) || !(g.time > 0) || !Number.isFinite(g.score) || !Array.isArray(g.marks))
        throw new Error('not of this level');
      const rows = unpack(g.film);
      if (rows.length !== g.n) throw new Error('not whole');
      return { ...g, rows };
    } catch {
      this.drop(id);
      return null;
    }
  }
  drop(id) {
    try {
      this.s.removeItem(KEY + id);
      this.s.setItem(LIST, JSON.stringify(this.list().filter((x) => x.id !== id)));
    } catch {
      /* a store that cannot be written: there is nothing to drop from it either */
    }
  }
  /** keeps `g`; the ones longest untouched make room. false = the store would not have it (the saves come first) */
  write(g) {
    const id = g.map + '.' + g.diff,
      text = JSON.stringify(g),
      list = this.list().filter((x) => x.id !== id);
    if (text.length > ROOM) return false;
    while (list.reduce((n, x) => n + x.size, text.length) > ROOM) this.drop(list.shift().id);
    try {
      this.s.setItem(KEY + id, text);
      this.s.setItem(LIST, JSON.stringify([...list, { id, size: text.length }]));
      return true;
    } catch {
      this.drop(id);
      return false;
    }
  }
}

/** a film being shown: where she was `t` seconds into it, and the way she moved */
export class GhostRun {
  constructor(g) {
    this.g = g;
    this.rows = g.rows;
    this.far = [0]; // how far she had come: her steps are counted on it
    for (let i = 1; i < this.rows.length; i++) {
      const [a, b] = [this.rows[i - 1], this.rows[i]],
        d = Math.hypot(b[0] - a[0], b[2] - a[2]);
      this.far.push(this.far[i - 1] + (d > 3 || b[5] & FLIES ? 0 : d));
    }
    this.guns = [...new Set(this.rows.map((r) => ALL_WEAPONS[r[4]] ?? 'flare'))];
    this.when = new Map(g.marks);
  }
  at(t) {
    const { rows } = this,
      q = Math.max(0, Math.min(rows.length - 1.0001, t * HZ)),
      i = Math.floor(q),
      k = q - i,
      [a, b] = [rows[i], rows[i + 1]],
      leap = Math.hypot(b[0] - a[0], b[2] - a[2]) > 3, // (she was carried, or fell into another place: no gliding through walls)
      mix = (e) => (leap ? a[e] : a[e] + (b[e] - a[e]) * k),
      turn = Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3]));
    let since = 9; // seconds since she last did something with what she holds
    for (let j = i; j >= 0 && j > i - 12; j--)
      if (rows[j][5] & FIRES) {
        since = (q - j) / HZ;
        break;
      }
    const past = Math.max(0, i - 2),
      on = Math.min(rows.length - 1, i + 2);
    return {
      x: mix(0),
      y: mix(1),
      z: mix(2),
      yaw: a[3] + turn * k,
      gun: ALL_WEAPONS[a[4]] ?? 'flare',
      since,
      slide: !!(a[5] & SLIDES),
      duck: !!(a[5] & DUCKS),
      air: !!(a[5] & FLIES),
      speed: ((this.far[on] - this.far[past]) / Math.max(1, on - past)) * HZ,
      far: this.far[i] + (this.far[i + 1] - this.far[i]) * k,
      done: t >= this.g.time,
    };
  }
  /** seconds you are behind her at a mark (less than nothing = ahead), or null */
  gap(mark, t) {
    return this.when.has(mark) ? t - this.when.get(mark) : null;
  }
}

/** a gap in words */
export function gapLine(gap) {
  const s = Math.abs(gap);
  if (s < 0.5) return 'Level with your best run';
  return `${s < 60 ? s.toFixed(1) + ' s' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' s'} ${gap < 0 ? 'ahead of' : 'behind'} your best run`;
}
/** what the results page says about the race; `kept` = this run is the ghost now */
export function raceLine(old, mine, kept) {
  if (!mine) return null;
  if (!old) return kept ? 'This run is your ghost now: play the level again from the Levels page and it runs with you.' : null;
  return `${gapLine(mine.time - old.time)}. ${kept ? 'This run is the ghost to beat now.' : `Your ghost stays: ${old.score} points, you had ${mine.score}.`}`;
}

/**
 * the whole race, for the shell: `files` = the levels' FILES (levels.js), never the levels opened from them (the owner's first run with a ghost ended in an error
 * over that, 2026-12-29). Nothing in here may stop a game: whatever goes wrong, there is no ghost, and the console says why
 */
export class GhostRace {
  constructor(storage, files) {
    this.film = new GhostRecorder();
    this.shelf = new GhostShelf(storage);
    this.files = files;
    this.run = null; // the ghost that is out there
  }
  safely(what, instead) {
    try {
      return what();
    } catch (e) {
      console.error('the ghost:', e);
      this.film.stop();
      this.run = null;
      return instead;
    }
  }
  /** a level begins, or a save of it is loaded */
  begin(w) {
    this.run = null;
    this.safely(() => (w.tick === 0 ? this.film.begin(w) : this.film.rejoin(w)));
  }
  /** who runs with you: the film of your best run, or nobody */
  runs(w, on) {
    return this.safely(() => {
      if (!on || w.map.training || !this.files[w.mapId]) return null;
      const best = this.run ? null : this.shelf.read(this.files[w.mapId], w.difficulty);
      return (this.run ??= best && new GhostRun(best));
    }, null);
  }
  /** a tick later: what there is to say about how far apart you are */
  step(w, events, on) {
    return this.safely(() => {
      const gaps = this.film.tick(w, events).map((mark) => (on && this.run ? this.run.gap(mark, w.tick / 60) : null));
      return gaps.filter((x) => x !== null).map(gapLine);
    }, []);
  }
  /** the level is won: is this the run to race from now on? What the results page says about it */
  finish(w, score, on) {
    return this.safely(() => {
      const src = this.files[w.mapId],
        mine = w.map.range || !src ? null : this.film.finish(w, score, src);
      this.film.stop();
      if (!mine) return null;
      const old = this.run?.g ?? this.shelf.read(src, w.difficulty),
        kept = beats(mine, old) && this.shelf.write(mine);
      return on ? raceLine(old, mine, kept) : null;
    }, null);
  }
}
