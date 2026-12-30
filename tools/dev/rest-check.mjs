// IS ANYTHING LEFT OUT OF design/THE_REST.md? (node tools/dev/rest-check.mjs [file])
// The page plans the levels after the first five. This holds it to the game: every level once and in order, every monster steps forward somewhere, every gun on a
// road, every mod and every special ammunition in a secret, no part or ammunition before its gun, none first on a secret level, and no two neighbours with the
// same big trick. It says nothing about whether the plan is any good.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ENEMIES, WEAPONS, MODS, AMMO_LOADS } from '../../src/engine/defs.js';

const DONE = ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E1M04', 'C1E1M05', 'C1E1S01'];
// what levels 1 to 5 already hold
const BEFORE = { guns: ['flare', 'scattergun', 'rivet', 'arc', 'harpoon', 'fists', 'boathook', 'marlinspike', 'mallet'], mods: ['doublebarrel', 'spinup'], kinds: ['tollbearer', 'gaunt', 'bellhand', 'bulwark', 'marksman', 'gill', 'sexton'] }; // prettier-ignore
const GUN = { riveter: 'rivet', 'arc lamp': 'arc', harpoon: 'harpoon', carbine: 'carbine', scattergun: 'scattergun', 'flare cannon': 'flare', 'line-thrower': 'linethrower', chainsaw: 'chainsaw', 'tuning-fork': 'fork', 'fire axe': 'axe', mortar: 'mortar' }; // prettier-ignore
const KIND = { 'warden-graft': 'wardengraft', 'drone-gill': 'gill', 'graft-mother': 'graftmother', 'sub-cantor': 'subcantor', 'cradle feeder': 'feeder', 'brood vat': 'vat', 'bell node': 'bellnode', 'weeping mother': 'weeping', 'cantor acolyte': 'acolyte', 'vael civilian': 'vaelfolk', 'root anchor': 'rootanchor', 'root bell': 'rootbell', 'grand cantor': 'grandcantor', 'gate warden': 'gatewarden', 'hive cantor': 'hivecantor' }; // prettier-ignore

export function check(text, slots) {
  const faults = [],
    say = (s) => faults.push(s),
    levels = [...text.replaceAll('\r', '').matchAll(/^#### (C\w+) ([^\n]*)\n([\s\S]*?)(?=\n#{2,4} |$(?![\s\S]))/gm)].map((m) => ({
      id: m[1],
      body: m[3],
      secret: /S\d\d$/.test(m[1]),
    }));
  const ids = levels.map((l) => l.id),
    want = slots.filter((id) => !DONE.includes(id));
  for (const id of want) if (ids.filter((i) => i === id).length !== 1) say(`${id} stands here ${ids.filter((i) => i === id).length} times`);
  for (const id of ids) if (!want.includes(id)) say(`${id} is not a level to plan`);
  const guns = new Set(BEFORE.guns),
    mods = new Set(BEFORE.mods),
    loads = new Set(),
    kinds = new Set(BEFORE.kinds);
  let last = null;
  for (const l of levels) {
    const part = (re) => l.body.match(re)?.[1] ?? '',
      trick = part(/\*\*Big fight\*\* `(\w+)`/),
      road = part(/\*\*Road:\*\* (.*?)\s*\*\*Secret prize/).toLowerCase(),
      prize = part(/\*\*Secret prize:\*\* (.*)/).toLowerCase(),
      star = part(/\*\*Steps forward:\*\* (.*)/).toLowerCase();
    for (const [name, v] of Object.entries({ 'the one thing': part(/\*\*The one thing:\*\* (.*)/), trick, road, prize, star, layout: part(/\*\*Layout:\*\* (.*)/) })) if (!v) say(`${l.id} says nothing about: ${name}`); // prettier-ignore
    if (!l.secret) {
      if (trick === last) say(`${l.id}: the same big trick as the level before (${trick})`);
      last = trick;
    }
    for (const [name, g] of Object.entries(GUN))
      if (road.startsWith(name)) {
        if (guns.has(g)) say(`${l.id}: the ${g} is found twice`);
        if (l.secret) say(`${l.id}: a gun first on a secret level`);
        guns.add(g);
      }
    for (const [id, m] of Object.entries(MODS))
      if (prize.startsWith(m.name.toLowerCase())) {
        const spare = prize.includes('(spare)');
        if (spare !== mods.has(id)) say(`${l.id}: ${m.name} is ${spare ? 'a spare before the first' : 'there already'}`);
        if (!guns.has(m.gun)) say(`${l.id}: ${m.name} before its gun`);
        mods.add(id);
      }
    for (const [id, a] of Object.entries(AMMO_LOADS))
      if (prize.startsWith(a.name.toLowerCase() + ' for the ')) {
        const g = GUN[Object.keys(GUN).find((n) => prize.startsWith(`${a.name.toLowerCase()} for the ${n}`))];
        if (!a.guns.includes(g)) say(`${l.id}: there is no ${a.name} for that gun`);
        if (!guns.has(g)) say(`${l.id}: ${a.name} before the ${g}`);
        if (l.secret) say(`${l.id}: ammunition first on a secret level`);
        loads.add(`${id}/${g}`);
      }
    for (const k of Object.keys(ENEMIES)) {
      const name = Object.keys(KIND).find((n) => KIND[n] === k) ?? k;
      if (k === 'cantor' ? /(^|and )cantor \(boss\)/.test(star) : star.includes(name)) kinds.add(k);
    }
  }
  for (const g of Object.keys(WEAPONS)) if (!guns.has(g)) say(`no road has the ${g}`);
  for (const id of Object.keys(MODS)) if (!mods.has(id)) say(`no secret has the mod ${id}`);
  for (const [id, a] of Object.entries(AMMO_LOADS)) for (const g of a.guns) if (!loads.has(`${id}/${g}`)) say(`no secret has ${a.name} for the ${g}`);
  for (const k of Object.keys(ENEMIES)) if (!kinds.has(k)) say(`${k} never steps forward`);
  return { faults, levels: levels.length, guns: guns.size, mods: mods.size, loads: loads.size, kinds: kinds.size };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const slots = JSON.parse(fs.readFileSync('CAMPAIGN_MANIFEST.json', 'utf8')).maps.map((m) => m.id),
    r = check(fs.readFileSync(process.argv[2] ?? 'design/THE_REST.md', 'utf8'), slots);
  console.log(`${r.levels} levels, ${r.kinds} monsters, ${r.guns} weapons, ${r.mods} mods, ${r.loads} special ammunitions`);
  for (const f of r.faults) console.log('  MISSING OR WRONG  ' + f);
  if (r.faults.length) process.exitCode = 1;
  else console.log('nothing is left out');
}
