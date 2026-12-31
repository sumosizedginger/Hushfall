// NOTHING IS LEFT BEHIND (the owner, 2026-12-23: "no memory leaks"). A real three.js renderer over a stand-in graphics card that counts: every buffer, picture and
// shader a level asked the card for is given back when the level goes, and an hour of rockets, pickups and broken crates holds no more than a minute of them.
// (tools/dev/probe-leaks.mjs asks the same of the real page.)
import test from 'node:test';
import assert from 'node:assert/strict';
import process from 'node:process';
import * as THREE from 'three';
import { noteTaker } from '../tools/dev/glsl-check.mjs';
import { GameView } from '../src/render/view.js';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { FINISHED } from './helpers.js';
import { shareTexture } from '../src/render/free.js';

const KINDS = ['Buffer', 'Texture', 'Program', 'Framebuffer', 'Renderbuffer', 'VertexArray'];
/** a renderer whose card counts what it holds: { renderer, held() } */
function countingCard() {
  const { gl } = noteTaker(),
    live = Object.fromEntries(KINDS.map((k) => [k, new Set()]));
  // the pictures a shader reads, so that three really sends them to the card
  const samplers = (p) =>
    [
      ...p.shaders
        .map((s) => s.src)
        .join('\n')
        .matchAll(/uniform (?:highp |lowp |mediump )*(sampler2D|sampler3D) ([\w, ]+);/g),
    ].flatMap((m) => m[2].split(',').map((name) => ({ name: name.trim(), size: 1, type: m[1] === 'sampler2D' ? 0x8b5e : 0x8b5f })));
  const card = new Proxy(gl, {
    get(t, k) {
      if (k === 'getProgramParameter') return (p, q) => (q === t.ACTIVE_UNIFORMS ? samplers(p).length : q === 0x91b1 || t[k](p, q)); // (0x91b1: is it made yet? yes)
      if (k === 'getActiveUniform') return (p, i) => samplers(p)[i];
      if (k === 'getUniformLocation') return () => ({});
      const m = typeof k === 'string' && /^(create|delete)(\w+)$/.exec(k);
      if (!m || !live[m[2]]) return t[k];
      const set = live[m[2]];
      return m[1] === 'create'
        ? (...a) => {
            const o = t[k](...a);
            set.add(o);
            return o;
          }
        : (o) => void set.delete(o);
    },
  });
  const canvas = { width: 640, height: 360, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => card };
  return {
    renderer: new THREE.WebGLRenderer({ canvas, context: card }),
    held: () => Object.fromEntries(KINDS.map((k) => [k, live[k].size])),
  };
}
/** the paintings every level shares */
const paintings = () => {
  const made = {};
  return new Proxy(made, {
    get(_, n) {
      if (typeof n !== 'string' || n.startsWith('light_')) return undefined;
      if (!made[n]) {
        made[n] = shareTexture(new THREE.DataTexture(new Uint8Array(4), 1, 1));
        made[n].needsUpdate = true;
      }
      return made[n];
    },
  });
};
const play = (view, w, n, each = () => {}) => {
  for (let i = 0; i < n; i++) {
    each(i);
    view.beforeStep(w);
    step(w, { move: [Math.sin(i / 50), 1], yaw: i / 60, pitch: 0, fire: i % 30 < 4, use: i % 60 === 0 });
    w.player.hp = 100;
    view.handleEvents(drainEvents(w));
    if (i % 3 === 0) view.render(w, 1, 1 / 20);
  }
};
const open = (renderer, tex, map, difficulty = 'normal', held = []) => {
  const w = createWorld(map, { seed: 3, difficulty }),
    view = new GameView(renderer, tex, map, w);
  view.setSize(640, 360, 640);
  view.setLook({ outline: true, paint: true });
  view.getReady(w, held);
  return { w, view };
};

// (LEAK_MAPS=C1E2M01,C1E2M02 ... for others)
const SOME = ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E3M04', 'C1E4M06', 'C2M12', 'C2M21', 'C2M28'],
  asked = process.env.LEAK_MAPS?.split(',');
for (const id of asked ?? (process.env.LAW_LEVEL ? FINISHED : new Set([...SOME, ...FINISHED])))
  test(`${id}: loaded, played and left three times, the card holds what it held after the first`, () => {
    const { renderer, held } = countingCard(),
      tex = paintings(),
      map = loadMapFile(`maps/${id}.json`),
      after = [];
    let last = null;
    // as the game goes from level to level (main.js startLevel): the old view leaves its materials to the new one, which frees what it has no use for
    for (let k = 0; k < 4; k++) {
      const left = [];
      last?.dispose(left);
      const { w, view } = open(renderer, tex, map, 'normal', left);
      play(view, w, 240);
      last = view;
      after.push(held());
    }
    assert.ok(Math.abs(after[3].Buffer - after[1].Buffer) < 40, `buffers from load to load: ${after.map((a) => a.Buffer)}`);
    assert.equal(after[3].Texture, after[1].Texture, `pictures from load to load: ${after.map((a) => a.Texture)}`);
    last.dispose();
    after.length = 0;
    for (let k = 0; k < 3; k++) {
      const { w, view } = open(renderer, tex, map);
      play(view, w, 240);
      if (k === 0) assert.ok(held().Texture > 20 && held().Buffer > 200, 'the card holds a level: ' + JSON.stringify(held()));
      view.dispose();
      after.push(held());
    }
    assert.deepEqual(after[2], after[0]);
  });

test('rockets, bombs, pickups, broken things: the hundredth costs the card no more than the tenth', () => {
  const { renderer, held } = countingCard(),
    tex = paintings(),
    { w, view } = open(renderer, tex, loadMapFile('maps/C1E1M01.json'), 'easy');
  const round = () => {
    let n = 0;
    for (const id of ['linethrower', 'mortar', 'scattergun', 'harpoon', 'carbine'])
      play(view, w, 90, (i) => {
        w.player.weapons = [...new Set([...w.player.weapons, id])];
        if (i === 0) w.player.weapon = id;
        for (const k of Object.keys(w.player.ammo ?? {})) w.player.ammo[k] = 20;
        if (i % 30 === 10)
          w.pickups.push({
            id: 'extra' + n++ + '|' + w.tick,
            kind: ['health_small', 'weapon_mortar', 'armor'][(i / 30) | 0] ?? 'health_small',
            x: w.player.x + 9,
            y: 0,
            z: w.player.z + 9,
          });
        if (i % 30 === 25) w.pickups = w.pickups.filter((p) => !String(p.id).startsWith('extra'));
      });
    play(view, w, 400);
    return held();
  };
  // (three rounds to warm up: some creatures come within sight for the first time in the third. After it the number stands still, looked at for ten more, 2026-12-30)
  round();
  round();
  round();
  const a = round();
  for (let k = 0; k < 4; k++) round();
  const b = round();
  assert.ok(b.Buffer <= a.Buffer + 8, `buffers ${a.Buffer} -> ${b.Buffer}`);
  assert.ok(b.VertexArray <= a.VertexArray + 4, `vertex arrays ${a.VertexArray} -> ${b.VertexArray}`);
  assert.equal(b.Texture, a.Texture);
  assert.ok(b.Program <= a.Program, `shaders ${a.Program} -> ${b.Program}`);
});
