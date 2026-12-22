// THE F9 BUG BUTTON. Pure: what a report holds, what its folder is called, and what a local server will accept (tools/dev/bug-inbox.mjs uses the same
// rules). The picture, the menu and the sending are in bugmenu.js.
export const BUG_TAGS = ['Looks wrong', 'Got stuck', 'Too hard', 'Boring', 'Sound', 'Other'];
export const NOTE_MAX = 2000;
const two = (n) => String(n).padStart(2, '0');

/** 2026-12-22_14-05-09_C1E1M01: sorts by time, and is a legal folder name whatever the map id says */
export function bugFolder(date, mapId) {
  const d = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`,
    t = `${two(date.getHours())}-${two(date.getMinutes())}-${two(date.getSeconds())}`;
  return `${d}_${t}_${
    String(mapId ?? 'menu')
      .replace(/[^A-Za-z0-9-]/g, '')
      .slice(0, 24) || 'menu'
  }`;
}

const r2 = (n) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null);
/** what the game was doing when F9 was pressed; no name, no address, nothing about the machine but the window's size */
export function bugReport({
  world = null,
  mapId,
  difficulty,
  mode,
  tags = [],
  note = '',
  errors = [],
  size = null,
  frameMs = null,
  version = '',
  now = new Date(),
}) {
  const p = world?.player;
  return {
    at: now.toISOString(),
    version,
    map: mapId ?? null,
    mapVersion: world?.mapVersion ?? null,
    difficulty: difficulty ?? null,
    mode,
    tags: tags.filter((t) => BUG_TAGS.includes(t)),
    note: String(note).slice(0, NOTE_MAX),
    window: size,
    frameMs: r2(frameMs),
    errors: errors.slice(-3),
    ...(p
      ? {
          seed: world.seed,
          time: r2(world.time),
          objective: world.objective,
          player: {
            cell: [Math.floor(p.x / world.map.cell), Math.floor(p.z / world.map.cell)],
            x: r2(p.x),
            y: r2(p.y),
            z: r2(p.z),
            yaw: r2(p.yaw),
            pitch: r2(p.pitch),
            health: Math.round(p.hp),
            armor: Math.round(p.armor),
            weapon: p.weapon,
            ammo: { ...p.ammo },
            keys: [...p.keys],
          },
          near: world.enemies
            .filter((e) => e.state !== 'dead')
            .map((e) => ({ kind: e.kind, state: e.state, metres: r2(Math.hypot(e.x - p.x, e.z - p.z)) }))
            .sort((a, b) => a.metres - b.metres)
            .slice(0, 8),
          ...(world.targets ? { targets: world.targets } : {}),
        }
      : {}),
  };
}

/** is this body a bug report the inbox may write to disk? { ok, folder, files } or { ok: false, reason } */
export function checkBug(body) {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'not a report' };
  if (!/^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d_[A-Za-z0-9-]{1,24}$/.test(body.folder ?? '')) return { ok: false, reason: 'bad folder name' };
  if (!body.report || typeof body.report !== 'object') return { ok: false, reason: 'no report' };
  const files = { 'report.json': JSON.stringify(body.report, null, 2) };
  const note = String(body.report.note ?? '').slice(0, NOTE_MAX),
    tags = Array.isArray(body.report.tags) ? body.report.tags.join(', ') : '';
  files['note.txt'] = `${tags || 'no button pressed'}\n\n${note || '(nothing typed)'}\n`;
  if (typeof body.save === 'string') files['save.json'] = body.save;
  if (body.png != null) {
    // the first bytes of every PNG, in base64
    if (typeof body.png !== 'string' || !/^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(body.png)) return { ok: false, reason: 'the picture is not a PNG' };
    files['shot.png'] = { base64: body.png };
  }
  return { ok: true, folder: body.folder, files };
}
