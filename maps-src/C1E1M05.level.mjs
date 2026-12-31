// C1E1M05 LAMPLIGHTER HILL (version 7, 2026-12-25, design/LEVEL_5_DESIGN.md): the hill is the weapon. Whoever stands higher wins, and everything that goes over an edge
// goes all the way down. A horseshoe round one open ravine: up the west arm, across the head of it, along the east arm to a beacon that stands right over where you began,
// so that every place looks across at the others and at Port Marrow. Whoever is pushed over falls (`edges`, src/engine/tumble.js).
// Route: the harbour road (harpoon rifle) -> the Long Stair -> Rope Street -> the churchyard (mallet) -> the winch yard (iron key) -> the last stair -> the upper street ->
//        the gate -> the summit (the beacon) -> out.
// Rounds to fight in (version 6): the lane beside Rope Street and the court behind its houses; the goods shed in the winch yard; the last stair or the back stair between
// the houses; the front stair on to the roof; the garden stair or the steps to the summit. Two graves in the churchyard are not graves (pods.js `grave`).
// Heights in half metres: road and ravine 0, terrace 12, churchyard 24, chapel roof 30, winch yard 32, upper street 44, its roofs 49, summit 52.
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(54, 70),
  X = [], // the things that carry more than a letter can say
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  over = (hatch, x, z, out, n = 1, more = {}) => pod(hatch, x, z, n, { out, ...more }), // it hangs out over the drop: shot, whoever is in it goes all the way down
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] }),
  one = (x, z) => [x, z, x, z],
  ground = (h, floor, ...rects) => rects.forEach((r) => (L.rect(r, floor), L.height(r, h)));

