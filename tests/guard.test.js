// THE GUARDS (tools/dev/guard.mjs, guard-rules.mjs; Claude Code calls them from .claude/settings.json). Each is fed the mistake it exists for, and
// ordinary work, which it must let through: a guard that stops everything is switched off within a day.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { judge, shares } from '../tools/dev/guard-rules.mjs';
import { ROOT } from './helpers.js';

const read = (f) => {
  try {
    return fs.readFileSync(path.resolve(ROOT, f), 'utf8');
  } catch {
    return null;
  }
};
const io = (o = {}) => ({
  read,
  branch: () => 'quay-bell',
  scripts: () => JSON.parse(read('package.json')).scripts,
  free: () => false,
  proven: () => true,
  ...o,
});
const say = (line, o, power = false) => judge(line, io(o), { power }).say;

test('what must never run is stopped, however it is dressed up', () => {
  for (const line of [
    'taskkill /F /IM chrome.exe',
    'taskkill //IM node.exe //F',
    'cd /d/Doom && echo hi; pkill -f node',
    'bash -c "killall chrome"',
    'pgrep chrome | xargs kill',
    'git push --force origin quay-bell',
    'git push -f',
    'git push origin +quay-bell',
    'git add -A',
    'git add . && git commit -m x',
    'git -C D:/Doom add -u',
    'git commit -am "all of it"',
    'git reset --hard HEAD~1',
    'git clean -fd',
    'git checkout -- .',
    'git checkout .',
    'git restore .',
    'git stash',
    'npm ci',
    'cd observatory; npm ci --silent',
    'rm -rf ../Doom_work/node_modules',
    'echo "$(git reset --hard)"',
  ])
    assert.equal(say(line), 'deny', line);
  for (const line of [
    'Stop-Process -Name chrome -Force',
    'Get-Process chrome | Stop-Process',
    'Remove-Item -Recurse -Force D:\\Doom_work\\node_modules',
    'git add -A; git status',
  ])
    assert.equal(say(line, {}, true), 'deny', line);
});
test('what is the owner’s to say is asked: a push to main, and anything that opens a browser', () => {
  for (const line of [
    'git push origin main',
    'git push origin HEAD:main',
    'git push origin quay-bell:refs/heads/main',
    'git push --all',
    'GPU=1 powershell -File tools/dev/low.ps1 "out.log" tools/dev/shoot-spots.mjs out steps.json',
    'node tools/dev/probe-menus.mjs',
    'npm run browsercheck',
    'npm run bake',
    'npm run dev',
    'npx vite --port 5199',
    'node tools/dev/guard.mjs free 8h',
  ])
    assert.equal(say(line), 'ask', line);
  assert.equal(say('git push', { branch: () => 'main' }), 'ask');
  assert.equal(say('git push origin HEAD', { branch: () => 'main' }), 'ask');
});
test('once they have said the machine is free, a look at the game does not ask again; a long job and a push to main still do', () => {
  const free = { free: () => true };
  assert.equal(say('node tools/dev/shoot-spots.mjs out steps.json', free), 'ok');
  for (const line of ['npm run browsercheck', 'node tools/bake.mjs', 'git push origin main', 'npm run dev']) assert.equal(say(line, free), 'ask', line);
});
test('ordinary work goes through, the words of the rules in a text too', () => {
  for (const line of [
    'git push -q origin quay-bell',
    'git push',
    'git add src/render/view.js tests/guard.test.js',
    'git commit -m "never git add -A; no taskkill /IM chrome.exe, no push to main"',
    'git commit -q -F - <<EOF\nnpm ci and git reset --hard are told off here\nEOF',
    'git commit --amend --no-edit',
    'git restore --staged .',
    'git checkout quay-bell',
    'git clean -nd',
    'git stash list',
    'git diff --stat && git log --oneline -5 2>&1 | head',
    'taskkill /PID 1234 /F',
    'npm install && npm test',
    'npm run lint',
    'npx vite build',
    'node --test tests/render.test.js',
    'node tools/dev/rast-scene.mjs out.png C1E1M07',
    'node tools/dev/bake-box.mjs C1E1M07 --jobs=6',
    'grep -rn "npm ci" design # git add -A',
    'rm -rf node_modules/.bakebox-C1E1M07',
    'for d in 1 2; do node x.mjs $d & done; wait',
  ])
    assert.equal(say(line), 'ok', line);
  for (const line of ['Stop-Process -Id 1234', 'Get-Process | Sort-Object CPU', 'git add src\\render\\view.js', "git commit -m @'\ngit add -A\n'@"])
    assert.equal(say(line, {}, true), 'ok', line);
});
test('a commit waits for the slow checks when the source has changed, and says how to run them', () => {
  const raw = { proven: () => false };
  assert.equal(say('git add src/a.js && git commit -m x', raw), 'deny');
  assert.match(judge('git commit -m x', io(raw)).why, /guard\.mjs commit/);
  assert.equal(say('node tools/dev/guard.mjs commit && git commit -m x', raw), 'ok');
  assert.equal(say('git commit -m x'), 'ok');
});

