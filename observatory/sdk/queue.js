// PROJECT OBSERVATORY: the local bounded queue. The storage behind it is injected: IndexedDB in the browser (an adapter the game's hook provides),
// memory in tests. Bounded in BYTES and in COUNT; when full, the OLDEST entry goes (new play is worth more than stale play); a storage error never
// reaches the game. An entry: { id, header, payload: Uint8Array, attempts, queuedAt }.

export class Queue {
  /** @param {{ load(): Promise<any[]>, save(entries: any[]): Promise<void> }} storage */
  constructor(storage, { maxBytes = 5 * 1024 * 1024, maxEntries = 200 } = {}) {
    this.storage = storage;
    this.maxBytes = maxBytes;
    this.maxEntries = maxEntries;
    this.entries = [];
    this.loaded = null;
  }
  async init() {
    this.loaded ??= (async () => {
      try {
        this.entries = (await this.storage.load()) || [];
      } catch {
        this.entries = []; // an unreadable queue is an empty queue, never an error in play
      }
    })();
    return this.loaded;
  }
  bytes() {
    return this.entries.reduce((n, e) => n + (e.payload?.length || 0), 0);
  }
  async persist() {
    try {
      await this.storage.save(this.entries);
    } catch {
      // storage full or blocked: drop the oldest half and try once more, then give up silently
      this.entries = this.entries.slice(Math.ceil(this.entries.length / 2));
      try {
        await this.storage.save(this.entries);
      } catch {
        /* nothing more to do: telemetry is optional */
      }
    }
  }
  /** returns false when the entry alone is larger than the whole budget */
  async push(entry) {
    await this.init();
    if ((entry.payload?.length || 0) > this.maxBytes) return false;
    this.entries.push({ attempts: 0, queuedAt: Date.now(), ...entry });
    while (this.entries.length > this.maxEntries || this.bytes() > this.maxBytes) this.entries.shift();
    await this.persist();
    return true;
  }
  async peek() {
    await this.init();
    return this.entries[0] || null;
  }
  async remove(id) {
    await this.init();
    this.entries = this.entries.filter((e) => e.id !== id);
    await this.persist();
  }
  async bump(id) {
    await this.init();
    const e = this.entries.find((x) => x.id === id);
    if (e) e.attempts++;
    await this.persist();
  }
  async clear() {
    await this.init();
    this.entries = [];
    await this.persist();
  }
  get size() {
    return this.entries.length;
  }
}

/** an in-memory storage for tests and for browsers with no IndexedDB */
export const memoryStorage = () => {
  let held = [];
  return { load: async () => held.map((e) => ({ ...e })), save: async (e) => void (held = e.map((x) => ({ ...x }))) };
};
