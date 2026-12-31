// A node-only software rasteriser for a CREATURE rig (no browser, no GPU, one core): the rig exactly as the game builds it
// (src/render/models_choir.js FACTORIES), posed with its own pose function, sampled from its own baked
// atlas (assets/baked/choir_<kind>.png) by UV, lit by a simple hemisphere + key light. It has NO ink, NO value banding and NO paper grain (the real
// post pass is not here): it is for COMPOSITION (does the horn point where it
// should, does the silhouette read, are the proportions right, what colour is each part), never for the final look. Made for PT-026 (the Chorister)
// when the owner's mouse rule forbids a Chrome job for every look at a rig.
// node tools/dev/rast-creature.mjs <out.png> <kind[,kind...]> [--views=front,three,side,sing,walk,dead] [--atlas=<dir>] [--w=300] [--dist=5.2]
// [--cy=1.15] [--far: the light cut a sculpted one wears from eleven metres on]
// views: front (facing the camera), three (a three-quarter turn), side, back, sing (the attack pose, front: 0.6 through the arm-raise tell), walk
// (mid-stride, three-quarter), fear (running, afraid: the frill folded), calm (a slow step, the frill open), dead (the topple, three-quarter).
// (the player's own body out of the pod is not one of these rigs: tools/dev/rast-ines.mjs --kept=flare)
import * as THREE from 'three';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { FACTORIES as CAST } from '../../src/render/models_choir.js';
import { lastbell } from '../../src/render/cast_lastbell.js';
import { squareOf } from '../../src/render/wardrobe.js';
import { individual } from '../../src/render/individual.js';
import { RIM_EDGE } from '../../src/render/entityflag.js';
import { GLINT, glintAt } from '../../src/render/glint.js'; // (--glint=0: without the metal's glint)

const FACTORIES = { ...CAST, lastbell },
  args = process.argv.slice(2),
  outFile = args[0],
  kinds = (args[1] ?? 'chorister').split(',');
const flags = Object.fromEntries(
  args
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const [k, v] = a.slice(2).split('=');
      return [k, v ?? '1'];
    }),
);
const VIEWS = (flags.views ?? 'front,three,side,sing').split(','),
  W = Number(flags.w ?? 300),
  H = Math.round(W * 1.25),
  DIST = Number(flags.dist ?? 5.2),
  CY = Number(flags.cy ?? 1.15),
  FOV = 34,
  NEAR = 0.1;
const LAST = {
    asleep: {},
    stir: { wake: 0.55 },
    shut: { wake: 1 },
    parting: { wake: 1, open: 0.45 },
    open: { wake: 1, open: 1 },
    fallen: { wake: 1, open: 1, dead: 1 },
  }, // the last bell
  POSES = {
    ...Object.fromEntries(
      Object.entries(LAST).flatMap(([n, p]) => [
        [n, { yaw: 0, p }],
        [n + '3', { yaw: 0.7, p }],
        [n + 'S', { yaw: Math.PI / 2, p }],
      ]),
    ),
    front: { yaw: 0, p: {} },
    three: { yaw: 0.75, p: {} },
    side: { yaw: Math.PI / 2, p: {} },
    back: { yaw: Math.PI, p: {} },
    sing: { yaw: 0.35, p: { attack: 0.6 } },
    walk: { yaw: 0.75, p: { walk: 1, phase: 1.1 } },
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['step' + n, { yaw: Math.PI / 2, p: { awake: true, walk: 1, phase: (n * Math.PI) / 4 } }])), // one whole step, from the side
    ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((id) => ['one' + id, { id, yaw: 0.35, p: { awake: true, t: 0.7 + id * 1.7 } }])), // number id of its kind (individual.js)
    fear: { yaw: 0.75, p: { walk: 1, phase: 1.1, afraid: true } },
    calm: { yaw: 0.35, p: { walk: 0.3, phase: 0.6 } },
    dead: { yaw: 0.75, p: { dead: 1 } },
    deadback: { yaw: Math.PI, p: { dead: 1 } }, // (a body seen from behind: the side nobody draws)
    // the three deaths by their moment (deathpose.js): thrown20 = 0.20 of the way through
    ...Object.fromEntries(
      ['thrown', 'crumple', 'topple'].flatMap((style) =>
        [15, 30, 45, 70, 100].map((n) => [style + n, { yaw: 0.9, p: { dead: n / 100, die: { style, side: 1, dist: 0.9, lx: 0, lz: -1 } } }]),
      ),
    ),
    reel: { yaw: 0.9, p: { reel: 1, leanF: -0.3 } },
    gaze: { yaw: 0.75, p: { gaze: 1 } }, // looking up at the great bell
    awake: { yaw: 0.75, p: { awake: true } },
    snipe: { yaw: 0.75, p: { awake: true, snipe: 0.9 } }, // the shot about to go (Marksman)
    snipe0: { yaw: 0.12, p: { awake: true, snipe: 0.9 } }, // ... as you see it from the wrong end
    raise: { yaw: 0.75, p: { awake: true, attack: 0.36, strike: 0.427, dur: 1.5 } }, // the top of the warning
    lunge: { yaw: 0.75, p: { awake: true, lunge: 1 } },
    heal: { yaw: 0.75, p: { awake: true, heal: 1 } },
    // Big Bell Guy (src/engine/heavy.js): about to run, running, stuck after a wall, and nearly done for
    ram: { yaw: 0.6, p: { awake: true, ram: 1 } },
    run: { yaw: 0.6, p: { awake: true, ram: 2, walk: 1, phase: 1.1 } },
    stuck: { yaw: 0.6, p: { awake: true, stuck: 1, worn: 0.5 } },
    worn: { yaw: 0.4, p: { awake: true, worn: 0.9 } },
    hit: { yaw: 0.75, p: { attack: 0.45, strike: 0.427, dur: 1.5 } }, // the blow landing
  };
