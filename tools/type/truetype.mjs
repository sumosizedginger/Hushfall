// A TrueType file from outlines: the tables a browser insists on, and a kerning table. Points are all on the line (no curves: a painted edge has none).
/* global Buffer */
const u16 = (...v) => {
    const b = Buffer.alloc(v.length * 2);
    v.forEach((x, i) => b.writeUInt16BE(x & 0xffff, i * 2));
    return b;
  },
  u32 = (...v) => {
    const b = Buffer.alloc(v.length * 4);
    v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4));
    return b;
  },
  pad = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b),
  sum = (b) => {
    let s = 0;
    const p = pad(b);
    for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0;
    return s;
  },
  /** what a binary search wants to be told: [range, selector, shift] */
  search = (n, size) => {
    const e = Math.floor(Math.log2(n));
    return [2 ** e * size, e, n * size - 2 ** e * size];
  };
const boxOf = (rings) => {
  const p = rings.flat();
  return p.length
    ? [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]
    : [0, 0, 0, 0];
};
function outline(rings) {
  if (!rings.length) return Buffer.alloc(0);
  const ends = [],
    flags = [],
    xs = [],
    ys = [];
  let n = -1,
    px = 0,
    py = 0;
  for (const r of rings) {
    ends.push((n += r.length));
    for (const [x, y] of r) {
      const dx = x - px,
        dy = y - py;
      let f = 1;
      if (dx === 0) f |= 16;
      else if (Math.abs(dx) < 256) ((f |= 2 | (dx > 0 ? 16 : 0)), xs.push(Buffer.from([Math.abs(dx)])));
      else xs.push(u16(dx));
      if (dy === 0) f |= 32;
      else if (Math.abs(dy) < 256) ((f |= 4 | (dy > 0 ? 32 : 0)), ys.push(Buffer.from([Math.abs(dy)])));
      else ys.push(u16(dy));
      flags.push(f);
      px = x;
      py = y;
    }
  }
  return pad(Buffer.concat([u16(rings.length, ...boxOf(rings)), u16(...ends), u16(0), Buffer.from(flags), ...xs, ...ys]));
}

export function trueType({ name, glyphs, kern, em, up, down, cap }) {
  const box = [[80, 0], [80, 700], [420, 700], [420, 0]], // prettier-ignore
    G = [{ code: [], rings: [box], adv: 500 }, ...glyphs],
    shapes = G.map((g) => outline(g.rings)),
    boxes = G.map((g) => boxOf(g.rings)),
    whole = boxOf(G.flatMap((g) => g.rings)),
    at = [0];
  for (const s of shapes) at.push(at.at(-1) + s.length);
  // characters to letters, one run per character (few enough)
  const map = G.flatMap((g, i) => g.code.map((c) => [c, i])).sort((a, b) => a[0] - b[0]),
    runs = [...map.map(([c, i]) => [c, c, i - c]), [0xffff, 0xffff, 1]],
    sub = Buffer.concat([
      u16(4, 16 + runs.length * 8, 0, runs.length * 2, ...search(runs.length, 2)),
      u16(...runs.map((r) => r[1])),
      u16(0),
      u16(...runs.map((r) => r[0])),
      u16(...runs.map((r) => r[2])),
      u16(...runs.map(() => 0)),
    ]),
    says = [
      [1, name],
      [2, 'Regular'],
      [3, `Hushfall ${name}`],
      [4, name],
      [5, 'Version 1.0'],
      [6, name.replace(/ /g, '')],
    ].map(([id, t]) => [id, Buffer.from(t, 'utf16le').swap16()]),
    adv = G.map((g) => g.adv),
    pairs = [...kern].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let put = 0;
  const T = {
    'OS/2': Buffer.concat([
      u16(4, Math.round(adv.reduce((a, b) => a + b, 0) / adv.length), 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0),
      Buffer.alloc(10),
      u32(1, 0, 0, 0),
      Buffer.from('HUSH'),
      u16(0x40, map[0][0], map.at(-1)[0], up, down, 0, Math.max(up, whole[3]), Math.max(-down, -whole[1])),
      u32(1, 0),
      u16(cap, cap, 0, 32, 1),
    ]),
    cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), sub]),
    glyf: Buffer.concat(shapes),
    head: Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(0x0b, em), u32(0, 0, 0, 0), u16(...whole, 0, 8, 2, 1, 0)]),
    hhea: Buffer.concat([
      u32(0x10000),
      u16(up, down, 0, Math.max(...adv)),
      u16(
        Math.min(...boxes.map((b) => b[0])),
        Math.min(...G.map((g, i) => g.adv - boxes[i][2])),
        Math.max(...boxes.map((b) => b[2])),
        1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        G.length,
      ),
    ]),
    hmtx: Buffer.concat(G.map((g, i) => u16(g.adv, boxes[i][0]))),
    kern: Buffer.concat([
      u16(0, 1, 0, 14 + pairs.length * 6, 1, pairs.length, ...(pairs.length ? search(pairs.length, 6) : [0, 0, 0])),
      ...pairs.map((p) => u16(...p)),
    ]),
    loca: u32(...at),
    maxp: Buffer.concat([
      u32(0x10000),
      u16(G.length, Math.max(...G.map((g) => g.rings.flat().length)), Math.max(...G.map((g) => g.rings.length)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
    ]),
    name: Buffer.concat([
      u16(0, says.length, 6 + says.length * 12),
      ...says.map(([id, b]) => ((put += b.length), u16(3, 1, 0x409, id, b.length, put - b.length))),
      ...says.map((s) => s[1]),
    ]),
    post: u32(0x30000, 0, 0, 0, 0, 0, 0, 0),
  };
  const tags = Object.keys(T).sort((a, b) => (a < b ? -1 : 1)),
    build = () => {
      let o = 12 + tags.length * 16;
      const dir = tags.map((t) => {
        const e = Buffer.concat([Buffer.from(t), u32(sum(T[t]), o, T[t].length)]);
        o += pad(T[t]).length;
        return e;
      });
      return Buffer.concat([u32(0x10000), u16(tags.length, ...search(tags.length, 16)), ...dir, ...tags.map((t) => pad(T[t]))]);
    };
  T.head.writeUInt32BE((0xb1b0afba - sum(build())) >>> 0, 8);
  // (the directory keeps the sum the table had with that field at 0)
  const file = build(),
    k = 12 + tags.indexOf('head') * 16;
  const bare = Buffer.from(T.head);
  bare.writeUInt32BE(0, 8);
  file.writeUInt32BE(sum(bare), k + 4);
  return file;
}
