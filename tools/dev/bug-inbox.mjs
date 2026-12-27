// Where F9 bug reports land when the game is played on this computer: one folder per report in Doom_bugs beside the checkout (or HUSHFALL_BUGS), and only if
// that folder is there already: a stranger who runs the dev server gets no files they did not ask for, and F9 goes to their downloads instead. Used by the dev server
// (vite.config.js) and by `npm run play` (serve-dist.mjs). Only a page served by the same local server may write, only into that folder.
import fs from 'node:fs';
import path from 'node:path';
import { checkBug } from '../../src/game/bugreport.js';

export const BUG_ROUTE = '/__bug';
export const BUG_DIR = process.env.HUSHFALL_BUGS || path.resolve(import.meta.dirname, '../../..', 'Doom_bugs');
const MAX = 40 * 1024 * 1024;

const isLocal = (req) => {
  const host = String(req.headers.host ?? ''),
    name = host.replace(/:\d+$/, ''),
    from = req.socket?.remoteAddress ?? '';
  return (
    ['localhost', '127.0.0.1', '[::1]'].includes(name) &&
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(from) &&
    req.headers.origin === 'http://' + host &&
    String(req.headers['content-type'] ?? '').startsWith('application/json')
  );
};

/** write one report; returns the folder it made (never overwrites one) */
export function writeBug(body, dir = BUG_DIR) {
  const c = checkBug(body);
  if (!c.ok) throw new Error(c.reason);
  let folder = path.join(dir, c.folder);
  for (let n = 2; fs.existsSync(folder); n++) folder = path.join(dir, c.folder + '-' + n);
  fs.mkdirSync(folder, { recursive: true });
  for (const [name, v] of Object.entries(c.files)) fs.writeFileSync(path.join(folder, name), typeof v === 'string' ? v : Buffer.from(v.base64, 'base64'));
  return folder;
}

/** connect-style middleware: answers POST /__bug, passes everything else on */
export function bugInbox(dir = BUG_DIR) {
  return (req, res, next) => {
    if (String(req.url).split('?')[0] !== BUG_ROUTE) return next();
    const say = (code, o) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(JSON.stringify(o));
    };
    if (!fs.existsSync(dir)) return say(404, { ok: false, reason: 'no folder for reports here' });
    if (req.method !== 'POST' || !isLocal(req)) return say(403, { ok: false, reason: 'local game only' });
    const parts = [];
    let size = 0;
    req.on('data', (d) => {
      size += d.length;
      if (size <= MAX) parts.push(d);
    });
    req.on('end', () => {
      if (size > MAX) return say(413, { ok: false, reason: 'too big' });
      try {
        say(200, { ok: true, folder: writeBug(JSON.parse(Buffer.concat(parts).toString('utf8')), dir) });
      } catch (e) {
        say(400, { ok: false, reason: e.message });
      }
    });
  };
}
