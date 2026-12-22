import { defineConfig } from 'vite';
import { bugInbox } from './tools/dev/bug-inbox.mjs';
// Game is index.html; look.html is the frozen painted-3D look demo (dev only, not part of the build).
// PT-077: sql.js (the stats database) is loaded by a dynamic import; naming it here makes the dev server prepare it at start instead of reloading the page the first time the game asks for it.
// F9 in the game writes a bug report to D:\Doom_bugs through the dev server (tools/dev/bug-inbox.mjs); the public build has no such address.
export default defineConfig({
  base: './',
  plugins: [{ name: 'bug-inbox', configureServer: (s) => void s.middlewares.use(bugInbox()) }],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  optimizeDeps: { include: ['sql.js'] },
});
