// SIXTEEN MATERIALS TO A SHEET (PT-153). What the cast is made of, painted as pieces of cloth, hide and metal that repeat without a seam (src/render/tiles.js says how they are
// worn). Every mark is laid down again wherever it hangs over the edge, with the same seed, so the two halves meet. What makes a material here:
//   three sizes of thing at once: big quiet stains, the weave or the grain, and single points; a groove is a dark line with a light one under it, so it is cut IN;
//   nothing you would know again (a button, a tear): it would come back every 80 cm. Those are sculpted, or painted corner by corner on the body.
// p5 lays the flat paint and the points, p5.brush draws every line that is meant to look drawn.
import { hex, mix } from './paint_util.js';
import { PERIOD as N } from '../../src/render/tiles.js';

const TAU = Math.PI * 2,
  dk = (c, k) => mix(c, '#05060a', k),
  lt = (c, k) => mix(c, '#fff4dc', k);

/** the painter of one material: `g` the baker's kit, (X, Y) the corner of its tile */
export function painter(g, X, Y, seed) {
  const { p } = g,
    r = (a, b) => g.rnd(a, b);
  let mark = seed * 1000;
  /** `fn(x, y)` at every place where a mark of this box is seen on the tile */
  const over = (x0, y0, x1, y1, fn) => {
    mark++;
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N])
        if (x1 + dx > -1 && x0 + dx < N + 1 && y1 + dy > -1 && y0 + dy < N + 1) {
          g.raw.seed(mark);
          g.raw.noiseSeed(mark);
          fn(X + dx, Y + dy);
        }
  };
  const box = (pts, m = 3) => [
    Math.min(...pts.map((q) => q[0])) - m,
    Math.min(...pts.map((q) => q[1])) - m,
    Math.max(...pts.map((q) => q[0])) + m,
    Math.max(...pts.map((q) => q[1])) + m,
  ];
  const T = {
    r,
    many: (n, fn) => Array.from({ length: n }, (_, i) => fn(i)),
    /** a line drawn by hand through `pts` */
    draw(pts, col, wt = 1, kind = '2B') {
      over(...box(pts), (ox, oy) => {
        g.stroke(kind, col, wt);
        for (let i = 1; i < pts.length; i++) g.line(ox + pts[i - 1][0], oy + pts[i - 1][1], ox + pts[i][0], oy + pts[i][1]);
      });
    },
    /** a thin even line, see-through */
    hair(pts, col, a = 120, wt = 1) {
      over(...box(pts), (ox, oy) => {
        p.push();
        p.noFill();
        p.stroke(...hex(col), a);
        p.strokeWeight(wt);
        for (let i = 1; i < pts.length; i++)
          p.line(ox + pts[i - 1][0] - p.width / 2, oy + pts[i - 1][1] - p.height / 2, ox + pts[i][0] - p.width / 2, oy + pts[i][1] - p.height / 2);
        p.pop();
      });
    },
    /** cut into it: dark, and the light on its lower lip */
    cut(pts, dark, light, a = 150, wt = 1) {
      T.hair(
        pts.map(([x, y]) => [x + 0.4, y + 1]),
        light,
        a * 0.7,
        wt,
      );
      T.hair(pts, dark, a, wt);
    },
    dot(x, y, col, a = 255, w = 1, h = w) {
      over(x, y, x + w, y + h, (ox, oy) => {
        p.push();
        p.noStroke();
        p.fill(...hex(col), a);
        p.rect(Math.round(ox + x) - p.width / 2, Math.round(oy + y) - p.height / 2, w, h);
        p.pop();
      });
    },
    dots: (n, cols, a = 160, w = 1) => T.many(n, (i) => T.dot(r(0, N), r(0, N), cols[i % cols.length], r(a * 0.5, a), w)),
    /** a pool of thin colour with no edge you could point at; `sq` flatter, `sx` longer */
    pool(x, y, rad, col, a = 90, { sq = 1, layers = 5, rough = 0.28 } = {}) {
      const ph = T.many(4, () => r(0, TAU)),
        out = T.many(20, (i) => {
          const t = (i / 20) * TAU,
            k = 1 + rough * (Math.sin(2 * t + ph[0]) + 0.7 * Math.sin(3 * t + ph[1]) + 0.5 * Math.sin(5 * t + ph[2])) * 0.6;
          return [Math.cos(t) * rad * k, Math.sin(t) * rad * k * sq];
        });
      over(x - rad * 1.6, y - rad * 1.6 * sq, x + rad * 1.6, y + rad * 1.6 * sq, (ox, oy) => {
        p.push();
        p.noStroke();
        p.fill(...hex(col), a / layers);
        for (let l = 0; l < layers; l++) {
          const k = 1 - (0.75 * l) / layers;
          p.beginShape(p.TRIANGLE_FAN);
          p.vertex(ox + x - p.width / 2, oy + y - p.height / 2);
          for (let i = 0; i <= 20; i++) p.vertex(ox + x + out[i % 20][0] * k - p.width / 2, oy + y + out[i % 20][1] * k - p.height / 2);
          p.endShape();
        }
        p.pop();
      });
    },
    pools: (n, cols, rad, a, o) => T.many(n, (i) => T.pool(r(0, N), r(0, N), r(...rad), cols[i % cols.length], a, o)),
    /** a line that wanders: from (x, y) towards `dir`, `len` long */
    walk(x, y, dir, len, turn = 0.35, step = 4) {
      const pts = [[x, y]];
      let a = dir;
      for (let q = 0; q < len; q += step) {
        a += r(-turn, turn) + (dir - a) * 0.15;
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        pts.push([x, y]);
      }
      return pts;
    },
    /** cells that lie against one another (hide, cracked varnish, stone): the borders between `n` seeds, handed to `edge(pts, i, j)` */
    cells(n, edge, sx = 1) {
      const s = T.many(n, () => [r(0, N), r(0, N)]),
        who = (x, y) => {
          let b = 0,
            bd = 1e9;
          s.forEach(([a, c], i) => {
            const ex = Math.abs(((x - a + N * 1.5) % N) - N / 2) * sx,
              ey = Math.abs(((y - c + N * 1.5) % N) - N / 2),
              d = ex * ex + ey * ey;
            if (d < bd) [bd, b] = [d, i];
          });
          return b;
        };
      const map = T.many(N, (y) => T.many(N, (x) => who(x, y)));
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const a = map[y][x];
          edge(x, y, a !== map[y][(x + 1) % N] || a !== map[(y + 1) % N][x], a !== map[y][(x + N - 1) % N] || a !== map[(y + N - 1) % N][x], a);
        }
    },
  };
  return T;
}