// ---- the sea, round the south and the east ----
L.rect([0, 66, 53, 69], '~');
L.rect([52, 57, 53, 69], '~');
// ---- the harbour road, and the ravine that opens on to it ----
ground(0, ':', [5, 57, 35, 65]);
ground(0, 'm', [22, 24, 36, 58]); // (as far as the foot of the summit's cliff)
L.rect([29, 27, 30, 56], 'b');
// ---- the Long Stair, open to the ravine on its right hand; the terrace over the road ----
ground(12, 's', [5, 36, 21, 44], [5, 45, 18, 56]);
L.rect([19, 45, 21, 56], ':');
L.stairs([19, 45, 21, 56], 'z', 12, 1);
// ---- Rope Street: six metres up in twenty-four, two doorways to step into; the oil store behind the lower one ----
L.rect([11, 24, 14, 35], ':');
L.stairs([11, 24, 14, 35], 'z', 24, 13);
// the lane beside it, behind one row of houses: a way up out of sight of the oil
ground(22, ':', [15, 26, 15, 26]);
ground(21, ':', [15, 27, 15, 27]);
ground(14, ':', [15, 34, 15, 34]);
ground(13, ':', [15, 35, 15, 35]);
L.rect([16, 25, 16, 35], ':');
L.stairs([16, 25, 16, 35], 'z', 23, 13);
L.wall([15, 28, 15, 33], 'P');
// the upper doorway is a way through, by a court behind the houses, to the corner of the churchyard
ground(21, ':', [9, 27, 10, 28]);
ground(22, ':', [7, 27, 8, 28]);
ground(23, ':', [7, 26, 8, 26]);
ground(24, ':', [7, 24, 8, 25]);
ground(16, ':', [9, 32, 10, 33]);
ground(16, 'f', [5, 31, 7, 34]);
L.ceiling([5, 31, 7, 34], 10.6);
L.secretPanel(8, 32);
L.ceiling(one(8, 32), 10.6);
// ---- the churchyard, and the chapel: a solid thing, its roof is a place to stand ----
ground(24, '7', [5, 8, 19, 23], [20, 12, 27, 23], [15, 24, 21, 24]);
ground(23, ':', one(15, 25));
L.wall([10, 22, 13, 22], 'T');
ground(26, '7', [5, 8, 9, 11]); // the old ground, a metre up: one of the two graves is on it
ground(25, '7', [10, 9, 10, 10]);
ground(30, 's', [17, 26, 21, 35]);
L.rect([17, 25, 21, 25], '7');
L.stairs([17, 25, 21, 25], 'x', 25, 29);
L.wall([11, 14, 13, 15], 'T'); // two crypts: what stands behind one is not hit from the lane
L.wall([22, 15, 24, 16], 'T');
L.wall([13, 11, 15, 12], 'T'); // and two more, so that every corner of the yard has something to run round
L.wall([11, 19, 13, 20], 'T');
L.rect([20, 8, 27, 11], ':'); // (up to the yard)
L.stairs([20, 8, 27, 11], 'x', 25, 32);
// ---- the winch yard; the cage down to the ravine in its tower ----
ground(32, ':', [28, 6, 46, 23]);
L.wall([42, 6, 46, 13], 'B');
ground(32, 'f', [43, 7, 45, 12], one(42, 9)); // the winch house: a door that stands open, two holes to look out of
L.ceiling([43, 7, 45, 12], 19.5);
L.ceiling(one(42, 9), 18.5);
// the goods shed: a floor a metre and a half up under a roof on posts, steps at both ends; run round it, or stand on it
ground(35, 'f', [32, 12, 38, 15]);
L.ceiling([32, 12, 38, 15], 20.5);
ground(34, ':', [31, 13, 31, 14], [39, 13, 39, 14]);
ground(33, ':', [30, 13, 30, 14], [40, 13, 40, 14]);
L.wall([33, 18, 35, 18], 'B'); // its wing: the mouth of the corner is ten metres wide, and he stands in it
L.wall([35, 19, 35, 23], 'B'); // the engine wall: behind it is the corner by the edge where the key hangs, open to the yard on one side
L.rect([32, 24, 36, 26], 'B');
ground(0, 'g', [33, 24, 34, 25]); // (its floor is the cage: a sector)
L.ceiling([33, 24, 34, 25], 20);
L.door(33, 26, { remote: true });
L.height(one(33, 26), 0);
// ---- the last stair, the upper street and the roofs over it ----
L.rect([37, 24, 40, 35], ':');
L.stairs([37, 24, 40, 35], 'z', 33, 44);
ground(28, 's', [36, 29, 36, 31]); // a ledge under the stair: you see it from above, step down to it, and the only way on is down
// and the back stair, between the houses: the same height by another way, two men wide
L.rect([45, 24, 46, 35], ':');
L.stairs([45, 24, 46, 35], 'z', 33, 44);
ground(38, 'f', [42, 28, 43, 30]); // the lamplighter's locker, behind a panel in the wall of the stair
L.ceiling([42, 28, 43, 30], 21.8);
L.secretPanel(41, 29);
L.ceiling(one(41, 29), 21.8);
ground(44, ':', [37, 36, 50, 48]);
const ROOFS = [[41, 33, 44, 36], [37, 42, 39, 44], [46, 39, 49, 42]]; // prettier-ignore
ground(49, 's', ...ROOFS);
L.stairs([38, 45, 39, 48], 'z', 48, 45); // steps at the back of the second house, up to the men on the hoist
L.stairs([41, 37, 44, 37], 'x', 45, 48); // a stair along the front of the first house, up on to its roof
L.wall([37, 49, 51, 49], 'T');
L.door(43, 49, { key: 'iron' });
ground(44, '7', [37, 50, 45, 50], [37, 51, 41, 52]);
L.rect([42, 51, 45, 58], ':');
L.stairs([42, 51, 45, 58], 'z', 45, 52);
// the keeper's garden stands between the steps and a stair of its own along the edge
ground(52, '7', [39, 53, 41, 58]);
L.rect([37, 52, 38, 58], ':');
L.stairs([37, 52, 38, 58], 'z', 45, 51);
L.rect([46, 50, 51, 58], 'T');
ground(44, '7', [46, 50, 48, 52]); // room to go round him: the gate yard is no corner to be held in
// ---- two houses on the terrace, and the drum of the beacon ----
L.wall([7, 46, 10, 49], 'P');
L.wall([13, 39, 16, 41], 'B');
// ---- two doors the lamps open (hillrooms.js): under one lamp, and beside the last steps for three ----
ground(12, 'f', [14, 40, 15, 40]);
L.secretPanel(14, 41);
L.height(one(14, 41), 12);
L.ceiling([14, 40, 15, 40], 9.6);
L.ceiling(one(14, 41), 9.6);
ground(50, 'f', [47, 55, 49, 57]);
L.secretPanel(46, 56);
L.height(one(46, 56), 50);
L.ceiling([47, 55, 49, 57], 29);
L.ceiling(one(46, 56), 29);
// ---- the summit ----
ground(52, '7', [36, 59, 51, 65]);
L.wall([39, 61, 40, 62], 'T');
L.wall([46, 61, 46, 62], 'T'); // what is left of the old signal house

// ================================================================ things
L.put(7, 61, '@');

