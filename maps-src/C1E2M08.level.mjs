// C1E2M08 THE GRAFTING FLOOR: the Episode 2 boss, the Graft-Mother. The production line breaks.
// Scale class COMPRESSION (design/CAMPAIGN_SPINE.md): a roofed hall cut up by the line's own machinery (a long conveyor down the middle, four machine blocks, pillars), so no sightline runs past the limit. The Graft-Mother is a pod the size
// of a room at the north end, her FACE PLATED (2026-11-18, the boss pass: three tenths of a blow from in front, and she turns slowly, so she is fought from the flanks or with blasts); three cradle feeders (west, east, and one behind the conveyor) hatch her guards; she spits spore fans from the start, hatches Drone-Gills from the egg sacs round her, and slams anything that
// reaches her. She wakes when you step onto the floor in front of her dais. Kill the Mother: the exit is locked until she falls.
// Route: the airlock -> the approach (a gang, machinery) -> the door -> the grafting floor: the three feeders, then the Graft-Mother (the bot's `killboss` op) -> the exit.
// Optional: a SECRET stash behind a panel in the approach's south wall: armour and ammunition for the boss.
// Open air vs roof: everything is `g f` (roofed). Nothing is hung in the open.
import { Level } from '../tools/mapkit/builder.mjs';
import { floorBorder } from '../tools/mapkit/accents.mjs';
import { Shape, laneOf } from '../tools/mapkit/shape.mjs';
import { Encounters } from '../tools/mapkit/encounters.mjs';

const L = new Level(66, 56);

// ---- the airlock, the approach, the grafting floor ---------------------------------------------------------------------------------------------------------------------------
L.room([3, 26, 9, 32], { floor: 'f', wall: 'K' }); L.door(10, 31); // the door off the middle of the wall (2026-11-19, the visual pass; it stood at z 29)
L.room([11, 24, 24, 34], { floor: 'g', wall: 'R' }); L.door(25, 29);
L.room([26, 8, 60, 46], { floor: 'f', wall: 'Y' });
// the line's machinery: a long conveyor down the middle, four machine blocks, and short walls round the Mother's dais that break the north sightlines
L.rect([41, 22, 45, 40], 'I');
for (const r of [[30, 20, 34, 24], [52, 20, 56, 24], [30, 32, 34, 36], [52, 32, 56, 36], [34, 12, 35, 15], [51, 12, 52, 15], [35, 28, 36, 29], [50, 28, 51, 29]]) L.rect(r, 'I');
L.room([16, 36, 20, 38], { floor: 'f', wall: 'R' }); L.secretPanel(18, 35);                                    // the stash

// ---- objects ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// THE START ROOM REDRAWN (2026-11-18, the visual pass): Episode 2 opened in one template nine times (a 7 x 7 box, the door centred, the props in mirror
// image). Here it is broken by its own use, off the lane from the spawn to the door: a raised walk along the west wall, one counter in the north half.
L.height([3, 26, 3, 32], 1); L.height([7, 27, 7, 27], 2);
L.put(5, 29, '@');
L.putAll('D', [[6, 27], [6, 31]]); L.putAll('f', [[4, 27], [4, 31]]); L.put(3, 29, 'F'); L.putAll('m', [[5, 26], [5, 32]]); L.putAll('e', [[8, 28], [8, 30]]); L.putAll('r', [[3, 27], [3, 31]]); L.put(7, 29, 'h');
// the approach: a gang, machinery, lanterns; ammunition on the lane z=28..30
L.putAll('t', [[20, 27], [20, 31]]); L.put(18, 29, 'g');
L.putAll('O', [[14, 28], [14, 30], [19, 25], [19, 33]]); L.putAll('D', [[16, 25], [16, 33], [22, 29]]); L.putAll('n', [[12, 29], [24, 28], [24, 30]]); L.putAll('m', [[13, 25], [13, 33], [21, 25], [21, 33]]);
L.putAll('P', [[17, 27], [17, 31]]); L.putAll('e', [[13, 29], [16, 29], [19, 29], [23, 29]]); L.putAll('r', [[12, 28], [12, 30], [17, 29], [21, 29]]); L.putAll('a', [[14, 27], [14, 31], [20, 29]]); L.putAll('h', [[12, 26], [12, 32]]); L.putAll('H', [[24, 26], [24, 32]]);
// the grafting floor: the Graft-Mother on her dais (north centre), her three feeders, the brood's sacs round her; the line's occupants in the lanes; pods and cradles down the walls
L.putAll('t', [[28, 14], [58, 14], [38, 30], [48, 30], [38, 38], [48, 38]]); L.putAll('g', [[29, 18], [57, 18], [37, 26], [49, 26]]); L.putAll('b', [[28, 42], [58, 42], [28, 10]]);
L.putAll('O', [[28, 16], [58, 16], [28, 36], [58, 36], [38, 18], [48, 18], [38, 44], [48, 44]]); L.putAll('D', [[27, 22], [59, 22], [27, 30], [59, 30], [31, 10], [55, 10], [39, 22], [47, 22]]);
L.putAll('n', [[27, 12], [59, 12], [27, 44], [59, 44], [43, 12], [43, 20]]); L.putAll('m', [[33, 16], [53, 16], [33, 28], [53, 28], [33, 40], [53, 40], [43, 42]]);
L.putAll('P', [[37, 20], [49, 20], [37, 34], [49, 34], [28, 28], [58, 28]]);
L.putAll('e', [[27, 16], [59, 16], [27, 40], [59, 40], [37, 16], [49, 16], [38, 24], [48, 24], [38, 36], [48, 36], [33, 28], [53, 28]]);
L.putAll('r', [[27, 18], [59, 18], [27, 38], [59, 38], [37, 22], [49, 22], [38, 32], [48, 32], [43, 18], [46, 42]]);
L.putAll('a', [[28, 20], [58, 20], [28, 34], [58, 34], [38, 28], [48, 28], [41, 44], [43, 10]]);
L.putAll('h', [[27, 14], [59, 14], [27, 42], [59, 42], [37, 24], [49, 24], [38, 40], [48, 40]]); L.putAll('H', [[27, 26], [59, 26], [43, 14], [27, 32], [59, 32], [40, 41]]); L.putAll('v', [[27, 20], [59, 20], [43, 44]]);
// the stash: what is left for the night crew
L.put(17, 37, 'v'); L.put(19, 37, 'v'); L.put(17, 38, 'H'); L.put(19, 38, 'H'); L.put(18, 38, 'e'); L.put(18, 37, 'a'); L.put(17, 36, 'r'); L.put(19, 36, 'r');

