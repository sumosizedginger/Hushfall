// C1E1M03 FISHMARKET ROWS (version 4, 2026-12-25, design/LEVEL_3_DESIGN.md): a fish market is a machine that moves bodies from the sea to a buyer. The Vael kept the
// machine and changed the fish. Five words over five doors: LANDED, GUTTED, SMOKED, WEIGHED, SOLD.
// Route: the landing yard -> the net bank -> up on the gutting deck -> the roof of the ice house (the hoist of the hall's shutter) -> down off it into the ice yard -> the
//        quay -> the smokehouse (brass key) -> out by its back door into the lane, under the second net -> across the gutter, with the sluice in your hand -> the scales -> the
//        auction hall (iron key) -> the door that says SOLD, when the hand of the clock has fallen. Hoist and key go in either order: two rings that meet at the gutter.
// The machine is `market` (src/engine/market.js): nets hold, the sluice sweeps, the fish move, the clock rings; the ice breaks. In metres, but the doors.
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(72, 52),
  X = [], // the things that carry more than a letter can say
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] }),
  wall = (skin, ...cells) => cells.forEach((r) => L.rect(r.length === 2 ? [...r, ...r] : r, skin)),
  high = (h, ...rects) => rects.forEach((r) => L.height(r.length === 2 ? [...r, ...r] : r, h)),
  G = 1; // the ground lies half a metre up, so that the gutter can lie half a metre lower

// ---- LANDED: the yard she falls into, and the arch out of it ----
L.room([3, 21, 9, 29], { floor: 's', wall: 'B', height: G });
L.rect([10, 23, 10, 27], 's');
high(G, [10, 23, 10, 27]);
wall('B', [3, 21, 4, 21], [3, 29, 4, 29], [3, 22], [3, 28]);

// ---- THE ROWS: two banks, and the great gutter between them ----
L.room([11, 12, 29, 36], { floor: ':', wall: 'B', height: G });
L.room([33, 12, 48, 36], { floor: ':', wall: 'B', height: G });
L.rect([30, 12, 32, 36], 'm');
high(0, [30, 12, 32, 36]);

// ---- GUTTED: the deck along the north side, 2 m over the rows, a stair at each end of the fish's road ----
L.room([11, 7, 48, 11], { floor: 'p', wall: 'B', height: 5 });
L.stairs([12, 12, 13, 15], 'z', 4, 1);
L.stairs([38, 12, 39, 15], 'z', 4, 1); // (not at the far end: whoever comes up here still walks the deck, and sees him shoot at the fish)

// ---- behind the deck: where the fish come from (a hole in the wall, and one walks in against them), and a shop whose shutter stopped halfway ----
L.room([7, 7, 9, 11], { floor: 'f', wall: 'B', height: 5 });
L.rect([10, 9, 10, 9], 'f');
high(5, [10, 9]);
L.ceiling([7, 7, 10, 11], 6.4);
L.room([37, 4, 39, 5], { floor: '.', wall: 'B', height: 5 });
L.ceiling([37, 4, 39, 5], 5.4);
L.secretPanel(38, 6);
L.ceiling([38, 6, 38, 6], 5.4);
high(5, [38, 6]);

// ---- the ice house: the hoist on its landing, the way up behind it, its roof ----
L.room([49, 4, 56, 11], { floor: 's', wall: 'B', height: 11 });
L.rect([49, 12, 56, 13], ':');
high(G, [49, 12, 56, 13]);
high(5, [49, 7, 49, 11]);
wall('B', [49, 9]); // (the wall the fish go into)
[[49, 6], [49, 5], [49, 4], [50, 4], [51, 4]].forEach((c, i) => high(6 + i, c)); // prettier-ignore

// ---- SMOKED: the smokehouse ----
L.room([12, 38, 25, 44], { floor: 'f', wall: 'W', height: G });
L.door(22, 37);
L.door(26, 40);
L.door(15, 37, { remote: true }); // the back door: the key opens it, and nothing else
L.ceiling([12, 38, 25, 44], 4.5);
wall('W', [12, 38, 13, 38], [12, 39], [25, 38], [25, 44]);

