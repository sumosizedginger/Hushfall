// LOOK POLISH 2 to 9 (2026-10-26): what the world pass promises, held in node. The surface treatment (surface.js), the architecture the grid never
// drew (trims.js), the creature ink and rim
// (entityflag.js + post.js), the place's light and colour (view.js POLISH_LIGHT, post.js GRADE_K), the materials and plates
// (tools/baker/recipes_polish2.js, recipes_plates.js). How it LOOKS is judged on
// real-game stills (tools/dev/polish-shots.mjs); these hold the contracts: drawn only, never more than a hand's width proud of a wall, never in front
// of a door, a lever, a secret or an exit.
import { HATCH } from '../src/render/deadletters.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { SURFACE, surfaceGLSL, patchSurface } from '../src/render/surface.js';
import { TRIMS, buildTrims } from '../src/render/trims.js';
import { markEntity, patchEntityFragment, PEACE_ALPHA, RIM, FAR } from '../src/render/entityflag.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { loadMapFile } from '../src/engine/harness.js';
import { gateAt } from '../src/render/passage.js';
import { ROOT, flatSource } from './helpers.js';

const texProxy = () => new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.Texture()) });
const MAPS = fs
  .readdirSync(path.join(ROOT, 'maps'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5));

test('surface: the shader reads the numbers of SURFACE, in world space, with a foot only on walls and trims; a material keeps its own patch and gets its own program', () => {
  const wall = surfaceGLSL('wall', 2),
    floor = surfaceGLSL('floor', 2);
  assert.match(wall, /vec2\(sw\.x \+ sw\.z, sw\.y\)/);
  assert.match(floor, /sp = sw\.xz/);
  assert.ok(wall.includes(String(SURFACE.macro[0])) && wall.includes(String(SURFACE.macro[1])), 'the macro range');
  assert.ok(wall.includes('vMapUv.y * 2.0') && !floor.includes('vMapUv'), "the foot is counted from a wall's own floor, and only on walls");
  const m = new THREE.MeshLambertMaterial();
  let prev = 0;
  m.onBeforeCompile = () => {
    prev++;
  };
  m.customProgramCacheKey = () => 'mine';
  patchSurface(m, 'ceil', 2);
  const sh = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>' };
  m.onBeforeCompile(sh, null);
  assert.equal(prev, 1, 'the earlier patch still runs');
  assert.match(sh.vertexShader, /vSurfW = \(modelMatrix/);
  assert.match(sh.fragmentShader, /float sNoise/);
  assert.equal(m.customProgramCacheKey(), 'mine|surface-ceil-2');
  assert.throws(() => patchSurface(new THREE.MeshLambertMaterial(), 'sky'));
});

test('surface (G1): floors and ceilings sample their paint with a mip bias that grows with view distance; walls, risers and trims do not', () => {
  const { near, far, bias } = SURFACE.calm;
  assert.ok(near > 0 && far > near && bias > 0, 'the calm numbers');
  const frag = (kind) => {
    const m = patchSurface(new THREE.MeshLambertMaterial(), kind, 2),
      sh = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>' };
    m.onBeforeCompile(sh, null);
    return sh.fragmentShader;
  };
  for (const k of ['floor', 'ceil']) {
    const f = frag(k);
    assert.ok(f.includes('texture2D(map, vMapUv, sCalm)') && f.includes('length(vViewPosition)'), k + ' has the bias term');
    assert.ok(!f.includes('#include <map_fragment>'), k + ' replaces the plain sample');
    assert.ok(f.includes(String(bias)) && f.includes((far - near).toFixed(1)), k + ' reads SURFACE.calm');
  }
  for (const k of ['wall', 'riser', 'trim']) {
    const f = frag(k);
    assert.ok(!f.includes('sCalm') && f.includes('#include <map_fragment>'), k + ' keeps the plain sample');
  }
});

test('surface (A8): a wall taller than band.min is drawn in three courses read from its sTop attribute; only walls get them, and the level carries the height', () => {
  const B = SURFACE.band;
  assert.ok(
    B.min >= 3 && B.base > 0 && B.cap > 0 && B.base + B.cap < B.min && B.baseF + B.capF < 0.5,
    'the courses fit inside a banded wall, and scale with a tall one',
  );
  assert.ok(B.baseK < 1 && B.capK > 1 && B.lineK < 1, 'a darker base, a lighter cap, dark lines');
  const sh = (kind) => {
    const m = patchSurface(new THREE.MeshLambertMaterial(), kind, 2),
      s = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>' };
    m.onBeforeCompile(s, null);
    return s;
  };
  const w = sh('wall');
  assert.match(w.vertexShader, /attribute float sTop;/);
  assert.match(w.vertexShader, /vSTop = sTop;/);
  assert.match(w.fragmentShader, /varying float vSTop;/);
  assert.ok(w.fragmentShader.includes('vSTop > ' + String(B.min)), 'only tall walls');
  for (const n of [B.base, B.cap, B.baseF, B.capF, B.baseK, B.capK, B.lineK, B.line]) assert.ok(w.fragmentShader.includes(String(n)), 'reads ' + n);
  for (const k of ['floor', 'ceil', 'riser', 'trim']) {
    const s = sh(k);
    assert.ok(!s.vertexShader.includes('sTop') && !s.fragmentShader.includes('vSTop'), k + ' has no courses');
  }
  // the level: wall geometry carries each face's height above its own floor; the tallest walls are banded, the low ones are not
  const map = loadMapFile(path.join(ROOT, 'maps', 'C1E2M06.json')),
    lvl = buildLevel(map, texProxy());
  let hi = 0,
    lo = Infinity;
  lvl.group.traverse((o) => {
    if (!o.isMesh || o.material.userData?.surface !== 'wall') return;
    const a = o.geometry.getAttribute('sTop');
    assert.ok(a && a.count === o.geometry.getAttribute('position').count, 'every wall vertex has its height');
    for (let i = 0; i < a.count; i++) if (a.getX(i) > 0) ((hi = Math.max(hi, a.getX(i))), (lo = Math.min(lo, a.getX(i))));
  });
  assert.ok(hi > B.min, 'Pump Cathedral has walls tall enough to band: ' + hi);
  assert.ok(lo < B.min, 'and lower ones that are not: ' + lo);
});

/** PT-080: drawn-only pieces wholly this far above their floor are out of every body's reach (the player is under 2 m tall) */
const HEADROOM = 2.6;

test("trims: on every shipped map they build, every piece stands within a hand's width of something solid, and every map with roofed rooms gets its skirting and cornices", () => {
  const maxProud = Math.max(
    TRIMS.skirt.d,
    TRIMS.cornice.d,
    TRIMS.plinth.d,
    TRIMS.coping.d,
    TRIMS.pilaster.d,
    TRIMS.pilaster.base.d,
    TRIMS.pilaster.cap.d,
    TRIMS.jamb.d,
    TRIMS.doorLamp.d + TRIMS.jamb.d * 0.5,
  );
  assert.ok(maxProud <= 0.25, 'nothing stands more than 25 cm proud (a body keeps further than that from a wall)');
  let roofedMaps = 0;
  for (const id of MAPS) {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
      S = map.cell,
      tex = texProxy(),
      { meshes, stats } = buildTrims(map, { tex: (n) => tex[n], wallTex: () => tex.w });
    const solid = (cx, cz) => {
      const k = map.kind(cx, cz);
      return k === 'wall' || k === 'door' || k === 'secret' || map.secrets.some((s) => s.panel?.[0] === cx && s.panel[1] === cz);
    };
    const distSolid = (x, z) => {
      let best = Infinity;
      const cx = Math.floor(x / S),
        cz = Math.floor(z / S);
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx,
            nz = cz + dz;
          if (!solid(nx, nz)) continue;
          const ex = Math.max(nx * S - x, 0, x - (nx + 1) * S),
            ez = Math.max(nz * S - z, 0, z - (nz + 1) * S);
          best = Math.min(best, Math.hypot(ex, ez));
        }
      return best;
    };
    for (const m of meshes) {
      const p = m.geometry.attributes.position.array;
      for (const v of p) assert.ok(Number.isFinite(v), id + ': a finite trim');
      if (m.userData.trimGlow) continue;
      const overhead =
        m.userData.trim === 'dressing' &&
        (() => {
          let lo = Infinity;
          for (let i = 1; i < p.length; i += 3) lo = Math.min(lo, p[i] - map.floor(Math.floor(p[i - 1] / S), Math.floor(p[i + 1] / S)));
          return lo >= HEADROOM;
        })(); // PT-080: a hanging lamp is mid-room but wholly above any head (it can never be walked into)
      if (overhead) continue;
      for (let i = 0; i < p.length; i += 3)
        assert.ok(
          distSolid(p[i], p[i + 2]) <= maxProud + 1e-4,
          `${id}: a ${m.userData.trim} vertex at ${p[i].toFixed(2)}, ${p[i + 2].toFixed(2)} stands ${distSolid(p[i], p[i + 2]).toFixed(2)} m from anything solid`,
        );
    }
    if (stats.skirt > 0) {
      roofedMaps++;
      assert.ok(stats.cornice > 0, id + ': a roofed map has cornices');
    }
  }
  assert.ok(roofedMaps >= 50, roofedMaps + ' maps have roofed rooms with skirting');
});

