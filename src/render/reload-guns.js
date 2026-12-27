// EVERY GUN'S RELOAD, as motion. The times are the steps of engine/clips.js (a hand is there when the count changes and the sound is heard).
// The eye, not the grip, places the gun: `frame` puts the place being worked on in the lower middle of the picture.
import { clamp01, add, knock, ring, bump, homeOf, place, falling, smoke, BELT, TIPS, TWO, handAt, heldBy, frame, REST, track, since } from './reload-kit.js';

import { CLIPS } from '../engine/clips.js';

/** the score: at which beat of its motion each step of the table falls, in the table's order, and where the motion ends */
export const BEATS = {
  flare: { open: [0.16, 0.3], dryOpen: [0.16, 0.3, 0.52], one: [0.2, 0.32], close: [0.13, 0.28] },
  scattergun: { quick: [0.15, 0.23, 0.62, 0.9, 1.12], dry: [0.15, 0.23, 0.7, 0.75, 1.12, 1.35] },
  rivet: { quick: [0.3, 0.9, 1.12, 1.5], dry: [0.32, 0.92, 1.12, 1.48, 1.95] },
  harpoon: { open: [0.26, 0.42], dryOpen: [0.3, 0.55], one: [0.28, 0.42], close: [0.2, 0.4] },
  arc: { quick: [0.32, 0.86, 1.06, 1.35], dry: [0.4, 0.98, 1.18, 1.42, 1.75] },
  carbine: { quick: [0.27, 0.82, 1, 1.35], dry: [0.27, 0.84, 1, 1.38, 1.5, 1.85] },
  linethrower: { dry: [0.62, 0.84, 1.02, 1.3] },
  mortar: { dry: [0.86, 1.12, 1.5, 2] },
};
const beat = (rl, name) => BEATS[rl.gun][rl.seg][(CLIPS[rl.gun].each ?? CLIPS[rl.gun])[rl.seg].steps.findIndex((s) => s[1] === name)] ?? 0;

const PI = Math.PI;
const BELT_HOLD = [...BELT, 0.2, -0.2, 1.2], // at the belt, a hand already closing on the next one
  NEAR = [-0.31, -0.5, 0.12, 0.2, -0.2, 1.2]; // a handful taken at once: just under the picture, between one round and the next

/**
 * SWAP A MAGAZINE (a drum, a cell): grab it, tear it loose (the gun comes a little way with it, then springs back), let it fall, fetch a full one, line it
 * up, drive it in, hit it. S: seat = the middle of the thing on the gun; grip, rot = how the hand holds it; pull = which way it comes off; twist = its
 * turn in the lock; slap = the hand before and after the blow, seen from the seat; after = what the left hand does next (the empty gun's extra step)
 */
