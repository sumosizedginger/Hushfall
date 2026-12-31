// C1E1S01 THE LIGHTHOUSE CELLAR (secret, version 2, 2026-12-25; the owner on version 1: "needs a bit of work as a secret map", "Nothing on the floor moves"). The keeper's
// cellar and the tower over it. The lamp still burns, and a lit lamp holds the tone back: nothing in here stirs and the bell keeps quiet (`bell: { quiet }`).
// Route: the cellar -> the arch -> up the stair, once round the shaft (the second barrel for the scattergun) -> the gallery over the harbour (the road key: the bell
// rings, the lamp goes out, the tower's pods open) -> back down through them -> the road door in the cellar. The lamp's clock weight hangs over the shaft all the way.
// (No gun is ever found first on a secret level, nor ammunition for one: tests/secret-levels.test.js.)
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(34, 30),
  X = [],
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] });

// ---- the sea, east of the rock ----
L.rect([20, 1, 32, 19], '~');
// ---- the tower: nine cells across, its corners cut; a shaft of five in the middle and a stair once round it, a step a cell, a landing in each corner ----
const TOP = 19, // half metres
  ROOF = 15; // metres
L.room([11, 8, 19, 16], { floor: 'f', wall: 'T' });
L.ceiling([11, 8, 19, 16], ROOF);
const step = (r, h) => (L.rect(r, '9'), L.height(r, h));
step([11, 15, 12, 16], 1);
for (let i = 0; i < 5; i++) step([11, 14 - i, 12, 14 - i], 2 + i); // up the west side
step([11, 8, 12, 9], 7);
for (let i = 0; i < 5; i++) step([13 + i, 8, 13 + i, 9], 8 + i); // the north
step([18, 8, 19, 9], 13);
for (let i = 0; i < 5; i++) step([18, 10 + i, 19, 10 + i], 14 + i); // the east
step([18, 15, 19, 16], TOP);
for (const [x, z] of [[11, 8], [19, 8], [11, 16], [19, 16]]) L.rect([x, z, x, z], 'T'); // prettier-ignore
// ---- the gallery: out of the top of the stair, over the harbour ----
L.rect([20, 7, 20, 17], 'T');
L.ceiling([20, 7, 20, 17], ROOF);
L.rect([20, 15, 20, 15], 'f');
L.height([20, 15, 20, 15], TOP);
L.ceiling([20, 15, 20, 15], 12.5);
L.rect([21, 11, 24, 16], 's');
L.height([21, 11, 24, 16], TOP);
// ---- the keeper's cellar, and the arch into the shaft ----
L.room([9, 18, 20, 24], { floor: '.', wall: 'W' });
L.ceiling([9, 18, 13, 24], 3);
L.ceiling([17, 18, 20, 24], 3);
L.rect([14, 18, 16, 23], 'c');
L.rect([8, 17, 20, 17], 'T');
L.rect([21, 18, 21, 20], 'B'); // (the sea ends at the rock)
L.rect([14, 17, 16, 17], 'f');
L.ceiling([14, 17, 16, 17], 3);
// ---- the way out: a short passage to the harbour road ----
L.room([22, 21, 27, 23], { floor: 'f', wall: 'B' });
L.door(21, 22, { key: 'brass' });

