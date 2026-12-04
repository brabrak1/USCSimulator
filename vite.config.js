// Vite settings. The only addition to Vite's defaults: during `npm run dev` and `npm run preview`, requests to
// /mp (the multiplayer WebSocket and its /mp/status page) are passed on to the multiplayer server
// (`npm run server`, port 8787; MP_DEV_TARGET to change). So the page always talks to its own address and
// never needs to know where the server runs; in production a reverse proxy (or the server itself, with
// MP_STATIC_DIR) does the same. See README.md, Multiplayer.
import { defineConfig } from 'vite';

const target = process.env.MP_DEV_TARGET || 'http://localhost:8787';
const proxy = { '/mp': { target, ws: true, changeOrigin: false } };

export default defineConfig({
  server: { proxy },
  preview: { proxy },
});
