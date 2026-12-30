// HOW EACH POD OPENS (design/PODS.md): a warning you can read, a break no other pod has, and what is left lying there. The skin bends like skin: every torn petal is a
// strip whose rows turn against each other, so that it can peel, roll up or go limp. WHEN is the simulation's (podbell.js); all of this is a function of the time since,
// so a loaded game finds an opened pod as it was left. Render only.
import * as THREE from 'three';
import { LAW } from '../engine/podbell.js';
import { leafGeo } from './bloom.js';
import { lift, ring } from './snowdrops.js';

const clamp = (x) => Math.min(1, Math.max(0, x)),
  out3 = (x) => 1 - (1 - clamp(x)) ** 3,
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  /** goes to 1 in `d` seconds, shoots over it and rings */
  spring = (u, d, over = 0.25, f = 13, damp = 4) => (u <= 0 ? 0 : out3(u / d) + over * Math.sin(Math.min(u, 2.5) * f) * Math.exp(-u * damp) * clamp(u / d));

/** bends a petal along its length: `turn(v)` = how far (radians) the row at v 0..1 is turned outward against where it grew; `low`: the ground it lies on */
export function curl(mesh, turn, low = -Infinity) {
  const g = mesh.geometry,
    p = g.attributes.position,
    R = (g.userData.rest ??= restOf(g)),
    { nu, nv, at, mid } = R;
  let y = mid[0][0],
    z = mid[0][1];
  for (let j = 0; j <= nv; j++) {
    const a = turn(j / nv) * R.way,
      [c, s] = [Math.cos(a), Math.sin(a)];
    if (j) {
      const dy = mid[j][0] - mid[j - 1][0],
        dz = mid[j][1] - mid[j - 1][1];
      y += dy * c - dz * s;
      z += dy * s + dz * c;
    }
    for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i,
        ey = at[k * 3 + 1] - mid[j][0],
        ez = at[k * 3 + 2] - mid[j][1];
      p.setXYZ(k, at[k * 3], Math.max(low, y + ey * c - ez * s), z + ey * s + ez * c);
    }
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
}
/** the petal as it grew: its corners, and the line down the middle of it */
function restOf(g) {
  const uv = g.attributes.uv,
    at = g.attributes.position.array.slice();
  let nu = 0;
  while (uv.getX(nu) < 1) nu++;
  const nv = at.length / 3 / (nu + 1) - 1,
    mid = Array.from({ length: nv + 1 }, (_, j) => {
      const k = j * (nu + 1) + (nu >> 1);
      return [at[k * 3 + 1], at[k * 3 + 2]];
    });
  return { nu, nv, at, mid, way: mid[nv][0] < mid[0][0] ? -1 : 1 }; // (outward is the other way round for one that hangs)
}

/** a strip rolls up from its tip: `front` 1..0 = how far down the roll has come, `tight` = how many radians it winds in one length */
const roll =
  (front, tight, max = 7) =>
  (v) =>
    Math.min(max, Math.max(0, v - front) * tight);

/**
 * the shut pod while it shakes: `k` 0..1 = how near it is to opening, `kick` = the beat. What it does is what its opening will be:
 * the husk sags under its man, the horn winds itself up, the grave heaves, the float swells, the ribcage draws breath, the spear is already peeling
 */
export function warn(v, k, kick, t) {
  const b = v.body;
  b.position.y = v.at0 ?? (v.at0 = b.position.y);
  b.rotation.y = 0;
  if (v.look === 'spear') return peel(v, k);
  if (v.look === 'snowdrops') return ring(v, k, kick, t);
  if (!k) return;
  if (v.look === 'husk' || v.look === 'kept') {
    const s = 1 + 0.05 * k + 0.16 * k * kick;
    b.scale.y *= s;
    b.scale.x *= 1 - 0.09 * k;
    b.position.y -= 0.98 * (s - 1); // (it hangs by its crown)
    b.rotation.y = 0.16 * k * Math.sin(t * 9);
  } else if (v.look === 'amber') {
    b.rotation.y = -2.2 * k * k + 0.1 * k * Math.sin(t * 41);
    b.scale.set(b.scale.x * (1 - 0.14 * k), b.scale.y * (1 + 0.1 * k), b.scale.z * (1 - 0.14 * k));
  } else if (v.look === 'grave') {
    b.position.y += 0.2 * k + 0.09 * k * kick;
    b.rotation.y = 0.14 * k * Math.sin(t * 13);
  } else if (v.look === 'float') {
    const s = 1 + 0.3 * k + 0.12 * k * kick;
    b.scale.set(s, 0.5 + 0.5 * s, s);
    b.position.y -= v.lightAt * (b.scale.y - 1) - 0.12 * k; // (it swells about its middle, and strains up)
  } else if (v.look === 'ribcage') {
    // it draws breath: deeper with every beat
    const s = 1 + 0.07 * k + 0.13 * k * kick;
    b.scale.set(s, 1, s);
  } else if (v.look === 'heavy') b.scale.multiplyScalar(1 + 0.05 * k + 0.05 * kick * k);
}
/** the sac that goes next swells first; `u` = seconds until it bursts */
export const swell = (u) => 1 + 0.42 * smooth(1 - u / 0.4);

