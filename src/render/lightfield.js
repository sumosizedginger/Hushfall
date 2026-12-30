// BAKED LIGHT WITH REAL BOUNCES (2026-12-23, the graphics proof on Marrow Quay). tools/bake-light.mjs sends rays through the built level and stores what
// it finds in one picture, assets/baked/light_<MAP>.png:
//   * THE FIELD: a 3D grid, one point every half metre: how much light passes there, of what colour, and mostly from which side. Walls, props and
//     trims read it at their own place, so a red wall warms the floor beside it and a corner is dark because no light gets in.
//   * THE FLOOR: the light on the ground at an eighth of a metre, so what stands there throws a shadow and a window lays its panes on the boards.
// What moves is not in the picture: the sun's own shadow (sunshadow.js), flares and muzzle light (the ordinary point lights), and the ceiling lamps,
// which swing (SWING below). The lamps that ARE in it carry `decay` BAKED, a tag the level's shader reads to leave them out; creatures and
// pickups still take them as lights. Detail lives in the light: where it is dark the paint calms to its broad colour (KEEP).
// A map with no such picture is drawn exactly as before. `fieldAt` is the shader's twin for the offline pictures.
import * as THREE from 'three';

export const FIELD = Object.freeze({ step: 0.5, ny: 10, fine: 0.125, max: 16, cols: 5, baked: 2.0625 });
/** how much of the paint's detail stays, in the dark and in the light, and the light (irradiance) those two are reached at */
export const KEEP = Object.freeze({ dark: 0.3, lit: 0.95, from: 0.25, to: 2.6 });
/** the least light anywhere (the night's own blue), and how much stronger the low sun falls on a baked level than its look says: long shadows need a sun */
export const AIR = Object.freeze({ least: [0.17, 0.16, 0.27], sun: 4.4, sky: [0.5, 0.56, 0.95] });
/** the ceiling lamps: the shade's edge (cosines from its axis), what leaks past it, how far the light is softened near the bulb, the swing */
export const SWING = Object.freeze({
  max: 16, // (the lamps that light at one time, the nearest: every level's shader has room for them and counts to uSwN; one shader for all levels, made once)
  blocks: 3,
  edge: [0.42, 0.56],
  spill: 0.24,
  near: 1.4,
  power: 0.42,
  rest: 0.035,
  toll: 0.3,
  damp: 0.55,
  reach: 13,
});

/** layers of the picture: five metres, or as high as the highest ceiling the map names (Customs Hall's Long Room has nine) */
const tallest = (map) => {
  let top = 0;
  for (let z = 0; map.ceilingRows && z < map.h; z++) for (let x = 0; x < map.w; x++) if (map.kind(x, z) === 'floor') top = Math.max(top, map.ceilingAt(x, z));
  return Math.max(FIELD.ny, Math.ceil(top / FIELD.step / FIELD.cols) * FIELD.cols);
};
/**
 * a hill (a map whose edges are edges): as high as its highest ground and a house on top of it, in layers of a metre, or the picture is twice as big. Without this
 * the walls of the upper street read the light of the rock four metres under them
 */
const HILL = Object.freeze({ up: 1, over: 4 });
const hillTop = (map) => {
  let top = 0;
  for (let z = 0; map.edges && z < map.h; z++) for (let x = 0; x < map.w; x++) if (map.kind(x, z) !== 'wall') top = Math.max(top, map.floor(x, z));
  return top;
};
/** how high one layer of the picture is, in metres */
export const layerOf = (L) => L.up ?? FIELD.step;
/** where things are in the picture */
export function fieldLayout(map) {
  const w = map.w * map.cell,
    d = map.h * map.cell,
    nx = Math.round(w / FIELD.step),
    nz = Math.round(d / FIELD.step),
    hill = hillTop(map) + HILL.over,
    steep = hill > FIELD.ny * FIELD.step * 2,
    ny = steep ? Math.ceil(hill / HILL.up / FIELD.cols) * FIELD.cols : tallest(map),
    rows = Math.ceil(ny / FIELD.cols),
    fx = Math.round(w / FIELD.fine),
    fz = Math.round(d / FIELD.fine);
  const L = { w, d, h: ny * FIELD.step, nx, ny, nz, rows, fx, fz, width: Math.max(nx * FIELD.cols, fx), vol: nz * rows, height: nz * rows * 2 + fz };
  return steep ? { ...L, h: ny * HILL.up, up: HILL.up } : L;
}

