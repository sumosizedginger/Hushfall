// The ROOT ANCHOR of Act D: a root that clenches a pillar and holds the Bell's chain. (The Resonant, the Hive Cantor and the Root Bell moved to
// models_great.js on 2026-12-23, rebuilt.) Same contract as models_choir.js: the view owns `root`, `pose(p)` writes only the rig, front is +z.
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI;

// ------------------------------------------------------------------------------------------------------------------ ROOT ANCHOR
/**
 * One of four roots that clench the top of a pillar and hold the Bell's chain: a bronze collar, four twisted roots that rise into a clasp, an amber
 * bud, a cord that climbs out of sight. 3.4 m. When it is cut the roots slump and the bud goes dark.
 */
export function rootanchor(tex) {
  const C = cellsOf('rootanchor');
  return makeCreature(
    tex,
    (R) => {
      R.cyl(null, 0.9, 1.0, 0.4, 10, C.stone, { pos: [0, 0.2, 0] });
      R.tor(null, 0.88, 0.08, 5, 18, C.bronze, { pos: [0, 0.42, 0], rot: [PI / 2, 0, 0] });
      R.joint('roots', null, [0, 0.4, 0]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + 0.4,
          tw = 0.9 + 0.2 * (i % 2);
        R.tube(
          'roots',
          [0, 0.25, 0.55, 0.95, 1.4, 1.9, 2.4].map((y, k) => {
            const r = 0.12 + 0.85 * Math.pow(Math.abs(k - 3) / 3, 1.3);
            return [S(a + k * tw * 0.35) * r, y, K(a + k * tw * 0.35) * r];
          }),
          [0.17, 0.15, 0.13, 0.11, 0.09, 0.075, 0.06],
          6,
          i % 2 ? C.root : C.rootDk,
        );
      }
      R.tor('roots', 0.6, 0.08, 5, 16, C.bronzeDk, { pos: [0, 2.3, 0], rot: [PI / 2, 0, 0] });
      R.joint('bud', 'roots', [0, 2.55, 0]);
      R.sph('bud', 0.3, 8, 6, 'amber', {});
      R.cone('bud', 0.1, 0.34, 6, C.bone, { pos: [0, 0.3, 0] });
      R.tube(
        'roots',
        [
          [0, 2.7, 0],
          [0.04, 3.0, 0.02],
          [0, 3.3, 0],
        ],
        [0.04, 0.034, 0.02],
        5,
        C.rootDk,
      );
      R.tube(
        'roots',
        [
          [0.3, 0.4, 0.2],
          [0.8, 0.55, 0.4],
          [1.1, 0.5, 0.7],
        ],
        [0.1, 0.07, 0.03],
        5,
        C.root,
      ); // a root crawling off over the stone
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        f = p.flash || 0;
      J.roots.scale.set(1 + 0.04 * f, Math.max(0.35, 1 - 0.55 * d), 1 + 0.04 * f);
      J.roots.rotation.z = S(t * 1.2) * 0.02 * (1 - d) + d * 0.2;
      J.bud.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.15 * S(t * 3) + 0.4 * f);
    },
  );
}
