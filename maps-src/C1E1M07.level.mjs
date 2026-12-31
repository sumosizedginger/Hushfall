// C1E1M07 SIGNAL HOUSE (version 4, 2026-12-30, design/LEVEL_7_DESIGN.md): the voice of the first six levels lives here. The house has no current and one window is lit, with
// somebody's shape in it. You bring the light back wing by wing, a fuse at a time, and walk home from each trip through a changed place (src/engine/wings.js).
// Route: porch -> the hall and its fuse board -> cellar (brass) and dormitory (iron), in either order, each fuse back to the board -> the loft's door opens -> the bell fuse on
//        the walk over the aerial -> the board -> her room and the hatch out.
// The floor plan is that of version 3, wall for wall (the owner: "I LIKE the current layouts"); only its three closets are gone.
// Heights in half metres: the house 0, the loft 6, the walk in it 9.
import { Level } from '../tools/mapkit/builder.mjs';

const L = new Level(60, 46),
  X = [],
  prop = (kind, x, z, more = {}) => X.push({ type: 'prop', kind, at: [x, z], ...more }),
  man = (kind, x, z, more = {}) => X.push({ type: 'enemy', kind, at: [x, z], ...more }),
  pod = (hatch, x, z, n = 1, more = {}) => prop('pod', x, z, { hatch, ...(n > 1 ? { n } : {}), ...more }),
  pick = (kind, x, z) => X.push({ type: 'pickup', kind, at: [x, z] }),
  one = (x, z) => [x, z, x, z];

// row 5 to row 41: the plan as it was drawn on 2026-10-08 and shaped on 2026-10-10
const PLAN = [
  '##IIIInnnIIIII##############################################',
  '##InnnnnnnnnnI##################################TTTTT#######',
  '##InnnnnnnnnnI#WWWWWWWWWWW######################T...T#######',
  '##InnnnnnnnnnI#WtttttttttW######################T...T#######',
  '##nnnnnnnnnnnI#WtttttttttW#################TTTTTTTSTTTTTTT##',
  '##nnnnnnnnnnnI#WtttttttttW#################TiiiiiiiiiiiiiT##',
  '##nnnnnnnnnnnI#WtttttttttW#################Ti...........iT##',
  '##InnnnnnnnnnI#WtttttttttW#################Ti...........iT##',
  '##InnnnnnnnnnI#WtttttttttWW################Ti...........iT##',
  '##InnnnnnnnnnI#WtttttttttiWWW##############Ti...........iT##',
  '##IInnnnnnnnnI#WWtttttttWiDiWW############ii............iT##',
  '##IIIIIIIIDIIIWWWWWWDWWWWWWiiW###########i..............iT##',
  '########Wiiiiiiiiiiiiiiiiii.iIIIII########ii............iT##',
  '########Wi..................iIgggI#########Ti...........iT##',
  '########Wi..................iIgggI#########Ti...........iT##',
  '#BBBBBBBWi..................iIISIIIIIIIIIIITi...........iT##',
  '#BB:::::Wi..................iIjjjjjjjjjjjjjTi...........iT##',
  '#B::::::Wi..................iIjgggggggggggjTi............ii#',
  '#B::::::Di..................iDjgggggggggggjDi.............i#',
  '#B::::::Wi..................iIjgggggggggggjTi............ii#',
  '#BB:::::Wi..................iIjjjjjjjjjjjjjTi...........iT##',
  '#BBBBBBBWi..................iIIIIIIIIIIIIIITi...........iT##',
  '########Wi..................iW#############Ti...........iT##',
  '########Wi..................iW#############Ti...........iT##',
  '########WiiiiiiiiiiiiiiiiiiiiW############ii............iT##',
  '########PPPPPPPPPPDPPPPPPPPPPP###########i..............iT##',
  '########PccccccccccccccccccccP############ii............iT##',
  '########PccccccccccccccccccccP#############Ti...........iT##',
  '########PccccccccccccccccccccP#############Ti...........iT##',
  '########cccccccccccccccccccccc#############Ti...........iT##',
  '########cccccccccccccccccccccc#############Ti...........iT##',
  '########cccccccccccccccccccccc#############TTiiiiiiiiiiiTT##',
  '########PccccccccccccccccccccP#############TTTTTTTTTTTTTTT##',
  '########PccccccccccccccccccccP##############################',
  '########PccccccccccccccccccccP##############################',
  '########PccccccccccccccccccccP##############################',
  '########PPPPPPPPPPPPPPPPPPPPPP##############################',
]; // prettier-ignore
PLAN.forEach((row, i) => [...row].forEach((c, x) => L.rect(one(x, i + 5), c)));
// the loft: three metres up, its bays, the store behind its north wall, and the walk
const LOFT = [[44, 10, 56, 36], [42, 15, 43, 17], [41, 16, 41, 16], [42, 29, 43, 31], [41, 30, 41, 30], [57, 22, 58, 24]]; // prettier-ignore
for (const r of LOFT) L.height(r, 6).ceiling(r, 9);
L.height([49, 7, 51, 8], 6).height(one(50, 9), 6);
L.height([46, 12, 54, 17], 9).height([46, 18, 54, 18], 8).height([46, 19, 54, 19], 7);
L.ceiling([30, 21, 38, 25], 8);
L.ceiling([39, 21, 42, 25], 9);
L.stairs([37, 21, 42, 25], 'x', 1, 6);
// doors: hers, and the loft's, are worked by the board
for (const [x, z] of [[10, 16], [8, 23], [29, 23], [18, 30]]) L.door(x, z); // prettier-ignore
L.door(20, 16, { remote: true, says: 'Shut tight, till the set is alive.' });
L.door(26, 15, { remote: true });
L.door(43, 23, { remote: true, says: 'No current. The board in the hall wants both fuses.' });
L.secretPanel(50, 9);
L.secretPanel(31, 20);
// the sea has come up through the cellar floor: dry by the door, dry at the far end, and between them a cable lies in it
const WET = [4, 8, 11, 12];
L.fx(WET, 'w');

