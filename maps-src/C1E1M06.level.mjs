// C1E1M06 FERRY TERMINAL (version 7, 2026-12-29, design/LEVEL_6_DESIGN.md): the last boat never left. The quay in front of it lies dry. Take the new gun at the far end of
// it and the tide starts to come and go: whoever is down there when it is deep, it takes, them or you. At the end you want the same water: it lifts you up to the ship.
// Route: the ticket hall -> down on the quay (carbine: the bell, and the sea) -> the luggage shed (iron key: the Warden comes out of his pod) -> over the quay if it is dry,
//        or round by the hall, its gallery and the high wall -> the winch cabin -> the floating stage -> the car deck -> the ship's launch.
// Heights in half metres: quay 0, hall, shed and deck 5, gallery, wall and cabin 11, the crane's platform 16. High water stands at 1.7 m (`tide`, src/engine/springtide.js).
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(72, 46),
  X = [],
  E_ = Math.PI / 2,
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] }),
  one = (x, z) => [x, z, x, z],
  high = (h, ...rects) => rects.forEach((r) => L.height(r, h));

// ---- the sea round it all ----
L.rect([53, 12, 71, 45], '~');
L.rect([53, 1, 71, 11], '~');
// ---- the ticket hall, with the gallery along its north side and the stair up to it at the west end ----
L.room([3, 9, 26, 34], { floor: 'f', wall: 'B', height: 5 });
L.ceiling([3, 9, 26, 34], 10);
high(11, [9, 9, 26, 12]);
L.stairs([3, 9, 8, 12], 'x', 6, 11);
// the ticket office: a box that stands in the gallery, one window of it still lit
L.rect([16, 10, 20, 12], 'W');
L.rect([17, 11, 19, 11], 'c');
high(5, [17, 11, 19, 11]);
L.ceiling([17, 11, 19, 11], 5.5);
L.secretPanel(18, 12);
high(5, one(18, 12));
L.ceiling(one(18, 12), 5.5);
// the porters' cage in the south-east corner: bars toward the hall, a cracked wall toward the shed
L.rect([22, 30, 26, 34], 'I');
L.rect([23, 31, 26, 34], '.');
L.secretPanel(25, 35);
high(5, one(25, 35));
L.ceiling([23, 31, 26, 34], 6);
L.ceiling(one(25, 35), 6);

// ---- the low quay, and three stairs out of it ----
L.room([28, 12, 52, 34], { floor: ':', wall: 'B', height: 0 });
// (three cells wide and no more, all three of the ways in: what is wider is no doorway, and the bell would open the pods of two rooms at once, podroom.js)
L.rect([27, 21, 27, 23], 'f'); // the great arch of the hall
high(5, [27, 21, 27, 23]);
L.ceiling([27, 21, 27, 23], 7.5);
L.stairs([28, 19, 31, 25], 'x', 4, 1);
for (const x of [35, 41, 47]) for (const z of [17, 28]) L.rect(one(x, z), 'B'); // six pillars, with the green line on them
L.rect([53, 12, 53, 16], '~');
L.rect([53, 27, 53, 34], '~');

// ---- the luggage shed ----
L.room([14, 36, 48, 42], { floor: '.', wall: 'W', height: 5 });
L.ceiling([14, 36, 48, 42], 8);
L.door(16, 35);
high(5, one(16, 35));
L.rect([43, 35, 45, 35], '.');
high(5, [43, 35, 45, 35]);
L.ceiling([43, 35, 45, 35], 6.5);
L.stairs([43, 31, 45, 34], 'z', 1, 4);

