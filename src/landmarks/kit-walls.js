// Walls with real openings cut into them: windows and doors set back into the
// wall, with round, pointed, or flat tops. Works on a Builder from kit.js.
import * as THREE from 'three';

const ARC_STEPS = 8;

// The edge of one opening in the wall's own flat coordinates:
// s = meters along the wall, y = height. Runs counterclockwise from bottom left.
//   opening: { at, y, w, h, arch }  (at = center along the wall, h = full height)
//   arch: 'round' (half circle), 'pointed' (gothic), 'segment' (shallow curve), or none
export function openingOutline({ at, y, w, h, arch }) {
  const left = at - w / 2, right = at + w / 2, top = y + h;
  const points = [[left, y], [right, y]];
  if (arch === 'round') {
    const spring = top - w / 2;
    for (let i = 0; i <= ARC_STEPS; i++) {
      const a = (i / ARC_STEPS) * Math.PI;
      points.push([at + Math.cos(a) * (w / 2), spring + Math.sin(a) * (w / 2)]);
    }
  } else if (arch === 'pointed') {
    // Two arcs, each swung from the opposite side, meeting in a point
    const rise = Math.min(h * 0.6, w * 0.8);
    const spring = top - rise;
    const radius = (rise * rise + (w / 2) * (w / 2)) / w; // so the arcs meet exactly at the top
    const sweep = Math.atan2(rise, radius - w / 2);
    for (let i = 0; i <= ARC_STEPS / 2; i++) {
      const a = (i / (ARC_STEPS / 2)) * sweep;
      points.push([right - radius + Math.cos(a) * radius, spring + Math.sin(a) * radius]);
    }
    for (let i = ARC_STEPS / 2 - 1; i >= 0; i--) {
      const a = (i / (ARC_STEPS / 2)) * sweep;
      points.push([left + radius - Math.cos(a) * radius, spring + Math.sin(a) * radius]);
    }
  } else if (arch === 'segment') {
    const rise = w * 0.18;
    const spring = top - rise;
    const radius = (rise * rise + (w / 2) * (w / 2)) / (2 * rise);
    const half = Math.asin(w / 2 / radius);
    for (let i = 0; i <= ARC_STEPS; i++) {
      const a = Math.PI / 2 - half + (i / ARC_STEPS) * half * 2;
      points.push([at + Math.cos(a) * radius, top - radius + Math.sin(a) * radius]);
    }
  } else {
    points.push([right, top], [left, top]);
  }
  return points;
}

function triangulate(outline, holes = []) {
  const toVectors = (points) => points.map(([s, y]) => new THREE.Vector2(s, y));
  const all = [outline, ...holes].flat();
  return THREE.ShapeUtils.triangulateShape(toVectors(outline), holes.map(toVectors)).map((face) => face.map((i) => all[i]));
}

// One wall from `from` to `to` ([x, z] in local meters, left to right as seen
// from outside), between heights y0 and y1.
//   openings: [{ at, y, w, h, arch, depth, fill, reveal, frame, bars }]
//     depth:  how far the glass or door sits back into the wall (default 0.3)
//     fill:   layer for the glass/door panel (default 'glass'); null = open, nothing behind
//     reveal: layer for the sides of the recess (default 'stone')
//     frame:  width of a raised stone surround (default none); frameLayer picks its surface
//     bars:   { across, up } number of panes each way, drawn as thin bars
// inset: moves the whole wall back by this much (for a wall seen through arches).
export function wall(b, layer, from, to, y0, y1, openings = [], { uStart = 0, inset = 0 } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (length < 0.01 || y1 - y0 < 0.01) return;
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const out = [-dz, 0, dx]; // the outside is on the right-hand side of from -> to
  // Wall coordinates (s along, y up, t back into the wall) -> a local corner
  const at = (s, y, t = 0, u = s + uStart, v = y) => [from[0] + dx * s - out[0] * (t + inset), y, from[1] + dz * s - out[2] * (t + inset), u, v];

  const fitted = openings
    .filter((o) => o.at - o.w / 2 > 0.02 && o.at + o.w / 2 < length - 0.02)
    .map((o) => {
      const y = Math.max(o.y, y0 + 0.02); // a sliver of wall under doors keeps the shape simple
      return { ...o, y, h: Math.min(o.h - (y - o.y), y1 - 0.02 - y) };
    });
  const outlines = fitted.map(openingOutline);

  // The wall surface with the openings cut out
  for (const [p, q, r] of triangulate([[0, y0], [length, y0], [length, y1], [0, y1]], outlines)) {
    b.tri(layer, at(...p), at(...q), at(...r), out);
  }

  fitted.forEach((o, index) => {
    const outline = outlines[index];
    const depth = o.depth ?? 0.3;
    const centerY = o.y + o.h / 2;
    // Sides of the recess, each facing the middle of the opening
    const reveal = o.reveal ?? 'stone';
    for (let i = 0; i < outline.length; i++) {
      const p = outline[i], q = outline[(i + 1) % outline.length];
      if (i === 0 && o.y - y0 < 0.05) continue; // no sill under a door
      const toward = [dx * (o.at - (p[0] + q[0]) / 2), centerY - (p[1] + q[1]) / 2, dz * (o.at - (p[0] + q[0]) / 2)];
      b.quad(reveal, at(p[0], p[1], 0, 0, p[1]), at(q[0], q[1], 0, 0, q[1]), at(q[0], q[1], depth, depth, q[1]), at(p[0], p[1], depth, depth, p[1]), toward);
    }
    // Glass or door, set back
    const fill = o.fill === undefined ? 'glass' : o.fill;
    if (fill) for (const [p, q, r] of triangulate(outline)) b.tri(fill, at(...p, depth), at(...q, depth), at(...r, depth), out);

    // Thin bars dividing the glass into panes (only up to where any arch starts)
    if (o.bars && fill) {
      const barLayer = o.barLayer ?? 'frame';
      const top = o.arch === 'round' ? o.y + o.h - o.w / 2 : o.arch === 'pointed' ? o.y + o.h - Math.min(o.h * 0.6, o.w * 0.8) : o.y + o.h;
      const t = depth - 0.04, half = o.barWidth ?? 0.05;
      const bar = (s0, s1, ya, yb) => b.quad(barLayer, at(s0, ya, t), at(s1, ya, t), at(s1, yb, t), at(s0, yb, t), out);
      for (let i = 1; i < (o.bars.across ?? 1); i++) {
        const s = o.at - o.w / 2 + (o.w * i) / o.bars.across;
        bar(s - half, s + half, o.y, o.arch === 'round' || o.arch === 'pointed' ? o.y + o.h - 0.1 * o.w : top);
      }
      for (let i = 1; i <= (o.bars.up ?? 1); i++) {
        const y = o.y + ((top - o.y) * i) / (o.bars.up ?? 1);
        if (i < (o.bars.up ?? 1) || top < o.y + o.h - 0.01) bar(o.at - o.w / 2, o.at + o.w / 2, y - half, y + half);
      }
    }

    // Raised surround, standing slightly proud of the wall
    if (o.frame) {
      const sill = o.y - y0 < 0.05 ? 0 : o.frame;
      const outer = openingOutline({ ...o, y: o.y - sill, w: o.w + o.frame * 2, h: o.h + o.frame + sill });
      for (const [p, q, r] of triangulate(outer, [outline])) {
        b.tri(o.frameLayer ?? 'stone', at(...p, -0.06), at(...q, -0.06), at(...r, -0.06), out);
      }
    }
  });
}