/**
 * the picture's bytes (RGBA) cut into its three parts, or null if it is not this map's size. `img.coming` = a promise of them: the level is built now and
 * its light poured in when it lands (paintings.js, makeField)
 */
export function readField(img, map) {
  const L = fieldLayout(map);
  if (img?.coming) return { ...L, light: null, side: null, floor: null, coming: img.coming.then((pixels) => readField(pixels, map)) };
  if (!img || img.width !== L.width || img.height !== L.height) return null;
  const cut = (top) => {
    const out = new Uint8Array(L.nx * L.ny * L.nz * 4);
    for (let y = 0; y < L.ny; y++)
      for (let z = 0; z < L.nz; z++) {
        const sx = (y % FIELD.cols) * L.nx,
          sy = top + Math.floor(y / FIELD.cols) * L.nz + z,
          from = (sy * L.width + sx) * 4;
        out.set(img.data.subarray(from, from + L.nx * 4), (z * L.ny + y) * L.nx * 4);
      }
    return out;
  };
  const floor = new Uint8Array(L.fx * L.fz * 4);
  for (let z = 0; z < L.fz; z++) {
    const from = (L.vol * 2 + z) * L.width * 4;
    floor.set(img.data.subarray(from, from + L.fx * 4), z * L.fx * 4);
  }
  return { ...L, light: cut(0), side: cut(L.vol), floor };
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** the light on a surface at p facing n: [r, g, b], or null outside the grid. `onFloor` reads the fine picture of the ground */
export function fieldAt(F, p, n, onFloor = false) {
  const q = [(p[0] + n[0] * 0.25) / F.w, (p[1] + n[1] * 0.25) / F.h, (p[2] + n[2] * 0.25) / F.d];
  if (q[0] < 0 || q[0] > 1 || q[2] < 0 || q[2] > 1) return null;
  if (onFloor) {
    const x = clamp(Math.floor((p[0] / F.w) * F.fx), 0, F.fx - 1),
      z = clamp(Math.floor((p[2] / F.d) * F.fz), 0, F.fz - 1),
      i = (z * F.fx + x) * 4;
    return [0, 1, 2].map((k) => (F.floor[i + k] / 255) ** 2 * FIELD.max);
  }
  const size = [F.nx, F.ny, F.nz],
    g = q.map((v, k) => clamp(v * size[k] - 0.5, 0, size[k] - 1)),
    b = g.map(Math.floor),
    f = g.map((v, k) => v - b[k]),
    e = [0, 0, 0],
    s = [0, 0, 0];
  for (let c = 0; c < 8; c++) {
    const o = [c & 1, (c >> 1) & 1, c >> 2],
      w = o.reduce((a, v, k) => a * (v ? f[k] : 1 - f[k]), 1);
    if (!w) continue;
    const [x, y, z] = o.map((v, k) => Math.min(size[k] - 1, b[k] + v)),
      i = ((z * F.ny + y) * F.nx + x) * 4;
    for (let k = 0; k < 3; k++) {
      e[k] += (w * F.light[i + k]) / 255;
      s[k] += w * ((F.side[i + k] / 255) * 2 - 1);
    }
  }
  const k = Math.max(0.12, 1 + 2 * (s[0] * n[0] + s[1] * n[1] + s[2] * n[2]));
  return e.map((v) => v * v * FIELD.max * k);
}

/** the light of the swinging lamps on a surface: the shader's twin. lamps = [{ p, axis, power, color, box, blocks: [[x, z, r, top]] }] */
export function swingAt(lamps, p, n) {
  const out = [0, 0, 0];
  for (const l of lamps) {
    if (p[0] < l.box[0] || p[2] < l.box[1] || p[0] > l.box[2] || p[2] > l.box[3]) continue;
    const v = [l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]],
      d = Math.hypot(...v),
      ndl = (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / d;
    if (ndl <= 0) continue;
    const c = -(v[0] * l.axis[0] + v[1] * l.axis[1] + v[2] * l.axis[2]) / d,
      cone = SWING.spill + (1 - SWING.spill) * smooth(SWING.edge[0], SWING.edge[1], c);
    let open = 1;
    for (const b of l.blocks) open *= blocked(p, v, b);
    const e = (l.power * ndl * cone * open * (1 - smooth(SWING.reach * 0.6, SWING.reach, d))) / (d * d + SWING.near);
    for (let k = 0; k < 3; k++) out[k] += l.color[k] * e;
  }
  return out;
}
/** how much light passes an upright drum (x, z, radius, top) on the way from p along v to the lamp: 0 to 1 */
function blocked(p, v, [x, z, r, top]) {
  const a = v[0] * v[0] + v[2] * v[2],
    t = clamp(((x - p[0]) * v[0] + (z - p[2]) * v[2]) / Math.max(a, 1e-4), 0, 1),
    near = Math.hypot(p[0] + v[0] * t - x, p[2] + v[2] * t - z),
    y = p[1] + v[1] * t;
  if (Math.hypot(p[0] - x, p[2] - z) < r * 1.06) return 1; // (the drum itself)
  return 1 - (1 - smooth(r * 0.82, r * 1.12, near)) * (1 - smooth(top - 0.12, top + 0.1, y));
}

const g = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
export const fieldParsGLSL = (floor, max = SWING.max) => /* glsl */ `
varying vec3 vLfW;
uniform sampler3D tLfLight, tLfSide;
uniform sampler2D tLfFloor;
uniform vec3 uLfSize;
uniform float uLfK;
uniform int uSwN;
uniform vec4 uSwP[${max}], uSwBox[${max}], uSwBlock[${max * SWING.blocks}];
uniform vec3 uSwAxis[${max}], uSwColor[${max}];
vec3 lfTotal;
float lfIn;
vec3 lfNormal() {
  #ifdef FLAT_SHADED
    return normalize(cross(dFdx(vLfW), dFdy(vLfW)));
  #else
    vec3 n = normalize(vNormal);
    #ifdef DOUBLE_SIDED
      n *= gl_FrontFacing ? 1.0 : -1.0;
    #endif
    return normalize((vec4(n, 0.0) * viewMatrix).xyz);
  #endif
}
float lfBlock(vec3 p, vec3 v, vec4 b) {
  float t = clamp(dot(b.xy - p.xz, v.xz) / max(dot(v.xz, v.xz), 0.0001), 0.0, 1.0);
  float near = length(p.xz + v.xz * t - b.xy);
  float hit = (1.0 - smoothstep(b.z * 0.82, b.z * 1.12, near)) * (1.0 - smoothstep(b.w - 0.12, b.w + 0.1, p.y + v.y * t));
  return length(p.xz - b.xy) < b.z * 1.06 ? 1.0 : 1.0 - hit;
}
void lfRead() {
  vec3 n = lfNormal(), q = (vLfW + n * 0.25) / uLfSize;
  lfIn = (q.x < 0.0 || q.x > 1.0 || q.z < 0.0 || q.z > 1.0) ? 0.0 : 1.0;
  ${
    floor
      ? 'vec3 e = texture2D(tLfFloor, vLfW.xz / uLfSize.xz).rgb; lfTotal = e * e;'
      : `vec3 e = texture(tLfLight, q).rgb, s = texture(tLfSide, q).rgb * 2.0 - 1.0;
  lfTotal = e * e * max(0.12, 1.0 + 2.0 * dot(s, n));`
  }
  lfTotal *= ${g(FIELD.max)};
  for (int i = 0; i < ${max}; i++) {
    if (i >= uSwN) break;
    vec4 b = uSwBox[i];
    if (uSwP[i].w <= 0.0 || vLfW.x < b.x || vLfW.z < b.y || vLfW.x > b.z || vLfW.z > b.w) continue;
    vec3 v = uSwP[i].xyz - vLfW;
    float d = length(v), ndl = dot(v, n) / d;
    if (ndl <= 0.0) continue;
    float cone = mix(${g(SWING.spill)}, 1.0, smoothstep(${g(SWING.edge[0])}, ${g(SWING.edge[1])}, -dot(v, uSwAxis[i]) / d));
    float open = 1.0;
    for (int k = 0; k < ${SWING.blocks}; k++) { vec4 o = uSwBlock[i * ${SWING.blocks} + k]; if (o.z > 0.0) open *= lfBlock(vLfW, v, o); }
    lfTotal += uSwColor[i] * (uSwP[i].w * ndl * cone * open * (1.0 - smoothstep(${g(SWING.reach * 0.6)}, ${g(SWING.reach)}, d)) / (d * d + ${g(SWING.near)}));
  }
  lfTotal = lfTotal * uLfK + vec3(${AIR.least.map(g).join(', ')});
}`;
/** the paint calms where it is dark: its own small, blurred copy takes over (levels of the mipmap chain; three's `sampledDiffuseColor` is the paint) */
export const keepGLSL = `
  lfRead();
  #ifdef USE_MAP
  {
    float lfL = dot(lfTotal, vec3(0.299, 0.587, 0.114));
    float lfKeep = mix(1.0, mix(${g(KEEP.dark)}, ${g(KEEP.lit)}, smoothstep(${g(KEEP.from)}, ${g(KEEP.to)}, lfL)), lfIn);
    vec3 lfBroad = texture2D(map, vMapUv, 5.0).rgb;
    diffuseColor.rgb *= (mix(lfBroad, sampledDiffuseColor.rgb, lfKeep) + 0.004) / (sampledDiffuseColor.rgb + 0.004);
  }
  #endif
`;
/** three's own light loop with two changes: a lamp that is in the picture is left out, and the sky's flat light gives way to the picture's */
export function fieldLightsGLSL(chunk = THREE.ShaderChunk.lights_fragment_begin) {
  const call = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  const dir = 'getDirectionalLightInfo( directionalLight, directLight );';
  if (!chunk.includes(dir)) throw new Error('lightfield: three changed its sun');
  if (!chunk.includes(call) || !/vec3 irradiance = getAmbientLightIrradiance/.test(chunk)) throw new Error('lightfield: three changed its light loop');
  const out = chunk
    .replace(call, `${call}\n\t\tif ( abs( pointLight.decay - ${FIELD.baked} ) < 0.01 && lfIn > 0.5 ) directLight.color = vec3( 0.0 );`)
    .replace(dir, `${dir}\n\t\tif ( lfIn > 0.5 ) directLight.color *= ${g(AIR.sun)};`);
  return `${out}\n#if defined( RE_IndirectDiffuse )\n\tirradiance = mix( irradiance, lfTotal, lfIn );\n#endif\n`;
}

/** what the level's materials share: the textures and the lamps' uniforms */
export function makeField(F, lamps = 0) {
  const max = SWING.max;
  const vol = (data) => {
    const t = new THREE.Data3DTexture(data, F.nx, F.ny, F.nz);
    t.format = THREE.RGBAFormat;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = !!data;
    return t;
  };
  const floor = new THREE.DataTexture(F.floor, F.fx, F.fz, THREE.RGBAFormat);
  floor.minFilter = floor.magFilter = THREE.LinearFilter;
  floor.needsUpdate = !!F.floor;
  // the lamps' numbers lie flat, as the card wants them: a list of vectors was packed again by three.js for every material in every picture (a quarter of the
  // processor's time on the first two levels)
  const flat = (n) => new Float32Array(n);
  const uniforms = {
    tLfLight: { value: vol(F.light) },
    tLfSide: { value: vol(F.side) },
    tLfFloor: { value: floor },
    uLfSize: { value: new THREE.Vector3(F.w, F.h, F.d) },
    uLfK: { value: 1 },
    uSwN: { value: Math.min(max, lamps) },
    uSwP: { value: flat(max * 4) },
    uSwBox: { value: flat(max * 4) },
    uSwBlock: { value: flat(max * SWING.blocks * 4) },
    uSwAxis: { value: flat(max * 3).map((_, i) => (i % 3 === 1 ? -1 : 0)) },
    uSwColor: { value: flat(max * 3) },
  };
  /**
   * a baked lamp at p goes out (decor.js): its own straight light is taken out of the picture where no wall stands between, never below a third of what was
   * there (that is what the rest of the place gives). `userData.gone` = { more, least }: a lamp that was nearly all the light of its place takes what the walls
   * threw back of it as well (`more` times its own), down to `least` of what was there (greatlamp.js)
   */
  const out = []; // lamps that went out before the light was here (a saved game with broken lamps, on a slow line)
  const dim = (map, p, light) => {
    if (!F.light) return void out.push([map, p, light]);
    const reach = light.userData.reach ?? Math.min(12, light.distance || 12),
      power = (light.userData.bake ?? light.userData.base ?? 60) * SWING.power,
      c = [light.color.r, light.color.g, light.color.b],
      { more, least } = light.userData.gone ?? { more: 1, least: 0.33 },
      // (a window lets it through, and so its frame goes dark as well)
      solid = (cx, cz) => map.kind(cx, cz) === 'wall' && !map.panes?.has(cz * map.w + cx),
      sees = (x, z) => {
        const n = Math.ceil(Math.hypot(x - p[0], z - p[2]) / 0.5);
        for (let i = 1; i < n; i++)
          if (solid(Math.floor((p[0] + ((x - p[0]) * i) / n) / map.cell), Math.floor((p[2] + ((z - p[2]) * i) / n) / map.cell))) return false;
        return true;
      },
      take = (data, i, d2, k) => {
        const f = (power * k * (1 - smooth(reach * 0.6, reach, Math.sqrt(d2)))) / (d2 + 0.5);
        for (let q = 0; q < 3; q++) {
          const e = (data[i + q] / 255) ** 2 * FIELD.max;
          data[i + q] = Math.min(255, Math.round(Math.sqrt(Math.max(e * least, e - f * more * c[q]) / FIELD.max) * 255)); // (`more` below 0: a lamp that comes on)
        }
      },
      span = (v, size, n) => [Math.max(0, Math.floor(((v - reach) / size) * n)), Math.min(n - 1, Math.ceil(((v + reach) / size) * n))],
      each = (nx, nz, f) => {
        const [x0, x1] = span(p[0], F.w, nx),
          [z0, z1] = span(p[2], F.d, nz);
        for (let z = z0; z <= z1; z++)
          for (let x = x0; x <= x1; x++) {
            const wx = ((x + 0.5) / nx) * F.w,
              wz = ((z + 0.5) / nz) * F.d,
              h2 = (wx - p[0]) ** 2 + (wz - p[2]) ** 2;
            if (h2 < reach * reach && sees(wx, wz)) f(x, z, h2, wx, wz);
          }
      };
    each(F.nx, F.nz, (x, z, h2) => {
      for (let y = 0; y < F.ny; y++) take(F.light, ((z * F.ny + y) * F.nx + x) * 4, h2 + (((y + 0.5) / F.ny) * F.h - p[1]) ** 2, 0.5);
    });
    each(F.fx, F.fz, (x, z, h2, wx, wz) => {
      const dy = p[1] - map.floor(Math.floor(wx / map.cell), Math.floor(wz / map.cell));
      take(F.floor, (z * F.fx + x) * 4, h2 + dy * dy, Math.max(0, dy) / Math.sqrt(h2 + dy * dy));
    });
    uniforms.tLfLight.value.needsUpdate = uniforms.tLfFloor.value.needsUpdate = true;
  };
  F.coming?.then((R) => {
    if (!R) return console.error('the baked light is not the size of its level');
    for (const [part, t] of [
      ['light', uniforms.tLfLight.value],
      ['side', uniforms.tLfSide.value],
      ['floor', uniforms.tLfFloor.value],
    ]) {
      t.image.data = F[part] = R[part];
      t.needsUpdate = true;
    }
    for (const lamp of out) dim(...lamp);
  });
  return { F, uniforms, dim, dispose: () => [uniforms.tLfLight, uniforms.tLfSide, uniforms.tLfFloor].forEach((t) => t.value.dispose()) };
}

/** a Lambert material of the level reads the field (after whatever onBeforeCompile it already has) */
export function patchField(mat, field, floor = false) {
  const prev = mat.onBeforeCompile,
    prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r);
    Object.assign(s.uniforms, field.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLfW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLfW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>\n${fieldParsGLSL(floor)}`)
      .replace('#include <color_fragment>', `${keepGLSL}#include <color_fragment>`)
      .replace('#include <lights_fragment_begin>', fieldLightsGLSL());
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|field' + (floor ? '-floor' : '');
  mat.userData.field = true;
  return mat;
}

/** the room a lamp hangs in: the roofed cells it reaches without a wall or a door, as a box in metres a hair past the walls */
export function roomBox(map, x, z) {
  const S = map.cell,
    roofed = (cx, cz) => map.kind(cx, cz) === 'floor',
    c = [Math.floor(x / S), Math.floor(z / S)],
    R = Math.ceil(SWING.reach / S),
    seen = new Set([c.join()]),
    q = [c],
    b = [...c, ...c];
  while (q.length) {
    const [cx, cz] = q.shift();
    b[0] = Math.min(b[0], cx);
    b[1] = Math.min(b[1], cz);
    b[2] = Math.max(b[2], cx);
    b[3] = Math.max(b[3], cz);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = [cx + dx, cz + dz];
      if (seen.has(n.join()) || !roofed(...n) || Math.abs(n[0] - c[0]) > R || Math.abs(n[1] - c[1]) > R) continue;
      // only what the lamp can see in a straight line: a hall round the corner is another room
      let clear = true;
      for (let t = 0.1; t < 1 && clear; t += 0.1)
        clear = roofed(Math.floor((x + ((n[0] + 0.5) * S - x) * t) / S), Math.floor((z + ((n[1] + 0.5) * S - z) * t) / S));
      if (!clear) continue;
      seen.add(n.join());
      q.push(n);
    }
  }
  return [b[0] * S - 0.05, b[1] * S - 0.05, (b[2] + 1) * S + 0.05, (b[3] + 1) * S + 0.05];
}