// ---- the quay, the gutter's mouth, the harbour ----
L.room([27, 38, 46, 41], { floor: 'p', wall: 'B', height: G });
L.rect([0, 46, 71, 51], '~'); // (out to the end of the map: open sea, and no fence across it)
L.rect([27, 42, 48, 45], '~');
L.rect([30, 37, 32, 43], 'm');
L.rect([42, 37, 45, 37], 'p');
high(0, [30, 37, 32, 43]);
high(G, [42, 37, 45, 37], [22, 37], [26, 40], [15, 37]);
L.fx([30, 12, 32, 43], 'w');

// ---- the drain: where the sea leaves what it takes, you as well ----
L.rect([33, 42, 37, 45], 'B');
L.rect([34, 43, 36, 43], 'n');
L.secretPanel(33, 43);
high(0, [33, 43, 34, 43]);
high(1, [35, 43, 36, 43]);

// ---- WEIGHED and SOLD: the scales, the auction hall ----
L.room([51, 15, 66, 33], { floor: 't', wall: 'T', height: G });
L.ceiling([51, 15, 66, 33], 11);
L.rect([51, 22, 53, 26], 'T');
L.rect([51, 23, 52, 25], 't');
L.ceiling([51, 23, 52, 25], 5);
high(2, [51, 23, 51, 25]);
high(G, [52, 23, 52, 25]);
L.door(50, 23, { remote: true });
L.door(53, 25, { key: 'brass' });
L.rect([49, 14, 49, 36], ':');
high(G, [49, 14, 49, 36]);
high(2, [46, 18, 49, 29]); // the step in front of the hall
for (let i = 0; i < 3; i++) high(4 - i, [54, 15 + i, 63, 15 + i], [54, 33 - i, 63, 33 - i]); // the buyers' steps
[[64, 15], [65, 15], [66, 15]].forEach((c, i) => high(5 + i, c)); // prettier-ignore
high(8, [65, 16, 66, 18]); // the auctioneer's box
[[64, 33], [65, 33], [66, 33]].forEach((c, i) => high(5 + i, c)); // prettier-ignore
high(8, [65, 30, 66, 32]); // and his clerk's, over against it: as high as he is
high(2, [62, 22, 65, 26]);
high(3, [63, 23, 64, 25]); // the block
L.door(67, 24, { key: 'iron' });
L.rect([68, 24, 69, 24], 's');
high(G, [68, 24, 69, 24]);
wall('T', [57, 21], [57, 27], [62, 19], [62, 29], [51, 15], [51, 33]);

// ---- the houses that break the banks up; corners taken ----
wall('B', [17, 29, 20, 32], [38, 29, 42, 33], [11, 12, 11, 19], [11, 33, 12, 36], [13, 35, 13, 36], [46, 33, 49, 36]);
L.rect([39, 30, 41, 32], 'n');
high(G, [39, 30, 41, 32]);
L.secretPanel(40, 29);
// (the edge of the world is wall or water)
for (let z = 0; z < 52; z++) for (const x of [0, 1, 2, 70, 71]) if (L.g[z][x] !== '~') L.g[z][x] = '#';

// ---- things ----
L.put(5, 25, '@');
const free = (x, z) => L.ob[z][x] === '.' && ':s'.includes(L.g[z][x]) && L.ht[z][x] === 1;
for (const [z, xs] of [[17, [15, 19, 23, 27]], [20, [13, 17, 21, 25]], [22, [15, 19, 23]], [28, [14, 18, 22, 26]], [31, [16, 24]]]) // prettier-ignore
  for (const x of xs) L.putAll('A', [[x, z], [x + 1, z]].filter(([a, b]) => free(a, b))); // prettier-ignore
