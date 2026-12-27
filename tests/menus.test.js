// THE MENUS (2026-12-25). The title, the pages behind it and the results form are lettered in our own typefaces and stand in Port Marrow itself. What is held here is
// what slips back in by itself: a stock look, words a player should not read, a page that cannot be reached or left, a sign with a hole where a letter should be.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './helpers.js';
import { TITLE_SHOTS, TitleView, titlePose } from '../src/game/titleview.js';
import { hand, letter } from '../src/game/hand.js';
import { STAMP_AT, stampHtml } from '../src/game/stamp.js';
import { WEAPON_CARDS } from '../src/game/toasts.js';
import { PICKUPS, WEAPONS } from '../src/engine/defs.js';
import { OUT } from '../src/game/release.js';
import { UI } from '../src/game/ui.js';

test('firing before onboarding appears leaves the controls card scheduled', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let hidden = true;
  let shown = 0;
  const card = {
    classList: {
      add: () => {
        hidden = true;
      },
      remove: () => {
        hidden = false;
      },
      contains: () => hidden,
    },
  };
  globalThis.document = { getElementById: () => card };
  t.after(() => {
    delete globalThis.document;
  });

  const ui = Object.create(UI.prototype);
  ui.controls('Journal and controls', 4000, 24000, () => {
    shown++;
  });
  ui.controlsHide({ onlyVisible: true });
  assert.equal(shown, 0);
  t.mock.timers.tick(4000);
  assert.equal(hidden, false);
  assert.equal(shown, 1);
  ui.controlsHide({ onlyVisible: true });
  assert.equal(hidden, true);
});

test('results hide the campaign Locker on replay and let a failed carry save be retried at the release gate', (t) => {
  const elements = new Map();
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, { classList: { add() {}, remove() {}, toggle() {} }, style: {}, dataset: {} });
    return elements.get(id);
  };
  globalThis.document = { body: { dataset: {} }, getElementById: element, querySelectorAll: () => [] };
  t.after(() => {
    delete globalThis.document;
  });
  const ui = Object.assign(Object.create(UI.prototype), { strike() {}, survey() {}, locker() {} });
  const result = {
    mapName: 'Customs Hall',
    stats: { kills: 1, secrets: 0, time: 10, items: 0, total: { enemies: 1, secrets: 0, items: 0 } },
    rank: 'A',
    gain: 6,
    soon: { name: 'The next level', kept: false },
  };
  ui.show('complete', { ...result, replay: true });
  assert.equal(element('locker-box').hidden, true);
  assert.doesNotMatch(element('rank-line').innerHTML, /salvage/i);
  ui.show('complete', { ...result, carrySaveFailed: true });
  assert.equal(element('locker-box').hidden, false);
  assert.equal(element('btn-savepoint').style.display, '');
  assert.doesNotMatch(element('complete-soon').innerHTML, /wait for it/);
});

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'),
  css = read('src/game/menus.css').replace(/\/\*[\s\S]*?\*\//g, ''),
  html = read('index.html'),
  between = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a))),
  plain = (t) => t.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&');