// ================================================================ things
// THE PORCH, under her window
pod('tollbearer', 6, 25);
pod('tollbearer', 6, 21);
prop('lantern', 7, 22, { tint: 'warm' });
prop('crate', 3, 25, { supply: true });
prop('barrel', 4, 21);
pick('health_small', 5, 25);

// THE HALL. The way in is dark; the glass on the north wall is not. Four racks of relays, and a lens for the lighthouse on its chains in the middle
man('tollbearer', 19, 23, { job: 'scrub', facing: 'east' }); // under the lens
man('tollbearer', 15, 22, { job: 'count', facing: 'north' }); // he counts the relays
man('bellhand', 25, 22, { job: 'count', facing: 'north' });
for (const [z, row] of [[20, 'A'], [26, 'B']]) for (const x of [12, 13, 14]) prop('stack', x, z, { row }); // prettier-ignore
for (const [z, row] of [[20, 'C'], [26, 'D']]) for (const x of [23, 24, 25]) prop('stack', x, z, { row }); // prettier-ignore
pod('tollbearer', 14, 22, 2);
pod('gaunt', 20, 28, 2);
pod('tollbearer', 22, 23);
pod('gaunt', 28, 25, 2);
pod('bellhand', 21, 27);
// with the brass fuse in your hand: between the cellar door and the board
pod('gaunt', 11, 19, 2, { waits: 'brass', guards: true });
pod('tollbearer', 18, 20, 2, { waits: 'brass', guards: true });
// with the iron one: between the dormitory door and the board
pod('bellhand', 17, 20, 1, { waits: 'iron', guards: true });
pod('bellhand', 27, 23, 1, { waits: 'iron', guards: true });
pod('tollbearer', 20, 25, 1, { waits: 'iron', guards: true });
// and for the last one, all the time in plain sight: five in iron, that no bell and no shot opens
const CHOIR = { waits: 'signal', iron: true };
pod('bellhand', 26, 19, 1, CHOIR);
pod('gaunt', 21, 24, 2, CHOIR);
pod('sexton', 17, 22, 1, CHOIR);
pod('gaunt', 14, 28, 1, CHOIR);
pod('tollbearer', 20, 19, 1, CHOIR);
// AND FOR THE SIGNAL (wings.js, the answer). One bound in iron has hung in this hall since she came in, and nothing opens it: the last fuse does. The lens hangs
// between it and the board: whoever has kept it has something to drop on him. And from the rooms she has left behind her they come in by the windows
pod('bulwark', 17, 26, 1, CHOIR);
pod('gaunt', 4, 25, 2, { waits: 'signal' });
pod('bellhand', 26, 21, 1, { waits: 'bell', guards: true });
pod('gaunt', 23, 22, 1, { waits: 'bell', guards: true });
prop('crate2', 9, 28);
prop('crate2', 28, 28);
prop('table', 11, 28);
prop('crate', 9, 18, { supply: true });
prop('crate', 27, 18, { supply: true });
prop('lantern', 10, 22, { tint: 'warm' });
prop('lantern', 28, 26, { tint: 'warm' });
pick('armor_vest', 17, 17); // what she pushes through the hatch
pick('health_large', 18, 17);
pick('health_small', 10, 27);
pick('health_large', 22, 22);
pick('health_large', 26, 17); // under the board's end: for the last fuse

