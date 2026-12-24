import * as THREE from 'three';
import { shareTexture } from './free.js';
import { WALL_SKINS, FLOOR_SKINS } from '../engine/defs.js';
import { CHOIR_KINDS, choirAtlasName } from './choir_cells.js';

// Vite resolves + hashes these at build time, so dev and production builds use the same code path.
const urls = import.meta.glob(['../../assets/baked/*.png', '!../../assets/baked/enemy_tollbearer_idle.png', '!../../assets/baked/weapon_flarecannon.png'], {
  eager: true,
  query: '?url',
  import: 'default',
});
const URL_BY_NAME = Object.fromEntries(Object.entries(urls).map(([p, u]) => [p.split('/').pop().replace('.png', ''), u]));

const loader = new THREE.TextureLoader();
const CHOIR_ATLASES = CHOIR_KINDS.map(choirAtlasName); // the ten creature atlases (models_choir.js)
const ATLASES = new Set(['tollbearer_atlas', 'flarecannon_atlas', 'props_atlas', 'decals_atlas', 'decals_floor_atlas', 'guns_atlas', ...CHOIR_ATLASES]);

export function loadTex(name, { repeat = true, srgb = true } = {}) {
  const url = URL_BY_NAME[name];
  if (!url) return Promise.reject(new Error('unknown baked texture ' + name));
  return new Promise((resolve, reject) =>
    loader.load(
      url,
      (t) => {
        t.magFilter = THREE.NearestFilter; // crisp texels up close
        t.minFilter = THREE.NearestMipmapLinearFilter; // no shimmer at distance
        t.anisotropy = 4;
        if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        resolve(shareTexture(t));
      },
      undefined,
      () => reject(new Error('failed to load texture ' + name)),
    ),
  );
}

// Textures that are not skins (props, atlases, the title art, water) are listed here. Wall and floor SKINS come from the skin tables in defs.js and
// SKIES from the baked files themselves,
// so adding a skin or a sky means a recipe, a defs row and a bake: no list to edit (Gate 3).
const FIXED = [
  'wall_bulkhead_a',
  'floor_planks_a',
  'ceiling_a',
  'crate_wood_a',
  'pod_organic_a',
  'door_hatch_a',
  'tollbearer_atlas',
  'flarecannon_atlas',
  'props_atlas',
  'ui_title_art',
  'water_dusk',
  'awning_stripe_a',
  'boat_hull_a',
  'floor_ember_a',
  'door_gill_a',
  'floor_spore_a',
  ...CHOIR_ATLASES,
];
const SKIES = Object.keys(URL_BY_NAME).filter((n) => n.startsWith('sky_'));
const NAMES = [...new Set([...FIXED, ...SKIES, ...Object.values(WALL_SKINS), ...Object.values(FLOOR_SKINS).map((f) => f.tex)])];

/**
 * The painted skies are not periodic: wrapped round the dome their left and right edges meet in a hard vertical seam (audit A12). Cross-fade the last
 * B columns into the first B and drop them, so the
 * image tiles horizontally. (Browser only: it draws through a canvas.)
 */
function makeSeamlessUnsafe(t) {
  const img = t.image;
  if (typeof document === 'undefined' || !img?.width) return t;
  const W = img.width,
    H = img.height,
    B = Math.round(W * 0.125),
    W2 = W - B,
    src = document.createElement('canvas');
  src.width = W;
  src.height = H;
  const sc = src.getContext('2d');
  sc.drawImage(img, 0, 0);
  const a = sc.getImageData(0, 0, W, H).data,
    out = new Uint8ClampedArray(W2 * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W2; x++)
      for (let c = 0; c < 4; c++) {
        const o = a[(y * W + x) * 4 + c];
        out[(y * W2 + x) * 4 + c] = x >= B ? o : Math.round(a[(y * W + W2 + x) * 4 + c] * (1 - x / B) + o * (x / B));
      }
  const dst = document.createElement('canvas');
  dst.width = W2;
  dst.height = H;
  dst.getContext('2d').putImageData(new ImageData(out, W2, H), 0, 0);
  const nt = new THREE.CanvasTexture(dst);
  nt.magFilter = t.magFilter;
  nt.minFilter = t.minFilter;
  nt.wrapS = nt.wrapT = t.wrapS;
  nt.colorSpace = t.colorSpace;
  nt.anisotropy = t.anisotropy;
  t.dispose();
  return shareTexture(nt);
}