/** what a stock menu looks like, as rules on a style sheet: each entry is a complaint and what it looks for */
function slop(sheet) {
  const out = [],
    say = (what, m) => m && out.push(`${what}: ${m[0].slice(0, 90)}`);
  say('a bar down the left', /border-left:\s*(?!0)(?!1px)\d+px[^;}]*/.exec(sheet));
  for (const m of sheet.matchAll(/letter-spacing:\s*(-?[\d.]+)em/g)) if (+m[1] >= 0.08) say('letters set wide apart', m);
  for (const m of sheet.matchAll(/(?:font-size:|font:[^;}]*?)(?:clamp\()?\b(\d+(?:\.\d+)?)px/g)) if (+m[1] < 13) say('text under 13 px', m);
  say('the lamp-teal of the Hush', /#3fffe0|var\(--teal\)/i.exec(sheet));
  say('a word that glows', /text-shadow:\s*0 0 \d+px (?!#000)[^;}]*/.exec(sheet));
  say('letters filled with a gradient', /background-clip:\s*text/.exec(sheet));
  say('glass', /backdrop-filter/.exec(sheet));
  say('a rounded card', /border-radius:\s*(?!0)[\d.]+(?:px|em|rem)/.exec(sheet));
  for (const m of sheet.matchAll(/font(?:-family)?:[^;}]*/g))
    if (/"(?!Marrow (?:Worn|Paint|Print|Pen)")[^"]+"/.test(m[0]) || /\b(Inter|Roboto|Arial|Helvetica|Orbitron|system-ui|monospace)\b/.test(m[0]))
      say('a stock typeface', m);
  return out;
}

test('no stock look comes back into the menus, and the rule can see one when it does', () => {
  assert.deepEqual(slop(css), []);
  const bad = {
    'a bar down the left': 'a{border-left:3px solid #fff}',
    'letters set wide apart': 'a{letter-spacing:.34em}',
    'text under 13 px': 'a{font:400 11px/1 var(--ui)}',
    'the lamp-teal of the Hush': 'a{color:var(--teal)}',
    'a word that glows': 'a{text-shadow:0 0 22px #3f9}',
    'a stock typeface': 'a{font-family:Inter,sans-serif}',
    'a rounded card': 'a{border-radius:12px}',
  };
  for (const [what, sheet] of Object.entries(bad))
    assert.ok(
      slop(sheet).some((s) => s.startsWith(what)),
      what,
    );
});

test("the older pages in index.html keep the small-print rule too, and no page of the menus is lit in the Hush's teal", () => {
  const own = html.slice(0, html.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.deepEqual(
    slop(own).filter((s) => s.startsWith('text under')),
    [],
  );
  assert.match(css, /\.screen:not\(#screen-ending\),#ending-tally\{--teal:var\(--ochre\)\}/);
});

test('the four typefaces are the ones their script draws', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools/type/marrow.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(out.match(/^ok /gm).length, 4, out);
});

/** the characters a TrueType file has a drawing for (its cmap table, format 4) */
function letters(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/type', file)),
    tables = Object.fromEntries(
      Array.from({ length: b.readUInt16BE(4) }, (_, i) => 12 + i * 16).map((o) => [b.toString('latin1', o, o + 4), b.readUInt32BE(o + 8)]),
    ),
    s = tables.cmap + b.readUInt32BE(tables.cmap + 8),
    n = b.readUInt16BE(s + 6) / 2,
    has = new Set();
  assert.equal(b.readUInt16BE(s), 4);
  for (let i = 0; i < n; i++) {
    const end = b.readUInt16BE(s + 14 + i * 2),
      from = b.readUInt16BE(s + 16 + n * 2 + i * 2);
    for (let c = from; c <= end && c < 0xffff; c++) has.add(String.fromCharCode(c));
  }
  return has;
}
const FACES = Object.fromEntries(['worn', 'paint', 'print', 'pen'].map((id) => [id, letters(`marrow-${id}.ttf`)])),
  // (the worn capitals have no marks of their own: the same hand's sound letters step in for those, as menus.css says)
  missing = (face, text) =>
    [...new Set(Array.from(text).filter((c) => !/\s/.test(c) && !FACES[face].has(c) && !(face === 'worn' && FACES.paint.has(c))))].join('');

test('every sign can be painted: no level, gun or button holds a letter the brush has no drawing for', () => {
  assert.match(css, /--worn:"Marrow Worn","Marrow Paint"/);
  const holes = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'maps')).filter((f) => f.endsWith('.json'))) {
    const { name } = JSON.parse(read('maps/' + f));
    for (const [face, text] of [
      ['worn', name.toUpperCase()], // the card at the start and the loading page
      ['paint', hand(name)],
      ['pen', name + ', cleared'], // the results form
    ]) {
      const m = missing(face, text);
      if (m) holes.push(`${f} ${name} (${face}): ${m}`);
    }
  }
  for (const w of Object.values(WEAPONS)) if (w.name && missing('pen', w.name)) holes.push(w.name);
  for (const m of html.matchAll(/<(button|h2)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const text = plain(m[2].replace(/<small[\s\S]*?<\/small>/g, '')).trim();
    if (missing('paint', text)) holes.push(`${text.slice(0, 60)}: ${missing('paint', text)}`);
  }
  // what the clerk fills in: figures, the marks between them, both cases
  for (const t of ['9:26 (gold 5:50 · par 11:40)', '104, mostly your own blast', '14 sent back · 3 shot out of the sky', '61% on target', '85 / 85'])
    assert.equal(missing('pen', t), '', t);
  assert.deepEqual(holes, []);
  assert.equal(missing('paint', 'Ω'), 'Ω', 'the check sees a letter that is not there');
});

test('a signwriter never paints the same letter twice running, and the page still says the plain word', () => {
  assert.equal(hand('Settings'), 'SETtINGs');
  assert.equal(hand('Settings').toLowerCase(), 'settings');
  const el = { setAttribute: (k, v) => (el[k] = v) };
  letter(el, 'New game');
  assert.equal(el['aria-label'], 'New game');
  assert.equal(el.textContent.toUpperCase(), 'NEW GAME');
});

test('the title says what a player needs and nothing a developer would: no wall before it, no notes to testers, the small print stays small', () => {
  const title = between('<div id="screen-title"', '<div id="screen-settings"').replace(/<div id="dev-levels"[\s\S]*?<\/div>/, '');
  assert.doesNotMatch(plain(title), /tester|release candidate|\bbeta\b|\bbuild\b|\bbug|version|prototype|TODO/i);
  const main = Array.from(between('<div id="tm-main"', '<div id="tm-play"').matchAll(/id="(btn-[a-z-]+)"/g), (m) => m[1]);
  assert.deepEqual(main, ['btn-continue', 'btn-play', 'btn-maps', 'btn-settings-title', 'btn-extras']);
  const play = between('<div id="tm-play"', '<div id="training-offer"');
  for (const d of ['easy', 'normal', 'hard']) assert.ok(play.includes(`id="btn-${d}"`), d + ' is one press from Play');
  assert.match(title, /id="small-print"/);
  for (const id of ['tm-play', 'training-offer', 'tm-extras'])
    assert.match(html, new RegExp(`id="${id}" class="signs hidden"`), id + ' waits until it is asked for');
  assert.ok(OUT.length && html.includes('id="complete-soon"'), 'the end of what is out says so on the form');
});

test('every page can be left by its own button and by Esc, and goes back to where it was opened from', () => {
  const main = read('src/game/main.js'),
    pages = /const PAGES = \[([^\]]*)\]/.exec(main)[1];
  for (const p of ['settings', 'licences']) {
    assert.ok(pages.includes(`'${p}'`), p);
    for (const id of [`screen-${p}`, `btn-${p}`, `btn-${p}-title`, `btn-${p}-back`]) assert.equal(html.split(`id="${id}"`).length - 1, 1, id);
  }
  const back = main.slice(main.indexOf('function menuBack()'), main.indexOf('function closeRecord()'));
  for (const s of ['closePage()', "'terms'", "'maps'", "titleMenu('main')"]) assert.ok(back.includes(s), s);
  assert.match(main, /'Escape'[^\n]*\n\s*if \(menuBack\(\)\)/);
  assert.match(main, /'Pad1'\) && menuBack\(\)/, 'and by the pad');
});

