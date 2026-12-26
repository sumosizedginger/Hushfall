// THE STEEL DOOR THAT WANTS PAPERWORK, AND THE SEVEN PAPERS (2026-12-25, Customs Hall; the rules are engine/forms.js). Beside the door hangs a board with
// a slot for each form: its number, the room it is kept in, a red lamp; from each slot a rod runs to a bolt of the door. A form she has read is in its
// slot, the lamp is green, the bolt drawn. In the rooms each form hangs on a board (or lies on a desk, or on a stand) under its own number, until she has
// read it. Nothing here is kept: what is drawn is what the simulation knows (`messagesSeen`).
import * as THREE from 'three';
import { formsOf } from '../engine/forms.js';
import { HATCH, hatchKit, sign } from './deadletters.js';
import { mergeStatic } from './merge.js';
import { bas, lam } from './models.js';
import { lettering } from './models_quay.js';
import { Kit, chance } from './props_quay.js';

const PAPER = [0.84, 0.76, 0.56],
  INK = [0.2, 0.17, 0.19],
  SEAL = 0x9a2418,
  BRASS = 0xb8843a,
  STEEL = 0x3c4250,
  ROW = 0.27, // metres between two slots, and two bolts
  TOP = 2.02, // where the first one is
  PEEP = { w: 0.84, y: [1.3, 2.14] }, // the barred hole in the leaf
  BOARD = { x: -2.14, w: 1.56 }; // its middle, along the wall from the middle of the door: over the lower steps, at the eyes of whoever crosses the hall

/**
 * the door and the board beside it: { still, live (what changes on the board), moving (the leaf, its bolts on it), up, slots: [{ empty, full, shut, drawn }] }.
 * Seven slots on the board, seven bolts on the door, a rod from each to each: file a paper and its bolt is drawn. Through the bars one sees what lies behind.
 */
