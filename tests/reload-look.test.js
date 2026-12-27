// WHAT A RELOAD LOOKS AND SOUNDS LIKE (the owner, 2026-12-26: "as realistic as we can get it"; of the first try: "d grade"). A machine cannot say a motion is good. It can
// say these four things are never wrong: the hand does not teleport, nothing it holds appears out of the air, every step is heard, and everything ends where it began.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CLIPS } from '../src/engine/clips.js';
import { reloadPose, restPose } from '../src/render/reload-anim.js';
import { weaponPose } from '../src/render/weapon-pose.js';
import { handSpeed, reloadTime } from '../src/engine/clips.js';
import { DIFFICULTY } from '../src/engine/defs.js';
import { soundsForEvent } from '../src/audio/events.js';
import { SFX } from '../src/audio/synth.js';
import { makeFlareCannon, makeScattergun } from '../src/render/models_guns.js';
import { makeRivetDriver } from '../src/render/models_rivet.js';
import { makeHarpoonRifle } from '../src/render/models_harpoon.js';
import { makeArcLamp } from '../src/render/models_arc.js';
import { makeCarbine } from '../src/render/models_carbine.js';
import { makeLineThrower } from '../src/render/models_rocket.js';
import { makeMortar } from '../src/render/models_mortar.js';

