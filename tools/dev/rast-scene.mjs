// A node-only picture of a LEVEL (no browser, no GPU): the real level mesh, real paintings, the place's lights and a node twin of the drawn-only
// effects (puddles, lamp glow, ground shadows, fire). For COMPOSITION and COLOUR: does the street read, do things stand on the floor, does a flame look
// like one. It has no baked lamp light on props, no sun shadows and no creatures, and its ink is a sketch of post.js's: never the final word on the look.
/* global process, console */
// node tools/dev/rast-scene.mjs <out.png> <MAPID> --at=x,z --look=x,z [--w=960] [--eye=1.6] [--fire=x,z,r;...] [--time=1.3] [--body=kind,x,z[,degrees[,job]];...]
// [--toll=s since the bell rang] [--count=s since the passenger counter turned] [--kept=x,z the pod with your body] [--pods=open]
// [--pickups=1 what lies there] [--lay="kind,x,z[,height[,degrees]];..." things put there to be looked at] [--read=all the seven papers filed] [--opened="x,z;..." doors that stand open]
// [--map=<file> another file than the level's own] [--air=0..1 the light of the sky] [--extra=<module> see below]
// [--power=hall,dorm,loft,bell the wings of the Signal House that have their fuse] [--live=1 its breaker is in]
// --shoot="gun:x,z,h;..." fires from the eye (or --from=x,z) at those points first (the real rules, the real boards and holes); --after=s later
import { FIT, plasterWall } from '../../src/render/plaster.js';
import { withoutScratches } from '../../src/render/stonework.js';
import * as THREE from 'three';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { buildLevel } from '../../src/render/levelmesh.js';
import { placeSun } from '../../src/render/sunshadow.js';
import { FIRE, fireGeometry, fireHeat } from '../../src/render/fire.js';
import { seamMix } from '../../src/render/skyseam.js';
import { hazeFor, hazeAt } from '../../src/render/haze.js';
import { WET, wetColours } from '../../src/render/surface.js';
import { FLOOR_SKINS, lookOf } from '../../src/engine/defs.js';
import { loadMapFile } from '../../src/engine/harness.js';
import { createWorld, drainEvents, step } from '../../src/engine/world.js';
import { ShotMarks } from '../../src/render/shotmarks.js';
import { SmashFx } from '../../src/render/smashfx.js';
import { Decor } from '../../src/render/decor.js';
import { TORN, poseHatchPod, watch } from '../../src/render/podview.js';
import { Sinking } from '../../src/render/sinking.js';
import { wreck } from '../../src/render/motorview.js';
import { FallsView } from '../../src/render/fallsview.js';
import { ToppleView } from '../../src/render/toppleview.js';
import { MarketView } from '../../src/render/marketview.js';
import { HillView } from '../../src/render/hillview.js';
import { SignalView } from '../../src/render/signalview.js';
import { TowerView } from '../../src/render/towerview.js';
import { GreatLamp } from '../../src/render/greatlamp.js';
import { makeDawn } from '../../src/render/works_hill.js';
import { WORKS } from '../../src/render/quayworks.js';
import { updateMarket } from '../../src/engine/market.js';
import { cutNet } from '../../src/engine/nets.js';
import { hurtSide } from '../../src/engine/fishrail.js';
import { openSluice } from '../../src/engine/sluice.js';
import { hurtLot } from '../../src/engine/lotclock.js';
import { FACTORIES as CHOIR } from '../../src/render/models_choir.js';
import { makeInes } from '../../src/render/ines.js';
import { makeFlareCannon } from '../../src/render/models.js';
import { choirAtlasName } from '../../src/render/choir_cells.js';
import { makeHatchPod } from '../../src/render/podmodels.js';
import { podFrom } from '../../src/engine/pods.js';
import { shoulder } from '../../src/render/tonecurve.js';
import { turnInk } from '../../src/render/creases.js';
import { AIR, KEEP, fieldAt, swingAt } from '../../src/render/lightfield.js';
import { RING, SHIVER, ringAt, ringPaint, shiverAt } from '../../src/render/bellring.js';
import { buildTree, gather, meanOf, tracer } from './raytrace.mjs';

const [out, id] = process.argv.slice(2),
  flag = Object.fromEntries(process.argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))),
  pair = (s) => s.split(',').map(Number);
const W = Number(flag.w ?? 960),
  H = Math.round((W * 9) / 16),
  FOV = 58,
  NEAR = 0.08,
  TIME = Number(flag.time ?? 1.3);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
  smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  fract = (x) => x - Math.floor(x);
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
const hash = (x, y) => {
    let a = fract(x * 123.34),
      b = fract(y * 456.21);
    const d = a * (a + 45.32) + b * (b + 45.32);
    a += d;
    b += d;
    return fract(a * b);
  },
  noise = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      g = y - j,
      u = f * f * (3 - 2 * f),
      v = g * g * (3 - 2 * g),
      m = (a, b, t) => a + (b - a) * t;
    return m(m(hash(i, j), hash(i + 1, j), u), m(hash(i, j + 1), hash(i + 1, j + 1), u), v);
  };
// textures by name, read when first used
const pngs = {},
  tex = new Proxy(
    {},
    {
      get(t, n) {
        if (typeof n !== 'string') return undefined;
        if (!t[n] && fs.existsSync(`assets/baked/${n}.png`)) {
          t[n] = new THREE.Texture();
          t[n].name = n;
          t[n].wrapS = t[n].wrapT = THREE.RepeatWrapping;
          if (n === 'wall_plaster_a') {
            t[n].wrapT = THREE.ClampToEdgeWrapping; // (as textures.js does)
            t[n].repeat.set(...FIT);
          }
        }
        return t[n];
      },
    },
  ),
  pngOf = (n) => {
    if (!pngs[n]) {
      pngs[n] = PNG.sync.read(fs.readFileSync(`assets/baked/${n}.png`));
      if (n === 'wall_plaster_a') pngs[n] = plasterWall(pngs[n]);
      if (n === 'tower_stone_a') pngs[n] = withoutScratches(pngs[n]);
    }
    return pngs[n];
  },
  // how high in the picture: a wall's wainscot does not repeat
  high = (map, v) => (map.wrapT === THREE.ClampToEdgeWrapping ? Math.min(0.9999, Math.max(0, v)) : fract(v));
