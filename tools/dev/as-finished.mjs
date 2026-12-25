// WHAT IF THIS LEVEL SAID `smash: true`? Loaded before a test (node --import), it answers every read of maps/<LAW_LEVEL>.json with that one word added, in memory:
// the file on disk is never touched. tools/dev/level-card.mjs uses it to hold a level that is not rebuilt yet to the tests of those that are.
//   LAW_LEVEL=C1E1M03 node --import ./tools/dev/as-finished.mjs --test tests/roofs.test.js
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

const id = process.env.LAW_LEVEL,
  read = fs.readFileSync;
if (id) {
  fs.readFileSync = function (file, ...rest) {
    const got = read.call(fs, file, ...rest);
    if (!String(file).replaceAll('\\', '/').endsWith(`maps/${id}.json`)) return got;
    const map = JSON.parse(String(got));
    if (map.smash) return got;
    const text = JSON.stringify({ ...map, smash: true });
    return typeof got === 'string' ? text : Buffer.from(text);
  };
  syncBuiltinESMExports();
}