// (`body`, in metres: what stops you is as big as what you see, tests/bodies.test.js)
prop('solid', 16, 8, { body: [[32.6, 17.1, 33.62, 18]] }); // her camp bed
prop('solid', 16, 9, { body: [[32.6, 18, 33.62, 19.5]] });

// THE CELLAR. The dynamo still turns, and stands in the water; the breaker is at the far end, and so is the fuse
for (const x of [7, 8]) prop('solid', x, 10);
man('tollbearer', 10, 9, { job: 'scrub', facing: 'west' });
pod('tollbearer', 5, 12);
pod('gaunt', 10, 12, 2);
pod('tollbearer', 10, 14, 2, { waits: 'brass', guards: true }); // at the door, for whoever comes back with it
pod('tollbearer', 5, 10, 1, { waits: 'brass' });
pod('gaunt', 9, 8, 2, { waits: 'brass' });
pod('sexton', 11, 13, 1, { waits: 'brass', iron: true });
prop('barrel', 3, 14);
prop('crate2', 12, 6);
prop('crate2', 6, 14); // (to run round, and the dry half is where one does)
prop('shelf', 11, 6);
prop('crate', 12, 14, { supply: true });
prop('lantern', 8, 14, { tint: 'warm' });
prop('lantern', 5, 6, { tint: 'teal' });
pick('key_brass', 6, 11); // in the wet, under those who hang there: whoever takes it runs for the breaker
pick('health_large', 9, 7);

// THE DORMITORY. Beds along both walls, all of them made; at the end of the aisle something white
for (const z of [33, 38]) for (const x of [11, 13, 15, 21, 23, 25]) prop('table', x, z); // prettier-ignore
prop('table', 27, 33);
man('tollbearer', 13, 35, { job: 'scrub', facing: 'west' });
man('tollbearer', 24, 36, { job: 'count', facing: 'south' });
pod('mender', 11, 36, 1, { waits: 'iron' }); // at the far end from the fuse and from the door, with those it mends in between
pod('tollbearer', 14, 36, 2);
pod('gaunt', 10, 40);
pod('tollbearer', 22, 35);
pod('tollbearer', 14, 38, 1, { waits: 'iron' });
pod('gaunt', 24, 40, 1, { waits: 'iron' });
pod('tollbearer', 25, 35, 1, { waits: 'iron' });
pod('gaunt', 16, 32, 1, { waits: 'iron', guards: true }); // beside the door
prop('barrel', 12, 37, { volatile: true }); // paraffin for the night lamps
prop('barrel', 9, 33, { volatile: true });
prop('lantern', 10, 32, { tint: 'warm' });
prop('lantern', 28, 40, { tint: 'warm' });
prop('crate', 9, 32, { supply: true });
prop('crate', 28, 32, { supply: true });
pick('key_iron', 28, 38);
pick('health_large', 27, 40);
pick('health_small', 12, 39);
pick('armor_vest', 28, 35);

