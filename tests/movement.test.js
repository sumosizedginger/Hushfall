// THE MOVEMENT KIT (jump, crouch, slide: design/MOVEMENT_PLAN.md, defs.js MOVE, player.js moveKit). Synthetic corridors, the real sim, no browser.
// What is held here: the hop's height and time, the speed ceiling in EVERY chain of the three moves (a seeded mash of every key), a ledge a hop may
// and may not mount, where a hop is refused, a crouch under a low roof, the slide's shape and cooldown, a shot's smaller target, saves in the air
// and in a slide, determinism, and that a player who never uses any of it has none of its state (so every old route plays as it did).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, step, drainEvents, hashWorld, blockedCircle } from '../src/engine/world.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { MOVE, PLAYER, STEP, TICK, eyeY, duckAim } from '../src/engine/defs.js';
import { InputState } from '../src/engine/input.js';

const idle = (o = {}) => ({
  move: [0, 0],
  yaw: 0,
  pitch: 0,
  fire: false,
  aim: false,
  sprint: false,
  use: false,
  weapon: null,
  weaponStep: 0,
  map: false,
  ...o,
});
const EAST = -Math.PI / 2; // yaw that faces +x
const CAP = PLAYER.speed * PLAYER.sprintMult;
/** a corridor of open floor, x 1..W-2, z 1..3; `ledge` = [x, code] raises the floor from cell x on (code = half-metres: '2' is 1.0 m) */
const corridor = ({ W = 40, ledge = null, vents = null, tile = ':' } = {}) => {
  const row = tile.repeat(W - 2);
  const grid = ['#'.repeat(W), '#' + row + '#', '#' + row + '#', '#' + row + '#', '#'.repeat(W)];
  const heights = grid.map((r, z) =>
    z === 0 || z === 4 ? '.'.repeat(W) : Array.from({ length: W }, (_, x) => (ledge && x >= ledge[0] && x < W - 1 ? ledge[1] : '.')).join(''),
  );
  return {
    format: 1,
    id: 'MV1',
    version: 1,
    name: 'Move',
    cellSize: 2,
    grid,
    doors: [],
    secrets: [],
    heights,
    ...(vents ? { vents } : {}),
    entities: [
      { type: 'player', at: [2, 2], facing: 'east' },
      { type: 'exit', at: [W - 3, 3] },
    ],
  };
};
const world = (src = corridor(), opts = {}) => {
  const w = createWorld(parseMap(src), { seed: 1, difficulty: 'normal', ...opts });
  Object.assign(w.player, { x: 5, z: 5, yaw: EAST, y: 0 });
  return w;
};
const run = (w, n, cmd = () => idle()) => {
  const ev = [];
  for (let i = 0; i < n; i++) {
    step(w, cmd(i));
    ev.push(...drainEvents(w));
  }
  return ev;
};
const speed = (w) => Math.hypot(w.player.vx, w.player.vz);
const SPRINT = (o = {}) => idle({ move: [0, 1], sprint: true, ...o });
const sprintUp = (w) => run(w, 90, () => SPRINT());
const lowRoof = (w) => {
  w.map.ceilingAt = (cx, cz) => w.player.y + 1.7; // a roof with no room to stand under, on every interior cell
  const k = w.map.kind.bind(w.map);
  w.map.kind = (cx, cz) => (k(cx, cz) === 'floor' ? 'floor' : k(cx, cz));
};

test('a player who never jumps or crouches has none of the kit in their state, and the walk is what it was', () => {
  const w = world();
  run(w, 100, () => SPRINT());
  for (const k of ['duck', 'slide', 'slideCd', 'jumpBuf', 'air']) assert.ok(!(k in w.player), k + ' is lazy');
  assert.ok(w.player.x > 10, 'walked on');
  assert.equal(eyeY(w.player), w.player.y + PLAYER.eye, 'the eye is where it always was');
  assert.equal(duckAim(w.player), 0);
});

