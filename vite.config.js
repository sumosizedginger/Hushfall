import { defineConfig } from 'vite';
import { bugInbox } from './tools/dev/bug-inbox.mjs';
// The game is index.html.
// sql.js (the stats database) is loaded by a dynamic import; naming it here makes the dev server prepare it at start instead of reloading the page the first time the game asks for it.
// F9 in the game writes a bug report to Doom_bugs beside the checkout, if there is such a folder (tools/dev/bug-inbox.mjs); the public build has no such address.
export default defineConfig({
  base: './',
  plugins: [{ name: 'bug-inbox', configureServer: (s) => void s.middlewares.use(bugInbox()) }],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  optimizeDeps: { include: ['sql.js'] },
});