test('trims: no skirting stands out into the opening of a secret panel once the panel is up ("they are sticking out from the walls")', () => {
  let doors = 0;
  for (const id of MAPS) {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
      S = map.cell,
      tex = texProxy(),
      { meshes, own } = buildTrims(map, { tex: (n) => tex[n], wallTex: () => tex.w });
    for (const s of map.secrets) {
      if (!s.panel || s.open === 'shoot' || HATCH[s.look]) continue;
      const [x0, z0] = s.panel.map((c) => c * S),
        y = map.floor(...s.panel);
      if (own.has(s.panel.join(','))) doors++;
      for (const m of meshes) {
        if (m.userData.trimGlow || m.userData.trim === 'dressing') continue;
        const p = m.geometry.attributes.position.array;
        for (let i = 0; i < p.length; i += 3) {
          if (p[i + 1] > y + 1 || p[i + 1] < y - 0.1) continue;
          const [x, z] = [p[i] - x0, p[i + 2] - z0],
            inside = (a, b) => a > TRIMS.skirt.d + 0.03 && a < S - TRIMS.skirt.d - 0.03 && b > -0.09 && b < S + 0.09;
          assert.ok(!inside(x, z) && !inside(z, x), `${id} ${s.id}: ${m.userData.trim} at ${x.toFixed(2)}, ${z.toFixed(2)} of the opening`);
        }
      }
    }
  }
  assert.ok(doors > 5, doors + ' panels carry the skirting beside their door');
});

