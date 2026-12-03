// How people get into the Coliseum on foot, and where they can stand inside
// it. One set of definitions drives the drawing (coliseum.js,
// coliseum-parts.js), walking (the bowl's walk surface) and collision, so a
// tunnel is open exactly where it is drawn open.
//
// The entrances (LANDMARKS.md has the inventory and its sources):
//   * Tunnels T1-T28: the public tunnels of the Coliseum's seating map. Each
//     runs from a portal in the outside face at street level, under the
//     upper seats, to the cross aisle in the middle of the bowl (the 100/200
//     level, "Street Level/Concourse: main level of entry" in the venue
//     guide). Near the bowl the seats are too low to pass under, so the last
//     stretch is an open trench between the seat blocks (a vomitory); farther
//     out the seats roof it.
//   * The field tunnel at the west end (the venue guide's field tunnel, off
//     Bill Robertson Lane): from a portal in the west face, down under the
//     west seats, to the field.
//   * The peristyle at the east end (unchanged): its arches open onto the
//     street-level deck behind them; the deck's railing on the seats' top row
//     now has a gap at every aisle, so the aisles lead down from the deck.
// Inside, the cross aisle runs all the way round; aisles (every seventh
// slice) are redrawn as small steps that can be walked; the seat rows
// themselves are high steps (a jump each). The field lies 2.3 m below the
// first row: a body can drop onto it, and leaves it by the field tunnel.
//
// Approximations (also in LANDMARKS.md): each tunnel is two of the model's
// slices wide, so its walls follow the slices' radial lines (about 3 m wide
// at the bowl, wider at the outside) and its position is snapped to the
// middle of the nearest seating section (at most 4.6 degrees from the map);
// the concourses inside the stands are not modeled, only the tunnels
// through them; ramps stand in for the stairs at the bowl end of each tunnel.
import { S, N, STEPS, PARAPET, ZONES, AISLE_EVERY, CROSS_AISLE, inZone, at, point, polar, rowHeight, rowRadius, backRadius, radiusFor } from './coliseum-geometry.js';

export const TUNNEL = { height: 2.8, fieldHeight: 3.2, slope: Math.tan((10 * Math.PI) / 180), slab: 0.35, width: 2 };
export const TOWER_TOP = 28.4, END_BLOCK_TOP = 29.2;

// Slice positions: each tunnel takes slices ks and ks + 1 (the middle of a
// seating section: aisles are at k % 7 === 0). map: its tunnel number's
// position on the Coliseum seating map (pixels on the 1469 x 951 image);
// angle: the direction that gives from the field's middle, degrees from west
// toward north, before snapping to the section.
export const TUNNELS = [
  ['T1', 171, [1003, 770], 216.1], ['T2', 178, [920, 812], 227.0], ['T3', 192, [840, 832], 237.3], ['T4', 199, [773, 840], 246.5],
  ['T5', 206, [716, 845], 255.0], ['T6', 213, [648, 845], 265.6], ['T7', 220, [583, 845], 276.1], ['T8', 227, [518, 840], 286.4],
  ['T9', 234, [450, 830], 296.8], ['T10', 248, [378, 812], 307.1], ['T11', 255, [292, 770], 319.7], ['T12', 262, [218, 708], 331.7],
  ['T13', 276, [171, 630], 342.8], ['T14', 283, [146, 541], 354.0], ['T15', 3, [148, 440], 6.2], ['T16', 10, [172, 352], 17.2],
  ['T17', 24, [220, 271], 28.8], ['T18', 31, [291, 210], 40.4], ['T19', 45, [380, 167], 53.4], ['T20', 52, [452, 150], 63.6],
  ['T21', 59, [517, 141], 73.5], ['T22', 66, [585, 136], 84.2], ['T23', 73, [647, 136], 94.2], ['T24', 80, [709, 136], 103.9],
  ['T25', 87, [773, 141], 113.5], ['T26', 94, [840, 150], 122.7], ['T27', 108, [914, 167], 132.1], ['T28', 115, [1002, 208], 143.4],
].map(([id, ks, map, angle]) => ({ id, ks, map, angle, field: false }))
  // The field tunnel takes the two aisle slices either side of the long axis at the west end
  .concat([{ id: 'field', ks: N - 1, map: null, angle: 0, field: true }]);

