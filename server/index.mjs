// The multiplayer server: one process, one public campus.
//   node server/index.mjs        (npm run server; settings: server/config.mjs)
// It listens for WebSocket connections at /mp, answers GET /mp/status (how
// many are on campus), /healthz and /health (players now and ever), and with MP_STATIC_DIR serves the built
// site as well. The campus itself (players, checks, broadcasts) is game.mjs.
import http from 'node:http';
import https from 'node:https';
import { readFileSync, createReadStream, statSync } from 'node:fs';
import { createHash, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { loadConfig, describe } from './config.mjs';
import { createGame } from './game.mjs';
import { OWNER_PAGE } from './owner-page.mjs';
import { createVisitors } from './visitors.mjs';

export async function startServer(env = process.env, { log = (line) => console.log(`[mp ${new Date().toISOString()}] ${line}`) } = {}) {
  const config = loadConfig(env);
  const findSpawn = await loadSpawns(config, log);
  // A slow browser misses some movement updates past this many queued bytes (never joins or leaves)...
  const MAX_BUFFERED = config.sendBuffer, KILL_BUFFERED = config.sendBuffer * 4; // ...and is closed past this
  const visitors = createVisitors(config.dataDir, { log });
  const game = createGame({ config, findSpawn, log, visitors });
  // The campus students, run here for everyone (students.mjs); without them each browser runs its own
  if (config.npc > 0) {
    try {
      const { createServerStudents } = await import('./students.mjs');
      game.setStudents(await createServerStudents({ count: config.npc, campusNow: () => game.clock().campus, rate: config.clock.rate, log }));
    } catch (error) {
      log(`campus students could not be started (${error.message}); each browser runs its own`);
    }
  }

  // ---------- who may connect ----------
  function originAllowed(request) {
    const origin = request.headers.origin;
    if (!origin) return config.allowNoOrigin;
    if (config.origins.length) return config.origins.includes(origin.replace(/\/$/, ''));
    let url;
    try { url = new URL(origin); } catch { return false; }
    if (!config.production) return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.host === request.headers.host; // production without a list: the page this server serves
  }
  // The client's address: from the proxy's own header, or the X-Forwarded-For entry the proxy added (the last)
  const addressOf = (request) => {
    if (config.clientIpHeader && request.headers[config.clientIpHeader]) return String(request.headers[config.clientIpHeader]).trim();
    if (config.trustProxy && request.headers['x-forwarded-for']) return String(request.headers['x-forwarded-for']).split(',').at(-1).trim();
    return request.socket.remoteAddress;
  };
  const perIp = new Map();
  const loopback = (request) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress);

  // ---------- HTTP ----------
  const corsFor = (request) => {
    const origin = request.headers.origin;
    return origin && originAllowed(request) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
  };
  const json = (request, response, status, body) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsFor(request) });
    response.end(JSON.stringify(body));
  };
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.m4a': 'audio/mp4' };
  function serveStatic(request, response) {
    const root = path.resolve(config.staticDir);
    let file;
    try { file = path.resolve(root, `.${decodeURIComponent(new URL(request.url, 'http://x').pathname)}`); } catch { response.writeHead(400).end(); return; }
    if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; } // nothing outside the folder
    let info = null;
    try { info = statSync(file); if (info.isDirectory()) { file = path.join(file, 'index.html'); info = statSync(file); } } catch { info = null; }
    if (!info) { file = path.join(root, 'index.html'); try { info = statSync(file); } catch { response.writeHead(404).end(); return; } }
    const headers = { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', Vary: 'Accept-Encoding' };
    // A gzip copy made at build time (scripts/precompress.mjs), when the browser takes gzip: less to send, nothing to compress now
    if (/\bgzip\b/.test(request.headers['accept-encoding'] ?? '')) {
      try { const zipped = statSync(`${file}.gz`); if (zipped.isFile()) { file = `${file}.gz`; info = zipped; headers['Content-Encoding'] = 'gzip'; } } catch { /* no gzip copy */ }
    }
    headers['Content-Length'] = info.size;
    response.writeHead(200, headers);
    createReadStream(file).pipe(response);
  }
  // The owner's chat controls, for whoever holds MP_ADMIN_KEY (sent as "Authorization: Bearer <key>")
  const digest = (text) => createHash('sha256').update(text).digest();
  const isOwner = (request) => !!config.adminKey && timingSafeEqual(digest(request.headers.authorization ?? ''), digest(`Bearer ${config.adminKey}`));
  function admin(request, response, what) {
    if (!isOwner(request)) { response.writeHead(404).end(); return; } // as if there were nothing here
    const now = () => ({ chat: game.chat.state, available: game.chat.available, online: game.online });
    if (what === 'state' && request.method === 'GET') { json(request, response, 200, now()); return; }
    if (what === 'chat-log' && request.method === 'GET') { json(request, response, 200, { days: game.chat.days() }); return; }
    if (what.startsWith('chat-log/') && request.method === 'GET') {
      const text = game.chat.day(what.slice(9));
      if (text === null) response.writeHead(404).end(); else response.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' }).end(text);
      return;
    }
    const next = { 'chat/on': 'on', 'chat/freeze': 'frozen', 'chat/nuke': 'off' }[what];
    if (next && request.method === 'POST') { game.chat.setState(next); json(request, response, 200, now()); return; }
    response.writeHead(404).end();
  }
  const handler = (request, response) => {
    const url = request.url.split('?')[0];
    if (request.method === 'OPTIONS') { response.writeHead(204, { ...corsFor(request), 'Access-Control-Allow-Methods': 'GET' }).end(); return; }
    if (url === '/healthz') { response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
    if (url === '/health' && request.method === 'GET') { json(request, response, 200, { ok: true, players: game.online, everJoined: game.everJoined }); return; }
    if (url === `${config.path}/admin` && config.adminKey && request.method === 'GET') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' }).end(OWNER_PAGE);
      return;
    }
    if (url.startsWith(`${config.path}/admin/`)) { admin(request, response, url.slice(config.path.length + 7)); return; }
    if (url === `${config.path}/status`) { json(request, response, 200, game.status()); return; }
    if (url === `${config.path}/metrics`) {
      if (!config.metricsOpen && !loopback(request)) { response.writeHead(403).end(); return; }
      const memory = process.memoryUsage(), cpu = process.cpuUsage();
      json(request, response, 200, { ...game.metrics(), process: { rss: memory.rss, heapUsed: memory.heapUsed, cpuUserMs: cpu.user / 1000, cpuSystemMs: cpu.system / 1000, uptime: process.uptime() } });
      return;
    }
    if (config.staticDir && request.method === 'GET') { serveStatic(request, response); return; }
    response.writeHead(404).end();
  };
  const server = config.tls ? https.createServer({ cert: readFileSync(config.tls.cert), key: readFileSync(config.tls.key) }, handler) : http.createServer(handler);

  // ---------- WebSocket ----------
  const wss = new WebSocketServer({ noServer: true, maxPayload: config.limits.maxMessageBytes, perMessageDeflate: false });
  server.on('upgrade', (request, socket, head) => {
    const refuse = (status, text) => { socket.write(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); socket.destroy(); };
    if (request.url.split('?')[0] !== config.path) return refuse(404, 'Not Found');
    if (!originAllowed(request)) { log(`refused a connection from origin ${String(request.headers.origin).slice(0, 80)}`); return refuse(403, 'Forbidden'); }
    // Open connections, introduced or not, are capped a little above capacity (a full campus still answers "full")
    if (game.debug.links.size >= config.capacity + 50) return refuse(503, 'Service Unavailable');
    const ip = addressOf(request);
    if (config.maxPerIp && (perIp.get(ip) ?? 0) >= config.maxPerIp) return refuse(429, 'Too Many Requests');
    wss.handleUpgrade(request, socket, head, (ws) => {
      perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
      const events = game.open({
        ip,
        send(text, droppable) {
          if (ws.readyState !== ws.OPEN) return false;
          if (ws.bufferedAmount > KILL_BUFFERED) { ws.terminate(); return false; }
          if (droppable && ws.bufferedAmount > MAX_BUFFERED) return false; // a slow browser misses some movement, not joins or leaves
          ws.send(text);
          return true;
        },
        close(code, reason) { try { ws.close(code, reason); } catch { ws.terminate(); } setTimeout(() => ws.terminate(), 2000).unref(); },
      });
      ws.on('message', (data, binary) => events.message(binary ? null : data.toString('utf8')));
      ws.on('close', () => { events.closed(); const n = (perIp.get(ip) ?? 1) - 1; if (n > 0) perIp.set(ip, n); else perIp.delete(ip); });
      ws.on('error', () => ws.terminate());
    });
  });

  const tickTimer = setInterval(() => game.broadcast(), 1000 / config.tickRate);
  const sweepTimer = setInterval(() => game.sweep(), 1000);
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(config.port, config.host, resolve); });
  const address = server.address();
  log(`${visitors.count} unique players ever so far`);
  log(`listening on ${config.tls ? 'https/wss' : 'http/ws'}://${address.address}:${address.port}${config.path} (${describe(config)})`);

  async function stop() {
    clearInterval(tickTimer); clearInterval(sweepTimer);
    game.shutdown();
    for (const ws of wss.clients) ws.terminate();
    await new Promise((resolve) => server.close(() => resolve()));
  }
  return { server, game, config, stop, port: address.port };
}