// the road
prop('pod', 24, 58, { hatch: 'tollbearer' });
pick('weapon_harpoon', 18, 62);
man('tollbearer', 28, 59, { job: 'haul', facing: 'north' });
man('tollbearer', 30, 60, { job: 'haul', facing: 'north' });
man('gaunt', 33, 62, { job: 'scrub' });
prop('crate', 11, 64, { supply: true });
for (const [x, z] of [
  [8, 57],
  [9, 57],
  [45, 9],
  [45, 10],
])
  prop('solid', x, z, z === 57 ? { body: x === 8 ? [[16.25, 114, 18, 115.05], [16.25, 115, 16.4, 116]] : [[18, 114, 19.75, 115.05], [19.6, 115, 19.75, 116]] } : {}); // the watchman's hut, open in front: its walls and what stands in it; the winch
for (const [x, z] of [
  [41, 33],
  [47, 39],
  [32, 12],
  [38, 12],
  [32, 15],
  [38, 15],
  [35, 12],
  [35, 15],
])
  prop('post', x, z); // chimneys; the posts of the shed
prop('solid', 17, 17); // the dead yew of the churchyard
pick('health_small', 20, 60);
// the file: eight pods over the road, and one stair down to you
for (const [k, x, n] of [['tollbearer', 18, 2], ['bellhand', 16], ['tollbearer', 14], ['tollbearer', 12, 2], ['bellhand', 9], ['tollbearer', 7, 2]]) over(k, x, 56, 's', n ?? 1, { waits: 'harpoon' }); // prettier-ignore
for (const [k, x, z, n] of [
  ['gaunt', 14, 52, 2],
  ['gaunt', 6, 53],
])
  pod(k, x, z, n ?? 1, { waits: 'harpoon' });
// the terrace behind them
for (const [k, x, z, n] of [
  ['gaunt', 12, 37, 2],
  ['bellhand', 11, 44],
])
  pod(k, x, z, n ?? 1);
over('tollbearer', 21, 38, 'e', 2);
man('tollbearer', 16, 37, { job: 'haul', facing: 'south' });
man('bellhand', 9, 40, { job: 'count', facing: 'east' });
prop('crate', 5, 37, { supply: true });
pick('health_large', 20, 40);
// Rope Street: the casks at the top of it
for (const x of [11, 12, 13, 14]) prop('casks', x, 23, { row: 'oil' });
for (const [k, x, z, n] of [['tollbearer', 13, 33], ['gaunt', 11, 30, 2], ['gaunt', 13, 28, 2], ['bellhand', 11, 25], ['gaunt', 16, 29], ['tollbearer', 8, 26]]) pod(k, x, z, n ?? 1); // prettier-ignore
pick('weapon_mallet', 17, 24);
// whoever comes up it behind you, when you have taken the mallet
for (const [k, x, z, n] of [['gaunt', 14, 38, 2], ['gaunt', 16, 33], ['bellhand', 12, 33]]) pod(k, x, z, n ?? 1, { waits: 'mallet' }); // prettier-ignore
// the churchyard
pod('sexton', 25, 18, 1, { waits: 'mallet' }); // one grave opens when you take his mallet, the other when you come near it
pod('sexton', 8, 10, 1, { waits: 'mallet', guards: true });
man('tollbearer', 15, 16, { job: 'haul', facing: 'south' });
man('tollbearer', 8, 18, { job: 'haul', facing: 'east' });
pod('gaunt', 26, 14, 2);
// (and in front of you as well: the lamplighter's oil stands about among them)
// three of them in one bunch, right in front of the hammer: its first blow shows what it is for (2026-12-29; two of the three used to come up the road)
for (const [k, x, z, n] of [['bellhand', 23, 21], ['tollbearer', 19, 21, 3]]) pod(k, x, z, n ?? 1, { waits: 'mallet' }); // prettier-ignore
// and the far half of it lets you come: they open one after the other as you get to them, not all twelve on the doorstep
for (const [k, x, z, n] of [['tollbearer', 8, 13, 2], ['gaunt', 16, 9, 2], ['gaunt', 24, 12, 2]]) pod(k, x, z, n, { waits: 'mallet', guards: true }); // prettier-ignore
for (const [x, z] of [
  [9, 14],
  [18, 10],
  [14, 18],
])
  prop('barrel', x, z, { volatile: true });