export function steelDoor(map, s, tex) {
  const list = map.forms.of,
    { w, h, deep } = HATCH.forms,
    base = hatchKit(map, s, tex),
    F = base.k,
    D = hatchKit(map, s, tex).k,
    z = -deep,
    at = (i) => TOP - i * ROW,
    [y0, y1] = PEEP.y,
    mid = (y0 + y1) / 2,
    side = (w + 0.04 - PEEP.w) / 2,
    RIM = 0x565d6e;
  // the frame: iron let into the wall, a plate over it, a step worn bright
  for (const u of [-1, 1]) F.box('plain', 0.14, h + 0.1, 0.12, 0x2a2c36, [u * (w / 2 + 0.07), (h + 0.1) / 2, 0.02]);
  F.box('plain', w + 0.4, 0.58, 0.14, 0x2a2c36, [0, h + 0.34, 0.03]);
  F.box('plain', w + 0.46, 0.035, 0.18, BRASS, [0, h + 0.645, 0.04]);
  F.box('plain', w, 0.025, 0.36, 0x5c6270, [0, 0.0125, -0.16]);
  // the leaf: steel round a barred hole at the height of the eyes, a border of rivets, a wheel nobody can turn while a bolt is shut
  D.box('plain', w + 0.04, y0, 0.1, STEEL, [0, y0 / 2, z - 0.05]);
  D.box('plain', w + 0.04, h - y1, 0.1, STEEL, [0, (h + y1) / 2, z - 0.05]);
  for (const u of [-1, 1]) {
    D.box('plain', side, y1 - y0, 0.1, STEEL, [(u * (PEEP.w + side)) / 2, mid, z - 0.05]);
    D.box('plain', 0.05, y1 - y0 + 0.1, 0.04, RIM, [u * (PEEP.w / 2 + 0.025), mid, z + 0.02]);
    D.box('plain', 0.1, h, 0.03, RIM, [u * (w / 2 - 0.05), h / 2, z + 0.012]);
    for (let i = 0; i < 11; i++) D.ball('plain', 0.02, 0x8a92a4, [u * (w / 2 - 0.05), 0.1 + (i * (h - 0.2)) / 10, z + 0.03], [1, 1, 0.5], 6);
  }
  for (const y of [y0, y1]) D.box('plain', PEEP.w + 0.1, 0.05, 0.04, RIM, [0, y, z + 0.02]);
  for (let i = 0; i < 5; i++) D.box('plain', 0.026, y1 - y0, 0.026, 0x8a92a4, [((i - 2) * PEEP.w) / 5, mid, z - 0.04]);
  D.box('plain', PEEP.w, 0.03, 0.034, 0x8a92a4, [0, mid, z - 0.04]);
  for (const y of [0.09, h - 0.09]) D.box('plain', w, 0.18, 0.03, RIM, [0, y, z + 0.012]);
  const wheel = [0.12, 0.76, z + 0.1];
  D.add('plain', new THREE.TorusGeometry(0.23, 0.026, 8, 24), BRASS, wheel);
  for (const r of [0, 1, 2]) D.box('plain', 0.44, 0.03, 0.026, BRASS, wheel, [0, 0, (r * Math.PI) / 3]);
  D.add('plain', new THREE.CylinderGeometry(0.06, 0.07, 0.14, 12).rotateX(Math.PI / 2), 0x7a5424, [wheel[0], wheel[1], z + 0.06]);
  for (let i = 0; i < list.length; i++) for (const x of [-0.7, -0.52]) D.box('plain', 0.035, 0.11, 0.1, RIM, [x, at(i), z + 0.05]); // (what the bolts run in)
  const moving = D.group();
  mergeStatic(moving);
  // the board: enamel in an iron rim; what the door wants, in the order of the house
  const { x: bx, w: bw } = BOARD,
    top = TOP + ROW / 2 + 0.67,
    foot = at(list.length - 1) - ROW / 2 - 0.04;
  F.box('plain', bw + 0.1, top - foot + 0.1, 0.05, 0x2a2c36, [bx, (top + foot) / 2, 0.03]);
  F.box('plain', bw, 0.62, 0.016, 0x7a1f1a, [bx, top - 0.31, 0.06]);
  const plate = new THREE.Group();
  sign(plate, base, 'PERSONAL', 0xf0d488, 0, h + 0.47, 0.105, 0.031);
  sign(plate, base, 'EFFECTS', 0xf0d488, 0, h + 0.2, 0.105, 0.031);
  sign(plate, base, 'BRING ALL', 0xf4ead0, bx, top - 0.17, 0.072, 0.0265); // (it said DOOR OPENS ON ALL 7 FORMS, and was too small to read)
  sign(plate, base, `${list.length} FORMS`, 0xf4ead0, bx, top - 0.45, 0.072, 0.034);
  list.forEach((f, i) => {
    const y = at(i);
    F.box('plain', bw, ROW - 0.03, 0.016, 0x171a22, [bx, y, 0.06]);
    F.box('plain', 1.08, 0.05, 0.03, BRASS, [bx + 0.14, y - 0.055, 0.074]); // the slot's lips
    F.box('plain', 1.02, 0.02, 0.034, 0x08080c, [bx + 0.14, y - 0.055, 0.076]);
    F.add('plain', new THREE.CylinderGeometry(0.052, 0.052, 0.03, 12).rotateX(Math.PI / 2), BRASS, [bx - 0.61, y - 0.045, 0.072]);
    const from = bx + bw / 2,
      to = -(w / 2 + 0.14);
    F.box('plain', to - from, 0.034, 0.034, BRASS, [(from + to) / 2, y, 0.04]); // the rod from this slot to its bolt
    F.box('plain', 0.05, 0.075, 0.07, 0x7a5424, [to - 0.03, y, 0.045]);
    sign(plate, base, String(i + 1), 0xd8a850, bx - 0.61, y + 0.055, 0.08, 0.0155); // (in front of the red of an empty row, not in it)
    sign(plate, base, f.room, 0xf0e4c8, bx + 0.14, y + 0.052, 0.08, Math.min(0.02, 1.22 / (f.room.length * 5.9)));
  });
  const still = F.group();
  still.add(plate);
  // what changes, one of the two for each slot and for each bolt
  const live = new THREE.Group(),
    slots = list.map((f, i) => {
      const y = at(i),
        make = (put) => {
          const { k } = hatchKit(map, s, tex);
          put(k);
          const g = k.group();
          mergeStatic(g);
          return g;
        },
        lamp = (k, c) => k.ball('glow', 0.036, c, [bx - 0.61, y - 0.045, 0.09], [1, 1, 0.6], 10),
        bolt = (k, x, c) => {
          k.box('plain', 0.36, 0.066, 0.06, 0xa4acbc, [x, y, z + 0.09]);
          k.box('plain', 0.05, 0.076, 0.07, c, [x + 0.06, y, z + 0.09]);
          k.ball('plain', 0.042, BRASS, [x + 0.17, y, z + 0.13], [1, 1, 1], 8);
        },
        tilt = 0.05 * (chance(i, 3) - 0.5),
        empty = make((k) => {
          lamp(k, 0xff3a24);
          k.box('glow', bw - 0.02, ROW - 0.05, 0.006, 0x8a1c10, [bx, y, 0.069]); // the whole row burns red: this one, among six that are done
        }),
        full = make((k) => {
          lamp(k, 0x4cf08a);
          k.box('plain', 0.92, 0.1, 0.006, PAPER.map((c) => c * 1.12), [bx + 0.14, y - 0.075, 0.098], [0.12, 0, tilt]); // prettier-ignore
          for (const q of [0, 1]) k.box('plain', 0.56 - q * 0.14, 0.011, 0.006, INK, [bx + 0.03 - q * 0.07, y - 0.062 - q * 0.028, 0.102], [0.12, 0, tilt]);
          k.add('plain', new THREE.CylinderGeometry(0.034, 0.034, 0.006, 12).rotateX(Math.PI / 2), SEAL, [bx + 0.48, y - 0.078, 0.103], [0.12, 0, 0]);
        }),
        shut = make((k) => bolt(k, -0.79, 0xb02a1c)),
        drawn = make((k) => bolt(k, -0.61, 0x3aa866));
      full.visible = drawn.visible = false;
      live.add(empty, full);
      moving.add(shut, drawn);
      return { empty, full, shut, drawn };
    });
  return { still, live, moving, up: h - 0.05, slots };
}