/** the spear: four strips roll down from the tip while it shakes. Whoever is in it is seen from the top down, the barrel first */
const PEEL = 0.62;
function peel(v, k) {
  const on = k > 0;
  if (on && !v.petals.length) v.tear();
  for (const m of v.body.children) if (m !== v.halo) m.visible = !on;
  for (const p of v.petals) p.visible = on;
  if (v.pool) v.pool.visible = false;
  if (on) ribbons(v, PEEL * smooth(k * 1.1), 0);
}
function ribbons(v, done, u) {
  v.petals.forEach((p, i) => {
    const d = clamp(done * (1 + 0.14 * Math.sin(i * 2.4)));
    const lean = 0.1 * d + 0.34 * out3((done - PEEL) / (1 - PEEL)) + 0.05 * Math.sin(u * 11 + i) * Math.exp(-u * 3),
      up = roll(1 - 0.86 * d, 9.5, 8);
    curl(p.children[0], (s) => lean + up(s), 0.04);
  });
}

/** the opened pod `u` seconds after it broke; `wet` 0..1 = how far it has gone limp; `shot`: somebody opened it for him */
export function fall(v, u, wet, shot) {
  const P = v.petals,
    shrink = (a, b) => (p) => p.scale.set(1 - a * wet, 1 - b * wet, 1 - a * wet);
  if (v.look === 'husk' || v.look === 'kept') {
    // it gives at the seam under his weight: strip after strip whips up past the crown, and hangs down again in rags
    P.forEach((p, i) => {
      const w = u - 0.045 * i,
        whip = Math.sin(Math.min(Math.PI, Math.max(0, w) * 5.2));
      p.rotation.x = -p.userData.wide * spring(w, 0.22, 0.3);
      curl(p.children[0], (s) => 1.9 * whip * s + (0.55 - 0.75 * wet) * s * s * out3(w * 4) + 0.12 * Math.sin(s * 6 - u * 9) * Math.exp(-u * 1.8));
      shrink(0.35, 0.62)(p);
    });
  } else if (v.look === 'amber') {
    // a spring let go: it spins the other way and its four long petals roll up tight to the crown
    v.hang.rotation.y = 5.5 * (1 - Math.exp(-u * 2.6));
    P.forEach((p, i) => {
      p.rotation.x = -(0.55 + 0.5 * p.userData.wide) * spring(u, 0.18, 0.35, 10, 3);
      curl(p.children[0], roll(1 - 0.92 * out3(u / 0.4), 5.4 + 0.5 * Math.sin(i * 2), 6));
      shrink(0.18, 0.2)(p);
    });
  } else if (v.look === 'heavy') {
    // iron does not bend: the hoops are off, and slab after slab swings out and bangs back
    P.forEach((p, i) => {
      const w = u - 0.07 * ((i * 3) % 7);
      p.rotation.x = -1.15 * p.userData.wide * Math.abs(spring(w, 0.16, 0.7, 9, 2.4));
      shrink(0.3, 0.5)(p);
    });
  } else if (v.look === 'grave') {
    // the sheet lets go of his head first, slides off his shoulders, and lies round his feet
    P.forEach((p, i) => {
      const a = out3((u - 0.03 * i) / 0.34),
        b = smooth((u - 0.22 - 0.05 * i) / 0.55);
      // (over the heap of earth round the hole, and down the other side of it)
      const lie = (s) => 0.75 + 1.15 * smooth((s - 0.18) / 0.22) - 0.3 * smooth((s - 0.5) / 0.3) + 0.12 * Math.sin(s * 9 + i);
      curl(p.children[0], (s) => (0.16 * a + 2.5 * a * smooth((s - 0.35) / 0.4)) * (1 - b) + lie(s) * b, 0.05);
      p.scale.set(1 + 0.25 * b, 1 - 0.3 * wet, 1);
    });
  } else if (v.look === 'float') {
    // a bladder: gone in a tenth of a second, and then the rags and the cord come down with nothing to hold them up
    const top = v.petals[0]?.userData.top ?? 2.4,
      drop = Math.max(0.16, top - 4.2 * Math.max(0, u - 0.12) ** 2),
      down = clamp(1 - (drop - 0.16) / (top - 0.16));
    P.forEach((p, i) => {
      p.position.y = drop;
      p.rotation.x = -(0.5 + 1.9 * out3(u / 0.1)) + 1.05 * down;
      curl(p.children[0], (s) => (1.5 - 1.2 * down) * out3(u / 0.12) * s + 0.3 * Math.sin(s * 5 + u * 8 + i) * (1 - down));
      shrink(0.1, 0.15)(p);
    });
    if (v.strings) v.strings.position.y = drop;
    if (v.cord) {
      v.cord.scale.y = Math.max(0.05, drop / top);
      v.cord.rotation.z = 0.5 * Math.sin(u * 14) * Math.exp(-u * 3);
    }
  } else if (v.look === 'ribcage') {
    // finger after finger from the top down, and when the last has let go the whole hand goes over on its back
    const cage = P[0],
      over = clamp((u - 0.62) / 0.5) ** 2,
      hit = Math.max(0, u - 1.12),
      a = -(Math.PI / 2) * (over - 0.07 * Math.abs(Math.sin(hit * 9)) * Math.exp(-hit * 5));
    for (const m of cage.children)
      if (m.userData.side) m.rotation.y = m.userData.side * (0.7 * spring(u - 0.045 * m.userData.i, 0.16, 0.3) - 0.02 * m.userData.i * wet);
    // (it turns over the foot of the spine, a hand behind it)
    cage.rotation.x = a;
    cage.position.set(0, 0.92 * Math.sin(-a) + 0.02, -0.92 * (1 - Math.cos(a)));
  } else if (v.look === 'snowdrops') lift(v, u, wet);
  else if (v.look === 'spear') ribbons(v, (shot ? 0 : PEEL) + (shot ? 1 : 1 - PEEL) * out3(u / 0.3), u);
}