over('tollbearer', 25, 23, 's', 2);
over('bellhand', 21, 31, 'e'); // on the chapel
pick('armor_vest', 18, 24); // beside the mallet: ten pods open for it
pick('armor_vest', 19, 31); // up on the chapel: from there the rifle has the whole ravine
prop('crate', 20, 34, { supply: true });
pick('health_large', 15, 24);
pick('health_small', 19, 12);
pick('health_small', 25, 9);
// the ravine: whoever goes down there, by the cage or by a wrong step, is not alone, and there is something in it
for (const [k, x, z, n] of [['bellhand', 33, 37], ['bellhand', 27, 31], ['gaunt', 24, 46, 2]]) pod(k, x, z, n ?? 1); // prettier-ignore
pick('health_large', 24, 26);
pick('health_large', 16, 27); // in the lane under the chapel
prop('crate', 27, 25, { supply: true });
for (const [x, z] of [
  [25, 45],
  [32, 36],
])
  prop('barrel', x, z, { volatile: true });
// the winch yard
pick('health_large', 30, 14); // the breath between the churchyard and the yard
pick('key_iron', 29, 22);
prop('post', 28, 22); // what it hangs from, with the slate on it (works_hill.js keyPost)
pick('armor_vest', 32, 20); // before your feet as you turn round with it: the yard wakes for that key (two metres to the side, robots ran past it to their deaths)
man('tollbearer', 44, 8, { job: 'haul', facing: 'south' });
pod('gaunt', 44, 11, 2); // they come out by the holes
prop('crate', 45, 7, { supply: true });
pick('health_large', 45, 12);
pick('ammo_bolt', 43, 12);
man('bellhand', 37, 13, { job: 'count', facing: 'west' }); // on the shed's own floor
man('tollbearer', 36, 17, { job: 'haul', facing: 'west' });
pod('gaunt', 34, 14, 2);
pod('bulwark', 31, 18, 1, { waits: 'iron' }); // in the mouth of the corner: with the key in your hand there is a cliff behind you and him in front
pod('gaunt', 40, 19, 2, { waits: 'iron' });
prop('barrel', 38, 17, { volatile: true });
pod('bellhand', 45, 17, 2);
pod('bellhand', 33, 8);
over('bellhand', 29, 23, 's');
prop('crate', 42, 22, { supply: true });
pick('health_large', 39, 22);
pick('health_large', 36, 16); // in the open where the yard's fight comes together (hands need longer at a gun since the reloads were slowed)
pick('armor_vest', 39, 34); // on the way in under the nests
// the upper street and its nests
for (const [x, z] of [[42, 33], [37, 42], [47, 40]]) man('bellhand', x, z, { facing: 'north' }); // prettier-ignore
// two of them still at the rope of the oil hoist: four casks in a net, on a rail from the roof over the street
man('tollbearer', 41, 42, { job: 'haul', facing: 'east' });
man('tollbearer', 42, 44, { job: 'haul', facing: 'north' });
man('bellhand', 40, 39, { job: 'count', facing: 'north' }); // and one in the road, counting what came down it
for (const x of [39, 43]) prop('solid', x, 43); // (its frame and its leg)
for (const [k, x, z, n] of [
  ['gaunt', 49, 46, 2],
  ['gaunt', 48, 37],
])
  pod(k, x, z, n ?? 1, { waits: 'iron' }); // they come down the stair as you start up it
