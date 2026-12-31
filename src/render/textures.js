import * as THREE from 'three';
import { FIT, plasterWall } from './plaster.js';
import { withoutScratches } from './stonework.js';
import { shareTexture } from './free.js';
import { WALL_SKINS, FLOOR_SKINS } from '../engine/defs.js';
import { CHOIR_KINDS, choirAtlasName } from './choir_cells.js';
import { Paintings } from './paintings.js';

// Vite resolves + hashes these at build time, so dev and production builds use the same code path.
const urls = import.meta.glob(['../../assets/baked/*.png', '!../../assets/baked/enemy_tollbearer_idle.png', '!../../assets/baked/weapon_flarecannon.png'], {
  eager: true,
  query: '?url',
  import: 'default',
});
const URL_BY_NAME = Object.fromEntries(Object.entries(urls).map(([p, u]) => [p.split('/').pop().replace('.png', ''), u]));

const CHOIR_ATLASES = CHOIR_KINDS.map(choirAtlasName); // the ten creature atlases (models_choir.js)
const ATLASES = new Set(['tollbearer_atlas', 'flarecannon_atlas', 'props_atlas', 'decals_atlas', 'decals_floor_atlas', 'guns_atlas', ...CHOIR_ATLASES]);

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
 * B columns into the first B and drop them, so the image tiles horizontally. A cosmetic fix must never take the game down: any canvas failure keeps the
 * original picture (audit R10)
 */
function seamless(img) {
  try {
    const W = img.width,
      H = img.height,
      B = Math.round(W * 0.125),
      W2 = W - B,
      a = pixelsOf(img).data,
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
    return dst;
  } catch {
    return img;
  }
}
/** what `how` makes of a picture's bytes, as a canvas; null where there is none to draw on */
function drawn(img, how) {
  try {
    const { width, height, data } = how(pixelsOf(img)),
      c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    c.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
    return c;
  } catch {
    return null;
  }
}
/** a picture's bytes: { width, height, data } */
function pixelsOf(img) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height);
}

/** a picture over the wire, still packed. A line that drops for a moment gets two more chances */
async function load(name, soon) {
  for (let tries = 1; ; tries++) {
    try {
      return await new Promise((resolve, reject) => {
        const img = new Image();
        img.fetchPriority = soon ? 'high' : 'low';
        const done = (then) => () => ((img.onload = img.onerror = null), then());
        img.onload = done(() => resolve(img));
        img.onerror = done(() => reject(new Error('failed to load ' + name)));
        img.src = URL_BY_NAME[name];
      });
    } catch (e) {
      if (tries === 3) throw e;
      await new Promise((ok) => setTimeout(ok, 700 * tries));
    }
  }
}

/** the empty painting, set up as it will be used, and what happens when its picture comes */
function make(name) {
  const t = shareTexture(new THREE.Texture()),
    sky = name.startsWith('sky_'),
    paper = name === 'paper_grain';
  t.name = name;
  t.magFilter = paper ? THREE.LinearFilter : THREE.NearestFilter; // crisp texels up close
  t.minFilter = paper ? THREE.LinearFilter : THREE.NearestMipmapLinearFilter; // no shimmer at distance
  t.generateMipmaps = !paper;
  t.anisotropy = 4;
  if (!ATLASES.has(name) && name !== 'ui_title_art' && name !== 'door_hatch_a') t.wrapS = t.wrapT = THREE.RepeatWrapping;
  // the wainscot is at the bottom of the tile and plain plaster above it: it must not repeat up a tall wall (plaster.js: four panels wide, two high)
  const wall = name === 'wall_plaster_a';
  if (wall) t.wrapT = THREE.ClampToEdgeWrapping;
  if (!paper) t.colorSpace = THREE.SRGBColorSpace;
  return {
    value: t,
    fill: (img) => {
      const wide = wall && drawn(img, plasterWall);
      if (wide) t.repeat.set(...FIT);
      t.image = sky ? seamless(img) : wide || (name === 'tower_stone_a' && drawn(img, withoutScratches)) || img;
      t.needsUpdate = true;
    },
  };
}

/** every painting of the game, none of them fetched yet (paintings.js) */
export function openPaintings() {
  const has = (n) => n in URL_BY_NAME,
    spare = ['decals_atlas', 'decals_floor_atlas', 'guns_atlas'], // marks on floors and walls, the guns' own materials: a build without them goes on
    lights = Object.keys(URL_BY_NAME).filter((n) => n.startsWith('light_')),
    paint = new Paintings({ names: [...new Set([...NAMES, 'paper_grain', ...spare, ...lights])].filter(has), load, make, read: pixelsOf, spare }),
    { tex } = paint;
  for (const n of ['decals_atlas', 'decals_floor_atlas']) if (!has(n)) tex[n] = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  if (!has('guns_atlas')) Object.defineProperty(tex, 'guns_atlas', { get: () => tex.flarecannon_atlas });
  return paint;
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