// ---- what is thrown off, and stays where it lands ----
const G = 12;
/** what each kind loses: how many leaves of skin, and how far they go */
const LOSS = {
  husk: [5, 1],
  kept: [4, 0.8],
  amber: [4, 1.4],
  heavy: [0, 1],
  grave: [0, 1],
  float: [7, 1.3],
  ribcage: [5, 1.1],
  spear: [3, 0.7],
  snowdrops: [4, 0.9],
  sacs: [0, 0.8],
};
/** `y`: the height they come from, `floor`: where they land, both in the pod's own space */
export function scraps(v, y, floor, mats) {
  const g = new THREE.Group(),
    [n, far] = LOSS[v.look] ?? LOSS.husk,
    add = (geo, mat, i, from, speed, up, flat) => {
      const m = new THREE.Mesh(geo, mat),
        a = i * 2.399 + v.group.position.x,
        vy = up * (0.8 + 0.4 * Math.abs(Math.sin(i * 3.1))),
        h = Math.max(0.05, from - floor);
      m.userData.fly = {
        a,
        from,
        vy,
        speed: speed * (0.7 + 0.5 * Math.abs(Math.sin(i * 1.7))),
        T: (vy + Math.sqrt(vy * vy + 2 * G * h)) / G,
        spin: 5 + 3 * Math.sin(i * 5),
        flat,
        floor,
      };
      g.add(m);
    };
  for (let i = 0; i < n; i++) {
    const s = 0.75 + 0.35 * Math.sin(i * 2.1);
    add(
      leafGeo(
        [
          [-0.2 * s, 0],
          [0, 0.07],
          [0.22 * s, 0.03],
        ],
        0.13 * s,
        { cup: 0.5, tint: [0.9, 0.85, 0.9], nv: 5 },
      ),
      mats.torn,
      i,
      y + 0.4 * Math.sin(i * 2),
      far,
      2.2,
      0.04,
    );
  }
  // the three hoops go off it as it breaks, each in two halves, and ring on the floor
  if (v.look === 'heavy')
    for (const [j, dy] of [0.72, 0.02, -0.84].entries())
      for (const s of [0, 1])
        add(new THREE.TorusGeometry([0.78, 0.92, 1.2][j], 0.065, 5, 12, Math.PI * 0.9).rotateX(Math.PI / 2), mats.dark, j * 2 + s, y + dy, 1.5, 2.6, 0.08);
  // the rope he was bound with
  if (v.look === 'grave')
    for (let i = 0; i < 4; i++)
      add(new THREE.TorusGeometry(0.3 + 0.05 * i, 0.036, 5, 12, 4.2).rotateX(Math.PI / 2), mats.rope, i, y - 0.6 + 0.4 * i, 0.9, 1.8, 0.04);
  v.group.add(g);
  return g;
}
export function throwScraps(g, u) {
  for (const m of g.children) {
    const f = m.userData.fly,
      t = Math.min(u, f.T),
      lie = u >= f.T,
      r = 0.25 + f.speed * t;
    m.position.set(Math.sin(f.a) * r, lie ? f.floor + f.flat : f.from + f.vy * t - (G * t * t) / 2, Math.cos(f.a) * r);
    const hop = lie ? 0.35 * Math.exp(-(u - f.T) * 6) * Math.abs(Math.sin((u - f.T) * 16)) : 1;
    m.rotation.set(hop * f.spin * (f.T - t + 0.15), f.a + f.spin * t, hop * 0.6);
  }
}

/** which beat of its shaking a pod is on: podview.js throws earth, sparks or drops at each */
export const beatOf = (s, t) => (s && s.open === null && t >= s.stir ? Math.floor((t - s.stir) / LAW.beat) : -1);
