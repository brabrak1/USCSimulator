// Ray R. Irani Hall (USC code RRI): two four-story brick wings with a limestone
// top story and a strip of tile roof along the street, joined by taller banded
// brick towers. A glass bay and a low limestone wing on the north, a limestone
// wall with three curved balconies over the south entrance, a low dock wing on
// the southwest and a limestone corner on the northwest.
//   * measured: the plan (USC's footprint), the doors' places (USC's entrance
//     points), the roof heights (LiDAR);
//   * read off four photographs (reference/building-photos/usc-RRI), good to about
//     0.5 m: windows, bands, balcony fronts, dock doors, parapets.
// Guesses:
//   * the south wing carries on over the low dock roof to z -503.1 (photo 4 shows
//     it; the footprint cannot), with the same bays all along;
//   * how far the brick block and the towers reach back over the roof;
//   * the north wing's west end, a copy of the south wing's; the northwest
//     corner's north wall and all of its ground floor;
//   * the wall behind the balconies (plain), and the balcony fronts' curve;
//   * the pattern of the brick lattice; three dock slots; the door sizes;
//   * the backs of the tile roofs and parapets, and the plant box's plain shape.
// Left out: lettering and plaques beside the north doors (not legible), the dock's
// ladder and one more opening beside the west recess, entrances 834 and 1340.
// Every door is shut, and everything stands at y = 0.
import { Builder, rectangle } from './kit.js';
import { passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'iraniBrick', STONE = 'limestone', GLASS = 'glassLight', BAR = 'darkFrame', FLAT = 'gravel';

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const ROOF = 18.3; // the flat main roof
const EAVE = 18.4, CREST = 20.8; // the wings' tile roofs
const CORNER_EAVE = 18.8, CORNER_CREST = 21.3; // the northwest corner's
const EAST_TOP = 21.8, BLOCK_TOP = 21.4, WEST_TOP = 22.1;
const DOCK_ROOF = 4.9, DOCK_TOP = 5.4, DOCK_COPING = 0.2;
const LOW_ROOF = 9.0, LOW_TOP = 9.5; // the limestone wing
const LIMESTONE_TOP = 19.2; // over the balconies
const TOP_STORY = 15.5; // limestone from here up on the wings
const TUCK = 0.05; // a wall over a lower roof starts this far below it
const GUTTER = { tall: 0.25, out: 0.3 }; // the dark eave
const RUN = 3.8; // of the tiles, in from the wall
const PARAPET = 0.12; // the pale line on top of the brick parapets
const RECESS_TOP = 4.2, CANOPY = { y0: 4.05, y1: 4.3, deep: 1.9 };
const FLOORS = [4.6, 9.2, 13.8]; // the balconies
const FRONT = { below: 1.3, above: 0.5, thick: 0.2, rail: 1.1 }; // their fronts, from the floor
const SOFFIT = FLOORS[0] - FRONT.below;

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right: from east to west along a north face.
const NORTH_LINE = [[-35.35, -452.84], [-28.16, -452.87], [-28.46, -493.27], [-36.72, -493.22]];
const CORNER_LINE = [[-36.72, -493.22], [-36.74, -508.56], [-40.95, -509.61], [-45.3, -510.1], [-46.39, -510.11], [-46.38, -509.6]];
const WEST = { south: [-58.61, -509.52], north: [-45.0, -509.61], back: -499.0, meets: -46.38 }; // the west tower
const RECESS = [[-61.27, -509.5], [-61.24, -506.03], [-58.59, -506.05], [-58.61, -509.52]]; // the west entrance
const DOCK_LINE = [WEST.south, [-66.37, -509.48], [-66.35, -507.13], [-78.57, -507.06], [-78.45, -489.72], [-66.22, -489.77]];
const WING_END = -503.1; // the south wing's west end, over the dock's roof (from photo 4)
const SOUTH_LINE = [[-58.59, WING_END], [-66.32, WING_END], [-66.02, -462.45], [-62.34, -462.45]];
const BLOCK_NORTH = -55.17;
const BLOCK_LINE = [[-62.34, -462.45], [-62.34, -461.44], [-62.59, -461.44], [-62.27, -452.67], [BLOCK_NORTH, -452.71], [BLOCK_NORTH, -462.45]];
const EAST_LINE = [[-57.16, -452.71], [-57.13, -436.38], [-35.23, -436.42], [-35.35, -452.84]]; // the east tower
const LOW_LINE = [EAST_LINE[2], [-30.5, -436.43], [-30.57, -444.94], [-35.3, -446.06]];
const STONE_WALL = [[-58.89, -446.61], [-57.14, -439.86]]; // the slanted wall beside the balconies
const COURT = [[-55.19, -452.71], [-55.14, -446.63]]; // the back of the south entrance
const PLANT = { x0: -51, x1: -36, z0: -484, z1: -467, top: 21.8 };

// The balcony fronts carry the slanted wall's direction on into a shallow curve
const ARC = (() => {
  const from = [-59.0, -452.7], to = STONE_WALL[0], pieces = 8, bulge = 0.42;
  return Array.from({ length: pieces + 1 }, (_, i) => {
    const t = i / pieces;
    return [from[0] + (to[0] - from[0]) * t - 4 * bulge * t * (1 - t), from[1] + (to[1] - from[1]) * t];
  });
})();
const BALCONY = [...ARC, COURT[1], COURT[0]];

// The whole main roof, and the low one over the dock
const MAIN = [
  NORTH_LINE[1], NORTH_LINE[2], ...CORNER_LINE, WEST.south, ...SOUTH_LINE, ...BLOCK_LINE.slice(1, 4),
  EAST_LINE[0], EAST_LINE[1], EAST_LINE[2], EAST_LINE[3],
];
const DOCK = [...DOCK_LINE, SOUTH_LINE[1], SOUTH_LINE[0]];

// ---------- flush bands: [bottom, top, layer] ----------
const BASE = [GROUND, 0.7, STONE];
const LEVELS = [3.2, 5.5, 7.8, 10.1, 12.4, 14.7, 17.0, 19.3], COURSE = 0.2;
const COURSES = LEVELS.map((y) => [y, y + COURSE, STONE]);

// ---------- helpers ----------
const span = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// One wall, left to right as seen from outside. f: its own axes (x along it, z out
// of it); at: meters from its left end to a coordinate on the plan
function side(b, from, to) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1;
  return { f, length: span(from, to), at: (v) => Math.abs(v - from[axis]) };
}

