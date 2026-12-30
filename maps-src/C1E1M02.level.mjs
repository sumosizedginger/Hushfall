// C1E1M02 CUSTOMS HALL: a key hunt through a looping civic hall where every key rings the bell for the pods that wait for it.
// New ideas: floor heights (a raised gallery and registry), pods that wait for a key, the first Heavy, the iron key, the Riveter.
// Route: landing yard -> (bond store: Riveter) -> vestibule -> the Long Room (brass key on the rostrum) -> stairs to the gallery -> brass door -> registry
//        -> iron key -> iron door -> Dispatch (ten pods, the shutter's key) -> the line. Secrets: the Lost Property office, the seized goods.
import { Level } from '../tools/mapkit/builder.mjs';
import { floorBorder } from '../tools/mapkit/accents.mjs';
import { Shape, laneOf } from '../tools/mapkit/shape.mjs';
import { Encounters } from '../tools/mapkit/encounters.mjs';

const L = new Level(64, 54);

// ---- rooms -------------------------------------------------------------------------------------------------------------
L.room([2, 38, 15, 48], { floor: 's', wall: 'C' }); // landing yard (open air)
L.room([4, 28, 13, 35], { floor: 'f', wall: 'W' });
L.room([8, 36, 8, 36], { floor: 'f', wall: 'W' });
L.door(8, 37); // bond store + its door
L.room([17, 40, 21, 46], { floor: 't', wall: 'P' });
L.door(16, 43); // vestibule
L.room([17, 33, 21, 38], { floor: 'f', wall: 'W' }); // lost property (secret)
L.room([23, 30, 47, 48], { floor: 't', wall: 'P' });
L.ceiling([23, 30, 47, 48], 9);
L.door(22, 43); // the grand hall
L.height([23, 30, 47, 32], 6); // gallery, 3 m up
L.stairs([24, 33, 29, 34], 'x', 1, 6);
L.stairs([41, 33, 46, 34], 'x', 6, 1); // west flight up (east), east flight up (west)
L.room([24, 8, 46, 27], { floor: 'c', wall: 'W', height: 6 }); // registry wing, 3 m up
L.room([35, 28, 35, 28], { floor: 'c', wall: 'W', height: 6 });
L.door(35, 29, { key: 'brass' });
L.wall([33, 8, 33, 27], 'W');
L.rect([33, 14, 33, 15], 'c');
L.rect([33, 22, 33, 23], 'c'); // partitions: reading room | antechamber | excise office
L.wall([37, 8, 37, 27], 'W');
L.rect([37, 12, 37, 13], 'c');
L.rect([37, 20, 37, 21], 'c');
L.height([43, 9, 45, 11], 7); // the iron key's dais (+0.5 m)
L.door(47, 17, { key: 'iron' }); // iron door east
L.room([48, 17, 60, 18], { floor: 'g', wall: 'C' });
L.stairs([48, 17, 60, 18], 'x', 6, 0, 2); // the excise stair: 3 m down in twelve cells
L.room([61, 15, 62, 20], { floor: 'g', wall: 'I' }); // exit vestibule
L.secretPanel(19, 39);

