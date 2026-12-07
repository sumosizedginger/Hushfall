// Bundles the Worker (handler + the shared contracts) into ONE ES module file for upload: node observatory/worker/build.mjs [outFile]
// Uses rolldown, which vite already brings. Output default: observatory/worker/dist/worker.js (git-ignored).
import { rolldown } from 'rolldown';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve(import.meta.dirname),
  out = path.resolve(process.argv[2] || path.join(root, 'dist', 'worker.js'));
const bundle = await rolldown({ input: path.join(root, 'src', 'index.js'), platform: 'neutral', logLevel: 'warn' });
await bundle.write({ file: out, format: 'esm', minify: false });
await bundle.close();
console.log(`${out}: ${fs.statSync(out).size} bytes`);