// A line of points moved into the building by d (out of it when negative), corners mitred
function offset(points, d, closed = false) {
  const n = points.length;
  const inward = (i) => {
    const p = points[(i + n) % n], q = points[(i + 1) % n], length = span(p, q);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? inward((i - 1 + n) % n) : after;
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

const patch = (s0, s1, y0, y1, layer = STONE) => ({ s0: Math.min(s0, s1), s1: Math.max(s0, s1), y0, y1, layer });
const dividers = (a, c, n) => Array.from({ length: n - 1 }, (_, i) => a + ((c - a) * (i + 1)) / n);
// An opening between s0 and s1. across, up: how many panes each way
const opening = (s0, s1, y0, y1, { across = 2, up = 1, ...more } = {}) => ({
  s0, s1, y0, y1, depth: 0.15, fill: GLASS, trim: BAR, posts: dividers(s0, s1, across), rails: dividers(y0, y1, up), ...more,
});
const windowAt = (s, y, w = 1.6, h = 2.0, more) => opening(s - w / 2, s + w / 2, y - h / 2, y + h / 2, more);
const doorAt = (s, w = 0.95, h = 2.15, fill = 'door') => opening(s - w / 2, s + w / 2, GROUND, h, { across: 1, fill, trim: fill });

// The part of a wall from s0 to s1 and y0 to y1, with flush bands and patches
// (later ones on top) and square openings set back into it
function panel({ f, length }, y0, y1, { s0: start = 0, s1: end = length, layer = BRICK, bands = [], patches = [], openings = [] } = {}) {
  const rect = (color, s0, s1, low, high, t = 0) => f.quad(color, [s0, low, t], [s1, low, t], [s1, high, t], [s0, high, t], [0, 0, 1]);
  const holes = openings.filter((o) => o.s0 > start - 1e-3 && o.s1 < end + 1e-3 && o.y0 > y0 - 1e-3 && o.y1 < y1 + 1e-3);
  const levels = [y0, y1, ...bands.flatMap(([low, high]) => [low, high]), ...[...holes, ...patches].flatMap((o) => [o.y0, o.y1])]
    .filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const here = (o) => y > o.y0 && y < o.y1, open = holes.filter(here), near = patches.filter(here);
    const plain = bands.find(([a, c]) => y > a && y < c)?.[2] ?? layer;
    const cuts = [start, end, ...[...open, ...near].flatMap((o) => [o.s0, o.s1])].filter((s) => s >= start && s <= end).sort((p, q) => p - q);
    let from = start, color = null; // the stretch being gathered
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k] - cuts[k - 1] < 1e-4) continue;
      const s = (cuts[k - 1] + cuts[k]) / 2, within = (o) => s > o.s0 && s < o.s1;
      const next = open.some(within) ? null : near.filter(within).at(-1)?.layer ?? plain;
      if (next === color) continue;
      if (color) rect(color, from, cuts[k - 1], low, high);
      [from, color] = [cuts[k - 1], next];
    }
    if (color) rect(color, from, end, low, high);
  }

  for (const { s0, s1, y0: low, y1: high, depth, fill, trim, posts, rails, reveal = layer } of holes) {
    const t = -depth, edge = 0.06, half = 0.03;
    f.quad(reveal, [s0, low, 0], [s0, low, t], [s0, high, t], [s0, high, 0], [1, 0, 0]);
    f.quad(reveal, [s1, low, 0], [s1, low, t], [s1, high, t], [s1, high, 0], [-1, 0, 0]);
    f.quad(reveal, [s0, high, 0], [s1, high, 0], [s1, high, t], [s0, high, t], [0, -1, 0]);
    if (low > 0) f.quad(reveal, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
    rect(fill, s0, s1, low, high, t);
    if (trim === fill) continue;
    rect(trim, s0, s0 + edge, low, high, t + 0.03);
    rect(trim, s1 - edge, s1, low, high, t + 0.03);
    rect(trim, s0 + edge, s1 - edge, low, low + edge, t + 0.03);
    rect(trim, s0 + edge, s1 - edge, high - edge, high, t + 0.03);
    for (const s of posts) rect(trim, s - half, s + half, low + edge, high - edge, t + 0.03);
    for (const y of rails) rect(trim, s0 + edge, s1 - edge, y - half, y + half, t + 0.02);
  }
}

