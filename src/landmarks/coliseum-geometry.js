// Shared geometry for the Coliseum (coliseum.js, coliseum-parts.js): where
// things are, round the bowl, from the measured shape in coliseum-shape.js.
// Slice k is a direction from the middle of the field: k = 0 west, N/4
// north, N/2 east, 3N/4 south. All results in scene meters.
import { COLISEUM_SHAPE as S } from './coliseum-shape.js';

export { S };
export const N = S.angles;
export const STEPS = 36; // rows of seating drawn (each a few real rows)
export const FRONT_WALL = 1.4; // the low wall round the field
export const PARAPET = 1.6; // the outer wall stands this far above the top row
export const AISLE_EVERY = 7; // slices between aisles (an aisle is every slice k with k % AISLE_EVERY === 0)
export const CROSS_AISLE = 11; // the step that is the cross aisle

// Zones round the bowl, by angle in degrees (0 west, 90 north, 180 east, 270 south)
export const ZONES = { board: [352, 10], northEast: [139, 152], peristyle: [152, 212], deck: [162, 199], southEast: [212, 221], tower: [236, 316] };
const deg = (k) => (360 * k) / N;
export const inZone = (k, [a, b]) => { const d = ((deg(k) % 360) + 360) % 360; return a <= b ? d >= a && d < b : d >= a || d < b; };

// Values round the bowl at a fractional slice k
const wrap = (k) => ((k % N) + N) % N;
const lerp = (arr, k) => { const i = Math.floor(wrap(k)), t = wrap(k) - i; return arr[i] * (1 - t) + arr[(i + 1) % N] * t; };
export const at = {
  rIn: (k) => lerp(S.rIn, k), rTop: (k) => lerp(S.rTop, k), rOut: (k) => lerp(S.rOut, k), top: (k) => lerp(S.top, k),
};
// Slice and distance from the middle of the field of a scene point (the
// inverse of point()): k in [0, N)
export function polar(x, z) {
  const dx = x - S.center[0], dz = z - S.center[1];
  const u = dx * L[0] + dz * L[1], v = dx * W[0] + dz * W[1];
  let k = (Math.atan2(v, u) / (2 * Math.PI)) * N;
  if (k < 0) k += N;
  if (k >= N) k -= N;
  return { k, r: Math.hypot(u, v) };
}
// Scene point at slice k, distance r from the middle of the field
const L = [Math.cos(S.axis), Math.sin(S.axis)], W = [-Math.sin(S.axis), Math.cos(S.axis)];
export function point(k, r) {
  const a = (2 * Math.PI * k) / N, c = Math.cos(a), s = Math.sin(a);
  return [S.center[0] + (L[0] * c + W[0] * s) * r, S.center[1] + (L[1] * c + W[1] * s) * r];
}
// Scene point from field coordinates: u along the long axis (west +), v across (north +)
export const fieldPoint = (u, v) => [S.center[0] + L[0] * u + W[0] * v, S.center[1] + L[1] * u + W[1] * v];
export const outward = (k) => { const a = (2 * Math.PI * k) / N; return [L[0] * Math.cos(a) + W[0] * Math.sin(a), 0, L[1] * Math.cos(a) + W[1] * Math.sin(a)]; };

// The seating profile at slice k: radius for a height, from the 16 measured points
export function radiusFor(k, y) {
  const i = Math.floor(wrap(k)), j = (i + 1) % N, t = wrap(k) - i;
  const prof = S.profile[i].map((v, n) => v * (1 - t) + S.profile[j][n] * t);
  for (let n = 1; n < prof.length; n++) prof[n] = Math.max(prof[n], prof[n - 1] + 0.01); // keep it climbing
  const r0 = at.rIn(k), r1 = at.rTop(k), last = prof.length - 1;
  if (y <= prof[0]) return r0;
  for (let n = 1; n <= last; n++) if (y <= prof[n]) return r0 + ((r1 - r0) * (n - 1 + (y - prof[n - 1]) / (prof[n] - prof[n - 1]))) / last;
  return r1;
}
export const rowHeight = (k, i) => { const y0 = S.field + FRONT_WALL, y1 = Math.max(y0 + 1, at.top(k)); return y0 + ((y1 - y0) * i) / STEPS; };
export const rowRadius = (k, i) => (i === 0 ? at.rIn(k) : radiusFor(k, rowHeight(k, i)));

// How far out the outer wall stands (just behind the top row)
export const backRadius = (k) => {
  const r = Math.min(at.rOut(k), at.rTop(k) + 4);
  // Beside the peristyle the wall stays inside the arcade
  return inZone(k, ZONES.peristyle) ? Math.min(r, PERISTYLE_FRONT - 0.3) : r;
};
export const PERISTYLE_FRONT = 149.5; // the peristyle arcade stands on a circle round the field's middle (measured back face 153.5 m)

