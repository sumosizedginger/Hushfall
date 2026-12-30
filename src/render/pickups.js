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
import { makeStuckWeapon } from './stuckweapon.js';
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
for (const id of ['boathook', 'marlinspike', 'mallet', 'axe', 'chainsaw']) MAKERS['weapon_' + id] = (k, props, flare, guns) => makeStuckWeapon(k, flare, guns);

/** kind -> (kind, the props atlas, the flare cannon's, the guns') => a group */
export const pickupMaker = (kind) => MAKERS[kind] ?? (/^(mod|ld)_/.test(kind) ? makePickupPart : makePickup);

/** where it is and how it moves: it bobs and turns; what is stuck in the floor stands still until somebody pulls it out; what hangs on a nail stirs in the wind */
export function placePickup(v, it, time) {
  const y = it.y ?? 0;
  if (v.userData.stands) {
    v.position.set(it.x, y, it.z);
    v.rotation.y = it.id;
    v.userData.stands(time);
  } else if (it.hung) {
    v.position.set(it.x, y, it.z);
    v.rotation.y = Math.PI / 2 + 0.12 * Math.sin(time * 1.3);
  } else {
    v.position.set(it.x, y + 0.18 + Math.sin(time * 2.2 + it.id) * 0.05 + (it.kind.startsWith('key') ? 0.25 : 0), it.z);
    v.rotation.y = time * 0.9 + it.id;
  }
}