// ---- the high wall, the winch cabin, the crane's platform, the east stair ----
L.room([28, 8, 52, 11], { floor: ':', wall: 'B', height: 11 });
L.rect([27, 9, 27, 11], 'f');
high(11, [27, 9, 27, 11]);
L.ceiling([27, 9, 27, 11], 9); // (a way through a wall, and not a slot up to the roof)
L.stairs([50, 12, 52, 22], 'z', 10, 0);
L.room([40, 3, 48, 6], { floor: '.', wall: 'W', height: 11 });
L.ceiling([40, 3, 48, 6], 9);
L.door(44, 7, { key: 'iron' });
high(11, one(44, 7));
L.ceiling(one(44, 7), 8);
L.room([28, 3, 31, 6], { floor: ':', wall: 'B', height: 16 });
L.rect([32, 5, 37, 6], ':');
L.rect([37, 7, 37, 7], ':');
L.stairs([32, 5, 37, 6], 'x', 16, 11);
high(11, one(37, 7));

// ---- the floating stage and the ferry ----
// (it begins beside the step that is as high as the sea ever lifts it: at whatever height it floats, one step of the east stair is level with it)
L.rect([53, 17, 55, 26], 'p');
high(0, [53, 17, 55, 26]);
L.rect([56, 13, 68, 33], 'I');
L.room([57, 14, 67, 32], { floor: '.', wall: 'I', height: 5 });
L.ceiling([57, 14, 67, 32], 8.5);
L.rect([56, 22, 56, 24], '.');
high(5, [56, 22, 56, 24]);
L.ceiling([56, 22, 56, 24], 8.5);

// ---- the drain: its bars are in the south wall of the quay, and it climbs to a dry place over high water ----
L.rect([49, 35, 54, 43], 'B');
L.rect([51, 36, 51, 39], 'f');
for (let i = 0; i < 4; i++) high(1 + i, one(51, 36 + i));
L.rect([51, 40, 53, 41], 'f');
high(4, [51, 40, 53, 41]);
L.ceiling([51, 35, 53, 41], 5);
L.secretPanel(51, 35);

// ================================================================ things
// THE HALL. Seven who were told to wait here, and do; between you and the way out, their luggage, stacked higher than the lamps
for (let i = 0; i < 7; i++) man('tollbearer', 10 + i * 1.5 - (i % 2) * 0.5, 16 + (i % 2) * 0.4, { facing: 'east' });
for (const z of [18, 20]) for (let x = 11; x < 19; x++) prop('stack', x, z, { row: z === 18 ? 'A' : 'B' }); // (shot from behind, a row goes over on the queue; and the second takes the first along)
man('bellhand', 13, 11, { job: 'count', facing: 'south' }); // he counts them, from the gallery
man('tollbearer', 7, 25, { job: 'scrub', facing: 'west' });
pod('tollbearer', 8, 29);
pod('gaunt', 5, 31, 2);
pod('tollbearer', 14, 31);
pod('tollbearer', 18, 25, 2);
pod('gaunt', 22, 27, 2);
pod('tollbearer', 23, 16);
pod('gaunt', 21, 21, 2);
pod('bellhand', 23, 11);
for (const [x, z] of [[6, 27], [7, 27], [11, 27], [12, 27], [16, 28], [17, 28], [11, 23], [12, 23]]) prop('pew', x, z); // prettier-ignore
for (const [x, z] of [[5, 15], [24, 23], [20, 33]]) prop('cart', x, z); // prettier-ignore
prop('crate', 5, 33, { supply: true });
prop('crate', 25, 10, { supply: true });
prop('crate2', 4, 33);
prop('crate2', 25, 28);
pick('health_small', 9, 24);
pick('health_large', 15, 22);
pick('ammo_shell', 13, 22);
pick('health_large', 24, 22);
pick('armor_vest', 26, 22); // on the way down to the quay
// the lit window: what shows in it, and what is behind it
prop('lantern', 18.6, 11.2, { tint: 'warm' });
pick('armor_vest', 17, 11);
prop('crate', 19, 11, { supply: true });
// the cage
prop('lantern', 26, 32, { tint: 'teal' });
pick('ld_pen_rivet', 25, 32);
pick('ammo_rivet', 24, 33);
prop('crate2', 26, 34);
for (const x of [36, 37]) prop('solid', x, 9); // (the foot of the crane)