// THE CORRIDOR, and the stair to the loft
pod('gaunt', 34, 22, 1, { waits: 'iron' });
pod('bellhand', 40, 24, 1, { waits: 'iron' });
pod('gaunt', 38, 22, 1, { waits: 'bell', guards: true }); // and on the way back down
pod('tollbearer', 32, 24, 1, { waits: 'bell', guards: true, iron: true });
prop('lantern', 33, 25, { tint: 'warm' });
pick('health_small', 35, 21);
pick('armor_vest', 34, 25); // before the big one
pick('health_large', 36, 25);

// THE LOFT. A day in the dark, all of them; the big switch is on the far wall, the fuse on the walk
for (const x of [47, 48]) prop('stack', x, 26, { row: 'E' });
for (const x of [52, 53]) prop('stack', x, 26, { row: 'F' });
for (const x of [47, 48]) prop('stack', x, 32, { row: 'G' });
for (const x of [52, 53]) prop('stack', x, 32, { row: 'H' });
man('tollbearer', 47, 24, { job: 'scrub', facing: 'west' });
man('tollbearer', 53, 24, { job: 'count', facing: 'south' });
man('tollbearer', 50, 28, { job: 'haul', facing: 'south' });
man('tollbearer', 48, 34, { job: 'scrub', facing: 'east' });
man('bellhand', 48, 14, { job: 'count', facing: 'south' });
man('bellhand', 53, 15, { job: 'count', facing: 'south' });
pod('gaunt', 47, 29, 1, { waits: 'bell' });
pod('bellhand', 53, 28);
pod('bellhand', 54, 35);
pod('gaunt', 54, 12); // beside the fuse: the others run to the door, and she would walk there alone (quiet.test.js)
pod('tollbearer', 45, 21, 2);
pod('bellhand', 56, 26, 1, { waits: 'bell' });
pod('gaunt', 50, 20, 1, { waits: 'bell', iron: true });
pod('tollbearer', 46, 21, 1, { waits: 'bell', iron: true });
pod('tollbearer', 53, 21, 1, { waits: 'bell' });
pod('gaunt', 56, 30, 1, { waits: 'bell' });
for (const [x, z] of [[45, 33], [55, 28], [44, 12], [56, 18]]) prop('crate2', x, z); // prettier-ignore
prop('crate', 45, 36, { supply: true });
prop('crate', 55, 11, { supply: true });
prop('lantern', 44, 26, { tint: 'warm' });
prop('lantern', 42, 30, { tint: 'teal' });
prop('lantern', 58, 23, { tint: 'teal' });
pick('key_bell', 50, 12);
pick('armor_vest', 54, 13); // at the end of the walk, by the aerial's stay
pick('health_large', 46, 23);
pick('health_large', 55, 31);
pick('health_small', 51, 24);
pick('health_large', 46, 13);

// the two secrets
for (const x of [30, 31, 32]) prop('solid', x, 18, { body: [[Math.max(x * 2, 61.25), 36, Math.min(x * 2 + 2, 64.75), 36.64]] }); // her workbench
pick('mod_longchain', 31, 19);
pick('ammo_cell', 30, 19);
pick('ammo_cell', 32, 19);
prop('lantern', 30, 19, { tint: 'teal' });
pick('armor_vest', 50, 7); // the valve store
prop('crate', 49, 7, { supply: true });
prop('lantern', 51, 7.4, { tint: 'teal' });

