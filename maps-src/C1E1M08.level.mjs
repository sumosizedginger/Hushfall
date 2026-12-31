// C1E1M08 BELL TOWER OF ST. ORRIN (version 6, 2026-12-30, design/LEVEL_8_DESIGN.md): the end of Port Marrow. One deep well with a stair round it. He hangs asleep over
// the floor you walk in on; six bells on the stair sing for him (src/engine/choir.js). You climb all the way round him, cut him down, and jump after him.
// Route: yard -> passage -> the ringing floor -> south, west, north, east flight (0 to 12 m) -> the root -> the leap -> him -> the crypt door.
// Heights in half metres.
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(56, 58),
  X = [],
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] });

// ================================================================ the ground
const each = ([a, b, c, d], f) => {
  for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) f(x, z);
};
const H = {},
  put = (x, z, h, roof, skin) => {
    L.rect([x, z, x, z], skin);
    L.height([x, z, x, z], h);
    L.ceiling([x, z, x, z], roof);
    H[x + ',' + z] = h;
  };
const climb = (a, b, t) => Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
L.rect([10, 3, 44, 37], 'T');
each([20, 13, 34, 27], (x, z) => put(x, z, 0, 24, 'f')); // the well
const step = (x, z, h, skin) => put(x, z, h, h / 2 + 5.5, skin);
each([15, 29, 39, 32], (x, z) => step(x, z, x > 32 ? 0 : climb(0, 6, (32 - x) / 13), 'f')); // south, going west
each([15, 13, 18, 28], (x, z) => step(x, z, climb(6, 12, (28 - z) / 15), '.')); // west, going north
each([15, 8, 18, 12], (x, z) => step(x, z, 12, 't'));
each([19, 8, 39, 11], (x, z) => step(x, z, climb(12, 18, (x - 19) / 17), 'o')); // north, going east
each([36, 12, 39, 27], (x, z) => step(x, z, climb(18, 24, (z - 12) / 11), 'g')); // east, going south
// THE BELLS stand right at the edge, in the arches: from the floor they are in sight and in reach of a shot, and their song falls in. Down the stair from each one the
// stone of the arch is left out, or it could not sing along its own flight
const BELLS = [[22, 28, 'south'], [19, 18, 'west'], [24, 12, 'north'], [32, 12, 'north'], [35, 18, 'east'], [35, 23, 'east']], // prettier-ignore
  GAPS = ['23,28', '19,20', '23,12', '31,12', '35,16', '35,20'];
// arches between the stair and the well: three cells open, one of stone, and no railing
const arch = (x, z, h) => put(x, z, h, h / 2 + 4.5, 'f');
for (let x = 20; x <= 34; x++)
  for (const [z, from] of [[28, 29], [12, 11]]) if (x % 4 !== 3 || GAPS.includes(x + ',' + z)) arch(x, z, H[x + ',' + from]); // prettier-ignore
for (let z = 13; z <= 27; z++)
  for (const [x, from] of [[19, 18], [35, 36]]) if (z % 4 !== 0 || GAPS.includes(x + ',' + z)) arch(x, z, H[from + ',' + z]); // prettier-ignore
// stone to stand behind, on every flight
for (const [x, z, skin] of [[28, 31, 'T'], [25, 30, 'T'], [16, 24, 'P'], [17, 20, 'P'], [21, 10, 'R'], [27, 10, 'R'], [34, 9, 'R'], [38, 14, 'W'], [37, 19, 'W']]) L.rect([x, z, x, z], skin); // prettier-ignore
// each flight its own walls: the parish's stone, the ringers' plaster, what the Vael grew, the boards of the bell frame (src/render/works_tower.js)
for (const [r, skin] of [
  [[14, 8, 14, 28], 'P'],
  [[19, 13, 19, 27], 'P'],
  [[15, 7, 39, 7], 'R'],
  [[20, 12, 34, 12], 'R'],
  [[40, 8, 40, 27], 'W'],
  [[36, 28, 39, 28], 'W'],
])
  // prettier-ignore
  each(r, (x, z) => L.g[z][x] === 'T' && L.rect([x, z, x, z], skin));
// three places off the way (src/render/towerrooms.js). A cupboard at the foot of the stair; the room of the ringers behind the corner at the top of the west flight; and the
// stump of a pier out in the well, five metres high: from the west flight one can leap to it, and from nowhere else
each([41, 30, 42, 31], (x, z) => put(x, z, 0, 3.2, 't'));
L.secretPanel(40, 31);
each([11, 8, 13, 9], (x, z) => put(x, z, 12, 9.2, '.'));
L.secretPanel(14, 9);
put(22, 15, 10, 24, 'f');

