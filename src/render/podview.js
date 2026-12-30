// The pods that open (src/engine/podbell.js says when): they breathe, tremble, split and hang there torn and dripping while their light dies. Render only.
import { Color, Group, Matrix4, Mesh } from 'three';
import { LAW, litK } from '../engine/podbell.js';
import { podFrom, podKey } from '../engine/pods.js';
import { fuse, makeHatchPod, SKIN } from './podmodels.js';
import { greyAt } from './hillview.js';
import { beatOf, fall, scraps, swell, throwScraps, warn } from './podopen.js';

export const POD = { shake: 0.1, open: 0.26, fade: 2.2, ember: 0.16 };

const LIT = new Color(0xe8fff6).multiplyScalar(1.5); // what a lit pod burns with, whatever its own colour
const clamp = (x) => Math.min(1, Math.max(0, x));
/** a pod at time `t`: { sway, squeeze, split 0..1, wet 0..1, glow }: `s` is its state in the simulation, or undefined while it sleeps */
export function podPose(s, t, id = 0) {
  if (!s || (s.open === null && t < s.stir)) {
    const breath = Math.sin(t * 1.6 + id);
    return { sway: 0.02 * Math.sin(t * 0.9 + id), squeeze: 0.012 * breath, split: 0, wet: 0, near: 0, kick: 0, glow: 0.8 + 0.2 * breath };
  }
  if (s.open !== null) {
    const u = t - s.open,
      k = clamp(u / POD.open);
    return {
      sway: 0.16 * Math.sin(u * 5) * Math.exp(-u * 1.3),
      squeeze: 0,
      split: u < 0 ? 0 : 1 - (1 - k) ** 3 + 0.16 * Math.sin(Math.min(u, 1.2) * 9) * Math.exp(-u * 4),
      wet: clamp(u / 1.4),
      glow: Math.max(POD.ember, 1 - u / POD.fade),
    };
  }
  // it kicks on every beat, harder each time
  const beat = (t - s.stir) / LAW.beat,
    k = clamp(0.35 + (0.65 * (t - s.stir)) / Math.max(0.1, s.due - s.stir)),
    kick = Math.exp(-(((beat % 1) + 1) % 1) * 3.5);
  return {
    sway: POD.shake * k * (0.35 + kick) * Math.sin(t * 37 + id),
    squeeze: 0.16 * k * kick,
    split: 0,
    wet: 0,
    near: clamp((t - s.stir) / Math.max(0.1, s.due - s.stir)),
    kick,
    glow: 1 + 0.6 * k * kick,
  };
}

/** `lit` 0..1: the light of the bell is on it, and it is weak (podbell.js `litK`): it burns from inside and trembles */
export function poseHatchPod(v, s, t, id = 0, lit = 0) {
  const q = podPose(s, t, id),
    open = q.split > 0;
  if (open && (!v.pool || !(v.petals.length || v.sacs.length))) v.tear();
  if (open) lit = 0;
  q.sway += 0.03 * lit * Math.sin(t * 29 + id);
  v.hang.rotation.set(q.sway * 0.7, 0, q.sway);
  if (v.sacs.length) {
    v.hang.rotation.set(0, 0, 0);
    v.sacs.forEach((c, i) => {
      // the cluster pops in as many bursts as it has creatures, on the simulation's own times
      const gone = !!s && s.open !== null && (s.shot || t - s.open >= i * LAW.pop * LAW.beat);
      c.full.visible = !gone;
      if (c.cup) c.cup.visible = gone;
      // the next to go swells until it bursts; its cup is flung wide and goes slack
      const at = (s?.due ?? 1e9) + (s?.open == null ? i * LAW.pop * LAW.beat : 0);
      if (!gone)
        c.full.scale.setScalar(
          (1 + q.squeeze * (1 + 0.5 * Math.sin(i * 2)) + Math.abs(q.sway) * 0.6) * swell((s?.open == null ? at : s.open + i * LAW.pop * LAW.beat) - t),
        );
      else if (c.cup) {
        const u = Math.max(0, t - s.open - (s.shot ? 0 : i * LAW.pop * LAW.beat)),
          w = 1 + 0.55 * Math.exp(-u * 9) + 0.1 * Math.sin(Math.min(u, 2) * 22) * Math.exp(-u * 4);
        c.cup.scale.set(w, (2 - w) * (1 - 0.35 * q.wet), w);
      }
    });
  } else {
    v.body.visible = !open;
    v.body.scale.set(1 + q.squeeze, 1 - 0.4 * q.squeeze, 1 + q.squeeze);
    for (const p of v.petals) p.visible = open;
    if (open)
      fall(v, t - s.open, q.wet, s.shot); // (the skin shrivels up to the crown: it must not hang where the player looks)
    else warn(v, q.near, q.kick, t);
    if (v.strings) {
      v.strings.visible = open;
      v.strings.scale.y = 0.05 + clamp(q.wet * 1.5);
    }
  }
  if (v.pool) {
    v.pool.visible = q.wet > 0;
    v.pool.scale.setScalar(0.35 + 0.65 * q.wet);
    v.pool.material.opacity = 0.45 * q.glow;
  }
  v.glow.color.setHex(SKIN[v.look].glow).multiplyScalar(Math.min(1.25, q.glow));
  if (lit > 0) v.glow.color.lerp(LIT, 0.85 * lit * (0.85 + 0.15 * Math.sin(t * 17)));
  if (v.halo) v.halo.k = lit > 0.02 ? 0.34 * lit * (0.85 + 0.15 * Math.sin(t * 17 + 1)) : 0;
  if (v.light) v.light.userData.base = 34 * q.glow * (1 + 2.2 * lit);
}
const ASH = new Color(0x2c2c30);
/** the beacon burns: what still hangs goes out, shrinks and hangs still (engine/hill.js) */
function wither(v, k) {
  v.glow.color.lerp(ASH, k);
  v.hang.rotation.set(0, 0, v.hang.rotation.z * (1 - k));
  v.hang.scale.set(1 - 0.24 * k, 1 - 0.1 * k, 1 - 0.24 * k);
  if (v.light) v.light.userData.base *= 1 - k;
}
/** a pod that was torn open long before the player came */
export const TORN = { stir: -99, due: -99, open: -99, out: 0 };

