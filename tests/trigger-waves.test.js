// No two waves on one gate and a clock (outside review 2026-11-27, C2M17): two spawning triggers each waiting for "key:brass" plus a time, with no
// place to stand, both fired in one step when the key came late (five Gaunts at once, from two corners). A wave that waits for a key fires where
// the player crosses (`enter`), so two of them can never land together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const DIR = new URL('../maps/', import.meta.url);

test('no two spawning triggers share the same gate and differ only by a clock', () => {
  const bad = [];
  for (const f of readdirSync(DIR).filter((n) => /^C\d.*\.json$/.test(n))) {
    const m = JSON.parse(readFileSync(new URL(f, DIR), 'utf8'));
    const byGate = {};
    for (const t of m.triggers ?? []) {
      const when = Array.isArray(t.when) ? t.when.map(String) : [String(t.when)];
      if (!when.some((q) => q.startsWith('time:')) || when.includes('enter')) continue;
      if (!(t.do ?? []).some((a) => a.spawn)) continue;
      const gate = when.filter((q) => !q.startsWith('time:')).sort().join('+');
      if (!gate) continue; // a pure clock (time:90) is its own beat
      (byGate[gate] ??= []).push(t.id);
    }
    for (const [gate, ids] of Object.entries(byGate)) if (ids.length > 1) bad.push(`${f} [${gate}] ${ids.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});
