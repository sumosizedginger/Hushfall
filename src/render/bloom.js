// THE PLANT KIT: what every pod of the Vael is grown from, and the flower that takes the player (taker.js). A bud is wound out of lobes with a crease between them and
// a lip round each window; a petal is a real leaf with a rib, a curl and a torn edge; both wear one skin whose veins are drawn by the shader, so they stay sharp
// however close you hang. The painted pod atlas is still under it. Render only.
import * as THREE from 'three';

export const lam = (o) => new THREE.MeshLambertMaterial(o);
export const bas = (o) => new THREE.MeshBasicMaterial(o);
export const V2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
const clamp = (x) => Math.min(1, Math.max(0, x));

// uv of everything in this skin: x runs 0..1 across each lobe or petal, y from its root (0) to its tip (1)
const HEAD = 'uniform float uHeart, uThru, uPale; uniform vec3 uTone;';
const VEINS = `
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45 + 1.1 * dot(texture2D(map, vMapUv).rgb, vec3(0.33))) * diffuse * vColor.rgb, uPale);
  float pq = abs(fract(vMapUv.x) * 2.0 - 1.0), pv = vMapUv.y;
  float pw = 0.05 * sin(pv * 21.0 + vMapUv.x * 9.0);
  float ps = pv * 8.0 - pq * 1.9 + pw * 3.0, pf = pv * 26.0 - pq * 4.0 + pw * 6.0;
  float wide = fwidth(pv);
  float rib = 1.0 - smoothstep(0.035, 0.075, pq * (0.55 + pv));
  float side = (1.0 - smoothstep(0.05, 0.13 - 0.07 * pq, 0.5 - abs(fract(ps) - 0.5))) * (1.0 - smoothstep(0.03, 0.08, wide));
  float hair = (1.0 - smoothstep(0.1, 0.24, 0.5 - abs(fract(pf) - 0.5))) * (1.0 - smoothstep(0.008, 0.022, wide));
  float vein = max(rib, side * (1.0 - 0.45 * pq));
  float hem = smoothstep(0.86, 0.97, pq);
  if (gl_FrontFacing) {
    diffuseColor.rgb *= (1.0 - 0.5 * vein) * (1.0 - 0.16 * hair) * (1.0 + 0.35 * hem);
    totalEmissiveRadiance += diffuseColor.rgb * uThru * 0.5;
  } else {
    // the inside is wet and lit by the heart: hot at the throat, the veins carry it outwards, and the evening comes through the thin of it
    diffuseColor.rgb = mix(diffuseColor.rgb * 1.5 + vec3(0.05, 0.0, 0.05), diffuseColor.rgb * 0.8, vein * 0.6) * (1.0 - 0.14 * hair);
    totalEmissiveRadiance += uTone * uHeart * (0.85 * exp(-pv * 5.0) + vein * 0.75 * exp(-pv * 1.7));
    totalEmissiveRadiance += (diffuseColor.rgb * 1.3 + vec3(0.2, 0.03, 0.07) * (0.35 + hem)) * uThru * (1.0 - 0.7 * vein) * (0.45 + 0.75 * pv);
  }`;
