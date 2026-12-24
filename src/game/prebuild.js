// A LEVEL AHEAD OF TIME. Building a level takes about half a second and used to happen all at once, after the button. Here it is built in slices of a few
// milliseconds while the player reads the title, looks at their score or rides the ferry (levelSteps in render/levelmesh.js stops at every `yield`), and the
// start takes what is ready. Nothing here is needed for a level to start: asked too early, it finishes the rest on the spot; asked for another level, it steps aside.
import { drain, slice } from '../render/steps.js';

export class Prebuild {
  /** `steps(id)` starts the job of level `id` (a generator that returns its mesh) */
  constructor(steps) {
    this.steps = steps;
    this.id = null;
    this.job = null;
    this.built = null;
  }
  /** this level is probably next */
  want(id) {
    if (this.id === id) return;
    this.id = id;
    this.job = id == null ? null : this.steps(id);
    this.built = null;
  }
  /** a few milliseconds of it; true once the level stands */
  step(ms) {
    if (!this.job) return !!this.built;
    const r = slice(this.job, ms);
    if (r.done) {
      this.built = r.value;
      this.job = null;
    }
    return r.done;
  }
  /** the mesh of level `id`, finished now if it was half done; null when it is another level (that one is let go: nothing of it has reached the card) */
  take(id) {
    const { job, built } = this,
      mine = this.id === id && id != null;
    this.want(null);
    return mine ? (built ?? drain(job)) : null;
  }
}