// ---- the harbour behind it
const shot = TITLE_SHOTS.C1E1M01,
  fakeView = (id = 'C1E1M01') => ({
    map: { id },
    world: { time: 0, map: { cell: 2 }, targets: { bell: {} } },
    poses: [],
    drawn: 0,
    setCinematic(p) {
      this.poses.push(p);
    },
    render() {
      this.drawn++;
    },
  });

test('the camera of the title: it breathes and never wanders, a tall window looks at the bell, and it is still for whoever asked for no motion', () => {
  const poses = Array.from({ length: 400 }, (_, i) => titlePose(shot, i / 4, 16 / 9)),
    reach = (k) => Math.max(...poses.map((p) => p[k])) - Math.min(...poses.map((p) => p[k]));
  assert.ok(reach('x') + reach('z') > 0.5 && reach('x') <= 1.01 && reach('z') <= 1.01, 'half a metre to a side');
  assert.ok(reach('yaw') < 0.08);
  assert.deepEqual(titlePose(shot, 3, 16 / 9, 2, true), titlePose(shot, 31, 16 / 9, 2, true));
  // the bell hangs over cell 27: a phone held upright turns to it
  assert.ok(titlePose(shot, 0, 390 / 844).yaw < titlePose(shot, 0, 16 / 9).yaw - 0.3);
});

test('the painting stays until the harbour is drawn; a level without a shot keeps it; a slow computer keeps its last picture', () => {
  const said = [],
    t = new TitleView((on) => said.push(on));
  assert.equal(t.step(fakeView('C2M05'), 0.016), false);
  assert.deepEqual(said, [false], 'nothing is shown of a level that was never framed');
  const v = fakeView();
  assert.equal(t.step(v, 0.016), true);
  assert.deepEqual(said, [false, true]);
  for (let i = 0; i < 120; i++) t.step(v, 1 / 120);
  assert.ok(v.drawn <= 33, `thirty pictures a second at most (${v.drawn})`);
  assert.ok(v.world.time > 0.9 && v.world.time < 1.1, 'the water and the lamps keep their own time');
  for (let i = 0; i < 40; i++) t.step(v, 0.3);
  const n = v.drawn;
  for (let i = 0; i < 40; i++) t.step(v, 0.3);
  assert.equal(v.drawn, n, 'it stopped drawing');
  t.step(v, 0.3, { redraw: true });
  assert.equal(v.drawn, n + 1, 'but a window that changed is drawn once more');
  t.reset();
  assert.equal(said.at(-1), false, 'and the painting is back when a level takes the view');
});