const SETTLED = 4.5; // seconds after it broke nothing of it moves any more
const M = new Matrix4();
/** what is left of it becomes one mesh for each material, and is not looked at again: a level full of opened pods costs no more than one of shut ones */
function bake(v) {
  const g = new Group(),
    loose = [...v.petals, ...v.sacs.map((c) => c.cup), v.scraps].filter(Boolean);
  v.group.updateMatrixWorld(true);
  M.copy(v.group.matrixWorld).invert();
  for (const o of loose) {
    o.traverse((m) => {
      if (!m.isMesh) return;
      const c = new Mesh(m.geometry.clone(), m.material);
      c.applyMatrix4(m.matrixWorld.clone().premultiply(M));
      g.add(c);
    });
    drop(o);
  }
  v.petals.length = 0;
  v.scraps = null;
  for (const c of v.sacs) c.cup = null;
  v.baked = fuse(g);
  v.group.add(g);
}
const drop = (o) => {
  o.removeFromParent();
  o.traverse((m) => m.isMesh && m.geometry.dispose());
};
/** a level begun again, or a game loaded: the pod is whole, or has only just broken */
function unbake(v) {
  drop(v.baked);
  v.baked = null;
  for (const o of [v.strings, v.pool]) if (o) drop(o);
  v.strings = v.pool = null;
}
/** every beat it shakes throws something off it: earth, sparks from the iron, a few drops */
function beats(view, v, s, t) {
  const n = beatOf(s, t);
  if (n === v.beat) return;
  v.beat = n;
  if (n < 0) return;
  const { x, y, z } = v.group.position;
  if (v.look === 'grave') view.impacts.burst('stone', x, y + 0.15, z, 0.6);
  else if (v.look === 'heavy') view.impacts.burst('metal', x, y + v.lightAt + 0.7 - 0.8 * (n % 3), z, 0.5);
  else view.impacts.spray(x, y + v.lightAt - 0.4, z, SKIN[v.look].light, 5);
}
/** who shows in a spear while it peels: his long barrel first, and it finds you before he is out */
function lurk(view, v, s, t, key) {
  const seen = v.look === 'spear' && s && s.open === null && t >= s.stir,
    all = (view.lurkers ??= new Map());
  if (!seen) {
    const o = all.get(key);
    if (o && !(s?.open != null && t - s.open < 0.2)) {
      all.delete(key);
      view.dropEnemy(-1, o);
    }
    return;
  }
  let o = all.get(key);
  if (!o) {
    all.set(key, (o = view.bodyFor('marksman')));
    view.scene.add(o.root);
  }
  const g = v.group.position,
    p = view.world.player,
    k = clamp((t - s.stir) / Math.max(0.1, s.due - s.stir));
  o.root.position.copy(g);
  o.root.rotation.y = Math.atan2(p.x - g.x, p.z - g.z);
  o.root.scale.set(0.6, 1, 0.75);
  o.pose({ t, walk: 0, phase: 0, look: 0, leanF: 0, leanS: 0, attack: 0, lunge: 0, dead: 0, flash: 0, awake: k > 0.3, snipe: 0.3 * clamp((k - 0.45) / 0.4) });
}
/** the enemy `e` has just come out: if he was already on the screen in his pod, he is that body */
export function outOfPod(view, e) {
  if (e.kind !== 'marksman' || !view.lurkers?.size) return null;
  for (const [k, o] of view.lurkers)
    if (Math.hypot(o.root.position.x - e.x, o.root.position.z - e.z) < 1.2) {
      view.lurkers.delete(k);
      view.scene.remove(o.root);
      o.root.scale.setScalar(1);
      return o;
    }
  return null;
}