// the yard, and the way in
L.room([16, 40, 44, 54], { floor: ':', wall: 'B' });
each([37, 33, 38, 39], (x, z) => put(x, z, 0, 4, 'f'));

// ================================================================ who is here
const FLIGHTS = { south: [[15, 28, 32, 32]], west: [[15, 13, 19, 27]], north: [[15, 8, 34, 12]], east: [[35, 8, 39, 27]] }; // prettier-ignore
for (const [x, z] of BELLS) man('bellnode', x, z);
X.push({ type: 'enemy', kind: 'cantor', at: [27, 20], group: 'cantor', facing: 'south', summons: [[21, 14], [33, 14], [21, 26], [33, 26]] }); // prettier-ignore
const on = (flight, list) => list.forEach(([hatch, x, z, n = 1, more = {}]) => pod(hatch, x, z, n, { waits: flight, ...more }));

// THE YARD
man('tollbearer', 27, 46, { job: 'scrub', facing: 'north' });
man('tollbearer', 35, 45, { job: 'haul', facing: 'west' });
pod('tollbearer', 33, 48);
pod('gaunt', 25, 49, 2);
pod('tollbearer', 39, 44, 2);
prop('barrel', 33, 45, { volatile: true });
prop('barrel', 40, 43, { volatile: true });
prop('crate', 20, 52, { supply: true });
prop('crate', 42, 52, { supply: true });
prop('solid', 16, 53, { body: [[33.2, 106.6, 34, 107.4]] }); // the dead tree
pick('health_small', 18, 42);

// the six old bells (works_tower.js): each cell has the part of them that stands in it
const OLD = [0, 1, 2, 3, 4, 5].map((i) => [36.8 + i * 3.2, 0.74 - i * 0.05]);
for (let x = 17; x <= 27; x++)
  for (const z of [40, 41]) {
    const body = OLD.map(([m, r]) => [Math.max(x * 2, m - r), Math.max(z * 2, 82.6 - r), Math.min(x * 2 + 2, m + r), Math.min(z * 2 + 2, 82.6 + r)]);
    const here = body.filter((q) => q[2] - q[0] > 0.12 && q[3] - q[1] > 0.12).map((q) => q.map((v) => +v.toFixed(2)));
    if (here.length) prop('solid', x, z, { body: here });
  }

// SOUTH FLIGHT: get behind stone
pod('gaunt', 30, 30, 2);
pod('tollbearer', 24, 32);
on('south', [['tollbearer', 27, 29], ['tollbearer', 22, 31, 2], ['gaunt', 19, 30, 2], ['tollbearer', 17, 31]]); // prettier-ignore
prop('barrel', 24, 30, { volatile: true });
pick('health_small', 23, 30);
prop('crate', 16, 32, { supply: true });

// WEST FLIGHT: hit it as it rears up
pod('bellhand', 16, 18);
pod('tollbearer', 18, 25);
on('west', [['bellhand', 15, 20], ['gaunt', 17, 22, 2], ['tollbearer', 16, 15, 2], ['bellhand', 15, 26]]); // prettier-ignore
// (what heals lies ON the way, in the quiet between two fights: against the wall nobody saw it, no robot ever took one)
pick('health_large', 16, 19);
pick('armor_vest', 17, 11);

// NORTH FLIGHT: the same, while a Sexton puts back what you put down
pod('tollbearer', 20, 11, 2);
pod('sexton', 34, 11);
pod('tollbearer', 27, 8);
on('north', [['tollbearer', 26, 9, 2], ['bellhand', 33, 10], ['gaunt', 22, 10, 2], ['tollbearer', 30, 9]]); // prettier-ignore
pick('health_large', 24, 9);
prop('crate', 15, 8, { supply: true });
pick('armor_vest', 32, 9);

// EAST FLIGHT: two bells out of step, beside the drop, and one who charges

pod('wardengraft', 38, 11);
pod('gaunt', 39, 17);
on('east', [['tollbearer', 37, 21, 2], ['gaunt', 39, 22, 2], ['bellhand', 38, 25]]); // prettier-ignore
pick('health_large', 36, 10); // the corner before the last flight, and half way up it: two bells hang there
pick('health_large', 38, 18);
pick('health_large', 38, 27);
prop('crate', 39, 26, { supply: true });