// THE QUAY. Four cars that never got aboard, a fifth in the air over them
for (const [x, z, i] of [[32, 28, 0], [38, 21, 1], [44, 25, 2], [48, 19, 3]]) for (const k of [0, 1]) prop('solid', x + (i % 2 ? 0 : k), z + (i % 2 ? k : 0)); // prettier-ignore
man('tollbearer', 37, 24, { job: 'haul', facing: 'east' });
man('tollbearer', 43, 21, { job: 'scrub', facing: 'east' });
man('bellhand', 38, 15, { job: 'count', facing: 'west' }); // he guides the load in: he stands under it
pod('tollbearer', 34, 14);
pod('gaunt', 33, 22, 2);
pod('gaunt', 38, 31, 2);
pod('tollbearer', 40, 25);
// what the new gun wakes: the bell rings, and they come at you over twenty-five metres of open stone, which is what it is for
pod('tollbearer', 44, 15, 2, { waits: 'carbine' });
pod('gaunt', 37, 26, 2, { waits: 'carbine' });
pod('tollbearer', 42, 32, 2, { waits: 'carbine' });
pick('weapon_carbine', 49, 25);
pick('ammo_round', 49, 28);
pick('health_large', 46, 25);
prop('crate', 33, 32, { supply: true });
prop('crate', 48, 14, { supply: true });
for (const [x, z] of [[30, 13], [40, 13], [30, 33], [46, 33]]) prop('barrel', x, z); // prettier-ignore
for (const z of [29, 32]) prop('bollard', 52.3, z);

// THE SHED. The key hangs over the desk at the far end, and he hangs between it and both doors
man('tollbearer', 22, 39, { job: 'haul', facing: 'west' });
man('tollbearer', 31, 38, { job: 'haul', facing: 'east' });
man('tollbearer', 45, 41, { job: 'count', facing: 'west' });
pod('gaunt', 16, 40, 2); // (where the luggage comes down)
pod('tollbearer', 27, 37, 2);
pod('wardengraft', 33, 40, 1, { waits: 'iron' });
pod('tollbearer', 39, 41, 1, { waits: 'iron' });
pod('gaunt', 31, 37, 2, { waits: 'iron' });
for (const [x, z] of [[20, 38], [20, 39], [28, 40], [28, 41], [36, 36], [37, 36]]) prop('crate2', x, z); // prettier-ignore
for (const [x, z] of [
  [30, 38],
  [35, 41],
  [22, 41],
])
  prop('barrel', x, z, { volatile: true }); // lamp oil, nobody's luggage: three of them among the pods
for (const x of [24, 25, 38]) prop('shelf', x, 42);
for (const z of [37, 38, 39, 40, 41]) prop('cases', 14, z, { row: 'pile', yaw: Math.PI / 2 }); // everything two hundred and six people were told they could fetch later, up to the beams: one shot brings it down (luggagehill.js)
prop('shelf', 30, 36);
pick('key_iron', 47, 39);
prop('table', 47, 38);
prop('crate', 47, 42, { supply: true });
prop('crate', 16, 42, { supply: true });
pick('health_large', 43, 36);
pick('armor_vest', 46, 39); // beside the key: she knows what hangs behind her
pick('ammo_round', 39, 42);
pick('health_large', 38, 39);
pick('health_small', 24, 39);

