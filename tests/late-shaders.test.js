/* global process */
// NOTHING NEW TO COMPILE IN A FIGHT (the lesson of 2026-12-24, tools/dev/probe-hitch.mjs: the first flare of a level stood the picture still for 200 ms and the first
// explosion for 330, because the graphics card met their shaders there; and every fire made its two anew). A shader is made for a KIND of material, on a kind of
// thing. The route bot plays the level through the real view, and every kind that is ever drawn must have been in the scene when the level was loaded, where the
// loading page waits for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GameView } from '../src/render/view.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { InputState } from '../src/engine/input.js';
import { Bot } from '../src/engine/bot.js';
import { stubRenderer, texProxy } from './stubs.js';
import { FINISHED } from './helpers.js';

const yes = (o, names) => names.filter((n) => o[n]).join('+');
/** what three.js builds one shader for: the material's own switches, its edits, and what the thing it is on brings along */
export function kindOf(scene, o, m) {
  const g = o.geometry?.attributes ?? {};
  return [
    scene,
    m.type,
    yes(m, ['map', 'alphaMap', 'emissiveMap', 'lightMap', 'aoMap', 'normalMap', 'vertexColors', 'flatShading', 'wireframe', 'premultipliedAlpha', 'dithering']),
    m.vertexColors && g.color?.itemSize === 4 ? 'alpha colours' : '',
    m.transparent || m.blending !== THREE.NormalBlending ? 'see-through' : 'solid',
    ['front', 'back', 'both'][m.side],
    m.alphaTest > 0 ? 'cut out' : '',
    m.fog ? 'fog' : 'clear',
    ['normal', 'uv1', 'uv2', 'tangent'].filter((n) => g[n]).join('+'),
    o.isInstancedMesh ? 'many' + (o.instanceColor ? ' coloured' : '') : o.isPoints ? 'points' : o.isLine ? 'line' : o.isSprite ? 'sprite' : '',
    m.isShaderMaterial ? m.vertexShader.length + '/' + m.fragmentShader.length : '',
    Object.hasOwn(m, 'onBeforeCompile') ? m.customProgramCacheKey() : '',
    JSON.stringify(m.defines ?? {}),
  ].join(' | ');
}
const kinds = (view, all, out = new Map()) => {
  for (const [name, s] of [
    ['level', view.scene],
    ['gun', view.weaponScene],
  ])
    s[all ? 'traverse' : 'traverseVisible']((o) => {
      for (const m of [o.material].flat())
        if (m && (all || m.visible)) out.set(kindOf(name, o, m), `${o.name || o.parent?.name || ''} ${m.color?.getHexString?.() ?? ''} ${o.geometry?.type}`);
    });
  return out;
};

// (MAPS=C1E1M03 for the level that is being worked on)
for (const id of process.env.MAPS?.split(',') ?? FINISHED)
  test(`${id}: every kind of thing a player sees on the way through was made ready while the level loaded`, () => {
    const map = loadMapFile(`maps/${id}.json`),
      w = createWorld(map, { seed: 1, difficulty: 'easy' }),
      view = new GameView(stubRenderer(), texProxy(), map, w),
      input = new InputState(),
      bot = new Bot(w, input, JSON.parse(fs.readFileSync(`routes/${id}.main.route.json`, 'utf8'))),
      late = new Map();
    view.getReady(w, [], false);
    const ready = kinds(view, true);
    for (let i = 0; i < 20000 && !bot.done && !bot.failed && w.status === 'playing'; i++) {
      bot.tick();
      step(w, input.sample());
      view.handleEvents(drainEvents(w));
      view.render(w, 1, 1 / 60);
      if (i % 3 === 0) for (const [k, what] of kinds(view, false)) if (!ready.has(k) && !late.has(k)) late.set(k, `${(i / 60).toFixed(1)} s: ${what}`);
    }
    view.dispose();
    assert.deepEqual(
      [...late].map(([k, what]) => what + ' = ' + k),
      [],
    );
  });