// ---- PT-021, rooms that are not boxes (tools/mapkit/shape.mjs: only floor is added and corners are cut, away from every object and the routes' lane; props go into the new bays) ----
const S = new Shape(L, { bayDefaults: { up: 1, lid: 7 }, lane: laneOf('C1E2M08') });
const g0 = S.bayLog.length;
S.hall([26, 8, 60, 46], { sides: { n: { w: 3, gap: 3, d: 2, heart: 'alt' }, s: { w: 3, gap: 3, d: 2, heart: 'alt' }, e: { w: 3, gap: 3, d: 2, heart: 'alt' }, w: { w: 3, gap: 3, d: 2, heart: 'alt' } }, cut: 4 });   // the grafting floor
S.dressBays('cradle', g0);
S.hall([11, 24, 24, 34], { sides: { n: { w: 3, gap: 3, d: 1 }, s: { w: 3, gap: 3, d: 1 } }, cut: 2 });                      // the approach
S.chamfer([3, 26, 9, 32], 'nw ne sw se', 1);
// PT-035: raised ledges along the walls of the roofed rooms, in clean runs (a half-metre step under a lower vault; joins the alcoves)
S.ledges([26, 8, 60, 46]); S.ledges([11, 24, 24, 34]); 
console.log('C1E2M08 shape:', S.report.bays, 'bays,', S.report.corners, 'corners,', S.report.nibs, 'nibs,', S.report.skipped.length, 'skipped,', S.dressing().length, 'props'); if (process.env.SHAPE_REPORT) console.log(S.report.skipped.join(String.fromCharCode(10)));
// ---- end PT-021 shaping ----

// ---- PT-081 fun pass (design/FUN_CHECK.md): a second secret of another kind (a cracked wall), and what the map's standard needs: loops (a bypass) and height (a platform) ----
const FUN = new Encounters(L, { prefix: 'fun' });
FUN.secretRoom({ id: 'orderly-cupboard', search: { region: [3, 3, 62, 52], prefer: [47, 20], lane: laneOf('C1E2M08') }, open: 'shoot', rewards: ['v', 'H'], message: { speaker: 'INES', text: 'An orderly\'s cupboard, sealed from outside. Medicine, and nobody left to use it.' } });
// ---- end PT-081 fun pass ----

// ---- G3 room accents (Session 12 of design/OPUS_HANDOFF.md, tools/mapkit/accents.mjs): the theatre and its wards were flagstone wall to wall (eight rooms on one floor skin). Surgical tile along the walls of the flagstone rooms, foundry plate round the grated one. The second skin is of the same surface family, so
// nothing the simulation does moves (tools/dev/route-fingerprint.mjs: identical) ----
floorBorder(L, [[43,40],[43,17],[30,14],[56,14],[57,28],[30,28],[6,29]], 'f', 't');
floorBorder(L, [[17,29]], 'g', 'j');
// ---- end G3 room accents ----