// ------------------------------------------------------------------------------------------------------------------------------------------------ hide
/** what has been in the water: mottled, veined, goose-fleshed. `bruise` and `blood` the colours under it */
const skin = (base, { bruise = '#5c4a68', blood = '#8a4a4c', vein = '#3c4a5c', k = 1 } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [lt(base, 0.28), mix(base, blood, 0.4), dk(base, 0.3), mix(base, bruise, 0.5)], [12, 26], 120 * k);
    T.pools(9, [mix(base, bruise, 0.8), mix(base, blood, 0.7), dk(base, 0.4)], [4, 11], 130 * k, { rough: 0.5 });
    T.many(5, () => {
      const trunk = T.walk(T.r(0, 96), T.r(0, 96), T.r(1, 2.1), T.r(34, 60), 0.5);
      T.hair(trunk, mix(base, vein, 0.8), 105 * k, 1.3);
      for (const q of trunk.slice(2, -1)) if (T.r(0, 1) < 0.35) T.hair(T.walk(...q, T.r(0, 3.1), T.r(8, 18), 0.6), mix(base, vein, 0.7), 85 * k);
    });
    T.many(12, () => T.cut(T.walk(T.r(0, 96), T.r(0, 96), T.r(-0.3, 0.3), T.r(6, 14), 0.3, 3), dk(base, 0.55), lt(base, 0.4), 80 * k)); // (where it folds)
    T.many(420, () => {
      const [x, y] = [T.r(0, 96), T.r(0, 96)];
      T.dot(x, y, dk(base, 0.4), T.r(12, 46) * k);
      T.dot(x, y - 1, lt(base, 0.4), T.r(10, 38) * k);
    });
  },
});
/** raw: strings of muscle with fat between them, wet */
const raw = (base, { fat = '#e6c0a2', deep = '#2c070c' } = {}) => ({
  base,
  paint(T) {
    T.pools(6, [dk(base, 0.4), lt(base, 0.16)], [12, 24], 130, { sq: 1.6 });
    T.many(34, (i) => {
      const x = (i / 34) * 96 + T.r(-1, 1);
      T.draw(T.walk(x, T.r(0, 96), Math.PI / 2, T.r(30, 70), 0.16, 6), i % 3 ? mix(base, deep, 0.4) : lt(base, 0.22), i % 3 ? 1 : 0.8, 'HB');
    });
    T.many(9, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(12, 34), 0.25), fat, 130, 1.2));
    T.dots(46, ['#ffe2d4', lt(base, 0.6)], 220);
  },
});
/** hide with a grain, scuffed where it has rubbed */
const leather = (base, { scuff = 0.42, n = 190 } = {}) => ({
  base,
  paint(T) {
    T.pools(8, [dk(base, 0.4), lt(base, 0.16), dk(base, 0.2)], [12, 26], 130);
    T.cells(n, (x, y, low, high) => {
      if (low) T.dot(x, y, dk(base, 0.6), 130);
      else if (high) T.dot(x, y, lt(base, 0.28), 75);
    });
    T.many(5, () => T.cut(T.walk(T.r(0, 96), T.r(0, 96), T.r(-0.5, 0.5), T.r(16, 40), 0.3), dk(base, 0.75), lt(base, 0.3), 150, 1.2));
    T.many(9, () => T.draw(T.walk(T.r(0, 96), T.r(0, 96), T.r(0.5, 1.1), T.r(6, 16), 0.1), lt(base, scuff), 0.8, 'cpencil'));
  },
});
// ----------------------------------------------------------------------------------------------------------------------------------------------- cloth
/** an oiled coat: stiff, cracked like old varnish, white with salt where it dried */
const oilskin = (base, { salt = '#c8b8a4', shine = 0.3 } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [dk(base, 0.42), lt(base, 0.14), dk(base, 0.22)], [14, 30], 130, { sq: 1.5 });
    T.cells(46, (x, y, low, high) => {
      if (low && T.r(0, 1) < 0.72) T.dot(x, y, lt(base, 0.36), T.r(40, 120));
      else if (high && T.r(0, 1) < 0.5) T.dot(x, y, dk(base, 0.7), 90);
    });
    T.many(13, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(26, 72), 0.09, 6), dk(base, 0.6), T.r(60, 150), T.r(1, 2.4))); // (run down it)
    T.many(8, () => T.draw(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(14, 40), 0.09, 6), lt(base, shine), 0.9)); // (the wet edge of a fold)
    T.many(4, () => {
      const [x, y, q] = [T.r(0, 96), T.r(0, 96), T.r(9, 16)];
      T.pool(x, y, q, salt, 34, { layers: 2 });
      T.many(26, () => T.dot(x + T.r(-q, q), y + T.r(-q, q), salt, T.r(30, 130)));
    });
  },
});
/** wool, linen, sacking: threads over and under. `step` how coarse, `twill` runs slanting */
const woven = (base, { step = 3, twill = false, k = 1, stain = dk(base, 0.4), wet = 0 } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [dk(base, 0.3), lt(base, 0.16), stain], [13, 28], 120);
    for (let y = 0; y < 96; y += step)
      for (let x = 0; x < 96; x += step) {
        const i = x / step,
          j = y / step,
          on = twill ? (i + j) % 4 : (i + j) % 2,
          a = T.r(24, 80) * k;
        if (on === 0) T.dot(x, y, lt(base, 0.42), a, step - 1, twill ? 1 : step - 1);
        else if (on === (twill ? 2 : 1)) T.dot(x, y, dk(base, 0.62), a, step - 1, twill ? step - 1 : 1);
      }
    T.many(16, () =>
      T.hair(T.walk(T.r(0, 96), T.r(0, 96), T.r(0, 1) < 0.5 ? 0 : Math.PI / 2, T.r(18, 60), 0.02), T.r(0, 1) < 0.5 ? lt(base, 0.4) : dk(base, 0.5), 70 * k),
    ); // (a thick thread)
    T.many(6, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(24, 60), 0.1, 6), dk(base, 0.5), T.r(50, 110), T.r(1, 3)));
    T.many(wet, () => T.pool(T.r(0, 96), T.r(0, 96), T.r(6, 14), stain, 110, { sq: 1.7, layers: 2 }));
    T.dots(24, [lt(base, 0.6)], 110); // lint
  },
});
/** a priest's strip: a figure in worn gold thread on the ground */
const brocade = (base, thread) => ({
  base,
  paint(T) {
    woven(base, { step: 2, k: 0.8 }).paint(T);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = [i * 24 + (j % 2) * 12 + 6, j * 24 + 12],
          leaf = (a, l) => {
            const [c, s] = [Math.cos(a), Math.sin(a)];
            return [
              [0, 0],
              [l * 0.5, l * 0.3],
              [l, 0],
              [l * 0.5, -l * 0.3],
              [0, 0],
            ].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
          };
        for (let q = 0; q < 4; q++) if (T.r(0, 1) < 0.86) T.hair(leaf((q * TAU) / 4 + TAU / 8, 9), thread, T.r(110, 220), 1.1);
        T.dot(cx - 1, cy - 1, lt(thread, 0.4), 220, 2);
      }
  },
});
/** laid rope, its strands on the slant */
const rope = (base) => ({
  base,
  paint(T) {
    for (let q = 0; q < 96; q += 12) {
      T.draw(
        [
          [q, 0],
          [q + 48, 48],
          [q + 96, 96],
        ],
        dk(base, 0.62),
        2,
      );
      for (const [o, c, a] of [
        [3, lt(base, 0.12), 150],
        [5, lt(base, 0.42), 200],
        [7, lt(base, 0.2), 150],
        [9, dk(base, 0.3), 120],
      ])
        T.hair(
          [
            [q + o, 0],
            [q + o + 96, 96],
          ],
          c,
          a,
        );
    }
    T.many(26, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), T.r(-0.4, 0.4), T.r(4, 9), 0.4, 3), lt(base, 0.5), 120)); // (fluff)
    T.pools(6, [dk(base, 0.5), '#6a6a34'], [8, 18], 110);
  },
});
// --------------------------------------------------------------------------------------------------------------------------------------- bone and stone
const bone = (base, { stain = '#7a5a2c', crack = '#3a2c1a', k = 1 } = {}) => ({
  base,
  paint(T) {
    T.pools(8, [lt(base, 0.35), mix(base, stain, 0.42), dk(base, 0.18)], [10, 26], 120 * k, { sq: 1.6 });
    T.many(30, () =>
      T.hair(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(18, 60), 0.06, 6), T.r(0, 1) < 0.6 ? mix(base, stain, 0.55) : lt(base, 0.5), 80 * k),
    );
    T.many(6, () => T.cut(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2 + T.r(-0.4, 0.4), T.r(12, 34), 0.4, 3), crack, lt(base, 0.5), 190 * k));
    T.many(44, () => T.dot(T.r(0, 96), T.r(0, 96), dk(base, 0.6), T.r(50, 150) * k, 1, T.r(0, 1) < 0.3 ? 2 : 1));
  },
});
/** `lichen` colours grow on it, `wet` runs down it */
const stone = (base, { lichen = [], wet = 3, grit = 520 } = {}) => ({
  base,
  paint(T) {
    T.pools(10, [dk(base, 0.3), lt(base, 0.2), mix(base, '#6c7480', 0.35)], [10, 26], 130);
    T.dots(grit, [dk(base, 0.55), lt(base, 0.45), dk(base, 0.3), mix(base, '#8c94a0', 0.6)], 130);
    T.many(26, () => {
      const [x, y, w] = [T.r(0, 96), T.r(0, 96), T.r(0, 1) < 0.3 ? 2 : 1];
      T.dot(x, y, dk(base, 0.8), 190, w + 1, w);
      T.dot(x, y + w, lt(base, 0.5), 130, w + 1, 1);
    });
    T.many(4, () => T.cut(T.walk(T.r(0, 96), T.r(0, 96), T.r(0, 3), T.r(16, 44), 0.6, 4), dk(base, 0.8), lt(base, 0.35), 160));
    T.many(wet, () => T.draw(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(30, 70), 0.1, 6), dk(base, 0.5), 2.2));
    T.many(lichen.length * 4, (i) => {
      const [x, y, q, c] = [T.r(0, 96), T.r(0, 96), T.r(2.5, 6), lichen[i % lichen.length]];
      T.pool(x, y, q, c, 190, { layers: 3 });
      T.many(16, () => {
        const a = T.r(0, TAU);
        T.dot(x + Math.cos(a) * q * 1.1, y + Math.sin(a) * q * 1.1, lt(c, 0.3), 190);
      });
    });
  },
});
// ----------------------------------------------------------------------------------------------------------------------------------------------- metal
/** beaten, rubbed bright on its high places, green where the sea sat in it */
const bronze = (base, { green = 4, bright = 0.42, dents = 120 } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [dk(base, 0.42), lt(base, 0.14), mix(base, '#5a2410', 0.5)], [12, 26], 130);
    T.many(dents, () => {
      const [x, y, q] = [T.r(0, 96), T.r(0, 96), T.r(1.6, 3.4)],
        arc = (a, b) => T.many(5, (i) => [x + Math.cos(a + ((b - a) * i) / 4) * q, y + Math.sin(a + ((b - a) * i) / 4) * q]);
      T.hair(arc(3.5, 5.9), dk(base, 0.6), 80); // (a hammer's mark: shaded above, lit below)
      T.hair(arc(0.4, 2.7), lt(base, bright), 95);
    });
    T.many(green, () => {
      const [x, y, q] = [T.r(0, 96), T.r(0, 96), T.r(4, 9)];
      T.pool(x, y, q, '#6f8a5a', 170, { layers: 3 });
      T.many(4, () => T.hair(T.walk(x + T.r(-q, q), y, Math.PI / 2, T.r(8, 34), 0.05), '#7c9468', T.r(40, 100), T.r(1, 2.4)));
      T.many(18, () => T.dot(x + T.r(-q, q) * 1.3, y + T.r(-q, q) * 1.3, T.r(0, 1) < 0.5 ? '#a8bc84' : '#3c4c30', 170));
    });
    T.many(12, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), T.r(-0.8, 0.8), T.r(5, 18), 0.04), lt(base, 0.65), 130));
    T.dots(22, [lt(base, 0.8)], 190);
  },
});
const iron = (base, { rust = 5, bright = 0.32 } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [dk(base, 0.4), lt(base, 0.12), mix(base, '#5a6c80', 0.35)], [12, 26], 130);
    T.cells(30, (x, y, low, high) => {
      if (high && T.r(0, 1) < 0.5)
        T.dot(x, y, lt(base, bright), 80); // (the flats the hammer left)
      else if (low && T.r(0, 1) < 0.5) T.dot(x, y, dk(base, 0.6), 90);
    });
    T.many(rust, () => {
      const [x, y, q] = [T.r(0, 96), T.r(0, 96), T.r(6, 14)],
        near = () => (T.r(-1, 1) + T.r(-1, 1)) * 0.75; // (thick in the middle, a few far out)
      T.pool(x, y, q, '#5e2c14', 130, { layers: 3, rough: 0.6 });
      T.pool(x + T.r(-3, 3), y + T.r(-3, 3), q * 0.5, '#8a4420', 120, { layers: 2, rough: 0.6 });
      T.many(46, () => T.dot(x + near() * q, y + near() * q, ['#a85a2a', '#331408', '#c07c42'][Math.floor(T.r(0, 3))], T.r(60, 180)));
      T.many(3, () => T.hair(T.walk(x + near() * q, y, Math.PI / 2, T.r(8, 26), 0.06), '#5e2c14', 70, T.r(1, 2.6)));
    });
    T.many(12, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), T.r(-1, 1), T.r(5, 20), 0.04), lt(base, 0.5), 110));
    T.dots(70, [dk(base, 0.8), lt(base, 0.4)], 130);
  },
});
const verdigris = (base) => ({
  base,
  paint(T) {
    T.pools(10, [lt(base, 0.35), dk(base, 0.4), '#8a5020'], [8, 20], 140);
    T.dots(260, [lt(base, 0.5), dk(base, 0.55)], 150);
    T.many(9, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(14, 44), 0.06), lt(base, 0.35), 130, 1.4));
  },
});
/** timber that has been in the ground */
const wood = (base) => ({
  base,
  paint(T) {
    T.pools(7, [dk(base, 0.4), lt(base, 0.16)], [10, 24], 130, { sq: 1.8 });
    T.many(38, (i) => T.hair(T.walk((i / 38) * 96 + T.r(-1, 1), T.r(0, 96), Math.PI / 2, T.r(30, 90), 0.05, 6), i % 3 ? dk(base, 0.5) : lt(base, 0.35), 110));
    T.many(3, () => {
      const [x, y] = [T.r(0, 96), T.r(0, 96)];
      for (const q of [2, 4, 6.5])
        T.hair(
          T.many(13, (i) => [x + Math.cos((i / 12) * TAU) * q * 0.6, y + Math.sin((i / 12) * TAU) * q]),
          dk(base, 0.6),
          150,
        );
    });
    T.many(8, () => T.cut(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(12, 40), 0.06, 6), dk(base, 0.8), lt(base, 0.4), 190));
  },
});
/** kelp: a leathery blade with a rib in it, blistered, wet */
const kelp = (base) => ({
  base,
  paint(T) {
    T.pools(8, [dk(base, 0.45), lt(base, 0.2), '#6a4a1c'], [8, 20], 140, { sq: 1.8 });
    T.many(20, () => T.cut(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(20, 60), 0.12, 6), dk(base, 0.6), lt(base, 0.35), 120));
    T.many(60, () => {
      const [x, y] = [T.r(0, 96), T.r(0, 96)];
      T.dot(x, y, dk(base, 0.6), 130, 2);
      T.dot(x, y, lt(base, 0.7), 190);
    });
  },
});
const gullet = (base) => ({
  base,
  paint(T) {
    T.pools(6, ['#5c1c24', dk(base, 0.6)], [10, 22], 130);
    T.many(10, (i) => T.cut(T.walk(0, i * 9.6 + 3, 0, 96, 0.12, 6), dk(base, 0.8), '#8a3a40', 130, 1.4));
    T.dots(20, ['#d89a9a'], 170);
  },
});
// ---------------------------------------------------------------------------------------------------------------------------------------------- growths
/** horn that grew in bands: a beetle's back, a shell, a claw. `gloss` how hard the light sits on it */
const shell = (base, { gloss = 0.4, rib = 7, tint = '#6a4a6a' } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [dk(base, 0.4), lt(base, 0.2), mix(base, tint, 0.45)], [12, 28], 130, { sq: 0.7 });
    for (let y = 0; y < 96; y += rib) T.cut(T.walk(0, y + T.r(-1, 1), 0, 96, 0.1, 6), dk(base, 0.6), lt(base, gloss), T.r(70, 150), T.r(1, 1.6)); // (a year, and another)
    T.many(9, () => T.hair(T.walk(T.r(0, 96), T.r(0, 96), Math.PI / 2, T.r(10, 34), 0.3, 4), dk(base, 0.7), 130));
    T.many(70, () => {
      const [x, y] = [T.r(0, 96), T.r(0, 96)];
      T.dot(x, y, dk(base, 0.65), T.r(60, 170));
      T.dot(x, y + 1, lt(base, 0.4), T.r(30, 100));
    });
    T.many(12, () => T.draw(T.walk(T.r(0, 96), T.r(0, 96), T.r(-0.2, 0.2), T.r(6, 20), 0.1), lt(base, gloss + 0.2), 0.8));
  },
});
/** a bag of something, held up to the light */
const membrane = (base, { vein = dk(base, 0.55), glow = lt(base, 0.35) } = {}) => ({
  base,
  paint(T) {
    T.pools(9, [glow, dk(base, 0.3), mix(base, vein, 0.4)], [10, 26], 150);
    T.many(8, () => {
      const trunk = T.walk(T.r(0, 96), T.r(0, 96), T.r(0, 6.28), T.r(40, 80), 0.5);
      T.hair(trunk, vein, 170, 1.8);
      for (const q of trunk.slice(1)) if (T.r(0, 1) < 0.5) T.hair(T.walk(...q, T.r(0, 6.28), T.r(8, 22), 0.7), vein, 110);
    });
    T.many(20, () => T.dot(T.r(0, 96), T.r(0, 96), lt(base, 0.75), T.r(100, 220), 1, 2));
  },
});
/** black root: ropes of it grown into one another */
const root = (base) => ({
  base,
  paint(T) {
    T.pools(6, [dk(base, 0.5), lt(base, 0.14)], [10, 24], 140, { sq: 2 });
    T.many(26, (i) =>
      T.cut(T.walk((i / 26) * 96 + T.r(-2, 2), T.r(0, 96), Math.PI / 2, T.r(50, 100), 0.4, 5), dk(base, 0.8), lt(base, 0.32), T.r(110, 200), T.r(1, 2.2)),
    );
    T.many(9, () => T.pool(T.r(0, 96), T.r(0, 96), T.r(2, 4), dk(base, 0.8), 210, { layers: 2 }));
    T.dots(70, [lt(base, 0.4), '#5a6a34'], 130);
  },
});
/** feathers, wet and stuck together: each a quill and two sides */
const plumage = (base) => ({
  base,
  paint(T) {
    T.pools(6, [dk(base, 0.4), lt(base, 0.14)], [12, 26], 130);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 6; i++) {
        const [x, y, l] = [i * 16 + (j % 2) * 8 + T.r(-1.5, 1.5), j * 12 + T.r(-1.5, 1.5), T.r(15, 19)],
          side = (s) => T.many(7, (k) => [x + s * 5.5 * Math.sin((k / 6) ** 0.7 * Math.PI), y + (l * k) / 6]);
        for (const s of [-1, 1]) T.hair(side(s), dk(base, 0.65), 190, 1.2);
        T.hair(
          [
            [x, y],
            [x + T.r(-1, 1), y + l],
          ],
          lt(base, 0.4),
          190,
        );
        T.many(5, (k) => {
          const h = y + 4 + k * 2.4;
          T.hair([[x, h], [x + 4, h + 3]], lt(base, 0.18), 100); // prettier-ignore
          T.hair([[x, h], [x - 4, h + 3]], dk(base, 0.35), 100); // prettier-ignore
        });
      }
  },
});
/** ice-blue stone with planes in it */
const crystal = (base) => ({
  base,
  paint(T) {
    T.pools(6, [lt(base, 0.4), dk(base, 0.35)], [12, 26], 130);
    const tone = T.many(26, () => T.r(-1, 1));
    T.cells(26, (x, y, low, high, who) => {
      const k = tone[who % 26];
      T.dot(x, y, k > 0 ? lt(base, 0.7) : dk(base, 0.6), Math.abs(k) * 60);
      if (low) T.dot(x, y, dk(base, 0.5), 150);
      else if (high) T.dot(x, y, '#ffffff', 170);
    });
  },
});
/** what still burns behind the cracks */
const ember = (base) => ({
  base,
  paint(T) {
    T.pools(9, [lt(base, 0.6), '#d8691c', lt(base, 0.3)], [10, 24], 150);
    T.cells(20, (x, y, low) => low && T.dot(x, y, '#a83c10', 190));
    T.dots(50, ['#fff6d8'], 220);
  },
});
export const MATERIAL = {
  skin,
  raw,
  leather,
  oilskin,
  woven,
  brocade,
  rope,
  bone,
  stone,
  bronze,
  iron,
  verdigris,
  wood,
  kelp,
  gullet,
  shell,
  membrane,
  root,
  plumage,
  crystal,
  ember,
};