// A plain upright strip from p to q
function strip(b, layer, p, q, y0, y1) {
  const length = span(p, q);
  if (length < 1e-6) return;
  b.quad(layer, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [-(q[1] - p[1]) / length, 0, (q[0] - p[0]) / length]);
}

// The top edge of a part along `line`: a coping or gutter from y0 to y1 standing
// `out` proud with its underside, its level top `back` deep, and the inner face
// down to the roof
function rim(b, line, y0, y1, floor, { out = 0.04, back = 0.3, layer = STONE, backLayer = BRICK, closed = false } = {}) {
  const outer = offset(line, -out, closed), inner = offset(line, back, closed);
  const edge = sides(outer, closed), behind = sides(inner, closed);
  const level = (p, q, r, s, y, up) => b.quad(layer, ...[p, q, r, s].map(([x, z]) => [x, y, z]), [0, up, 0]);
  sides(line, closed).forEach(([p, q], i) => {
    const [op, oq] = edge[i], [ip, iq] = behind[i];
    strip(b, layer, op, oq, y0, y1);
    if (out > 0) level(p, q, oq, op, y0, -1);
    level(op, oq, iq, ip, y1, 1);
    strip(b, backLayer, iq, ip, floor, y1);
  });
  if (closed) return;
  strip(b, layer, line[0], outer[0], y0, y1);
  strip(b, layer, outer.at(-1), line.at(-1), y0, y1);
}

// ---------- the two wings ----------
const ROWS = [3.0, 7.6, 12.3], TOP_ROW = 16.9; // middles of the windows
const WING_TOP = EAVE - GUTTER.tall;
const WING_BANDS = [BASE, [TOP_STORY, 20, STONE]];

