// WHAT A COMMAND MAY DO HERE. Reads a shell command the way a shell would (quotes, chains, `bash -c`, $( )) and says: nothing, ask the owner, or no.
// The rules are AGENTS.md's; tools/dev/guard.mjs asks them before a command runs, tests/guard.test.js feeds each one the mistake it exists for.
// It guards against forgetting, not against somebody who wants to get round it. Pure: files are read through `io`, so the tests can make them up.

/** heredoc bodies are text handed to a program, not commands */
const noHeredocs = (s) => s.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\s|$)/g, ' $3 ');
/** a PowerShell here-string is one piece of text */
const noHereStrings = (s) => s.replace(/@(['"])\r?\n[\s\S]*?\r?\n\1@/g, ' TEXT ');

/**
 * the simple commands in a line, each a list of words; `power` = PowerShell, where the backslash is a letter and the backtick escapes. A pipe keeps its place
 * in `pipes`: commands i and i + 1 are joined by one if pipes[i]
 */
export function split(line, power = false) {
  const s = power ? noHereStrings(line) : noHeredocs(line),
    out = [],
    pipes = [],
    inner = [],
    esc = power ? '`' : '\\';
  let words = [],
    w = null;
  const word = () => {
      if (w !== null) words.push(w);
      w = null;
    },
    end = (pipe = false) => {
      word();
      if (!words.length) return;
      out.push(words);
      pipes[out.length - 1] = pipe;
      words = [];
    };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === esc && i + 1 < s.length) {
      i++;
      if (s[i] !== '\n' && s[i] !== '\r') w = (w ?? '') + s[i];
    } else if (c === "'" || c === '"') {
      let j = i + 1,
        text = '';
      for (; j < s.length && s[j] !== c; j++) {
        if (c === '"' && s[j] === esc && j + 1 < s.length) j++;
        text += s[j];
      }
      if (c === '"') for (const m of text.matchAll(/\$\(([^()]*)\)/g)) inner.push(m[1]); // (what runs inside a quoted text runs)
      w = (w ?? '') + text;
      i = j;
    } else if (c === '#' && w === null) {
      while (i < s.length && s[i] !== '\n') i++;
      end();
    } else if (c === '>' || c === '<') {
      // where the output goes is no command, and `2>&1` is not a second one
      if (/^\d$/.test(w ?? '')) w = null;
      word();
      while (s[i + 1] === '>' || s[i + 1] === '&') i++;
    } else if ('\n;|&(){}'.includes(c)) {
      const two = s[i + 1] === c;
      end(c === '|' && !two);
      if (two && (c === '|' || c === '&')) i++;
    } else if (/\s/.test(c)) word();
    else w = (w ?? '') + c;
  }
  end();
  for (const q of inner) out.push(...split(q, power).out);
  return { out, pipes };
}

const base = (p) =>
  p
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .toLowerCase()
    .replace(/\.(exe|cmd|bat)$/, '');
/** short flags may stand together: -fd has an f in it */
const has = (args, letter, ...long) =>
  args.some((a) => long.some((l) => a === l || a.startsWith(l + '=')) || (letter && new RegExp(`^-[a-zA-Z]*${letter}`).test(a)));
const NO = (why) => ({ say: 'deny', why }),
  ASK = (why, look = false) => ({ say: 'ask', why, look });

/** jobs that take the machine for long: never covered by "the machine is free for a while" */
const LONG = /browser-check|browser-map|regen-all|clean-regen|render-ground|gate\d-bundle|(^|\/)bake\.mjs|audio-qa/;

function git(args, io) {
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) if (args[i] === '-C' || args[i] === '-c') i++;
  const [verb, ...a] = args.slice(i),
    stop = a.indexOf('--'),
    opts = a.filter((x, k) => x.startsWith('-') && x !== '-' && (stop < 0 || k < stop)),
    rest = a.filter((x, k) => !x.startsWith('-') || (stop >= 0 && k > stop)),
    all = rest.some((x) => ['.', './', '*', ':/', ':'].includes(x));
  if (verb === 'push') {
    if (has(opts, 'f', '--force', '--force-with-lease', '--mirror') || rest.some((r) => r.startsWith('+')))
      return NO('no force pushes: the history on GitHub is the backup');
    const to = rest.slice(1).map((r) => r.split(':').pop().replace('refs/heads/', '')),
      here = () => io.branch(),
      dest = to.length ? to.map((t) => (t === 'HEAD' ? here() : t)) : [here()];
    if (has(opts, '', '--all') || dest.some((d) => d === 'main' || d === 'master'))
      return ASK('this pushes to main, and the public website is built from main');
  }
  if (verb === 'add' && (has(opts, 'A', '--all') || has(opts, 'u', '--update') || all))
    return NO('add files by name: files of the owner lie in this folder that must never be committed');
  if (
    verb === 'commit' &&
    has(
      opts.filter((o) => !/^-[a-zA-Z]*m/.test(o) || /^-[a-zA-Z]*a[a-zA-Z]*m/.test(o)),
      'a',
      '--all',
    )
  )
    return NO('commit -a takes everything that changed, the files of others too: add files by name');
  if (verb === 'reset' && has(opts, '', '--hard')) return NO('reset --hard throws away work that is not committed, the files of others too');
  if (verb === 'clean' && has(opts, 'f', '--force') && !has(opts, 'n', '--dry-run')) return NO('git clean deletes files of the owner that git does not know');
  if ((verb === 'checkout' || verb === 'restore') && (all || (verb === 'checkout' && has(opts, 'f', '--force')))) {
    if (!(verb === 'restore' && has(opts, 'S', '--staged') && !has(opts, 'W', '--worktree')))
      return NO('this throws away everything that is not committed: name the one file');
  }
  if (verb === 'stash' && !['list', 'show'].includes(rest[0]))
    return NO('a stash takes the files of others with it: read an old version with `git show HEAD:<file>` or `git archive`');
  if (verb === 'commit') return { say: 'commit' };
  return null;
}