pod('gaunt', 41, 47, 2);
over('tollbearer', 37, 39, 'w', 2);
over('tollbearer', 37, 47, 'w', 2);
pod('gaunt', 44, 47);
pod('bellhand', 45, 31, 1, { waits: 'iron' }); // on the back stair
prop('crate', 43, 34, { supply: true }); // on the first roof
prop('crate', 37, 45, { supply: true }); // in the corner behind the house
pick('health_large', 48, 44);
pick('health_large', 40, 36);
// the summit: they guard the light, and open one after the other as you come up to it with the key of the gate. The lever is at the back of the tower, and the beacon
// stills every pod that is still shut: the sooner there is fire, the fewer of them you meet
pod('bulwark', 45, 63, 1, { waits: 'iron', guards: true });
for (const [k, x, z, n] of [['gaunt', 50, 62, 2], ['bellhand', 49, 64], ['tollbearer', 47, 64], ['bellhand', 41, 64], ['gaunt', 38, 64]]) pod(k, x, z, n ?? 1, { waits: 'iron', guards: true }); // prettier-ignore
over('tollbearer', 36, 63, 'w', 2);
over('tollbearer', 36, 60, 'w');
man('tollbearer', 43, 55, { facing: 'north' });
man('bellhand', 40, 54, { facing: 'north' }); // in the garden, over the gate
prop('crate', 48, 52, { supply: true });
pick('health_large', 43, 52);
pick('ammo_bolt', 41, 52);
pick('ammo_flare', 41, 63);
// the oil store and the locker
prop('crate', 5, 32, { supply: true });
prop('lamp', 6, 32); // (it is what shows through the boards)
pick('armor_vest', 6, 33);
pick('ammo_crate', 5, 34);
prop('crate', 36, 30, { supply: true });
prop('lamp', 43, 29);
prop('lamp', 15, 40, { tint: 'warm' }); // the two rooms the street lamps open: somebody left them lit
prop('lamp', 48, 56, { tint: 'warm' });
prop('lantern', 36, 31.3, { yaw: Math.PI, tint: 'warm' }); // the ledge under the small hoist: from the stair it is a lit place with a crate on it, and no black hole
pick('ammo_shell', 43, 28);
pick('ammo_flare', 42, 28); // his oil
pick('ammo_bolt', 42, 30);
pick('health_large', 43, 30);
// (at the bottom: oil for the lamps, and something for the way back up: going down there pays)
pick('ammo_flare', 35, 29);
pick('health_large', 35, 31);
pick('ammo_flare', 7, 33);
pick('ammo_flare', 16, 21);
pick('ammo_flare', 47, 45);
X.push({ type: 'exit', dest: 'next', at: [49, 59], locked: true }); // the keeper's own door, in the front of his house (works_hill.js)
X.push({ type: 'switch', id: 'cage-up', at: [34, 25], wall: 'south', once: false, do: [{ sector: { id: 'cage', to: 'high' } }] });
X.push({ type: 'switch', id: 'cage-down', at: [32, 23], wall: 'south', once: false, do: [{ sector: { id: 'cage', to: 'toggle' } }] }); // (down, and if it went without you, up again)
X.push({ type: 'switch', id: 'cage-call', at: [32, 27], wall: 'north', once: false, do: [{ sector: { id: 'cage', to: 'low' } }] });

// behind the lamplighters' door, and in the room of whoever waited for the third
pick('ammo_flare', 14, 40);
pick('health_large', 15, 40);
prop('crate', 47, 57, { supply: true });
pick('armor_vest', 48, 56);
pick('health_large', 48, 57);
pick('ammo_bolt', 49, 55); // (the heavy crate is the oil store's: one in a level)
prop('solid', 37, 32); // (the foot of the small hoist)
// the nine lamps, and the churchyard's stones
const LAMPS = [[22, 65, 0], [13, 42, 12], [10, 36, 12], [18, 23, 24], [27, 22, 24], [36, 23, 32], [45, 38, 44], [42, 48, 44], [37, 64, 52]]; // prettier-ignore
for (const [x, z] of LAMPS) prop('lamppost', x, z, { out: true });
for (const [x, z] of [[7, 11], [9, 11], [7, 15], [9, 16], [6, 20], [10, 20], [16, 12], [19, 14], [15, 19], [19, 18], [13, 18], [21, 18], [23, 20], [27, 16], [22, 13], [6, 9], [6, 13], [12, 11], [25, 21], [21, 21]]) prop('headstone', x, z, { yaw: ((x * 7 + z * 3) % 5) * 0.09 - 0.2 }); // prettier-ignore
X.push({
  type: 'switch',
  id: 'beacon',
  at: [40, 63],
  wall: 'north',
  once: true,
  do: [{ exit: { set: 'unlock' } }, { message: 'green' }, { objective: "The beacon burns. The way down: the keeper's door, in his house" }],
});