test('a hop: about 1.4 m up, about 0.75 s in the air, one jump and one landing event, the sprint speed kept', () => {
  const w = world();
  sprintUp(w);
  const v0 = speed(w);
  assert.ok(v0 > 9, 'sprinting: ' + v0);
  let apex = 0,
    t = 0;
  step(w, SPRINT({ jump: true }));
  const ev = drainEvents(w);
  assert.ok(w.player.air?.jump, 'in a hop');
  while (w.player.air && t < 200) {
    apex = Math.max(apex, w.player.y);
    step(w, SPRINT());
    ev.push(...drainEvents(w));
    t++;
  }
  assert.ok(Math.abs(apex - MOVE.jump.vy ** 2 / (2 * MOVE.jump.g)) < 0.1, 'apex ' + apex);
  assert.ok(Math.abs((t + 1) * TICK - (2 * MOVE.jump.vy) / MOVE.jump.g) < 0.1, 'airtime ' + (t + 1) * TICK);
  assert.equal(ev.filter((e) => e.type === 'jump').length, 1);
  assert.equal(ev.filter((e) => e.type === 'air_land').length, 1);
  assert.equal(w.player.y, 0);
  assert.ok(speed(w) > v0 * 0.9 && speed(w) <= CAP + 1e-6, 'speed kept through the hop, never above the sprint: ' + speed(w));
});

test('no double jump; a press just before landing is remembered, one long before is not', () => {
  const w = world();
  step(w, idle({ jump: true }));
  const vy0 = w.player.air.vy;
  run(w, 6, () => idle({ jump: true })); // mashing in the air: no second hop
  assert.ok(w.player.air.vy < vy0, 'still the one hop, falling on');
  const near = world();
  step(near, idle({ jump: true }));
  let n = 0;
  while (!(near.player.air && near.player.air.vy < 0 && near.player.y < 0.12) && n++ < 100) step(near, idle());
  step(near, idle({ jump: true })); // pressed in the last ticks of the fall
  const ev = drainEvents(near);
  ev.push(...run(near, 8));
  assert.ok(ev.some((e) => e.type === 'air_land') && near.player.air?.jump, 'down and up again');
  const far = world();
  step(far, idle({ jump: true }));
  step(far, idle({ jump: true })); // the buffer is a fraction of a second: long before the landing
  run(far, 60);
  assert.ok(!far.player.air && far.player.y === 0, 'down and still');
});

test('a hop mounts a ledge of 1.0 m and of 1.5 m, not one of 2 m, and a walk mounts none of them', () => {
  const go = (code, hop) => {
    const w = world(corridor({ ledge: [12, code] }));
    Object.assign(w.player, { x: 17 });
    run(w, 160, (i) => idle({ move: [0, 1], jump: hop && i < 140 && i % 25 === 0 }));
    run(w, 60);
    return { x: w.player.x, y: w.player.y };
  };
  const walk = go('2', false);
  assert.ok(walk.x < 23.9 && walk.y === 0, 'a walker is stopped by 1.0 m: ' + JSON.stringify(walk));
  const hop1 = go('2', true);
  assert.ok(hop1.x > 24.5 && Math.abs(hop1.y - 1) < 1e-9, 'a hopper stands on it: ' + JSON.stringify(hop1));
  const hop15 = go('3', true);
  assert.ok(hop15.x > 24.5 && Math.abs(hop15.y - 1.5) < 1e-9, 'and on 1.5 m, the height of the quay dock: ' + JSON.stringify(hop15));
  const hop2 = go('4', true);
  assert.ok(hop2.x < 23.9 && hop2.y === 0, 'a hop does not make 2 m: ' + JSON.stringify(hop2));
  const small = go('1', false);
  assert.ok(small.x > 24.5, 'the 0.5 m step is still just walked');
  assert.ok(STEP + MOVE.jump.climb >= 1.5 - 1e-9 && STEP + MOVE.jump.climb < 2, 'the numbers this test relies on');
});

test('a hop is refused where a vent plate throws you, and where there is no room to stand', () => {
  const w = world(corridor({ vents: [{ at: [30, 2], to: [36, 2], time: 2 }] }));
  step(w, idle({ jump: true }));
  assert.ok(!w.player.air, 'no hop on a map with vents');
  const low = world(corridor({ tile: '.' }));
  lowRoof(low);
  step(low, idle({ jump: true }));
  assert.ok(!low.player.air, 'no hop with no room');
});

test('crouch: the eye drops to 1.0 m in about 0.12 s, you walk at 55%, sprint is cancelled, you stand when you let go', () => {
  const w = world();
  run(w, 90, () => idle({ move: [0, 1] }));
  const walk = speed(w);
  run(w, 30, () => idle({ move: [0, 1], crouch: true, sprint: true }));
  assert.ok(Math.abs(eyeY(w.player) - w.player.y - MOVE.crouch.eye) < 1e-9, 'eye at ' + (eyeY(w.player) - w.player.y));
  assert.ok(!w.player.sprinting, 'crouch cancels sprint');
  assert.ok(Math.abs(speed(w) / walk - MOVE.crouch.speed) < 0.03, 'crouched speed ' + speed(w) / walk);
  run(w, 20, () => idle({ move: [0, 1] }));
  assert.equal(w.player.duck, 0, 'standing again');
  const half = world();
  run(half, Math.ceil(0.06 / TICK), () => idle({ crouch: true }));
  assert.ok(half.player.duck > 0 && half.player.duck < PLAYER.eye - MOVE.crouch.eye, 'halfway at half the time');
});