const map = loadMapFile(flag.map ?? `maps/${id}.json`),
  S = map.cell,
  look = lookOf(map.atmosphere),
  lightPng = `assets/baked/light_${id}.png`,
  proof = flag.proof !== '0'; // --proof=0: without the set pieces and the baked light (the level as it was)
if (proof && fs.existsSync(lightPng)) tex['light_' + id] = PNG.sync.read(fs.readFileSync(lightPng));
const lvl = buildLevel(map, tex, proof ? {} : { works: false }),
  scene = lvl.group;
const at = pair(flag.at),
  to = pair(flag.look),
  fy = map.floor(Math.floor(at[0]), Math.floor(at[1]));
const cam = new THREE.PerspectiveCamera(FOV, W / H, NEAR, 400);
cam.position.set(at[0] * S, fy + Number(flag.eye ?? 1.6), at[1] * S);
cam.lookAt(to[0] * S, fy + Number(flag.ty ?? 1), to[1] * S);
cam.updateMatrixWorld(true);
const sun = new THREE.DirectionalLight(look.sun[0], look.sun[1] * 0.88);
placeSun(sun, map, look.sun[2]);
const SUN = sun.position.clone().sub(sun.target.position).normalize(),
  hemiS = new THREE.Color(look.hemi[0]),
  hemiG = new THREE.Color(look.hemi[1]),
  hk = look.hemi[2] * 0.84 * Number(flag.air ?? 1); // (--air=0.4: a house without light)
// the pods as they hang (--pods=open: every one of them split some time ago)
for (const v of lvl.podViews?.values() ?? []) if (v.hang) poseHatchPod(v, v.torn || flag.pods === 'open' ? TORN : undefined, TIME);
if (flag.count) lvl.counter?.update(Number(flag.count));
if (flag.kept) {
  const [x, z] = pair(flag.kept),
    q = podFrom(map, { x: x * S, z: z * S, kept: true }),
    v = makeHatchPod(q, tex.pod_organic_a, { up: q.open ? 0 : lvl.roofUp(q.x, q.z) });
  v.group.add(v.still);
  v.group.position.set(q.x, q.top, q.z);
  poseHatchPod(v, undefined, TIME);
  for (let i = 0; i < 200; i++) watch(v, cam.position, 1 / 60);
  scene.add(v.group);
}
// what lies there to be taken (--pickups=1), the papers she has read (--read=all, or their names), the doors that stand open (--opened="x,z;x,z")
if (flag.pickups) {
  const { pickupMaker, placePickup } = await import('../../src/render/pickups.js');
  for (const it of createWorld(map, { seed: 1, difficulty: 'easy' }).pickups) {
    const v = pickupMaker(it.kind)(it.kind, tex.props_atlas, tex.flarecannon_atlas, tex.guns_atlas);
    placePickup(v, it, TIME);
    scene.add(v);
  }
}
for (const one of (flag.lay ?? '').split(';').filter(Boolean)) {
  const { pickupMaker } = await import('../../src/render/pickups.js'),
    [kind, x, z, y, deg] = one.split(','),
    v = pickupMaker(kind)(kind, tex.props_atlas, tex.flarecannon_atlas, tex.guns_atlas);
  v.position.set(+x * S, map.floor(Math.floor(+x), Math.floor(+z)) + Number(y ?? 0.2), +z * S);
  v.rotation.y = (Number(deg ?? 25) * Math.PI) / 180;
  scene.add(v);
}
if (flag.read) lvl.papers?.update(flag.read === 'all' ? map.forms.of.map((f) => f.id) : flag.read.split(','));
for (const d of (flag.opened ?? '').split(';').filter(Boolean)) lvl.doorViews.get(d).visible = false;
const bodies = new Map(),
  folk = (flag.body ?? '')
    .split(';')
    .filter(Boolean)
    .map((b, i) => {
      const [kind, x, z, deg, job] = b.split(','),
        // (kind `ines` = the player herself; her job: run, walk, aim, crouch, slide, air)
        v = kind === 'ines' ? makeInes({ gun: makeFlareCannon(null, tex.guns_atlas, { hands: false }).group }) : CHOIR[kind](tex[choirAtlasName(kind)], {}),
        cx = Math.floor(+x),
        cz = Math.floor(+z);
      v.root.position.set(+x * S, map.floor(cx, cz), +z * S);
      v.root.rotation.y = (Number(deg || 0) * Math.PI) / 180;
      for (let k = 0; k < 40; k++)
        v.pose({
          t: TIME - (40 - k) / 60,
          walk: 0,
          phase: 0,
          look: 0,
          attack: 0,
          lunge: 0,
          swell: 0,
          weep: 0,
          sweep: 0,
          aim: 0,
          beat: 0,
          dead: 0,
          flash: 0,
          awake: false,
          ...(kind === 'ines' ? { [job ?? 'walk']: job ? 1 : 0, phase: 1.35 } : job ? { job } : {}),
        });
      scene.add(v.root);
      bodies.set(i, v);
      return { id: i, kind, x: +x * S, z: +z * S, state: 'idle', job };
    });