// Where players may be put down (config.world): the precomputed spawn grid, the full campus world, or neither
async function loadSpawns(config, log) {
  if (!config.world) return null;
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  if (config.world !== 'full') {
    try {
      const { loadGridSpawnFinder, gridOutdated, GRID_FILE } = await import('./spawn-grid.mjs');
      const file = config.spawnGrid ?? GRID_FILE;
      const { findSpawn, header, bytes } = loadGridSpawnFinder(file);
      log(`spawn grid loaded in ${ms()} ms (${header.cols} x ${header.rows} cells of ${header.cell} m, ${Math.round(bytes / 1048576)} MB, built ${header.built})`);
      if (gridOutdated(file)) log('the spawn grid is older than the map data: run npm run spawn-grid');
      return findSpawn;
    } catch (error) {
      if (config.world === 'grid') { log(`spawn grid could not be loaded (${error.message}); spawns are checked against the map's edge and other players only`); return null; }
      if (error.code !== 'ENOENT') log(`spawn grid could not be loaded (${error.message}); building the full campus world instead`);
    }
  }
  try {
    const { loadSpawnFinder } = await import('./world.mjs');
    const findSpawn = await loadSpawnFinder();
    log(`campus world loaded for spawn checks in ${ms()} ms (npm run spawn-grid makes a lighter grid for small servers)`);
    return findSpawn;
  } catch (error) {
    log(`campus world could not be loaded (${error.message}); spawns are checked against the map's edge and other players only`);
    return null;
  }
}

// Run directly: start, and stop cleanly on Ctrl-C or a service manager's stop
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const running = await startServer();
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await running.stop(); process.exit(0); });
}