test("trims: pilasters keep clear of doors, levers, secret panels and exits; every door gets its frame and lamp on each open side; a locked door's lamp is its key's colour", () => {
  for (const id of ['C1E1M02', 'C1E1M04', 'C1E1M07', 'C2M17']) {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
      S = map.cell,
      tex = texProxy(),
      { meshes, stats } = buildTrims(map, { tex: (n) => tex[n], wallTex: () => tex.w });
    const busy = [
      ...[...map.doors.values()].map((d) => [(d.cx + 0.5) * S, (d.cz + 0.5) * S]),
      ...map.secrets.map((s) => [(s.panel[0] + 0.5) * S, (s.panel[1] + 0.5) * S]),
      ...map.switches.map((s) => [s.px, s.pz]),
      ...map.exits.map((e) => [e.x, e.z]),
    ];
    for (const m of meshes.filter((q) => q.userData.trim === 'pilaster')) {
      const p = m.geometry.attributes.position.array;
      for (let i = 0; i < p.length; i += 3)
        for (const [bx, bz] of busy)
          assert.ok(
            Math.hypot(p[i] - bx, p[i + 2] - bz) > TRIMS.pilaster.clear,
            `${id}: a pilaster ${Math.hypot(p[i] - bx, p[i + 2] - bz).toFixed(2)} m from a door, lever, secret or exit`,
          );
    }
    const doors = [...map.doors.values()].filter((d) => !d.closet);
    if (doors.length) assert.ok(stats.doors >= doors.length, `${id}: ${stats.doors} framed sides for ${doors.length} doors`);
    if (doors.some((d) => d.key))
      assert.ok(
        meshes.some(
          (m) => m.userData.trim === 'lamp' && m.material.color.getHex() !== new THREE.Color(TRIMS.doorLamp.open).multiplyScalar(TRIMS.doorLamp.k).getHex(),
        ),
        id + ': a keyed door has a lamp of another colour',
      );
    assert.ok(stats.pilasters > 0 || id === 'C1E1M07', id + ' has pilasters');
  }
});