function swap(rig, t, rl, S) {
  const P = rig.parts,
    at = (off, rx = 0) => handAt(add(S.seat, off), [S.rot[0] + rx, S.rot[1], S.rot[2]], S.grip),
    k = (v, n) => v.map((x) => x * n),
    step = (name) => beat(rl, name),
    out = step('out'),
    inn = step('in'),
    hit = step('slap') || step('lock'),
    T = BEATS[rl.gun][rl.seg].at(-1),
    tw = S.twist ?? 0,
    tilt = S.tilt ?? 0,
    home = homeOf(rig.L),
    hard = rl.v === 1 ? 1.6 : 1,
    miss = rl.v === 2 ? bump(t, inn - 0.24, inn - 0.05) : 0,
    blow = (n) => handAt(add(S.seat, S.slap[n]), S.slapRot ?? S.rot, S.slapRot ? [0, -0.03, -0.03] : S.grip),
    keys = [
      [0.02, home],
      [out - 0.12, at([0, 0, 0]), 'soft'],
      [out - 0.06, at([0, 0, 0], tw)],
      [out, at(k(S.pull, 0.4), tw + tilt * 0.4), 'snap'],
      [out + 0.07, at(S.pull, tw + tilt)],
      [out + 0.22, BELT_HOLD],
      [inn - 0.3, BELT_HOLD],
      [inn - 0.1, at(k(S.pull, 0.55), tw + tilt), 'soft'],
      [inn - 0.06, at(k(S.pull, 0.5), tw + tilt * 0.6)],
      [inn, at([0, 0, 0], tw), 'snap'],
    ];
  if (S.slap) keys.push([inn + 0.04, at([0, 0, 0])], [hit - 0.07, blow(0), 'soft'], [hit, blow(1), 'snap'], [hit + 0.05, blow(1)]);
  else keys.push([hit - 0.06, at([0, 0, 0], tw)], [hit, at([0, 0, 0]), 'snap'], [hit + 0.06, at([0, 0, 0])]);
  if (S.after) keys.push(...S.after.keys);
  keys.push([T - 0.06, home]);
  let L = track(t, keys);
  if (miss) L = add(L, [0.02 * miss, -0.02 * miss, 0.03 * miss, 0.3 * miss, 0, 0]);
  // the hand swings: out and round on its way to the belt, up from below with the wrist turning over as the full one comes
  const away = bump(t, out + 0.07, out + 0.22),
    back = bump(t, inn - 0.3, inn - 0.1);
  L = add(L, [-0.035 * away - 0.045 * back, 0.012 * away - 0.02 * back, 0.02 * away + 0.03 * back, -0.25 * away + 0.35 * back, 0, 0.3 * away - 0.25 * back]);
  if (S.after?.live) L = S.after.live;
  const inHand = (o) => place(o, [...heldBy(L, S.grip), L[3] - S.rot[0], 0, 0]);
  if (t < out - 0.12) place(P.mag, S.seat);
  else if (t < out + 0.07) inHand(P.mag);
  else if (t < inn) falling(P.mag, since(t, out + 0.07), [...add(S.seat, S.pull), tw + tilt, 0, 0], S.toss, S.spin);
  else place(P.mag, [...S.seat, S.slap ? 0 : tw * (1 - clamp01((t - hit + 0.06) / 0.06)), 0, 0]);
  if (t > inn - 0.32 && t < inn) inHand(P.next);
  else P.next.visible = false;
  /*
   * THE GUN IS NEVER STILL: it is a weight in her right hand. She rolls it so that the lock shows, it springs up when the old magazine leaves it,
   * she turns the empty well to her eye while the left hand is away, brings the gun down to meet the full one, and it sinks when it has it. Then it is
   * rolled over for the bolt, and thrown back to the shoulder.
   */
  const mid = (out + inn) / 2,
    last = S.buzz < 9 ? S.buzz + 0.04 : S.after ? S.after.keys.at(-1)[0] + 0.02 : hit + 0.08,
    gun = track(t, [
      [0, REST],
      [out - 0.2, add(S.up(), [0.004, -0.012, 0, -0.05, 0, 0]), 'soft'],
      [out - 0.06, S.up()],
      [out + 0.13, add(S.up(S.light), [0, 0.02, 0.006, 0, 0, 0]), 'over'],
      [mid + 0.06, add(S.up(S.show), [0, 0.004, 0.022, 0, 0, 0])],
      [inn - 0.1, add(S.up(S.meet), [0, 0.012, 0, 0, 0, 0])],
      [inn, S.up(), 'snap'],
      [inn + 0.07, add(S.up(), [0.002, -0.016, 0, -0.03, 0, 0.02]), 'soft'],
      [hit, S.up()],
      [hit + 0.08, S.up()],
      ...(S.buzz < 9 ? [[last, add(S.up(S.show), [0, 0.01, 0.01, 0, 0, 0])]] : []), // (she watches the lamp come back)
      ...(S.after
        ? [
            [S.after.from + 0.1, S.after.gun, 'soft'],
            [S.after.keys.at(-1)[0] + 0.02, S.after.gun],
          ]
        : []),
      [T - 0.3 * (T - last), [0.002, -0.014, 0.004, -0.045, 0.01, 0.03]], // down into the shoulder, a little too far, and up
      [T, rl.v === 3 ? [-0.01, 0.004, 0, 0.01, 0, 0.05] : REST],
    ]),
    j = S.jolt,
    torn = bump(t, out - 0.05, out + 0.03) - 0.6 * knock(t, out + 0.03, 0.14),
    push = knock(t, inn, 0.13),
    slam = hard * ring(t, hit, 0.22, 30),
    after = S.after ? ring(t, S.after.keys.at(-1)[0], 0.18, 34) : 0,
    buzz = t > (S.buzz ?? 1e9) && t < S.buzz + 0.2 ? Math.sin(t * 190) * 0.004 : 0;
  return {
    gun: add(gun, [...j.map((v, i) => v * (push + slam - torn) + (i === 3 ? 0.03 * after : i === 5 ? 0.02 * after : 0) + (i < 2 ? buzz : 0))]),
    L,
    shape: t < 0.06 || t > T - 0.12 ? 'glove' : S.after && t > S.after.from ? S.after.shape : S.slapRot && t > inn + 0.06 ? 'flat' : 'cup',
  };
}