// Windows in every row over the given middles, each with a sill, and a stone
// line over every pair
function bays(middles) {
  const openings = [...ROWS.flatMap((y) => middles.map((s) => windowAt(s, y))), ...middles.map((s) => windowAt(s, TOP_ROW, 1.6, 2.0, { reveal: STONE }))];
  const patches = ROWS.flatMap((y) => middles.flatMap((s, i) => [
    patch(s - 0.9, s + 0.9, y - 1.18, y - 1.0),
    ...(i % 2 ? [] : [patch(s - 1.1, (middles[i + 1] ?? s) + 1.1, y + 1.0, y + 1.2)]),
  ]));
  return { openings, patches };
}
const every = (n, first, step = 3.2) => Array.from({ length: n }, (_, i) => first + step * i);

function downspout({ f }, s, y0 = 0, y1 = WING_TOP) {
  f.box(BAR, s - 0.05, s + 0.05, y0, y1, 0, 0.1, { skip: 'back top' });
}

// The short end of a wing: stone lines that stop before the street corner, and
// small windows in the top story. fromCorner: that corner is the wall's left end
function wingEnd(wall, y0, { fromCorner = false, windows = true } = {}) {
  const s = (d) => (fromCorner ? d : wall.length - d);
  panel(wall, y0, WING_TOP, {
    bands: WING_BANDS,
    patches: LEVELS.filter((y) => y < 14).map((y) => patch(s(0.8), s(wall.length), y, y + COURSE)),
    openings: windows ? [1.8, 5.5].map((d) => windowAt(s(d), TOP_ROW, 1.2, 2.0, { reveal: STONE })) : [],
  });
}

const gutter = (b, line, eave) => rim(b, line, eave - GUTTER.tall, eave, ROOF, { out: GUTTER.out, layer: BAR, backLayer: BAR });

// One tile slope from the eave c0-c1 up to a crest over e0-e1. hips: how far in from
// each end the crest starts, with tiles sloping up to it; 0 = an upright brick end.
// Behind the crest a brick wall drops to the flat roof
function tiles(b, { c0, c1, e0, e1, hips, eave, top }) {
  const eaves = span(c0, c1), d = [(c1[0] - c0[0]) / eaves, (c1[1] - c0[1]) / eaves];
  const run = span(c0, e0), inward = [(e0[0] - c0[0]) / run, (e0[1] - c0[1]) / run], rise = top - eave, slope = Math.hypot(run, rise);
  const crest = span(e0, e1), r0 = between(e0, e1, hips[0] / crest), r1 = between(e0, e1, 1 - hips[1] / crest);
  const along = (p) => (p[0] - c0[0]) * d[0] + (p[1] - c0[1]) * d[1];
  const tile = (p, y, u, v) => [p[0], y, p[1], u, v];
  b.quad('roof', tile(c0, eave, 0, 0), tile(c1, eave, eaves, 0), tile(r1, top, along(r1), slope), tile(r0, top, along(r0), slope), [-inward[0], 1, -inward[1]]);
  for (const [c, e, r, hip, way] of [[c0, e0, r0, hips[0], -1], [c1, e1, r1, hips[1], 1]]) {
    if (hip) b.tri('roof', tile(c, eave, 0, 0), tile(e, eave, span(c, e), 0), tile(r, top, span(c, e), Math.hypot(hip, rise)), [way * d[0], 1, way * d[1]]);
    else { // from the wall's line inward; over the gutter only the sliver under the tiles
      const w = [c[0] + inward[0] * GUTTER.out, c[1] + inward[1] * GUTTER.out], y = eave + (rise * GUTTER.out) / run, n = [way * d[0], 0, way * d[1]];
      b.quad(BRICK, [w[0], ROOF, w[1]], [e[0], ROOF, e[1]], [e[0], top, e[1]], [w[0], y, w[1]], n);
      b.tri(BRICK, [c[0], eave, c[1]], [w[0], eave, w[1]], [w[0], y, w[1]], n);
    }
  }
  const back = [[e0, ROOF], [e1, ROOF], [e1, eave], [r1, top], [r0, top], [e0, eave]].map(([p, y]) => [p[0], y, p[1]]);
  for (let i = 1; i < back.length - 1; i++) b.tri(BRICK, back[0], back[i], back[i + 1], [inward[0], 0, inward[1]]);
}