test('a fault that is written down is told and stops nobody; a second one in the same file does', async () => {
  const { isKnown } = await import('../tools/dev/guard-reds.mjs'),
    list = { 'tests/a.test.js': { test: 'the wall is whole', says: 'C1E1M07', why: 'x' } },
    red = "not ok 1 - the wall is whole\n  error: 'C1E1M07: a hole'\n";
  assert.equal(isKnown('tests/a.test.js', red, list), true);
  assert.equal(isKnown('tests/a.test.js', red + 'not ok 2 - the roof is whole\n', list), false);
  assert.equal(isKnown('tests/a.test.js', red.replace('M07', 'M03'), list), false);
  assert.equal(isKnown('tests/b.test.js', red, list), false);
  for (const [f, k] of Object.entries(JSON.parse(read('design/known-reds.json')))) assert.ok(read(f).includes(k.test) && k.why.length > 40, f);
});

const call = (what, input) =>
  spawnSync(process.execPath, ['tools/dev/guard.mjs', what, '--hook'], { cwd: ROOT, encoding: 'utf8', input: JSON.stringify({ cwd: ROOT, ...input }) });
test('asked by Claude Code, the answer has the shape its manual wants; a command that is fine gets none', () => {
  const r = call('command', { tool_name: 'Bash', tool_input: { command: 'git add -A' } }),
    o = JSON.parse(r.stdout).hookSpecificOutput;
  assert.equal(r.status, 0);
  assert.deepEqual([o.hookEventName, o.permissionDecision], ['PreToolUse', 'deny']);
  assert.ok(o.permissionDecisionReason.length > 20);
  assert.equal(call('command', { tool_name: 'Bash', tool_input: { command: 'git status' } }).stdout, '');
});
test('a file just written is laid out and linted; what is wrong with it is said at once, and a file from elsewhere is left alone', () => {
  const f = path.join(ROOT, 'tools/dev/.guard-probe.mjs');
  try {
    fs.writeFileSync(f, 'export const  a=1\r\n');
    assert.equal(call('edit', { tool_input: { file_path: f } }).status, 0);
    assert.equal(fs.readFileSync(f, 'utf8'), 'export const a = 1;\r\n', 'neat, and its line ends are its own');
    fs.writeFileSync(f, 'export const a = nobodyMadeThis;\n');
    const r = call('edit', { tool_input: { file_path: f } });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /nobodyMadeThis/);
  } finally {
    fs.rmSync(f, { force: true });
  }
  assert.equal(call('edit', { tool_input: { file_path: 'C:/elsewhere/x.js' } }).status, 0);
});
test('Claude Code is told to ask the guards at three moments, through node alone and by the project’s own path', () => {
  const { hooks } = JSON.parse(read('.claude/settings.json'));
  for (const [when, what, tools] of [
    ['PreToolUse', 'command', /Bash.*PowerShell/],
    ['PostToolUse', 'edit', /Edit.*Write/],
    ['Stop', 'stop', null],
  ]) {
    const [g] = hooks[when];
    if (tools) assert.match(g.matcher, tools);
    assert.equal(g.hooks[0].command, 'node');
    assert.deepEqual(g.hooks[0].args, ['${CLAUDE_PROJECT_DIR}/tools/dev/guard.mjs', what, '--hook']);
  }
});

test('the test of every level is dealt out over eight hands: each level once, none left out', () => {
  const ids = Array.from({ length: 68 }, (_, i) => 'L' + i),
    hands = shares(ids, 8);
  assert.equal(hands.length, 8);
  assert.deepEqual(hands.flat().sort(), [...ids].sort());
  assert.ok(shares(['a', 'b'], 8).every((h) => h.length === 1), 'an empty hand would ask for every level');
});