const hush = { burst() {}, spray() {} };
// the machine of a fish market: --gear="weight" "net:gang" "chain:0;chain:1" "side:3" shot at the start, --run=seconds after it (else as it stands after --run)
// the hill (level 5): --lit=0,1,4 the lamps that burn, --beacon=1 the beacon as well
if (map.hill && WORKS[id]?.beacon) {
  const v = new HillView(scene, map, WORKS[id], lvl, { tex, impacts: hush, rnd: () => 0.5 }),
    lit = (flag.lit ?? '').split(',').filter(Boolean);
  v.update({
    tick: 900,
    sectors: map.sectors.map((s) => ({ h: s.start === 'high' ? s.high : s.low })),
    hill: { lit: Object.fromEntries(lit.map((i) => [i, 0])), ...(flag.beacon ? { beacon: 0 } : {}) },
  });
  for (const l of lvl.lights) if (l.userData.live) l.intensity = l.userData.base;
}
// the lighthouse's lamp: --turn=<radians> how far round it is, --dark=1 after it has gone out
if (WORKS[id]?.great) {
  const v = new GreatLamp(scene, lvl, map, WORKS[id].great);
  v.update(flag.dark ? { bell: { taken: true } } : {}, +(flag.turn ?? 0.6) / 0.35);
}
if (WORKS[id]?.dawn) {
  const d = makeDawn(WORKS[id].dawn);
  d.position.copy(cam.position);
  scene.add(d);
}
let market = null;
if (map.market) {
  const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
    view = (market = new MarketView(scene, map, { impacts: hush, rnd: () => 0.5 })),
    M = map.market;
  Object.assign(w.player, { x: at[0] * S, z: at[1] * S, hp: 1e6 });
  w.props = [];
  w.bell ??= { last: 0, rang: -99, rings: 1, tolls: 0, dark: null, lean: null }; // (the clock runs)
  for (const g of (flag.gear ?? '').split(';').filter(Boolean)) {
    const [what, which] = g.split(':');
    if (what === 'weight') openSluice(w);
    else if (what === 'net')
      cutNet(
        w,
        M.nets.find((n) => n.id === which),
      );
    else if (what === 'side') hurtSide(w, { gear: 'side', i: +which }, 99, true);
    else hurtLot(w, { part: what, c: +which }, () => {});
  }
  for (let i = 0; i < Number(flag.run ?? 0) * 60; i++) {
    w.time += 1 / 60;
    w.tick++;
    updateMarket(w);
    view.update(w, 1 / 60, 0);
  }
  view.update(w, 1 / 60, 0);
}
// --wreck=0,2: these motor cars have been blown up
for (const i of (flag.wreck ?? '').split(',').filter(Boolean))
  lvl.motors[i].group.traverse((o) => o.isMesh && (o.geometry.attributes.color ? wreck(o.geometry) : (o.visible = false)));
let falls = new FallsView(scene, lvl, map, { impacts: hush, rnd: () => 0.5 });
falls.update({ tick: 0, projectiles: [], map, sectors: [] }, TIME, 1 / 60, 0, Number(flag.toll ?? 99));
falls.haul({ enemies: folk }, bodies);
scene.updateMatrixWorld(true);
let holes = null;
const fires = (flag.fire ?? '').split(';').filter(Boolean).map(pair);
if (flag.shoot) {
  const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
    g = flag.from ? pair(flag.from) : at,
    eyeAt = new THREE.Vector3(g[0] * S, map.floor(Math.floor(g[0]), Math.floor(g[1])) + 1.6, g[1] * S);
  let sd = 77;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    marks = new ShotMarks(new THREE.Group(), lvl, map, rnd),
    smash = new SmashFx(lvl, -0.55, rnd),
    decor = map.smash ? new Decor(lvl, map, smash, marks) : null,
    sinking = new Sinking(lvl.sinkers ?? [], map.scenery ?? [], marks, () => {}, rnd, -0.55);
  if (decor) marks.lamps = (a, b) => decor.lampOn(a, b);
  falls = new FallsView(scene, lvl, map, { smash, decor, impacts: hush, rnd });
  const rows = map.props.some((p) => p.row) ? new ToppleView(scene, map, { smash, marks, impacts: hush, rnd }) : null;
  if (rows) rows.first = false; // (it goes over now, before our eyes)
  holes = marks.holes;
  w.enemies.length = 0;
  const cmd = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };
  const run = (n, fire) => {
    for (let i = 0; i < n; i++) {
      step(w, { ...cmd, fire: fire && i === 0 });
      for (const e of drainEvents(w)) {
        if (e.type === 'shot_marks') decor?.shot(e, marks.shot(e, eyeAt));
        else if (e.type === 'explode') {
          marks.blast(e, eyeAt);
          decor?.blast(w, e);
        } else if (e.type === 'prop_hurt' || e.type === 'prop_break') {
          const loose = smash.handle(w, e);
          if (loose) holes.drop(loose);
        } else if (e.type === 'thaw') market?.event(e);
      }
      decor?.fly(w);
      market?.update(w, 1 / 60, 0);
      falls.update(w, TIME, 1 / 60);
      rows?.update(w, 1 / 60);
      sinking.update(w);
      smash.update(w, 1 / 60);
      holes.update(1 / 60);
    }
  };
  for (const shot of flag.shoot.split(';')) {
    const [gun, where] = shot.split(':'),
      [x, z, h] = pair(where),
      d = [x * S - eyeAt.x, h - eyeAt.y, z * S - eyeAt.z];
    Object.assign(w.player, {
      x: eyeAt.x,
      z: eyeAt.z,
      y: eyeAt.y - 1.6,
      yaw: Math.atan2(-d[0], -d[2]),
      pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])),
      hp: 100,
    });
    Object.assign(w.player, { weapon: gun, weapons: [gun], ammo: { flare: 9, shell: 9, round: 90, bolt: 9 }, cooldown: 0, switchT: 0, ads: 1 });
    run(shot === flag.shoot.split(';').at(-1) ? Math.round(Number(flag.after ?? 3) * 60) : 70, true);
  }
  for (const [i] of falls.fires) {
    const p = map.props[i];
    fires.push([p.x / S, p.z / S, 0.3, 0.97]);
  }
  scene.updateMatrixWorld(true);
  console.log('broken', w.smash?.gone.length ?? 0, 'holes', holes.next, 'boards in the air', smash.flying.length);
}
// the tower (level 8): --broken=0,3 those bells are broken, --cut=<seconds since he was cut down>
if (map.choir && WORKS[id]?.tower) {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    v = new TowerView(scene, map, lvl, { tex, impacts: hush }),
    idle = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false },
    run = (n) => {
      for (let i = 0; i < n; i++) (step(w, idle), drainEvents(w), v.update(w, 1 / 60));
    };
  Object.assign(w.player, { x: cam.position.x, z: cam.position.z, y: cam.position.y - 1.6, hp: 1e6 });
  run(2);
  for (const i of (flag.broken ?? '').split(',').filter(Boolean)) {
    const e = w.enemies.find((q) => q.id === w.choir.bells[i].id);
    e.state = 'dead';
    e.hp = 0;
  }
  run(150);
  if (flag.cut) {
    w.switchState[map.choir.cut].used = true;
    run(Math.round(flag.cut * 60));
  }
  for (const s of w.sectors) lvl.sectorViews[w.sectors.indexOf(s)].position.y = s.h;
  scene.updateMatrixWorld(true);
}
// --extra=<module>: things that are only being thought about, stood in the level to be looked at (its default export gets { scene, lvl, map, flag, tex })
if (flag.extra) {
  (await import(new URL('file:///' + fs.realpathSync(flag.extra).replaceAll('\\', '/')))).default({ scene, lvl, map, flag, tex });
  scene.updateMatrixWorld(true);
}
const lamps = [];
scene.traverse((o) => o.isPointLight && lamps.push({ p: o.getWorldPosition(new THREE.Vector3()), c: o.color, i: o.intensity * 1.32, d: o.distance }));
for (const l of lvl.lights ?? [])
  if (!lamps.some((q) => q.p.distanceTo(l.position) < 0.01)) lamps.push({ p: l.position.clone(), c: l.color, i: l.intensity * 1.32, d: l.distance });