// what the iron key wakes: they stand between the shed and every other stair, and so does the sea (turn.key: it comes when she steps down with the key)
pod('tollbearer', 40, 30, 2, { waits: 'iron' });
pod('gaunt', 44, 19, 2, { waits: 'iron' });
pod('tollbearer', 48, 27, 2, { waits: 'iron' });
pod('bellhand', 37, 19, 1, { waits: 'iron' });
pod('tollbearer', 34, 32, 1, { waits: 'iron' });
// and for whoever goes the dry way round: the hall is not empty the second time
pod('tollbearer', 20, 29, 2, { waits: 'iron' });
pod('gaunt', 13, 10, 2, { waits: 'iron' });
pod('bellhand', 5, 18, 1, { waits: 'iron' });
prop('solid', 46, 3); // the drum of the winch, beside its lever
// THE HIGH WALL. The crane driver still swings the last car in and out; the winch is behind him
man('bellhand', 34, 9, { job: 'haul', facing: 'south' });
pod('tollbearer', 46, 9, 2, { waits: 'iron' });
pod('tollbearer', 31, 9, 1, { waits: 'iron' });
pod('gaunt', 41, 10, 2, { waits: 'iron' });
pick('health_large', 38, 9);
pick('ammo_round', 46, 4);
pick('health_small', 41, 5);
prop('crate', 48, 3, { supply: true });
prop('table', 41, 3);
prop('barrel', 29, 11);
prop('barrel', 43, 10, { volatile: true }); // for the winch: beside the pods, and so are you
prop('barrel', 48, 10, { volatile: true });
prop('crate2', 49, 8);
pick('armor_vest', 29, 4); // the crane's platform: over everything
pick('ammo_shell', 30, 5);

// THE CAR DECK. Two cords of them, one down each side, over the seats of the cars
const DECK = [['tollbearer', 2], ['gaunt', 2], ['tollbearer', 1], ['bellhand', 1]]; // prettier-ignore
DECK.forEach(([k, n], i) => {
  pod(k, 58 + i * 2, 17, n, { strung: true });
  pod(DECK[3 - i][0], 58 + i * 2, 29, DECK[3 - i][1], { strung: true });
});
// and those at the stern, who let nobody down to the launch: they know the key when they see it
for (const [k, x, z, n] of [['gaunt', 66, 16, 2], ['tollbearer', 66, 19, 1], ['tollbearer', 66, 27, 1], ['gaunt', 66, 30, 2]]) pod(k, x, z, n, { waits: 'iron', guards: true }); // prettier-ignore
man('tollbearer', 63, 23, { job: 'scrub', facing: 'east' });
man('bellhand', 65, 20, { job: 'count', facing: 'east' });
man('tollbearer', 65, 26, { job: 'count', facing: 'east' });
for (const [x, z] of [[60, 21], [61, 21], [60, 25], [61, 25]]) prop('solid', x, z); // prettier-ignore
for (const [x, z] of [
  [59, 19],
  [64, 18],
  [59, 27],
  [64, 28],
])
  prop('barrel', x, z, { volatile: true }); // what the cars run on, under the two cords
prop('crate', 58, 14, { supply: true });
prop('crate', 67, 32, { supply: true });
pick('health_large', 58, 20);
pick('ammo_round', 58, 26);
X.push({ type: 'exit', dest: 'next', at: [67, 23] });
// behind the grating
pick('health_large', 53, 40);
pick('health_large', 53, 41);
pick('ammo_bolt', 52, 41);
prop('lantern', 51.4, 38.4, { tint: 'teal' });

// lamps
for (const [x, z] of [[8, 15], [15, 24], [22, 24], [10, 32]]) prop('lamp', x, z, { tint: 'warm', wire: 3 }); // prettier-ignore
for (const [x, z] of [[18, 40], [30, 39], [44, 38], [44, 5]]) prop('lamp', x, z, { tint: 'warm' }); // prettier-ignore
for (const [x, z] of [[59, 23], [65, 23], [62, 17], [62, 29]]) prop('lamp', x, z, { tint: 'cool' }); // prettier-ignore
X.push({
  type: 'switch',
  id: 'winch',
  at: [44, 3],
  wall: 'north',
  once: true,
  do: [{ shake: 1.4 }, { sector: { id: 'ramp', to: 'low' } }, { objective: 'The sea is coming in, and the stage with it. Down the east stair, and step on' }],
});