const wrap = (k) => ((k % N) + N) % N;
const bySlice = new Map();
for (const t of TUNNELS) for (let i = 0; i < TUNNEL.width; i++) bySlice.set(wrap(t.ks + i), t);
export const tunnelAtSlice = (k) => bySlice.get(wrap(k)) ?? null;
export const isAisle = (k) => wrap(k) % AISLE_EVERY === 0;

// Which part of the Coliseum stands behind the top row at slice k
export function zoneOf(k) {
  if (inZone(k, ZONES.deck)) return 'deck';
  if (inZone(k, ZONES.tower)) return 'tower';
  if (inZone(k, ZONES.northEast) || inZone(k, ZONES.southEast)) return 'end';
  return 'wall'; // the outer wall (also beside the deck, inside the peristyle)
}
// The outside face at slice boundary or fractional slice kf (the tower's and
// end blocks' backs, or the outer wall); `slice` names the slice whose face it is
export const outerFace = (kf, slice = Math.floor(kf)) => {
  const z = zoneOf(slice);
  return z === 'tower' || z === 'end' ? at.rOut(kf) : z === 'deck' ? at.rTop(kf) : backRadius(kf);
};

// ---------- the seating, as walkable steps ----------
// Row radii and heights at every slice boundary (row i: 0 = the field wall)
const RR = [], YY = [];
for (let k = 0; k <= N; k++) {
  RR.push(Array.from({ length: STEPS + 1 }, (_, i) => rowRadius(k, i)));
  YY.push(Array.from({ length: STEPS + 1 }, (_, i) => rowHeight(k, i)));
}
const lerp = (a, b, t) => a + (b - a) * t;
export const rowR = (kf, i) => { const k = Math.floor(kf), t = kf - k, a = wrap(k), b = a + 1; return lerp(RR[a][i], RR[b][i], t); };
export const rowY = (kf, i) => { const k = Math.floor(kf), t = kf - k, a = wrap(k), b = a + 1; return lerp(YY[a][i], YY[b][i], t); };

// One step of seating at slice k, row i (and in an aisle, sub-step j of
// three), at fractional position t across the slice: its top and the radii
// of its front (r0, the riser) and back (r1). A row's riser is r0, from
// `bottom` to `top`.
export function stepGeometry(k, i, j, t) {
  const kf = wrap(k) + t, r0 = rowR(kf, i), r1 = rowR(kf, i + 1), y0 = rowY(kf, i), y1 = rowY(kf, i + 1);
  if (j < 0) return { r0, r1, bottom: y0, top: y1 };
  return { r0: r0 + ((r1 - r0) * j) / 3, r1: r0 + ((r1 - r0) * (j + 1)) / 3, bottom: y0 + ((y1 - y0) * j) / 3, top: y0 + ((y1 - y0) * (j + 1)) / 3 };
}
// The step under (k slice, t, r), or null off the seating
function stepAt(k, t, r) {
  const kf = k + t;
  if (r < rowR(kf, 0) || r > rowR(kf, STEPS)) return null;
  let lo = 0, hi = STEPS - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (rowR(kf, mid) <= r) lo = mid; else hi = mid - 1; }
  let j = -1;
  if (isAisle(k)) { const r0 = rowR(kf, lo), r1 = rowR(kf, lo + 1); j = Math.max(0, Math.min(2, Math.floor(((r - r0) / (r1 - r0)) * 3))); }
  return { i: lo, j, ...stepGeometry(k, lo, j, t) };
}

// ---------- tunnels ----------
// A tunnel's shape at fractional slice kf: where it meets the bowl (r0, at
// floor height y0), where its floor has risen to the street (rZero) and the
// outside face (rOuter); its clear height. Floor: a straight ramp from y0 up
// to 0, then level to the outside.
export function tunnelShape(t, kf) {
  const rOuter = outerFace(kf, wrap(Math.floor(kf)) === wrap(t.ks + 1) ? t.ks + 1 : t.ks);
  if (t.field) return { r0: rowR(kf, 0), y0: S.field, rZero: rOuter - 1, rOuter, height: TUNNEL.fieldHeight, first: 0 };
  const r0 = rowR(kf, CROSS_AISLE), y0 = rowY(kf, CROSS_AISLE);
  return { r0, y0, rZero: Math.min(rOuter - 1, r0 + Math.max(0, -y0) / TUNNEL.slope), rOuter, height: TUNNEL.height, first: CROSS_AISLE };
}
export const floorAt = (shape, r) => (r <= shape.r0 ? shape.y0 : r >= shape.rZero ? 0 : shape.y0 * (1 - (r - shape.r0) / (shape.rZero - shape.r0)));
export const ceilingOf = (shape, r) => floorAt(shape, r) + shape.height;

