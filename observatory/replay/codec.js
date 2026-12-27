// PROJECT OBSERVATORY: the recording codec. A recording is (preamble, one command per tick, a world hash every N ticks).
// The command stream is LOSSLESS: the sim must receive exactly the commands the player produced, or the replay is a different game.
// Layout of one tick (little endian):
//   byte A  bit0 fire, bit1 aim, bit2 sprint, bit3 use, bit4 melee, bit5 lamp, bit6 load, bit7 weaponLast
//   byte B  bit0 pause, bit1 map, bit2 has yaw, bit3 has pitch, bit4 has weapon, bit5 has weaponStep, bit6 move is analog (two float64),
//           bit7 byte C follows
//   byte C  (only when bit7 of B; the movement kit, 1.0.1) bit0 jump, bit1 crouch, bit2 crouchEdge, bit3 reload, bit4 manual
//           ("Reload when empty" is off; both 2026-12-26). A recording from before 1.0.1 never sets
//           bit7, so it decodes exactly as it always did.
//   move    two int8 (-1, 0, 1) unless bit6 of B, then two float64
//   yaw, pitch   float64 each when present (a tick with no look change costs nothing)
//   weapon       int8 when present;  weaponStep int8 when present
// A command with a field this codec does not know is REFUSED (throws), so a game that grows a new input fails loudly instead of recording a lie.
// Pure: no DOM, no node imports. Compression is separate (compress / decompress below, the platform's CompressionStream).

const BOOL_A = ['fire', 'aim', 'sprint', 'use', 'melee', 'lamp', 'load', 'weaponLast'];
const BOOL_C = ['jump', 'crouch', 'crouchEdge', 'reload', 'manual'];
const KNOWN = new Set(['move', 'yaw', 'pitch', 'weapon', 'weaponStep', 'pause', 'map', ...BOOL_A, ...BOOL_C]);
const extOf = (c) => BOOL_C.reduce((m, k, i) => (c[k] ? m | (1 << i) : m), 0);

/** @param {any[]} cmds @returns {Uint8Array} */
export function encodeCommands(cmds) {
  let size = 0;
  for (const c of cmds)
    size += 2 + (extOf(c) ? 1 : 0) + (isAxis(c.move) ? 2 : 16) + (c.yaw ? 8 : 0) + (c.pitch ? 8 : 0) + (c.weapon != null ? 1 : 0) + (c.weaponStep ? 1 : 0);
  const out = new Uint8Array(size),
    dv = new DataView(out.buffer);
  let p = 0;
  for (const c of cmds) {
    for (const k of Object.keys(c)) if (!KNOWN.has(k)) throw new Error(`observatory codec: unknown command field "${k}"`);
    let a = 0;
    BOOL_A.forEach((k, i) => {
      if (c[k]) a |= 1 << i;
    });
    const axis = isAxis(c.move);
    const ext = extOf(c);
    let b =
      (ext ? 128 : 0) |
      (c.pause ? 1 : 0) |
      (c.map ? 2 : 0) |
      (c.yaw ? 4 : 0) |
      (c.pitch ? 8 : 0) |
      (c.weapon != null ? 16 : 0) |
      (c.weaponStep ? 32 : 0) |
      (axis ? 0 : 64);
    out[p++] = a;
    out[p++] = b;
    if (ext) out[p++] = ext;
    if (axis) {
      dv.setInt8(p++, c.move[0]);
      dv.setInt8(p++, c.move[1]);
    } else {
      dv.setFloat64(p, c.move[0], true);
      dv.setFloat64(p + 8, c.move[1], true);
      p += 16;
    }
    if (c.yaw) (dv.setFloat64(p, c.yaw, true), (p += 8));
    if (c.pitch) (dv.setFloat64(p, c.pitch, true), (p += 8));
    if (c.weapon != null) dv.setInt8(p++, c.weapon);
    if (c.weaponStep) dv.setInt8(p++, c.weaponStep);
  }
  return out;
}

/** @param {Uint8Array} bytes @returns {any[]} the commands, field for field what the sim was given */
export function decodeCommands(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    cmds = [];
  let p = 0;
  while (p < bytes.length) {
    if (p + 2 > bytes.length) throw new Error('observatory codec: truncated tick header');
    const a = bytes[p++],
      b = bytes[p++],
      c = {};
    if (b & 128) {
      if (p + 1 > bytes.length) throw new Error('observatory codec: truncated tick header');
      const ext = bytes[p++];
      BOOL_C.forEach((k, i) => {
        if (ext & (1 << i)) c[k] = true;
      });
    }
    let mx, my;
    if (b & 64) {
      mx = dv.getFloat64(p, true);
      my = dv.getFloat64(p + 8, true);
      p += 16;
    } else {
      mx = dv.getInt8(p++);
      my = dv.getInt8(p++);
    }
    c.move = [mx, my];
    c.yaw = b & 4 ? ((p += 8), dv.getFloat64(p - 8, true)) : 0;
    c.pitch = b & 8 ? ((p += 8), dv.getFloat64(p - 8, true)) : 0;
    BOOL_A.forEach((k, i) => (c[k] = !!(a & (1 << i))));
    c.pause = !!(b & 1);
    c.map = !!(b & 2);
    c.weapon = b & 16 ? dv.getInt8(p++) : null;
    c.weaponStep = b & 32 ? dv.getInt8(p++) : 0;
    cmds.push(c);
  }
  return cmds;
}

const isAxis = (m) => Array.isArray(m) && m.length === 2 && Number.isInteger(m[0]) && Number.isInteger(m[1]) && Math.abs(m[0]) <= 1 && Math.abs(m[1]) <= 1;

const MAGIC = [0x4f, 0x42, 0x52, 0x31]; // "OBR1"
const enc = new TextEncoder(),
  dec = new TextDecoder();

/**
 * One recording file: magic, header JSON (preamble + checkpoints), the command bytes. `checkpoints` = [{ tick, hash }] (a hash AFTER that many ticks).
 * @param {{ preamble: any, checkpoints: {tick:number, hash:string}[], commands: Uint8Array, partial?: boolean, ticks: number }} r
 */
export function packRecording(r) {
  const head = enc.encode(JSON.stringify({ v: 1, preamble: r.preamble, checkpoints: r.checkpoints, ticks: r.ticks, partial: !!r.partial })),
    out = new Uint8Array(4 + 4 + head.length + r.commands.length);
  out.set(MAGIC, 0);
  new DataView(out.buffer).setUint32(4, head.length, true);
  out.set(head, 8);
  out.set(r.commands, 8 + head.length);
  return out;
}

/** @param {Uint8Array} bytes */
export function unpackRecording(bytes) {
  if (bytes.length < 8 || MAGIC.some((m, i) => bytes[i] !== m)) throw new Error('observatory codec: not a recording (bad magic)');
  const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true);
  if (8 + n > bytes.length) throw new Error('observatory codec: truncated header');
  const head = JSON.parse(dec.decode(bytes.subarray(8, 8 + n)));
  if (head.v !== 1) throw new Error(`observatory codec: unknown recording version ${head.v}`);
  return { ...head, commands: bytes.subarray(8 + n) };
}

async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}
/** deflate with the platform's own CompressionStream (browser and node 18+); returns the compressed bytes */
export const compress = (bytes) => pipe(bytes, new CompressionStream('deflate-raw'));
export const decompress = (bytes) => pipe(bytes, new DecompressionStream('deflate-raw'));
