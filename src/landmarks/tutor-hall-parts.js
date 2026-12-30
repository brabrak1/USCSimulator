// Drawing helpers for Ronald Tutor Hall of Engineering (tutor-hall.js): walls
// cut into a grid of cells, thin brick courses, ledges, parapets and rails.
// Points are campus-grid meters [x, z]: x toward campus north, z toward campus
// east. Walls run with the outside on the right hand, so a south wall runs from
// west to east, an east wall from south to north, and so on round.

const EDGE = 0.05; // the metal frame round each window
const PROUD = 0.03; // how far frames and bars stand before the glass
const HALF_BAR = 0.025;
const SMALL = 1e-4;

const steps = (values) => [...values].sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > SMALL);

// Length, direction and outward direction of a wall, and how a stretch of it
// given on the plan (lo, hi: north or east meters) lies along it
function line(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const axis = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1;
  const along = (lo, hi) => [lo, hi].map((v) => Math.min(length, Math.max(0, (v - from[axis]) / d[axis]))).sort((p, q) => p - q);
  return { length, d, out: [-d[1], 0, d[0]], along };
}

// A wall from `from` to `to`.
//   zones: [[y0, y1, layer], ...] from the bottom up
//   openings: [{ lo, hi, y0, y1, depth, fill, reveal, bars, frame, openStart, openEnd }]
//     lo, hi: on the plan; they may cross zones, touch each other or the wall's ends
//     fill: the layer set back in it; null = nothing drawn there
//     bars: [[lo, hi, y0, y1, layer, proud], ...] in front of the fill
//     openStart, openEnd: it runs on round the wall's end, so no side is drawn there
//   inA, inB: which way is "into the building" at each end, where walls that
//   share an opening meet at an angle
export function wall(b, from, to, zones, openings = [], { u = 0, inA, inB } = {}) {
  const { length, d, out, along } = line(from, to);
  const a = inA ?? [-out[0], -out[2]], c = inB ?? [-out[0], -out[2]];
  const at = (s, y, t = 0) => {
    const k = s / length;
    return [from[0] + d[0] * s + (a[0] + (c[0] - a[0]) * k) * t, y, from[1] + d[1] * s + (a[1] + (c[1] - a[1]) * k) * t, u + s + t, y];
  };
  const level = (s, y, t = 0) => [...at(s, y, t).slice(0, 3), u + s, y + t]; // the brick's courses on a sill or head
  const rect = (layer, s0, s1, ya, yb, t = 0) => b.quad(layer, at(s0, ya, t), at(s1, ya, t), at(s1, yb, t), at(s0, yb, t), out);

  const bottom = zones[0][0], top = zones.at(-1)[1], within = (y) => Math.min(top, Math.max(bottom, y));
  const holes = openings.map((o) => ({ o, s: along(o.lo, o.hi), y: [within(o.y0), within(o.y1)] }));
  const ss = steps([0, length, ...holes.flatMap((h) => h.s)]);
  const ys = steps([bottom, ...zones.map((z) => z[1]), ...holes.flatMap((h) => h.y)]);
  const grid = ss.slice(1).map((s1, i) => ys.slice(1).map((yb, j) => {
    const s = (ss[i] + s1) / 2, y = (ys[j] + yb) / 2;
    return holes.find((h) => s > h.s[0] && s < h.s[1] && y > h.y[0] && y < h.y[1])?.o ?? null;
  }));
  grid.forEach((column, i) => column.forEach((o, j) => {
    const s0 = ss[i], s1 = ss[i + 1], ya = ys[j], yb = ys[j + 1];
    if (!o) {
      const y = (ya + yb) / 2;
      rect(zones.find((z) => y > z[0] && y < z[1])[2], s0, s1, ya, yb);
      return;
    }
    const { depth = 0.3, reveal, fill } = o, frame = o.frame ? depth - PROUD : null;
    if (fill) rect(fill, s0, s1, ya, yb, depth);
    // The sides of the recess, and the frame's edge along them. Nothing between
    // two openings that touch, nor at the wall's foot.
    for (const [n, s, inner, open] of [[-1, s0, s0 + EDGE, o.openStart], [1, s1, s1 - EDGE, o.openEnd]]) {
      const next = grid[i + n] ? grid[i + n][j] : open ? o : null;
      if (next) continue;
      b.quad(reveal, at(s, ya), at(s, yb), at(s, yb, depth), at(s, ya, depth), [-n * d[0], 0, -n * d[1]]);
      if (frame !== null) rect(o.frame, Math.min(s, inner), Math.max(s, inner), ya, yb, frame);
    }
    for (const [n, y, inner] of [[-1, ya, ya + EDGE], [1, yb, yb - EDGE]]) {
      if (column[j + n] !== null) continue;
      b.quad(reveal, level(s0, y), level(s1, y), level(s1, y, depth), level(s0, y, depth), [0, -n, 0]);
      if (frame !== null) rect(o.frame, s0, s1, Math.min(y, inner), Math.max(y, inner), frame);
    }
  }));
  for (const o of openings) {
    for (const [lo, hi, y0, y1, layer, proud = PROUD] of o.bars ?? []) rect(layer, ...along(lo, hi), y0, y1, (o.depth ?? 0.3) - proud);
  }
}