test("the level: every surface material has the treatment, ceilings wear their own boards when baked, the trims are in the level group and the sim's map is untouched", () => {
  const file = path.join(ROOT, 'maps', 'C1E1M02.json'),
    before = fs.readFileSync(file, 'utf8'),
    map = loadMapFile(file),
    tex = texProxy(),
    lvl = buildLevel(map, tex);
  const kinds = new Set();
  let trims = 0;
  lvl.group.traverse((o) => {
    if (o.isMesh && o.material.userData?.surface) kinds.add(o.material.userData.surface);
    if (o.userData.trim) trims++;
  });
  for (const k of ['wall', 'floor', 'ceil', 'riser', 'trim']) assert.ok(kinds.has(k), 'a ' + k + ' surface');
  assert.ok(trims >= 3, trims + ' trim meshes');
  assert.ok(lvl.trims.skirt > 0 && lvl.trims.cornice > 0);
  const ceilMaps = new Set();
  lvl.group.traverse((o) => {
    if (o.isMesh && o.material.userData?.surface === 'ceil') ceilMaps.add(o.material.map);
  });
  // the customs house is timber (ceiling_a) with an iron annexe: each family wears its own ceiling (ceilings.js, 2026-11-18)
  assert.ok(ceilMaps.has(tex.ceiling_a), 'its timber rooms wear ceiling_a');
  assert.ok(ceilMaps.has(tex.wall_iron_a), 'its iron rooms wear iron plate');
  assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('creatures: hostile ones write alpha 0, peaceful ones PEACE_ALPHA; a lit material gets the shared rim; post.js inks a hostile outline red and keeps a peaceful one black', () => {
  const g = new THREE.Group(),
    a = new THREE.MeshLambertMaterial(),
    b = new THREE.MeshLambertMaterial();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), a));
  const h = new THREE.Group();
  h.add(new THREE.Mesh(new THREE.BoxGeometry(), b));
  markEntity(g);
  markEntity(h, { hostile: false });
  const lam = () => ({
    uniforms: {},
    fragmentShader: THREE.ShaderLib.lambert.fragmentShader /* the real one: a stand-in hid that the rim never ran */,
  });
  const sa = lam(),
    sb = lam();
  a.onBeforeCompile(sa, null);
  b.onBeforeCompile(sb, null);
  assert.match(sa.fragmentShader, /gl_FragColor\.a = 0\.0;/);
  assert.match(sb.fragmentShader, new RegExp('gl_FragColor\\.a = ' + PEACE_ALPHA.toFixed(2)));
  assert.ok(sa.fragmentShader.includes('ENTITY_RIM') && sa.uniforms.uRimColor === RIM.color && sa.uniforms.uRimK === RIM.k, 'the rim and its shared uniforms');
  const basic = { uniforms: {}, fragmentShader: '#include <common>\n#include <opaque_fragment>' };
  patchEntityFragment(basic, { rim: true });
  assert.ok(!basic.fragmentShader.includes('ENTITY_RIM'), 'an unlit (basic) material gets no rim');
  const post = fs.readFileSync(path.join(ROOT, 'src/render/post.js'), 'utf8');
  assert.match(post, /float hostile = \(1\.0 - step\(0\.15, aMin\)\)/);
  assert.ok(PEACE_ALPHA > 0.15 && PEACE_ALPHA < 0.5, 'peaceful pixels are entities (under 0.5) but not hostile (over 0.15)');
  assert.match(post, /mix\(vec3\(0\.035, 0\.04, 0\.06\), uHostile, hostile\)/);
  assert.match(post, /uHostile: \{ value: new THREE\.Vector3\(0\.22, 0\.025, 0\.03\) \}/, 'red by default (the palette setting changes it)');
});

test("light and colour: the view scales the place's general light down and its lamps up, lights the room with the shot, and the grade pushes the place's tints", async () => {
  const view = flatSource('src/render/view.js'),
    { GRADE_K } = await import('../src/render/post.js');
  const L = (await import('../src/render/view.js')).POLISH_LIGHT;
  assert.ok(L.hemi < 1 && L.sun < 1 && L.lamp > 1, 'pools brighter, the spaces between darker');
  assert.match(view, /this\.look\.hemi\[2\] \* this\.ambient \* POLISH_LIGHT\.hemi/);
  assert.match(view, /look\.hemi\[2\] \* this\.ambient \* POLISH_LIGHT\.hemi/);
  assert.match(view, /this\.look\.lamp \* POLISH_LIGHT\.lamp/);
  assert.match(view, /this\.fireLight = new THREE\.PointLight/);
  assert.match(view, /e\.type === 'enemy_hit'\) this\.addPop\(e\)/);
  assert.ok(GRADE_K > 1 && GRADE_K <= 2);
});

