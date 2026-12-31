// THE GUARDS: what must not depend on anybody remembering it. For any AI and any person; Claude Code calls them by itself (.claude/settings.json).
//   node tools/dev/guard.mjs command "<a shell command>"   may this run here? (the rules: guard-rules.mjs)
//   node tools/dev/guard.mjs edit <file>                   after an edit: lint it, and lay it out if it was tidy before
//   node tools/dev/guard.mjs stop                          at the end of a turn: what changed since the last green is linted, type-checked and tested, 20 s at most
//   node tools/dev/guard.mjs commit                        before a commit: the same without the time limit, and the slow tests (about a minute and a half)
//   node tools/dev/guard.mjs free 2h                       the owner said the machine is free: looks at the game run without asking until then (long jobs still ask)
// Called by Claude Code with `--hook`, the question comes in as JSON and the answer goes out the way the hooks manual wants it.
/* global process, console */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { judge, shares } from './guard-rules.mjs';
import { isKnown } from './guard-reds.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  KEEP = path.join(ROOT, 'node_modules', '.guard'), // (out of git, and nobody's work)
  LIMIT = 20000,
  AT_ONCE = 3,
  CODE = /^(src|tools|tests|maps-src|maps-dev)\/.*\.(js|mjs)$/;
const hook = process.argv.includes('--hook'),
  [what, ...args] = process.argv.slice(2).filter((a) => a !== '--hook');

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const lines = (s) => s.split(/\r?\n/).filter(Boolean);
const read = (f) => {
  try {
    return fs.readFileSync(path.resolve(ROOT, f), 'utf8');
  } catch {
    return null;
  }
};
const recall = (name) => JSON.parse(read(path.join(KEEP, name + '.json')) ?? '{}'),
  keep = (name, o) => {
    fs.mkdirSync(KEEP, { recursive: true });
    fs.writeFileSync(path.join(KEEP, name + '.json'), JSON.stringify(o));
  };
const print = (files) => {
  const h = createHash('sha256');
  for (const f of [...files].sort()) h.update(f + '\0' + (read(f) ?? 'gone').replace(/\r\n/g, '\n') + '\0');
  return h.digest('hex').slice(0, 16);
};
/** the game's source as it lies there, new files too */
const source = () => print(lines(git('ls-files', '-co', '--exclude-standard', 'src')));
/** code that is not as it was at `since`, by its text and not by its line ends */
function changed(since) {
  const all = new Set([...lines(git('diff', '--name-only', since)), ...lines(git('ls-files', '-o', '--exclude-standard'))].filter((f) => CODE.test(f)));
  return [...all].filter((f) => read(f) !== null);
}

const io = {
  read,
  branch: () => git('rev-parse', '--abbrev-ref', 'HEAD').trim(),
  scripts: () => JSON.parse(read('package.json')).scripts,
  free: () => (recall('free').until ?? 0) > Date.now(),
  proven: () => !lines(git('status', '--porcelain', 'src')).length || recall('proven').source === source(),
};