const wetTex = Object.values(FLOOR_SKINS)
    .filter((f) => f.wet)
    .map((f) => f.tex),
  wetC = wetColours(map.atmosphere?.sky ?? 'dusk'),
  wetSky = new THREE.Color(...wetC.sky),
  wetDeep = new THREE.Color(...wetC.deep);
for (const [x, z] of fires)
  lamps.push({ p: new THREE.Vector3(x * S, map.floor(Math.floor(x), Math.floor(z)) + 0.9, z * S), c: new THREE.Color(0xff8a30), i: 20, d: 14 });

const col = new Float32Array(W * H * 3),
  zb = new Float32Array(W * H).fill(1e9),
  who = new Uint8Array(W * H), // 1 = a creature or a person is seen here: post.js draws those with a lighter line than walls
  people = new Set();
for (const v of bodies.values()) v.root.traverse((o) => o.isMesh && people.add(o));
// the sky: its own painting if it has one, turned to where the eye looks; else the hemisphere
const sky = pngOf(
  fs.existsSync(`assets/baked/sky_${map.atmosphere?.sky ?? map.atmosphere?.look}.png`) ? `sky_${map.atmosphere?.sky ?? map.atmosphere?.look}` : 'sky_dusk',
);
const dir = new THREE.Vector3();
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    dir
      .set(((x + 0.5) / W) * 2 - 1, 1 - ((y + 0.5) / H) * 2, 0.5)
      .unproject(cam)
      .sub(cam.position)
      .normalize();
    const u = fract(Math.atan2(dir.x, -dir.z) / (Math.PI * 2) + 0.5),
      v = Math.min(0.999, Math.max(0, 0.98 - dir.y)),
      i = (Math.floor(v * sky.height) * sky.width + Math.floor(u * sky.width)) * 4;
    const j = (Math.floor(v * sky.height) * sky.width + Math.floor((1 - u) * 0.9999 * sky.width)) * 4,
      sm = seamMix(u);
    for (let k = 0; k < 3; k++) col[(y * W + x) * 3 + k] = (LIN[sky.data[i + k]] * (1 - sm) + LIN[sky.data[j + k]] * sm) * 0.55;
  }