// Does the seating step (k, i, j) stand clear above the tunnel at slice k
// (a deck over it), or is it cut away for the open trench? Decided once per
// step, at its middle, so drawing and walking agree.
const deckCache = new Map();
export function stepOverTunnel(k, i, j) {
  const t = tunnelAtSlice(k);
  if (!t) return 'none';
  const sh = tunnelShape(t, wrap(k) + 0.5);
  if (i < sh.first) return 'none'; // below the tunnel's mouth (the cross aisle and the rows under it)
  const key = `${wrap(k)}|${i}|${j}`;
  if (!deckCache.has(key)) {
    const g = stepGeometry(k, i, j, 0.5);
    deckCache.set(key, g.top >= ceilingOf(sh, (g.r0 + g.r1) / 2) + TUNNEL.slab ? 'deck' : 'trench');
  }
  return deckCache.get(key);
}

// ---------- walking ----------
// Every level at a scene point inside the bowl: the seating step there (open
// underneath unless a tunnel runs below), and a tunnel's floor
export function bowlLevels(x, z) {
  const { k: kf, r } = polar(x, z), k = Math.floor(kf), t = kf - k;
  const out = [];
  const tunnel = tunnelAtSlice(k), shape = tunnel ? tunnelShape(tunnel, kf) : null;
  const step = stepAt(k, t, r);
  if (step) {
    const over = stepOverTunnel(k, step.i, step.j);
    if (over === 'none') out.push({ top: step.top, bottom: -Infinity });
    else if (over === 'deck') out.push({ top: step.top, bottom: ceilingOf(shape, r) });
  }
  if (shape && r >= shape.r0 && r <= shape.rOuter + 1) out.push({ top: floorAt(shape, r), bottom: -Infinity });
  return out;
}

// The bowl's walking area: everything inside the outside faces (a cut whose
// floor is the field, holding the levels above). It stops just inside each
// face, so the street outside is never part of it; beside the deck it stops
// at the top row, where the street-level deck begins.
export function bowlRing() {
  const pts = [];
  for (let k = 0; k < N; k++) {
    const a = wrap(k - 1), b = k;
    const deck = zoneOf(a) === 'deck' || zoneOf(b) === 'deck';
    const r = deck ? at.rTop(k) : Math.min(outerFace(k, a), outerFace(k, b)) - 0.3;
    const [x, z] = point(k, r);
    pts.push({ x, z });
  }
  return pts;
}

// The bowl's opening at street level, for the ground mask (coliseum-ground.js):
// where the seats rise through the street (at the east end, the top row),
// reaching out along each tunnel to its portal, so a tunnel floor below
// the street is not hidden by the mask
export function openingRing() {
  const open = (k) => (at.top(k) > 0.3 ? radiusFor(k, 0) : at.rTop(k));
  const pts = [];
  for (let k = 0; k < N; k++) {
    const t = tunnelAtSlice(k), before = tunnelAtSlice(k - 1);
    const inside = t && before === t; // a boundary in the middle of a tunnel
    if (inside) { pts.push(point(k, outerFace(k, k) - 0.15)); continue; }
    if (before) pts.push(point(k, outerFace(k, k - 1) - 0.15)); // leaving a tunnel
    pts.push(point(k, open(k)));
    if (t) pts.push(point(k, outerFace(k, k) - 0.15)); // entering one
  }
  return pts;
}

