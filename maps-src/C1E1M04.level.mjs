// C1E1M04 THE DROWNED CHANDLERY (version 5, 2026-12-25, design/LEVEL_4_DESIGN.md): a chandler sells light, and his cellars are flooded. The Charge-arc lamp lies on the
// last dry step: shock one that stands in water and everybody in that water gets it. The water is your ammunition, and the only way out is to let it go.
// So the cellar is crossed twice and is two places: flooded on the way in, when every shot of the lamp takes a crowd; dry on the way back, because you spent the water.
// All but one black puddle in the middle of it, and one more at the bottom of the cistern, between you and the gate: get them to stand in those.
// Route: the shop -> the stair (lamp) -> across the great cellar -> the cistern's gallery -> the red hook -> the walk over the cellar -> down into the office (iron key) ->
//        the iron door -> across the dry cellar -> the gallery -> down to the last puddle -> the gate. (Key first and hook after works as well.)
// Heights in half metres: bottom 0, cellar 6, landings 7, gallery and walk 11, loft 12, shop 16. The water stands at 3.4 m and falls to 0.3 m (`tide`, src/engine/plug.js).
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(78, 38),
  X = [], // the things that carry more than a letter can say
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] }),
  one = (x, z) => [x, z, x, z],
  high = (h, ...rects) => rects.forEach((r) => L.height(r, h));

// ---- the shop, and the stair out of it ----
L.room([3, 14, 14, 27], { floor: '.', wall: 'W', height: 16 });
L.ceiling([3, 14, 14, 27], 14);
L.room([15, 19, 24, 22], { floor: 'f', wall: 'B' });
L.stairs([15, 19, 23, 22], 'x', 15, 7);
for (let i = 0; i < 5; i++) L.ceiling([15 + i * 2, 19, 16 + i * 2, 22], [12, 11, 10, 9, 8.5][i]);
// ---- the great cellar: 52 by 34 metres on eight pillars, knee deep; four stone landings; a deeper place in the middle ----
L.room([25, 12, 50, 28], { floor: 'f', wall: 'B', height: 6 });
high(6, [24, 19, 24, 22]);
L.ceiling([25, 12, 50, 28], 9.5);
for (const x of [28, 34, 41, 47]) for (const z of [15, 24]) L.rect([x, z, x + 1, z + 1], 'B');
const LANDINGS = [[31, 15, 32, 16], [44, 15, 45, 16], [31, 24, 32, 25], [38, 24, 39, 25]]; // prettier-ignore
high(7, ...LANDINGS, [35, 12, 37, 12]); // (the last: the office's doorstep)
high(5, [36, 18, 40, 22]);
high(4, [37, 19, 39, 21]);
L.rect([36, 18, 40, 22], 'm'); // the puddle that stays
// the stair up to the cold light
L.stairs([46, 19, 50, 21], 'x', 7, 11);
L.room([51, 19, 55, 21], { floor: 'f', wall: 'B', height: 11 });
L.ceiling([51, 19, 55, 21], 9.5);
// ---- the hoist loft along the south wall: climbed from its far end, looked at from the stair ----
L.room([28, 29, 50, 32], { floor: '.', wall: 'B', height: 12 });
L.rect([25, 29, 50, 29], '.');
L.rect([25, 29, 27, 29], 'B');
high(12, [28, 29, 50, 29], one(50, 28));
L.ceiling([28, 29, 50, 32], 9.5);
L.stairs([44, 28, 49, 28], 'x', 7, 12);
L.stairs([28, 28, 33, 28], 'x', 12, 7); // and from this end: up here, along the loft and out by the winch passage is a way of its own
// and the winch passage from it to the hook
L.room([51, 30, 62, 31], { floor: 'f', wall: 'B', height: 11 });
L.ceiling([51, 30, 62, 31], 8.5);

// ---- the cistern: a gallery round a pool; steps go round it, down into the water; the bottom ----
const C = [62, 20],
  far = (x, z) => Math.hypot(x - C[0], z - C[1]),
  turn = (x, z) => ((Math.atan2(z - C[1], x - C[0]) * 180) / Math.PI + 360) % 360;