// ---- objects -------------------------------------------------------------------------------------------------------------
L.put(3, 44, '@');
// landing yard: a screen of stacked crates hides the first Tollbearers from the arrival corner
L.line('C', [8, 41], [8, 46]);
L.putAll('o', [
  [5, 40],
  [12, 47],
  [13, 38],
]);
L.putAll('z', [
  [6, 46],
  [13, 41],
]);
L.putAll('j', [
  [4, 39],
  [14, 47],
  [14, 39],
]);
L.putAll('t', [
  [11, 43],
  [12, 46],
]);
L.put(13, 40, 'g');
L.putAll('h', [[5, 47]]);
L.put(4, 40, 'a');
// bond store: shelves, the Riveter on a table, one guard and a Gaunt
L.putAll('F', [
  [5, 30],
  [5, 32],
  [5, 34],
  [12, 29],
  [12, 33],
]);
L.put(8, 29, 'R');
L.putAll('r', [
  [7, 29],
  [9, 29],
]);
L.put(8, 32, 'f');
L.put(8, 31, 't');
L.put(6, 29, 'M');
L.put(12, 35, 'r');
// vestibule
L.putAll('f', [
  [18, 41],
  [20, 41],
]);
L.put(19, 43, 'M');
L.put(19, 45, 't');
L.put(18, 46, 'h');
// (the reading room's two tables are on its dais, below its chart)
L.putAll('f', [
  [27, 9],
  [31, 9],
]);
// lost property (secret): armour, rivets, a big health kit, the riveter's Spin-up
L.putAll('v', [[18, 34]]);
L.putAll('r', [
  [18, 36],
  [20, 36],
]);
L.put(19, 35, 'H');
L.put(19, 33, 'm');
// grand hall: pillars, a counter island of tables, lamps, the crowd
L.putAll('P', [
  [27, 36],
  [43, 36],
  [27, 44],
  [43, 44],
]);
L.line('f', [30, 38], [34, 38]);
L.line('f', [36, 38], [40, 38]);
L.line('f', [30, 42], [34, 42]);
L.line('f', [36, 42], [40, 42]);
L.line('f', [30, 39], [30, 41]);
L.line('f', [40, 39], [40, 41]);
L.putAll('M', [
  [28, 41],
  [35, 36],
  [42, 41],
  [35, 46],
]);
L.putAll('t', [
  [26, 40],
  [44, 40],
  [33, 45],
  [37, 45],
  [29, 36],
  [42, 36],
]);
L.putAll('g', [
  [25, 46],
  [45, 46],
  [35, 47],
]);
L.put(35, 40, 'h');
L.put(35, 41, 'H');
L.put(20, 46, 'H');
L.put(18, 44, 'a');
L.put(20, 44, 'e');
L.putAll('e', [
  [24, 47],
  [46, 47],
]);
L.putAll('a', [
  [26, 43],
  [44, 43],
]);
L.putAll('r', [
  [33, 36],
  [37, 36],
]);
// gallery: three Bellhands over the hall, the brass key at the east end
L.putAll('b', [
  [30, 31],
  [40, 31],
  [44, 32],
]);
L.put(24, 31, 'H');
L.putAll('r', [
  [25, 32],
  [43, 30],
]);
L.putAll('e', [
  [31, 32],
  [39, 32],
]);
// hall closets (Gaunts)
// registry: reading room stacks, antechamber, excise office with the dais
for (const x of [25, 28, 31]) for (const z of [14, 15, 16, 17, 18, 21, 22, 23, 24, 25]) L.put(x, z, 'F');
L.putAll('f', [
  [40, 14],
  [43, 14],
  [40, 20],
  [43, 20],
  [41, 17],
]);
L.putAll('m', [
  [28, 19],
  [42, 18],
  [35, 12],
  [35, 24],
]);
L.putAll('O', [
  [30, 12],
  [30, 26],
  [42, 12],
  [42, 25],
]);
L.putAll('t', [
  [25, 13],
  [28, 20],
  [31, 24],
  [39, 25],
  [45, 24],
  [38, 10],
]);
L.putAll('b', [
  [32, 12],
  [44, 18],
]);
L.put(24, 20, 'i'); // (version 8: at the far end of the stacks; it was on the registrar's dais)
L.put(35, 9, 'v');
L.putAll('r', [
  [34, 24],
  [36, 24],
  [34, 11],
]);
L.putAll('e', [
  [34, 12],
  [36, 12],
]);
L.putAll('a', [
  [36, 26],
  [34, 26],
]);
L.put(35, 23, 'H');
L.putAll('e', [
  [24, 26],
  [46, 9],
]);
L.putAll('r', [
  [46, 26],
  [25, 9],
]);
L.putAll('h', [
  [25, 10],
  [38, 26],
]);
L.put(44, 25, 'H');
// excise stair and the exit
L.put(59, 17, 'h');
L.put(56, 17, 'H');
L.put(58, 18, 'r');
L.put(58, 17, 'e');
L.put(61, 15, 'Q');
L.put(62, 17, '>');

// ---- PT-021, rooms that are not boxes (tools/mapkit/shape.mjs: only floor is added and corners are cut, away from every object and the routes' lane; props go into the new bays) ----
const S = new Shape(L, { lane: laneOf('C1E1M02') });
S.hall([2, 38, 15, 48], { sides: { w: { w: 3, gap: 2, d: 1 }, s: { w: 3, gap: 2, d: 2 } }, cut: 2 }); // the landing yard: slips cut into the quay wall, its corners taken
S.hall([4, 28, 13, 35], { sides: { w: { w: 3, gap: 1, d: 1 } }, cut: 2 }); // the bond store
S.chamfer([17, 40, 21, 46], 'nw ne sw se', 1);
S.chamfer([17, 33, 21, 38], 'nw ne sw se', 1); // the vestibule and the lost-property office
const hallBays = S.bayLog.length;
S.hall([23, 30, 47, 48], { sides: { w: { w: 3, gap: 3, d: 2, heart: 'alt' }, e: { w: 3, gap: 3, d: 2, heart: 'alt' }, n: { w: 3, gap: 4, d: 1 } }, cut: 3 }); // the grand hall: registry bays down both long walls, the gallery's organ lofts, the corners cut
S.dressBays('lamp', hallBays, { tint: 'cool' });
const regBays = S.bayLog.length;
S.bays('w', 23, 10, 26, { w: 3, gap: 3, d: 1 });
S.bay(35, 7, 'n', { w: 3, d: 2, heart: true }); // the registry: reading nooks on the west wall, the registrar's bay in the antechamber
S.chamfer([24, 8, 32, 27], 'nw sw', 2);
S.chamfer([38, 8, 46, 27], 'ne se sw nw', 2);
S.dressBays('shelf', regBays);
console.log(
  'C1E1M02 shape:',
  S.report.bays,
  'bays,',
  S.report.corners,
  'corners,',
  S.report.nibs,
  'nibs,',
  S.report.skipped.length,
  'skipped,',
  S.dressing().length,
  'props',
);
if (process.env.SHAPE_REPORT) console.log(S.report.skipped.join(String.fromCharCode(10)));
// ---- end PT-021 shaping ----

// ---- PT-081 (design/FUN_CHECK.md, standard 7: secrets of more than one kind) ----
const E = new Encounters(L);
// PT-083 L2: the level floors
E.bypass({ from: [47, 31], to: [46, 25] }); // a way round the hall's east side
E.secretRoom({
  id: 'seized-goods',
  search: { region: [3, 3, 60, 49], prefer: [55, 30], lane: laneOf('C1E1M02') },
  open: 'shoot',
  rewards: ['v', 'r', 'H'],
  message: { speaker: 'INES', text: 'Seized goods, bricked up and never logged. Customs kept a few things for itself.' },
}); // PT-081: a second secret of another kind, a cracked wall
E.bypass({ from: [20, 46], to: [24, 48] }); // PT-081: a servants' passage from the vestibule into the hall: the route walks 60 cells round
// ---- end PT-081 ----

