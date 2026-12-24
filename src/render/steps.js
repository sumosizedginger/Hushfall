// WORK IN SLICES: a job that takes most of a second (building a level) written as a generator, which stops at every `yield` and can be taken up again. The game
// runs it a few milliseconds a frame behind the title or while the player rides to the next level (game/prebuild.js); whoever needs it now drains it.
/** the whole job, at once */
export function drain(job) {
  let r = job.next();
  while (!r.done) r = job.next();
  return r.value;
}
/** as much of the job as fits in `ms` (one step at least): { done, value } */
export function slice(job, ms, now = () => performance.now()) {
  const end = now() + ms;
  let r = job.next();
  while (!r.done && now() < end) r = job.next();
  return r;
}