L.disc(C[0], C[1], 7.6, 7.6, 'f', 'B');
L.rect([60, 28, 62, 29], 'f');
high(11, [60, 28, 62, 29]);
L.ceiling([60, 28, 62, 29], 8.5);
for (let z = 12; z <= 28; z++)
  for (let x = 54; x <= 70; x++) {
    const r = far(x, z);
    if (r > 7.6) continue;
    const bay = x >= 66 && Math.abs(z - C[1]) <= 2; // the gallery is cut through where the gate is
    const down = 10 - Math.max(0, Math.min(9, Math.floor(((turn(x, z) - 24) / 312) * 10)));
    high(r > 5.7 && !bay ? 11 : r > 4.4 && !bay && x - C[0] < 5.2 ? down : bay ? 1 : 0, one(x, z));
    L.ceiling(one(x, z), 15); // (the dome is drawn under it)
    if (r <= 4.4) L.rect(one(x, z), 'm'); // under the eye of the dome: the sky, and what hangs in it, in the last of the water
  }
// the bay of the gate; the lighthouse stair behind a crack in its wall, with the keeper's own iron door behind that (it wants the key of the gate: nobody skips the office)
L.rect([69, 18, 72, 22], 'f');
L.rect([66, 18, 72, 22], 'f');
high(1, [66, 18, 72, 22]);
L.ceiling([69, 18, 72, 22], 5);
for (const r of [[70, 16, 73, 17], [70, 23, 73, 23], [73, 18, 73, 22], [69, 17, 69, 17], [69, 23, 69, 23]]) L.rect(r, 'B'); // prettier-ignore
L.door(73, 20, { key: 'iron' });
L.room([74, 20, 75, 20], { floor: 'f', wall: 'B', height: 1 });
L.ceiling([74, 20, 75, 20], 4.5);
L.secretPanel(71, 17);
L.rect([71, 11, 71, 16], 'f');
for (let i = 0; i < 6; i++) high(1 + i, one(71, 16 - i));
L.door(71, 16, { key: 'iron' });
L.rect([70, 10, 70, 16], 'B');
L.rect([72, 10, 72, 16], 'B');
L.rect([70, 10, 72, 10], 'B');
L.ceiling([71, 11, 71, 16], 7);

// ---- the walk over the cellar, with windows in its floor-side wall; the drop into the office ----
L.room([58, 9, 61, 13], { floor: 'f', wall: 'B', height: 11 });
L.room([43, 9, 61, 10], { floor: 'f', wall: 'B', height: 11 });
L.ceiling([43, 9, 61, 10], 9);
L.ceiling([58, 11, 61, 12], 9);
// a store cut into its north side: something to stand behind, and what he kept there
L.rect([46, 6, 51, 8], 'B');
L.rect([47, 7, 50, 8], 'f');
high(11, [47, 7, 50, 8]);
L.ceiling([47, 7, 50, 8], 9);
L.room([31, 4, 42, 10], { floor: 'c', wall: 'W', height: 7 });
L.ceiling([31, 4, 42, 10], 9);
L.door(36, 11, { key: 'iron' });
high(7, one(36, 11));

// ---- the smuggler's cupboard behind the counter ----
L.rect([4, 10, 8, 12], '.');
high(16, [4, 10, 8, 12]);
L.ceiling([4, 10, 8, 12], 11);
for (const r of [[3, 9, 9, 9], [3, 9, 3, 13], [9, 9, 9, 13], [3, 13, 14, 13]]) L.rect(r, 'W'); // prettier-ignore
L.secretPanel(6, 13);
// ---- a store at the bottom of the cistern, shut before the water came: the one place where it still comes down ----
L.room([74, 22, 76, 24], { floor: '.', wall: 'B', height: 1 });
L.ceiling([74, 22, 76, 24], 4);
L.secretPanel(73, 22);
high(1, one(73, 22));
L.ceiling(one(73, 22), 4);