for (const [x, z] of [[12, 22], [12, 28], [28, 22], [28, 28], [34, 22], [34, 28], [48, 20], [48, 28], [25, 35], [55, 5], [46, 15], [30, 7], [20, 7], [41, 7], [33, 38], [45, 39]]) prop('lamppost', x, z); // prettier-ignore
prop('crate2', 8, 22);
prop('barrel', 8, 28);
// the ice yard: stacks taller than you, in aisles that run north to south. In two of them somebody was put away alive
const ALIVE = ['40,17', '44,19'];
for (const [x, z] of [
  [36, 14],
  [36, 15],
  [36, 18],
  [36, 19],
  [36, 21],
  [40, 13],
  [40, 16],
  [40, 17],
  [40, 20],
  [40, 21],
  [44, 14],
  [44, 15],
  [44, 18],
  [44, 19],
  [36, 28],
  [36, 29],
  [36, 32],
  [36, 33],
  [44, 28],
  [44, 29],
  [44, 32],
  [52, 6],
  [54, 9],
])
  // prettier-ignore
  prop('ice', x, z, ALIVE.includes(x + ',' + z) ? { iced: 'tollbearer' } : {});
// fish boxes on the deck, a shoulder high wall of them at a time
for (const [x, z] of [[31, 7], [35, 11], [40, 7], [45, 11]]) prop('fishbox', x, z); // prettier-ignore
// the posts of the two nets (their booms and what hangs on them: `market.nets`)
for (const [x, z] of [[20.1, 23.5], [24.9, 23.5], [16.4, 34.5], [20, 34.5]]) prop('mast', x, z); // prettier-ignore
// the one the weight of the sluice hangs on, at the crossing, and the one that carries its wire
for (const [x, z] of [[33.1, 24], [33.1, 18]]) prop('mast', x, z); // prettier-ignore