// ---- G3 room accents (Session 12 of design/OPUS_HANDOFF.md, tools/mapkit/accents.mjs): the long hall was checker tile wall to wall and the stores flagstone wall to wall (five rooms on one floor skin). Flagstone along the walls of the tiled hall, tile along the flagstone stores, wet cobble round the open slate yard. The second skin is of the same surface family, so
// nothing the simulation does moves (tools/dev/route-fingerprint.mjs: identical) ----
floorBorder(
  L,
  [
    [35, 39],
    [19, 43],
  ],
  't',
  'f',
);
floorBorder(L, [[8, 32]], 'f', 't');
floorBorder(L, [[9, 43]], 's', ':');
// ---- end G3 room accents ----

// ---- VERSION 5 (2026-12-23, the owner: "I want everything we've done to Marrow passed forward": things stand where they belong, there is height, things break) ----
// The Long Room: people stood on numbers in front of a rostrum and were counted. The machine still counts (src/render/tally.js), and now it counts Ines.
const off = (cells) => cells.forEach(([x, z]) => (L.ob[z][x] = '.')),
  box = ([x0, z0, x1, z1]) => Array.from({ length: (x1 - x0 + 1) * (z1 - z0 + 1) }, (_, i) => [x0 + (i % (x1 - x0 + 1)), z0 + Math.floor(i / (x1 - x0 + 1))]),
  X = [], // the things that carry more than a letter can say
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  [N_, E_, S_, W_] = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]; // which way a prop's front looks
// the landing yard: the ferry lies along its west side; a loading stage at cart height in front of the bond store, which stands as high; cargo to climb
L.rect([0, 40, 1, 47], '~');
L.height([3, 38, 12, 39], 2);
L.height([7, 40, 9, 40], 1);
L.height([13, 38, 13, 39], 1);
for (const [x, z] of box([3, 28, 15, 36])) if (L.g[z][x] === 'f' || L.g[z][x] === 't') L.height([x, z, x, z], 2);
for (const [x, z, h] of [
  [8, 42, 2],
  [8, 43, 4],
  [9, 43, 4],
  [8, 44, 4],
  [9, 44, 2],
  [8, 45, 2],
])
  L.height([x, z, x, z], h);
off([...box([8, 41, 8, 46]), [13, 38], [5, 40], [12, 47], [12, 46], [11, 43], [13, 40]]);
prop('crate', 9, 43, { supply: true });
prop('crate2', 9, 47);
prop('crate', 10, 48);
prop('barrel', 12, 44, { volatile: true });
prop('barrel', 4, 42);
prop('barrel', 14, 41, { supply: true });
man('tollbearer', 9, 46, { job: 'haul' });
man('tollbearer', 11, 43, { job: 'count' });
man('gaunt', 13, 40, { job: 'scrub' });
// the bond store: racking in two rows with an aisle, sealed cases by the window side, the clerk's desk
off([
  [5, 30],
  [5, 32],
  [5, 34],
  [12, 29],
  [12, 33],
  [8, 32],
  [8, 31],
]);
for (const x of [10, 11, 12]) {
  prop('shelf', x, 30, { yaw: S_ });
  prop('shelf', x, 33, { yaw: N_ });
}
prop('crate2', 4, 33);
prop('crate', 5, 34, { supply: true });
prop('barrel', 5, 29);
prop('table', 7, 32, { yaw: E_ }); // (the clerk sat with his face to the windows: whoever reads what lies on his desk looks out of them)
// he stands at the hole where the glass was, his back to the room, and counts the man outside, who is a vest and a cap on a post. He is also in the rum's way
man('tollbearer', 4, 32, { job: 'count', facing: -1.89 });
// the vestibule: a desk each side of the way in
off([
  [18, 41],
  [20, 41],
]);
prop('table', 18, 41, { yaw: S_ });
prop('table', 20, 41, { yaw: S_ });
// the Long Room: the rostrum a metre up in the middle, long desks on its two sides, benches, and the numbers on the floor by the door (quayworks: `numbers`)
off([
  ...box([30, 38, 40, 42]).filter(([x, z]) => L.ob[z][x] === 'f'),
  [26, 40],
  [35, 47],
  [27, 36],
  [43, 36],
  [27, 44],
  [43, 44],
  [28, 41],
  [35, 36],
  [42, 41],
  [35, 46],
]);
L.height([32, 38, 38, 42], 1);
L.height([33, 39, 37, 41], 2);
for (const [x, z] of [
  [27, 36],
  [43, 36],
  [27, 44],
  [43, 44],
])
  prop('pillar', x, z);
for (const [x, z] of [
  [28, 41],
  [39, 37],
  [42, 41],
  [35, 45],
])
  prop('lamp', x, z, { tint: 'warm', wire: 4.4 });
for (const [x, y] of [
  [33, N_],
  [37, N_],
])
  prop('table', x, 39, { yaw: y });
for (const x of [33, 37]) prop('table', x, 41, { yaw: S_ });
for (const z of [38, 39, 41, 42]) {
  prop('table', 30, z, { yaw: W_ });
  prop('table', 40, z, { yaw: E_ });
}
for (const x of [31, 32, 38, 39, 40]) prop('pew', x, 45, { yaw: N_ });
prop('barrel', 30, 35, { volatile: true });
prop('barrel', 44, 46, { volatile: true });
prop('barrel', 24, 36, { supply: true });
man('tollbearer', 27, 45, { facing: 'north' });
man('gaunt', 35, 47, { job: 'scrub', facing: 'south' });
// seized goods piled against the east wall: a way up to a ledge over the whole room
for (const [x, z, h] of [
  [46, 41, 1],
  [47, 41, 2],
  [47, 40, 3],
  [47, 39, 4],
  [47, 38, 4],
])
  L.height([x, z, x, z], h);