/** every frame: `views` is the level's map of pod key -> parts */
export function updatePods(view, w, t) {
  const views = view.lvl.podViews;
  const near = (v, r = 15) => Math.hypot(w.player.x - v.group.position.x, w.player.z - v.group.position.z) < r;
  if (w.kept) keptPod(view, w);
  let i = 0;
  for (const [k, v] of views) {
    const own = v.torn ? TORN : w.pods?.[k],
      s = own?.grey ? undefined : own, // (gone grey on its stalk: it never opened)
      p = w.player;
    const g = v.group.position,
      at = { x: g.x, y: g.y + v.lightAt, z: g.z, sealed: v.look === 'heavy' };
    const u = s?.open == null ? -1 : t - s.open;
    if (v.baked && u < SETTLED) unbake(v);
    if (v.baked) {
      i++;
      continue;
    }
    poseHatchPod(v, s, t, i++ * 1.7, s || v.torn ? (s && s.open === null ? litK(w, at) : 0) : litK(w, at));
    beats(view, v, s, t);
    lurk(view, v, s, t, k);
    if (u >= 0) {
      v.scraps ??= scraps(v, v.lightAt, v.floor, v.mats);
      throwScraps(v.scraps, u);
      if (u > SETTLED) bake(v);
    }
    if (own?.grey) wither(v, greyAt(w, g.x, g.z));
    // whoever is in there knows where you are
    if (v.heads && !(own?.open != null) && near(v)) watch(v, p, view.dt ?? 1 / 60);
  }
  view.lvl.podHeads?.update((v) => near(v, 18));
  view.lvl.podHalos?.update();
}
/** the body inside knows you: at whichever window you stand, the head comes round to it, slowly, and two points of light with it */
export function watch(v, p, dt = 1) {
  const g = v.group.position,
    d = Math.hypot(p.x - g.x, p.z - g.z),
    to = Math.atan2(p.x - g.x, p.z - g.z),
    see = clamp((13 - d) / 3);
  for (const h of v.heads ?? []) {
    const off = Math.atan2(Math.sin(to - h.ang), Math.cos(to - h.ang)),
      here = see * clamp((1.5 - Math.abs(off)) / 0.4), // it is at this window at all
      k = 1 - Math.exp(-dt * 2.2);
    h.turn += (Math.max(-1, Math.min(1, off)) * here - h.turn) * k;
    h.up = (h.up ?? 0) + (here - (h.up ?? 0)) * k;
    h.head.position.set(-0.02 + 0.09 * h.turn, 0.21 + 0.035 * h.up, 0.1);
    h.head.rotation.set(0.35 * (1 - h.up), 0.9 * h.turn, 0.2 * (1 - h.up));
    for (const e of h.eyes) e.visible = h.up > 0.55;
  }
}
/** the player's own is not on the map: it is hung where the last try ended */
function keptPod(view, w) {
  const S = view.map.cell,
    key = podKey(w.kept.x / S, w.kept.z / S),
    views = view.lvl.podViews;
  if (views.has(key)) return watch(views.get(key), w.player, view.dt ?? 1 / 60);
  // she is made now, while the level loads, and waits unseen: cutting her shapes takes too long for the moment the pod splits
  if (view.keptBody && view.keptBody.gun !== w.kept.gun) view.dropEnemy(-1, view.keptBody);
  if (view.keptBody?.gun !== w.kept.gun) view.keptBody = view.bodyOfYours(w.kept.gun);
  const q = podFrom(view.map, { x: w.kept.x, z: w.kept.z, kept: true }),
    v = makeHatchPod(q, view.tex.pod_organic_a, { up: q.open ? 0 : view.lvl.roofUp(q.x, q.z) + q.cord });
  v.group.add(v.still);
  v.group.position.set(q.x, q.top, q.z);
  views.set(key, v);
  view.lvl.group.add(v.group);
}

/** the moment it splits: wet chips out of it (`view` is the GameView) */
export function burstPod(view, e) {
  const S = view.map.cell,
    v = view.lvl.podViews.get(e.key ?? podKey(e.x / S, e.z / S));
  if (!v) return;
  const y = v.group.position.y + v.lightAt,
    c = SKIN[v.look];
  view.impacts.spray(e.x, y, e.z, c.light, 26);
  view.impacts.spray(e.x, y - 0.3, e.z, 0x8a4aa8, 14);
  const big = v.look === 'heavy';
  if (v.look === 'grave') for (const d of [0.1, 0.5]) view.impacts.burst('stone', e.x, v.group.position.y + d, e.z, 9); // the ground gives
  if (big) for (const d of [-0.9, 0, 0.9]) view.impacts.burst('metal', e.x, y + d, e.z, 8); // the hoops give
  view.shakeAmp = Math.max(view.shakeT > 0 ? view.shakeAmp : 0, big ? 0.7 : 0.25);
  view.shakeT = Math.max(view.shakeT || 0, big ? 0.6 : 0.25);
}
