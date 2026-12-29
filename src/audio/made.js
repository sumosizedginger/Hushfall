// The sounds the owner has said yes to, out of the foundry (foundry/*.js) and into the game. A foundry sound is worked out sample by sample, which takes 5 to
// 40 ms: far too long in the middle of a fight. So each is made ONCE, a few takes of it, while the player is still in the menus (`warm`), and played from
// memory after that. Asked for before it is ready, the old recipe plays instead: a sound may be the old one, it is never missing and never a stutter.
import { Kit, level, trim } from './foundry/dsp.js';
import { THIRD } from './foundry/third.js';
import { FOURTH } from './foundry/fourth.js';

export const TAKES = 3;
/** id -> [the take the owner picked, how loud: the loudness of the recipe it replaces, measured, so the mix stays as it was] */
export const MADE = {
  gaunt_screech: [3, 0.086], // "Cable snap", 2026-12-28
  ringer_die: [1, 0.13], // "Dropped"
  pod_burst: [2, 0.174], // "The rip"
  wheeze_windup: [2, 0.049], // "Bell hauled up"
  gaunt_lunge: [2, 0.058], // "Sprung trap"
  enemy_die: [2, 0.143], // "The iron comes off him"
  warden_roar: [1, 0.107], // "Anchor let go"
  pod_stir: [2, 0.091], // "Skin stretched"
  room_flash: [3, 0.398], // "Every wire in the room"
  pod_hurl: [3, 0.045], // "Out of a mortar"
  sky_pop: [3, 0.135], // "Struck like a target"
  bell_shiver: [2, 0.012], // "Hanging chains"
  small_bell: [2, 0.062], // "Cracked in half"
  gull_shot: [3, 0.059], // "Out like a pillow" (gull_cry: they kept the old one)
};
const TAKES_OF = { ...THIRD, ...FOURTH };
/** one take as plain samples, at the loudness it is played at */
export function make(id, take, rate = 44100) {
  const [v, loud] = MADE[id],
    x = TAKES_OF[id][v][1](new Kit(rate, take * 7 + v));
  return level(trim(x, rate), rate, loud);
}

const shelves = new WeakMap(); // (one set of buffers for each audio context)
const shelf = (c) => {
  let s = shelves.get(c);
  if (!s) shelves.set(c, (s = new Map()));
  return s;
};
function put(c, id, take) {
  const x = make(id, take, c.sampleRate),
    b = c.createBuffer(1, x.length, c.sampleRate);
  b.getChannelData(0).set(x);
  const s = shelf(c);
  if (!s.has(id)) s.set(id, []);
  s.get(id)[take] = b;
}
/** makes them all, one at a time with a breath between, so no frame waits for it. `later` = how to wait (a test passes its own) */
export function warm(c, later = (fn) => setTimeout(fn, 25)) {
  const todo = [];
  for (let k = 0; k < TAKES; k++) for (const id of Object.keys(MADE)) todo.push([id, k]);
  const next = () => {
    if (!todo.length || c.state === 'closed') return;
    put(c, ...todo.shift());
    later(next);
  };
  later(next);
}
/** the recipe of synth.js that plays them; `old` is what plays until they are ready */
export function madeSfx(old) {
  const out = {};
  for (const id of Object.keys(MADE)) {
    const before = old[id];
    let last = -1;
    out[id] = (c, dest, t, o) => {
      const takes = shelf(c).get(id)?.filter(Boolean);
      if (!takes?.length) return before(c, dest, t, o);
      let k = Math.floor(o.r() * takes.length) % takes.length;
      if (k === last) k = (k + 1) % takes.length; // never the same one twice running
      last = k;
      const s = c.createBufferSource();
      s.buffer = takes[k];
      s.connect(dest);
      s.start(t);
      return takes[k].length / c.sampleRate;
    };
  }
  return out;
}