L.height([48, 38, 49, 40], 5);
prop('crate', 49, 40, { supply: true });
L.ceiling([35, 28, 35, 29], 6); // the brass door is a door, not a gate: the counting board hangs over it
// the registry: stacks back to back with windows down their west aisle, a reading stage at the north end, the iron key up on the registrar's dais
off(box([24, 14, 32, 25]).filter(([x, z]) => L.ob[z][x] === 'F' || (x === 31 && z === 24)));
for (const z of [15, 16, 17, 18, 21, 22, 23, 24]) {
  // (version 8: single rows close to four metres high, each block of four within reach of the next: shot, a row goes over and takes the others along, topple.js)
  for (const [i, x] of [25, 27, 29, 31].entries()) prop('stack', x, z, { yaw: E_, row: 'ABCDEFGH'[i + (z > 19 ? 4 : 0)] });
}
man('tollbearer', 28, 25, { job: 'count' });
for (const [x, z] of box([23, 6, 32, 12])) if (L.g[z][x] !== 'W' && L.g[z][x] !== '#') L.height([x, z, x, z], z === 12 ? 7 : 8);
L.height([42, 8, 46, 12], 7);
L.height([44, 6, 44, 7], 7);
L.height([43, 9, 45, 11], 8);
off([
  [40, 14],
  [43, 14],
  [40, 20],
  [43, 20],
  [41, 17],
]);
for (const x of [40, 42, 44]) {
  prop('table', x, 16, { yaw: N_ });
  prop('table', x, 20, { yaw: N_ });
}
prop('pew', 34, 17, { yaw: E_ });
prop('pew', 34, 19, { yaw: E_ });
prop('crate', 24, 9, { supply: true });
prop('crate', 38, 23, { supply: true });
prop('barrel', 45, 23, { volatile: true });
// ---- VERSION 6 (2026-12-23, the owner's plan talk: the bell of the first level, monsters in pods, more of them, the first Heavy, no last stand) ----
// The queue. People were told to stand on their number until the bell called them, and they are still standing there, hung up in rows. The bell across the
// water is Marrow Quay's own, seen through the tall west windows, and it calls three at a time.
const pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  torn = (x, z) => prop('pod', x, z, { torn: true });
off([
  // who stands about: fewer, and each for a reason
  ...[[33, 45], [37, 45], [44, 40], [25, 46], [45, 46], [35, 40], [35, 41], [30, 31], [44, 32], [19, 45]], // prettier-ignore
  ...[[25, 13], [28, 20], [39, 25], [45, 24], [38, 10], [32, 12], [30, 12], [30, 26], [42, 12], [42, 25]], // prettier-ignore
]);
// the yard: one in plain sight as you land, to say what the bell is for
pod('tollbearer', 7, 42, 1, { stalk: 'w' });
pod('gaunt', 13, 46, 2);
pod('bellhand', 5, 46, 1, { stalk: 's' });
// the bond store: the riveter lies between them
pod('gaunt', 10, 31, 2); // (in the rum's lane, behind the back of whoever reads at the desk: out of the line to the windows)
pod('tollbearer', 9, 34);
pod('tollbearer', 9, 29);
// the vestibule
pod('tollbearer', 20, 45);
// the Long Room: two files from the door to the rostrum, a row along the south wall, one at each stair, brood under the gallery
for (const [x, z] of [[25, 39], [28, 39], [25, 42], [28, 43], [31, 47], [34, 47], [37, 47], [44, 39], [44, 43]]) pod('tollbearer', x, z); // prettier-ignore
for (const [x, z] of [[41, 46], [31, 36], [39, 35]]) pod('bellhand', x, z); // prettier-ignore
pod('gaunt', 34, 35, 3);
pod('gaunt', 24, 46, 3);
pod('gaunt', 45, 36, 3);
pod('bellhand', 30, 31);
for (const [x, z] of [[28, 29], [33, 32]]) pod('gaunt', x, z); // prettier-ignore
pod('tollbearer', 41, 31);
torn(36, 34);
torn(45, 47);
// and the last of the queue, still on their feet: they look at whoever comes in
for (const [x, z] of [[30, 44], [32, 44], [34, 44]]) man('tollbearer', x, z, { facing: 'west' }); // prettier-ignore
man('bellhand', 38, 44, { facing: 'west' });
man('gaunt', 37, 36, { facing: 'west' });
man('bellhand', 44, 32, { facing: 'west' });
// THE FIRST HEAVY hangs behind the rostrum in a pod bound in iron, the brass key before it: only the ring for that key opens it (src/engine/heavy.js). Clear of the
// cargo's rail, which runs over the rostrum; he who hauls that very load stands under it
pod('bulwark', 35, 43, 1, { waits: 'brass' });
man('tollbearer', 35, 41, { facing: 'north', job: 'haul' });
L.put(35, 39, 'k');
L.put(24, 48, 'H');
L.put(46, 30, 'v');
// the registry: filed
pod('tollbearer', 25, 13);
pod('gaunt', 28, 13, 3);
pod('tollbearer', 28, 20);
pod('tollbearer', 32, 25);
pod('bellhand', 32, 14);
pod('tollbearer', 35, 21);
pod('tollbearer', 35, 14);
pod('gaunt', 39, 11, 3);
pod('bellhand', 45, 14);
pod('tollbearer', 39, 18);
pod('tollbearer', 45, 21);
pod('gaunt', 42, 24, 3);
torn(30, 26);
// the excise stair
pod('tollbearer', 53, 17);
pod('bellhand', 57, 18);
torn(62, 20);
// (who is there only on Hard: maps-src/skill; Easy and Normal have the same creatures, the owner's rule)
// ---- end VERSION 5 ----
// ---- VERSION 7 (2026-12-24, the owner, F9): the keys ring for something; the last corridor is a hall of ten full pods; the way out has a key of its own ----
const WAITS = {
  brass: [[31, 36], [39, 35], [34, 35], [34, 47]], // prettier-ignore
  // (version 8: the iron key's are in the aisles of the stacks, below)
};
for (const [key, cells] of Object.entries(WAITS)) for (const at of cells) X.find((e) => e.kind === 'pod' && e.at.join() === at.join()).waits = key;
// DISPATCH. Whoever has been processed hangs here on the evening line, ten of them, ready to go out: the line that takes Ines (freight.js) starts here. The iron
// door opens on a gallery with the whole hall under it; the key of the shutter stands on the counter in the middle of them, and taking it rings the bell.
L.room([49, 12, 59, 22], { floor: 'g', wall: 'C' });
L.height([48, 17, 60, 18], 0);
L.height([48, 17, 48, 18], 6);
L.height([49, 12, 50, 22], 6);
L.stairs([51, 12, 55, 12], 'x', 5, 1);
L.stairs([51, 22, 55, 22], 'x', 5, 1);
L.height([54, 16, 56, 18], 1);
L.height([55, 17, 55, 17], 2);
L.ceiling([49, 12, 59, 22], 8);
L.wall([60, 18, 60, 18], 'C');
L.door(60, 17, { key: 'bell' });
off(box([48, 15, 60, 20]));
for (let i = X.length - 1; i >= 0; i--) if (X[i].kind === 'pod' && ['53,17', '57,18'].includes(X[i].at.join())) X.splice(i, 1);
L.put(55, 17, 'q');
const LINE_A = ['tollbearer', 'gaunt', 'tollbearer', 'bellhand', 'tollbearer'],
  LINE_B = ['bellhand', 'tollbearer', 'gaunt', 'tollbearer', 'tollbearer'];