// Tiles along the long side of a wing (line[1] to line[2]), hipped at both ends.
// way: +1 when the wing's inside lies toward +x
function wingTiles(b, line, way) {
  const [, c0, c1] = offset(line, -GUTTER.out), run = RUN + GUTTER.out;
  tiles(b, { c0, c1, e0: [c0[0] + way * run, c0[1]], e1: [c1[0] + way * run, c1[1]], hips: [run, run], eave: EAVE, top: CREST });
}

function northWing(b) {
  const [a, c, d, e] = NORTH_LINE, street = side(b, c, d), first = street.at(-455.3);
  panel(street, GROUND, WING_TOP, { bands: WING_BANDS, ...bays(every(12, first)) });
  for (const s of [0.35, ...every(5, first + 4.8, 6.4), street.length - 0.35]) downspout(street, s);
  wingEnd(side(b, a, c), GROUND);
  wingEnd(side(b, d, e), GROUND, { fromCorner: true });
  gutter(b, NORTH_LINE, EAVE);
  wingTiles(b, NORTH_LINE, -1);
}

function southWing(b) {
  const [a, c, d, e] = SOUTH_LINE, street = side(b, c, d), dock = street.at(DOCK_LINE.at(-1)[1]), split = DOCK_ROOF - TUCK;
  // Four bays stand over the dock's roof, eight reach the ground
  const wall = { bands: WING_BANDS, ...bays(every(12, 2.0)) };
  panel(street, GROUND, split, { ...wall, s0: dock });
  panel(street, split, WING_TOP, wall);
  for (const s of [0.35, ...every(5, 6.8, 6.4), street.length - 0.35]) downspout(street, s, s < dock ? DOCK_ROOF : 0);
  const west = side(b, a, c);
  wingEnd(west, split);
  downspout(west, west.length - 4.0, DOCK_ROOF);
  wingEnd(side(b, d, e), GROUND, { fromCorner: true, windows: false });
  gutter(b, SOUTH_LINE, EAVE);
  wingTiles(b, SOUTH_LINE, 1);
}

// ---------- the northwest corner ----------
function northwestCorner(b) {
  const top = CORNER_EAVE - GUTTER.tall, [north, facet, next, ...rest] = sides(CORNER_LINE).map(([p, q]) => side(b, p, q));
  const post = 0.08, tall = 1.1; // the dark corner post, and half the windows' height
  const end = north.length, { openings, patches } = bays([2.4, 5.6, 8.8]);
  const corner = (s0, s1, across) => ROWS.map((y) => opening(s0, s1, y - tall, y + tall, { across, reveal: STONE }));
  const posts = (s0, s1) => ROWS.map((y) => patch(s0, s1, y - tall, y + tall, BAR));
  panel(north, GROUND, top, {
    bands: WING_BANDS,
    patches: [...patches, patch(end - 4.0, end, GROUND, top), ...posts(end - post, end)],
    openings: [...openings, ...corner(end - 1.7, end - post, 1)],
  });
  const brick = (s0, s1) => ROWS.map((y) => patch(s0, s1, y - tall, y + tall, BRICK)); // beside the big windows
  panel(facet, GROUND, top, { layer: STONE, patches: [...posts(0, post), ...brick(3.3, facet.length)], openings: corner(post, 3.3, 2) });
  panel(next, GROUND, top, { layer: STONE, patches: brick(0, 1.6) });
  for (const wall of rest) panel(wall, GROUND, top, { layer: STONE });

  gutter(b, CORNER_LINE, CORNER_EAVE);
  const [c0, c1, c2] = offset(CORNER_LINE, -GUTTER.out), run = RUN + GUTTER.out, x = c0[0] - run;
  tiles(b, { c0, c1, e0: [x, c0[1]], e1: between(c1, c2, (c1[0] - x) / (c1[0] - c2[0])), hips: [0, run], eave: CORNER_EAVE, top: CORNER_CREST });
}