const tanH = Math.tan((FOV * Math.PI) / 360);
function draw(mesh, geom, shade, { clear = false, both = false } = {}) {
  const pos = geom.attributes.position,
    N = geom.attributes.normal,
    U = geom.attributes.uv,
    C = geom.attributes.color,
    idx = geom.index,
    mw = mesh.matrixWorld,
    nm = new THREE.Matrix3().getNormalMatrix(mw),
    n = idx ? idx.count : pos.count;
  const get = (i) => {
    const p = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mw),
      q = N ? new THREE.Vector3().fromBufferAttribute(N, i).applyMatrix3(nm).normalize() : new THREE.Vector3(0, 1, 0),
      c = p.clone().applyMatrix4(cam.matrixWorldInverse);
    return {
      a: [
        p.x,
        p.y,
        p.z,
        q.x,
        q.y,
        q.z,
        U ? U.getX(i) : 0,
        U ? U.getY(i) : 0,
        C ? C.getX(i) : 1,
        C ? C.getY(i) : 1,
        C ? C.getZ(i) : 1,
        C && C.itemSize > 3 ? C.getW(i) : 1,
        geom.extra ? geom.extra[i] : 0,
      ],
      z: -c.z,
      cx: c.x,
      cy: c.y,
    };
  };
  for (let t = 0; t < n; t += 3) {
    let poly = [0, 1, 2].map((k) => get(idx ? idx.getX(t + k) : t + k));
    if (poly.every((q) => q.z < NEAR)) continue;
    if (poly.some((q) => q.z < NEAR)) {
      const r = [];
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length];
        if (p.z >= NEAR) r.push(p);
        if (p.z >= NEAR !== q.z >= NEAR) {
          const k = (NEAR - p.z) / (q.z - p.z);
          r.push({ a: p.a.map((v, j) => v + (q.a[j] - v) * k), z: NEAR, cx: p.cx + (q.cx - p.cx) * k, cy: p.cy + (q.cy - p.cy) * k });
        }
      });
      poly = r;
    }
    const s = poly.map((q) => ({ x: (0.5 + (0.5 * q.cx) / (q.z * tanH * (W / H))) * W, y: (0.5 - (0.5 * q.cy) / (q.z * tanH)) * H, w: 1 / q.z, a: q.a }));
    for (let f = 1; f + 1 < s.length; f++) {
      const [A, B, D] = [s[0], s[f], s[f + 1]],
        area = (B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y);
      if (!area || (!both && area > 0)) continue;
      const x0 = Math.max(0, Math.floor(Math.min(A.x, B.x, D.x))),
        x1 = Math.min(W - 1, Math.ceil(Math.max(A.x, B.x, D.x))),
        y0 = Math.max(0, Math.floor(Math.min(A.y, B.y, D.y))),
        y1 = Math.min(H - 1, Math.ceil(Math.max(A.y, B.y, D.y)));
      const at = new Float64Array(13);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5,
            py = y + 0.5,
            a = ((B.x - px) * (D.y - py) - (D.x - px) * (B.y - py)) / area,
            b = ((D.x - px) * (A.y - py) - (A.x - px) * (D.y - py)) / area,
            c = 1 - a - b;
          if (a < 0 || b < 0 || c < 0) continue;
          const w = a * A.w + b * B.w + c * D.w,
            z = 1 / w,
            o = y * W + x;
          if (z > zb[o] + (clear ? 0.004 * z : 0)) continue;
          for (let k = 0; k < 13; k++) at[k] = (a * A.w * A.a[k] + b * B.w * B.a[k] + c * D.w * D.a[k]) / w;
          const r = shade(at, z);
          if (!r) continue;
          const al = r[3] ?? 1;
          for (let k = 0; k < 3; k++) col[o * 3 + k] = r[4] ? col[o * 3 + k] + r[k] * al : col[o * 3 + k] * (1 - al) + r[k] * al;
          if (!clear) {
            zb[o] = z;
            who[o] = people.has(mesh) ? 1 : 0;
          }
        }
    }
  }
}
const eye = cam.position,
  facing = (a) => {
    const x = eye.x - a[0],
      y = eye.y - a[1],
      z = eye.z - a[2];
    return (a[3] * x + a[4] * y + a[5] * z) / (Math.hypot(x, y, z) * (Math.hypot(a[3], a[4], a[5]) || 1));
  };
if (map.wings) {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    on = (flag.power ?? '').split(',').filter(Boolean),
    v = new SignalView(scene, map, WORKS[id], lvl);
  v.her.root.traverse((o) => o.isMesh && people.add(o)); // (she wears a person's ink)
  w.tick = 6000;
  w.player.x = cam.position.x;
  w.wings =
    !on.length && !flag.live ? undefined : { on: Object.fromEntries(on.filter((q) => q !== 'bell').map((q) => [q, 0])), ...(flag.live ? { live: 5950 } : {}) };
  if (on.includes('bell')) w.switchState['fuse-bell'].used = true;
  for (const q of on) if (map.wings.by[q]) w.switchState[map.wings.by[q]].used = true;
  v.update(w, 0.3);
  for (const [sw, r] of lvl.switchViews) for (let i = 0; i < 40; i++) r.turn?.(!!w.switchState[sw].used, 0.05);
  scene.updateMatrixWorld(true);
  for (const l of lvl.lights)
    if (l.userData.live && l.userData.base > 0)
      lamps.push({ p: l.getWorldPosition(new THREE.Vector3()), c: l.color, i: l.userData.base * 1.32, d: l.distance });
}
lvl.swing?.update(TIME, Number(flag.toll ?? 99));
lvl.works?.update(TIME);
const F = lvl.field?.F,
  sunRay = F && tracer(buildTree(gather(scene, { skip: (o) => o.userData.swing || o.isInstancedMesh }).P)),
  shadeAt = (p, n) => sunRay(p[0] + n[0] * 0.05, p[1] + n[1] * 0.05, p[2] + n[2] * 0.05, SUN.x, SUN.y, SUN.z, 300, true) >= 0;