// THE RINGING FLOOR: one of them still scrubs it, under him
man('tollbearer', 25, 22, { job: 'scrub', facing: 'east' });
// bound in iron, all round the floor, from the moment you walk in: his own. He tears them open as he fights (the owner: "add a few more mobs to chase you around as you
// fight him, those flushed me out more than anything"). Two sides each time, so that no stone is safe from both
const his = (waits, list) => list.forEach(([hatch, x, z, n]) => pod(hatch, x, z, n, { iron: true, waits }));
his('landed', [['gaunt', 20, 17, 2], ['tollbearer', 34, 21, 1]]); // prettier-ignore
his('hurt', [['tollbearer', 24, 13, 2], ['gaunt', 29, 27, 1]]); // prettier-ignore
his('dying', [['bellhand', 34, 25, 1], ['tollbearer', 20, 25, 1], ['gaunt', 31, 14, 1]]); // prettier-ignore
for (const [x, z] of [[20, 13], [34, 13], [20, 27], [34, 23]]) pick('health_large', x, z); // prettier-ignore
for (const [x, z] of [[21, 18], [33, 23]]) prop('barrel', x, z, { volatile: true }); // prettier-ignore
pick('armor_vest', 27, 26);
for (const [x, z] of [[27, 13], [20, 20], [34, 18]]) prop('crate', x, z, { supply: true }); // prettier-ignore

prop('lamppost', 35, 42);
for (const [x, z] of [[38, 38], [39, 34], [37, 30], [16, 22], [39, 17], [33, 32], [15, 29], [15, 12], [19, 8], [39, 8], [39, 27], [20, 23], [34, 16]]) if (L.g[z][x] !== 'T') prop('lantern', x, z, { tint: 'warm' }); // prettier-ignore

// THE CUPBOARD: Warden Calder's, and cold. What is in it hurts a bell twice as much
pick('ld_rime_flare', 41, 30);
pick('ld_rime_flare', 42, 30);
// THE RINGERS' ROOM: pull the one rope that still hangs low
X.push({ type: 'switch', id: 'old-rope', at: [17, 8], wall: 'north', once: true, do: [{ open: [14, 9] }] });
prop('table', 12, 9);
prop('lantern', 13, 8, { tint: 'warm' });
prop('crate', 11, 9, { supply: true });
pick('armor_vest', 11, 8);
pick('health_large', 13, 9);
// THE STUMP: a lamp, a vest and what was in a pocket
pick('armor_vest', 22, 15);

X.push({ type: 'exit', at: [30, 13], locked: true, dest: 'next' });
X.push({ type: 'switch', id: 'root', at: [37, 27], wall: 'south', once: true, do: [{ shake: 1 }, { objective: 'He is falling. Jump down after him' }] });