L.put(15, 23, '@');
// ================================================================ the cellar: somebody lived here
for (const x of [11, 19]) prop('shelf', x, 18);
for (const x of [13, 17]) prop('solid', x, 21, { tall: 3, body: [[x * 2 + 0.73, 42.73, x * 2 + 1.27, 43.27]] }); // two posts under the great beam (works_cellar.js)
for (const [z, body] of [[19, [18, 39.4, 18.95, 40]], [20, [18, 40, 19.1, 42]], [21, [18.25, 42, 19.13, 42.5]]]) prop('solid', 9, z, { tall: z === 21 ? 1 : 0.7, body: [body] }); // prettier-ignore
// (his bunk and his stove (works_cellar.js)
prop('table', 12, 22);
prop('table', 18, 24);
prop('crate', 9, 24, { supply: true });
prop('crate2', 10, 24);
prop('sack', 9, 23);
prop('barrel', 19, 24);
prop('barrel', 20, 24);
prop('sack', 17, 24);
prop('coil', 13, 24);
prop('lantern', 13, 18, { tint: 'warm' }); // beside the arch
prop('lantern', 20, 21, { tint: 'warm' }); // and beside the road door: it is what you come back for
prop('lamp', 11, 21, { tint: 'warm' });
prop('lamp', 18, 21, { tint: 'warm' });
prop('lamp', 25, 22, { tint: 'warm' });
pick('health_large', 11, 23);
pick('ammo_crate', 19, 19);
// what they hung in his kitchen: these wait for nothing but the bell
pod('tollbearer', 10, 19, 2);
pod('gaunt', 17, 19);
pod('bellhand', 20, 20);
// ================================================================ the shaft
// four of them, letting the lamp's clock run down: when the weight is at the bottom, the lamp stops
man('tollbearer', 15, 12, { job: 'haul', facing: 'south' }); // (right under it)
man('tollbearer', 16, 13, { job: 'haul', facing: 'north' });
man('bellhand', 13, 8, { job: 'count', facing: 'south' });
man('bellhand', 23, 15, { job: 'count', facing: 'east' }); // at the rail, with his back to you: the ships that have not come in
man('tollbearer', 15, 14, { job: 'scrub', facing: 'north' });
prop('crate', 17, 10, { supply: true });
prop('crate2', 13, 14);
prop('barrel', 11, 9);
prop('sack', 19, 9);
for (const [x, z] of [[12, 12], [15, 8], [19, 11]]) prop('lantern', x === 12 ? 11 : x, z, { tint: 'warm' }); // prettier-ignore
pick('health_large', 14, 10);
pick('health_small', 12, 9);
pick('health_large', 18, 8);
// the road key's own: they open when the lamp is out
for (const [k, x, z, n] of [
  ['tollbearer', 13, 12, 2],
  ['gaunt', 17, 13, 2],
  ['tollbearer', 14, 14, 2],
  ['bellhand', 11, 11, 1],
  ['tollbearer', 19, 10, 1],
])
  pod(k, x, z, n, { waits: 'brass' });
// and these come one at a time, one every ten seconds, for as long as you stay
pod('bellhand', 17, 11, 2);
pod('gaunt', 11, 13, 2);
pod('gaunt', 16, 9, 2);
man('tollbearer', 22, 13, { job: 'haul', facing: 'east' }); // up to look at the lamp (on Hard there is one more: maps-src/skill/C1E1S01.json)
// ================================================================ the top
pick('mod_doublebarrel', 19, 15);
pick('key_brass', 21, 12); // in the window: whoever takes it is looking at the lamp when it goes out
pick('armor_vest', 24, 16);
prop('crate', 24, 11, { supply: true });
prop('coil', 22, 16);
prop('lantern', 21, 16, { tint: 'warm', yaw: Math.PI / 2 });
prop('barrel', 24, 14);
X.push({ type: 'exit', dest: 'next', at: [27, 22] });
prop('crate2', 24, 21);
prop('barrel', 26, 23);

