// What blocks walking, made from the same measurements that draw a landmark.
// Collision is a set of solids: rings on the ground plan (scene {x, z}), each
// standing between two heights (see controls/collision.js). These helpers
// turn a landmark's own local shapes into those solids, so a wall's openings
// are cut out of its collision by the very list that cuts them out of the
// drawn wall, and a rail blocks exactly as high as it is drawn.
import { rectangle } from './kit.js';
import { openingOutline } from './kit-walls.js';

// Tags a ring of scene points with its bottom and top
export const solid = (ring, y0 = -Infinity, y1 = Infinity) => Object.assign(ring, { y0, y1 });

// A box in a Builder's local meters, as a solid
export const boxSolid = (b, x0, x1, z0, z1, y0 = -Infinity, y1 = Infinity) =>
  solid(rectangle(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)).map(([x, z]) => b.toScene(x, z)), y0, y1);

// A local ring ([[x, z], ...]) as a solid
export const ringSolid = (b, points, y0 = -Infinity, y1 = Infinity) => solid(points.map(([x, z]) => b.toScene(x, z)), y0, y1);

// Is this opening open (nothing set in it: fill null)? A person can step
// through it where its sill is at the floor, or climb over its sill or rail
// where they can reach. Doors, glass, and windows (anything set in them) block.
export const passable = (o) => o.fill === null;

// How high an opening is clear at a point `s` along its wall (its soffit):
// the top of its outline there (round, pointed, segmental, or flat)
function soffit(o, s) {
  const outline = openingOutline(o);
  let top = o.y;
  for (let i = 0; i < outline.length; i++) {
    const [s0, y0] = outline[i], [s1, y1] = outline[(i + 1) % outline.length];
    if ((s0 - s) * (s1 - s) > 0 || s0 === s1) continue;
    top = Math.max(top, y0 + ((y1 - y0) * (s - s0)) / (s1 - s0));
  }
  return top;
}

// The solids of one straight wall drawn with kit-walls' wall(): from `from`
// to `to` ([x, z] local, outside on the right), between y0 and y1, `thickness`
// deep behind its face. Every open opening leaves a gap: below it, the wall
// up to its sill (and up to the top of a rail across it, `rail` meters above
// the sill); over it, the arch or lintel above its soffit, in slices (each as
// low as the arch is at the slice's edges, so a jump under an arch bumps
// where the arch is). Openings with something in them leave the wall solid.
// A wall standing on the street (y0 = 0) reaches down through sunken ground.
export function wallSolids(b, from, to, y0, y1, openings = [], thickness = 0.3, { slices = 4 } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (length < 0.01) return [];
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const inward = [dz, -dx]; // the left of from -> to: into the building
  const bottom = y0 === 0 ? -Infinity : y0;
  const piece = (s0, s1, low, high) => {
    const p = (s, t) => [from[0] + dx * s + inward[0] * t, from[1] + dz * s + inward[1] * t];
    return ringSolid(b, [p(s0, 0), p(s1, 0), p(s1, thickness), p(s0, thickness)], low, high);
  };
  const gaps = openings.filter(passable).map((o) => [o.at - o.w / 2, o.at + o.w / 2, o]).sort((p, q) => p[0] - q[0]);
  const out = [];
  let start = 0;
  for (const [g0, g1, o] of gaps) {
    if (g0 - start > 0.01) out.push(piece(start, g0, bottom, y1));
    const sill = Math.max(o.y, y0) + (o.rail ?? 0);
    if (sill > y0 + 0.05) out.push(piece(g0, g1, bottom, sill));
    for (let i = 0; i < slices; i++) {
      const s0 = g0 + ((g1 - g0) * i) / slices, s1 = g0 + ((g1 - g0) * (i + 1)) / slices;
      const low = Math.min(soffit(o, s0 + 1e-3), soffit(o, s1 - 1e-3));
      if (low < y1) out.push(piece(s0, s1, low, y1));
    }
    start = Math.max(start, g1);
  }
  if (length - start > 0.01) out.push(piece(start, length, bottom, y1));
  return out;
}

// A rail or low wall along a line of local points, `width` thick (centered), y0 to y1
export function railSolids(b, points, y0, y1, width = 0.12) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 0.01) continue;
    const nx = (-(bz - az) / length) * (width / 2), nz = ((bx - ax) / length) * (width / 2);
    out.push(ringSolid(b, [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], y0, y1));
  }
  return out;
}

// Walkable crossings, for the collision checks and the development overlay:
// { kind, name, a, b, y } with a and b scene points either side and y the
// floor. kind: 'open' (walk from a to b and back), 'rail' (a rail across it:
// blocks walking, can be jumped), 'blocked' (a piece of wall: never crossed),
// 'pier' (a pier or column narrower than a body, with c its middle: solid
// there at standing height).
export const passage = (b, name, from, to, y = 0, kind = 'open') => ({ kind, name, a: b.toScene(...from), b: b.toScene(...to), y });

// The crossings of one wall drawn with wall() and blocked with wallSolids():
// through each open opening, `reach` meters out from its face to `reach`
// beyond its back (`inner`: how far beyond the back; negative stops short,
// for a doorway recess), and across each wide piece of wall between them
// (each narrow one, a pier, is named with its middle).
export function openingPassages(b, from, to, openings, thickness, { name = 'opening', y0 = 0, reach = 1.2, inner = reach } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (length < 0.01) return [];
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const p = (s, t) => [from[0] + dx * s + dz * t, from[1] + dz * s - dx * t];
  const cross = (s, y, kind, label, beyond = reach) => passage(b, label, p(s, -reach), p(s, thickness + beyond), y, kind);
  const gaps = openings.filter(passable).sort((p, q) => p.at - q.at);
  const out = [];
  let start = 0;
  gaps.forEach((o, i) => {
    const g0 = o.at - o.w / 2, sill = Math.max(o.y, y0);
    if (g0 - start > 0.9) out.push(cross((start + g0) / 2, sill, 'blocked', `${name}, wall before opening ${i + 1}`));
    else if (g0 - start > 0.05) out.push({ ...cross((start + g0) / 2, sill, 'pier', `${name}, pier before opening ${i + 1}`), c: b.toScene(...p((start + g0) / 2, thickness / 2)) });
    out.push(cross(o.at, sill, o.rail ? 'rail' : 'open', `${name} ${i + 1}`, o.rail ? reach : inner));
    start = o.at + o.w / 2;
  });
  if (gaps.length && length - start > 0.9) out.push(cross((start + length) / 2, Math.max(gaps.at(-1).y, y0), 'blocked', `${name}, wall after the last opening`));
  return out;
}