const MAKE = {
  flare: makeFlareCannon,
  scattergun: makeScattergun,
  rivet: makeRivetDriver,
  harpoon: makeHarpoonRifle,
  arc: makeArcLamp,
  carbine: makeCarbine,
  linethrower: makeLineThrower,
  mortar: makeMortar,
};
/** a whole reload as the simulation runs it: [{ seg, i, t }, ...] at 60 pictures a second */
function whole(gun, dry) {
  const C = CLIPS[gun],
    segs = C.each
      ? [
          [dry && C.each.dryOpen ? 'dryOpen' : 'open', 0],
          ['one', 0],
          ['one', 1],
          ['close', 2],
        ]
      : [[dry ? 'dry' : 'quick', 0]],
    out = [];
  for (const [seg, i] of segs) {
    const T = (C.each ?? C)[seg].T;
    for (let t = 0; t < T; t += 1 / 60) out.push({ gun, seg, t, dry, v: 0, i, n: 2, k: 1 });
  }
  return out;
}
const at = (o) => o.getWorldPosition(new THREE.Vector3());
const seen = (o) => {
  for (let q = o; q; q = q.parent) if (!q.visible) return false;
  return true;
};
// (a glove and a working hand have different handles, not different places)
const middle = (o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
/** the leaps of a list of places: how far each is from the one before */
const leaps = (list) => list.slice(1).map((p, i) => p.distanceTo(list[i]));
const SIGHT = -0.2, // below this the hand is under the picture
  LEAP = 0.19; // metres in a sixtieth of a second, in the gun's own space: a flick of the wrist does 0.15

test('the check sees a hand that teleports', () => {
  assert.ok(Math.max(...leaps([0, 0.05, 0.1, 0.5].map((x) => new THREE.Vector3(x, 0, 0)))) > LEAP);
});

for (const gun of Object.keys(CLIPS).filter((g) => MAKE[g]))
  for (const dry of CLIPS[gun].each || CLIPS[gun].quick ? [true, false] : [true])
    test(`${gun}, ${dry ? 'empty' : 'rounds left'}: the hand travels, what it holds comes with it, and the gun ends as it began`, () => {
      const rig = MAKE[gun](null, null),
        hands = () => Object.values(rig.L.shapes).filter((h) => h.visible),
        path = [],
        first = [];
      const rest = () => {
        rig.group.updateMatrixWorld(true);
        return [
          at(rig.L.hand),
          ...Object.values(rig.parts)
            .filter((o) => o?.isObject3D)
            .map((o) => (o.visible ? at(o) : new THREE.Vector3(0, -99, 0))),
        ];
      };
      restPose(rig);
      const before = rest(),
        held = rig.parts.held ?? [];
      let was = held.map(() => false);
      for (const rl of whole(gun, dry)) {
        const p = reloadPose(rig, rl);
        assert.ok(p.pos.every(Number.isFinite) && p.rot.every(Number.isFinite));
        rig.group.position.set(...p.pos);
        rig.group.rotation.set(...p.rot);
        rig.group.updateMatrixWorld(true);
        assert.ok(hands().length <= 1, 'one left hand at a time');
        const h = hands()[0];
        if (h) path.push(middle(h));
        const now = held.map(seen),
          fromGun = [rig.parts.husk, ...(rig.parts.spent ?? []), rig.parts.lying]; // (these come out of the gun, not out of a hand)
        now.forEach((on, i) => {
          if (on && !was[i] && h && !fromGun.includes(held[i])) first.push([i, rl.seg, +rl.t.toFixed(2), +at(held[i]).distanceTo(at(h)).toFixed(3)]);
        });
        was = now;
      }
      assert.ok(path.length > 20, 'the hand is seen');
      const worst = Math.max(...path.slice(1).map((q, i) => (Math.min(q.y, path[i].y) < SIGHT ? 0 : q.distanceTo(path[i]))));
      assert.ok(worst < LEAP, `the hand jumps ${worst.toFixed(3)} m in one picture`);
      const loose = first.filter(([, , , d]) => d > 0.3);
      assert.deepEqual(loose, [], 'something appeared away from the hand: [which, segment, second, metres]');
      restPose(rig);
      rig.group.position.set(0, 0, 0);
      rig.group.rotation.set(0, 0, 0);
      rest().forEach((p, i) => assert.ok(p.distanceTo(before[i]) < 1e-4, 'left out of place: ' + i));
    });

// The owner, 2026-12-26, of the first ones: "VERY fast, to the point where you can't even really see what is happening, and some of the animations aren't even on the
// screen". The hands were at 80 to 92% of the way down, where the HUD's plates begin, and the shotgun took 0.9 s in the hands of somebody with its mod on Easy.
const EYE = new THREE.PerspectiveCamera(58, 16 / 9, 0.01, 10),
  PLATES = 85; // % of the way down: under this the HUD has the picture
for (const gun of Object.keys(CLIPS).filter((g) => MAKE[g]))
  test(`${gun}: what the hand does is on the screen, above the plates`, () => {
    const rig = MAKE[gun](null, null),
      C = CLIPS[gun],
      low = [];
    EYE.updateMatrixWorld();
    for (const [seg, S] of Object.entries(C.each ?? { quick: C.quick, dry: C.dry }))
      for (const [t, step] of S?.steps ?? []) {
        const w = weaponPose(rig, { ads: 0, sprint: 0, reload: reloadPose(rig, { gun, seg, t, dry: /dry/.test(seg), v: 0, i: 0, n: 2, k: 1 }) });
        rig.group.scale.setScalar(w.scale);
        rig.group.position.set(...w.pos);
        rig.group.rotation.set(...w.rot);
        rig.group.updateMatrixWorld(true);
        const p = middle(Object.values(rig.L.shapes).find((h) => h.visible)).project(EYE),
          x = 50 + 50 * p.x,
          y = 50 - 50 * p.y;
        if (y > PLATES || x < 15 || x > 85) low.push(`${seg} ${step}: ${x.toFixed(0)}% across, ${y.toFixed(0)}% down`);
      }
    assert.deepEqual(low, []);
  });

test('nobody has hands too quick to see: the quickest that can be bought still take a second', () => {
  for (const difficulty of Object.keys(DIFFICULTY))
    for (const gun of Object.keys(CLIPS)) {
      const w = { difficulty, upgrades: { hands: { [gun]: 2 }, mods2: { doublebarrel: 1 } }, player: { mods: { doublebarrel: 1 } } },
        s = reloadTime(gun, true, 2, handSpeed(w, gun));
      assert.ok(s >= 1, `${gun} on ${difficulty}: ${s.toFixed(2)} s`);
    }
});

test('every step of every reload is heard, and every sound of it exists', () => {
  for (const [gun, C] of Object.entries(CLIPS))
    for (const [seg, S] of Object.entries(C.each ?? { quick: C.quick, dry: C.dry }))
      for (const [, step] of S?.steps ?? []) {
        const s = soundsForEvent({ type: 'reload_step', gun, step, v: 0, i: 0, dry: seg === 'dry' });
        assert.ok(s.length > 0, `${gun} ${seg} ${step} is silent`);
        for (const { id } of s) assert.equal(typeof SFX[id], 'function', id);
      }
});