const srgbToLin = (c) => c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)),
  linToSrgb = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
const KEY = new THREE.Vector3(-1, 1.4, 1.2).normalize(),
  SKY = new THREE.Color(0x9fb8d0),
  GND = new THREE.Color(0x3a2a30),
  KEYC = new THREE.Color(0xffe0b0);
const atlases = {};
const atlasOf = (kind) =>
  (atlases[kind] ??= PNG.sync.read(
    fs.readFileSync(flags.atlas ? `${flags.atlas}/choir_${kind}.png` : new URL(`../../assets/baked/choir_${kind}.png`, import.meta.url)),
  )); // --atlas=<dir>: another folder of choir_<kind>.png (flat stand-ins before a bake, or a BAKE_PREVIEW folder)
const sample = (png, u, v) => {
  const x = Math.min(png.width - 1, Math.max(0, Math.floor(u * png.width))),
    y = Math.min(png.height - 1, Math.max(0, Math.floor((1 - v) * png.height))),
    i = (y * png.width + x) * 4;
  return [png.data[i] / 255, png.data[i + 1] / 255, png.data[i + 2] / 255];
};

function render(kind, view) {
  const spec = POSES[view],
    c = FACTORIES[kind](null, flags.stage ? { stage: Number(flags.stage) } : undefined); // prettier-ignore
  // --stage=0: the early graft of Episode 1
  if (process.argv.includes('--far')) c.detail?.(false); // --far: the light cut a crowd wears
  if (spec.id) individual(c, spec);
  c.pose({ t: 0.7, walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0, ...spec.p });
  const body = new Set(); // the creature's own painted parts; what the kept body wears is plain colour
  c.root.traverse((m) => m.isMesh && body.add(m.material));
  const tint = (spec.id && c.mat?.color) || new THREE.Color(1, 1, 1);
  if (spec.p.die) for (const j of ['bell', 'hb']) c.J[j]?.scale.setScalar(0.0001); // the bell is off him by then (feel.js BELL_DROP)
  if (spec.p.die) c.pose({ t: 0.7, walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0, ...spec.p });
  c.root.rotation.y = spec.yaw;
  c.root.updateMatrixWorld(true);
  const cam = new THREE.PerspectiveCamera(FOV, W / H, NEAR, 100);
  cam.position.set(0, Number(flags.ey ?? CY), DIST); // (--ey: the height of the eye, where it is not the middle of the picture)
  cam.lookAt(0, CY, Number(flags.cz ?? 0));
  cam.updateMatrixWorld(true);
  const img = new PNG({ width: W, height: H }),
    zbuf = new Float32Array(W * H).fill(Infinity);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ny = 1 - (2 * (y + 0.5)) / H,
        t = Math.abs(ny),
        o = (y * W + x) * 4,
        sky = ny > -0.45,
        k = sky ? [0.55 - 0.15 * t, 0.62 - 0.12 * t, 0.62 - 0.05 * t] : [0.28, 0.26, 0.3];
      img.data[o] = k[0] * 255;
      img.data[o + 1] = k[1] * 255;
      img.data[o + 2] = k[2] * 255;
      img.data[o + 3] = 255;
    }
  const tris = [];
  c.root.traverse((m) => {
    if (!m.isMesh) return;
    for (let o = m; o; o = o.parent) if (o.visible === false) return;
    const mat = m.material;
    if (mat.transparent && mat.opacity < 0.95) return;
    const g = m.geometry,
      pos = g.attributes.position,
      uv = g.attributes.uv,
      nrm = g.attributes.normal,
      idx = g.index,
      mw = m.matrixWorld,
      nm = new THREE.Matrix3().getNormalMatrix(mw),
      verts = [];
    for (let i = 0; i < pos.count; i++)
      verts.push({
        p: new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mw),
        n: new THREE.Vector3().fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize(),
        u: uv ? uv.getX(i) : 0,
        v: uv ? uv.getY(i) : 0,
        c: g.attributes.color ? [g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i)] : [1, 1, 1],
      });
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i < count; i += 3) tris.push({ t: [0, 1, 2].map((k) => verts[idx ? idx.getX(i + k) : i + k]), mat });
  });
  const png = atlasOf(kind),
    tanH = Math.tan((FOV * Math.PI) / 360);
  const shade = (mat, n, u, v, c) => {
    if (mat.isMeshBasicMaterial) return [mat.color.r, mat.color.g, mat.color.b].map((x, q) => Math.min(1, x * (mat.vertexColors ? c[q] : 1)));
    const tex = body.has(mat)
        ? srgbToLin(sample(png, u, v)).map(
            (x, q) => x * [tint.r, tint.g, tint.b][q] * (mat.vertexColors ? c[q] : 1) * (mat.userData.wear?.[squareOf(u, v)].getComponent(q) ?? 1),
          )
        : [mat.color.r, mat.color.g, mat.color.b],
      up = 0.5 + 0.5 * n.y,
      hemi = [SKY.r * up + GND.r * (1 - up), SKY.g * up + GND.g * (1 - up), SKY.b * up + GND.b * (1 - up)].map((x) => x * 1.6),
      k = Math.max(0, n.dot(KEY)) * 1.7;
    const lit = [0, 1, 2].map((q) => Math.min(1, tex[q] * (hemi[q] * 0.55 + [KEYC.r, KEYC.g, KEYC.b][q] * k * 0.5)));
    const out = flags.glint === '0' ? lit : glintAt(lit, tex, [n.x, n.y, n.z], [0, 0, 1], { k: GLINT.creature }),
      e = Math.min(1, Math.max(0, (1 - Math.abs(n.z) - RIM_EDGE[0]) / (RIM_EDGE[1] - RIM_EDGE[0]))),
      rim = e * e * (3 - 2 * e) * Number(flags.rim ?? 0.12); // (entityflag.js: --rim=0.15 the brightest place, 0.06 the darkest)
    return [0.86, 0.93, 1].map((c, q) => Math.min(1, out[q] + c * rim));
  };
  const sx = (x, z) => (0.5 + 0.5 * (x / (-z * tanH * (W / H)))) * W,
    sy = (y, z) => (0.5 - 0.5 * (y / (-z * tanH))) * H;
  for (const { t, mat } of tris) {
    const poly = t.map((q) => ({ c: q.p.clone().applyMatrix4(cam.matrixWorldInverse), n: q.n, u: q.u, v: q.v, tone: q.c }));
    if (poly.some((q) => q.c.z > -NEAR)) continue;
    const pts = poly.map((s) => ({ x: sx(s.c.x, s.c.z), y: sy(s.c.y, s.c.z), iw: 1 / -s.c.z, s })),
      [p0, p1, p2] = pts,
      area = (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
    if (area >= 0) continue;
    const minx = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x))),
      maxx = Math.min(W - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x))),
      miny = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y))),
      maxy = Math.min(H - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)));
    for (let y = miny; y <= maxy; y++)
      for (let x = minx; x <= maxx; x++) {
        const px = x + 0.5,
          py = y + 0.5,
          w0 = ((p1.x - px) * (p2.y - py) - (p2.x - px) * (p1.y - py)) / area,
          w1 = ((p2.x - px) * (p0.y - py) - (p0.x - px) * (p2.y - py)) / area,
          w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const iw = w0 * p0.iw + w1 * p1.iw + w2 * p2.iw,
          z = 1 / iw;
        if (z >= zbuf[y * W + x]) continue;
        const b0 = (w0 * p0.iw) / iw,
          b1 = (w1 * p1.iw) / iw,
          b2 = (w2 * p2.iw) / iw,
          u = b0 * p0.s.u + b1 * p1.s.u + b2 * p2.s.u,
          v = b0 * p0.s.v + b1 * p1.s.v + b2 * p2.s.v,
          n = p0.s.n.clone().multiplyScalar(b0).addScaledVector(p1.s.n, b1).addScaledVector(p2.s.n, b2).normalize();
        const col = shade(
            mat,
            n,
            u,
            v,
            [0, 1, 2].map((q) => b0 * p0.s.tone[q] + b1 * p1.s.tone[q] + b2 * p2.s.tone[q]),
          ),
          o = (y * W + x) * 4;
        zbuf[y * W + x] = z;
        img.data[o] = linToSrgb(col[0]) * 255;
        img.data[o + 1] = linToSrgb(col[1]) * 255;
        img.data[o + 2] = linToSrgb(col[2]) * 255;
      }
  }
  // a 1 m scale bar on the ground at the creature's feet, and a tick at every 0.5 m of height on the left edge
  for (let m = 0; m <= 2.5; m += 0.5) {
    const y = Math.round(sy(m - CY, -DIST));
    for (let x = 4; x < 14; x++) {
      const o = (Math.max(0, Math.min(H - 1, y)) * W + x) * 4;
      img.data[o] = 255;
      img.data[o + 1] = m % 1 === 0 ? 255 : 80;
      img.data[o + 2] = 60;
    }
  }
  return img;
}

const sheet = new PNG({ width: W * VIEWS.length, height: H * kinds.length });
kinds.forEach((kind, r) => VIEWS.forEach((view, i) => PNG.bitblt(render(kind, view), sheet, 0, 0, W, H, i * W, r * H)));
fs.writeFileSync(outFile, PNG.sync.write(sheet));
console.log('wrote', outFile, sheet.width + 'x' + sheet.height, kinds.join(','), VIEWS.join(','));
