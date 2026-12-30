// WHEN THE GOAL HANGS ON THE SCREEN (carved out of ui.js, 2026-12-30). When it is new; for a moment every hundred seconds, for whoever has lost the thread; and whenever
// something refuses the hand: a shut door that says nothing about why leaves the player standing there (level 7, the owner: "And here I am stuck, unable to move forward").

/** the HUD in a quiet moment (hud.css): how long the guns stay after a change (ms), how long the goal hangs there (s of play), and how often it is hung out again */
export const QUIET = Object.freeze({ guns: 2600, goal: 12, again: 100, back: 7, letter: 22 });
/** is the goal on the screen `t` seconds after it was given? */
export const goalShown = (t) => t < QUIET.goal || (t - QUIET.goal) % QUIET.again > QUIET.again - QUIET.back;
const SHUT = ['door_remote', 'door_locked', 'exit_locked', 'switch_need', 'switch_dead'];

export class Goal {
  constructor() {
    this.world = null;
    this.text = undefined;
    this.at = 0;
    this.shut = -Infinity; // when something last refused her
  }
  /** an event of the simulation */
  heard(e) {
    if (SHUT.includes(e.type) && this.world) this.shut = this.world.time;
  }
  /** once a frame -> is it on the screen? */
  update(w) {
    if (w !== this.world || w.objective !== this.text) Object.assign(this, { world: w, text: w.objective, at: w.time, shut: -Infinity });
    return goalShown(this.since(w)) || w.time - this.shut < QUIET.goal;
  }
  since(w) {
    return w.time - this.at;
  }
}