// ================================================================ things
// the shop: two at the vat with their backs to you, the wheel over them, and everything he sold
prop('tallow', 9, 18);
prop('tallow', 9, 22);
man('tollbearer', 10, 18, { job: 'haul', facing: 'east' });
man('tollbearer', 10, 22, { job: 'scrub', facing: 'east' });
man('bellhand', 10, 20, { job: 'count', facing: 'east' }); // counting what is over his head
pod('tollbearer', 13, 25);
for (const x of [4, 5]) prop('table', x, 15);
for (const z of [16, 17, 18, 22, 23]) prop('table', 7, z, { yaw: Math.PI / 2 }); // the counter: you come in behind it, and look over it at their backs
for (const z of [24, 25, 26]) prop('shelf', 3, z, { yaw: Math.PI / 2 });
for (const x of [6, 7, 8]) prop('shelf', x, 27);
prop('crate', 12, 15, { supply: true });
prop('barrel', 13, 15);
prop('crate2', 14, 26);
prop('sack', 11, 27);
pick('health_small', 8, 25);
// the stair: the marlinspike on its hook, and on the last dry step the lamp
pick('weapon_marlinspike', 17, 19);
pick('weapon_arc', 23, 21);
pick('health_small', 22, 19);
// the foot of it: three work the pump, their backs to you
prop('pump', 28, 20);
man('tollbearer', 27, 19, { job: 'haul', facing: 'east' });
man('tollbearer', 27, 21, { job: 'haul', facing: 'east' });
man('tollbearer', 29, 21, { job: 'haul', facing: 'east' });
for (const [k, x, z, n] of [['tollbearer', 26, 14], ['tollbearer', 26, 25], ['gaunt', 31, 26, 2], ['gaunt', 33, 13, 2]]) pod(k, x, z, n ?? 1); // prettier-ignore
// the great cellar
for (const [k, x, z, n] of [
  ['tollbearer', 34, 18],
  ['tollbearer', 34, 22, 2],
  ['gaunt', 40, 17, 2],
  ['tollbearer', 42, 20, 2],
  ['tollbearer', 40, 27],
  ['tollbearer', 39, 13],
  ['gaunt', 46, 27, 2],
  ['bellhand', 49, 14],
  ['tollbearer', 45, 18],
])
  pod(k, x, z, n ?? 1);
man('bellhand', 45, 15, { job: 'count' });
man('bellhand', 38, 27, { job: 'count' }); // what the hoist lets down
for (const [x, z] of [[44, 16], [32, 24]]) prop('barrel', x, z); // prettier-ignore
for (const [x, z] of [[39, 24], [31, 16]]) prop('barrel', x, z, { volatile: true }); // tar, on two of the landings: for the way back
// under the deeper water: what the plug gives back
prop('crate', 37, 19, { supply: true });
prop('crate', 39, 21, { supply: true });
pick('armor_vest', 38, 20);
pod('gill', 46, 18); // the first of them, alone, over the way out: what floats there and what comes out of it is learned here, not from four at once
pick('health_large', 60, 13); // past the red hook, before the walk over the cellar (it lay in a corner below that nobody came by)
pick('ammo_cell', 42, 14); // for the lamp, while there is water to use it in
pick('ammo_cell', 33, 27);
pick('health_large', 51, 21); // on the lane: before the black water
// the loft: three who were still stowing, and why you would climb up
man('bellhand', 34, 31, { job: 'count' });
man('tollbearer', 40, 31, { job: 'haul' });
man('bellhand', 46, 30, { job: 'count' });
prop('crate', 32, 31, { supply: true });
prop('crate2', 37, 32);
prop('crate2', 43, 32);
prop('barrel', 48, 32);
prop('barrel', 30, 30);
pick('armor_vest', 30, 31);
// the gallery: Drone-Gills over the black water
for (const [x, z] of [[62, 16], [59, 19], [65, 18], [63, 24]]) pod('gill', x, z); // prettier-ignore
for (const [k, x, z, n] of [['tollbearer', 58, 14, 1], ['gaunt', 66, 25, 2]]) pod(k, x, z, n); // prettier-ignore
prop('crate', 66, 14, { supply: true });
pick('health_large', 65, 26);
// the walk: two at the windows
man('bellhand', 53, 9, { job: 'count' });
man('tollbearer', 47, 10, { job: 'scrub' });
pod('gaunt', 56, 9, 2);
man('bellhand', 49, 8, { job: 'count', facing: 'north' });
prop('crate', 47, 7, { supply: true });
prop('crate2', 50, 7);
prop('barrel', 47, 8);
pod('bellhand', 41, 10, 1, { waits: 'iron' }); // it hangs at the foot of the drop: you come down past it, and the key opens it behind your back
// the office: one green lamp, the key, and his clerk still at the books, with his back to the hatch you drop in by: what the spike is for
man('bellhand', 36, 7, { job: 'count', facing: 'west' });
pod('gaunt', 39, 5, 2);
pick('key_iron', 34, 7);
prop('table', 34, 6);
prop('shelf', 32, 4);
prop('shelf', 33, 4);
prop('shelf', 40, 4);
pick('health_large', 36, 9); // on the way to the iron door
prop('lamp', 34, 8, { tint: 'teal' });
prop('lamp', 40, 7, { tint: 'warm', wire: 1 }); // where you drop in
// the iron key's own: over the landings and round the doorstep. The three by the office door open when you are among them and not when you lift the key: they stood
// in the doorway and stopped it up (AGY, 2026-12-26)
for (const [k, x, z, n] of [
  ['tollbearer', 31, 15, 2],
  ['tollbearer', 35, 18, 2],
  ['gaunt', 32, 19, 2],
])
  pod(k, x, z, n, { waits: 'iron', guards: true });