// ---------- what blocks ----------
// The structure behind the top row of every slice, the walls along each
// tunnel through the seats, the deck railing (broken at the aisles), and
// the goal posts. Returns rings of scene points tagged with y0 / y1.
export function bowlSolids() {
  const out = [];
  const ring = (pts, y0, y1) => Object.assign(pts.map(([x, z]) => ({ x, z })), { y0, y1 });
  for (let k = 0; k < N; k++) {
    const k1 = k + 1, zone = zoneOf(k);
    if (zone === 'deck') {
      if (isAisle(k)) continue; // the railing has a gap at every aisle
      const ra = (kk) => at.rTop(kk) + 0.14, rb = (kk) => at.rTop(kk) + 0.26;
      out.push(ring([point(k, ra(k)), point(k1, ra(k1)), point(k1, rb(k1)), point(k, rb(k))], -Infinity, 1.06));
      continue;
    }
    const top = zone === 'tower' ? TOWER_TOP : zone === 'end' ? END_BLOCK_TOP : Math.max(at.top(k), at.top(k1)) + PARAPET;
    const r1 = (kk) => outerFace(kk, k) - 0.08, r0 = (kk) => Math.min(at.rTop(kk), r1(kk) - 0.3); // (beside the peristyle the wall stands just inside the top row)
    const tunnel = tunnelAtSlice(k);
    if (!tunnel) { out.push(ring([point(k, r0(k)), point(k1, r0(k1)), point(k1, r1(k1)), point(k, r1(k))], -Infinity, top)); continue; }
    // Over a tunnel: solid only above its ceiling, in pieces along it
    const sh = tunnelShape(tunnel, k + 0.5), from = Math.min(r0(k), r0(k1)), to = Math.max(r1(k), r1(k1));
    const cuts = [from, ...(sh.rZero > from && sh.rZero < to ? [sh.rZero] : []), to];
    for (let s = 0; s < cuts.length - 1; s++) {
      const n = Math.max(1, Math.ceil((cuts[s + 1] - cuts[s]) / 2));
      for (let p = 0; p < n; p++) {
        const a = cuts[s] + ((cuts[s + 1] - cuts[s]) * p) / n, c = cuts[s] + ((cuts[s + 1] - cuts[s]) * (p + 1)) / n;
        out.push(ring([point(k, a), point(k1, a), point(k1, c), point(k, c)], Math.min(ceilingOf(sh, a), ceilingOf(sh, c)), top));
      }
    }
  }
  // Tunnel walls through the seats: thin, on the neighbors' side of each
  // boundary, as high as the neighbor's seat (in the trench) or the tunnel's
  // ceiling (where seats roof it), whichever is lower
  for (const t of TUNNELS) {
    for (const [kb, dir] of [[t.ks, -1], [t.ks + TUNNEL.width, 1]]) {
      const sh = tunnelShape(t, kb);
      const off = (r) => (dir * 0.12) / ((2 * Math.PI * r) / N); // 12 cm, in slices
      for (let i = sh.first; i < STEPS; i++) {
        const ra = rowR(kb, i), rb = rowR(kb, i + 1);
        const y1 = Math.min(rowY(kb, i + 1), ceilingOf(sh, ra));
        if (y1 <= floorAt(sh, rb) + 0.05) continue;
        out.push(ring([point(kb, ra), point(kb, rb), point(kb + off(rb), rb), point(kb + off(ra), ra)], -Infinity, y1));
      }
    }
  }
  return out;
}

// ---------- routes, for checks and the development overlay ----------
// For each entrance: a point on the street outside its portal, the portal,
// the mouth in the bowl, and a point on the cross aisle (or the field) just
// inside it; all { x, y, z } at standing height
export function entranceRoutes() {
  return TUNNELS.map((t) => {
    const kc = t.ks + TUNNEL.width / 2, sh = tunnelShape(t, kc);
    const p = (r, y) => { const [x, z] = point(kc, r); return { x, y, z }; };
    const inside = t.field ? p(sh.r0 - 6, S.field) : p((rowR(kc, CROSS_AISLE - 1) + rowR(kc, CROSS_AISLE)) / 2, rowY(kc, CROSS_AISLE));
    return {
      id: t.id, field: t.field, slices: [wrap(t.ks), wrap(t.ks + 1)],
      street: p(sh.rOuter + 4, 0), portal: p(sh.rOuter, 0), deepest: p(sh.r0 + 0.5, floorAt(sh, sh.r0 + 0.5)), inside,
      shape: sh,
    };
  });
}
// The nearest aisle slice to a slice, and points down it at the middle of each row (for routes to the field)
export function aisleNear(k) {
  let best = null;
  for (let d = 0; d < AISLE_EVERY; d++) for (const kk of [k - d, k + d]) if (!best && isAisle(kk) && !tunnelAtSlice(kk)) best = wrap(kk);
  return best;
}