// The four outside walls of a rectangular block (no roof, no floor).
// faces: { front, back, left, right }, each a list of openings measured from
// that wall's left end as seen from outside, or false to leave the wall out.
export function room(b, layer, x0, x1, z0, z1, y0, y1, faces = {}) {
  if (faces.front !== false) wall(b, layer, [x0, z1], [x1, z1], y0, y1, faces.front ?? []);
  if (faces.right !== false) wall(b, layer, [x1, z1], [x1, z0], y0, y1, faces.right ?? []);
  if (faces.back !== false) wall(b, layer, [x1, z0], [x0, z0], y0, y1, faces.back ?? []);
  if (faces.left !== false) wall(b, layer, [x0, z0], [x0, z1], y0, y1, faces.left ?? []);
}

// A row of identical openings: n of them evenly spaced between s0 and s1
export function row(n, s0, s1, opening) {
  const step = (s1 - s0) / n;
  return Array.from({ length: n }, (_, i) => ({ ...opening, at: s0 + step * (i + 0.5) }));
}

// A wall built from level stripes of different surfaces, e.g. a stone base,
// brick, a stone band, more brick. zones: [[y0, y1, layer], ...] from the
// bottom up. Each opening goes into the stripe that holds its middle.
export function banded(b, zones, from, to, openings = [], options) {
  for (const [y0, y1, layer] of zones) {
    const inZone = openings.filter((o) => o.y + o.h / 2 >= y0 && o.y + o.h / 2 < y1);
    wall(b, layer, from, to, y0, y1, inZone, options);
  }
}

// For buildings that are the same on both sides: with side = -1 the wall is
// flipped left-to-right (x becomes -x), openings included.
export function mirrorWall(side, from, to, openings = []) {
  if (side > 0) return [from, to, openings];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [[-to[0], to[1]], [-from[0], from[1]], openings.map((o) => ({ ...o, at: length - o.at }))];
}

// Thin level stripes of another surface laid over a wall (brick courses in
// stone, stone courses in brick). ys: heights of the stripes; thickness: how
// tall each is. Stripes stop at any opening they would otherwise cross.
export function stripes(b, layer, from, to, ys, thickness, openings = []) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const out = [-dz, 0, dx];
  const at = (s, y) => [from[0] + dx * s + out[0] * 0.03, y, from[1] + dz * s + out[2] * 0.03, s, y];
  for (const y of ys) {
    const gaps = openings
      .filter((o) => o.y < y + thickness && o.y + o.h > y)
      .map((o) => [o.at - o.w / 2 - (o.frame ?? 0), o.at + o.w / 2 + (o.frame ?? 0)])
      .sort((p, q) => p[0] - q[0]);
    let start = 0;
    for (const [g0, g1] of [...gaps, [length, length]]) {
      if (g0 - start > 0.05) b.quad(layer, at(start, y), at(g0, y), at(g0, y + thickness), at(start, y + thickness), out);
      start = Math.max(start, g1);
    }
  }
}