// ---------- the west tower and the low dock wing ----------
function westTower(b) {
  const { south, north, back, meets } = WEST, southBack = [-58.59, back], northBack = [north[0], back], over = ROOF - TUCK;
  const west = side(b, north, south), front = west.at(meets);
  panel(west, GROUND, WEST_TOP, { s0: front, bands: COURSES, openings: [-48.2, -50.2].map((x) => windowAt(west.at(x), 6.75, 1.0, 2.0)) });
  panel(west, over, WEST_TOP, { s1: front, bands: COURSES }); // over the corner's roof
  // The south side: in the entrance recess, over the dock's roof, over the wing's
  const court = side(b, south, southBack), recess = court.at(RECESS[2][1]), wing = court.at(WING_END);
  panel(court, GROUND, WEST_TOP, { s1: recess, bands: COURSES, openings: [doorAt(court.at(-507.32))] }); // entrance 819
  panel(court, DOCK_ROOF - TUCK, WEST_TOP, { s0: recess, s1: wing, bands: COURSES });
  panel(court, over, WEST_TOP, { s0: wing, bands: COURSES });
  panel(side(b, southBack, northBack), over, WEST_TOP, { bands: COURSES });
  panel(side(b, northBack, north), over, WEST_TOP, { bands: COURSES });
  b.flat(FLAT, [south, southBack, northBack, north], WEST_TOP);
}

function dock(b) {
  const top = DOCK_TOP - DOCK_COPING, bands = [COURSES[0]];
  const [front, step, west, south, east] = sides(DOCK_LINE).map(([p, q]) => side(b, p, q));
  // The west front, open at the entrance recess
  const mouth = front.at(RECESS[0][0]);
  panel(front, RECESS_TOP, top, { s1: mouth });
  panel(front, GROUND, top, { s0: mouth, bands });
  panel(side(b, RECESS[2], RECESS[1]), GROUND, RECESS_TOP, { bands });
  panel(side(b, RECESS[1], RECESS[0]), GROUND, RECESS_TOP, { bands });
  b.flat('castStone', RECESS, RECESS_TOP, -1);

  panel(step, GROUND, top, { bands });
  const rollUp = (x0, x1) => opening(west.at(x1), west.at(x0), GROUND, 4.0, { across: 1, up: 14, depth: 0.3, fill: 'charcoal', trim: 'darkStone' });
  panel(west, GROUND, top, { bands, openings: [rollUp(-75.8, -72.6), rollUp(-70.8, -68.0)] });
  const slot = (s) => opening(s - 0.275, s + 0.275, 0.5, 4.2, { across: 1, up: 16, depth: 0.2, fill: 'charcoal', trim: 'darkStone' });
  panel(south, GROUND, top, { bands, openings: [1.5, 2.9, 4.3].map(slot) });
  panel(east, GROUND, top, { bands });
  rim(b, DOCK_LINE, top, DOCK_TOP, DOCK_ROOF, { out: 0.05 });
  b.flat(FLAT, DOCK, DOCK_ROOF);
}

// ---------- the east tower, its glass bay and the limestone wing ----------
const PANES = 7; // rows of glass over the canopy
const BAY = { y0: CANOPY.y1, y1: 18.0, stone: 18.5, jamb: 0.5, edge: 0.1 };

function eastTower(b) {
  const top = EAST_TOP - PARAPET, bands = [BASE, ...COURSES], over = ROOF - TUCK;
  const [south, east, north, west] = sides(EAST_LINE, true).map(([p, q]) => side(b, p, q));
  // The stair bay, and the brick over the limestone wall and the balconies
  const stair = south.at(STONE_WALL[1][1]), door = south.at(-438.64); // entrance 1344
  panel(south, GROUND, top, { s0: stair, bands, openings: [doorAt(door, 0.95, 2.2, 'redStone'), ...[4.4, 9.0, 13.6].map((y) => windowAt(door, y, 1.0, 2.0, { across: 1 }))] });
  panel(south, LIMESTONE_TOP - TUCK, top, { s1: stair, bands });
  panel(east, GROUND, top, { bands });
  panel(west, over, top, { bands });

  // North: two windows over the limestone wing, then the glass bay in its limestone frame
  const start = north.at(LOW_LINE[3][1]), end = north.length, g0 = start + BAY.jamb, g1 = end - BAY.edge;
  panel(north, LOW_ROOF - TUCK, top, { s1: start, bands, openings: [-439.8, -443.4].map((z) => windowAt(north.at(z), 15.95, 1.7, 1.7)) });
  const doors = [-448.2, -449.99, -451.73].map(north.at), half = 0.87; // entrances 1347, 1345, 1346
  panel(north, GROUND, top, { s0: start, bands, patches: [patch(start, end, GROUND, BAY.stone)], openings: [
    opening(g0, g1, GROUND, CANOPY.y0, { posts: [...doors, doors[0] - half, ...dividers(doors[0], doors[2], 4).filter((_, i) => i !== 1), doors[2] + half], rails: [2.6], reveal: STONE }),
    opening(g0, g1, BAY.y0, BAY.y1, { across: 3, reveal: STONE }),
  ] });
  const { f } = north;
  for (const y of dividers(BAY.y0, BAY.y1, PANES)) f.box(BAR, g0, g1, y - 0.09, y + 0.09, -0.15, 0.3, { skip: 'back', bottom: true });
  f.box(BAR, start, end, CANOPY.y0, CANOPY.y1, 0, CANOPY.deep, { skip: 'back right', bottom: true });
  const middle = (g0 + g1) / 2;
  f.sign('1050', [middle - 0.5, -0.12], [middle + 0.5, -0.12], 4.75, 5.45, '#F2EEE6', true, 'sans');
  rim(b, EAST_LINE, top, EAST_TOP, ROOF, { layer: 'castStone', closed: true });
}