for (const [k, x, z, n] of [
  ['bellhand', 44, 15],
  ['bellhand', 32, 25],
  ['gaunt', 39, 25, 2],
  ['tollbearer', 43, 22, 2],
  ['gaunt', 46, 23, 2],
])
  pod(k, x, z, n ?? 1, { waits: 'iron' }); // (these answer the key: each key wakes somebody)
// and at the bottom of the cistern, where the last of the water lies: these guard the gate, and open when you bring the key down to it. From the steps the lamp has them all
for (const [k, x, z, n] of [
  ['gaunt', 61, 23, 2],
  ['tollbearer', 69, 19, 2], // (these two in the bay of the gate, out of sight from above: they come at you through the puddle)
  ['gaunt', 69, 21, 2],
  ['bellhand', 62, 18, 1],
])
  pod(k, x, z, n, { waits: 'iron', guards: true });
// under the black water of the cistern, until the plug is out
for (const [k, x, z, n] of [
  ['bellhand', 59, 21, 1],
  ['gaunt', 60, 17, 2],
  ['bellhand', 64, 17, 1],
  ['bellhand', 63, 23, 1],
])
  pod(k, x, z, n);
prop('crate', 70, 22, { supply: true });
pick('health_large', 58, 20);
// the cupboard
pick('ammo_flare', 7.2, 15.4); // before its doors: what brings you over, and what opens them
prop('crate', 6.35, 10.1, { supply: true });
prop('lamp', 6, 14, { tint: 'warm', wire: 1.7 }); // over its doors: it burns, and so does what it falls on
pick('armor_vest', 7, 11);
pick('ammo_shell', 8, 12);
// behind the falling water: dry, and lit
prop('lantern', 74.3, 23.6, { tint: 'warm' });
prop('crate', 76, 22, { supply: true });
pick('health_large', 75, 23);
pick('ammo_cell', 74, 22);
pick('armor_vest', 76, 23);
// lamps
for (const [x, z] of [[5, 17], [12, 24], [6, 25]]) prop('lamp', x, z, { tint: 'warm', wire: 2 }); // prettier-ignore
prop('lamp', 20, 22, { tint: 'warm', wire: 3 });
prop('trunk', 63, 16);
prop('lantern', 59, 26, { tint: 'warm' }); // beside the red hook: it is seen from the far side of the pool
prop('lamp', 61, 29, { tint: 'warm' });
prop('lamp', 60, 12, { tint: 'warm' }); // the way north: seen from the door of the gallery
pod('gaunt', 56, 30, 2); // the winch passage
for (const [x, z] of [[27, 23], [38, 15], [38, 27]]) prop('lamp', x, z, { tint: 'warm', wire: 1.6 }); // prettier-ignore
for (const [x, z] of [[31, 31], [45, 31]]) prop('lamp', x, z, { tint: 'warm' }); // prettier-ignore
for (const [x, z] of [[53, 20], [56, 31], [50, 9], [58, 9]]) prop('lamp', x, z, { tint: 'cool' }); // prettier-ignore
prop('lamp', 71, 13, { tint: 'warm' });
prop('lamp', 70, 20, { tint: 'warm' }); // over the way to the gate: it burned just clear of the water all along
X.push({ type: 'exit', dest: 'next', at: [75, 20] });
X.push({ type: 'exit', dest: 'secret', at: [71, 11] });
X.push({ type: 'switch', id: 'plug', at: [58, 26], wall: 'south', once: true, do: [{ shake: 1.2 }] });