test('the paint: the polish recipes supersede the old ones of the same id, every world tile is a 256 square, the plates are 1280 x 720 and are shown smoothed', async () => {
  const { recipes } = await import('../tools/baker/all.js'),
    { recipesPolish2 } = await import('../tools/baker/recipes_polish2.js'),
    { recipesPlates } = await import('../tools/baker/recipes_plates.js'),
    { recipesEndplates } = await import('../tools/baker/recipes_endplates.js');
  for (const [id, r] of Object.entries(recipesPolish2)) {
    assert.equal(recipes[id], r, id + ' is the polish recipe');
    assert.equal(r.width, 256);
    assert.equal(r.height, 256);
  }
  for (const [id, r] of Object.entries({ ...recipesPlates, ...recipesEndplates })) {
    assert.equal(recipes[id], r);
    assert.equal(r.width, 1280);
    assert.equal(r.height, 720);
  }
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/baked/manifest.json'), 'utf8')),
    entry = (id) => (Array.isArray(man.assets) ? man.assets.find((x) => x.id === id) : (man.assets ?? man)[id]);
  for (const id of [...Object.keys(recipesPolish2), ...Object.keys(recipesPlates), ...Object.keys(recipesEndplates)]) {
    const e = entry(id);
    assert.ok(e, id + ' is baked');
    assert.equal(e.seed, recipes[id].seed, id + ' was baked from the polish recipe');
  }
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'),
    main = fs.readFileSync(path.join(ROOT, 'src/game/main.js'), 'utf8');
  assert.match(html, /#title-art\.hires,#ending-art\.hires\{image-rendering:auto\}/);
  assert.match(main, /classList\.toggle\('hires', im\.naturalWidth >= 640\)/);
});

test('G2: a lit creature shader carries the far term (two tones and a stronger rim from FAR.near to FAR.far); an unlit one does not', () => {
  assert.ok(FAR.near > 0 && FAR.far > FAR.near && FAR.dark < 1 && FAR.light > 1 && FAR.rimGain > 1, 'the FAR numbers');
  const lam = { uniforms: {}, fragmentShader: THREE.ShaderLib.lambert.fragmentShader /* the real one: a stand-in hid that the rim never ran */ };
  patchEntityFragment(lam, { rim: true });
  const s = lam.fragmentShader;
  assert.ok(s.includes('float farT = smoothstep(' + FAR.near.toFixed(1) + ', ' + FAR.far.toFixed(1) + ', length(vViewPosition))'), 'the distance ramp');
  assert.ok(s.includes('texture2D(map, vMapUv, 16.0)') && s.includes('outgoingLight *= mix(1.0, q, farT)'), 'the two tones about the mean');
  assert.ok(s.includes('mix(1.0, ' + FAR.rimGain.toFixed(1) + ', farT)'), 'the rim grows with distance');
  assert.ok(s.indexOf('farT') < s.indexOf('rimF'), 'tones before the rim');
  const basic = { uniforms: {}, fragmentShader: '#include <common>\n#include <opaque_fragment>' };
  patchEntityFragment(basic, { rim: true });
  assert.ok(!basic.fragmentShader.includes('farT'), 'an unlit material is untouched');
});

test('trims: every wall skin finds its own painting, the marble one too, whose letter is the very sign that parted the names of two of them (found 2026-12-24)', () => {
  const ids = MAPS.filter((id) => fs.readFileSync(path.join(ROOT, 'maps', id + '.json'), 'utf8').includes('|'));
  assert.ok(ids.length > 0, 'some level wears it');
  for (const id of ids) {
    const asked = new Set(),
      { meshes } = buildTrims(loadMapFile(path.join(ROOT, 'maps', id + '.json')), {
        tex: () => new THREE.Texture(),
        wallTex: (c) => (asked.add(c), new THREE.Texture()),
      });
    assert.ok(meshes.length > 0 && !asked.has(''), id + ' asked for: ' + [...asked].join(' '));
  }
});

test('trims: no pillar and no shelf stands in the frame of a way out, on any level (the gate is on the wall, metres from the spot that wins)', () => {
  const inside = [];
  for (const id of MAPS) {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
      { meshes } = buildTrims(map, { tex: () => new THREE.Texture(), wallTex: () => new THREE.Texture() });
    for (const e of map.exits) {
      const g = gateAt(map, e),
        out = [-Math.cos(g.rot), Math.sin(g.rot)]; // from its wall into the room
      for (const m of meshes) {
        if (!['pilaster', 'dressing'].includes(m.userData.trim)) continue;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) - g.x,
            z = p.getZ(i) - g.z,
            y = p.getY(i) - map.floor(Math.floor(e.at[0]), Math.floor(e.at[1]));
          if (Math.abs(x * out[1] - z * out[0]) < 1.5 && Math.abs(x * out[0] + z * out[1]) < 0.6 && y > 0.1 && y < 2.7) {
            inside.push(`${id} ${e.id}: ${m.userData.trim} at ${p.getX(i).toFixed(1)}, ${p.getZ(i).toFixed(1)}`);
            break;
          }
        }
      }
    }
  }
  assert.deepEqual(inside, []);
});