function limestoneWing(b) {
  const top = LOW_TOP - 0.2, [east, north, slant] = sides(LOW_LINE).map(([p, q]) => side(b, p, q));
  const rows = [3.2, 7.6], post = 0.06, end = north.length;
  const row = (list) => rows.flatMap(list);
  panel(east, GROUND, top, { layer: STONE });
  panel(north, GROUND, top, {
    layer: STONE,
    patches: row((y) => [patch(4.42, 6.27, y - 1, y + 1, BRICK), patch(end - post, end, y - 1, y + 1, BAR)]),
    openings: row((y) => [opening(2.7, 4.42, y - 1, y + 1), opening(6.27, end - post, y - 1, y + 1)]),
  });
  panel(slant, GROUND, top, {
    layer: STONE,
    patches: rows.map((y) => patch(0, post, y - 1, y + 1, BAR)),
    openings: rows.map((y) => opening(post, 1.7, y - 1, y + 1, { across: 1 })),
  });
  rim(b, LOW_LINE, top, LOW_TOP, LOW_ROOF, { backLayer: STONE });
  b.flat(FLAT, LOW_LINE, LOW_ROOF);
}

// ---------- the south entrance ----------
function southEntrance(b) {
  const wall = side(b, ...STONE_WALL), court = side(b, ...COURT), soffit = LIMESTONE_TOP - 2.1;
  const glass = (y0, y1) => opening(0.12, 2.2, y0, y1);
  panel(wall, GROUND, LIMESTONE_TOP, { layer: STONE, openings: [glass(GROUND, 3.1), ...FLOORS.map((y) => glass(y + 0.4, y + 2.8))] });
  panel(side(b, COURT[1], STONE_WALL[0]), GROUND, soffit, { layer: STONE });
  // Entrances 1342, 1341 and 1343, drawn on the back wall
  const doors = [-452.01, -450.37, -448.62].map(court.at);
  panel(court, GROUND, soffit, { layer: STONE, openings: [
    opening(0.1, court.length - 0.12, GROUND, 3.1, { posts: [...doors, ...dividers(doors[0], doors[2], 4).filter((_, i) => i !== 1), doors[2] + 0.87], rails: [2.4] }),
  ] });

  for (const y of FLOORS) {
    b.flat('castStone', BALCONY, y - FRONT.below, -1);
    b.flat('castStone', BALCONY, y);
    rim(b, ARC, y - FRONT.below, y + FRONT.above, y, { out: 0, back: FRONT.thick, backLayer: STONE });
    // Three rails on posts, over the middle of the front
    const line = offset(ARC, FRONT.thick / 2);
    sides(line).forEach(([p, q], i) => {
      const { f, length } = side(b, p, q);
      for (const h of [0.7, 0.9, FRONT.rail]) f.box(BAR, 0, length, y + h - 0.04, y + h, -0.02, 0.02, { skip: 'left right', bottom: true });
      if (i % 2) f.box(BAR, -0.02, 0.02, y + FRONT.above, y + FRONT.rail - 0.04, -0.015, 0.015, { skip: 'top' });
    });
  }
  // The top: a deep limestone front, and a ledge back to the tower's brick
  b.flat('castStone', BALCONY, soffit, -1);
  for (const [p, q] of sides(ARC)) strip(b, STONE, p, q, soffit, LIMESTONE_TOP);
  b.flat(STONE, [...ARC, STONE_WALL[1], EAST_LINE[0]], LIMESTONE_TOP);
}