// HER ROOM. Nobody hangs in here: this lamp never went out
prop('table', 17, 11);
prop('shelf', 16, 13);
prop('crate2', 23, 14);
pick('health_large', 18, 13);
X.push({ type: 'exit', at: [24, 9], locked: true, dest: 'next' });

// lamps: one in each wing at least, dead until its fuse is in (render/signalview.js); hers has never been out
for (const [x, z] of [[13, 23], [22, 19], [25, 28], [11, 18], [18, 28], [26, 23]]) prop('lamp', x, z, { tint: 'warm', wire: 0.9 }); // prettier-ignore
for (const [x, z] of [[8, 7], [14, 36], [24, 36], [19, 33], [34, 23], [20, 11]]) prop('lamp', x, z, { tint: 'warm' }); // prettier-ignore
for (const [x, z] of [[50, 22], [47, 30], [53, 30], [50, 15]]) prop('lamp', x, z, { tint: 'cool' }); // prettier-ignore

// the board: three sockets side by side (whoever stands before it puts in what she has: wings.js socketFor)
const socket = (id, x, key, act) => X.push({ type: 'switch', id, at: [x, 17], wall: 'north', board: true, once: true, needs: [key], do: act });
socket('fuse-brass', 22, 'brass', [{ shake: 0.5 }]);
socket('fuse-iron', 23, 'iron', [{ shake: 0.5 }]);
socket('fuse-bell', 24, 'bell', [{ shake: 1.4 }, { objective: 'Iron pods opening. Her door opens when the big one is down' }]);
X.push({ type: 'switch', id: 'breaker', at: [5, 6], wall: 'north', once: false, do: [{ shake: 0.4 }] });
// her set: from HEAR to SEND, with the hall in front of her through the glass
X.push({
  type: 'switch',
  id: 'send',
  at: [19, 15],
  wall: 'south',
  once: true,
  do: [{ shake: 1.4 }, { exit: { set: 'unlock' } }, { message: 'vael' }, { objective: 'Port Marrow is on the air. The hatch is open, in the corner: up' }],
});
X.push({ type: 'switch', id: 'lamps', at: [42, 22], wall: 'east', once: true, do: [{ shake: 0.6 }] });