/**
 * FED ONE AT A TIME (flares, bolts): the gun is opened and stays open in her right hand, each round comes up from the belt and goes in, and the trigger may
 * stop it after any of them. S: up = the gun while it is open; gate(0..1) = its door; line, seat, clear = the hand before, at and after the push
 */
function fed(rig, t, rl, S) {
  const P = rig.parts,
    seg = rl.seg,
    opening = seg === 'open' || seg === 'dryOpen',
    T = BEATS[rl.gun][seg].at(-1),
    [round] = P.fresh,
    inn = opening ? 0 : BEATS[rl.gun].one[0];
  let L,
    gun,
    shape = 'pinch';
  round.visible = false;
  if (P.husk) P.husk.visible = false;
  if (opening) {
    const at = S.open;
    S.gate(
      track(t, [
        [at - 0.07, [0]],
        [at, [1.12], 'snap'],
        [at + 0.08, [1]],
      ])[0],
    );
    L = track(t, [
      [at - 0.01, S.home],
      [T, NEAR],
    ]);
    if (t < at + 0.06) shape = 'glove';
    gun = track(t, [
      [0, REST],
      [at - 0.03, add(S.up, [0, 0.01, 0, 0.05, 0, 0]), 'soft'],
      [T, S.up],
    ]);
    const c = ring(t, at, 0.18, 34);
    gun = add(gun, [0, -0.007 * c, 0.006 * c, 0.04 * c, 0, 0.02 * c]);
    if (P.husk && seg === 'dryOpen') {
      // a jerk of the gun and the burnt one is out
      const hit = BEATS[rl.gun].dryOpen[1];
      gun = add(gun, [0, 0, 0.035 * bump(t, hit - 0.09, hit + 0.07), 0.16 * bump(t, hit - 0.09, hit + 0.07), 0, 0]);
      if (t > hit - 0.02) falling(P.husk, since(t, hit - 0.02), S.husk, [-0.25, 0.7, 1.5], [-9, 3, 2]);
    }
  } else if (seg === 'one') {
    S.gate(1);
    const v = (rl.v + rl.i) % 4, // no two rounds alike
      miss = rl.v === 2 && rl.i === 1 ? bump(t, inn - 0.12, inn - 0.02) : 0;
    L = track(t, [
      [0, NEAR],
      [inn - 0.06, add(S.line, [0.004 * (v - 1.5), 0.005 * (v - 1.5), 0, 0, 0.03 * (v - 1.5), 0]), 'soft'],
      [inn, S.seat, 'snap'],
      [inn + 0.03, S.seat],
      [T, NEAR],
    ]);
    if (miss) L = add(L, [0.015 * miss, 0.02 * miss, 0.02 * miss, 0.2 * miss, 0, 0]);
    if (t < inn) place(round, [...heldBy(L), 0.25 * (1 - clamp01(t / inn)) + 0.3 * miss, 0, 0], t > 0.03);
    else if (!P.lying) place(round, S.at, t < inn + 0.04);
    const push = ring(t, inn, 0.24, 20) * (rl.v === 1 ? 1.4 : 1),
      lean = bump(t, 0, inn + 0.02), // the gun leans to meet the round, and rolls back when it has it
      s = S.push < 0 ? -1 : 1;
    gun = add(S.up, [
      0.004 * Math.sin(rl.i * 2.4) * lean - 0.008 * lean,
      (S.push < 0 ? 1.4 * S.push * push : 0) - 0.006 * lean,
      S.push > 0 ? -1.4 * S.push * push : 0,
      -0.06 * push + 0.05 * lean,
      s * (0.09 + 0.03 * Math.sin(rl.i * 1.7)) * lean,
      0.04 * push - (0.1 + 0.03 * Math.cos(rl.i * 2.1)) * lean,
    ]);
  } else {
    const at = S.shut;
    S.gate(
      1 -
        track(t, [
          [at - 0.06, [0]],
          [at, [1], 'snap'],
        ])[0],
    );
    L = track(t, [
      [0, NEAR],
      [T - 0.04, S.home],
    ]);
    if (t > at) shape = 'glove';
    const c = ring(t, at, 0.18, 32) * (rl.v === 1 ? 1.5 : 1);
    gun = add(
      track(t, [
        [0, S.up],
        [at - 0.05, add(S.up, [0, -0.02, 0.01, -0.06, 0, 0.03])],
        [at, add(S.up, [0, 0.01, 0, 0.06, -0.1, 0]), 'snap'],
        [T, rl.v === 3 ? [-0.01, 0.004, 0, 0.01, 0, 0.05] : REST],
      ]),
      [0, -0.01 * c, 0, 0.05 * c, 0, 0.03 * c],
    );
  }
  return { gun, L, shape };
}

