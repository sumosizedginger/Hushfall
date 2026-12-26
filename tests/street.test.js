// The houses along a street (src/render/street.js): what stands where, over the shipped level that has a town and over small ones drawn here
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { STREET, answeredBy, frontAt, roofsOf, streetPlan } from '../src/render/street.js';
import { WORKS } from '../src/render/quayworks.js';

const map = loadMapFile('maps/C1E1M05.json'),
  plan = streetPlan(map, WORKS.C1E1M05.town);

/** a map of letters: '#' wall, a digit = open ground that many metres up */
const drawn = (...rows) => ({
  w: rows[0].length,
  h: rows.length,
  cell: 2,
  ceiling: 4,
  kind: (x, z) => (rows[z]?.[x] === undefined || rows[z][x] === '#' ? 'wall' : 'outdoor'),
  floor: (x, z) => Number(rows[z][x]),
  ceilingAt: () => 4,
});
const faults = (list, m) => {
  const out = [];
  for (const h of list) {
    const half = h.w / 2;
    for (const c of h.cells) {
      const [wx, , wz] = frontAt(h, c.x, c.y, -0.5),
        [ox, , oz] = frontAt(h, c.x, c.y, 0.5),
        at = (x, z) => [Math.floor(x / m.cell), Math.floor(z / m.cell)];
      if (m.kind(...at(wx, wz)) !== 'wall') out.push('no wall behind it');
      if (m.kind(...at(ox, oz)) !== 'outdoor') out.push('no street before it');
      else if (Math.abs(m.floor(...at(ox, oz)) - c.y) > 1e-9) out.push('its foot is not on the ground');
    }
    for (const q of h.windows) {
      if (Math.abs(q.x) + q.w / 2 > half) out.push('a window past its corner');
      if (q.y + q.h / 2 > h.eave) out.push('a window over its eaves');
      if (h.door >= 0 && !q.up && Math.abs(q.x - h.cells[h.door].x) < 1.2) out.push('a window in its door');
    }
  }
  return out;
};

test('a town of houses: each on a wall with a street before it, its windows inside it, not one in its door', () => {
  assert.ok(plan.length > 40, `${plan.length} fronts`);
  assert.deepEqual(faults(plan, map), []);
  // the check sees a house that is not there
  assert.ok(faults([{ ...plan[0], at: [plan[0].at[0] + 6, plan[0].at[1]] }], map).length, 'moved three cells off its wall');
  const homes = plan.filter((h) => h.style === 'house');
  assert.ok(homes.filter((h) => h.door >= 0).length > homes.length * 0.8, 'and nearly every one has a door');
  assert.ok(new Set(homes.map((h) => h.windows.map((q) => q.kind[0]).join(''))).size > homes.length / 3, 'and hardly two the same');
});

test('no cell of wall belongs to two houses on the same side', () => {
  const seen = new Map();
  for (const h of plan)
    for (const c of h.cells) {
      const k = [...frontAt(h, c.x, 0, 0).map((v) => v.toFixed(1)), h.n.join()].join();
      assert.ok(!seen.has(k) || h.roof !== seen.get(k).roof, `two fronts at ${k}`);
      seen.set(k, h);
    }
});

test('a street that climbs is cut where it climbs too much for one house; a cell left alone stays a wall; one side only is one side only', () => {
  const m = drawn('000999', '######', '######'),
    row = { at: [0, 1, 5, 2], style: 'house', seed: 1 };
  assert.deepEqual(streetPlan(m, [row]).map((h) => [h.lo, h.hi]), [[0, 0], [9, 9]]); // prettier-ignore
  assert.deepEqual(streetPlan(m, [{ ...row, bare: [[1, 0]] }]).map((h) => h.cells.length), [1, 1, 3]); // prettier-ignore
  assert.equal(streetPlan(m, [{ ...row, faces: ['s'] }]).length, 0);
  assert.deepEqual(streetPlan(m, [row]), streetPlan(m, [row]), 'the same every time');
});

test('a lamp that burns is answered by the glass nearest to it: three panes at most, none of them twice, and none from the other end of the town', () => {
  const lamps = map.hill.lamps,
    rows = answeredBy(plan, lamps),
    all = rows.flat();
  assert.equal(new Set(all.map((g) => g.q)).size, all.length);
  assert.ok(rows.every((r) => r.length <= 3));
  assert.ok(rows.filter((r) => r.length).length >= 5, `${rows.filter((r) => r.length).length} of ${lamps.length} lamps stand by a house`);
  rows.forEach((r, i) => r.forEach((g) => assert.ok(Math.hypot(g.p[0] - lamps[i][0], g.p[2] - lamps[i][2]) < STREET.near)));
});

test('every house has a roof that covers it, and a churchyard wall has none', () => {
  const roofs = roofsOf(plan),
    under = plan.filter((h) => h.style !== 'yard' && h.roof && h.deep > 0);
  assert.equal(roofs.length, under.length);
  under.forEach((h, i) => {
    const [x0, z0, x1, z1] = roofs[i].box,
      [x, , z] = frontAt(h, 0, 0, -0.5);
    assert.ok(x > x0 && x < x1 && z > z0 && z < z1 && Math.abs(roofs[i].y - h.eave) < 1e-9);
  });
});