const MAP = {
  id: 'C1E1M07',
  name: 'Signal House',
  version: 6,
  smash: true,
  peak: 3.5,
  bell: { first: [6, 25] },
  // the quay bell, small and far now, behind the porch
  targets: [{ id: 'bell', at: [-26, 34], y: 19, r: 2.9 }],
  wings: {
    rooms: {
      hall: [[9, 17, 28, 29], [3, 5, 12, 15], [2, 9, 2, 11]],
      dorm: [[8, 31, 29, 40], [30, 21, 42, 25]],
      loft: [[44, 10, 56, 36], [41, 15, 43, 17], [41, 29, 43, 31], [57, 22, 58, 24]],
    },
    by: { hall: 'fuse-brass', dorm: 'fuse-iron', loft: 'lamps' },
    glare: 'loft',
    answer: 'fuse-bell',
    live: { switch: 'breaker', rect: WET },
  }, // prettier-ignore
  // two metres of glass and brass, cast for the lighthouse and never carried up the hill (falls.js)
  bones: [{ id: 'lens', look: 'lens', at: [39, 2.95, 47], long: 1.4 }],
  windows: [
    ...[21, 25].map((z) => ({ at: [8, z], n: [1, 0], w: 1.5, y: [1.1, 2.9] })), // porch and hall
    { at: [12, 16], n: [0, 1], w: 1.5, y: [1.1, 2.9] }, // cellar and hall
    ...[12, 25].map((x) => ({ at: [x, 30], n: [0, 1], w: 1.5, y: [1.1, 2.9] })), // hall and dormitory
    { at: [29, 21], n: [1, 0], w: 1.5, y: [1.1, 2.9] }, // hall and corridor
  ],
  ceilingHeight: 4.2,
  par: { time: 620 },
  atmosphere: { fog: '#10182a', fogDensity: 0.008, sky: 'night', look: 'signal', bay: '#24386a' },
  keyLabels: { brass: 'Brass fuse', iron: 'Iron fuse', bell: 'Bell fuse' },
  intro: { title: 'SIGNAL HOUSE', lines: ['Port Marrow has two lights tonight:', 'the one on the rock, and hers.'] },
  outro: 'Next: the Bell Tower of St. Orrin, on the ridge.',
  startFacing: 'east',
  objective: 'Up to the house. One window is lit',
  entryLoadout: {
    hp: 100,
    armor: 0,
    ammo: { flare: 10, shell: 18, rivet: 60, cell: 20, bolt: 5, round: 45 },
    weapons: ['flare', 'scattergun', 'rivet', 'harpoon', 'boathook', 'arc', 'carbine', 'marlinspike', 'mallet'],
  },
  ...L.layers(),
  secrets: [
    { id: 'valve-store', panel: [50, 9], cells: [[50, 8], [49, 8], [51, 8], [49, 7], [50, 7], [51, 7]], open: 'shoot', look: 'valves', tease: 'Something glowed through a crack behind the aerial.' },
    { id: 'relay-cupboard', panel: [31, 20], cells: [[31, 19], [30, 19], [32, 19], [30, 18], [31, 18], [32, 18]], open: 'shoot', look: 'bench', tease: 'Sparks spat out of the corridor wall.' },
  ], // prettier-ignore
  scenery: [{ kind: 'tower', at: [-26, 34], great: true }, { kind: 'town', at: [-34, 8], yaw: 1.2, w: 90, rows: 3, seed: 23, rise: 4 }, { kind: 'lighthouse', at: [-14, -8] }], // prettier-ignore
  messages: [
    { id: 'start', at: [3, 23], radius: 2.2, speaker: 'SIGNAL HOUSE', text: "I see you on the path, Calder. Don't wave. The dynamo turns, but somebody pulled three fuses out of the board and took them for a walk." },
    { id: 'dark', at: [11, 23], radius: 2.4, speaker: 'INES', text: "Black in here. Five paces off they lose me, until I fire. Then they come to where I fired from. So: fire, and don't be there." },
    { id: 'glass', at: [17, 18], radius: 1.8, speaker: 'SIGNAL HOUSE', text: "That's close enough. I came down when I heard the door, but it stays shut till the set's alive. There's a vest in the hatch. Board's on your right." },
    { id: 'board', at: [23, 18], radius: 1.6, speaker: 'FUSE BOARD', text: 'BRASS: hall, cellar. IRON: dormitory, passage. BELL: the set. Loft door: wants the first two.', unless: ['did:fuse-brass', 'did:fuse-iron'] },
    { id: 'cable', at: [10, 13], radius: 1.8, speaker: 'CHALKED ON THE DOOR', text: "CABLE'S DOWN IN THE WET. THROW THE FAR BREAKER AND WHATEVER STANDS IN IT COOKS. SO DO YOU." },
    { id: 'dorm', at: [18, 32], radius: 2.4, speaker: 'INES', text: "Beds. All made. Whoever slept here got up in the night and didn't undo them." },
    { id: 'white', at: [0, 0], radius: 0.1, speaker: 'INES', text: "A white one, at the far end. It puts glass on the others. Kill it and the glass goes, all of it." },
    { id: 'lamp-lit', at: [0, 0], radius: 0.1, speaker: 'SIGNAL HOUSE', text: 'The lighthouse lamp is lit, Calder. Your father wrote that a lit lamp holds the tone back. I cannot say it does. I keep it lit.' },
    { id: 'attic', at: [38, 23], radius: 2, speaker: 'SIGNAL HOUSE', text: "Last fuse is up by the aerial. Big switch by the door wakes the whole loft at once, and blinds it for a breath or three. Or go in dark, and never stand where you fired." },
    { id: 'alive', at: [0, 0], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "It's alive! And so is everything in iron. I'm not opening this door with him out there, Calder. Bring the lens down on him." },
    { id: 'alive2', at: [0, 0], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "It's alive! And so is everything in iron. I'm not opening this door with him out there, Calder. Let him run at a wall. Then shoot what he hides." },
    { id: 'down', at: [0, 0], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "Door's open. The big switch by my window: throw it over to SEND. Then the whole town has a voice." },
    { id: 'vael', at: [0, 0], radius: 0.1, speaker: 'UNKNOWN (VAEL)', text: 'TOLL RECEIVED. THE FIRST BELL HAS RUNG. PORT MARROW IS NOT THE END OF THE LINE. IT IS THE MIDDLE OF IT. SING WHEN THE BELL SINGS.' },
    { id: 'hatch', at: [0, 0], radius: 0.1, speaker: 'SIGNAL HOUSE', text: "That wasn't a station. That was a summons. I'm up the ladder, and I'm staying on the air. Go: the tower on the ridge is already ringing." },
    { id: 'valves', at: [50, 7], radius: 1.4, speaker: 'INES', text: "Spare valves, all of them warm. She's been hoarding her voice." },
    { id: 'bench', at: [31, 19], radius: 1.4, speaker: 'INES', text: 'Her workbench. She was winding a longer chain for an arc lamp, for somebody. It has my name on the tag.' },
  ], // prettier-ignore
  triggers: [
    { id: 'start', when: 'start', do: [{ objective: 'Up to the house. One window is lit' }] },
    { id: 'in', when: 'enter', at: [11, 23], radius: 2.6, do: [{ objective: 'Two fuses to find: one behind the DYNAMO door, one behind BEDS' }] },
    { id: 'brass', when: 'key:brass', do: [{ shake: 0.8 }, { objective: 'Brass fuse. Take it to the board in the hall: marked on your map' }] },
    { id: 'iron', when: 'key:iron', do: [{ shake: 0.8 }, { message: 'white' }, { objective: 'Iron fuse. Take it to the board in the hall: marked on your map' }] },
    { id: 'both', when: ['key:brass', 'key:iron'], do: [{ objective: 'Both fuses in hand. The board is marked on your map' }] },
    { id: 'brass-in', when: ['did:fuse-brass', 'not:did:fuse-iron', 'not:key:iron'], do: [{ objective: 'The hall has light. The other fuse is behind the door marked BEDS' }] },
    { id: 'lit', when: 'did:fuse-iron', do: [{ message: 'lamp-lit' }] },
    { id: 'iron-in', when: ['did:fuse-iron', 'not:did:fuse-brass', 'not:key:brass'], do: [{ objective: 'The dormitory has light. The other fuse is behind the door marked DYNAMO' }] },
    { id: 'loft', when: ['did:fuse-brass', 'did:fuse-iron'], do: [{ open: [43, 23] }, { objective: 'Loft door is open, at the end of the passage. The bell fuse is by the aerial' }] },
    { id: 'alive', when: ['did:fuse-bell', 'not:fell:bones:lens'], do: [{ message: 'alive' }] },
    { id: 'alive2', when: ['did:fuse-bell', 'fell:bones:lens', 'not:msg:alive'], do: [{ message: 'alive2' }] },
    { id: 'after', when: ['enter', 'did:send'], at: [21, 12], radius: 3.4, do: [{ message: 'hatch' }] },
    { id: 'down', when: ['did:fuse-bell', 'dead:heavy'], do: [{ open: [20, 16] }, { open: [26, 15] }, { message: 'down' }, { objective: 'Her door is open. Throw the big switch by it over to SEND' }] },
    { id: 'bell', when: 'key:bell', do: [{ shake: 1.2 }, { objective: 'Bell fuse. Back down to the board' }] },
  ], // prettier-ignore
  quality: { enemies: [10, 90], botSeconds: [90, 620], mechanics: ['heights', 'switches', 'triggers'], skins: 6 },
};
MAP.entities = [{ type: 'player', at: [3, 23], facing: 'east' }, ...X];
// what the place has been through
MAP.decals = [
  { kind: 'bloodpool', at: [14, 35], size: 1.3 },
  { kind: 'smear', at: [20, 36], rot: 0.1, size: 2.4, h: 0.9 },
  { kind: 'soot', at: [23, 17], wall: 'north', y: 2.6, size: 1.6 },
  { kind: 'damp', at: [6, 13], size: 1.6 },
];
// ammunition comes from the dead (src/engine/drops.js); marked crates always hold some
MAP.drops = { scale: 1, hard: 1.4 };