// OPENING (outside review 2026-11-27): the Grafting Floor says HUNT: the door wall plain metal, and a feeder hose that drops from the airlock ceiling
// and runs into the door; on the far side a second one runs from the door to a hanging cradle. The line is feeding something, before any line of text
L.rect([10, 26, 10, 30], 'K'); L.rect([10, 32, 10, 32], 'K');
const layers = L.layers();

const MAP = {
  // the opening (design/OPENING_VIEWS.md O4, 2026-11-16): Episode 2's nine starts all stared dead-on at the door; turned 15 degrees so the door sits off-centre

  id: 'C1E2M08', name: 'The Grafting Floor', version: 6, startFacing: -1.31, ceilingHeight: 4.2, par: { time: 420 },
  atmosphere: { fog: '#2a1a30', fogDensity: 0.016, sky: 'night', ambient: 0.65, look: 'cradle' },
  entryLoadout: { hp: 100, armor: 0, ammo: { flare: 10, shell: 14, rivet: 60 }, weapons: ['flare', 'scattergun', 'rivet'] },
  intro: { title: 'THE GRAFTING FLOOR', lines: ['Every pipe in the Works ends in this room.', 'Something has been fed here for a very long time.'] },
  outro: 'Next: the Landing Scar, east of the Works.',
  objective: 'The Graft-Mother is at the north end. Her face is plated: get round her. Her three cradle feeders hatch her guards',
  ...layers,
  secrets: [{ id: 'night-stash', panel: [18, 35], cells: [[18, 36], [18, 37], [18, 38]] }],
  groups: [{ name: 'feeders', rect: [30, 14, 30, 14] }, { name: 'feeders', rect: [56, 14, 56, 14] }, { name: 'feeders', rect: [43, 42, 43, 42] }, { name: 'mother', rect: [43, 13, 43, 13] }],
  entities: [
    { type: 'exit', at: [28, 44], locked: true, dest: 'next' },
    { type: 'enemy', kind: 'feeder', at: [30, 14], group: 'feeders' }, { type: 'enemy', kind: 'feeder', at: [56, 14], group: 'feeders' }, { type: 'enemy', kind: 'feeder', at: [43, 42], group: 'feeders' },
    { type: 'enemy', kind: 'graftmother', at: [43, 13], group: 'mother', facing: 'south', summons: [[38, 12], [48, 12], [38, 17], [48, 17]] },
  ],
  messages: [
    { id: 'start', at: [5, 29], radius: 3, speaker: 'SIGNAL HOUSE', text: 'Calder, the head of the line is at the north end, on the Works plan.' },
    { id: 'approach', at: [15, 29], radius: 3, speaker: 'INES', text: 'The line comes in here. Cradles all the way down, and the sound of something large breathing. We are close.' },
    { id: 'floor', at: [30, 29], radius: 3, speaker: 'INES', text: 'There. Three cradle feeders, one on each wing and one behind the conveyor. Each hatches a Gill every so often. Break them and nothing new comes.' },
    { id: 'mother', at: [43, 20], radius: 5, speaker: 'INES', text: 'It\'s a pod the size of a room, and its face is plate. It turns slowly: get to its sides, or blast it. Don\'t stand in the open.' },
    { id: 'stash', at: [18, 37], radius: 2.5, speaker: 'NIGHT LOG', text: 'EMERGENCY STORES FOR THE NIGHT CREW, IN CASE THE LINE SHOULD EVER GO BAD. IT HAS GONE BAD.' },
    { id: 'shield', at: [43, 20], radius: 0.1, speaker: 'INES', text: 'The feeders are gone. All of them. Nothing else is coming out of the walls: it is only her now.' },
    { id: 'broken', at: [28, 44], radius: 3, speaker: 'SIGNAL HOUSE', text: 'The line is broken, Calder. The set is reading something large down in a crater east of the Works.' },
  ],
  triggers: [
    { id: 'mother-wakes', when: 'enter', at: [43, 22], radius: 7, do: [{ wake: 'mother' }] },
    { id: 'shield-down', when: 'dead:feeders', do: [{ objective: 'The feeders are gone. Kill the Graft-Mother: get round her plate' }, { shake: 2 }, { message: 'shield' }] },
    { id: 'mother-dead', when: 'dead:mother', do: [{ exit: { set: 'unlock' } }, { objective: 'The line is broken. The exit is open: south-west corner' }, { shake: 3 }, { message: 'broken' }] },
  ],
  quality: { enemies: [20, 70], botSeconds: [60, 900], mechanics: ['triggers', 'secret'], skins: 5, enemyKinds: { graftmother: 1, feeder: 3, bellhand: 3 },
    scaleClass: 'COMPRESSION', introduces: 'the Graft-Mother: a boss that is a pod the size of a room with a plated face, slow to turn, fought from the flanks; three cradle feeders hatch Drone-Gills; spore fans' },
};

