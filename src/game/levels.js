// THE SHELF OF LEVELS. Reading a level (parsing its file and checking every rule a level must keep) takes about ten milliseconds, and all 68 of them took
// most of the time a stranger looked at an empty page. So a level is opened the first time somebody asks for it. That every level passes its checks is the
// tests' business, before the game ships; a player's browser checks the one it opens.
import { parseMap } from '../engine/mapformat.js';

/** `shelf[id]` = the level, opened now if it was closed; `files[id]` = its file, for whoever only wants a name, a time or its messages */
export class Levels {
  constructor(sources = []) {
    this.shelf = {};
    this.files = {};
    for (const src of sources) this.add(src);
  }
  add(src) {
    this.files[src.id] = src;
    const put = (value) => Object.defineProperty(this.shelf, src.id, { value, enumerable: true, configurable: true });
    Object.defineProperty(this.shelf, src.id, { enumerable: true, configurable: true, get: () => (put(parseMap(src)), this.shelf[src.id]) });
  }
}