// LANDED: one shakes at the first ring, in plain sight, over the lane
pod('tollbearer', 18, 26);
// the net bank: a gang on one rope, right under a net
for (const x of [21, 22, 23, 24]) man('tollbearer', x, 24, { job: 'haul' });
man('gaunt', 20, 27, { job: 'scrub' });
man('bellhand', 27, 25, { job: 'count' });
for (const [k, x, z, n] of [['tollbearer', 17, 18], ['gaunt', 21, 23, 2], ['tollbearer', 26, 22], ['bellhand', 27, 20], ['tollbearer', 15, 30], ['gaunt', 24, 29, 2], ['tollbearer', 22, 34, 2]]) pod(k, x, z, n ?? 1); // prettier-ignore
// GUTTED
for (const [x, z] of [[25, 8], [31, 10], [38, 8]]) man('bellhand', x, z, { job: 'count' }); // prettier-ignore
for (const [k, x, z] of [['gaunt', 23, 8], ['tollbearer', 33, 7], ['gaunt', 42, 8]]) pod(k, x, z); // prettier-ignore
pick('health_large', 35, 9); // half way along it: three rifles and no cover but the fish (a robot that never dodges died here in 17 runs of 40)
man('tollbearer', 43, 10, { job: 'haul' });
// (still at the knives where the fish come from: he shoots, and every three seconds a fish goes by between you)
man('bellhand', 8, 11, { job: 'count' });
prop('crate', 7, 8, { supply: true });
pick('armor_vest', 9, 7);
prop('table', 9, 11);
prop('lamp', 9, 8, { tint: 'warm' });
// the shop: seen under its shutter
for (const [k, x, z] of [['ammo_shell', 37, 5], ['ammo_flare', 39, 5], ['armor_vest', 37, 4]]) pick(k, x, z); // prettier-ignore
prop('crate', 38.8, 4.1, { supply: true });
prop('lamp', 38, 5, { tint: 'warm' });
pick('weapon_boathook', 24, 10);
// four who went down into the gutter: the red weight takes them out to sea
man('tollbearer', 31, 20, { job: 'scrub' });
man('tollbearer', 30, 27, { job: 'scrub' });
man('tollbearer', 32, 29, { job: 'scrub' });
man('tollbearer', 31, 33, { job: 'scrub' });
// THE MARKSMAN on the roof of the ice house: until he sees you he shoots at the fish
// (back from the edge: from the deck you have the brim of his hat, and to be rid of him you come up)
man('marksman', 53, 10, { facing: 'west', job: 'sport' });
prop('pod', 54, 12, { torn: true, was: 'marksman' }); // (what he came out of, long dry)
pod('gaunt', 55, 8, 2);
prop('crate', 56, 11, { supply: true });
pick('health_large', 46, 9); // at the end of the deck: the first real fight is over, and the next medkit is behind the ice yard
pick('armor_vest', 56, 6);
prop('crate', 55, 13, { supply: true }); // (where you land when you drop off his roof)
// the ice yard
for (const [k, x, z, n] of [['tollbearer', 42, 19], ['gaunt', 38, 21, 3], ['tollbearer', 42, 27, 2], ['tollbearer', 47, 28, 2], ['tollbearer', 34, 15], ['bellhand', 47, 19]]) pod(k, x, z, n ?? 1); // prettier-ignore
man('tollbearer', 44, 25, { job: 'count' });
man('bellhand', 45, 31, { job: 'count' });
pod('bellhand', 42, 14);
man('gaunt', 41, 23, { job: 'scrub' });
man('tollbearer', 38, 26, { job: 'haul' });
prop('barrel', 38, 18, { volatile: true });
prop('barrel', 43, 31, { volatile: true });
prop('barrel', 18.3, 43.3, { volatile: true }); // fish oil, between two nests of the smokehouse
// SMOKED: racks from floor to roof make one long bend of it; three nests of Gaunts, and they mind your eyes
for (const [x, z0, z1] of [[21, 39, 44], [18, 38, 42], [15, 40, 44]]) for (let z = z0; z <= z1; z++) prop('rack', x, z, { yaw: Math.PI / 2 }); // prettier-ignore
for (const [x, z, n] of [[20, 41, 2], [17, 41, 2], [14, 40, 1]]) pod('gaunt', x, z, n); // prettier-ignore
man('gaunt', 24, 42, { job: 'scrub' });
pick('key_brass', 13, 43);
pick('armor_vest', 14, 42); // beside it: ten pods open for that key, and two of them shoot at the door out
pick('health_large', 24, 39);
pick('health_large', 15, 35); // a step outside the back door
// (out of the drain, where the sea leaves things)
pick('health_large', 23, 34); // in the lane, where whoever comes out of the back door is hurt the most (a robot with a shaky hand died here on Normal, two runs of six)
pick('armor_vest', 35, 43);
pick('health_large', 48, 26); // on the step in front of the hall: the biggest fight of the level is behind that door
// the brass key's own: five in the lane at the back door, under the net; two up the bank; and four across the gutter, who come to you through it
for (const [k, x, z] of [['tollbearer', 18, 35], ['tollbearer', 20, 34], ['gaunt', 17, 33], ['bellhand', 22, 36], ['tollbearer', 26, 34], ['bellhand', 28, 30], ['gaunt', 34, 31], ['tollbearer', 35, 23], ['gaunt', 36, 26], ['bellhand', 37, 23]]) pod(k, x, z, k === 'gaunt' ? 2 : 1, { waits: 'brass' }); // prettier-ignore
// two still at work on the quay
man('tollbearer', 43, 40, { job: 'count' });
man('tollbearer', 36, 39, { job: 'haul' });
pod('bellhand', 39, 40);
pod('tollbearer', 29, 39);
pod('bellhand', 45, 34);
// SOLD: buyers on the steps on both sides, and the lots in the middle, which are the iron key's (2: those by the door, who come when she brings it there: the walk out was a coin toss, nobody at all in three runs of twenty)
for (const [k, x, z, own] of [['tollbearer', 55, 16], ['tollbearer', 61, 16], ['gaunt', 57, 18], ['tollbearer', 55, 32], ['tollbearer', 61, 32], ['gaunt', 57, 30], ['tollbearer', 59, 23, 1], ['tollbearer', 59, 25, 1], ['bellhand', 60, 15, 1], ['bellhand', 65, 31, 2], ['gaunt', 60, 22, 2], ['gaunt', 60, 26, 2]]) pod(k, x, z, k === 'gaunt' ? 2 : 1, own ? { waits: 'iron', ...(own === 2 && { guards: true }) } : {}); // prettier-ignore
pod('marksman', 66, 17); // it peels from the top: his barrel is over the box before he is
// (four who have been bidding since before you came: the room is at you as you come in)
for (const [k, x, z] of [['bellhand', 59, 16], ['tollbearer', 57, 15], ['bellhand', 59, 32], ['tollbearer', 57, 33]]) man(k, x, z, { job: 'count' }); // prettier-ignore
prop('crate', 66, 30, { supply: true });
pick('key_iron', 65, 17); // up on the auctioneer's box, where he kept it: up the north steps for it, and down again through whoever it wakes (it lay on the block, two steps from a corner by the door where nobody could get behind you: AGY, 2026-12-26)
pick('health_large', 62, 24); // on the block: for the way back down
for (const [x, z] of [[55, 24], [59, 19], [59, 29], [65, 30], [65, 18], [54, 18], [54, 30], [64, 24]]) prop('lamp', x, z, { tint: 'warm', wire: 5 }); // prettier-ignore
// a night market: a lantern on a crook at the end of a row (the yaw is the way to the stall it leans on: 1 = east, -1 = west)
for (const [x, z, s] of [[18, 17, 1], [25, 17, -1], [15, 20, -1], [20, 20, 1], [24, 20, 1], [18, 22, 1], [16, 28, -1], [21, 28, 1], [15, 31, 1], [23, 31, 1]])
  prop('lantern', x, z, { yaw: (s * Math.PI) / 2, tint: 'warm' }); // prettier-ignore