for (let i = 0; i < 5; i++) {
  pod(LINE_A[i], 51 + i * 2, 15, LINE_A[i] === 'gaunt' ? 2 : 1, { waits: 'bell', strung: true });
  pod(LINE_B[i], 51 + i * 2, 19, LINE_B[i] === 'gaunt' ? 2 : 1, { waits: 'bell', strung: true });
}
// something to stand behind, something to shoot, something to find
prop('crate2', 57, 13);
prop('crate', 52, 13, { supply: true });
prop('crate2', 52, 21);
prop('crate', 58, 21, { supply: true });
prop('barrel', 59, 13, { volatile: true });
prop('barrel', 53, 21, { volatile: true });
prop('barrel', 57, 17, { volatile: true });
for (const [x, z] of [[55, 17], [55, 13], [55, 21]]) prop('lamp', x, z, { tint: x === 55 && z === 17 ? 'warm' : 'cool', wire: 3.1 }); // prettier-ignore
L.put(49, 21, 'H');
L.put(59, 22, 'H');
L.put(61, 19, 'h');
L.put(49, 13, 'a');
// ---- end VERSION 7 ----
// ---- VERSION 8 (2026-12-24, the owner: "every big fight asks its own question", "YES!") ----
// THE REGISTRY asks: spend the stacks now, or keep them? The iron key is filed at the far end; taking it opens the pods in the aisles, and there are two blocks
// of four rows to push over on them.
off([[28, 13], [28, 20], [32, 14]]); // prettier-ignore
L.height([24, 19, 24, 20], 7);
for (const [kind, x, z, n] of [['tollbearer', 26, 16], ['gaunt', 28, 17, 2], ['bellhand', 30, 16], ['gaunt', 26, 23, 2], ['tollbearer', 28, 22], ['tollbearer', 30, 23]]) pod(kind, x, z, n ?? 1, { waits: 'iron' }); // prettier-ignore
// THE BOND STORE asks: can you hold the shot? The rum lies against the east wall on one rope, and whoever wants you has to cross its lane
off([[12, 31], [10, 30], [11, 30], [12, 30]]); // prettier-ignore
for (const x of [10, 11]) prop('shelf', x, 28, { yaw: S_ }); // (against the north wall: nothing stands between the gun and the rope)
for (const z of [31, 32]) prop('casks', 12, z, { yaw: E_, row: 'rum' });
pod('tollbearer', 11, 35);
pod('tollbearer', 6, 35);
// ---- end VERSION 8 ----

// ---- VERSION 11 (2026-12-25, the owner: "modern players need a true tease": show the prize, hide the way in; design/SECRETS_1_TO_5.md) ----
// OUT OF THE WINDOW. The middle window of the bond store never had its glass back; behind it lies the excise man's own strip of quay. The wall under it is where the
// rum ends up when its rope is cut
L.rect([0, 29, 1, 33], '~');
L.rect([1, 30, 1, 32], 's');
L.height([1, 30, 1, 32], 2);
L.secretPanel(2, 31);
// DEAD LETTERS. The post room behind the south wall of the Long Room, shut by a rolling grille anybody can see through; its lever is upstairs, beside the iron key
L.room([35, 50, 37, 51], { floor: '.', wall: 'W' });
L.wall([34, 49, 38, 49], 'P');
L.secretPanel(36, 49);
// SEVEN FORMS. A steel door on the south stair of Dispatch, with a slot for each of the building's seven papers
L.room([53, 24, 55, 25], { floor: 'g', wall: 'I', height: 2 });
L.wall([52, 23, 56, 23], 'C');
L.secretPanel(54, 23);
// ---- end VERSION 11 (what lies in them: at the end of the file, so that no older thing changes its number) ----