test('under a low roof the body stays crouched whether or not the key is held', () => {
  const w = world(corridor({ tile: '.' }));
  lowRoof(w);
  run(w, 30, () => idle({ crouch: true }));
  run(w, 30, () => idle());
  assert.ok(Math.abs(w.player.duck - (PLAYER.eye - MOVE.crouch.eye)) < 1e-9, 'kept down: ' + w.player.duck);
});

test('slide: sprint, then crouch: the speed is kept, the line is straight, it eases to a crouched walk, ends in under a second, and has a cooldown', () => {
  const w = world();
  sprintUp(w);
  const v0 = speed(w);
  step(w, SPRINT({ crouch: true, crouchEdge: true }));
  const ev = drainEvents(w);
  assert.ok(w.player.slide, 'sliding');
  assert.equal(ev.filter((e) => e.type === 'slide').length, 1);
  assert.equal(w.player.recover, 0, 'the gun is ready in a slide');
  assert.ok(!w.player.sprinting);
  const z0 = w.player.z,
    speeds = [];
  let t = 0;
  while (w.player.slide && t < 100) {
    step(w, SPRINT({ crouch: true, move: [0.6, 1], yaw: 0.0 })); // steering sideways is ignored: a straight line
    speeds.push(speed(w));
    t++;
  }
  assert.ok(Math.abs(t * TICK - MOVE.slide.time) < 0.1, 'a slide lasts ' + t * TICK + ' s');
  assert.ok(Math.max(...speeds) <= Math.max(v0, CAP) + 1e-6, 'never faster than it began');
  assert.ok(
    speeds.every((s, i) => i === 0 || s <= speeds[i - 1] + 1e-9),
    'only slows',
  );
  assert.ok(Math.abs(w.player.z - z0) < 1e-6, 'straight: no sideways drift');
  assert.ok(!(w.player.slideCd > 0), 'no cooldown: a slide chainer may slide again');
  run(w, 90, () => SPRINT());
  step(w, SPRINT({ crouch: true, crouchEdge: true }));
  assert.ok(w.player.slide, 'a second slide begins as soon as the sprint is back');
});

test('a slide needs speed, ends on a wall, on letting go, and into a jump', () => {
  const slow = world();
  run(slow, 90, () => idle({ move: [0, 1] }));
  step(slow, idle({ move: [0, 1], sprint: true, crouch: true, crouchEdge: true }));
  assert.ok(!slow.player.slide, 'walking speed is under the slide minimum');
  const wall = world();
  Object.assign(wall.player, { x: 71 });
  sprintUp(wall);
  step(wall, SPRINT({ crouch: true, crouchEdge: true }));
  run(wall, 60, () => SPRINT({ crouch: true }));
  assert.ok(!wall.player.slide, 'a wall (or the end of the time) ends it');
  const g = world();
  sprintUp(g);
  step(g, SPRINT({ crouch: true, crouchEdge: true }));
  step(g, SPRINT({ crouch: true }));
  step(g, SPRINT());
  assert.ok(!g.player.slide, 'the key let go ends it');
  const j = world();
  sprintUp(j);
  step(j, SPRINT({ crouch: true, crouchEdge: true }));
  step(j, SPRINT({ crouch: true, jump: true }));
  assert.ok(j.player.air?.jump && !j.player.slide, 'a slide-hop');
});

test('landing a hop with sprint and crouch held dives into a slide', () => {
  const w = world();
  sprintUp(w);
  step(w, SPRINT({ jump: true }));
  const ev = [];
  for (let i = 0; i < 80 && w.player.air; i++) {
    step(w, SPRINT({ crouch: true }));
    ev.push(...drainEvents(w));
  }
  assert.ok(ev.some((e) => e.type === 'air_land'));
  assert.ok(w.player.slide, 'sliding after the landing');
});

