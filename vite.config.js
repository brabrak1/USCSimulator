// Vite settings. Two additions to Vite's defaults, for `npm run dev` and `npm run preview` only:
//   * The campus server starts along with them (server/index.mjs, on port 8787), so one command runs
//     everything. It is not started when one is already running there (`npm run server` in another
//     terminal), when MP_DEV_TARGET points elsewhere, or with MP_DEV_SERVER=0. MP_DEV_PORT picks another port.
//   * Requests to /mp (the multiplayer WebSocket and its /mp/status page) are passed on to that server.
//     So the page always talks to its own address and never needs to know where the server runs; in
//     production a reverse proxy (or the server itself, with MP_STATIC_DIR) does the same.
// Vite reads this file when it starts: restart `npm run dev` after changing it. See README.md, Multiplayer.
import { defineConfig } from 'vite';

const PORT = Number(process.env.MP_DEV_PORT) || 8787; // the campus server's port
const target = process.env.MP_DEV_TARGET || `http://127.0.0.1:${PORT}`;
const proxy = { '/mp': { target, ws: true, changeOrigin: false } };

// Is a campus server already answering on the port?
async function running() {
  try { return (await fetch(`http://127.0.0.1:${PORT}/healthz`, { signal: AbortSignal.timeout(800) })).ok; } catch { return false; }
}

function campusServer() {
  const wanted = !process.env.MP_DEV_TARGET && process.env.MP_DEV_SERVER !== '0';
  async function start(server) {
    if (!wanted) return;
    const logger = server.config.logger;
    // Vite restarts itself in the same process (a changed config): the campus started before keeps running
    if (globalThis.__campusServer) return;
    if (await running()) { logger.info(`  campus server: using the one already running on port ${PORT}`); return; }
    try {
      const { startServer } = await import('./server/index.mjs');
      const campus = await startServer({ ...process.env, MP_PORT: String(PORT), MP_HOST: process.env.MP_HOST || '127.0.0.1' }, { log: (line) => logger.info(`  [campus] ${line}`) });
      globalThis.__campusServer = campus;
      const stop = () => { if (globalThis.__campusServer === campus) { globalThis.__campusServer = null; campus.stop(); } };
      process.once('exit', stop);
      for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { stop(); process.exit(0); });
    } catch (error) {
      logger.error(`  campus server could not start (${error.message}); multiplayer is unavailable, offline play works. Try npm run server in another terminal.`);
    }
  }
  return {
    name: 'campus-server',
    apply: 'serve',
    async configureServer(server) { await start(server); },
    async configurePreviewServer(server) { await start(server); },
  };
}

export default defineConfig({
  plugins: [campusServer()],
  server: { proxy },
  preview: { proxy },
});
