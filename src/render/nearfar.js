// NEAR AND FAR (2026-12-30). A sculpted creature has some twelve thousand triangles, and twenty of them may be awake at once. Nobody sees them at fifteen metres: there the
// same creature wears a second cut of the same skin, light enough for the old limit of the crowd (3,200). `makeDetail(root)` gives a creature its switch, `wantsNear` says
// which cut it should wear (with a little stubbornness, so one that stands on the line does not flicker), and `settle` puts to rest what does not move:
//   far away   one merged mesh, a single draw call (as it always was)
//   near by    the fine rig itself, simply left as it stands: merging it would cost 1.7 MB and some milliseconds for every sleeper you walk past
import { mergeStatic } from './merge.js';
import { keep } from './free.js';

export const NEAR = { in: 9, out: 11.5 };

const shapes = (rig) => {
  const out = [];
  rig.traverse((o) => void (o.isMesh && out.push(o)));
  return out;
};
/**
 * the switch of one creature: detail(true) = the fine cut, detail(false) = the light one. The light one is not the fine one with corners taken away (that ate the ribs and
 * put holes in the bell): it is sculpted again from the same formulas with a coarser chisel. `light` = the rig of that twin, piece for piece the same; or the `cuts` of an
 * earlier one of its kind. Both cuts belong to the kind and stay: one that died far off in its light cut used to leave the near one's last few shapes on the card for ever.
 */
export function makeDetail(rig, light) {
  const mine = shapes(rig),
    cuts = light.fine ? light : { fine: mine.map((o) => keep(o.geometry)), coarse: shapes(light).map((o) => keep(o.geometry)) },
    parts = mine.map((o, i) => [o, (o.geometry = cuts.fine[i]), cuts.coarse[i]]);
  if (cuts.coarse.length !== mine.length) throw new Error('the light cut is another creature');
  const detail = (near) => {
    for (const [o, fine, coarse] of parts) o.geometry = near ? fine : coarse;
  };
  return Object.assign(detail, { cuts });
}
/** should it wear the fine cut, seen from `eye`? */
export const wantsNear = (v, e, eye) => Math.hypot(e.x - eye.x, (e.y ?? 0) + 1 - eye.y, e.z - eye.z) < (v.near === false ? NEAR.in : NEAR.out);

/** a body whose floor has taken it somewhere else since (a lift, the ferry under way): it must be drawn live again */
const carried = (at, e) => Math.abs(e.x - at[0]) + Math.abs((e.y ?? 0) - at[1]) + Math.abs(e.z - at[2]) > 1e-3;

/** nothing to do for this one in this frame: it lies or sleeps where it did, in the cut it should wear */
export const atRest = (v, e, calm, eye) => !!(v.frozen || v.rest) && calm && !carried(v.frozenAt, e) && (!v.detail || wantsNear(v, e, eye) === v.near);

function melt(scene, v) {
  scene.remove(v.frozen);
  v.frozen.traverse((o) => o.isMesh && o.geometry.dispose());
  v.frozen = null;
  scene.add(v.root);
}
/** one merged mesh for everything it shows (~35 draw calls -> 1); its own rig leaves the scene until it wakes */
function freeze(scene, v) {
  v.root.updateMatrixWorld(true);
  const f = v.root.clone(true),
    spare = []; // (what is hidden stays out of it: the hands she has for other weapons hung in the air over her body)
  for (const c of f.children) c.traverse((o) => o.visible || spare.push(o));
  for (const o of spare) o.removeFromParent();
  scene.add(f);
  f.updateMatrixWorld(true);
  mergeStatic(f, { disposeSources: false, cull: true });
  f.position.set(0, 0, 0);
  f.rotation.set(0, 0, 0);
  f.updateMatrixWorld(true);
  f.traverse((o) => {
    o.matrixAutoUpdate = false;
  });
  v.frozen = f;
  v.root.visible = false;
  scene.remove(v.root);
}
/**
 * the end of a creature's turn in the frame. An enemy that sleeps, and a body that has finished falling, stand perfectly still (`still`): they are put to rest, and taken out
 * of it the moment they wake, die or are raised. One on a MOVING floor (`steady` false) is not: the merge bakes the world height, it would be left buried or hovering.
 */
export function settle(scene, v, e, { still, was, eye }) {
  const steady = Math.abs((e.y ?? 0) - (was.y ?? e.y ?? 0)) + Math.abs(e.x - was.x) + Math.abs(e.z - was.z) < 1e-4;
  if (v.gibbed) {
    if (v.frozen) melt(scene, v);
    v.root.visible = false;
    v.rest = false;
    return;
  }
  if (v.detail) {
    const near = wantsNear(v, e, eye);
    if (near !== v.near) {
      if (v.frozen) melt(scene, v);
      v.root.visible = true;
      v.detail((v.near = near));
    }
  }
  if (v.frozen && (!still || carried(v.frozenAt, e))) {
    melt(scene, v);
    v.root.visible = true;
  } else if (still && steady && !v.frozen) {
    if (!(v.rest = !!v.near)) freeze(scene, v);
    v.frozenAt = [e.x, e.y ?? 0, e.z];
  }
  if (!still || v.frozen) v.rest = false;
}