/** the baked light's twin (lightfield.js): { L the light over pi, e its brightness, or null where the picture does not reach } */
const baked = (a, m) => {
  if (!F || !m.userData.field) return null;
  const p = [a[0], a[1], a[2]],
    q = Math.hypot(a[3], a[4], a[5]) || 1,
    n = [a[3] / q, a[4] / q, a[5] / q];
  if (m.side === THREE.DoubleSide && facing(a) < 0) for (let k = 0; k < 3; k++) n[k] = -n[k];
  const e = fieldAt(F, p, n, m.customProgramCacheKey().endsWith('-floor'));
  if (!e) return null;
  const s = swingAt(lvl.swing?.lamps ?? [], p, n);
  for (let k = 0; k < 3; k++) e[k] += s[k] + AIR.least[k];
  const lum = e[0] * 0.299 + e[1] * 0.587 + e[2] * 0.114,
    d = Math.max(0, n[0] * SUN.x + n[1] * SUN.y + n[2] * SUN.z) * sun.intensity * AIR.sun * (sunMap(p, n) ? 0.22 : 1);
  return { L: e.map((v, k) => (v + sun.color['rgb'[k]] * d) / Math.PI), keep: KEEP.dark + (KEEP.lit - KEEP.dark) * smooth(KEEP.from, KEEP.to, lum) };
};
const sunMap = (p, n) => n[0] * SUN.x + n[1] * SUN.y + n[2] * SUN.z > 0 && shadeAt(p, n);
const lit = (a, m) => {
  const up = 0.5 + 0.5 * a[4],
    d = Math.max(0, a[3] * SUN.x + a[4] * SUN.y + a[5] * SUN.z) * sun.intensity,
    r = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const q = 'rgb'[k];
    r[k] = (hemiS[q] * up + hemiG[q] * (1 - up)) * hk + sun.color[q] * d;
  }
  for (const l of lamps) {
    const x = l.p.x - a[0],
      y = l.p.y - a[1],
      z = l.p.z - a[2],
      D = Math.hypot(x, y, z);
    if (l.d && D > l.d) continue;
    const nd = Math.max(0, (a[3] * x + a[4] * y + a[5] * z) / D),
      f = (l.i * nd * Math.max(0, 1 - (D / (l.d || 99)) ** 4) ** 2) / Math.max(D * D, 0.01);
    for (let k = 0; k < 3; k++) r[k] += l.c['rgb'[k]] * f * 0.35;
  }
  return r.map((v, k) => v / Math.PI + (m.emissive ? 0 : 0) * k);
};
// the map's fog, then the haze of the last pass (which takes everything, a lamp too)
const fogC = new THREE.Color(map.atmosphere?.fog ?? '#2a2244'),
  dens = map.atmosphere?.fogDensity ?? 0,
  haze = hazeFor(look, map.atmosphere, ['floor', 'door', 'secret'].includes(map.kind(Math.floor(eye.x / S), Math.floor(eye.z / S))), map.hasVoid);
const foggy = (m, f) => (a, z) => {
  const r = f(a, z);
  if (!r) return r;
  const k = m.fog === false ? 0 : 1 - Math.exp(-dens * dens * z * z),
    h = hazeAt(z, a[1], haze);
  return r.map((q, i) => (i > 2 ? q : (q * (1 - k) + fogC['rgb'[i]] * k) * (1 - h) + fogC['rgb'[i]] * h));
};
const solids = [],
  clears = [];
scene.traverse((o) => {
  if (!o.isMesh) return;
  for (let p = o; p; p = p.parent) if (!p.visible) return;
  if (o.isInstancedMesh) {
    // each copy on its own
    for (let i = 0; i < o.count; i++) {
      const c = new THREE.Mesh(o.geometry, o.instanceColor ? o.material.clone() : o.material);
      o.getMatrixAt(i, c.matrixWorld);
      if (o.instanceColor) (o.getColorAt(i, c.material.color), c.material.color.multiply(o.material.color));
      (c.material.transparent ? clears : solids).push(c);
    }
    return;
  }
  (o.material.transparent ? clears : solids).push(o);
});
clears.sort((a, b) => a.renderOrder - b.renderOrder);
for (const o of solids) {
  const m = o.material,
    t = m.map?.name || (m.map && Object.keys(tex).find((k) => tex[k].source === m.map.source)),
    png = t && pngOf(t),
    rep = m.map?.repeat ?? { x: 1, y: 1 },
    sea = m.customProgramCacheKey?.() === 'sea',
    wet = m.userData.surface === 'floor' && !m.userData.dry && wetTex.includes(t);
  draw(
    o,
    o.geometry,
    foggy(m, (a) => {
      let c = [m.color?.r ?? 1, m.color?.g ?? 1, m.color?.b ?? 1],
        crest = 0;
      if (sea && flag.toll) {
        // the bell's rings on the water (bellring.js RIPPLE_FRAG)
        const b = map.targets[0],
          ox = a[0] - (b.x ?? (b.at[0] + 0.5) * S),
          oz = a[2] - (b.z ?? (b.at[1] + 0.5) * S),
          d = Math.hypot(ox, oz) || 0.1,
          since = Number(flag.toll),
          g = d - (RING.start + since * RING.speed) * SHIVER.lag,
          k = shiverAt(since)[1] * (g < 0 ? Math.exp(g / 26) * smooth(0, 1.5, -g) : 0) * (1 - smooth(50, 95, d)),
          wv = Math.sin(g * SHIVER.wave) + 0.4 * Math.sin(g * 5.3 + 1.7);
        a[6] += (ox / d) * wv * k * SHIVER.water;
        a[7] += (oz / d) * wv * k * SHIVER.water;
        crest = smooth(0.55, 1.3, wv) * k * SHIVER.crest;
      }
      if (png) {
        const i = (Math.floor((1 - high(m.map, a[7] * rep.y)) * 0.9999 * png.height) * png.width + Math.floor(fract(a[6] * rep.x) * png.width)) * 4;
        c = c.map((v, k) => v * LIN[png.data[i + k]]);
      }
      if (m.alphaTest && m.map?.isDataTexture) {
        // a cloth with holes in it, made in code (the nets of the fish market)
        const { data, width: n } = m.map.image,
          i = (Math.floor(fract(a[7]) * n) * n + Math.floor(fract(a[6]) * n)) * 4;
        if (data[i + 3] < 255 * m.alphaTest) return null;
        c = c.map((v, k) => v * (data[i + k] / 255) ** 2.2);
      }
      if (m.vertexColors) c = c.map((v, k) => v * a[8 + k]);
      if (m.isMeshBasicMaterial) return c.map((v, k) => (v + [0.42, 0.75, 0.72][k] * crest) * 0.5);
      let pud = 0;
      if (m.userData.surface === 'floor') {
        const k = 0.8 + 0.33 * (noise(a[0] * 0.19, a[2] * 0.19) * 0.65 + noise(a[0] * 0.55 + 17, a[2] * 0.55 + 17) * 0.35);
        c = c.map((v) => v * k);
      }
      if (wet) {
        const n = noise(a[0] * WET.f + 5, a[2] * WET.f + 5) * 0.72 + noise(a[0] * WET.f * 4.3 + 31, a[2] * WET.f * 4.3 + 31) * 0.28;
        pud = smooth(WET.from, WET.to, n);
        const sh = smooth(WET.from - WET.shore, WET.from, n) * (1 - pud);
        c = c.map((v) => v * (1 - pud * (1 - WET.dark)) * (1 - sh * 0.4));
      }
      const B = baked(a, m);
      if (B && png) {
        // the paint calms to its broad colour where it is dark
        const i = (Math.floor((1 - high(m.map, a[7] * rep.y)) * 0.9999 * png.height) * png.width + Math.floor(fract(a[6] * rep.x) * png.width)) * 4,
          mean = meanOf(t);
        c = c.map((v, k) => (v * (mean[k] * (1 - B.keep) + LIN[png.data[i + k]] * B.keep + 0.004)) / (LIN[png.data[i + k]] + 0.004));
      }
      const L = B ? B.L : lit(a, m),
        e = m.emissive;
      let r = c.map((v, k) => v * L[k] + (e ? e['rgb'[k]] : 0));
      if (pud) {
        const low = (1 - Math.abs(facing(a))) ** WET.pow,
          br = 0.7 + 0.3 * (noise(a[0] * 1.3 + a[2] * 0.4, a[2] * 5) > 0.42 ? 1 : 0),
          k = pud * (WET.glass + (WET.sky - WET.glass) * low),
          tu = smooth(WET.turn[0], WET.turn[1], low);
        r = r.map((v, i) => v * (1 - k) + (wetDeep['rgb'[i]] * (1 - tu) + wetSky['rgb'[i]] * br * tu) * k);
      }
      return r;
    }),
    { both: m.side === THREE.DoubleSide },
  );
}
// the ink, from the depth of what is solid
const ink = new Float32Array(W * H),
  ringed = new Float32Array(W * H),
  gaps = new Float32Array(W * H);
