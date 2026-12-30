// WHAT LIES THERE TO BE TAKEN: which model stands for which kind. Every kind of defs.js PICKUPS has one (tests/pickups-seen.test.js): the parts of the guns and the
// special ammunition had none for ten weeks, and nobody was told.
import { makePickupOil, makePickupCrate } from './models_c2.js';
import { makePickup } from './models.js';
import { makePickupCarbine } from './models_carbine.js';
import { makePickupRocket } from './models_rocket.js';
import { makePickupFork } from './models_fork.js';
import { makePickupMortar } from './models_mortar.js';
import { makePickupRivet } from './models_rivet.js';
import { makePickupHarpoon } from './models_harpoon.js';
import { makePickupArc } from './models_arc.js';
import { makePickupMelee } from './models_melee.js';
import { makePickupPart } from './models_parts.js';

const MAKERS = {
  oil: () => makePickupOil(),
  ammo_crate: () => makePickupCrate(),
  ammo_rivet: makePickupRivet,
  weapon_rivet: makePickupRivet,
  ammo_bolt: makePickupHarpoon,
  weapon_harpoon: makePickupHarpoon,
  ammo_cell: makePickupArc,
  weapon_arc: makePickupArc,
  ammo_round: makePickupCarbine,
  weapon_carbine: makePickupCarbine,
  ammo_rocket: makePickupRocket,
  weapon_linethrower: makePickupRocket,
  weapon_fork: makePickupFork,
  weapon_mortar: makePickupMortar,
};
for (const id of ['boathook', 'marlinspike', 'mallet', 'axe', 'chainsaw']) MAKERS['weapon_' + id] = (k, props, flare, guns) => makePickupMelee(k, flare, guns);

/** kind -> (kind, the props atlas, the flare cannon's, the guns') => a group */
export const pickupMaker = (kind) => MAKERS[kind] ?? (/^(mod|ld)_/.test(kind) ? makePickupPart : makePickup);