prop('lamp', 23, 41, { tint: 'warm' });
prop('lamp', 13, 41, { tint: 'warm' });
prop('lamp', 51, 24, { tint: 'warm' }); // the scales
for (const [x, z] of [
  [20, 39],
  [16, 43],
])
  prop('lamp', x, z, { tint: 'warm' }); // (between the racks: it is a smokehouse, not a hive)
for (const [x, z] of [[28, 13], [14, 34], [45, 36], [54, 31], [36, 43], [40, 31]]) prop('crate', x, z, { supply: true }); // prettier-ignore
pick('health_large', 39, 32);
X.push({ type: 'exit', dest: 'next', at: [69, 24] });
X.push({
  type: 'switch',
  id: 'north',
  at: [53, 4],
  wall: 'north',
  do: [{ open: [50, 23] }, { shake: 0.8 }, { sound: 'hoist' }],
});

const MAP = {
  id: 'C1E1M03',
  name: 'Fishmarket Rows',
  version: 5,
  smash: true,
  bell: { first: [18, 26], late: { brass: [13, 38, 25, 44] } }, // (its key is answered late: podbell.js ANSWER)
  // the quay bell, from the other side of the channel now: over the ice house, in the same look as the clock
  targets: [{ id: 'bell', at: [50, -4], y: 19, r: 2.9 }],
  market: {
    nets: [
      { id: 'gang', at: [46, 5.7, 48], half: [4.6, 2.4], rope: [38.8, 0.7, 48] }, // (on the side you come from)
      { id: 'smokehouse', at: [37.4, 5.7, 70], half: [3.4, 2.4], rope: [32.2, 0.7, 70] }, // over the lane, a step from the back door
    ],
    rail: { x: [14.6, 97.4], z: 19, y: 5.85, deck: 2.5, n: 9, speed: 3 },
    // up the middle aisle of the smokehouse, toward whoever comes in: what walks behind a fish is out of your sight, and a Gaunt runs when you do not look
    rails: [{ x: 39, z: [89.4, 76.6], y: 3.85, deck: 0.5, n: 3, speed: 1.8 }],
    hole: { x: 21, z: 19, wide: 1.9, top: 6.2, foot: 2.5, room: { x0: 14, x1: 20, z0: 14, z1: 24, y: 2.5 } },
    shops: [{ weight: [78.9, 4.8, 14.62], panel: [38, 6] }],
    sluice: { x: [60, 66], z: [24.4, 87.6], weight: [66.1, 2.7, 49], flap: [33, 43], out: [71.6, 87] },
    lot: {
      dial: [99.7, 12.6, 49],
      r: 4.4,
      hall: [119.4, 7.6, 49],
      hr: 2.1,
      roof: 11,
      chains: [-1.5, 1.5],
      ties: [
        [126.17, 40.17],
        [116.17, 56.17], // (the far corner on purpose: from behind it the Marksman has the rope in his line)
      ],
      bell: [119.2, 4.1, 49],
      door: [67, 24],
    },
    scales: { plate: [105, 0.5, 48.6, 1.8, 3.2], dial: [105.9, 2.7, 47.2, 0.72] },
  },
  // holes in the walls: from the step into the hall, from the rows into the smokehouse (drawn by src/render/works_market.js)
  windows: [
    ...[17, 20, 28, 31].map((z) => ({ at: [50, z], n: [1, 0], w: 1.4, y: [1.55, 3.85] })),
    ...[14, 17, 20].map((x) => ({ at: [x, 37], n: [0, 1], w: 1.36, y: [1.62, 3.42] })),
  ],
  ceilingHeight: 4.2,
  peak: 0.8, // the bell sends one down every ten seconds: the full band waits for more than that
  par: { time: 700 },
  atmosphere: { fog: '#1a2438', fogDensity: 0.008, sky: 'night', look: 'market' },
  intro: { title: 'FISHMARKET ROWS', lines: ['In at one end off the boats. Out at the other, sold.', 'They kept the machine. They changed the fish.'] },
  outro: 'Lot 213: sold. Next: the Drowned Chandlery, where the cellars flood on the ebb.',
  objective: 'The way out is the auction hall, under the big clock',
  entryLoadout: { hp: 100, armor: 0, ammo: { flare: 8, shell: 18, rivet: 60 }, weapons: ['flare', 'scattergun', 'rivet'] },
  ...L.layers(),
  scenery: [
    { kind: 'tower', at: [50, -4], great: true },
    { kind: 'town', at: [36, -14], yaw: 0, w: 130, rows: 3, seed: 7, rise: 5 },
    { kind: 'boat', at: [16, 48.4], yaw: 0.06 },
    { kind: 'boat', at: [54, 48.2], yaw: 3.2 },
    { kind: 'lighthouse', at: [20, 78] },
  ],
  secrets: [
    { id: 'wave', panel: [33, 43], cells: [[34, 43], [35, 43], [36, 43]], open: 'sea', tease: 'The sea leaves things behind the iron flap.' }, // prettier-ignore
    { id: 'gutters', place: true, cells: [[7, 7], [8, 7], [9, 7], [7, 8], [8, 8], [7, 10], [8, 10], [7, 11], [8, 11]], tease: 'The fish come from somewhere.' }, // prettier-ignore
    { id: 'shop', panel: [38, 6], cells: [[38, 5], [37, 5], [39, 5], [37, 4], [38, 4], [39, 4]], open: 'sea', look: 'shop', hand: 'pull the shutter up', tease: 'One shop was only half shut.' }, // prettier-ignore
    { id: 'cupboard', panel: [40, 29], cells: [[39, 30], [40, 30], [41, 30], [39, 31], [40, 31], [41, 31], [39, 32], [40, 32], [41, 32]], open: 'shoot', tease: 'The brick house on the ice yard had a crack in it.' }, // prettier-ignore
  ],
  messages: [
    { id: 'landed', at: [5, 25], radius: 3, speaker: 'SIGNAL HOUSE', text: "Calder? It dropped you in the fish market. Stock comes in by your door and goes out through the auction hall. It has the big clock on its front." },
    { id: 'clock', at: [9, 25], radius: 1.6, speaker: 'INES', text: "They sell fish by that. The hand drops till somebody shouts. It hits the bottom, and the bell answers." },
    { id: 'net', at: [15, 25], radius: 2.4, speaker: 'NET LOFT', text: 'One rope to a net. Do not stand under a net. Do not touch the rope.' },
    { id: 'sluice', at: [28, 24], radius: 2.6, speaker: 'SLUICE KEEPER', text: 'Red weight down, sea comes in. Clear the gutter FIRST. Count forty before you do it again.' },
    { id: 'tide', at: [29, 41], radius: 2.4, speaker: 'TIDE BOARD', text: 'What the wash takes, look for in the drain. Its flap is iron, and no hand opens it. One good sea will.' },
    { id: 'bored', at: [16, 9], radius: 3, speaker: 'INES', text: "Up on the ice house. He's shooting the fish as they come round. He's bored, and he hasn't seen me." },
    { id: 'found-boathook', at: [24, 10], radius: 1.5, speaker: 'BOAT HOOK', text: 'A gaff, dropped on the deck, the point still wet. It reaches further than a fist, and what it hooks comes to you.' },
    { id: 'ledger', at: [34, 8], radius: 2, speaker: 'LEDGER', text: 'Order from the Vael: keep them in the rows till the tone finds them all. Fish keep. People will too.' },
    { id: 'hoist', at: [52, 5], radius: 2, speaker: 'HOIST LOG', text: 'Hall shutter runs off this hoist. The buyers wait inside. The inner door is brass, and the smoker has the key.' },
    { id: 'ice', at: [41, 21], radius: 3, speaker: 'ICE TALLY', text: 'Blocks 1 to 40, herring. Blocks 41 to 61, do not cut.' },
    { id: 'smoke', at: [23, 39], radius: 2, speaker: 'SMOKEHOUSE BOOK', text: 'Mind what walks behind the fish. It keeps still while you look at it. Cut the fish down and you can look.' },
    { id: 'scales', at: [52, 24], radius: 1.4, speaker: 'WEIGH BOOK', text: 'Lot 213. One, live. Weight as expected.' },
    { id: 'hall', at: [54, 25], radius: 1.6, speaker: "AUCTIONEER'S BOOK", text: 'A lot is sold when the hand falls and not before. For a quick sale, ring the little bell.' },
    { id: 'ties', at: [58, 25], radius: 2.2, speaker: 'PORTER', text: 'The clock hangs by two ropes, one to a pillar, red rag on each. Both go and it comes down. It is a tonne. Stand clear.' },
    { id: 'drain', at: [35, 43], radius: 1.2, speaker: 'INES', text: 'So this is where the sea puts it all.' },
    { id: 'gutters', at: [8, 8], radius: 1.2, speaker: 'INES', text: 'Nine pairs of boots under the bench. That is nine people who never walked home.' },
    { id: 'shop', at: [38, 4.6], radius: 0.9, speaker: 'INES', text: "The till is full and the lamp is lit. He went out under his own shutter, on his stomach." },
    { id: 'no-bell', at: [0, 0], radius: 0.1, speaker: 'INES', text: 'Nothing. It rings every time I take something. Every time.' },
    { id: 'cupboard', at: [40, 31], radius: 1.4, speaker: 'INES', text: "A stallholder's cupboard, shut from the inside. Whoever it was left the good stuff." },
  ], // prettier-ignore
  triggers: [
    { id: 'start', when: 'start', do: [{ objective: 'The way out is the auction hall, under the big clock' }] },
    { id: 'rows', when: 'enter', at: [12, 25], radius: 2.9, do: [{ objective: "Hall shut. Hoist: the ice house roof, north-east. Key: the smokehouse, south" }] },
    { id: 'both-n', when: ['key:brass', 'did:north'], do: [{ objective: 'The shutter is up and you have brass: the auction hall' }] },
    { id: 'hoist-first', when: ['did:north', 'not:key:brass'], do: [{ objective: 'The shutter is up. Now its key: the smokehouse, south' }] },
    { id: 'brass', when: 'key:brass', do: [{ open: [15, 37] }, { message: 'no-bell' }] },
    { id: 'brass-first', when: ['key:brass', 'not:did:north'], do: [{ objective: 'Brass key. Now the hoist: the roof of the ice house, north-east' }] },
    { id: 'weighed', when: 'enter', at: [52, 24], radius: 1.1, do: [{ sound: 'gavel' }] },
    { id: 'sold', when: 'enter', at: [54, 25], radius: 1.4, do: [{ objective: "The iron key is up on the auctioneer's box, by the north steps" }] },
    { id: 'iron', when: 'key:iron', do: [{ shake: 1.2 }, { objective: 'SOLD, east wall: it opens when the hand falls. The little bell drops it now' }] },
  ], // prettier-ignore
  quality: { enemies: [14, 34], botSeconds: [90, 520], mechanics: ['switches', 'heights', 'triggers', 'keys>=2', 'hazards'], skins: 6 },
};
MAP.entities = [...(MAP.entities ?? []), ...X];
MAP.decals = [
  { kind: 'bloodpool', at: [27, 9], size: 1.4 },
  { kind: 'smear', at: [36, 10], rot: 0.1, size: 2.6, h: 0.9 }, // the deck: it was never washed down
  { kind: 'soot', at: [13, 44], wall: 'south', y: 1.8, size: 2 },
  { kind: 'damp', at: [27, 40], size: 1.6 },
  { kind: 'scrape', at: [52, 24], size: 1.2 },
];
// ammunition comes from the dead (src/engine/drops.js); marked crates always hold some
MAP.drops = { scale: 1, hard: 1.5 };