for (let y = 1; y < H - 1; y++)
  for (let x = 1; x < W - 1; x++) {
    const o = y * W + x,
      c = 1 / zb[o],
      e = Math.max(Math.abs(1 / zb[o - 1] + 1 / zb[o + 1] - 2 * c), Math.abs(1 / zb[o - W] + 1 / zb[o + W] - 2 * c));
    if (who[o] || who[o - 1] || who[o + 1] || who[o - W] || who[o + W]) {
      const sum = Math.abs(1 / zb[o - 1] + 1 / zb[o + 1] - 2 * c) + Math.abs(1 / zb[o - W] + 1 / zb[o + W] - 2 * c);
      ink[o] = smooth(0.1, 0.3, sum / c) * 0.94; // (post.js, `ent`)
      continue;
    }
    // post.js, the level's own ink: a step in depth, or a corner where the two planes really turn (creases.js)
    const [l, r, u, d] = [o - 1, o + 1, o - W, o + W].map((k) => 1 / zb[k]),
      step = (Math.abs(l + r - 2 * c) + Math.abs(u + d - 2 * c)) / c,
      half = [(Math.tan((FOV * Math.PI) / 360) * W) / H, Math.tan((FOV * Math.PI) / 360)],
      at = [(((x + 0.5) / W) * 2 - 1) * half[0], (1 - ((y + 0.5) / H) * 2) * half[1]],
      corner = smooth((0.0007 * 480) / W, (0.0014 * 480) / W, e) * turnInk(c, l, r, u, d, at, [(2 * half[0]) / W, (2 * half[1]) / H]);
    ink[o] = flag.ink === '0' ? 0 : Math.max(smooth(0.06, 0.22, step), corner) * 0.85;
  }
for (const o of clears) {
  const m = o.material;
  if (m.isShaderMaterial && m.uniforms?.uColor && !m.uniforms.uOpacity) {
    const c = m.uniforms.uColor.value;
    draw(
      o,
      o.geometry,
      (a) => {
        const k = Math.max(0, facing(a));
        return [c.r, c.g, c.b, k ** 4 * 0.1 + k ** 26 * 0.34, 1];
      },
      { clear: true },
    );
  } else if (m.isMeshBasicMaterial && m.map?.isDataTexture) {
    draw(o, o.geometry, (a) => [0, 0, 0, Math.min(1, Math.max(0, 1 - Math.hypot(a[6] - 0.5, a[7] - 0.5) * 2) * 2.2) * m.opacity], { clear: true, both: true });
  } else if (m.isMeshBasicMaterial && m.vertexColors)
    draw(o, o.geometry, (a) => [a[8] * m.color.r, a[9] * m.color.g, a[10] * m.color.b, a[11] * m.opacity, m.blending === THREE.AdditiveBlending ? 1 : 0], {
      clear: true,
      both: true,
    });
  else if (m.isMeshBasicMaterial) {
    // still water, a flat shape
    const t = m.map && Object.keys(tex).find((k) => tex[k].source === m.map.source),
      png = t && pngOf(t);
    draw(
      o,
      o.geometry,
      (a) => {
        const i = png ? (Math.floor((1 - fract(a[7])) * 0.9999 * png.height) * png.width + Math.floor(fract(a[6]) * png.width)) * 4 : 0;
        return [m.color.r, m.color.g, m.color.b]
          .map((v, k) => 0.5 * v * (png ? LIN[png.data[i + k]] : 1))
          .concat(m.opacity, m.blending === THREE.AdditiveBlending ? 1 : 0);
      },
      { clear: true, both: true },
    );
  }
}
if (holes)
  draw(
    holes.mesh,
    holes.geometry,
    foggy(holes.material, (a) => {
      const B = baked(a, holes.material),
        L = B ? B.L : lit(a, holes.material);
      return [a[8] * L[0], a[9] * L[1], a[10] * L[2]];
    }),
    { clear: true, both: true },
  );
