// The ten Tollbearer / Vael creatures of the look redesign (design/LOOK_BIBLE.md, "Tuned": every creature is an instrument that has been tuned). Same
// contract as every other rig in the game
// (src/render/ground-contract.js): the view owns `root` (world placement), `pose(p)` writes only `rig`, the lowest vertex is lifted onto the contact
// plane by the grounder, a FLYER adds its hover inside
// the rig after grounding. Each factory is makeX(atlasTexture) -> { root, rig, pose, mat } like makeTollbearer / makeDroneGill, and wears ITS OWN
// baked atlas (`choir_<kind>`, cells by name in
// src/render/choir_cells.js). Hit volumes are the ones in src/engine/defs.js and did not move: tools/look/check-rigs.mjs re-applies the project's
// fairness and grounding rules to every rig here.
// Front is +z (the view turns `root` to face the player); screen-right is +x as the player sees a creature facing them.
// Design rules that came out of real renders through the post pass at 480 px: big shapes and big value shifts survive, hairlines do not; a bell is a
// church bell (domed crown, straight waist, flared
// lip), not a funnel; flat card-like panels read as labels; teal is light (eyes, clappers, rings, tells), never paint; a prop worn by the body is
// hung from a joint so the motion can be the instrument.
// Since 2026-12-31 every one has a file of its own (cast_<kind>.js); this one is only the list of them.
import { tollbearer } from './cast_tollbearer.js';
import { gaunt } from './cast_gaunt.js';
import { bellhand } from './cast_bellhand.js';
import { sexton } from './cast_sexton.js';
import { wardengraft } from './cast_wardengraft.js';
import { cantor } from './cast_cantor.js';
import { chorister } from './cast_chorister.js';
import { bulwark } from './cast_bulwark.js';
import { gill } from './cast_gill.js';
import { marksman } from './cast_marksman.js';
import { mender } from './cast_mender.js';
import { weeping } from './cast_weeping.js';
import { acolyte } from './cast_acolyte.js';
import { zealot } from './cast_zealot.js';
import { vaelfolk } from './cast_vaelfolk.js';
import { bellnode } from './cast_bellnode.js';
import { reed } from './cast_reed.js';
import { feeder } from './cast_feeder.js';
import { vat } from './cast_vat.js';
import { seal } from './cast_seal.js';
import { rootanchor } from './cast_rootanchor.js';
import { resonant } from './cast_resonant.js';
import { subcantor } from './cast_subcantor.js';
import { hivecantor } from './cast_hivecantor.js';
import { graftmother } from './cast_graftmother.js';
import { grandcantor } from './cast_grandcantor.js';
import { gatewarden } from './cast_gatewarden.js';
import { rootbell } from './cast_rootbell.js';
export { rootbell, gatewarden, grandcantor, graftmother, hivecantor, subcantor, resonant, tollbearer };

export const FACTORIES = {
  tollbearer,
  gaunt,
  bellhand,
  sexton,
  wardengraft,
  cantor,
  subcantor,
  bellnode,
  gill,
  chorister,
  bulwark,
  weeping,
  acolyte,
  vat,
  reed,
  grandcantor,
  gatewarden,
  seal,
  feeder,
  graftmother,
  vaelfolk,
  zealot,
  resonant,
  hivecantor,
  rootbell,
  rootanchor,
  marksman,
  mender,
};