const layers = L.layers();

const MAP = {
  id: 'C1E1M02',
  name: 'Customs Hall',
  version: 8,
  smash: true,
  // Marrow Quay's bell, a little up the shore: it rings for what you take, for a shot, for the quiet (podbell.js). Its light comes through the windows
  // `more`: on Normal a ring opens two pods more (without them Normal is as gentle as Easy: the owner's rule is one and a half times, and Hard two)
  // (flash: whoever takes the key has the whole room on them at once, podbell.js)
  bell: { first: [7, 42], more: { normal: 2 }, flash: { brass: [22, 29, 49, 48], iron: [23, 8, 33, 26], bell: [49, 12, 60, 22] } },
  targets: [{ id: 'bell', at: [-8, 40], y: 19, r: 2.9 }],
  // no last stand: she is counted, a pod shuts round her, and the line lifts her out over the channel with everybody else (freight.js)
  // the two halves of the counting board: shot off the wall, their wheels go down the hall (rollers.js; drawn by render/tally.js)
  rollers: [
    { id: 'received', at: [68.55, 7.55, 60], n: [0, 1] },
    { id: 'processed', at: [73.45, 7.55, 60], n: [0, 1] },
  ],
  freight: {
    path: [
      [0, 125, 4.4, 35],
      [2.2, 125, 4.6, 35],
      [3.4, 125, 13.5, 35],
      [6, 124, 17.5, 29],
      [10, 113, 18.5, 8],
      [13, 98, 17.5, -3],
      [29, 10, 16.5, -7],
      [37, -34, 15, -9],
      [48, -92, 11, -28],
    ],
    tolls: [8.5, 17, 25.5, 34],
    end: 42,
  },
  ceilingHeight: 4.2,
  peak: 3.5, // (since a toll opens a pod there is nearly always somebody: the full band waits for more than that)
  par: { time: 600 },
  atmosphere: { fog: '#2a3038', fogDensity: 0.012, sky: 'dusk', look: 'longroom' },
  intro: { title: 'CUSTOMS HALL', lines: ['Every ship that ever came to Port Marrow was counted here.', 'The lamps are lit. Nobody lit them.'] },
  outro: 'Received 220. Processed: not her. Next: Fishmarket Rows, where the line comes down.',
  objective: 'Find a way into the hall',
  entryLoadout: { hp: 100, armor: 0, ammo: { flare: 8, shell: 16 }, weapons: ['flare', 'scattergun'] }, // arriving from Marrow Quay with the scattergun
  ...layers,
  scenery: [
    { kind: 'tower', at: [-8, 40], great: true },
    { kind: 'ferry', at: [1.35, 43.5], yaw: -Math.PI / 2, clear: [-30, -20.5] },
    // both loads travel, and pass over somebody's head: when to shoot is the skill (falls.js)
    { kind: 'crane', at: [13.5, 49.3], scale: 1.3, load: true, turn: [1.5, 2.75, 18] },
    { kind: 'hoist', at: [31.53, 41], yaw: 0, scale: 0.78, load: true, slide: [2.2, 15.8, 15] },
    { kind: 'town', at: [36, -14], yaw: 0, w: 110, rows: 3, seed: 31, rise: 6 },
    { kind: 'lighthouse', at: [-38, 66] },
    { kind: 'sign', at: [14.4, 42.5], y: 0, yaw: -Math.PI / 2, text: 'CUSTOMS HALL >', back: '< FERRY' },
  ],
  // the windows of the bond store look out on the excise man's strip of quay: a shot goes through them, both ways (panes.js)
  windows: [30, 31, 32].map((z) => ({ at: [2, z], n: [1, 0], w: 1.36, y: [2.12, 3.92], ...(z === 31 ? { bare: true } : {}) })),
  // the papers the steel door in Dispatch asks for (forms.js): where each hangs or stands, and the room its empty slot names
  forms: {
    secret: 'seven-forms',
    of: [
      { id: 'notice', room: 'VESTIBULE', where: 'downstairs, on the vestibule wall by the front door', at: [44, 1.55, 84.75], n: [-1, 0] },
      { id: 'bond', room: 'BOND STORE', where: 'downstairs, on the desk in the bond store', at: [15.36, 1.92, 65], n: [1, 0], on: 'desk' },
      { id: 'heavy', room: 'LONG ROOM', where: 'downstairs, on a stand in the long room', at: [69.2, 1, 78.5], n: [0, -1], on: 'stand' },
      { id: 'gallery', room: 'GALLERY', where: 'upstairs, on the gallery wall', at: [62.4, 4.55, 60], n: [0, 1] },
      { id: 'stacks', room: 'READING ROOM', where: 'upstairs, on the wall of the reading room', at: [66, 4.55, 40.4], n: [-1, 0] },
      { id: 'ironkey', room: 'THE KEY', where: 'upstairs, at the far end of the stacks, west side', at: [48, 4.55, 43.2], n: [1, 0] },
      { id: 'arrival', room: 'COLLECTORS', where: "upstairs, on the west wall of the Collectors' office", at: [76, 4.55, 54.5], n: [1, 0] },
    ],
  },
  secrets: [
    {
      id: 'lost-property',
      panel: [19, 39],
      cells: [
        [19, 38],
        [19, 37],
      ],
      tease: 'Nobody has collected the lost property.',
    },
  ],
  messages: [
    {
      id: 'yard',
      at: [3, 44],
      radius: 3,
      speaker: 'SIGNAL HOUSE',
      text: "Calder, I have the plan sheet, room by room. I can tell you where things are. I can't tell you what is standing in them. It is the same bell: the tide took you round the point.",
    },
    {
      id: 'bond',
      at: [8, 33],
      radius: 3,
      speaker: 'BOND STORE LOG',
      text: 'Riveters for the dock crews, sealed until the Tide Board signs. Nobody signed. Two ropes hold the rum. Cut either and all of it rolls: stand clear.',
    },
    {
      id: 'heavy',
      at: [35, 38],
      radius: 2,
      speaker: 'CUSTOMS NOTICE',
      text: 'Item 1: one pod, iron-bound, not to be opened. Item 2: contents, one church bell, occupied. It comes down with the key.',
    },
    {
      id: 'notice',
      at: [19, 43],
      radius: 2.5,
      speaker: 'CUSTOMS NOTICE',
      text: 'All persons received will be counted. All persons counted will be processed. Please do not ring the bells.',
    },
    {
      id: 'hall',
      at: [26, 44],
      radius: 4,
      speaker: 'INES',
      text: "They queued. They hung them up where they stood, and they're still queuing.",
    },
    { id: 'gallery', at: [31, 31], radius: 3, speaker: 'REGISTER', text: 'Last page. 212 received, 424 processed. The second count is the Graft.' },
    { id: 'again', at: [35, 31], radius: 1.6, speaker: 'INES', text: 'One of me came in. That board says different, and it is still going up.' },
    { id: 'registry', at: [35, 19], radius: 4, speaker: 'INES', text: 'They take people. Then they file them.' },
    // (hers, and no paper: the seven papers of the house are the seven the steel door asks for)
    {
      id: 'dispatch',
      at: [50, 17],
      radius: 2.2,
      speaker: 'INES',
      text: 'Ten of them, checked and hung for the evening line. The key of the shutter is in the middle. Of course it is.',
    },
    { id: 'stacks', at: [32, 20], radius: 2.4, speaker: 'REGISTRY NOTICE', text: 'The stacks are not bolted down. Do not lean on the files.' },
    { id: 'ironkey', at: [24, 20], radius: 2, speaker: 'COUNTER-BOOK', text: "Final entry: 'Tone verified.' Then the ink stops, mid-word." },
    {
      id: 'arrival',
      at: [38, 26.6],
      radius: 1.9,
      speaker: 'ARRIVAL FORM',
      text: "No. 213. Name: Calder, Ines. Trade: Tide-Warden. Came by: the last ferry. Processed: tonight. The ink hasn't dried.",
    },
    {
      id: 'motor',
      at: [20, 35],
      radius: 1.4,
      speaker: 'INES',
      text: 'A motor, with a ticket on it. Somebody handed in half a riveter, and nobody came for it.',
    },
    { id: 'vest', at: [1, 31], radius: 1.4, speaker: 'INES', text: 'His own bit of quay. A chair, a bottle, and a vest he took off to be comfortable.' },
    { id: 'letters-up', at: [0, 0], radius: 0.1, speaker: 'INES', text: 'Something rolled up, down in the Long Room.' },
    {
      id: 'letters',
      at: [36, 50.4],
      radius: 1.6,
      speaker: 'DEAD LETTERS',
      text: "To Warden Calder, the Light, Port Marrow. Seven letters, one a year, all in the same hand. All stamped: 'Not known here.'",
    },
    { id: 'forms-in', at: [54, 24.4], radius: 1.6, speaker: 'INES', text: 'A hook for every number up to mine. The others are empty. My tag is still on it.' },
  ],
  triggers: [
    // every doorway counts her again (src/render/tally.js reads these; the number on the wall is 213 and one for each)
    ...[
      ['bond', 8, 35, 1.6],
      ['vestibule', 17, 43, 1.4],
      ['hall', 24, 43, 1.8],
      ['gallery', 35, 31, 2.2],
      ['registry', 35, 26, 1.6],
      ['office', 44, 12, 3],
      ['stair', 49, 17, 1.6],
    ].map(([id, x, z, radius]) => ({ id: 'count-' + id, when: 'enter', at: [x, z], radius, do: [{ sound: 'counter_click' }] })),
    { id: 'all-seven', when: ['bond', 'heavy', 'notice', 'gallery', 'stacks', 'ironkey', 'arrival'].map((q) => 'msg:' + q), do: [{ open: [54, 23] }] },
    { id: 'start', when: 'start', do: [{ objective: 'Into the Customs House: the brass key is on the rostrum in the Long Room' }] },
    { id: 'bond-rivets', when: 'enter', at: [8, 29], radius: 1.6, do: [{ objective: 'Rivets in hand: into the vestibule and the hall' }] },
    {
      id: 'brass',
      when: 'key:brass',
      do: [{ shake: 1.6 }, { objective: 'Make it hit a wall, then shoot under the bell. Brass door: on the gallery' }],
    },
    // (he is dead; whoever has been to the registry since knows the way)
    { id: 'worn', when: ['dead:heavy', 'not:after:filed:0', 'not:key:iron'], do: [{ objective: 'Through the brass door, on the gallery' }] },
    { id: 'filed', when: 'enter', at: [35, 24], radius: 2.6, do: [{ objective: 'The iron key is filed at the far end of the stacks, west side' }] },
    { id: 'iron', when: 'key:iron', do: [{ shake: 1.2 }, { objective: 'Iron door, east wall: out through Dispatch' }] },
    { id: 'dispatch', when: 'enter', at: [50, 17], radius: 2.4, do: [{ objective: 'The shutter is locked. Its key stands in the middle of them' }] },
    { id: 'bell', when: 'key:bell', do: [{ shake: 1.6 }, { objective: 'They are all out. The shutter, east end: fight or run' }] },
  ],
  quality: { enemies: [14, 30], botSeconds: [90, 460], mechanics: ['heights', 'triggers', 'keys>=2'], skins: 5 },
};