function script(file, args, io) {
  const f = file.replace(/\\/g, '/');
  if (f.endsWith('tools/dev/guard.mjs') && args[0] === 'free') return ASK(`the owner says the machine is free for looks at the game (${args[1] ?? '1h'})`);
  if (f.endsWith('vite.js')) return vite(args);
  const text = io.read(f);
  if (text === null || !/puppeteer|lockguard/.test(text) || /license-audit|savepng/.test(f)) return null;
  const long = LONG.test(f);
  return ASK(
    `${base(f)} opens a hidden browser${long ? ' and runs for long' : ''}: the owner says whether the machine is free (AGENTS.md, "Machine load")`,
    !long,
  );
}
const vite = (args) => (args[0] === 'build' || args.includes('--version') ? null : ASK('this starts a page server; the one on port 5173 is the owner’s own'));

/** one simple command: null, or what to say about it */
function one(words, io, power, depth) {
  let w = [...words];
  while (
    w.length &&
    (/^\w+=/.test(w[0]) || ['&', '!', 'time', 'nohup', 'env', 'command', 'exec', 'sudo', 'then', 'do', 'else', 'if', 'start'].includes(w[0].toLowerCase()))
  )
    w = w.slice(1);
  if (!w.length) return null;
  const name = base(w[0]),
    a = w.slice(1),
    low = a.map((x) => x.toLowerCase());
  if (['bash', 'sh', 'pwsh', 'powershell', 'cmd'].includes(name)) {
    const c = low.findIndex((x) => ['-c', '-lc', '/c', '-command'].includes(x));
    if (c >= 0) return judge(a.slice(c + 1).join(' '), io, { power: name.endsWith('sh') && name !== 'bash' && name !== 'sh', depth: depth + 1 });
    const low1 = a.findIndex((x) => x.replace(/\\/g, '/').endsWith('low.ps1'));
    return low1 >= 0 ? one(['node', ...a.slice(low1 + 2)], io, power, depth) : null; // (low.ps1 <where it writes> <what node runs>)
  }
  if (name === 'taskkill' && low.some((x) => /^\/{1,2}im$/.test(x)))
    return NO('never stop programs by name: it took the owner’s own browser with it once. Stop the one you started, by its number');
  if (name === 'pkill' || name === 'killall') return NO('never stop programs by name: stop the one you started, by its number');
  if ((name === 'stop-process' || name === 'spps' || (name === 'kill' && power)) && low.some((x) => /^-(n|na|nam|name|processname)$/.test(x)))
    return NO('never stop programs by name: stop the one you started, by its number');
  if (name === 'git') return git(a, io);
  if (name === 'npm' || name === 'pnpm' || name === 'yarn') {
    const [verb, what] = a.filter((x) => !x.startsWith('-'));
    if (verb === 'ci' || verb === 'clean-install')
      return NO('npm ci empties node_modules first, and other checkouts share it through a junction: use npm install');
    const line = (verb === 'run' || verb === 'run-script') && io.scripts()[what];
    return line ? judge(`${line} ${a.slice(a.indexOf(what) + 1).filter((x) => x !== '--').join(' ')}`, io, { depth: depth + 1 }) : null; // prettier-ignore
  }
  if (name === 'npx') return one(a.filter((x) => x !== '-y' && x !== '--yes'), io, power, depth); // prettier-ignore
  if (name === 'vite') return vite(a);
  if (name === 'node') {
    const k = a.findIndex((x) => /\.(mjs|js|cjs)$/.test(x));
    return k >= 0 && !a.slice(0, k).some((x) => x === '--test' || x === '--check') ? script(a[k], a.slice(k + 1), io) : null;
  }
  if ((name === 'rm' || name === 'remove-item' || name === 'rmdir') && (has(a, 'r', '--recursive') || low.some((x) => x.startsWith('-rec'))))
    if (a.some((x) => /(^|[\\/])node_modules[\\/]?$/.test(x)))
      return NO('node_modules may be a junction, and this would empty the real one behind it: take the junction away first (cmd /c rmdir)');
  return null;
}