const MAP = {
  id: 'C1E1M04',
  name: 'The Drowned Chandlery',
  version: 7,
  smash: true,
  bell: { first: [13, 25], dusk: ['iron'] }, // (its key takes the light with it: podbell.js ANSWER)
  // the quay bell hangs in the hole of the dome: from the gallery you look up into its mouth, and the water looks up at it too
  targets: [{ id: 'bell', at: [62, 20], y: 16.6, r: 2.9 }],
  tide: { levels: [[0, 3.4], [11, 0.3]], rect: [24, 12, 72, 28], keep: [{ rect: [36, 18, 40, 22], y: 2.8 }], plug: { hook: [117, 6.9, 53.4], switch: 'plug' } }, // prettier-ignore
  // two hundred candles on an iron hoop, on one rope
  // and four frames of candles hung to dry (works_chandlery.js draws them from here)
  bones: [
    { id: 'wheel', at: [21.4, 13.2, 41], long: 1.6, look: 'wheel' },
    ...[[14, 33], [22, 33.4], [12, 49.4], [25, 49]].map(([x, z], i) => ({ id: 'rack' + i, at: [x, i % 2 ? 12.4 : 12.1, z], long: 3.9, look: 'rack' })), // prettier-ignore
  ],
  windows: [
    // the walk looks down on the cellar; the office looks out on it, level
    ...[45, 48].map((x) => ({ at: [x, 11], n: [0, 1], w: 1.5, y: [6.5, 8.4], bare: true })),
    ...[33, 40].map((x) => ({ at: [x, 11], n: [0, 1], w: 1.4, y: [4.6, 6.6], bare: true })),
  ],
  ceilingHeight: 4,
  peak: 0.8,
  par: { time: 660 },
  atmosphere: { fog: '#101a2a', fogDensity: 0.012, sky: 'night', look: 'cellar', bay: 0x3c5488 },
  intro: {
    title: 'THE DROWNED CHANDLERY',
    lines: ['The ebb has gone out of the harbour. It has not gone out of the cellars.', 'He sold every light on this quay. Tonight somebody has lit them all.'],
  },
  outro: 'Next: Lamplighter Hill. The survivors are signalling by lamp.',
  objective: 'Down through the cellars',
  entryLoadout: { hp: 100, armor: 0, ammo: { flare: 8, shell: 18, rivet: 60 }, weapons: ['flare', 'scattergun', 'rivet', 'boathook'] },
  ...L.layers(),
  scenery: [
    { kind: 'tower', at: [62, 20], y: -2.4, great: true, bare: true },
    // the loft's hoist: a rail under the vault over the puddle, and a net of tallow casks that goes to and fro on it: on the way back it is what you see from the iron door
    { kind: 'hoist', at: [36, 20], y: 2.15, yaw: 0, scale: 0.62, load: true, slide: [2.4, 15.4, 17] },
  ],
  secrets: [
    { id: 'lighthouse', panel: [71, 17], cells: [[71, 15], [71, 14], [71, 13], [71, 12], [71, 11]], open: 'shoot', tease: 'Warm air, out of a wall that was under water.' }, // prettier-ignore
    { id: 'pour', panel: [73, 22], cells: [[74, 22], [75, 22], [76, 22], [74, 23], [75, 23], [76, 23], [74, 24], [75, 24], [76, 24]], look: 'pour', tease: 'One hatch was still pouring.' }, // prettier-ignore
    { id: 'cupboard', panel: [6, 13], cells: [[6, 12], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [4, 12], [5, 12], [7, 12], [8, 12]], open: 'shoot', by: 'fire', look: 'wax', hand: 'break the wax', tease: 'The cupboard in the first room is sealed with wax.' }, // prettier-ignore
  ],
  messages: [
    { id: 'shop', at: [6, 20], radius: 2.6, speaker: 'SIGNAL HOUSE', text: "The cellars run under half the quay, Calder. Somewhere down there is the drain gate; it needs the chandler's iron key." },
    { id: 'stairs', at: [21, 20], radius: 2.2, speaker: 'INES', text: "Water over the bottom step. It's warm. Water is never warm in Port Marrow." },
    { id: 'found-marlinspike', at: [17, 19], radius: 1.5, speaker: "RIGGER'S HOOK", text: 'A marlinspike on the stair hook. Put it into a sleeper from behind and it does not wake: three times the work of a stab from the front.' },
    { id: 'lamp', at: [23, 21], radius: 1.3, speaker: 'SHOP CARD', text: 'CHARGE-ARC LAMP. Hold to charge. The makers accept no claim from anybody who was standing in water. Or near him.' },
    { id: 'under', at: [31, 20], radius: 3, speaker: "CHANDLER'S LOG", text: 'Ebb tide, no ebb. The wall in the east store weeps a green wet. Told the harbourmaster. He laughed, then he stopped laughing.' },
    { id: 'cistern', at: [56, 20], radius: 2, unless: 'did:plug', speaker: 'INES', text: "Too deep to wade. The gate is at the bottom of it. There's a red hook across the way, and a chain that goes down into the middle." },
    { id: 'above', at: [58, 14], radius: 2.4, speaker: 'INES', text: "That's our bell up there, from underneath. I've set my watch by it all my life and never once looked up inside." },
    { id: 'walk', at: [50, 9], radius: 2.4, speaker: "CHANDLER'S LOG", text: 'Office stair fell in. Now I drop in off the end of this walk and go out by the iron door, like a cask.' },
    { id: 'dry', at: [46, 9], radius: 2.2, unless: 'not:did:plug', speaker: 'INES', text: "The floor's showing down there. All but the middle: one black puddle left. The lamp still likes a puddle." },
    { id: 'dusk', at: [0, 0], radius: 0.1, speaker: 'INES', text: 'The light went out of the place when I took it. What is coming has its own.' },
    { id: 'office', at: [35, 8], radius: 2.4, speaker: 'INES', text: 'Iron key by the desk. The blotter has one line: "Don\'t drain the cistern."' },
    { id: 'bottom', at: [66, 21], radius: 2.4, speaker: 'RESIN LOG', text: 'Day 9. The root is fourteen metres down and still going. It leans toward the quay bell. We rang a hand bell beside it, and it leaned back.' },
    { id: 'warm', at: [70, 20], radius: 1.4, speaker: 'INES', text: "Warm air on my neck. It comes out of a wall that was under water when I got here." },
    { id: 'tunnel', at: [71, 14], radius: 1.4, speaker: 'LIGHTHOUSE KEEPER', text: 'If you have found this stair, your father was not the only Calder who knew the harbour keeps secrets. I kept this light before him. Come up.' },
    { id: 'gate', at: [74, 20], radius: 1, speaker: 'SIGNAL HOUSE', text: 'The survivors on the hill signal by lamp, Calder. Green is safe. Red is bells.' },
    { id: 'dry-store', at: [75, 22.6], radius: 1, speaker: 'INES', text: 'Dry. Tar in every seam. Lamp oil for three weeks, one cup, and a sea chest with CALDER burned into the lid. Not my chest.' },
    { id: 'smugglers-cupboard', at: [6, 11], radius: 1.6, speaker: 'INES', text: "One crate, no customs stamp, and his apron hung over it. The Customs Hall is forty metres from this wall." },
  ], // prettier-ignore
  triggers: [
    { id: 'start', when: 'start', do: [{ objective: 'Down through the cellars' }] },
    { id: 'cellar', when: 'enter', at: [25, 20], radius: 2, do: [{ objective: 'Cross the cellar: a stair goes up on the far side' }] },
    { id: 'pool', when: ['enter', 'not:did:plug'], at: [56, 20], radius: 2, do: [{ objective: 'The gate is at the bottom. Pull the red hook across the pool' }] },
    { id: 'iron', when: 'key:iron', do: [{ shake: 1.2 }, { message: 'dusk' }] },
    { id: 'iron-wet', when: ['key:iron', 'not:did:plug'], do: [{ objective: 'Iron key. Back to the cistern, and pull the red hook' }] },
    { id: 'pulled', when: 'did:plug', do: [{ shake: 0.6 }] },
    { id: 'drained-key', when: ['did:plug', 'key:iron'], do: [{ objective: 'Iron key, and the water is gone. The gate is at the bottom of the cistern' }] },
    { id: 'drained-first', when: ['did:plug', 'not:key:iron'], do: [{ objective: 'The water is going. The gate wants an iron key: the office, up the north walk' }] },
  ], // prettier-ignore
  quality: { enemies: [14, 40], botSeconds: [90, 520], mechanics: ['switches', 'heights', 'triggers'], skins: 5 },
};
// (you start turned a little to the left of the way on: the first thing one sees is the whole room, its cupboard with it)
MAP.entities = [{ type: 'player', at: [4, 20], facing: -1.02 }, ...(MAP.entities ?? []), ...X];
MAP.decals = [
  { kind: 'damp', at: [22, 20], size: 1.6 },
  { kind: 'scrape', at: [36, 9], size: 1.2 },
];
// ammunition comes from the dead (src/engine/drops.js); marked crates always hold some
MAP.drops = { scale: 1, hard: 1.4 };

export default MAP;
