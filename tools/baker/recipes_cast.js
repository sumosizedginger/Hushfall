// THE SHEETS OF THE SCULPTED CAST (PT-153): what each of them is made of. The names are the contract (src/render/choir_cells.js), the materials materials.js, the way they are
// worn src/render/tiles.js. The colours are the ones each creature had: who it is stays, how it is painted is new.
// Each material is painted on a place of its own with room all round it; `finish` then cuts the sheet: 128 to a square, the 96 that repeat and a rim that goes on repeating.
import { R } from './recipes.js';
import { painter, MATERIAL as M } from './materials.js';
import { CHOIR_CELLS } from '../../src/render/choir_cells.js';
import { SQUARE, RIM, PERIOD } from '../../src/render/tiles.js';

const BRONZE = M.bronze('#a2692f'),
  BRONZE_DK = M.bronze('#583214', { green: 3, bright: 0.24, dents: 80 }),
  BONE = M.bone('#c1b698'),
  IRON = M.iron('#363a42'),
  ROPE = M.rope('#8c7a4e'),
  VERD = M.verdigris('#6e7f4c'),
  MOUTH = M.gullet('#2f1117');

const CAST = {
  tollbearer: {
    seed: 5301,
    cells: {
      skin: M.skin('#7f8b80', { bruise: '#62587e', vein: '#34464c' }),
      flesh: M.raw('#8b3e43'),
      coat: M.oilskin('#702d2e'),
      coatDk: M.oilskin('#471b1f', { shine: 0.2 }),
      trou: M.woven('#303845', { twill: true, step: 3 }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      rope: ROPE,
      verd: VERD,
      iron: IRON,
      mouth: MOUTH,
    },
  },
  gaunt: {
    seed: 5302,
    cells: {
      skin: M.skin('#b8b3aa', { bruise: '#7a6a8c', vein: '#5a5470', blood: '#a8605e' }),
      skinDk: M.skin('#807e75', { bruise: '#5a4e6c', vein: '#3a3a44' }),
      flesh: M.raw('#822b31'),
      bone: M.bone('#bbb094'),
      claw: M.bone('#beb498', { stain: '#4a3420', k: 1.2 }),
      throat: M.raw('#7d1a23', { fat: '#d8848a' }),
      mouth: M.gullet('#3c0e14'),
      iron: IRON,
    },
  },
  bellhand: {
    seed: 5303,
    cells: {
      skin: M.skin('#8d8567', { bruise: '#6e5e78', vein: '#4a4a3c' }),
      flesh: M.raw('#84363c'),
      coat: M.woven('#323d62', { twill: true, step: 3, stain: '#1a2038', wet: 4 }),
      coatDk: M.woven('#1f2847', { twill: true, step: 3, k: 0.8 }),
      trou: M.woven('#212634', { twill: false, step: 3 }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      rope: ROPE,
      hat: M.woven('#343244', { step: 2, k: 0.7 }),
      iron: IRON,
      mouth: MOUTH,
    },
  },
  sexton: {
    seed: 5304,
    cells: {
      skin: M.skin('#a79f8c', { bruise: '#706080', vein: '#56504e' }),
      robe: M.woven('#c9c1aa', { step: 2, k: 0.7, stain: '#6a5434', wet: 6 }),
      robeDk: M.woven('#7f7459', { step: 2, k: 0.8, stain: '#3c2e1c', wet: 6 }),
      stole: M.brocade('#5e3c70', '#c89c48'),
      trou: M.woven('#382f41', { twill: true, step: 3 }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: M.iron('#34393f', { rust: 8 }),
      mouth: M.gullet('#290f19'),
      flesh: M.raw('#83363b'),
      verd: VERD,
      wood: M.wood('#63503c'),
    },
  },
  wardengraft: {
    seed: 5305,
    cells: {
      skin: M.skin('#757164', { bruise: '#5c4a68', vein: '#3c3c38' }),
      flesh: M.raw('#813339'),
      leather: M.leather('#5a4029'),
      leatherDk: M.leather('#38271a', { scuff: 0.28 }),
      iron: M.iron('#3a3d44'),
      ironDk: M.stone('#26292e', { lichen: ['#7a7a52', '#8a8c84'], wet: 4 }), // (the rock of his shoulders and the rail: black basalt)
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      drumskin: M.stone('#c4b18e', { lichen: ['#b07a34', '#8a8c60'], wet: 5, grit: 380 }), // (his tower, once white)
      bone: M.bone('#bcb294'),
      rope: ROPE,
      mouth: MOUTH,
      kelp: M.kelp('#5a5c26'),
      red: M.stone('#93302a', { lichen: ['#c2ad8a', '#a89474', '#5c1c1a'], wet: 5, grit: 300 }), // (the bands of a lighthouse, flaking)
    },
  },
};

const ROOM = 48, // (paint that hangs over an edge needs somewhere to go)
  SLOT = PERIOD + 2 * ROOM;
/** the painted places cut to a sheet: every square begins `RIM` before the material does and ends as much after it */
function finish(canvas) {
  const out = document.createElement('canvas');
  out.width = out.height = 4 * SQUARE;
  const c = out.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const [sx, sy, dx, dy] = [(i % 4) * SLOT + ROOM, Math.floor(i / 4) * SLOT + ROOM, (i % 4) * SQUARE, Math.floor(i / 4) * SQUARE];
    c.save();
    c.beginPath();
    c.rect(dx, dy, SQUARE, SQUARE);
    c.clip();
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) c.drawImage(canvas, sx, sy, PERIOD, PERIOD, dx + RIM + a * PERIOD, dy + RIM + b * PERIOD, PERIOD, PERIOD);
    c.restore();
  }
  return out;
}

export const recipesCast = Object.fromEntries(
  Object.entries(CAST).map(([kind, { seed, cells }]) => {
    const names = CHOIR_CELLS[kind];
    for (const n of new Set([...names, ...Object.keys(cells)]))
      if (!cells[n] || !names.includes(n)) throw new Error(`choir_${kind}: '${n}' is not both painted and in the contract`);
    return [
      'choir_' + kind,
      {
        seed,
        width: 4 * SLOT,
        height: 4 * SLOT,
        finish,
        draw: R((g) => {
          g.bg('#222222');
          const at = (i) => [(i % 4) * SLOT, Math.floor(i / 4) * SLOT];
          names.forEach((n, i) => g.solid(...at(i), SLOT, SLOT, cells[n].base));
          names.forEach((n, i) => {
            const [x, y] = at(i);
            cells[n].paint(painter(g, x + ROOM, y + ROOM, seed + i));
          });
        }),
      },
    ];
  }),
);
