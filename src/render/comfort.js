/**
 * what the comfort settings make of every camera motion and flash (1 = as built): head bob, the shake, the view's own kicks (recoil, a swing), the
 * widening of the view (sprint, air, a parry, a hit), the weapon's sway, the hurt flash, the muzzle light. reduced motion stills all of them.
 */
export function comfortFor({ reducedMotion = false, headBob = 'full', reduceFlashes = false } = {}) {
  const bob = headBob === 'off' ? 0 : headBob === 'gentle' ? 0.5 : 1;
  const c = reducedMotion
    ? { bob: 0, shake: 0, kick: 0.25, fov: 0, sway: 0.25, hurt: 0.35, muzzle: 0.4, boom: 1, flashMesh: true }
    : { bob, shake: 1, kick: 1, fov: 1, sway: 1, hurt: 1, muzzle: 1, boom: 1, flashMesh: true };
  // a separate choice from motion: what flares brightly, whether or not the camera moves
  return reduceFlashes ? { ...c, hurt: Math.min(c.hurt, 0.35), muzzle: Math.min(c.muzzle, 0.25), boom: 0.35, flashMesh: false } : c;
}