/** a Lambert material with the veined skin; `pale` 0..1: how much of the paint's own purple it leaves out; `live` = { heart, thru } the uniforms, which the owner of the material may move */
export function veined(m, tone, pale = 0, live = { heart: { value: 0.35 }, thru: { value: 0.12 } }) {
  m.userData.live = live;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uHeart: live.heart, uThru: live.thru, uTone: { value: new THREE.Color(tone) }, uPale: { value: pale } });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${VEINS}`);
  };
  m.customProgramCacheKey = () => 'veined';
  return m;
}

/** a sheet of `nu` x `nv` cells: at(u 0..1, v 0..1) -> [x, y, z, shade or [r, g, b]] */
export function sheet(nu, nv, at, flip = false) {
  const pos = [],
    uv = [],
    col = [],
    idx = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y, z, c = 1] = at(i / nu, j / nv);
      pos.push(x, y, z);
      uv.push(i / nu, j / nv);
      col.push(...(Array.isArray(c) ? c : [c, c, c]));
      if (i === nu || j === nv) continue;
      const a = j * (nu + 1) + i,
        [b, c2, d] = [a + 1, a + nu + 2, a + nu + 1];
      idx.push(...(flip ? [a, c2, b, a, d, c2] : [a, b, c2, a, c2, d]));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** a profile (from the lowest point up) as a smooth curve: t 0..1 -> { x, y } */
const smooth = (prof) => {
  const c = new THREE.SplineCurve(prof);
  return (t) => c.getPoint(t);
};

/**
 * a shut bud, as its lobes: `n` of them round the profile, the first one's middle at `turn`. `pinch` = how deep the crease between two is; `twist` = how far they are
 * wound; `eye` = { y, q, h, deep, lip } a window in the middle of every lobe, let into the skin with a raised lip round it; `paint` = [foot, crown] shades
 */
export function bud(prof, { n = 3, turn = 0, pinch = 0.12, twist = 0, eye, paint = [0.42, 1.12], nu = 12, nv = 20, tint = [1, 1, 1] }) {
  const P = smooth(prof),
    lo = prof[0].y,
    hi = prof.at(-1).y,
    out = [];
  for (let k = 0; k < n; k++)
    out.push(
      sheet(nu, nv, (u, v) => {
        const p = P(v),
          q = u * 2 - 1,
          h = (p.y - lo) / (hi - lo),
          a = turn + ((k + u - 0.5) * Math.PI * 2) / n + twist * h,
          crease = Math.abs(q) ** 5;
        let r = p.x * (1 - pinch * crease + 0.05 * q), // (one edge lies over the next)
          s = (paint[0] + (paint[1] - paint[0]) * Math.min(1, h * 1.35) ** 0.8) * (1 - 0.35 * crease);
        s *= 0.9 + 0.1 * Math.sin(a * 5 - h * 6);
        if (eye) {
          const d = Math.hypot(q / eye.q, (p.y - eye.y) / eye.h),
            lip = Math.exp(-((d - 1.12) ** 2) / 0.018);
          r += (eye.lip ?? 0.04) * lip - (d < 1 ? (eye.deep ?? 0.06) * (1 - d ** 4) : 0);
          s *= 1 + 0.55 * lip;
        }
        return [Math.sin(a) * r, p.y, Math.cos(a) * r, tint.map((c) => c * s)];
      }),
    );
  // (the uv root is the crown: that is where it hangs from)
  for (const g of out) for (let i = 0, t = g.attributes.uv; i < t.count; i++) t.setY(i, 1 - t.getY(i));
  return out;
}

/**
 * one petal of an opened bud, `i` of `n`, root at the origin, hanging down along the profile it was cut from (`foot`: standing up from the ground). It overlaps its
 * neighbours, its edge is torn (`rag`) and rolls out, its tip bends back (`curl`)
 */
export function petalGeo(prof, i, n, { rag = 0.3, curl = 0.3, lap = 1.16, foot = false, nu = 8, nv = 12, paint = [1.1, 0.75] } = {}) {
  const P = smooth(prof),
    from = foot ? prof[0].y : prof.at(-1).y,
    w = ((Math.PI * 2) / n) * lap;
  return sheet(
    nu,
    nv,
    (u, v) => {
      const p = P(foot ? v : 1 - v),
        q = u * 2 - 1,
        e = Math.abs(q),
        a = (q * w) / 2,
        tear = rag * v * v * e * Math.abs(Math.sin(i * 5.1 + u * 23)) * 0.55,
        wave = 0.045 * e * e * Math.sin(v * 13 + i * 2 + (q > 0 ? 1.4 : 0)),
        back = curl * Math.max(0, v - 0.62) ** 2 * 2.6 + 0.06 * e ** 4 * v,
        r = Math.max(0.012, p.x * (1 + 0.04 * (i % 2)) + wave + back - 0.05 * (1 - e) * Math.sin(v * 3.1)),
        dy = (foot ? -1 : 1) * (tear + back * 0.45);
      return [Math.sin(a) * r, p.y - from + dy, Math.cos(a) * r, (paint[0] + (paint[1] - paint[0]) * v) * (1 - 0.22 * e ** 3)];
    },
    !foot,
  );
}

/** a leaf that grows out along z: `path` = [[out, up], ...], `wide` its half width, `cup` how far its edges stand up */
export function leafGeo(path, wide, { cup = 0.25, tint = [0.5, 0.7, 0.66], nu = 4, nv = 8, blunt = 0.6 } = {}) {
  const P = smooth(V2(path));
  return sheet(
    nu,
    nv,
    (u, v) => {
      const p = P(v),
        q = u * 2 - 1,
        w = wide * (0.35 + 0.65 * Math.sin(Math.min(1, v / blunt) * 1.57)) * Math.sqrt(clamp(1 - Math.max(0, v - blunt) / (1 - blunt)) + 1e-4),
        s = 0.65 + 0.5 * v;
      return [q * w, p.y + cup * wide * q * q * (1 - 0.4 * v), p.x, tint.map((c) => c * s)];
    },
    true,
  );
}
/** `n` leaves round the axis; `vary(i)` = the size of each */
export function rosette(to, mat, n, path, wide, o = {}) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(leafGeo(path, wide, o), mat),
      k = 1 + (o.vary ?? 0.14) * Math.sin(i * 2.7 + 1);
    m.rotation.y = (o.turn ?? 0) + (i * Math.PI * 2) / n + 0.12 * Math.sin(i * 4.1);
    m.scale.set(k, k, k);
    m.position.y = o.y ?? 0;
    to.add(m);
  }
}

/** a stem that grows thinner (and knotted) along a curve: `r` = [at the root, at the end] */
export function vine(points, r, { nu = 6, nv = 16, knot = 0.12 } = {}) {
  const c = points.getPointAt ? points : new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    g = new THREE.TubeGeometry(c, nv, 1, nu),
    P = g.attributes.position,
    N = g.attributes.normal;
  for (let k = 0; k < P.count; k++) {
    const t = Math.floor(k / (nu + 1)) / nv,
      m = c.getPointAt(t),
      w = (r[0] + (r[1] - r[0]) * t) * (1 + knot * Math.sin(t * 38));
    P.setXYZ(k, m.x + N.getX(k) * w, m.y + N.getY(k) * w, m.z + N.getZ(k) * w);
  }
  g.computeVertexNormals();
  return g;
}

/** light behind a skin: white hot in the middle and deep at the rim, with a few dark threads across it. Everything drawn with a pod's `glow` goes through here */
export function lit(g, r = 0) {
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const d = r ? Math.min(1, Math.hypot(p.getX(i), p.getY(i)) / r) : 0,
      k = r ? 1.12 - 0.72 * d ** 2.4 : 1;
    c.set([k, k, k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