/** one sheet: its number, the lines somebody filled in, the house's red seal; +z is its face, its middle at 0 */
function sheet(k, n, seed) {
  k.box('glow', 0.42, 0.58, 0.004, [0.6, 0.52, 0.35], [0, 0, 0]);
  k.box('glow', 0.34, 0.012, 0.005, [0.12, 0.1, 0.12], [0, 0.17, 0.001]);
  for (let i = 0; i < 7; i++) {
    const long = 0.34 - 0.12 * chance(i, seed);
    k.box('glow', long, 0.009, 0.005, [0.2, 0.16, 0.17], [-0.17 + long / 2, 0.11 - i * 0.045, 0.001]);
  }
  k.add('glow', new THREE.CylinderGeometry(0.05, 0.05, 0.006, 16).rotateX(Math.PI / 2), [0.6, 0.07, 0.035], [0.1, -0.215, 0.002]);
  k.add('glow', new THREE.CylinderGeometry(0.034, 0.034, 0.008, 12).rotateX(Math.PI / 2), [0.4, 0.04, 0.02], [0.1, -0.215, 0.002]);
}

/**
 * the seven papers of a level that has them: { still (their boards, into the level's merge), live, update(seen, gone) }. `gone(board)`: has that board been shot
 * to pieces? Then its paper lies on the floor under it, and can still be read
 */