/**
 * the swinging lamps of a level: each hangs from `pivot` on `drop` metres of wire. A lamp sways a little for ever; the bell kicks every one of them.
 * lamps = [{ group, light, pivot: [x, y, z], drop, blocks }]
 */
export function makeSwing(map, list, field) {
  const lamps = list.map((l, i) => ({
    ...l,
    blocks: l.blocks.slice(0, SWING.blocks),
    box: roomBox(map, l.pivot[0], l.pivot[2]),
    ph: i * 2.1,
    p: [0, 0, 0],
    axis: [0, -1, 0],
    at: new THREE.Matrix4(),
  }));
  const U = field?.uniforms;
  // the lamps' own parts, drawn together: one instanced mesh for every material they share (a halo is a shader of its own and stays with its lamp)
  const long = (g) => (g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox)).max.y, // how far its wire goes up
    none = new THREE.Matrix4().makeScale(0, 0, 0),
    low = new THREE.Matrix4(),
    shared = new Map(),
    parts = [];
  lamps.forEach((l, i) => {
    for (const m of [...(l.body?.children ?? [])]) {
      if (!m.isMesh || m.material.isShaderMaterial) continue;
      const s = shared.get(m.material) ?? { g: m.geometry, of: [] };
      // (hung on a longer wire, it keeps its own. The corners alone do not tell: a longer wire has as many, and it ended in the air)
      if (s.g.attributes.position.count !== m.geometry.attributes.position.count || Math.abs(long(s.g) - long(m.geometry)) > 0.01) continue;
      s.of.push(i);
      shared.set(m.material, s);
      l.body.remove(m);
    }
  });
  for (const [material, s] of shared) {
    const mesh = new THREE.InstancedMesh(s.g, material, s.of.length),
      c = material.color;
    mesh.frustumCulled = false;
    mesh.userData.swing = true;
    parts.push({ mesh, of: s.of, bulb: !!material.isMeshBasicMaterial && c.r + c.g + c.b > 0.6 });
  }
  // who has a place in the shader: with more lamps than places it goes to the nearest (two levels hang nineteen, and their last three could not be shot down)
  const seats = lamps.slice(0, SWING.max).map((_, i) => i),
    seat = (k) => {
      const l = lamps[seats[k]],
        n = SWING.blocks * 4;
      U?.uSwBox.value.set(l.box, k * 4);
      U?.uSwColor.value.set([l.light.color.r, l.light.color.g, l.light.color.b], k * 3);
      U?.uSwBlock.value.fill(0, k * n, (k + 1) * n);
      l.blocks.forEach((b, j) => U?.uSwBlock.value.set(b, k * n + j * 4));
    },
    reseat = (eye) => {
      const far = lamps.map((l) => (l.pivot[0] - eye.x) ** 2 + (l.pivot[2] - eye.z) ** 2),
        near = lamps.map((_, i) => i).sort((a, b) => far[a] - far[b]).slice(0, SWING.max), // prettier-ignore
        come = near.filter((i) => !seats.includes(i));
      seats.forEach((i, k) => {
        if (near.includes(i)) return;
        seats[k] = come.pop();
        seat(k);
      });
    };
  seats.forEach((_, k) => seat(k));
  /** `since` = seconds since the bell last rang (any large number if never); `still` = the player asked for less motion; `eye` = where the player looks from */
  const update = (time, since = 99, still = false, sway = 1, eye = null) => {
    if (eye && lamps.length > SWING.max) reseat(eye);
    const kick = SWING.toll * Math.exp(-Math.max(0, since) * SWING.damp) * Math.min(1, since * 2.5);
    lamps.forEach((l) => {
      const a = sway * (still ? 0.25 : 1) * (SWING.rest * (1 + 0.5 * Math.sin(time * 0.23 + l.ph)) + kick),
        w = Math.sqrt(9.81 / Math.max(0.6, l.drop)) * 0.8,
        tx = a * Math.sin(time * w + l.ph),
        tz = a * 0.6 * Math.cos(time * w * 0.93 + l.ph * 1.7);
      l.axis = [Math.sin(tx), -Math.cos(tx) * Math.cos(tz), Math.sin(tz)];
      const n = Math.hypot(...l.axis);
      l.axis = l.axis.map((v) => v / n);
      l.p = l.pivot.map((v, k) => v + l.axis[k] * l.drop - (k === 1 ? (l.fall ?? 0) : 0));
      l.group.position.y = l.pivot[1] - (l.fall ?? 0); // (its wire is shot: fallsview.js)
      l.group.rotation.set(-tz, 0, tx);
      l.light.position.set(...l.p);
      l.power = l.out ? 0 : (l.light.userData.base ?? 110) * SWING.power * (0.95 + 0.05 * Math.sin(time * 13 + l.ph));
      l.color = [l.light.color.r, l.light.color.g, l.light.color.b];
      l.group.updateMatrix();
      l.at.copy(l.group.matrix).multiply(low.makeTranslation(0, l.body?.position.y ?? 0, 0)); // (a lamp on a longer rod hangs lower from its hook)
    });
    seats.forEach((i, k) => {
      U?.uSwP.value.set([...lamps[i].p, lamps[i].power], k * 4);
      U?.uSwAxis.value.set(lamps[i].axis, k * 3);
    });
    for (const { mesh, of, bulb } of parts) {
      of.forEach((i, k) => mesh.setMatrixAt(k, lamps[i].gone || (bulb && lamps[i].out) ? none : lamps[i].at));
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  update(0, 99, false, 0); // it hangs straight until the first frame
  /** a crate that is gone throws no shadow under a lamp any more */
  const clear = (x, z) =>
    lamps.forEach((l, i) => {
      const left = l.blocks.filter((b) => Math.hypot(b[0] - x, b[1] - z) >= 0.05);
      if (left.length === l.blocks.length) return;
      l.blocks = left;
      if (seats.includes(i)) seat(seats.indexOf(i));
    });
  /** its bulb is shot out: the shade still swings, dark (decor.js) */
  const douse = (i) => {
    lamps[i].out = true;
    lamps[i].body?.traverse((o) => o.isMesh && o.material.isShaderMaterial && (o.visible = false));
  };
  /** its wire is cut: it is `f` metres down; and then it is a heap of glass */
  const drop = (i, f) => (lamps[i].fall = f),
    gone = (i) => {
      lamps[i].gone = true;
      lamps[i].group.visible = false;
      douse(i);
    };
  return { lamps, seats, update, clear, douse, drop, gone, meshes: parts.map((p) => p.mesh) };
}