// Bars dividing a pane: `across` equal lights, and level bars at the heights `rows`
export function paneBars(lo, hi, y0, y1, layer, { across = 1, rows = [], half = HALF_BAR } = {}) {
  const w = (hi - lo) / across;
  return [
    ...Array.from({ length: across - 1 }, (_, i) => [lo + w * (i + 1) - half, lo + w * (i + 1) + half, y0, y1, layer]),
    ...rows.map((y) => [lo, hi, y - half, y + half, layer]),
  ];
}

// Thin level courses laid on a wall, stopping at its openings
export function courses(b, layer, from, to, ys, openings = [], { height = 0.07, proud = 0.015 } = {}) {
  const { length, d, out, along } = line(from, to);
  const at = (s, y) => [from[0] + d[0] * s + out[0] * proud, y, from[1] + d[1] * s + out[2] * proud, s, y];
  for (const y of ys) {
    const gaps = openings.filter((o) => o.y0 < y + height && o.y1 > y).map((o) => along(o.lo, o.hi)).sort((p, q) => p[0] - q[0]);
    let start = 0;
    for (const [g0, g1] of [...gaps, [length, length]]) {
      if (g0 - start > 0.03) b.quad(layer, at(start, y), at(g0, y), at(g0, y + height), at(start, y + height), out);
      start = Math.max(start, g1);
    }
  }
}

// A band standing out from a wall, closed on every side but the wall's
export function ledge(b, layer, from, to, y0, y1, proud) {
  const { length, d, out } = line(from, to);
  const at = (s, y, t) => [from[0] + d[0] * s + out[0] * t, y, from[1] + d[1] * s + out[2] * t];
  b.quad(layer, at(0, y0, proud), at(length, y0, proud), at(length, y1, proud), at(0, y1, proud), out);
  b.quad(layer, at(0, y1, 0), at(length, y1, 0), at(length, y1, proud), at(0, y1, proud), [0, 1, 0]);
  b.quad(layer, at(0, y0, 0), at(length, y0, 0), at(length, y0, proud), at(0, y0, proud), [0, -1, 0]);
  for (const [s, n] of [[0, -1], [length, 1]]) {
    b.quad(layer, at(s, y0, 0), at(s, y0, proud), at(s, y1, proud), at(s, y1, 0), [n * d[0], 0, n * d[1]]);
  }
}

// An outline moved inward (or outward, for a negative distance). distance: of
// every edge, or a function of the edge's number; edge i follows point i.
export function offset(points, distance, closed = true) {
  const n = points.length, by = typeof distance === 'function' ? distance : () => distance;
  const out = (i) => line(points[i], points[(i + 1) % n]).out;
  return points.map(([x, z], i) => {
    const e = closed ? (i + n - 1) % n : Math.max(0, i - 1), f = closed ? i : Math.min(i, n - 2);
    const p = out(e), q = out(f), dp = by(e), dq = by(f), c = p[0] * q[0] + p[2] * q[2];
    if (dp === dq) { const k = dp / (1 + c); return [x - (p[0] + q[0]) * k, z - (p[2] + q[2]) * k]; }
    const kp = (dp - c * dq) / (1 - c * c), kq = (dq - c * dp) / (1 - c * c);
    return [x - p[0] * kp - q[0] * kq, z - p[2] * kp - q[2] * kq];
  });
}

// Parapets round a sunken flat roof. edges: [[x, z, top, back], ...]: a point,
// and the parapet's top and back layer along the edge after it (top null = a
// taller wall stands there, drawn elsewhere). Draws the roof, the backs, the
// tops, and the step wherever two parapets of different height meet.
export function parapets(b, edges, deck, thick, roofLayer, topLayer) {
  const n = edges.length, points = edges.map(([x, z]) => [x, z]);
  const inner = offset(points, (i) => (edges[i][2] === null ? 0 : thick));
  b.flat(roofLayer, inner, deck);
  edges.forEach(([, , top, back], i) => {
    const j = (i + 1) % n, before = edges[(i + n - 1) % n][2];
    const p = (point, y) => [point[0], y, point[1]];
    if (top !== null) {
      const { out } = line(points[i], points[j]);
      b.quad(topLayer, p(points[i], top), p(points[j], top), p(inner[j], top), p(inner[i], top), [0, 1, 0]);
      b.quad(back, p(inner[i], deck), p(inner[j], deck), p(inner[j], top), p(inner[i], top), [-out[0], 0, -out[2]]);
    }
    if (top === null || before === null || top === before) return;
    const toLower = before < top ? line(points[(i + n - 1) % n], points[i]).d.map((v) => -v) : line(points[i], points[j]).d;
    const y0 = Math.min(top, before), y1 = Math.max(top, before);
    b.quad(topLayer, p(points[i], y0), p(inner[i], y0), p(inner[i], y1), p(points[i], y1), [toLower[0], 0, toLower[1]]);
  });
}

// A metal rail along level lines that follow the grid: two bars and posts
export function railing(b, layer, points, foot, top, { spacing = 2.2, half = 0.025 } = {}) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const x0 = Math.min(ax, bx) - half, x1 = Math.max(ax, bx) + half, z0 = Math.min(az, bz) - half, z1 = Math.max(az, bz) + half;
    for (const y of [(foot + top) / 2, top]) b.box(layer, x0, x1, y - half * 2, y, z0, z1, { bottom: true });
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / spacing));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
      b.box(layer, x - 0.02, x + 0.02, foot, top - half * 2, z - 0.02, z + 0.02, { skip: 'top' });
    }
  }
}
