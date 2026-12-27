// The F9 bug button: what it writes, and what the local inbox refuses (src/game/bugreport.js, tools/dev/bug-inbox.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { bugFolder, bugReport, checkBug } from '../src/game/bugreport.js';
import { bugInbox, writeBug } from '../tools/dev/bug-inbox.mjs';
import { createWorld, hashWorld } from '../src/engine/world.js';
import { makeSave, parseSave } from '../src/engine/save.js';
import { defaultSettings, sanitizeSettings } from '../src/game/settings.js';
import { shippedMap } from './helpers.js';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const when = new Date(2026, 11, 22, 14, 5, 9);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hushfall-bugs-'));

test('a report says where the player stood and never changes the world', () => {
  const w = createWorld(shippedMap('C1E1M01'), { seed: 3 }),
    before = hashWorld(w);
  const r = bugReport({ world: w, mapId: 'C1E1M01', difficulty: 'normal', mode: 'playing', tags: ['Boring', 'nonsense'], note: 'x'.repeat(5000), now: when });
  assert.deepEqual(r.player.cell, [4, 16]);
  assert.deepEqual(r.tags, ['Boring']);
  assert.equal(r.note.length, 2000);
  assert.ok(r.near.length > 0 && r.targets.bell);
  assert.equal(hashWorld(w), before);
  assert.equal(bugReport({ mapId: null, mode: 'title', now: when }).player, undefined, 'the title screen has no player');
});

test('the folder: sorts by time, and no map id can climb out of it', () => {
  assert.equal(bugFolder(when, 'C1E1M01'), '2026-12-22_14-05-09_C1E1M01');
  assert.equal(bugFolder(when, '../../x'), '2026-12-22_14-05-09_x');
  for (const folder of ['../x', '2026-12-22_14-05-09_../x', 'C:\\x', '', null]) assert.equal(checkBug({ folder, report: {} }).ok, false);
});

test('four files on disk, the save loads, and a second bug in the same second gets its own folder', () => {
  const dir = tmp(),
    w = createWorld(shippedMap('C1E1M01'), { seed: 3 }),
    body = { folder: bugFolder(when, 'C1E1M01'), report: { tags: ['Sound'], note: 'too quiet' }, save: JSON.stringify(makeSave(w, 'mid-level')), png: PNG };
  const a = writeBug(body, dir),
    b = writeBug(body, dir);
  assert.notEqual(a, b);
  assert.deepEqual(fs.readdirSync(a).sort(), ['note.txt', 'report.json', 'save.json', 'shot.png']);
  assert.match(fs.readFileSync(path.join(a, 'note.txt'), 'utf8'), /Sound[\s\S]*too quiet/);
  assert.equal(parseSave(fs.readFileSync(path.join(a, 'save.json'), 'utf8')).ok, true);
  assert.equal(fs.readFileSync(path.join(a, 'shot.png')).subarray(1, 4).toString(), 'PNG');
  assert.throws(() => writeBug({ ...body, png: 'aGVsbG8=' }, dir), /not a PNG/);
  fs.rmSync(dir, { recursive: true });
});

test('the inbox takes a report from the game on this computer and from nowhere else', async () => {
  const dir = tmp(),
    inbox = bugInbox(dir),
    server = http.createServer((q, s) => inbox(q, s, () => (s.writeHead(404), s.end())));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + server.address().port,
    send = (headers, body) => fetch(base + '/__bug', { method: 'POST', headers, body });
  const good = JSON.stringify({ folder: bugFolder(when, 'C1E1M01'), report: {}, png: PNG }),
    json = { 'content-type': 'application/json' };
  assert.equal((await send({ ...json, origin: base }, good)).status, 200);
  const nowhere = path.join(dir, 'not-there');
  await new Promise((ok) => bugInbox(nowhere)({ url: '/__bug', method: 'POST', headers: {} }, { writeHead: (code) => assert.equal(code, 404), end: ok }));
  assert.ok(!fs.existsSync(nowhere), 'a stranger gets no folder they did not make');
  assert.equal((await send({ ...json, origin: 'https://evil.example' }, good)).status, 403);
  assert.equal((await send(json, good)).status, 403, 'no origin');
  assert.equal((await send({ ...json, origin: base }, '{')).status, 400);
  assert.equal((await fetch(base + '/other')).status, 404);
  assert.equal(fs.readdirSync(dir).length, 1);
  server.closeAllConnections();
  server.close();
  fs.rmSync(dir, { recursive: true });
});

test('F9 is the bug button and F6 loads, for a new player and for settings saved when F9 was quick load; a chosen key is kept', () => {
  const d = defaultSettings();
  assert.deepEqual([d.bindings.bug, d.bindings.quickLoad], [['F9'], ['F6']]);
  const old = (quickLoad) => {
    const s = defaultSettings();
    delete s.bindings.bug;
    s.bindings.quickLoad = quickLoad;
    return sanitizeSettings(s).settings.bindings;
  };
  const a = old(['F9']);
  assert.deepEqual([a.bug, a.quickLoad], [['F9'], ['F6']]);
  assert.deepEqual(old(['KeyO']).quickLoad, ['KeyO']);
  assert.deepEqual(old(['KeyO']).bug, ['F9']);
});
