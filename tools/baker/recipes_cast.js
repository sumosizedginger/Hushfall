// THE SHEETS OF THE SCULPTED CAST (PT-153): what each of them is made of. The names are the contract (src/render/choir_cells.js), the materials materials.js, the way they are
// worn src/render/tiles.js. The colours are the ones each creature had: who it is stays, how it is painted is new.
// Each material is painted on a place of its own with room all round it; `finish` then cuts the sheet: 128 to a square, the 96 that repeat and a rim that goes on repeating.
import { R } from './recipes.js';
import { painter, MATERIAL as M } from './materials.js';
import { APART, CHOIR_CELLS } from '../../src/render/choir_cells.js';
import { SQUARE, RIM, PERIOD } from '../../src/render/tiles.js';

const BRONZE = M.bronze('#a2692f'),
  BRONZE_DK = M.bronze('#583214', { green: 3, bright: 0.24, dents: 80 }),
  BONE = M.bone('#c1b698'),
  BONE_DK = M.bone('#897e60', { stain: '#4a3a1c', crack: '#241a10' }),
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
  cantor: {
    seed: 5306,
    cells: {
      skin: M.skin('#a19988', { bruise: '#5c4a78', vein: '#4a4660' }),
      flesh: M.raw('#80343b'),
      robe: M.woven('#46305e', { step: 2, twill: true, stain: '#241634', wet: 4 }),
      robeDk: M.woven('#2e1e40', { step: 2, twill: true, k: 0.8 }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      mouth: M.gullet('#2d0e1c'),
      verd: VERD,
      trim: M.brocade('#b8aa84', '#7a5420'),
    },
  },
  bellnode: {
    seed: 5307,
    cells: {
      iron: IRON,
      ironDk: M.iron('#1f2226', { rust: 7 }),
      bone: BONE,
      boneDk: BONE_DK,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      verd: VERD,
      stone: M.stone('#58554e', { lichen: ['#7c7c4a'] }),
    },
  },
  gill: {
    seed: 5308,
    cells: {
      dome: M.shell('#c3b998', { rib: 9, tint: '#a07a80' }),
      domeDk: M.shell('#908460', { rib: 9 }),
      under: M.raw('#4f284f', { fat: '#a878a4', deep: '#180818' }),
      fringeA: M.membrane('#ae7e37'),
      fringeB: M.membrane('#c4ba99', { vein: '#8a6070' }),
      sac: M.membrane('#cb9b32', { vein: '#8a4a14' }),
      heart: M.raw('#652943'),
      bone: BONE,
      tendril: M.skin('#4a2750', { bruise: '#2a1434', vein: '#8a5a90' }),
    },
  },
  feeder: {
    seed: 5309,
    cells: {
      skin: M.skin('#8f836f', { bruise: '#5c4462' }),
      wrapA: M.woven('#a89a80', { step: 3, stain: '#4a2c10', wet: 5 }),
      wrapB: M.woven('#94866c', { step: 3, stain: '#4a2c10', wet: 5 }),
      wrapDk: M.woven('#412a15', { step: 3 }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      cable: M.rope('#7d5f34'),
      mouth: MOUTH,
      stand: M.iron('#40433c', { rust: 9 }),
    },
  },
  chorister: {
    seed: 5310,
    cells: {
      skin: M.skin('#98968b', { bruise: '#5a5a7c', vein: '#48505c' }),
      robe: M.woven('#a4a9ad', { step: 2, k: 0.7, stain: '#5c5a50', wet: 5 }),
      robeDk: M.woven('#595f65', { step: 2, k: 0.8 }),
      stole: M.brocade('#8a5f24', '#e0bc6a'),
      chitin: M.shell('#a49e8e'),
      chitinDk: M.shell('#5c574b'),
      horn: M.bronze('#a98d58', { green: 3, bright: 0.5 }),
      hornDk: M.bronze('#3f2913', { green: 2, bright: 0.2 }),
      bone: BONE,
      iron: IRON,
      mouth: MOUTH,
    },
  },
  bulwark: {
    seed: 5311,
    cells: {
      skin: M.skin('#808776', { bruise: '#5c5068', vein: '#3c4a44' }),
      flesh: M.raw('#8e454c'),
      shell: M.bronze('#74603a', { green: 9, bright: 0.45, dents: 90 }),
      shellDk: M.bronze('#3d2f1d', { green: 6, bright: 0.2 }),
      shellIn: M.bronze('#2b1f16', { green: 5, bright: 0.12 }),
      chitin: M.shell('#a39d8d'),
      chitinDk: M.leather('#4e3822'),
      bone: BONE,
      iron: IRON,
      mouth: MOUTH,
      bronze: BRONZE,
    },
  },
  weeping: {
    seed: 5312,
    cells: {
      skin: M.skin('#a0988d', { bruise: '#6c4a78' }),
      flesh: M.raw('#8a3b45'),
      fleshDk: M.raw('#56212b'),
      robe: M.woven('#3f385a', { step: 2, stain: '#1c1830', wet: 6 }),
      robeDk: M.woven('#252039', { step: 2 }),
      bone: BONE,
      boneDk: BONE_DK,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      sac: M.membrane('#a5783d', { vein: '#6a2c20' }),
      sacDk: M.membrane('#563922', { vein: '#2c1410' }),
      mouth: MOUTH,
      verd: VERD,
    },
  },
  acolyte: {
    seed: 5313,
    cells: {
      skin: M.skin('#a99685', { bruise: '#6a4a5c' }),
      robe: M.woven('#bdb6a5', { step: 2, k: 0.7, stain: '#6c5c48', wet: 5 }),
      robeDk: M.woven('#74191e', { step: 2, twill: true, stain: '#2c080c', wet: 4 }),
      trim: M.brocade('#a08038', '#ecd48a'),
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      bone: BONE,
      iron: M.iron('#38261c', { rust: 8 }),
      mouth: MOUTH,
    },
  },
  vat: {
    seed: 5314,
    cells: {
      iron: M.iron('#36322f', { rust: 9 }),
      ironDk: M.iron('#26221e', { rust: 7 }),
      rust: M.iron('#8b441e', { rust: 12 }),
      dome: M.membrane('#909e38', { vein: '#4a5a14' }),
      domeDk: M.membrane('#5e6a1d', { vein: '#2c360c' }),
      copper: M.bronze('#a25d34', { green: 9 }),
      verd: VERD,
      pipe: M.iron('#4c5040', { rust: 8 }),
      slime: M.membrane('#738d1f', { vein: '#3c4c0c' }),
    },
  },
  reed: {
    seed: 5315,
    cells: {
      flesh: M.raw('#9a5f5f'),
      fleshDk: M.raw('#592f32'),
      stone: M.stone('#58584a', { lichen: ['#8a8a4c'] }),
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      bone: BONE,
      verd: VERD,
      mouth: MOUTH,
      cord: ROPE,
    },
  },
  grandcantor: {
    seed: 5316,
    cells: {
      skin: M.skin('#95776d', { bruise: '#5a3a5c', vein: '#4a3040' }),
      flesh: M.raw('#79333c'),
      fleshDk: M.raw('#451d26'),
      chitin: M.shell('#2f2e41', { gloss: 0.3, tint: '#4a3c6c' }),
      chitinDk: M.shell('#181824', { gloss: 0.22, tint: '#2c2444' }),
      bone: BONE,
      boneDk: BONE_DK,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      mouth: MOUTH,
      verd: VERD,
      horn: M.bronze('#9c7a36', { green: 5, bright: 0.5 }),
      hornIn: M.raw('#49181f'),
      trim: M.brocade('#a48c4c', '#f0dca0'),
      leg: M.shell('#413a33', { gloss: 0.25 }),
    },
  },
  gatewarden: {
    seed: 5317,
    cells: {
      stone: M.stone('#989489', { lichen: ['#a08c4a', '#7c8464'], wet: 6 }),
      stoneDk: M.stone('#514e46', { lichen: ['#6c6c44'], wet: 5 }),
      bone: BONE,
      boneDk: BONE_DK,
      chitin: M.shell('#a6adb2'),
      chitinDk: M.shell('#535d67'),
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      mouth: MOUTH,
      verd: VERD,
      trim: M.brocade('#a8925a', '#f0d890'),
    },
  },
  seal: {
    seed: 5318,
    cells: {
      stone: M.stone('#9e9b90', { lichen: ['#a08c4a', '#7c8464'] }),
      stoneDk: M.stone('#4f4c45'),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      trim: M.brocade('#a8925a', '#f0d890'),
    },
  },
  graftmother: {
    seed: 5319,
    cells: {
      case: M.wood('#904a1f'),
      caseDk: M.wood('#4f210f'),
      flesh: M.raw('#92434d'),
      fleshDk: M.raw('#54202a'),
      bone: BONE,
      boneDk: BONE_DK,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      sac: M.membrane('#a27534', { vein: '#6a2c1c' }),
      sacDk: M.membrane('#553920', { vein: '#2c1410' }),
      verd: VERD,
      horn: M.bronze('#955c26', { green: 3 }),
      leg: M.wood('#4a3a2c'),
    },
  },
  vaelfolk: {
    seed: 5320,
    cells: {
      skin: M.skin('#b0baae', { bruise: '#7c90a4', blood: '#a89a8c', vein: '#6a8a94' }),
      skinDk: M.skin('#717e71', { bruise: '#4c5c74', blood: '#6c6458', vein: '#3c5058' }),
      crystal: M.crystal('#bcced8'),
      crystalDk: M.crystal('#627d8e'),
      frill: M.membrane('#be8053', { vein: '#8a4a34' }),
      rib: BONE,
      eye: M.ember('#d6ac61'),
      cord: M.rope('#917f5c'),
      mouth: M.gullet('#291c1e'),
    },
  },
  zealot: {
    seed: 5321,
    cells: {
      skin: M.skin('#947160', { bruise: '#5c3a4c', vein: '#4c3a40' }),
      hood: M.woven('#5a1f24', { step: 3, twill: true, stain: '#22080c', wet: 5 }),
      hoodDk: M.woven('#290e12', { step: 3, twill: true }),
      plate: M.bronze('#906c40', { green: 4 }),
      plateDk: M.iron('#252428', { rust: 7 }),
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      bone: BONE,
      iron: M.iron('#2b2d34', { rust: 7 }),
      cord: M.rope('#782322'),
      mouth: MOUTH,
    },
  },
  marksman: {
    seed: 5322,
    cells: {
      skin: M.skin('#959894', { bruise: '#5c5870', vein: '#48545c' }),
      cloak: M.plumage('#5c6857'),
      cloakDk: M.plumage('#39433a'),
      plate: M.iron('#2d3037'),
      bone: BONE,
      reed: M.bone('#c6bca0', { stain: '#8a6a34' }),
      reedDk: M.bone('#807457', { stain: '#4a3418' }),
      brass: BRONZE,
      iron: IRON,
      cord: M.rope('#9d7023'),
      mouth: MOUTH,
    },
  },
  mender: {
    seed: 5323,
    cells: {
      skin: M.skin('#bca595', { bruise: '#84607c', vein: '#7a5a6c' }),
      robe: M.woven('#7c6074', { step: 2, stain: '#3c2838', wet: 4 }),
      robeDk: M.woven('#48252d', { step: 2 }),
      amber: M.membrane('#dc832c', { vein: '#8a3a0c', glow: '#ffc05a' }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      cord: M.rope('#986323'),
      mouth: MOUTH,
    },
  },
  subcantor: {
    seed: 5324,
    cells: {
      skin: M.skin('#9a9a95'),
      robe: M.woven('#5e6c5c', { step: 2, stain: '#2c3428', wet: 5 }),
      robeDk: M.woven('#46544a', { step: 2 }),
      sash: M.woven('#b4ac97', { step: 2, k: 0.7 }),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      iron: IRON,
      mouth: MOUTH,
      verd: VERD,
      wood: M.wood('#693f23'),
      woodDk: M.wood('#3e2516'),
    },
  },
  resonant: {
    seed: 5325,
    cells: {
      skin: M.skin('#8e6858', { bruise: '#5a3448', vein: '#4c3438' }),
      skinDk: M.skin('#534339'),
      gong: M.bronze('#c18b41', { green: 3, bright: 0.55, dents: 200 }),
      wrap: M.leather('#6c3b25'),
      wrapDk: M.leather('#4a2719'),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      rope: ROPE,
      verd: VERD,
      iron: IRON,
      mouth: MOUTH,
      gongDk: M.bronze('#915a25', { dents: 160 }),
    },
  },
  hivecantor: {
    seed: 5326,
    cells: {
      skin: M.skin('#ccb2a9', { bruise: '#a07088', vein: '#8a5a70' }),
      skinDk: M.skin('#957c72', { bruise: '#6c4860' }),
      stripe: M.membrane('#c57f2b', { vein: '#6a300c' }),
      nerve: M.raw('#8a2f47', { fat: '#f0a0a8' }),
      nerveDk: M.raw('#55192e'),
      bone: BONE,
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      shroud: M.membrane('#9b7d4d', { vein: '#5c3c24' }),
      iron: IRON,
      mouth: M.gullet('#3c0e18'),
      amber: M.ember('#e6a047'),
    },
  },
  rootbell: {
    seed: 5327,
    cells: {
      bronze: M.bronze('#93642d', { green: 7 }),
      bronzeDk: BRONZE_DK,
      verd: VERD,
      root: M.root('#66503a'),
      rootDk: M.root('#40301f'),
      chain: M.iron('#27282f', { rust: 8 }),
      heart: M.ember('#f5be72'),
      crack: M.ember('#8a4014'),
      bone: BONE,
      iron: IRON,
    },
  },
  lastbell: {
    seed: 5329,
    cells: {
      bronze: M.bronze('#96652c', { green: 9 }),
      bronzeLt: M.bronze('#c08a45'),
      verd: VERD,
      root: M.root('#66503a'),
      rootDk: M.root('#40301f'),
      petal: M.membrane('#9a4bb0', { vein: '#e08ad0' }),
      petalDk: M.membrane('#4c2560', { vein: '#7e4a94' }),
      leaf: M.membrane('#9c6034', { vein: '#5a2c1a' }),
      throat: M.gullet('#2c0f24'),
      bone: BONE,
      iron: IRON,
      pupil: M.iron('#15131c', { rust: 1 }),
    },
  },
  rootanchor: {
    seed: 5328,
    cells: {
      root: M.root('#66503a'),
      rootDk: M.root('#40301f'),
      stone: M.stone('#5f5d52', { lichen: ['#7c7c4a'] }),
      bronze: BRONZE,
      bronzeDk: BRONZE_DK,
      bone: BONE,
      verd: VERD,
      heart: M.ember('#f5be72'),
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
    const names = CHOIR_CELLS[kind] ?? APART[kind];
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