const BANDS = [[24, 17], [30, 17], [24, 24], [30, 24]]; // prettier-ignore
const MAP = {
  id: 'C1E1M08',
  name: 'Bell Tower of St. Orrin',
  version: 7,
  smash: true,
  edges: true,
  leaps: true,
  bell: { first: [33, 48] },
  choir: {
    group: 'cantor',
    hang: 11.5,
    cut: 'root',
    bands: BANDS.map((_, i) => 'band' + (i + 1)),
    calls: [{ waits: 'landed', broken: 2, life: 1, secs: 0 }, { waits: 'hurt', broken: 4, life: 0.65, secs: 20 }, { waits: 'dying', broken: 6, life: 0.35, secs: 20 }], // prettier-ignore
    flights: FLIGHTS,
    bells: BELLS.map(([x, z, flight]) => ({ at: [x, z], flight })),
  },
  sectors: BANDS.map((c, i) => ({ id: 'band' + (i + 1), cells: [c], low: 0, high: 3, speed: 12, start: 'low' })),
  ceilingHeight: 5.5,
  par: { time: 700 },
  atmosphere: { fog: '#1a1428', fogDensity: 0.01, sky: 'night', look: 'moon' },
  entryLoadout: {
    hp: 100,
    armor: 0,
    ammo: { flare: 14, shell: 18, rivet: 75, cell: 20, bolt: 5, round: 45 },
    weapons: ['flare', 'scattergun', 'rivet', 'harpoon', 'boathook', 'arc', 'carbine', 'marlinspike', 'mallet'],
  },
  intro: { title: 'BELL TOWER OF ST. ORRIN', lines: ['The bell has rung for three days.', 'Nobody is pulling the rope.'] },
  outro: 'Port Marrow is quiet. The signal is not.',
  objective: 'Into the tower, by the door in the corner',
  peak: 3.5,
  // the bell of Marrow Quay, over the roofs in the west: the same one, and it calls here too
  targets: [{ id: 'bell', at: [-12.7, 19.5], y: 18, r: 2.4 }],
  // the seventh bell, the ringers' small one: they took the six down and left it on its rope, over the north flight
  bones: [
    { id: 'bell', look: 'bell', at: [54, 11.1, 19], long: 1.2 },
    { id: 'clapper', look: 'clapper', at: [33, 8.2, 43], long: 1 }, // the tongue of the great bell, over the west flight
    { id: 'spokes', look: 'spokes', at: [76.2, 15.6, 44], long: 1.6 }, // and the wheel its rope went round, over the east
  ],
  ...L.layers(),
  secrets: [
    { id: 'cupboard', panel: [40, 31], cells: [[41, 31], [42, 31], [41, 30], [42, 30]], open: 'shoot', look: 'cold', hand: 'break the ice', tease: 'Frost crept out under a door by the stair.' },
    { id: 'ringers', panel: [14, 9], cells: [[13, 9], [12, 9], [11, 9], [13, 8], [12, 8], [11, 8]], open: 'switch', look: 'ringers', says: 'No handle. A rope runs from it along the wall.', tease: 'One old rope still hung low enough to pull.' },
    { id: 'stump', place: true, cells: [[22, 15]], tease: 'A lamp burned on a broken pier, out in the well.' },
  ], // prettier-ignore
  messages: [
    { id: 'start', at: [30, 51], radius: 3, speaker: 'SIGNAL HOUSE', text: 'That is the one that has rung for three days, Calder. Nobody I know is pulling the rope.' },
    { id: 'floor', at: [31, 25], radius: 2.5, speaker: 'INES', text: 'It is asleep. Shut, up there. All those bells are tied to it. The stair goes round.' },
    { id: 'song', at: [29, 30], radius: 2.5, speaker: 'INES', text: 'That bell sings along the stair. Stone stops it. Or hit it hard as it rears up.' },
    { id: 'top', at: [37, 24], radius: 2.5, speaker: 'INES', text: 'The root it hangs by. Every bell I left standing will sing with it.' },
    { id: 'calder', at: [41, 30], radius: 1.5, speaker: 'WARDEN CALDER', text: 'Rime in the flare gun. Keep the bells cold and they crack like cups. I took down six. They hung six more.' },
    { id: 'names', at: [12, 8], radius: 1.6, speaker: 'GUILD OF RINGERS', text: 'Six names in gold paint. The last one is scratched out, and under it, small: "He would not stop."' },
    { id: 'quiet', at: [0, 0], radius: 0.1, speaker: 'SIGNAL HOUSE', text: 'The tower has stopped, Calder. So why can I still hear a bell?' },
  ], // prettier-ignore
  triggers: [
    { id: 'in', when: 'enter', at: [31, 25], radius: 3, do: [{ objective: 'Up the stair, all the way round him' }] },
    { id: 'dead', when: 'dead:cantor', do: [{ silence: true }, { exit: { set: 'unlock' } }, { objective: 'The door in the wall is open' }, { shake: 2 }] },
    { id: 'said', when: ['enter', 'dead:cantor'], at: [30, 14], radius: 2.4, do: [{ message: 'quiet' }] },
  ],
  quality: { enemies: [10, 90], botSeconds: [90, 720], mechanics: ['heights', 'switches', 'triggers'], skins: 6 },
};
MAP.entities = [{ type: 'player', at: [30, 51], facing: 'north' }, ...X];
// (no ammunition boxes: where the dead leave ammunition the compiler throws them away)
MAP.drops = { scale: 1.5, hard: 1.7 };

const yard = [[30, 47], [36, 45], [38, 41, 0], [38, 35, 0], [36, 31, 0]], // prettier-ignore
  floor = [[33, 27, 0], [31, 25], [33, 27, 0]], // prettier-ignore
  south = [[31, 30], [27, 30], [24, 31], [20, 31], [17, 30]], // prettier-ignore
  west = [[17, 26], [18, 22], [16, 19], [16, 14], [17, 11]], // prettier-ignore
  north = [[20, 9], [24, 9], [29, 9], [32, 9], [36, 10]], // prettier-ignore
  east = [[37, 13], [38, 18], [38, 22], [37, 26]], // prettier-ignore
  him = [{ op: 'switch', id: 'root' }, [36, 25, 0], [33, 22, 0], { op: 'killboss', fallback: true }, [30, 14, 0], [30, 13, 0]];
// (the stump is a leap, which no robot can do: tests/tower-places.test.js does it)
const cold = [[38, 31, 0], { op: 'crack', at: [40, 31], from: [38, 31] }, [41, 31, 0], [42, 30, 0], [38, 31, 0]], // prettier-ignore
  ringers = [[17, 9], { op: 'switch', id: 'old-rope' }, [15, 9, 0], [13, 9, 0], [12, 8, 0], [11, 8, 0], [12, 8, 0], [13, 9, 0], [16, 9, 0]]; // prettier-ignore
export const waypoints = {
  main: [...yard, ...floor, ...south, ...west, ...north, ...east, ...him],
  secret: [...yard, ...cold, ...south, ...west, ...ringers, ...north, ...east, ...him],
};

export default MAP;