// the bell's ring (bellring.js), --toll=seconds since it rang
if (flag.toll) {
  const R = ringAt(Number(flag.toll)),
    b = map.targets?.bell ?? map.targets?.[0] ?? {},
    bx = b.x ?? (b.at?.[0] ?? 30) * S,
    bz = b.z ?? (b.at?.[1] ?? 0) * S,
    v = new THREE.Vector3();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = y * W + x;
      if (zb[o] > 1e8) continue;
      v.set(((x + 0.5) / W) * 2 - 1, 1 - ((y + 0.5) / H) * 2, 0.5).applyMatrix4(cam.projectionMatrixInverse);
      v.multiplyScalar(zb[o] / -v.z).applyMatrix4(cam.matrixWorld);
      const g = Math.hypot(v.x - bx, v.y - 19, v.z - bz) - R.r,
        k = R.k * RING.power * smooth(RING.far[1], RING.far[0], 1 / zb[o]);
      gaps[o] = g;
      ringed[o] = k;
    }
}
for (const [fx, fz, r, dy = 0] of fires) {
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pal = FIRE.hot.map((h) => new THREE.Color(h)).map((c) => [c.r, c.g, c.b]),
    y = map.floor(Math.floor(fx), Math.floor(fz)) + 0.03 + dy,
    bed = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2));
  bed.position.set(fx * S, y, fz * S);
  bed.scale.setScalar(r * 1.12);
  bed.updateMatrixWorld(true);
  draw(
    bed,
    bed.geometry,
    (a) => {
      const px = (a[0] - fx * S) / (r * 1.12),
        pz = (a[2] - fz * S) / (r * 1.12),
        q = Math.hypot(px, pz),
        n = noise(px * 4 + 3, pz * 4 + 3),
        mm = noise(px * 9 + TIME * 0.35, pz * 9 + 7),
        edge = 0.7 + 0.3 * n;
      if (q > edge) return null;
      const k = (1 - smooth(0, 0.16, Math.abs(mm - 0.5))) * (1 - smooth(0.35, 1, q / edge)) * (0.75 + 0.25 * Math.sin(TIME * 5 + n * 12)),
        c = k > 0.55 ? pal[2] : k > 0.25 ? pal[1] : k > 0.1 ? pal[0] : [0.012, 0.009, 0.012];
      return [...c, (1 - smooth(0.72, 1, q / edge)) * 0.86];
    },
    { clear: true, both: true },
  );
  const g = fireGeometry(r, rnd),
    P = g.attributes.position,
    F = g.attributes.aF,
    T = g.attributes.aT;
  g.extra = [];
  const kinds = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    let [x, yy, z] = [P.getX(i), P.getY(i), P.getZ(i)],
      t = T.getX(i);
    const sd = F.getZ(i),
      kd = F.getW(i);
    if (kd < 1.5) {
      yy *= 0.78 + 0.22 * Math.sin(TIME * 6.1 + sd * 5) * Math.sin(TIME * 3.7 + sd * 2.3);
      x += Math.sin(TIME * 4.6 + sd * 3 + t * 3.2) * 0.17 * t * t;
      z += Math.cos(TIME * 3.9 + sd * 1.7 + t * 2.8) * 0.17 * t * t;
    } else {
      const l = fract(TIME * 0.6 + sd);
      t = l;
      x = x * (1 - l) + Math.sin(sd * 9 + l * 7) * 0.16;
      yy = yy * (1 - l) + 0.25 + l * 1.6;
      z = z * (1 - l) + Math.cos(sd * 7 + l * 6) * 0.16;
    }
    P.setXYZ(i, x + F.getX(i), yy, z + F.getY(i));
    kinds.set([t, kd, sd], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(kinds, 3));
  const fm = new THREE.Mesh(g);
  fm.position.set(fx * S, y, fz * S);
  fm.updateMatrixWorld(true);
  draw(
    fm,
    g,
    (a) => {
      if (a[9] > 1.5) return [...pal[2], 1];
      const n = noise((a[0] - fx * S + a[2] - fz * S) * 7 + a[10] * 13, (a[1] - y) * 5 - TIME * 3.4),
        h = fireHeat(a[8], Math.abs(facing(a)), n, a[9] > 0.5);
      if (h < FIRE.cut) return null;
      return [...(h < FIRE.bands[0] ? pal[0] : h < FIRE.bands[1] ? pal[1] : h < FIRE.bands[2] ? pal[2] : pal[3]), 0.94];
    },
    { clear: true },
  );
}
const img = new PNG({ width: W, height: H });
for (let o = 0; o < W * H; o++) {
  let c = [0, 1, 2].map((k) => Math.min(1, shoulder(col[o * 3 + k] * 2.2 * (look.exposure ?? 1)) ** (1 / 2.2)));
  const L = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114,
    q = Math.round(L * 10 + (hash(o % W, Math.floor(o / W)) - 0.5) * 0.35) / 10;
  c = c.map((v) => Math.min(1, v * (q / Math.max(L, 0.02))) * (1 - ink[o]) + 0.04 * ink[o]);
  if (ringed[o] > 0) c = ringPaint(c, gaps[o], ink[o], 0.25 + 0.5 * hash((o % W) >> 1, Math.floor(o / W) >> 1), ringed[o]);
  for (let k = 0; k < 3; k++) img.data[o * 4 + k] = Math.min(1, c[k]) * 255;
  img.data[o * 4 + 3] = 255;
}
fs.writeFileSync(out, PNG.sync.write(img));
console.log('wrote', out);