const MAP = {
  id: 'C1E1M05',
  name: 'Lamplighter Hill',
  version: 7,
  smash: true,
  edges: true,
  peak: 2.4, // five at once is an ordinary minute on this hill
  bell: { first: [24, 58] },
  // the quay bell, across the harbour, too far for any gun: from up here you see it from above
  targets: [{ id: 'bell', at: [3.5, 110.5], y: 19, r: 2.9, hill: true }],
  ceilingHeight: 4,
  par: { time: 780 },
  atmosphere: { fog: '#2a2440', fogDensity: 0.006, sky: 'night', look: 'lamplit' },
  intro: {
    title: 'LAMPLIGHTER HILL',
    lines: ['Nine street lamps between the quay and the beacon. All nine are out.', 'Until ten past four, somebody at the top was still answering.'],
  },
  outro: 'Next: the Ferry Terminal. What the town could not carry, it left there.',
  startFacing: 'east',
  hill: { lamps: LAMPS.map(([x, z, h]) => [x * 2 + 1, h / 2 + 3.3, z * 2 + 1]), beacon: [80, 38.6, 124], switch: 'beacon' },
  // the pod in the winch yard: over the last stair, over the roofs of the upper street, and down before the iron gate. Every second of it is over a floor
  lift: {
    at: [77, 41],
    waits: 'iron',
    end: 10.6,
    path: [
      [0, 77, 19.5, 41],
      [1.2, 77, 20.4, 41.6],
      [3, 77.4, 26, 50],
      [5, 78, 29.6, 62],
      [6.6, 80.6, 30.4, 71.4],
      [8, 87, 30.4, 77],
      [9.2, 93.4, 30, 84],
      [10.6, 94, 29, 92],
    ],
    ribs: [
      [0.4, 80.6, 16, 38.4],
      [3, 72.6, 16, 47.2],
      [5.2, 72.4, 0, 63.4],
      [6.9, 73, 0, 74],
      [8.4, 95, 22, 74.6],
      [9.8, 99.4, 22, 90],
    ],
  },
  objective: 'Climb to the beacon',
  entryLoadout: {
    hp: 100,
    armor: 0,
    ammo: { flare: 10, shell: 18, rivet: 60, cell: 10 },
    weapons: ['flare', 'scattergun', 'rivet', 'boathook', 'arc', 'marlinspike'],
  },
  ...L.layers(),
  sectors: [{ id: 'cage', cells: [[33, 24], [34, 24], [33, 25], [34, 25]], low: 0, high: 16, speed: 5, start: 'high' }], // prettier-ignore
  windows: [[42, 7, 1, 0], [42, 11, 1, 0], [44, 13, 0, -1]].map(([x, z, a, b]) => ({ at: [x, z], n: [a, b], w: 1.5, y: [16.9, 18.7] })), // prettier-ignore
  secrets: [{ id: 'oil-store', panel: [8, 32], cells: [[5, 31], [6, 31], [7, 31], [5, 32], [6, 32], [7, 32], [5, 33], [6, 33], [7, 33], [5, 34], [6, 34], [7, 34]], open: 'shoot', tease: 'Boards, at the end of the yard in Rope Street.' }, { id: 'locker', panel: [41, 29], cells: [[42, 28], [43, 28], [42, 29], [43, 29], [42, 30], [43, 30]], tease: 'The lamplighter left something in the wall.' }, { id: 'lamplit', panel: [14, 41], cells: [[14, 40], [15, 40]], open: 'switch', look: 'lamplit', hand: 'light the lamp over the door', tease: 'One lamp hung right over a door.' }, { id: 'ledge', place: true, cells: [[36, 29], [36, 30], [36, 31]], tease: 'Something was hanging over the edge.' }, { id: 'watch', panel: [46, 56], cells: [[47, 56], [48, 56], [49, 56], [47, 55], [48, 55], [49, 55], [47, 57], [48, 57], [49, 57]], open: 'switch', look: 'strokes', strokes: 3, says: 'Bolted. Three strokes in chalk: light three street lamps.', tease: 'Somebody was waiting for three street lamps.' }], // prettier-ignore
  scenery: [
    { kind: 'tower', at: [3.5, 110.5], great: true },
    { kind: 'town', at: [40, 109.5], yaw: Math.PI, w: 124, rows: 4, seed: 11, rise: 5.5, dark: true },
    { kind: 'town', at: [-15, 110], yaw: Math.PI, w: 54, rows: 3, seed: 23, rise: 5, dark: true },
    { kind: 'lighthouse', at: [62, 101], dark: true },
    { kind: 'hoist', at: [37.95, 43], y: 22.3, yaw: 0, scale: 0.62, load: true, slide: [7.4, 13.6, 14] }, // over the upper street
    { kind: 'davit', at: [36.675, 32], y: 20.5, yaw: 1.873, scale: 0.75, load: true, lantern: true }, // over the ledge beside the last stair
    { kind: 'boat', at: [13, 67.4], yaw: 0.05 },
    { kind: 'boat', at: [27, 67.6], yaw: 3.2 },
  ],
  messages: [
    { id: 'start', at: [9, 61], radius: 2.4, speaker: 'SIGNAL HOUSE', text: 'The beacon went out at ten past four, Calder. Eleven people were up there with it. Light it and the whole harbour will see.' },
    { id: 'harpoon', at: [18, 62], radius: 1.4, speaker: "WHALER'S NOTE", text: "Left you the harpoon rifle. It goes through a man. If he's stood at an edge, it takes him over." },
    { id: 'quay', at: [17, 44], radius: 2.2, speaker: 'INES', text: "That's our bell across the water. No wind, nobody on the rope, and it's swinging." },
    { id: 'casks', at: [14, 37], radius: 2, speaker: 'ROPE STREET NOTICE', text: 'Oil comes DOWN this street on Fridays. One rope holds the lot. When you hear it, get in a doorway.' },
    { id: 'found-mallet', at: [17, 24], radius: 1.4, speaker: 'LAMPLIGHTER', text: 'My mallet, for the stuck brackets. One good swing and anything in front of you goes backwards. Look what is behind it first.' },
    { id: 'sextons', at: [16, 21], radius: 2, speaker: 'INES', text: 'Two sextons. They buried half my street. Now they dig up everyone I put down.' },
    { id: 'winch', at: [30, 18], radius: 2.4, speaker: 'WINCH SLATE', text: 'Cage runs to the bottom of the cut and back. Lever at each end. Gate key on the hook by the edge. MIND THE EDGE.' },
    { id: 'slate', at: [38, 60], radius: 2, speaker: 'SLATE BY THE BEACON', text: "Eleven of us. Kept it lit nine hours. Oil's in the drum, it only wants a flame. It keeps climbing up to it. Sorry." },
    { id: 'first-lamp', at: [2, 2], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "Somebody in the town has just lit a window, Calder. It's the first one tonight. What did you do?" },
    { id: 'five-lamps', at: [2, 2], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "Five windows. One of them is the baker's. I'd crossed him off the list." },
    { id: 'all-lamps', at: [2, 2], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "That's nine. Every lamp on the hill. Calder, they're hanging sheets out of the windows down there. They can see you." },
    { id: 'lift', at: [2, 2], radius: 0.1, speaker: 'INES', text: "That one hangs open, and it's empty. The last one took me across half the harbour. This one goes over the roofs, to the gate." },
    { id: 'lift-wait', at: [2, 2], radius: 0.1, speaker: 'INES', text: "Still shut. Not while there's one of them left standing in this yard." },
    { id: 'lift-shut', at: [38, 20], radius: 1.2, unless: 'key:iron', speaker: 'INES', text: "Shut tight, and humming. The others opened for a key. Gate key's on a hook, out by the edge." },
    { id: 'lamplit', at: [15, 40], radius: 1.2, speaker: 'ON THE WALL', text: 'A chalk drawing of the hill with nine red crosses on it. Under it, in pencil: "Light mine and I will know it is you. J."' },
    { id: 'watch', at: [48, 56], radius: 1.4, speaker: 'INES', text: "Kettle's hot. One cup poured, the window open over the drop. Three burnt matches in a row. He counted them in." },
    { id: 'green', at: [2, 2], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "I can see the beacon from here, Calder. It's burning green." },
    { id: 'oil-store', at: [6, 33], radius: 1.4, speaker: 'INES', text: 'The old oil store, walled up after the second fire. They kept the good oil in here.' },
    { id: 'ledge', at: [2, 2], radius: 0.1, speaker: 'INES', text: "The crate off that hoist is on a ledge, right under the edge of this stair, and it's burst. I can drop to that." },
    { id: 'locker', at: [43, 29], radius: 1.1, speaker: 'INES', text: "A lamplighter's locker. Oil cans, a coat on the hook, and the lamp's still lit. Whoever he is, he meant to come back." },
  ], // prettier-ignore
  triggers: [
    { id: 'start', when: 'start', do: [{ objective: 'Climb to the beacon' }] },
    {
      id: 'yard',
      when: 'enter',
      at: [29, 11],
      radius: 5,
      do: [{ open: [33, 26] }, { objective: 'The gate on the upper street is shut. Its key is in the winch yard' }],
    },
    { id: 'iron', when: 'key:iron', do: [{ shake: 1.2 }, { objective: 'Iron key. Up the last stair, to the gate' }] },
    { id: 'lift-wait', when: ['key:iron', 'not:lift:open', 'enter'], at: [38, 20], radius: 1.6, do: [{ message: 'lift-wait' }] },
    {
      id: 'lift',
      when: ['lift:open', 'enter'],
      at: [38, 18],
      radius: 9,
      do: [{ message: 'lift' }, { objective: 'The stair to the gate, or stand under the open pod: it goes over the roofs' }],
    },
    { id: 'lift-down', when: 'lift:down', do: [{ objective: 'Through the iron gate, to the beacon' }] },
    { id: 'gate', when: 'enter', at: [43, 51], radius: 1.6, do: [{ objective: 'Up the steps, to the beacon' }] },
    { id: 'summit', when: 'enter', at: [43, 60], radius: 3, do: [{ objective: 'Light the beacon: a flare into the basket, or the lever behind it' }] },
    { id: 'lamplit', when: 'burns:1', do: [{ open: [14, 41] }] },
    // (said at the stair, not when it falls: the owner shot it down from the bottom of the town, four minutes before they could have looked over the edge)
    { id: 'ledge', when: ['fell:cargo:5', 'enter'], at: [37.5, 30], radius: 3, do: [{ message: 'ledge' }] },
    { id: 'lamp-1', when: 'lamps:1', do: [{ message: 'first-lamp' }] },
    { id: 'lamp-3', when: 'lamps:3', do: [{ open: [46, 56] }] },
    { id: 'lamp-5', when: 'lamps:5', do: [{ message: 'five-lamps' }] },
    { id: 'lamp-9', when: 'lamps:9', do: [{ message: 'all-lamps' }] },
  ],
  quality: { enemies: [20, 80], botSeconds: [90, 520], mechanics: ['heights', 'switches', 'sectors', 'triggers'], skins: 5 },
};
MAP.entities = [...(MAP.entities ?? []), ...X];
// ammunition comes from the dead (src/engine/drops.js); marked crates always hold some
MAP.drops = { scale: 1, hard: 1.8 }; // (on Hard ninety of them take more than they leave: the robot stood at the gate with an empty gun)

