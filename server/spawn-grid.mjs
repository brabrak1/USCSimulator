// Where players may be put down, as a precomputed grid: the server's light
// stand-in for the whole campus world. scripts/build-spawn-grid.mjs runs the
// game's own spawn finder (src/spawn.js, over the real collision world) at the
// middle of every cell, and records the height of good ground there, or why
// there is none. The server then answers a spawn by looking up cells instead of
// building the world, which takes about 280 MB that a small server
// (512 MB) cannot spare: this takes about 20 MB and loads in well under a second.
//
// Every spot this answers is a cell middle that the game's finder accepted, so
// a player is only ever put where the starting map would put them. The answer
// can be up to 0.35 m from the point asked for (half a cell's diagonal).
// Places with ground at more than one height (under a deck, below a bridge)
// keep their lower good levels too, for a reconnecting player's own height.
//
// File (gzip): "USCSPAWN", uint32 header length, header JSON, then the cells (Int16, cm of
// the top good ground, or NONE + reason), then the lower levels (Uint32 cell index, Int16 cm).
import { readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { messageFor } from '../src/spawn.js';

export const GRID_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'spawn-grid.bin');
export const GRID_VERSION = 1;
const MAGIC = 'USCSPAWN';
const NONE = -32768; // NONE + reason: no good ground in this cell
export const REASONS = ['', 'outside', 'water', 'building', 'blocked'];
const REACH = 3; // meters a spot may be moved to good ground, as the game's finder (spawn.js SNAP)

// header: { cell, minX, minZ, cols, rows, stepUp, built }; cells: Int16Array; extras: { index: Uint32Array, y: Int16Array }
export function writeGrid(file, header, cells, extras) {
  let text = JSON.stringify({ v: GRID_VERSION, ...header, extras: extras.index.length });
  while ((12 + Buffer.byteLength(text)) % 4) text += ' '; // the arrays start on a 4-byte boundary, to be used where they lie
  const head = Buffer.from(text);
  const parts = [Buffer.from(MAGIC), Buffer.alloc(4), head, Buffer.from(cells.buffer, cells.byteOffset, cells.byteLength),
    Buffer.from(extras.index.buffer, extras.index.byteOffset, extras.index.byteLength), Buffer.from(extras.y.buffer, extras.y.byteOffset, extras.y.byteLength)];
  parts[1].writeUInt32LE(head.length);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, gzipSync(Buffer.concat(parts), { level: 9 }));
}

export function readGrid(file = GRID_FILE) {
  const data = gunzipSync(readFileSync(file));
  if (data.subarray(0, 8).toString() !== MAGIC) throw new Error('not a spawn grid');
  const length = data.readUInt32LE(8);
  const header = JSON.parse(data.subarray(12, 12 + length).toString());
  if (header.v !== GRID_VERSION) throw new Error(`spawn grid version ${header.v}, expected ${GRID_VERSION}`);
  // Views onto the decompressed bytes where they lie (no copies: the arrays are most of the server's memory)
  const count = header.cols * header.rows, n = header.extras;
  const view = (Type, at, length) => ((data.byteOffset + at) % Type.BYTES_PER_ELEMENT === 0
    ? new Type(data.buffer, data.byteOffset + at, length)
    : new Type(new Uint8Array(data.subarray(at, at + length * Type.BYTES_PER_ELEMENT)).buffer)); // an older, unpadded file
  const at = 12 + length;
  const cells = view(Int16Array, at, count), index = view(Uint32Array, at + count * 2, n), y = view(Int16Array, at + count * 2 + n * 4, n);
  return { header, cells, extras: { index, y } };
}

// The grid is older than the map data it was made from (a checkout with newer maps, not yet rebuilt)
export function gridOutdated(file = GRID_FILE, dataDir = path.join(path.dirname(file), '..', '..', 'public', 'data')) {
  try {
    const built = statSync(file).mtimeMs;
    return readdirSync(dataDir).some((name) => statSync(path.join(dataDir, name)).mtimeMs > built);
  } catch { return false; }
}

// -> findSpawn(x, z, { people, from }) as server/world.mjs gives it: { ok, x, y, z } or { ok: false, why, message }
export function createGridSpawnFinder({ header, cells, extras }) {
  const { cell, minX, minZ, cols, rows, stepUp } = header;
  // Lower levels (places with a deck or bridge over good ground): by cell index, in order, found by halving
  const firstLower = (i) => {
    let lo = 0, hi = extras.index.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (extras.index[mid] < i) lo = mid + 1; else hi = mid; }
    return lo;
  };
  // The cells within reach of a cell's middle, nearest first
  const offsets = [];
  const span = Math.ceil(REACH / cell) + 1;
  for (let dz = -span; dz <= span; dz++) for (let dx = -span; dx <= span; dx++) offsets.push([dx, dz, Math.hypot(dx, dz) * cell]);
  offsets.sort((a, b) => a[2] - b[2]);

  const reasonAt = (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows ? 'outside' : cells[r * cols + c] > NONE + 8 ? null : REASONS[cells[r * cols + c] - NONE] || 'blocked');
  // The good ground in cell (c, r) for feet coming down from `from` (Infinity: the top), in meters, or null
  function groundIn(c, r, from) {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return null;
    const i = r * cols + c, top = cells[i];
    if (!Number.isFinite(from)) return top > NONE + 8 ? top / 100 : null; // a spawn from the map: the top surface only, as the game's finder
    let best = top > NONE + 8 && top / 100 <= from + stepUp ? top / 100 : null;
    for (let k = firstLower(i); k < extras.index.length && extras.index[k] === i; k++) {
      const y = extras.y[k] / 100;
      if (y <= from + stepUp && (best === null || y > best)) best = y;
    }
    return best;
  }

  return function findSpawn(x, z, { people = () => false, from = Infinity } = {}) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return { ok: false, why: 'outside', message: messageFor('outside') };
    const c0 = Math.floor((x - minX) / cell), r0 = Math.floor((z - minZ) / cell);
    let crowded = false;
    for (const [dx, dz] of offsets) {
      const c = c0 + dx, r = r0 + dz;
      const cx = minX + (c + 0.5) * cell, cz = minZ + (r + 0.5) * cell;
      if (Math.hypot(cx - x, cz - z) > REACH + 1e-9) continue;
      const y = groundIn(c, r, from);
      if (y === null) continue;
      if (people(cx, cz)) { crowded = true; continue; }
      return { ok: true, x: cx, y, z: cz, snapped: dx !== 0 || dz !== 0, moved: Math.hypot(cx - x, cz - z) };
    }
    const why = crowded ? 'people' : reasonAt(c0, r0) ?? 'blocked';
    return { ok: false, why, message: messageFor(why) };
  };
}

// The finder from the grid file, or null when there is none
export function loadGridSpawnFinder(file = GRID_FILE) {
  const grid = readGrid(file);
  return { findSpawn: createGridSpawnFinder(grid), header: grid.header, bytes: grid.cells.byteLength + grid.extras.index.byteLength + grid.extras.y.byteLength };
}