/** a cosmetic fix must never take the game down: any canvas failure keeps the original sky (audit R10) */
function makeSeamless(t) {
  try {
    return makeSeamlessUnsafe(t);
  } catch {
    return t;
  }
}

/** a picture, still packed: its bytes are opened by pixelsOf when a level needs them */
const loadImage = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('failed to load ' + url));
    img.src = url;
  });
/** a picture's bytes: { width, height, data } */
function pixelsOf(img) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height);
}

/** make(value) runs the first time somebody asks for out[name], not while the site is opening */
const whenAsked = (out, name, make) =>
  Object.defineProperty(out, name, {
    enumerable: true,
    configurable: true,
    get() {
      const value = make();
      Object.defineProperty(out, name, { value, enumerable: true, configurable: true, writable: true });
      return value;
    },
  });

export async function loadAll() {
  const out = {},
    // a cosmetic layer must never take the game down: a build without the baked file goes on without it, and says so
    optional = (name, note, other) =>
      loadTex(name, { repeat: false }).then(
        (t) => ((t.needsUpdate = true), (out[name] = t)),
        () => {
          console.warn(`${name} is not baked: ${note}`);
          out[name] = other;
        },
      ),
    clear = () => new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  await Promise.all([
    ...NAMES.map(async (n) => {
      out[n] = await loadTex(n, { repeat: !ATLASES.has(n) && n !== 'ui_title_art' && n !== 'door_hatch_a' });
    }),
    optional('decals_atlas', 'no marks will be drawn', clear()),
    optional('decals_floor_atlas', 'the floors carry no marks', clear()), // the marks floors carry before anyone fights on them (floorscatter.js)
    optional('guns_atlas', 'the guns use the old weapon atlas', null), // the guns' own materials
    loadTex('paper_grain', { srgb: false }).then((t) => (out.paper_grain = t)),
    // the baked light of the levels that have it (lightfield.js): read as plain numbers when its level is built (13 MB a level once opened, so it is not
    // kept), and the level is drawn without it if anything goes wrong
    ...Object.keys(URL_BY_NAME)
      .filter((n) => n.startsWith('light_'))
      .map(async (n) => {
        const img = await loadImage(URL_BY_NAME[n]).catch((e) => (console.warn(n + ': no baked light', e), null));
        Object.defineProperty(out, n, { enumerable: true, get: () => img && pixelsOf(img) });
      }),
  ]);
  out.guns_atlas ??= out.flarecannon_atlas;
  for (const n of SKIES) {
    const painted = out[n];
    whenAsked(out, n, () => makeSeamless(painted)); // every painted sky, sewn when a level first stands under it
  }
  // the wainscot is at the bottom of the tile and plain plaster above it: it must not repeat up a tall wall
  out.wall_plaster_a.wrapT = THREE.ClampToEdgeWrapping;
  out.paper_grain.magFilter = out.paper_grain.minFilter = THREE.LinearFilter;
  out.paper_grain.generateMipmaps = false;
  return out;
}
export const titleArtUrl = () => URL_BY_NAME.ui_title_art;
/* * the picture behind the campaign epilogue: its own painting once baked, the Gate's sky until then (the game never depends on the bake) */
export const endingArtUrl = () => URL_BY_NAME.ui_ending_art ?? URL_BY_NAME.sky_gate;
// the last card of the cold open: the tower burning teal over the quay (falls back to the title picture)
export const coldTowerUrl = () => URL_BY_NAME.ui_cold_tower ?? URL_BY_NAME.ui_title_art;
// FREEZE F9: the coast from the lighthouse (the first cards of Campaign One's epilogue; falls back to the Gate's doorway)
export const endingCoastUrl = () => URL_BY_NAME.ui_ending_coast ?? URL_BY_NAME.ui_ending_art ?? URL_BY_NAME.sky_gate;
// FREEZE F9: the door with the lamp still dark (the first cards of Campaign Two's epilogue)
export const endingLampDarkUrl = () => URL_BY_NAME.ui_ending_lamp_dark ?? URL_BY_NAME.ui_ending_art_2 ?? URL_BY_NAME.ui_ending_art ?? URL_BY_NAME.sky_gate;
// the Unrung Gate's door, the lamp and the figure (Campaign Two's epilogue)
export const endingArt2Url = () => URL_BY_NAME.ui_ending_art_2 ?? URL_BY_NAME.ui_ending_art ?? URL_BY_NAME.sky_gate;