// ---- the guns. Each: (rig, t, rl) -> { gun: [x, y, z, rx, ry, rz], L, R } ; the parts are placed on the way
export const ANIM = {
  /*
   * break it open, both empties over the shoulder, two shells shoved in with one hand, flicked shut. The grip hand does the violence: the gun is thrown
   * open, sags with its own weight, is shoved back by the shells, dips before the flick and rings after it.
   */
  scattergun(rig, t, rl) {
    const P = rig.parts,
      two = rl.dry && rl.n > 1,
      home = homeOf(rig.L),
      shut = rl.dry ? 1.12 : 0.9,
      in1 = rl.dry ? 0.7 : 0.62,
      in2 = 0.75,
      last = two ? in2 : in1,
      fumble = rl.v === 2 ? bump(t, in1 - 0.2, in1 - 0.06) : 0,
      hard = rl.v === 1 ? 1.5 : 1,
      drop = track(t, [
        [0.09, [0]],
        [0.17, [1.06], 'snap'],
        [0.23, [0.93], 'soft'],
        [0.31, [1]],
        [shut - 0.09, [1]],
        [shut, [0], 'snap'],
      ])[0],
      ang = -1.2 * drop,
      hinge = P.barrels.position,
      onBarrels = (p) => {
        const y = p[1] - hinge.y,
          z = p[2] - hinge.z,
          c = Math.cos(ang),
          sn = Math.sin(ang);
        return [p[0], hinge.y + y * c - z * sn, hinge.z + y * sn + z * c, (p[3] ?? 0) + ang, p[4] ?? 0, p[5] ?? 0];
      };
    P.barrels.rotation.x = ang;
    P.lever.rotation.y = -0.7 * bump(t, 0.02, 0.26);
    // the extractor throws the empties up and back past her shoulder; with a round left only the fired one goes
    P.spent.forEach((m, i) => {
      const side = i ? 1 : -1,
        sat = onBarrels([0.032 * side, 0.005, -0.12]),
        dt = since(t, 0.2 + 0.025 * i);
      if (!rl.dry && i === 0) return place(m, sat); // (the live one stays in its barrel)
      if (dt < 0) return place(m, sat);
      falling(m, dt, sat, [0.35 + 0.35 * i, 1.15 - 0.12 * i, 1.7 + 0.2 * i], [-15 - 4 * i, 2, 5 * side]);
    });
    smoke(P.puffs, since(t, 0.19), onBarrels([0, 0.03, -0.07]));
    // the left hand
    const seat = (x, back, lift = 0, rot = [0.12, -0.22, 1.05]) =>
        handAt(onBarrels([x, 0.005 + lift, -0.12 + back]).slice(0, 3), [ang + rot[0], rot[1], rot[2]], TWO),
      fore = onBarrels(home),
      x1 = two ? 0 : rl.dry ? -0.032 : 0.032,
      wait = seat(x1, 0.135, 0.004),
      L = track(t, [
        [0.19, fore],
        [0.34, [...BELT, -0.2, -0.4, 0.9]],
        [0.36, [...BELT, -0.2, -0.4, 0.9]],
        [in1 - 0.09, wait],
        [in1 - 0.05, seat(x1, 0.15, 0.006)],
        [in1, seat(x1, two ? 0.012 : 0), 'snap'],
        [last, seat(x1, 0), 'snap'],
        [last + 0.05, seat(x1, 0.012)],
        ...(rl.dry ? [[last + 0.15, seat(x1 - 0.12, 0.1, -0.1, [0.1, -0.5, 0.7])]] : []), // (with a round left she goes straight back to the wood)
        [shut - 0.1, fore],
        [shut + 1, fore],
      ]),
      hand = t < 0.19 || t > shut - 0.1 ? fore : add(L, [-0.02 * fumble, -0.035 * fumble, 0, 0.25 * fumble, 0, -0.3 * fumble]);
    P.fresh.forEach((m, i) => {
      const side = two || !rl.dry ? (i ? 1 : -1) : -1,
        mine = two ? true : rl.dry ? i === 0 : i === 1,
        at = two && i ? in2 : in1;
      if (!mine) return place(m, [0, 0, 0], false);
      if (t >= at) return place(m, onBarrels([0.032 * side, 0.005, -0.12]));
      const c = heldBy(hand, TWO);
      place(
        m,
        [c[0] + (two ? 0.032 * side : 0), c[1], c[2] + (two && i && t > in1 - 0.06 ? 0.012 : 0), ang * clamp01((t - 0.36) / 0.14) + 0.3 * fumble, 0, 0],
        t > 0.35,
      );
    });
    // the gun: what must be seen is the open breech
    const open = frame([0, -0.02, -0.09], [0.05, -0.075, -0.48], [1.05, 0.34, 0.1]),
      sag = add(open, [0.008, -0.026, 0.014, -0.14, 0.09, 0.16]), // it hangs open and rolls while the hand is at the belt
      dip = add(open, [0, -0.05, 0.02, -0.28, -0.05, 0.02]),
      gun = track(t, [
        [0, REST],
        [0.09, [-0.05, -0.012, 0.02, 0.05, 0.05, -0.12]],
        [0.18, add(open, [0, 0.02, 0, 0.12, 0, 0]), 'snap'],
        [0.3, open],
        [0.45, sag],
        [in1 - 0.04, open],
        [last + 0.08, add(open, [-0.008, -0.01, -0.035, -0.08, 0, 0]), 'soft'],
        [last + 0.18, open],
        [shut - 0.08, dip],
        [shut, [-0.07, 0.075, 0, 0.34, 0.08, -0.06], 'snap'],
        [rl.dry ? 1.35 : 1.12, rl.v === 3 ? [-0.01, 0.004, 0, 0.01, 0, 0.05] : REST],
      ]),
      push = knock(t, in1, 0.12) + (two ? 0.7 * knock(t, in2, 0.12) : 0),
      crack = ring(t, 0.17, 0.26, 34),
      slam = ring(t, shut, 0.22, 30) * hard;
    return {
      gun: add(gun, [
        0.004 * crack - 0.004 * slam,
        -0.01 * crack - 0.012 * slam,
        -0.022 * push,
        0.05 * crack - 0.045 * push + 0.05 * slam,
        0,
        0.03 * crack - 0.03 * slam,
      ]),
      L: hand,
      shape: t > 0.33 && t < last + 0.14 ? 'pinch' : 'glove',
    };
  },

  /** pull the dead drum off its peg and let it go, hang a full one, hit it home; empty, the feed is cranked round once by hand */
  rivet(rig, t, rl) {
    const P = rig.parts,
      up = ([x, y, z] = REST) => frame([-0.1, -0.02, 0], [0.085, -0.095, -0.49], [0.22 + x, 0.62 + y, -0.16 + z]),
      turn = rl.dry
        ? track(t, [
            [1.3, [0]],
            [1.62, [1], 'over'],
          ])[0]
        : 0,
      knob = (a) => [-0.1, 0.018 + 0.05 * Math.cos(a), -0.1 - 0.05 * Math.sin(a)],
      crank = (u) => handAt(knob(2 * PI * u), [0.15, -0.75, 1.45], TIPS);
    P.crank.rotation.x = 2 * PI * turn;
    return swap(rig, t, rl, {
      seat: [-0.118, -0.015, 0.03],
      grip: [0, -0.104, -0.022],
      rot: [0.25, 0, PI / 2],
      pull: [-0.13, 0.015, 0.02],
      toss: [-0.7, 0.35, 0.5],
      spin: [3, 1, -4],
      up,
      light: [-0.1, -0.16, 0.2],
      show: [0.2, 0.2, -0.24],
      meet: [0.04, 0.12, 0.12],
      slap: [
        [-0.12, 0.02, 0.0],
        [0, 0, 0],
      ],
      jolt: [0.03, 0, 0, 0, -0.05, 0.02],
      after: rl.dry
        ? {
            shape: 'pinch',
            from: 1.2,
            gun: frame([-0.1, 0.0, -0.08], [0.07, -0.1, -0.47], [0.34, 0.4, -0.34]),
            keys: [[1.29, crank(0)], ...[0.25, 0.5, 0.75, 1].map((u) => [1.3 + 0.32 * u, crank(turn)])],
            live: t > 1.29 && t < 1.62 ? crank(turn) : null,
          }
        : null,
    });
  },

  /** magazine out and away, a full one rocked in and smacked from below; empty, the charging handle is hauled back and let fly */
  carbine(rig, t, rl) {
    const P = rig.parts,
      up = ([x, y, z] = REST) => frame([0, -0.07, -0.01], [0.14, -0.1, -0.52], [0.42 + x, 0.42 + y, -0.5 + z]),
      haul = rl.dry
        ? track(t, [
            [1.24, [0]],
            [1.38, [1], 'soft'],
            [1.44, [1]],
            [1.5, [0], 'snap'],
          ])[0]
        : 0,
      grab = (z) => handAt([-0.066, 0.034, -0.03 + z], [0.25, -0.75, 1.45], TIPS);
    P.handle.position.z = 0.1 * haul;
    return swap(rig, t, rl, {
      seat: [0, -0.115, -0.025],
      grip: [0.006, -0.056, -0.048],
      rot: [0.1, 0, 1.75],
      pull: [-0.01, -0.17, -0.03],
      toss: [-0.45, 0.25, 0.1],
      spin: [-5, 0, 3],
      up,
      light: [0.14, 0.06, 0.2],
      show: [0.2, 0.16, -0.42],
      meet: [-0.1, -0.06, 0.1],
      tilt: -0.35,
      slap: [
        [-0.02, -0.17, 0.0],
        [0, -0.085, 0],
      ],
      slapRot: [0.1, 0, 2.75],
      jolt: [0, 0.03, 0, 0.07, 0, 0.02],
      after: rl.dry
        ? {
            shape: 'pinch',
            from: 1.08,
            gun: frame([-0.03, 0.03, -0.02], [0.1, -0.04, -0.52], [0.36, 0.5, 0.3]), // rolled the other way: the bolt's side up
            keys: [
              [1.22, grab(0)],
              [1.38, grab(0.1), 'soft'],
              [1.44, grab(0.1)],
              [1.5, grab(0.12)],
            ],
            live: t > 1.24 && t < 1.44 ? grab(0.1 * haul) : null,
          }
        : null,
    });
  },

  /** the dead cell is twisted loose and dropped, the lamp goes dark in her hands; a live one twists in and the bulb stutters back to light */
  arc(rig, t, rl) {
    const light = 1.42,
      flick = t < light ? 0 : t < light + 0.05 ? 0.8 : t < light + 0.1 ? 0.15 : t < light + 0.14 ? 1 : t < light + 0.18 ? 0.5 : 1;
    rig.parts.power(rl.dry ? flick : t > 0.32 && t < 1.06 ? 0.12 : 1);
    return swap(rig, t, rl, {
      seat: [-0.125, -0.02, 0.02],
      grip: [0, -0.1, -0.03],
      rot: [0.2, 0, PI / 2],
      pull: [-0.13, 0.01, 0.02],
      twist: -0.9,
      toss: [-0.6, 0.3, 0.4],
      spin: [4, 0, -3],
      up: ([x, y, z] = REST) => frame([-0.1, -0.02, 0], [0.085, -0.095, -0.49], [0.2 + x, 0.6 + y, -0.14 + z]),
      light: [-0.08, -0.18, 0.24],
      show: [0.24, 0.16, -0.3],
      meet: [0.02, 0.1, 0.14],
      slap: null,
      jolt: [0.022, 0, 0, 0, -0.04, 0.03],
      buzz: rl.dry ? light : 1e9,
    });
  },

  /** thumb fat flares into the tube, one at a time; empty, the burnt husk is shaken out first */
  flare(rig, t, rl) {
    const P = rig.parts,
      up = frame([-0.11, -0.02, 0.1], [0.11, -0.095, -0.5], [0.3, 0.62, -0.3]),
      gate = (k) => (P.gate.rotation.y = 1.9 * k),
      seat = (z, lift = 0) => handAt([-0.11, -0.02 + lift, z], [0.18, -0.28, 0.55], TIPS),
      home = homeOf(rig.L);
    return fed(rig, t, rl, {
      up,
      gate,
      home,
      open: 0.16,
      shut: 0.13,
      line: seat(0.27, 0.01),
      seat: seat(0.13),
      clear: seat(0.24, -0.05),
      at: [-0.11, -0.02, 0.05],
      push: 0.02,
      husk: [-0.11, -0.02, 0.12],
    });
  },

  /** the bolt hauled back with the right hand, long bolts pressed down into the open top, the action rammed shut */
  harpoon(rig, t, rl) {
    const P = rig.parts,
      up = frame([0, 0.05, 0.0], [0.16, -0.11, -0.53], [0.66, 0.3, -0.1]),
      seat = (y, z = 0) => handAt([0, y, -0.02 + z], [0.35, -0.3, 0.35], TIPS),
      back = (k) => {
        P.slide.position.z = 0.17 * k;
        rig.pump.position.z = 0.09 * k;
      },
      grip = homeOf(rig.R),
      knob = (z) => [0.125, 0.0, 0.05 + z, 0.2, PI / 2, -0.5],
      dry = rl.seg === 'dryOpen',
      R =
        rl.seg === 'open' || dry
          ? track(t, [
              [0.04, grip],
              [dry ? 0.18 : 0.14, knob(0)],
              [dry ? 0.3 : 0.26, knob(0.09), 'snap'],
              [dry ? 0.36 : 0.3, knob(0.09)],
              [dry ? 0.52 : 0.41, grip],
            ])
          : rl.seg === 'close'
            ? track(t, [
                [0, grip],
                [0.1, knob(0.09)],
                [0.2, knob(0), 'snap'],
                [0.25, knob(0)],
                [0.38, grip],
              ])
            : grip;
    P.lying.visible = rl.seg === 'close' ? t < 0.2 : rl.seg === 'one' ? rl.i > 0 || t >= 0.28 : !dry;
    const A = fed(rig, t, rl, {
      up,
      gate: back,
      home: homeOf(rig.L),
      open: dry ? 0.3 : 0.26,
      shut: 0.2,
      line: seat(0.17, 0.02),
      seat: seat(0.05),
      clear: seat(0.13, 0.05),
      at: [0, 0.05, -0.02],
      push: -0.022,
      husk: null,
    });
    return { ...A, R };
  },

  /** the muzzle comes back to her, one rocket slides down it, the heel of the hand rams it home */
  linethrower(rig, t, rl) {
    const P = rig.parts,
      up = frame([0, 0.03, -0.62], [0.05, -0.1, -0.54], [0.72, 0.7, -0.1]),
      grip = [0.0, -0.078, -0.03],
      rot = [0.2, 0, PI / 2],
      at = (z, x = 0) => handAt([x, 0.03, -0.69 + z], rot, grip),
      palm = (z) => handAt([0, 0.03, -0.86 + z], [1.9, 0, 0.5], [0, -0.03, -0.01]),
      L = track(t, [
        [0.03, homeOf(rig.L)],
        [0.22, BELT_HOLD, 'snap'],
        [0.3, BELT_HOLD],
        [0.48, at(-0.24, -0.015), 'soft'],
        [0.53, at(-0.21)],
        [0.62, at(-0.035), 'snap'],
        [0.66, at(-0.035)],
        [0.76, palm(-0.1), 'soft'],
        [0.84, palm(0.0), 'snap'],
        [0.88, palm(0.0)],
        [1.04, homeOf(rig.L)],
      ]),
      held = t > 0.28 && t < 0.62,
      c = heldBy(L, grip),
      z =
        t < 0.62
          ? c[2] + 0.69
          : track(t, [
              [0.8, [-0.035]],
              [0.84, [0], 'snap'],
            ])[0];
    place(rig.bolt, held ? [c[0], c[1] - 0.03, z, L[3] - rot[0], 0, 0] : [0, 0, z], held || t >= 0.62);
    if (P.line) P.line.visible = t >= 0.84;
    const hard = rl.v === 1 ? 1.5 : 1,
      gun = track(t, [
        [0, REST],
        [0.28, up, 'soft'],
        [0.42, add(up, [0.006, -0.02, 0.01, -0.1, 0.07, 0.12])],
        [0.6, add(up, [0, 0.01, 0, 0.03, -0.03, -0.05])],
        [0.86, add(up, [0.004, -0.01, 0, -0.03, 0, 0])],
        [0.93, add(up, [0, -0.03, 0.02, 0.06, 0, 0.05])],
        [1.02, [-0.02, 0.03, 0, 0.1, 0.03, 0], 'snap'],
        [1.3, rl.v === 3 ? [-0.01, 0.004, 0, 0.01, 0, 0.05] : REST],
      ]),
      push = 0.5 * knock(t, 0.62, 0.12) + hard * knock(t, 0.84, 0.16),
      clack = ring(t, 1.02, 0.2, 30);
    return {
      gun: add(gun, [0.006 * push, -0.026 * push, 0.012 * push, 0.05 * push + 0.03 * clack, 0, 0.02 * clack]),
      L,
      shape: t < 0.2 || t > 0.97 ? 'glove' : t < 0.68 ? 'cup' : 'flat',
    };
  },

  /** stood up on its tail, one bomb held over the bell, let go: it slides, it lands, the breech is slapped shut */
  mortar(rig, t, rl) {
    const P = rig.parts,
      up = frame([0, 0.16, -0.55], [0.06, -0.09, -0.58], [0.85, 0.6, -0.06]),
      // the tube's own line, in the gun's space
      line = (z, y = 0) => [0, 0.04 + y * Math.cos(0.22) - z * Math.sin(0.22), -0.1 + y * Math.sin(0.22) + z * Math.cos(0.22)],
      grip = [0.004, -0.094, -0.03],
      rot = [0.55, -0.35, 0.95],
      over = (z, y = 0) => handAt(line(z, y), rot, grip),
      catchAt = [...P.lug, 0.5, -0.3, 1.0],
      L = track(t, [
        [0.03, homeOf(rig.L)],
        [0.26, BELT_HOLD, 'snap'],
        [0.4, BELT_HOLD],
        [0.66, over(-0.68, 0.05), 'soft'],
        [0.74, over(-0.66, 0.02)],
        [0.86, over(-0.56), 'snap'],
        [0.92, over(-0.62, 0.03)],
        [1.12, add(over(-0.6, 0.1), [-0.12, 0, 0, 0, 0, -0.3])],
        [1.36, add(catchAt, [-0.09, 0.02, 0.02, 0, 0, 0])],
        [1.5, catchAt, 'snap'],
        [1.56, catchAt],
        [1.78, homeOf(rig.L)],
      ]),
      held = t > 0.38 && t < 0.86;
    if (held) {
      const c = heldBy(L, grip),
        y = c[1] - 0.04,
        z = c[2] + 0.1;
      place(rig.bolt, [
        c[0],
        y * Math.cos(0.22) + z * Math.sin(0.22),
        -y * Math.sin(0.22) + z * Math.cos(0.22),
        rl.v === 2 ? 0.5 * bump(t, 0.6, 0.85) : 0,
        0,
        0,
      ]);
    } else {
      const u = clamp01((t - 0.86) / 0.26);
      place(rig.bolt, [0, 0, -0.56 + 0.26 * (0.35 * u + 0.65 * u * u), 0, 0, 0], t >= 0.86);
    }
    const gun = track(t, [
        [0, REST],
        [0.36, up, 'soft'],
        [0.54, add(up, [0.006, -0.022, 0, -0.11, 0.06, 0.12])],
        [0.84, add(up, [0, 0.008, 0, 0.03, -0.02, -0.05])],
        [0.93, add(up, [0, -0.012, 0, -0.02, 0, 0.02])],
        [1.24, up],
        [1.4, frame(P.lug, [0.06, -0.12, -0.5], [0.35, 0.5, -0.1])],
        [1.6, frame(P.lug, [0.06, -0.125, -0.5], [0.33, 0.48, -0.1])],
        [2.0, rl.v === 3 ? [-0.01, 0.004, 0, 0.01, 0, 0.05] : REST],
      ]),
      thud = ring(t, 1.12, 0.3, 24),
      slap = (rl.v === 1 ? 1.5 : 1) * ring(t, 1.5, 0.22, 30);
    return {
      gun: add(gun, [0.012 * slap, -0.03 * thud - 0.004 * slap, 0, 0.05 * thud, -0.03 * slap, 0.03 * slap]),
      L,
      shape: t < 0.22 || t > 1.7 ? 'glove' : t < 1.2 ? 'cup' : 'flat',
    };
  },
};
