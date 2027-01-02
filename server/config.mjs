// The multiplayer server's settings: NET (src/net/settings.js) with
// environment variables on top. Nothing secret is ever printed: describe()
// says only whether a secret was given.
//
//   MP_HOST, MP_PORT           where to listen (default 0.0.0.0:8787; PORT, which many hosts set, if MP_PORT is not)
//   MP_CAPACITY                players at once (default 100)
//   MP_ALLOWED_ORIGINS         comma-separated browser origins allowed to connect, e.g.
//                              https://usc-sim.example.org. Unset: in development any localhost origin;
//                              in production only the server's own origin (when it serves the site too)
//   MP_ALLOW_NO_ORIGIN         1 to accept connections that send no Origin (tools, load tests; default
//                              1 in development, 0 in production)
//   MP_SECRET                  signs reconnect credentials (at least 32 characters). Unset: a random one
//                              per run, so credentials end with a restart (saved looks are still kept)
//   MP_TICK_RATE               broadcasts a second (default 15)
//   MP_SEND_RATE               states a second each browser sends (default 15; told to browsers on joining)
//   MP_STALE                   seconds of silence before a connection is dropped (default 15)
//   MP_RECONNECT_GRACE         seconds a dropped player's place and look are kept for a reconnect (default 60)
//   MP_SEND_BUFFER             bytes queued for one slow browser before its movement updates are skipped
//                              (default 131072); at four times this the connection is closed. Bounds memory:
//                              at most capacity x 4 x this, about 50 MB for 100 players
//   MP_NEAR, MP_MID, MP_FAR    interest band distances in meters (default 60, 150, 300)
//   MP_FULL_CAP, MP_MID_CAP, MP_MAX_VISIBLE   crowd limits per browser (default 24, 60, 100)
//   MP_MAX_PER_IP              connections from one address (default 0 = no limit; see MP_TRUST_PROXY)
//   MP_TRUST_PROXY             1 when behind a reverse proxy: the client's address is the last
//                              X-Forwarded-For entry (the one the proxy added; earlier ones can be forged)
//   MP_CLIENT_IP_HEADER        or a header the proxy sets to the client's address instead (Fly.io:
//                              fly-client-ip). Only set behind a proxy that overwrites it
//   MP_STATIC_DIR              serve the built site from this folder too, one process for both (default in
//                              production: dist, when it has been built)
//   MP_WORLD                   where players may be put down:
//                                auto (default) the spawn grid (server/data/spawn-grid.bin, made by
//                                     npm run spawn-grid) if there is one, otherwise the full world
//                                grid  the spawn grid only (about 20 MB; for small servers)
//                                full  build the full campus collision world (about 280 MB and a second)
//                                0     neither: only the map's edge and other players are checked
//   MP_SPAWN_GRID              another path for the spawn grid file
//   MP_NPC                     campus students run on the server, so every player sees the same ones (default
//                              400; 0: none, and each browser runs its own as offline). Needs
//                              server/data/campus.json.gz (npm run spawn-grid); about 50 MB and 1% of a core
//   MP_START_HOUR, MP_TIME_RATE  the shared campus clock (default 16, i.e. 4 p.m., and 8x real time)
//   MP_TLS_CERT, MP_TLS_KEY    file paths: serve wss:// directly (usually a proxy does TLS instead)
//   DATA                       a folder that keeps the count of unique players (players.txt; see visitors.mjs).
//                              Unset: counted in memory only, so from 0 again after a restart
//   MP_CHAT                    1: players near each other can send each other preset messages (default 0; see chat.mjs)
//   MP_ADMIN_KEY               at least 32 characters: lets its holder freeze or nuke chat and read the saved chat, on
//                              the page /mp/admin (owner-page.mjs). Unset: nobody can
//   MP_METRICS                 1 to answer /mp/metrics from anywhere (default: only from this machine)
//   NODE_ENV=production        production defaults (above)
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NET } from '../src/net/settings.js';
import { TIME, NPC } from '../src/config.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const number = (value, fallback) => (value === undefined || value === '' || !Number.isFinite(Number(value)) ? fallback : Number(value));
const worldMode = (value) => {
  const v = String(value ?? '').toLowerCase();
  if (v === '' || v === 'auto' || v === '1' || v === 'true') return 'auto';
  if (v === '0' || v === 'false' || v === 'off') return null;
  if (v === 'grid' || v === 'full') return v;
  throw new Error(`MP_WORLD must be auto, grid, full or 0 (not ${value}).`);
};
const flag = (value, fallback) => (value === undefined || value === '' ? fallback : value === '1' || value === 'true');

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const origins = (env.MP_ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
  const secret = env.MP_SECRET ?? '';
  if (secret && secret.length < 32) throw new Error('MP_SECRET must be at least 32 characters long.');
  const adminKey = env.MP_ADMIN_KEY ?? '';
  if (adminKey && adminKey.length < 32) throw new Error('MP_ADMIN_KEY must be at least 32 characters long.');
  return {
    production,
    chat: { ...NET.chat, enabled: flag(env.MP_CHAT, false) },
    adminKey: adminKey || null,
    host: env.MP_HOST || '0.0.0.0',
    port: number(env.MP_PORT, number(env.PORT, 8787)),
    path: NET.path,
    capacity: Math.max(1, Math.floor(number(env.MP_CAPACITY, NET.capacity))),
    origins, // empty: the defaults described above
    allowNoOrigin: flag(env.MP_ALLOW_NO_ORIGIN, !production),
    secret: secret || null,
    tickRate: Math.min(60, Math.max(1, number(env.MP_TICK_RATE, NET.tickRate))),
    sendRate: Math.min(60, Math.max(1, number(env.MP_SEND_RATE, NET.sendRate))), // told to browsers in welcome
    heartbeat: NET.heartbeat,
    stale: number(env.MP_STALE, NET.stale),
    helloTimeout: NET.helloTimeout,
    reconnectGrace: number(env.MP_RECONNECT_GRACE, NET.reconnectGrace),
    interest: {
      ...NET.interest,
      near: number(env.MP_NEAR, NET.interest.near), mid: number(env.MP_MID, NET.interest.mid), far: number(env.MP_FAR, NET.interest.far),
      fullCap: number(env.MP_FULL_CAP, NET.interest.fullCap), midCap: number(env.MP_MID_CAP, NET.interest.midCap),
      maxVisible: number(env.MP_MAX_VISIBLE, NET.interest.maxVisible),
    },
    limits: { ...NET.limits },
    movement: { ...NET.movement },
    maxPerIp: Math.max(0, Math.floor(number(env.MP_MAX_PER_IP, 0))),
    trustProxy: flag(env.MP_TRUST_PROXY, false),
    clientIpHeader: (env.MP_CLIENT_IP_HEADER || '').toLowerCase() || null,
    sendBuffer: Math.max(16384, number(env.MP_SEND_BUFFER, 128 * 1024)),
    staticDir: env.MP_STATIC_DIR || (production && existsSync(path.join(ROOT, 'dist', 'index.html')) ? path.join(ROOT, 'dist') : null),
    world: worldMode(env.MP_WORLD),
    spawnGrid: env.MP_SPAWN_GRID || null,
    npc: Math.max(0, Math.min(NPC.maxCount, Math.floor(number(env.MP_NPC, NPC.count)))),
    studentsAskEvery: NET.students.askEvery,
    clock: { startHour: number(env.MP_START_HOUR, TIME.startHour), rate: number(env.MP_TIME_RATE, TIME.rate) },
    tls: env.MP_TLS_CERT && env.MP_TLS_KEY ? { cert: env.MP_TLS_CERT, key: env.MP_TLS_KEY } : null,
    dataDir: env.DATA || null,
    metricsOpen: flag(env.MP_METRICS, false),
  };
}

// One line for the log, with no secret in it
export function describe(config) {
  return [
    `capacity ${config.capacity}`, `tick ${config.tickRate}/s`,
    `origins ${config.origins.length ? config.origins.join(' ') : config.production ? '(same origin only)' : '(any localhost)'}`,
    `secret ${config.secret ? 'set' : 'random for this run'}`, `world ${config.world ?? 'off'}`, `students ${config.npc}`, `send buffer ${Math.round(config.sendBuffer / 1024)} KB`,
    `chat ${config.chat.enabled ? 'on' : 'off'}`,
    config.staticDir ? `static ${config.staticDir}` : null, config.tls ? 'tls on' : null,
    `players counted ${config.dataDir ? `in ${config.dataDir}` : 'in memory only'}`,
  ].filter(Boolean).join(', ');
}
