// C1E1M02 CUSTOMS HALL: a key hunt through a looping civic hall with ambush closets.
// New ideas: floor heights (a raised gallery and registry), triggered closets, the iron key, the Riveter driver.
// Route: landing yard -> (bond store: Riveter driver) -> vestibule -> grand hall -> stairs to the gallery (brass key) -> brass door -> registry -> iron key
//        -> iron door -> descending stair corridor -> exit. Secret: the Lost Property office behind the vestibule wall.
import { Level } from '../tools/mapkit/builder.mjs';
import { floorBorder } from '../tools/mapkit/accents.mjs';
import { Shape, laneOf } from '../tools/mapkit/shape.mjs';
import { Encounters } from '../tools/mapkit/encounters.mjs';

const L = new Level(64, 52);

// ---- rooms -------------------------------------------------------------------------------------------------------------
L.room([2, 38, 15, 48], { floor: 's', wall: 'C' }); // landing yard (open air)
L.room([4, 28, 13, 35], { floor: 'f', wall: 'W' });
L.room([8, 36, 8, 36], { floor: 'f', wall: 'W' });
L.door(8, 37); // bond store + its door
L.room([15, 31, 15, 31], { floor: 'f', wall: 'W' });
L.closet(14, 31); // bond-store closet
L.room([17, 40, 21, 46], { floor: 't', wall: 'P' });
L.door(16, 43); // vestibule
L.room([17, 33, 21, 38], { floor: 'f', wall: 'W' }); // lost property (secret)
L.room([23, 30, 47, 48], { floor: 't', wall: 'P' });
L.ceiling([23, 30, 47, 48], 9);
L.door(22, 43); // the grand hall
L.height([23, 30, 47, 32], 6); // gallery, 3 m up
L.stairs([24, 33, 29, 34], 'x', 1, 6);
L.stairs([41, 33, 46, 34], 'x', 6, 1); // west flight up (east), east flight up (west)
for (const x of [28, 33, 38, 43]) {
  L.room([x, 50, x, 50], { floor: 't', wall: 'P' });
  L.closet(x, 49);
} // hall closets (open when the brass key is taken)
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
for (const x of [26, 30, 40, 44]) {
  L.room([x, 6, x, 6], { floor: 'c', wall: 'W', height: 6 });
  L.closet(x, 7);
} // registry closets (open when the iron key is taken)
L.door(47, 17, { key: 'iron' }); // iron door east
L.room([48, 17, 60, 18], { floor: 'g', wall: 'C' });
L.stairs([48, 17, 60, 18], 'x', 6, 0, 2); // the excise stair: 3 m down in twelve cells
L.room([52, 15, 52, 15], { floor: 'g', wall: 'C' });
L.height([52, 15, 52, 15], 4);
L.closet(52, 16);
L.room([56, 20, 56, 20], { floor: 'g', wall: 'C' });
L.height([56, 20, 56, 20], 2);
L.closet(56, 19);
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
// bond store: shelves, the Riveter driver on a table, one guard and a closet Gaunt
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
L.put(15, 31, 'g');
// vestibule
L.putAll('f', [
  [18, 41],
  [20, 41],
]);
L.put(19, 43, 'M');
L.put(19, 45, 't');
L.put(18, 46, 'h');
// lost property (secret): armour, rivets, a big health kit
L.putAll('v', [
  [18, 34],
  [20, 34],
]);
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
L.put(46, 30, 'k');
L.put(24, 31, 'H');
L.put(45, 31, 'v');
L.putAll('r', [
  [25, 32],
  [43, 30],
]);
L.putAll('e', [
  [31, 32],
  [39, 32],
]);
// hall closets (Gaunts)
L.putAll('g', [
  [28, 50],
  [33, 50],
  [38, 50],
  [43, 50],
]);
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
L.put(44, 10, 'i');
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
L.putAll('g', [
  [26, 6],
  [30, 6],
  [40, 6],
  [44, 6],
]);
// excise stair and the exit
L.putAll('t', [
  [52, 15],
  [56, 20],
]);
L.put(62, 16, 'b');
L.put(62, 19, 't');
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
E.dropIn({ at: [40, 31], radius: 2, cells: E.around([40, 31], { n: 2, min: 5, max: 9 }), kind: 'g' }); // PT-081 (the 160 m walk with nothing awake: up the stair, along the gallery to the brass door): two Gaunts come over the balustrade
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
prop('table', 7, 32, { yaw: N_ });
man('tollbearer', 9, 31, { job: 'count' });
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
prop('crate', 35, 39, { supply: true });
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
off([[45, 31]]);
L.put(48, 38, 'v');
prop('crate', 49, 40, { supply: true });
L.ceiling([35, 28, 35, 29], 6); // the brass door is a door, not a gate: the counting board hangs over it
// the registry: stacks back to back with windows down their west aisle, a reading stage at the north end, the iron key up on the registrar's dais
off(box([24, 14, 32, 25]).filter(([x, z]) => L.ob[z][x] === 'F' || (x === 31 && z === 24)));
for (const z of [15, 16, 17, 18, 21, 22, 23, 24]) {
  prop('shelf', 26, z, { yaw: W_ });
  prop('shelf', 27, z, { yaw: E_ });
  prop('shelf', 30, z, { yaw: W_ });
  prop('shelf', 31, z, { yaw: E_ });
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
// (who is there only on Hard: maps-src/skill; Easy and Normal have the same creatures, the owner's rule)
// ---- end VERSION 5 ----

const layers = L.layers();

const MAP = {
  id: 'C1E1M02',
  name: 'Customs Hall',
  version: 5,
  smash: true,
  ceilingHeight: 4.2,
  par: { time: 600 },
  atmosphere: { fog: '#2a3038', fogDensity: 0.012, sky: 'dusk', look: 'longroom' },
  intro: { title: 'CUSTOMS HALL', lines: ['Every ship that ever came to Port Marrow was counted here.', 'The lamps are lit. Nobody lit them.'] },
  outro: 'The counters never did agree on how many of her there were. Next: Fishmarket Rows, where the town tried to run.',
  objective: 'Find a way into the hall',
  entryLoadout: { hp: 100, armor: 0, ammo: { flare: 8, shell: 16 }, weapons: ['flare', 'scattergun'] }, // arriving from Marrow Quay with the scattergun
  ...layers,
  scenery: [
    { kind: 'ferry', at: [1.35, 43.5], yaw: -Math.PI / 2 },
    { kind: 'crane', at: [8.6, 50.3], yaw: Math.PI / 2, load: true },
    { kind: 'hoist', at: [38.6, 39.5], yaw: 0, scale: 0.78, load: true },
    { kind: 'town', at: [36, -14], yaw: 0, w: 110, rows: 3, seed: 31, rise: 6 },
    { kind: 'lighthouse', at: [-38, 66] },
    { kind: 'sign', at: [14.4, 42.5], y: 0, yaw: -Math.PI / 2, text: 'CUSTOMS HALL >', back: '< FERRY' },
  ],
  groups: [
    { name: 'hall-closet', rect: [28, 50, 43, 50] },
    { name: 'reg-closet', rect: [26, 6, 44, 6] },
    { name: 'stair', rect: [52, 15, 56, 20] },
    { name: 'bond-closet', rect: [15, 31, 15, 31] },
  ],
  secrets: [
    {
      id: 'lost-property',
      panel: [19, 39],
      cells: [
        [19, 38],
        [19, 37],
      ],
    },
  ],
  messages: [
    {
      id: 'yard',
      at: [3, 44],
      radius: 3,
      speaker: 'SIGNAL HOUSE',
      text: "Calder, I have the hall's plan sheet. Keys upstairs, registry on the way out. I can tell you where things are. I can't tell you what is standing in them.",
    },
    { id: 'bond', at: [8, 33], radius: 3, speaker: 'BOND STORE LOG', text: 'Riveters for the dock crews, sealed until the Tide Board signs. Nobody signed.' },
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
      text: "Bells. Dozens of them, and every one in tune with the next. That's what wrong sounds like.",
    },
    { id: 'gallery', at: [46, 31], radius: 3, speaker: 'REGISTER', text: 'Last page. 212 received, 424 processed. The second count is the Graft.' },
    { id: 'again', at: [35, 31], radius: 1.6, speaker: 'INES', text: 'One of me came in. That board says different, and it is still going up.' },
    { id: 'registry', at: [35, 26], radius: 3, speaker: 'INES', text: 'They take people. Then they file them.' },
    { id: 'ironkey', at: [44, 12], radius: 3, speaker: 'COUNTER-BOOK', text: "Final entry: 'Tone verified.' Then the ink stops, mid-word." },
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
      ['stair', 58, 17, 1.6],
    ].map(([id, x, z, radius]) => ({ id: 'count-' + id, when: 'enter', at: [x, z], radius, do: [{ sound: 'counter_click' }] })),
    { id: 'start', when: 'start', do: [{ objective: 'Find the brass key upstairs (gallery, east end)' }] },
    {
      id: 'bond-rivets',
      when: 'enter',
      at: [8, 29],
      radius: 1.6,
      do: [{ open: [14, 31] }, { wake: 'bond-closet' }, { objective: 'Rivets in hand: into the vestibule and the hall' }],
    },
    {
      id: 'brass',
      when: 'key:brass',
      do: [
        { open: [28, 49] },
        { open: [33, 49] },
        { open: [38, 49] },
        { open: [43, 49] },
        { wake: 'hall-closet' },
        { shake: 1.2 },
        { objective: 'The closets are open. Then the brass door on the gallery' },
      ],
    },
    {
      id: 'iron',
      when: 'key:iron',
      do: [
        { open: [26, 7] },
        { open: [30, 7] },
        { open: [40, 7] },
        { open: [44, 7] },
        { wake: 'reg-closet' },
        { shake: 1.2 },
        { objective: 'Iron door, east wall: get out' },
      ],
    },
    { id: 'stair', when: 'enter', at: [54, 17], radius: 2.5, do: [{ open: [52, 16] }, { open: [56, 19] }, { wake: 'stair' }] },
  ],
  quality: { enemies: [30, 46], botSeconds: [90, 420], mechanics: ['heights', 'closets', 'triggers', 'keys>=2'], skins: 5 },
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
MAP.drops = { scale: 1.15 }; // PT-081: the gallery's ambush costs shells; on Hard the slack fell under 1.5

E.apply(MAP); // PT-081: the cracked-wall secret joins the map

export default MAP;