test('no motion means one picture, and pointing at a difficulty moves the bell without a sound, now and then', () => {
  const t = new TitleView(),
    v = fakeView();
  for (let i = 0; i < 200; i++) t.step(v, 0.02, { still: true });
  assert.equal(v.drawn, 1);
  const m = new TitleView();
  assert.ok(!m.sway(v), 'no harbour yet, no bell');
  m.step(v, 0.04);
  assert.equal(m.sway(v), true);
  assert.equal(v.world.targets.bell.soft, true);
  assert.equal(m.sway(v), false, 'a hand that runs over the three words does not start a carillon');
  for (let i = 0; i < 80; i++) m.step(v, 0.04);
  assert.equal(m.sway(v), true);
});

test('the view goes to the level as it came: the camera of the title is taken off it before anything is played', () => {
  const main = read('src/game/main.js'),
    start = main.indexOf('behind.reset()');
  assert.ok(start > 0 && /setCinematic\(null\)/.test(main.slice(start - 400, start + 200)));
});

// ---- the form
test('the rank is stamped in ink of its own, and an unknown one is the lowest', () => {
  for (const r of ['S', 'A', 'B', 'C']) {
    const s = stampHtml(r);
    assert.ok(s.includes(`aria-label="Rank ${r}"`) && s.includes('PORT MARROW'), r);
    assert.match(css, new RegExp(`\\.rank\\.r-${r}\\{color:#`));
  }
  assert.ok(stampHtml('<b>').includes('aria-label="Rank C"'));
  // the sound falls where the ink does: the drawing's delay and length, to a hundredth
  const [, len, at] = /\.struck \.rank\{animation:struck (\.\d+)s [^}]*? (\.\d+)s backwards/.exec(css),
    lean = +/\.struck \.lean\{animation:struck \.\d+s [^}]*? (\.\d+)s backwards/.exec(css)[1];
  assert.ok(Math.abs(+at + +len - STAMP_AT[0]) < 0.011 && Math.abs(lean + +len - STAMP_AT[1]) < 0.011);
  assert.match(css, /body\.reduced-motion #screen-complete\.struck/);
});

test('a form is stamped once: buying something at the locker, or coming back from the save, does not bring the stamp down again', async () => {
  const { UI } = await import('../src/game/ui.js'),
    el = { on: null, classList: { toggle: (_, on) => (el.on = on) } },
    was = [globalThis.document, globalThis.setTimeout];
  globalThis.document = { getElementById: () => el };
  globalThis.setTimeout = (f) => f();
  try {
    let n = 0;
    const ui = { screen: 'complete', h: { sound: (s) => (assert.equal(s, 'ui_stamp'), n++) } },
      stats = {};
    UI.prototype.strike.call(ui, { stats });
    assert.deepEqual([n, el.on], [1, true]);
    UI.prototype.strike.call(ui, { stats });
    assert.deepEqual([n, el.on], [1, false]);
    UI.prototype.strike.call(ui, { stats: {}, lean: { n: 9 } });
    assert.deepEqual([n, el.on], [3, true], 'a new watch: the rank, and LEAN with its own');
  } finally {
    [globalThis.document, globalThis.setTimeout] = was;
  }
});

test('one thing has one name: a gun is called the same on its card, in the hand and on the form, and armour is spelled one way', () => {
  for (const [kind, [name]] of Object.entries(WEAPON_CARDS)) assert.equal(name, WEAPONS[PICKUPS[kind].weapon].name, kind);
  const shown = plain(html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, ''));
  assert.doesNotMatch(shown, /\barmor\b/i);
});

test('what your hand is on can be read: dark letters only ever come with the ochre stroke behind them (the owner, 2026-12-27: "hard to see the words")', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/game/menus.css'), 'utf8'),
    rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]),
    boards = rules.filter(([s, b]) => /var\(--board\)/.test(b) && !/hover|disabled/.test(s)).map(([s]) => s.split('\n').at(-1).trim());
  assert.ok(boards.length >= 3, 'the buttons that are painted boards');
  for (const s of boards.filter((q) => !q.includes(','))) {
    const hover = rules.filter(([q]) => q.startsWith(s + ':is(') && q.includes(':hover'));
    for (const [q, b] of hover) if (/color:var\(--pitch\)/.test(b)) assert.match(b, /background:(var\(--stroke\)|#efe4c8)/, q);
  }
});