/** the robot's way: [x, z] = go there and fight, [x, z, 0] = only go; the rest are its other deeds (tools/dev/write-routes.mjs) */
const use = (x, z) => ({ op: 'use', at: [x, z] }),
  up = [[9, 25, 0], [13, 25], [17, 25], [13, 17, 0], [12, 11, 0], [15, 9], [24, 10, 0], [27, 9], [37, 9], [47, 8], [49, 5, 0], [50, 4, 0], [53, 6], { op: 'switch', id: 'north' }, [54, 11, 0], [54, 12, 0]],
  ice = [[46, 13], [42, 23]],
  south = [[43, 28], [43, 35], [43, 38], [36, 39], [28, 40], use(26, 40), [24, 40], [24, 39, 0], [24, 41, 0], [22, 38, 0], [20, 38, 0], [20, 40, 0], [20, 43, 0], [19, 44, 0], [17, 43], [16, 39, 0], [14, 39], [13, 43, 0]],
  back = [[14, 39, 0], [15, 38, 0], [15, 36], [17, 35], [22, 34], [28, 25], [34, 25], [47, 24], [48, 26, 0], [49, 23, 0], [52, 24, 0], use(53, 25), [55, 25], [60, 24, 0], [60, 20], [62, 15, 0], [64, 15, 0], [66, 15, 0], [66, 16], [65, 17, 0], [65, 16], [66, 15, 0], [63, 15, 0], [63, 18], [66, 21, 0], [66, 24, 0], { op: 'wait', seconds: 11 }, use(67, 24), [69, 24, 0]]; // prettier-ignore
export const waypoints = {
  main: [...up, ...ice, ...south, ...back],
  secret: [[9, 25, 0], [13, 25], [17, 25], [13, 17, 0], [12, 11, 0], { op: 'sluice', slip: [9, 10], from: [12, 10] }, [8, 10], [8, 9, 0], [9, 8, 0], [9, 7, 0], { op: 'sluice', slip: [12, 11], from: [9, 8] }, ...up.slice(5, 9), [39, 9, 0], { op: 'sluice', shop: 0, from: [39, 9] }, { op: 'wait', seconds: 2 }, [38, 7, 0], [38, 5, 0], [37, 4, 0], [39, 5, 0], [38, 7, 0], ...up.slice(9), ...ice, [40, 27, 0], { op: 'crack', at: [40, 29], from: [40, 27] }, [41, 31, 0], [39, 32, 0], [40, 27, 0], [33, 20], { op: 'sluice', from: [31, 21] }, { op: 'wait', seconds: 7 }, [35, 43, 0], [35, 40], ...south.slice(4), ...back], // prettier-ignore
};

export default MAP;