// ---------------------------------------------------------------------------------------------------------------------------------- the checks
const running = new Set();
function run(argv, env = {}) {
  return new Promise((done) => {
    let out = '';
    const p = spawn(process.execPath, argv, { cwd: ROOT, windowsHide: true, env: { ...process.env, ...env } });
    running.add(p);
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', (code) => {
      running.delete(p);
      done({ code, out });
    });
  });
}
async function lint(files) {
  if (!files.length) return [];
  const { ESLint } = await import('eslint'),
    r = await new ESLint({ cwd: ROOT, warnIgnored: false }).lintFiles(files);
  return r.flatMap((q) => q.messages.map((m) => `${path.relative(ROOT, q.filePath).replace(/\\/g, '/')}:${m.line} ${m.message}`));
}
async function types() {
  const r = await run(['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json']);
  return r.code ? lines(r.out).slice(0, 12) : [];
}
const fails = (f, out) => {
  const names = [...out.matchAll(/^ *not ok \d+ - (.*)$/gm)].map((m) => m[1]).filter((n) => !n.endsWith('.test.js')),
    why = /^ *error: (?:\|-\s*\n)?\s*(.*)$/m.exec(out)?.[1] ?? '';
  return `${f}: ${names.slice(0, 3).join(' | ') || 'it stopped'}${why ? `\n    ${why.slice(0, 300)}` : ''}`;
};
/** the tests that change with these files: those files themselves, then the tests that import one, those with the fewest imports first */
function testsFor(files) {
  const mine = files.filter((f) => /^tests\/[^/]+\.test\.js$/.test(f)),
    names = files.filter((f) => !mine.includes(f)).map((f) => '../' + f),
    near = lines(git('ls-files', 'tests/*.test.js'))
      .filter((f) => !mine.includes(f))
      .map((f) => [f, read(f) ?? ''])
      .filter(([, s]) => names.some((n) => s.includes(`'${n}'`)))
      .map(([f, s]) => [f, s.split("from '../").length])
      .sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))
      .map(([f]) => f);
  return [...mine, ...near];
}
/** one test file; the one that plays every level, in eight parts side by side (one after the other it took 45 minutes) */
async function inParts(f) {
  const ask = (env) => run(['--test', '--test-reporter=tap', f], env);
  if (f !== 'tests/maps.test.js') return ask({});
  const ids = fs.readdirSync(path.join(ROOT, 'maps')).filter((m) => m.endsWith('.json')).map((m) => m.slice(0, -5)), // prettier-ignore
    got = await Promise.all(shares(ids, 8).map((some) => ask({ MAPS: some.join(',') })));
  return { code: got.find((r) => r.code)?.code ?? 0, out: got.map((r) => r.out).join('\n') };
}
/** `until` = the clock at which what still runs is dropped (it has not failed, it has not been asked) */
async function tests(files, until = Infinity) {
  const took = recall('took'),
    queue = until === Infinity ? [...files] : files.filter((f) => (took[f] ?? 0) < LIMIT * 0.6),
    skipped = files.filter((f) => !queue.includes(f)),
    bad = [],
    reds = JSON.parse(read('design/known-reds.json') ?? '{}');
  let over = false;
  const timer =
    until === Infinity
      ? null
      : setTimeout(
          () => {
            over = true;
            for (const p of running) p.kill();
          },
          Math.max(0, until - Date.now()),
        );
  const next = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      if (over) {
        skipped.push(f);
        continue;
      }
      const t = Date.now(),
        r = await inParts(f);
      if (over) {
        skipped.push(f);
        took[f] = Math.max(took[f] ?? 0, Date.now() - t);
      } else {
        took[f] = Date.now() - t;
        if (r.code && isKnown(f, r.out, reds)) console.error(`KNOWN RED ${f}: ${reds[f].why}`);
        else if (r.code) bad.push(fails(f, r.out));
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, next));
  clearTimeout(timer);
  keep('took', took);
  return { bad, skipped };
}