export function formPapers(map, tex) {
  const still = new THREE.Group(),
    live = new THREE.Group(),
    list = map.forms.of.map((f, i) => {
      const yaw = Math.atan2(f.n[0], f.n[1]),
        [x, y, z] = f.at,
        k = new Kit(tex),
        breaks = { kind: 'board', n: f.n },
        paper = new THREE.Group(),
        p = new Kit(tex);
      k.breaks = breaks;
      sheet(p, i + 1, i);
      paper.add(p.group());
      lettering(paper, `NO ${i + 1}`, bas({ color: 0x2a2024 }), 0, 0, 0.0135);
      const word = paper.children[paper.children.length - 1];
      word.rotation.y = Math.PI;
      word.position.set(0, 0.222, 0.004);
      mergeStatic(paper, { cull: true }); // (before it is put anywhere: it may come down)
      if (f.on === 'stand') {
        // a clerk's stand: a foot, a post, a sloping top
        k.place([x, y, z], [0, yaw, 0]);
        k.box('wood', 0.5, 0.06, 0.42, 0x4a3222, [0, 0.03, 0]);
        k.box('wood', 0.1, 1.05, 0.1, 0x5e4028, [0, 0.55, 0]);
        k.box('wood', 0.62, 0.04, 0.72, 0x6a482e, [0, 1.1, 0.02], [0.52, 0, 0]);
        k.box('plain', 0.62, 0.05, 0.03, BRASS, [0, 0.95, 0.36], [0.52, 0, 0]);
        paper.position.set(x + f.n[0] * 0.03, y + 1.125, z + f.n[1] * 0.03);
      } else if (f.on === 'desk') {
        k.place([x, y, z], [0, yaw, 0]);
        k.box('wood', 0.54, 0.03, 0.72, 0x5e4028, [0, 0.1, 0], [0.3, 0, 0]);
        k.box('wood', 0.5, 0.2, 0.04, 0x4a3222, [0, 0.1, -0.32]);
        k.box('plain', 0.2, 0.05, 0.05, BRASS, [0, 0.21, -0.31], [0.3, 0, 0]);
        paper.position.set(x, y + 0.122, z);
      } else {
        k.place([x, y, z], [0, yaw, 0]);
        k.box('wood', 0.56, 0.86, 0.035, 0x4a3222, [0, 0.02, 0.02]);
        for (const u of [-1, 1]) k.box('plain', 0.03, 0.86, 0.02, BRASS, [u * 0.265, 0.02, 0.04]);
        k.box('plain', 0.2, 0.05, 0.04, BRASS, [0, 0.31, 0.055]);
        k.box('plain', 0.24, 0.11, 0.02, 0x171a22, [0, 0.4, 0.045]);
        const no = new THREE.Group();
        lettering(no, String(i + 1), lam({ color: 0xe8c878 }), 0, 0, 0.017);
        no.rotation.y = yaw + Math.PI;
        no.position.set(x + f.n[0] * 0.057, y + 0.4, z + f.n[1] * 0.057);
        no.userData.breaks = breaks;
        still.add(no);
        paper.position.set(x + f.n[0] * 0.044, y - 0.02, z + f.n[1] * 0.044);
      }
      paper.rotation.order = 'YXZ';
      paper.rotation.set(f.on === 'stand' ? -Math.PI / 2 + 0.52 : f.on === 'desk' ? -Math.PI / 2 + 0.3 : 0, yaw, 0);
      const board = k.group();
      still.add(board);
      paper.traverse((o) => (o.userData.dressing = true));
      live.add(paper);
      board.name = 'form:' + f.id;
      const [cx, cz] = [Math.floor((x + f.n[0] * 0.5) / map.cell), Math.floor((z + f.n[1] * 0.5) / map.cell)];
      return { paper, board, id: null, down: false, foot: [x + f.n[0] * 0.55, map.floor(cx, cz) + 0.02, z + f.n[1] * 0.55], yaw: yaw + 0.5 };
    });
  let was = '';
  return {
    still,
    live,
    list,
    slots: null, // (the door's, once it is hung: levelmesh.js)
    update(seen, gone = () => false) {
      const { filed } = formsOf(map, seen),
        now = list.map((q, i) => (filed[i] ? 'f' : gone(q) ? 'g' : '-')).join('');
      if (now === was) return;
      was = now;
      list.forEach((q, i) => {
        q.paper.visible = now[i] !== 'f';
        if (now[i] === 'g' && !q.down) {
          q.down = true;
          q.paper.position.set(...q.foot);
          q.paper.rotation.set(-Math.PI / 2, q.yaw, 0);
        }
        const s = this.slots?.[i];
        if (s) {
          s.full.visible = s.drawn.visible = filed[i];
          s.empty.visible = s.shut.visible = !filed[i];
        }
      });
    },
  };
}