// what the robot walks: [x, z] = go there and fight, [x, z, 0] = only go there
const porch = [[5, 23], [7, 23], [10, 23], [16, 21], [21, 22]], // prettier-ignore
  board = [[23, 18], { op: 'switch', id: 'fuse-brass' }],
  cellar = [[11, 18], [10, 17, 0], [10, 14], [9, 13], [9, 8], [6, 7], [6, 11, 0], [5, 7, 0], { op: 'wait', seconds: 1.5 }, { op: 'switch', id: 'breaker' }, [6, 7], [9, 7], [9, 13], [10, 14], [10, 17, 0], [15, 18]], // prettier-ignore
  dorm = [[20, 25], [18, 28], [18, 31, 0], [18, 34], [13, 36], [23, 36], [27, 36], [28, 38, 0], [26, 36], [20, 35], [18, 32], [18, 28, 0], [20, 24]], // prettier-ignore
  board2 = [[23, 18], { op: 'switch', id: 'fuse-iron' }],
  secrets = [[31, 23, 0], { op: 'crack', at: [31, 20], from: [31, 23] }, [31, 19, 0], [30, 19, 0], [32, 19, 0], [31, 19, 0], [31, 22, 0]],
  store = [[50, 13, 0], [50, 11, 0], { op: 'crack', at: [50, 9], from: [50, 11] }, [50, 8, 0], [50, 7, 0], [50, 8, 0], [50, 11, 0], [45, 11, 0], [45, 19, 0]],
  up = [
    [27, 22],
    [30, 23, 0],
    [33, 23],
    [36, 23],
    [41, 23, 0],
    [42, 23, 0],
  ],
  lit = [[42, 22, 0], { op: 'switch', id: 'lamps' }, [41, 23], [45, 23], [50, 24], [50, 29], [50, 23]], // prettier-ignore
  dark = [
    [45, 23],
    [50, 24],
    [50, 29],
    [50, 23],
  ],
  fuse = [
    [50, 20],
    [50, 17],
    [50, 12, 0],
    [50, 16],
    [50, 20],
    [47, 22],
    [44, 23],
    [42, 23, 0],
    [36, 23],
    [31, 23],
    [28, 23, 0],
    [24, 22],
  ],
  out = [
    [24, 18],
    { op: 'switch', id: 'fuse-bell' },
    [26, 22],
    { op: 'wait', seconds: 3 },
    [21, 21],
    [21, 18],
    [20, 17, 0],
    [19, 15, 0],
    { op: 'switch', id: 'send' },
    [20, 13],
    [23, 10, 0],
    [24, 9, 0],
  ];
export const waypoints = {
  main: [...porch, ...cellar, ...board, ...dorm, ...board2, ...up, ...lit, ...fuse, ...out],
  secret: [...porch, ...dorm, ...board2, ...cellar, ...board, ...up.slice(0, 2), ...secrets, ...up.slice(2), ...dark, ...fuse.slice(0, 3), ...store, ...fuse.slice(5), ...out],
}; // prettier-ignore

export default MAP;