// ---------------------------------------------------------------------------------------------------------------------------------- the four moments
async function edit(file) {
  const f = path.relative(ROOT, path.resolve(file)).replace(/\\/g, '/');
  if (!CODE.test(f) || read(f) === null) return [];
  const prettier = await import('prettier'),
    { ignored } = await prettier.getFileInfo(path.join(ROOT, f), { ignorePath: path.join(ROOT, '.prettierignore') }),
    o = { ...(await prettier.resolveConfig(path.join(ROOT, f))), filepath: f, endOfLine: 'auto' };
  let was = null;
  try {
    was = git('show', 'HEAD:' + f);
  } catch {
    /* a new file */
  }
  if (!ignored && (was === null || (await prettier.check(was, o)))) {
    const s = read(f);
    try {
      const neat = await prettier.format(s, o);
      if (neat !== s) fs.writeFileSync(path.join(ROOT, f), neat);
    } catch {
      /* it does not parse: the linter says where */
    }
  }
  return lint([f]);
}
async function stop() {
  const last = recall('green'),
    head = git('rev-parse', 'HEAD').trim();
  let since = last.head ?? head;
  try {
    git('cat-file', '-e', since);
  } catch {
    since = head;
  }
  const files = changed(since),
    now = print(files);
  if (!files.length || last.files === now) return { bad: [], skipped: [], files: [] };
  const until = Date.now() + LIMIT,
    near = testsFor(files),
    [a, b, c] = await Promise.all([lint(files), files.some((f) => f.startsWith('src/engine/')) ? types() : [], tests(near, until)]),
    bad = [...a, ...b, ...c.bad];
  if (!bad.length) keep('green', { head, files: head === since ? now : print(changed(head)) });
  return { bad, skipped: c.skipped, files };
}
async function commit() {
  const files = changed('HEAD'),
    was = source(),
    slow = [
      'tests/code-health.test.js',
      'tests/repo-layout.test.js',
      ...(files.some((f) => /^src\/(render|game|audio|engine)\//.test(f)) ? ['tests/frame-loop.test.js'] : []),
    ],
    c = await tests([...new Set([...slow, ...testsFor(files).filter((f) => (recall('took')[f] ?? 0) < 60000)])]);
  if (!c.bad.length && source() === was) keep('proven', { source: was });
  return c.bad;
}

// ---------------------------------------------------------------------------------------------------------------------------------- who asks
const asked = hook ? JSON.parse(fs.readFileSync(0, 'utf8') || '{}') : {};
/** another folder's work is not this folder's business (a second checkout, the scratch folder) */
const here = !asked.cwd || !path.relative(ROOT, asked.cwd).startsWith('..');
if (what !== 'command' && what !== 'free') os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); // (the owner may be playing; what is started from here is as quiet)

if (what === 'command') {
  const line = hook ? (asked.tool_input?.command ?? '') : args.join(' '),
    v = judge(line, here ? io : { ...io, proven: () => true }, { power: asked.tool_name === 'PowerShell' });
  if (!hook) {
    console.log(v.say + (v.why ? ': ' + v.why : ''));
    process.exitCode = v.say === 'deny' ? 2 : 0;
  } else if (v.say !== 'ok')
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: v.say, permissionDecisionReason: v.why } }));
} else if (what === 'edit') {
  const f = hook ? asked.tool_input?.file_path : args[0],
    bad = f ? await edit(f) : [];
  if (bad.length) {
    console.error('The linter on what was just written:\n' + bad.slice(0, 12).join('\n'));
    process.exitCode = 2;
  }
} else if (what === 'stop') {
  const r = here ? await stop() : { bad: [], skipped: [], files: [] },
    text = `Broken at the end of the turn (${r.files.length} files changed since the last green):\n${r.bad.slice(0, 12).join('\n')}`;
  if (r.bad.length && asked.stop_hook_active)
    console.log(JSON.stringify({ systemMessage: text })); // (the second time: the owner reads it, and nothing loops)
  else if (r.bad.length) {
    console.error(text + '\nMend it. If you cannot, tell the owner plainly what is broken.');
    process.exitCode = 2;
  } else if (!hook) console.log(`green: ${r.files.length} files changed${r.skipped.length ? `; too slow for here, not asked: ${r.skipped.join(', ')}` : ''}`);
} else if (what === 'commit') {
  const bad = await commit();
  console.log(bad.length ? 'NOT READY TO COMMIT\n' + bad.join('\n') : 'ready to commit: the slow checks pass over the source as it is');
  process.exitCode = bad.length ? 1 : 0;
} else if (what === 'free') {
  const m = /^(\d+(?:\.\d+)?)(h|m)$/.exec(args[0] ?? '1h');
  if (!m) throw new Error('how long? 2h or 30m');
  const until = Date.now() + Math.min(12, m[2] === 'h' ? +m[1] : m[1] / 60) * 3600e3;
  keep('free', { until });
  console.log(`looks at the game may run until ${new Date(until).toLocaleTimeString()}; "guard.mjs free 0m" ends it`);
} else {
  console.error('node tools/dev/guard.mjs command|edit|stop|commit|free');
  process.exitCode = 1;
}