const MAP = {
  id: 'C1E1M06',
  name: 'Ferry Terminal',
  version: 7,
  smash: true,
  peak: 3.5, // (so many come at once here that the full band played half the level: it waits for more than that)
  bell: { first: [8, 29] },
  // the quay bell, across the water behind the ferry's stern
  targets: [{ id: 'bell', at: [55, 3], y: 19, r: 2.9 }], // (where the tower stands: tests/false-walls.test.js)
  // the motor cars that can be blown up (motors.js); how each looks: FERRY.cars in works_ferry.js, in the same order
  motors: [
    { at: [66, 0, 57], turn: 0, kind: 'saloon' },
    { at: [77, 0, 44], turn: Math.PI / 2, kind: 'van' },
    { at: [90, 0, 51], turn: Math.PI, kind: 'tourer' },
    { at: [97, 0, 40], turn: -Math.PI / 2, kind: 'saloon' },
    { at: [122, 2.5, 43], turn: 0, kind: 'saloon' },
    { at: [122, 2.5, 51], turn: 0, kind: 'tourer' },
  ],
  // it does not run before the carbine is taken; the winch hurries it, and lets go of the stage (springtide.js)
  tide: {
    levels: [[0, -0.6], [50, -0.6], [62, 1.7], [77, 1.7], [90, -0.6]], // prettier-ignore
    loop: 92,
    rect: [28, 12, 55, 34],
    turn: { by: 'weapon_carbine', from: 34, winch: 'winch', stage: 'stage', key: 'iron', aboard: [56, 13, 68, 33], steps: [...[19, 20, 21, 22, 23, 24, 25].map((z) => [28, z]), ...[43, 44, 45].map((x) => [x, 34]), [50, 18], [51, 18], [52, 18]] }, // prettier-ignore
  },
  windows: [
    ...[14, 28].map((z) => ({ at: [27, z], n: [-1, 0], w: 1.5, y: [4.1, 6.4] })), // the hall looks down on the quay
    ...[31, 36, 39].map((x) => ({ at: [x, 35], n: [0, 1], w: 1.5, y: [3.7, 5.6] })), // and so does the shed
    { at: [41, 7], n: [0, -1], w: 1.5, y: [6.6, 8.3] },
    { at: [47, 7], n: [0, -1], w: 1.5, y: [6.6, 8.3] },
    { at: [22, 32], n: [1, 0], w: 1.7, y: [3, 5.4], bare: true }, // the bars of the cage
    { at: [24, 30], n: [0, 1], w: 1.7, y: [3, 5.4], bare: true },
    ...[20, 26].map((z) => ({ at: [56, z], n: [1, 0], w: 1.7, y: [3.2, 5.5] })), // the ferry's side: before the stage, so whoever rides it sees in, and shoots in
  ],
  ceilingHeight: 4,
  par: { time: 560 },
  atmosphere: { fog: '#b8c49a', fogDensity: 0.0028, sky: 'bleach', look: 'ferry' },
  intro: { title: 'FERRY TERMINAL', lines: ['The last boat is still at the quay.', 'It never left. Nobody on it did either.'] },
  outro: 'Next: the Signal House. The antenna on the ridge still answers.',
  startFacing: 'east',
  objective: 'Through the ticket hall, down to the quay',
  entryLoadout: {
    hp: 100,
    armor: 0,
    ammo: { flare: 10, shell: 18, rivet: 60, cell: 10, bolt: 5 },
    weapons: ['flare', 'scattergun', 'rivet', 'harpoon', 'boathook', 'arc', 'marlinspike', 'mallet'],
  },
  ...L.layers(),
  sectors: [{ id: 'stage', cells: [17, 18, 19, 20, 21, 22, 23, 24, 25, 26].flatMap((z) => [53, 54, 55].map((x) => [x, z])), low: 0, high: 2.4, speed: 1, start: 'low' }, { id: 'ramp', cells: [22, 23, 24].map((z) => [56, z]), low: 2.5, high: 5.5, speed: 3, start: 'high' }], // prettier-ignore
  secrets: [
    { id: 'window', panel: [18, 12], cells: [[18, 11], [17, 11], [19, 11]], open: 'shoot', look: 'ticket', tease: 'One ticket window still had its light on.' }, // prettier-ignore
    { id: 'cage', panel: [25, 35], cells: [[25, 34], [23, 31], [24, 31], [25, 31], [26, 31], [23, 32], [24, 32], [25, 32], [26, 32], [23, 33], [24, 33], [25, 33], [26, 33], [23, 34], [24, 34], [26, 34]], open: 'shoot', tease: 'The porters locked something in their cage.' }, // prettier-ignore
    { id: 'drain', panel: [51, 35], cells: [[51, 36], [51, 37], [51, 38], [51, 39], [51, 40], [52, 40], [53, 40], [51, 41], [52, 41], [53, 41]], open: 'shoot', look: 'drain', tease: 'A light burned behind the drain, at low water.' }, // prettier-ignore
  ],
  scenery: [
    { kind: 'crane', at: [36.5, 9.2], y: 5.5, yaw: -Math.PI / 2, load: true, turn: [-2.3, -0.85, 15] },
    { kind: 'hoist', at: [22, 40], y: 2.5, yaw: 0, scale: 0.44, load: true, slide: [3, 14.5, 16] }, // in the shed: cases on a rail, over the one whose front is plate
    { kind: 'tower', at: [55, 3], great: true },
    { kind: 'boat', at: [69.4, 23], yaw: 1.4, roll: 1 },
    { kind: 'town', at: [30, -16], yaw: 0, w: 110, rows: 3, seed: 17, rise: 6 },
    { kind: 'lighthouse', at: [92, 40] },
  ],
  messages: [
    { id: 'start', at: [4, 22], radius: 2.6, speaker: 'SIGNAL HOUSE', text: "The town's lit, Calder, and I need you up here. The road's gone. There's a launch on the stern of the ferry." },
    { id: 'board', at: [9, 21], radius: 2.4, speaker: 'TICKET BOARD', text: "ORRIN LINE. ALL SAILINGS CANCELLED. BOARDING BY WARDEN'S ORDER ONLY. REMAIN IN THE HALL." },
    { id: 'quay', at: [29, 22], radius: 2, speaker: 'INES', text: "The quay's dry. I've piloted this harbour eleven years and I have never seen the bottom of those pillars." },
    { id: 'found-carbine', at: [49, 25], radius: 1.4, speaker: 'HARBOUR GUARD', text: "One carbine, one clip in it. No spread: put the round where the head is. Horn means water. Don't be down here." },
    { id: 'horn', at: [0, 0], radius: 0.1, speaker: 'INES', text: 'That horn. Ten seconds and this is the bottom of the harbour again. Up the steps, any steps.' },
    { id: 'cage', at: [21, 31], radius: 2, speaker: 'PORTERS', text: 'LOST PROPERTY. The key is lost as well. Something with a long nose of a round in it, behind the bars.' },
    { id: 'shed', at: [44, 37], radius: 2, speaker: 'SHED SLATE', text: 'WINCH: cabin on the high wall. KEY TO IT: on the desk. Do not take it past the Warden.' },
    { id: 'warden', at: [0, 0], radius: 0.1, speaker: 'INES', text: "Tide-Warden's plate, grown on. Nothing I've got goes in at the front. His back is just a man's." },
    { id: 'winch', at: [44, 5], radius: 1.8, speaker: 'WINCH PLACARD', text: 'FLOATING STAGE. LET GO THE CHAIN ONLY WITH THE TIDE. TWO HANDS. THE STAGE RISES. SO DO YOU.' },
    { id: 'stage', at: [54, 23], radius: 1.4, speaker: 'INES', text: "It floats. All I have to do is stand here and let the sea do the climbing. And look at what's hung up on that deck." },
    { id: 'deck', at: [58, 23], radius: 1.6, speaker: 'PURSER', text: 'Two hundred and six embarked. Two hundred and six counted. None of them would sit down.' },
    { id: 'drain', at: [52, 40], radius: 1.4, speaker: 'INES', text: 'Somebody sat out a tide in here. Two blankets, a stub of candle, and the high-water mark scratched on the wall every day for nine days.' },
    { id: 'office', at: [18, 11], radius: 1, speaker: 'INES', text: 'Forty tickets for the last boat, all stamped, none torn. The clerk left his vest on the hook and his lamp on.' },
    { id: 'crane', at: [30, 5], radius: 1.4, speaker: 'INES', text: "You can see the lot from up here: the hill with its lamps lit, the boat, and the sea making up its mind." },
  ], // prettier-ignore
  triggers: [
    { id: 'start', when: 'start', do: [{ objective: 'Through the ticket hall, down to the quay' }] },
    { id: 'down', when: 'enter', at: [31, 22], radius: 2.4, do: [{ objective: 'A gun by the water. Then the luggage shed, south: the key to the winch' }] },
    { id: 'iron', when: 'key:iron', do: [{ shake: 1.2 }, { message: 'warden' }, { objective: 'Iron key. The winch cabin is up on the high wall, north of the quay' }] },
    { id: 'horn', when: 'horn', do: [{ message: 'horn' }] },
    { id: 'aboard', when: 'enter', at: [58, 23], radius: 2, do: [{ objective: "Through the car deck, to the launch at the stern" }] },
  ], // prettier-ignore
  quality: { enemies: [14, 90], botSeconds: [90, 520], mechanics: ['heights', 'switches', 'sectors', 'triggers'], skins: 5 },
};
MAP.entities = [{ type: 'player', at: [3, 22], facing: 'east' }, ...(MAP.entities ?? []), ...X];
// ammunition comes from the dead (src/engine/drops.js); marked crates always hold some
MAP.drops = { scale: 1, hard: 1.4 };