// what the robot walks: [x, z] = go there and fight, [x, z, 0] = only go there
const top = [[13, 62], [18, 62], [23, 61], [20, 57], [20, 52], [20, 44], [14, 43], [13, 36], [12, 30], [13, 25], [15, 24, 0], [18, 24], [17, 20], [12, 17], [22, 19], [25, 9], [30, 10], [30, 14, 0], [30, 17], [29, 22], [33, 17], [38, 18], [39, 23], [39, 30], [39, 37], [44, 40], [45, 44], [43, 46], { op: 'use', at: [43, 49] }, [43, 50, 0], [43, 54], [43, 60], [48, 62], [44, 64], [38, 64], [40, 64, 0]]; // prettier-ignore
const end = [{ op: 'switch', id: 'beacon' }, { op: 'wait', seconds: 1 }, [46, 63, 0], [49, 61, 0], [49, 59, 0]];
// (and through the oil store, which has its boards shot in)
const store = [{ op: 'crack', at: [8, 32], from: [9, 32] }, [7, 32, 0], [6, 33, 0], [6, 32, 0], [11, 32, 0]];
// (the long way round is the lamplighter's: the store, the cage down and back up, the locker, and all nine lamps)
const lit = (lamp, x, z) => ({ op: 'light', lamp, from: [x, z] }),
  cage = [[34, 24, 0], { op: 'switch', id: 'cage-down' }, [34, 24, 0], { op: 'waitsector', id: 'cage', to: 'low' }, [34, 28], [35, 30], [35, 31, 0], [35, 29, 0], [34, 25, 0], { op: 'switch', id: 'cage-up' }, { op: 'waitsector', id: 'cage', to: 'high' }], // prettier-ignore
  after = { '23,61': [lit(0, 23, 61)], '20,57': [lit(0, 20, 57)], '14,43': [lit(1, 16, 44), [14, 42, 0], [14, 40, 0], [15, 40, 0], [14, 42, 0]], '12,30': [...store, lit(2, 13, 33)], '17,20': [lit(3, 17, 20)], '22,19': [lit(4, 22, 19)], '38,18': [lit(5, 38, 18), [33, 20], ...cage], '39,30': [{ op: 'cut', load: [36, 30], from: [39, 31] }, [37, 30, 0], [36, 30, 0], [35, 30, 0], { op: 'switch', id: 'cage-call' }, { op: 'waitsector', id: 'cage', to: 'low' }, [34, 25, 0], { op: 'switch', id: 'cage-up', moves: 'cage', to: 'high' }, { op: 'waitsector', id: 'cage', to: 'high' }, { op: 'use', at: [41, 29] }, [42, 29, 0], [43, 28, 0], [43, 30, 0], [42, 29, 0], [40, 29, 0]], '39,37': [lit(6, 39, 37)], '43,46': [lit(7, 43, 46)], '38,64': [lit(8, 39, 64), [38, 61, 0], [44, 59, 0], [45, 56, 0], [47, 56, 0], [48, 56, 0], [47, 56, 0], [45, 56, 0], [44, 59, 0], [38, 64, 0]] }; // prettier-ignore
export const waypoints = { main: [...top, ...end], secret: [...top.flatMap((p) => [p, ...(after[p] ?? [])]), ...end] };

export default MAP;