// ---------- the brick block beside the balconies ----------
// Pale diagonal lines both ways over brick
function lattice(f, s0, s1, y0, y1) {
  const tall = y1 - y0, half = 0.04;
  for (let c = s0 - tall; c < s1; c += tall / 3) {
    const a = Math.max(s0 + half, c), e = Math.min(s1 - half, c + tall);
    if (e - a < 0.1) continue;
    for (const [flip, z] of [[false, 0.015], [true, 0.025]]) {
      const p = (s, shift) => [flip ? s0 + s1 - s - shift : s + shift, y0 + s - c, z];
      f.quad('tanStucco', p(a, -half), p(a, half), p(e, half), p(e, -half), [0, 0, 1]);
    }
  }
}

function brickBlock(b) {
  const top = BLOCK_TOP - PARAPET, bands = [BASE, ...COURSES], over = ROOF - TUCK;
  const [jog, step, south, east, north, west] = sides(BLOCK_LINE, true).map(([p, q]) => side(b, p, q));
  panel(jog, GROUND, top, { bands });
  panel(step, GROUND, top, { bands });
  const s0 = 0.5, s1 = 6.2;
  const glass = [[0.7, 3.1], [5.3, 7.7], [9.9, 12.3], [14.5, 16.9]], brick = [[3.1, 5.3], [7.7, 9.9], [12.3, 14.5]];
  panel(south, GROUND, top, { bands, patches: brick.map(([y0, y1]) => patch(s0, s1, y0, y1, BRICK)), openings: glass.map(([y0, y1]) => opening(s0, s1, y0, y1, { across: 6 })) });
  for (const [y0, y1] of brick) lattice(south.f, s0, s1, y0, y1);
  // Beside the balconies; the part against the tower shows only below their top
  const tower = east.at(EAST_LINE[0][0]);
  panel(east, GROUND, top, { s1: tower, bands });
  panel(east, GROUND, LIMESTONE_TOP, { s0: tower, bands });
  panel(north, over, top, { bands });
  panel(west, over, top, { bands });
  rim(b, BLOCK_LINE, top, BLOCK_TOP, ROOF, { layer: 'castStone', closed: true });
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Irani Hall, ${name}`, from, to, 0, kind);
  return [
    go('under the south balconies', [-60.8, -449.7], [-56.2, -449.7]),
    go('south doors', [-56.2, -449.7], [-54.0, -449.7], 'blocked'),
    go('west entrance recess', [-59.9, -511.0], [-59.9, -507.0]),
    go('west recess, back wall', [-59.9, -507.0], [-59.9, -505.0], 'blocked'),
    go('north entrance recess', [-29.5, -449.0], [-34.2, -449.0]),
    go('north doors', [-34.2, -449.99], [-36.4, -449.99], 'blocked'),
  ];
}

export function buildIraniHall({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  northWing(b);
  southWing(b);
  northwestCorner(b);
  westTower(b);
  dock(b);
  eastTower(b);
  limestoneWing(b);
  southEntrance(b);
  brickBlock(b);
  b.flat(FLAT, MAIN, ROOF);
  b.box('offWhite', PLANT.x0, PLANT.x1, ROOF, PLANT.top, PLANT.z0, PLANT.z1);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const covered = [
    { ring: scene(BALCONY), height: SOFFIT },
    { ring: scene(rectangle(EAST_LINE[3][0], EAST_LINE[3][0] + CANOPY.deep, EAST_LINE[3][1], LOW_LINE[3][1])), height: CANOPY.y0 },
    { ring: scene(RECESS), height: RECESS_TOP },
  ];
  const footprint = record.polygons.flat();
  return {
    height: WEST_TOP,
    collision: footprint, // USC's footprint is the outer wall line, with its three entrance recesses open
    // First the solid ground plan, so no surveyed tree stands inside it
    roofs: [
      ...footprint.map((ring) => ({ height: 0.1, ring })),
      ...footprint.map((ring) => ({ height: WEST_TOP, ring })),
      { height: LIMESTONE_TOP, ring: scene(BALCONY) },
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
  };
}