// bolt boxes for the Harpoon rifle (PT-010): ON the lane the route walks. They are appended AFTER every other entity so no other entity's id shifts (an id shift changes what the chaotic bot does)
MAP.entities ??= []; MAP.entities.push(...[[24,29],[45,18],[46,35],[46,23]].map(([x, z]) => ({ type: 'pickup', kind: 'ammo_bolt', at: [x, z] })));
// the Charge-arc lamp and its cells (owner go 2026-10-06), ON the lane, appended last so no other entity's id shifts
MAP.entities.push(...[["ammo_cell",18,30],["ammo_cell",27,21],["ammo_cell",46,22]].map(([kind, x, z]) => ({ type: 'pickup', kind, at: [x, z] })));
// PT-021: the props set down in the new bays (after every other entity: no id shifts)
MAP.entities = [...(MAP.entities ?? []), ...S.dressing()];
// ---- PT-021 marks and growth (render-only data, validated by mapformat: what the place has been through, and where the Vael's growth started) ----
MAP.decals = [{ kind: 'ichorpool', at: [39, 31], size: 1.6 }, { kind: 'ichorpool', at: [38, 26], size: 1.3 }, { kind: 'bloodpool', at: [20, 29], size: 1.3 }, { kind: 'smear', at: [30, 29], rot: 0, size: 2.8, h: 1.0 }];
MAP.growth = [{ at: [39, 31], r: 28, power: 1.4 }];                                                                                                                                                          // the grafting floor: the heart of it
// ---- end PT-021 marks and growth ----

// ---- PT-023 (owner, 2026-10-08: "update all the maps"): ammunition for the carbine (rounds) and the line-thrower (rockets); movable props for the tuning-fork ----
// Every pickup is ON the lane the routes walk (tools/dev/place-near.mjs) and every movable prop OFF the traffic of every route, all appended after every other entity so no id shifts and no route moves.
MAP.entities ??= [];
MAP.entities.push(...[['ammo_round', 26, 29], ['ammo_round', 27, 19], ['ammo_round', 49, 18], ['ammo_round', 46, 33], ['ammo_rocket', 22, 30], ['ammo_rocket', 31, 18], ['ammo_rocket', 46, 25], ['ammo_rocket', 46, 24]].map(([kind, x, z]) => ({ type: 'pickup', kind, at: [x, z] })));
MAP.entities.push(...[['crate', 34, 11], ['barrel', 34, 44], ['sack', 44, 10], ['crate', 44, 46], ['barrel', 53, 15], ['crate', 57, 38], ['sack', 35, 33], ['barrel', 60, 28]].map(([kind, x, z]) => ({ type: 'prop', kind, at: [x, z], movable: true })));
// ---- end PT-023 ----

// ---- PT-025 (owner, 2026-10-09: ammunition from the dead instead of boxes on the road): the compiler leaves out this map's ammunition boxes in its PUBLIC part (they stay in its secrets); src/engine/drops.js, DROPS in defs.js ----
MAP.drops = { scale: 1.3, keep: [[0, 0, 999, 999]] };          // the boss map keeps ALL its ammunition boxes on the ground (its ring of nodes and the mother's hatchlings never drop, only 20 creatures stand on it and the fight eats rivets: with every box of the hall the bot still died on hard, without the airlock's it died more); drops add to them

// ---- PT-076 (the brain, 2026-10-26): an armour vest and a large mend ON the lane, before the places the clumsy strafing bot (Normal) and the route bot (Hard) died once the creatures had a brain. A PAIR, so the parity of every later id is unchanged.
MAP.entities.push({ type: 'pickup', kind: 'armor_vest', at: [46, 20] }, { type: 'pickup', kind: 'health_large', at: [46, 40] });
// ---- end PT-076
FUN.apply(MAP);                                                                                  // PT-081: the fun pass joins the map
// the feeder hoses (appended: no id shifts; nothing to bump into)
MAP.entities.push({ type: 'prop', kind: 'feedpipe', at: [6, 31], yaw: 0, len: 6.6 }, { type: 'prop', kind: 'feedpipe', at: [15, 31], yaw: Math.PI, len: 8.6 });
export default MAP;
