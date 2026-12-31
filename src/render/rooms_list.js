// The doors anybody can see (a secret's `look`), each with the room behind it: the opening it needs stands in deadletters.js HATCH. levelmesh.js asks this list and
// knows none of them by name.
import { formPapers, steelDoor } from './formdoor.js';
import { hookRoom, letterRoom, rollingGrille } from './deadletters.js';
import { shopRoom, shopShutter } from './marketrooms.js';
import { pourHatch, pourRoom, waxDoors, waxRoom } from './cellarrooms.js';
import { lampDoor, lampRoom, strokeDoor, watchRoom } from './hillrooms.js';
import { drainBars, drainRoom, ticketRoom, ticketWindow } from './ferryrooms.js';
import { coldDoor, coldRoom, ringersDoor, ringersRoom } from './towerrooms.js';

export { formPapers };
export const ROOMS = {
  grille: [rollingGrille, letterRoom],
  forms: [steelDoor, hookRoom],
  shop: [shopShutter, shopRoom],
  wax: [waxDoors, waxRoom],
  pour: [pourHatch, pourRoom],
  lamplit: [lampDoor, lampRoom],
  strokes: [strokeDoor, watchRoom],
  ticket: [ticketWindow, ticketRoom],
  drain: [drainBars, drainRoom],
  cold: [coldDoor, coldRoom],
  ringers: [ringersDoor, ringersRoom],
};
