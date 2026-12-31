// Where walkers are put down somewhere else at once: a building's door (its
// outside spot and its inside one may be far apart) and an elevator; and which
// ground is indoors. The campus server believes such a move (server/movement.mjs)
// and other browsers show it as a jump instead of a glide through the wall
// (net/interpolation.js). Only numbers, from links.js: no drawing.
import { LINKS, INDOORS } from './links.js';

const REACH = 3; // meters from either end
const CELL = 8;
const cells = new Map(); // links by where their ends are, so that asking costs next to nothing
const key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
for (const link of LINKS) for (const [x, z] of [[link[0], link[1]], [link[2], link[3]]]) { const k = key(x, z); if (!cells.has(k)) cells.set(k, new Set()); cells.get(k).add(link); }
const near = (p, x, z) => Math.hypot(p.x - x, p.z - z) < REACH;

// Can a walker get from a to b ({ x, z }) by one door or elevator?
export function throughDoor(a, b) {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ax, az, bx, bz] of cells.get(key(a.x + i * CELL, a.z + j * CELL)) ?? [])
    if ((near(a, ax, az) && near(b, bx, bz)) || (near(a, bx, bz) && near(b, ax, az))) return true;
  return false;
}
// Is there an interior at (x, z)? INDOORS: the corners of its rectangles, in order
export const indoorsAt = (x, z) => INDOORS.some((ring) => ring.every(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) * ring.turn >= 0; }));
for (const ring of INDOORS) ring.turn = Math.sign(ring.reduce((sum, [ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; return sum + ax * bz - bx * az; }, 0));