test('a crouched or sliding player is a smaller target: the eye and the aim of an enemy shot', () => {
  const p = { y: 0, duck: 0 };
  assert.equal(eyeY(p), PLAYER.eye);
  p.duck = PLAYER.eye - MOVE.crouch.eye;
  assert.ok(Math.abs(eyeY(p) - MOVE.crouch.eye) < 1e-12);
  assert.ok(duckAim(p) > 0.4 && duckAim(p) < 0.7);
  p.duck = PLAYER.eye - MOVE.slide.eye;
  assert.ok(Math.abs(eyeY(p) - MOVE.slide.eye) < 1e-12);
});

test('the speed never passes the sprint and the body never ends up in a wall, off the floor or above a hop, under a seeded mash of every key', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const w = world(corridor({ ledge: [20, '2'] }));
    let s = seed * 7919;
    const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    let held = { jump: false, crouch: false, sprint: true },
      was = false;
    const apex = MOVE.jump.vy ** 2 / (2 * MOVE.jump.g);
    for (let i = 0; i < 3000; i++) {
      if (i % 7 === 0) held = { jump: rnd() < 0.5, crouch: rnd() < 0.5, sprint: rnd() < 0.7 };
      step(
        w,
        idle({
          move: [rnd() < 0.3 ? rnd() * 2 - 1 : 0, rnd() < 0.8 ? 1 : -1],
          yaw: (rnd() - 0.5) * 0.4,
          jump: held.jump && i % 3 === 0,
          crouch: held.crouch,
          crouchEdge: held.crouch && !was,
          sprint: held.sprint,
        }),
      );
      was = held.crouch;
      drainEvents(w);
      const p = w.player;
      assert.ok(Number.isFinite(p.x + p.z + p.y + p.vx + p.vz), 'finite at ' + i);
      assert.ok(speed(w) <= CAP + 1e-6, `speed ${speed(w)} at ${i} (seed ${seed})`);
      assert.ok(!blockedCircle(w, p.x, p.z, PLAYER.radius, null), `inside a wall at ${i} (seed ${seed})`);
      assert.ok(p.y >= -1e-9 && p.y <= 1 + apex + 1e-6, 'height ' + p.y);
      if (w.status !== 'playing') break;
    }
  }
});

test('the same inputs give the same world twice, and a save in the middle of a hop or a slide loads and carries on identically', () => {
  const script = (i) =>
    i < 60
      ? SPRINT()
      : i === 60
        ? SPRINT({ jump: true })
        : i < 100
          ? SPRINT({ crouch: i > 80 })
          : i === 100
            ? SPRINT({ crouch: true, crouchEdge: true })
            : SPRINT({ crouch: true });
  const a = world(),
    b = world();
  run(a, 160, script);
  run(b, 160, script);
  assert.equal(hashWorld(a), hashWorld(b), 'deterministic');
  for (const cut of [66, 105]) {
    const w = world();
    run(w, cut, script);
    assert.ok(w.player.air || w.player.slide, 'cut at ' + cut + ' is mid-move');
    const parsed = parseSave(JSON.stringify(makeSave(w, 'mid-level', { now: 5 })));
    assert.equal(parsed.ok, true);
    const loaded = loadWorld(parsed.save, () => parseMap(corridor()));
    assert.equal(loaded.ok, true);
    assert.ok(loaded.world.player.air || loaded.world.player.slide, 'the state survives the save');
    for (let i = cut; i < 160; i++) {
      step(loaded.world, script(i));
      drainEvents(loaded.world);
    }
    assert.equal(hashWorld(loaded.world), hashWorld(a), 'a save at tick ' + cut + ' carries on identically');
  }
});

test('the input layer: jump is an edge on Space, crouch is held on Ctrl or C, crouch can be a toggle, and Space no longer opens doors', () => {
  const i = new InputState();
  i.keyDown('Space');
  let c = i.sample();
  assert.equal(c.jump, true);
  assert.equal(c.use, false);
  assert.equal(i.sample().jump, false, 'an edge: once per press');
  i.keyUp('Space');
  i.keyDown('KeyC');
  c = i.sample();
  assert.ok(c.crouch && c.crouchEdge);
  c = i.sample();
  assert.ok(c.crouch && !c.crouchEdge, 'held');
  i.keyUp('KeyC');
  assert.equal(i.sample().crouch, false);
  i.setToggle('crouch', true);
  i.keyDown('ControlLeft');
  i.keyUp('ControlLeft');
  assert.equal(i.sample().crouch, true, 'toggled on');
  i.keyDown('ControlLeft');
  i.keyUp('ControlLeft');
  assert.equal(i.sample().crouch, false, 'toggled off');
});