// what the robot walks: [x, z] = go there and fight, [x, z, 0] = only go there
const hall = [[7, 21], [9, 21], [15, 22], [20, 22], [22, 19], [22, 24], [25, 22], [29, 22]], // prettier-ignore
  quay = [[33, 24], [38, 27], [40, 22], [43, 23], [46, 25], [49, 25], [45, 28, 0], [44, 32], [44, 34]], // prettier-ignore
  key = [[44, 37], [46, 39], [47, 39, 0], [46, 38], [44, 37], { op: 'ebb', min: 12, flank: true }, [44, 34, 0]], // prettier-ignore
  short = [[46, 27, 0], [50, 23, 0], [51, 20, 0], [51, 16], [51, 12, 0], [49, 10]], // over the wet stones
  round = [[38, 39], [31, 39], [26, 38], [23, 39], [17, 38], [16, 36, 0], [16, 34, 0], [16, 32], [8, 24, 0], [4, 16, 0], [3, 12, 0], [8, 11], [12, 10], [15, 9, 0], [21, 9, 0], [25, 11], [29, 10], [36, 10], [42, 10]], // prettier-ignore
  aboard = [[44, 9], [44, 7, 0], [44, 5], { op: 'switch', id: 'winch' }, [44, 8, 0], [49, 10], [51, 11, 0], [51, 16, 0], { op: 'waitsector', id: 'stage', to: 'high' }, [54, 18, 0], [54, 22], { op: 'kill' }, [57, 23], [58, 23], [60, 23], [62, 20], [62, 26], [64, 23], [66, 23, 0], [67, 23, 0]]; // prettier-ignore
export const waypoints = { main: [...hall, ...quay, ...key, ...short, ...aboard], secret: [...hall, ...quay, ...key.slice(0, -2), ...round, ...aboard] };

export default MAP;