// PT-021: the props set down in the new bays (after every other entity: no id shifts)
const WIRES = { '49,39': 2.4, '50,33': 4.4, '50,45': 4.4, '28,29': 1.6 }; // (lamps in the bays of the high hall hang on longer wires)
MAP.entities = [
  ...(MAP.entities ?? []),
  ...S.dressing()
    .filter((e) => !(e.kind === 'shelf' && e.at[0] === 23)) // (a window is there now)
    .map((e) => (e.kind === 'lamp' && WIRES[e.at.join()] ? { ...e, wire: WIRES[e.at.join()] } : e)),
  ...X,
];
// ---- PT-021 marks and growth (render-only data, validated by mapformat: what the place has been through, and where the Vael's growth started) ----
MAP.decals = [
  { kind: 'scorch', at: [6, 28], wall: 'north', y: 1.3, size: 1.3 },
  { kind: 'bloodpool', at: [7, 32], size: 1.3 },
  { kind: 'smear', at: [9, 33], rot: 0.5, size: 2.4, h: 0.9 }, // the bond store: the sealed riveters were not left alone
  { kind: 'bloodpool', at: [33, 45], size: 1.5 },
  { kind: 'smear', at: [31, 46], rot: 1.2, size: 2.6, h: 1.0 },
  { kind: 'soot', at: [31, 30], wall: 'north', y: 1.8, size: 2.0 },
]; // the grand hall: the crowd that was counted
// ---- end PT-021 marks and growth ----