/**
 * @returns {{say: 'ok'|'ask'|'deny', why?: string, commit?: boolean}} `io`: read(file) -> text or null, branch(), scripts(), free() -> may looks at the game run,
 * proven() -> have the slow checks passed over the source as it is
 */
export function judge(line, io, { power = false, depth = 0 } = {}) {
  if (depth > 4) return { say: 'ok' };
  const { out, pipes } = split(line, power);
  let ask = null,
    checked = false;
  for (let i = 0; i < out.length; i++) {
    const n = base(out[i][0] ?? '');
    if (n === 'get-process' || n === 'gps' || n === 'pgrep' || n === 'tasklist') {
      const byName =
        n !== 'get-process' && n !== 'gps' ? out[i].length > 1 : out[i].slice(1).some((x) => !/^-/.test(x)) && !out[i].some((x) => /^-id$/i.test(x));
      const next = pipes[i] ? base(out[i + 1]?.[0] ?? '') : '';
      if (byName && /^(stop-process|spps|kill|xargs)$/.test(next)) return NO('never stop programs by name: stop the one you started, by its number');
    }
    if (out[i].some((x) => /guard\.mjs$/.test(x)) && out[i].includes('commit')) checked = true;
    const v = one(out[i], io, power, depth);
    if (v?.say === 'deny') return v;
    if (v?.say === 'commit' && !checked && !io.proven())
      return NO(
        'the source changed and the slow checks have not passed over it as it is: run `node tools/dev/guard.mjs commit` first (or in the same line, before &&)',
      );
    if (v?.say === 'ask' && !(v.look && io.free())) ask ??= v;
  }
  return ask ?? { say: 'ok' };
}

/** a list dealt out like cards over `n` hands: everything once, no hand empty */
export const shares = (list, n) => Array.from({ length: Math.min(n, list.length) }, (_, k) => list.filter((_x, i) => i % n === k));