const MAP = {
  id: 'C1E1S01',
  name: 'The Lighthouse Cellar',
  version: 2,
  smash: true,
  bell: { quiet: true }, // (it hangs over the harbour and says nothing while the lamp burns)
  targets: [{ id: 'bell', at: [51, 11], y: 19, r: 2.9, hill: true }],
  // the weight that drives the lamp, on its chain
  bones: [{ id: 'weight', at: [31, 6.4, 25], long: 0.3, look: 'weight' }],
  // three tall holes in the tower's wall, between the last flight and the gallery: from the key you look straight at the lamp
  windows: [11, 12, 13].map((z) => ({ at: [20, z], n: [-1, 0], w: 1.66, y: [10.2, 14], bare: true })),
  ceilingHeight: 3.5,
  par: { time: 300 },
  atmosphere: { fog: '#101a2a', fogDensity: 0.008, sky: 'night', look: 'cellar', bay: 0x3c5488 },
  entryLoadout: {
    hp: 100,
    armor: 0,
    ammo: { flare: 10, shell: 18, rivet: 60, cell: 10 },
    weapons: ['flare', 'scattergun', 'rivet', 'boathook', 'arc', 'marlinspike'],
  },
  intro: {
    title: 'THE LIGHTHOUSE CELLAR',
    lines: [
      'The lamp over this cellar has not been out in thirty years.',
      'Your father hung the road key at the very top, so nobody could leave without looking at it.',
    ],
  },
  outro: 'Back to the harbour road. Lamplighter Hill is next.',
  objective: 'The road door is locked. Its key hangs at the top, facing the lamp',
  ...L.layers(),
  scenery: [
    { kind: 'tower', at: [51, 11], great: true },
    { kind: 'town', at: [64, 14], yaw: -Math.PI / 2, w: 90, rows: 4, seed: 11, rise: 5.5, dark: true },
    { kind: 'town', at: [38, -20], yaw: 0, w: 70, rows: 3, seed: 23, rise: 5, dark: true },
  ],
  messages: [
    { id: 'arrive', at: [15, 23], radius: 2, speaker: 'LIGHTHOUSE KEEPER', text: 'Welcome, Calder. I kept this cellar, and then your father did, for the day the harbour needed one. It does now. Sit a minute.' },
    { id: 'log1', at: [12, 21], radius: 1.6, speaker: "WARDEN CALDER'S LOG", text: 'First entry. The hum in the chalk. I knew it for what it was. Ines hears the bells, and she does not hear this.' },
    { id: 'log1b', at: [10, 22], radius: 1.4, speaker: "WARDEN CALDER'S LOG", text: 'I have wondered since the accident whether the ear I damaged is why. I cannot know. If it is, it may be the best thing I ever did.' },
    { id: 'drawing', at: [18, 23], radius: 1.6, speaker: "A CHILD'S DRAWING", text: 'A bell tower ringed in red crayon. In the corner, in your own hand at six years old: "the loud one".' },
    { id: 'weight', at: [15, 16], radius: 1.6, speaker: 'INES', text: "That's the clock weight. It turns the lamp. Down takes nine hours, and then somebody has to wind it. They're letting it down." },
    { id: 'stair', at: [12, 11], radius: 1.6, speaker: 'INES', text: 'He climbed this stair every night for thirty years. My boots would be on the bottom step when he came down.' },
    { id: 'barrel', at: [19, 15], radius: 1.6, speaker: "WARDEN CALDER'S NOTE", text: 'Second barrel for the harbour scattergun. Customs measured that gun and wrote down one. Two shells at a time. Mind your shoulder.' },
    { id: 'lamp', at: [21, 15], radius: 1.6, speaker: 'BEACON NOTES', text: 'The lamp turns all night, for no ship. It is a counter-tone: a sound turned into light. Keep it lit, and it holds the tone back from the harbour.' },
    { id: 'promise', at: [21, 13], radius: 1, speaker: 'INES', text: 'Thank you, Dad. I will keep it lit.' },
    { id: 'dark', at: [2, 2], radius: 0.1, speaker: 'INES', text: "It's gone out. Thirty years he kept it in, and I've had it ten minutes." },
    { id: 'end', at: [24, 22], radius: 1.6, speaker: 'INES', text: "I'll get it lit again, Dad. The hill first." },
  ], // prettier-ignore
  triggers: [{ id: 'brass', when: 'key:brass', do: [{ objective: 'You have the key. Back down, to the road door in the cellar' }, { message: 'dark' }] }],
  quality: { enemies: [5, 34], botSeconds: [40, 300], mechanics: ['heights'], skins: 4 },
};
MAP.entities = [...(MAP.entities ?? []), ...X];
// ammunition comes from the dead (src/engine/drops.js); marked crates always hold some, and his own box by the stove stays
MAP.drops = { scale: 1, keep: [[19, 19]] };

export default MAP;