// ---- PT-025 (owner, 2026-10-09: ammunition from the dead instead of boxes on the road): the compiler leaves out this map's ammunition boxes in its PUBLIC part (they stay in its secrets); src/engine/drops.js, DROPS in defs.js ----
MAP.drops = { scale: 1 }; // PT-081: the gallery's ambush costs shells; on Hard the slack fell under 1.5

E.apply(MAP); // PT-081: the cracked-wall secret joins the map

// ---- VERSION 11: what is in the three new secrets. After every older thing: no number shifts ----
MAP.secrets.find((s) => s.id === 'seized-goods').tease = 'Customs bricked something up.';
MAP.secrets.push(
  { id: 'excise-quay', panel: [2, 31], cells: [[1, 31], [1, 30], [1, 32]], open: 'shoot', by: 'casks', look: 'window', tease: 'The excise man left his vest outside.' }, // prettier-ignore
  { id: 'dead-letters', panel: [36, 49], cells: [[36, 50], [36, 51]], open: 'switch', look: 'grille', tease: 'The dead letters are still waiting.' }, // prettier-ignore
  { id: 'seven-forms', panel: [54, 23], cells: [[54, 24], [54, 25]], open: 'switch', look: 'forms', tease: 'The steel door is still short of forms.' }, // prettier-ignore
);
const put = (type, kind, x, z, more = {}) => MAP.entities.push({ type, kind, at: [x, z], ...more });
put('pickup', 'armor_vest', 1, 31, { hung: 1.02 }); // (on a nail in a post, dead behind the window, his cap on top of it: from the store somebody seems to stand there)
put('pickup', 'mod_spinup', 20, 34); // in the lost property, a room after the riveter: what you find for a gun you can use for the rest of the level
put('pickup', 'ammo_rivet', 1, 30);
// the post room
put('pickup', 'ammo_shell', 35, 50);
put('pickup', 'ammo_shell', 37, 50);
put('pickup', 'ammo_shell', 37, 51);
// a pile round the brass key: it feeds the scramble, and whoever sees that much for nothing knows what is coming
for (const [kind, x, z] of [
  ['ammo_rivet', 33, 38],
  ['ammo_rivet', 37, 38],
  ['ammo_shell', 33, 40],
  ['ammo_shell', 37, 40],
  ['health_large', 34, 40],
  ['health_large', 36, 40],
  ['health_large', 35, 32],
])
  put('pickup', kind, x, z);
put('pickup', 'health_large', 35, 51);
put('prop', 'lantern', 36, 51);
MAP.entities.push({
  type: 'switch',
  id: 'letters-lever',
  at: [24, 20], // (behind the key: nobody takes the one without seeing the other)
  wall: 'west',
  once: true,
  do: [{ open: [36, 49] }, { sound: 'shutter_up' }, { message: 'letters-up' }],
});
// the best shelf in the house
put('pickup', 'armor_vest', 53, 25);
put('pickup', 'health_large', 55, 25);
put('pickup', 'ammo_rivet', 53, 24);
put('pickup', 'ammo_rivet', 55, 24);
put('pickup', 'ammo_shell', 54, 25);
put('prop', 'lantern', 54, 25);
MAP.version = (MAP.version ?? 0) + 1;
// ---- end VERSION 11 ----

export default MAP;
