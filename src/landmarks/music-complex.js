// The Music Complex (USC code TMC): a two-story block with a tile hip roof, a
// low flat-roofed middle and a small hip-roofed pavilion, joined along the
// north by an open gallery on timber posts. In front of the gallery the ground
// drops to a garden court; a footbridge crosses it to the entrance.
//   * measured: the plan (USC's footprint), the doors' places (USC's entrance
//     points), the roof heights (LiDAR);
//   * read off photographs (reference/building-photos/usc-TMC, usc-JWS 1 and 3,
//     usc-RHM 5): gallery, posts, ribbon windows, sign, bridge, window boxes,
//     balcony, outside stair, the pavilion's bands.
// Guesses:
//   * level 1 at the height of the street (it looks about 0.8 m higher) and the
//     court 3.2 m down; the court's outline, above all in the northwest;
//   * both garden stairs' width and foot, the garden wall's doors and windows,
//     the planters;
//   * the arched tops of the two middle window boxes on the south;
//   * the west wall south of the outside stair (plain brick), the wall behind
//     the west gallery, the link's south side, the level 2 wall round the
//     outside stair's upper door, the flat roofs;
//   * the outside stair's run lengths. It is solid below here, open in life;
//   * window sills behind the gallery's parapet, and all colors (by eye).
// Left out: lamps, benches, trees, handrails, bolts, the box on the penthouse.
// Every door is shut. src/interiors uses the doors: the floor in front of each
// stays at y 0 and clear.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { openingOutline, wall } from './kit-walls.js';
import { boxSolid, passage, ringSolid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'marksBrick', CREAM = 'limestone', TIMBER = 'timberBrown', FRAME = 'darkFrame', GLASS = 'glassLight';
const CONCRETE = 'castStone', FLOOR = 'paving', FLAT = 'gravel', LETTERS = '#0E0C0B';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const PAVED = 0.012; // paving at street level, just above the ground
const GARDEN = -3.2, DECK = 0.45; // the court's floor; the gallery's and bridge's thickness
const SOFFIT = 3.95, LEVEL_2 = 4.4, PARAPET = 5.2;
const BAND_TOP = 5.65, EAVE = 8.2, APEX = 11.2, WALL_TOP = EAVE - 0.18; // the walls end inside the closed eave
const RAIL = 1.05; // parapets along the gallery, the bridge and the court
const PAVILION_EAVE = 3.4, PAVILION_RIDGE = 5.6, PENTHOUSE_TOP = 8.6;

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const SOUTH = 186.55, NORTH = 202.4, FRONT = 204.5; // south wall, level 1's north wall, the gallery's outer face
const WEST = -173.42, WEST_WALL = -170.36, SEAM = -155.11, EAST = -139.74, PAVILION_WEST = -136.87;
const RECESS = { x0: 201.3, x1: NORTH, z0: -159.87, z1: SEAM }; // the entrance
const WEST_END = 192.8; // the west gallery's south end
const BUMP = { x: 185.03, z0: -152.1, z1: -142.67 };
const LINK = { x0: 187.27, x1: 201.74, z0: EAST, z1: PAVILION_WEST };
const PAVILION = { x0: 186.6, x1: 202.55, z0: PAVILION_WEST, z1: -124.47 };
const HIGH_EAVES = { x0: 186.2, x1: 204.8, z0: -173.7, z1: -154.8 };
const TAIL = { x0: HIGH_EAVES.x0, x1: 193, z0: HIGH_EAVES.z1, z1: -151.8, slope: 0.325 }; // the high roof runs on down here
const PENTHOUSE = { x0: 193, x1: 198, z0: -154.8, z1: -151.8 };
const PAVILION_EAVES = { x0: 186.2, x1: 202.95, z0: -137.27, z1: -124.07 };

const HIGH_RING = [[NORTH, WEST_WALL], [NORTH, RECESS.z0], [RECESS.x0, RECESS.z0], [RECESS.x0, SEAM], [SOUTH, SEAM], [SOUTH, WEST], [WEST_END, WEST], [WEST_END, WEST_WALL]];
const MIDDLE_RING = [[NORTH, SEAM], [NORTH, EAST], [SOUTH, EAST], [SOUTH, BUMP.z1], [BUMP.x, BUMP.z1], [BUMP.x, BUMP.z0], [SOUTH, BUMP.z0], [SOUTH, SEAM]];
// What hangs over the galleries and the entrance
const HIGH_OVER = [[FRONT, SEAM], [FRONT, WEST], [WEST_END, WEST], [WEST_END, WEST_WALL], [NORTH, WEST_WALL], [NORTH, RECESS.z0], [RECESS.x0, RECESS.z0], [RECESS.x0, SEAM]];

// The gallery's posts, 6.2 m apart; they go down to the garden
const POST = { x0: 204.125, x1: 204.475, half: 0.175 };
const POSTS = [-173.2, -167.3, -161.2, -155.0, -148.75, -142.5];

const COURT = { west: -175.2, north: 211.5, far: 217, east: -140.6 };
const CUT = [[NORTH, -173.4], [FRONT, -173.4], [FRONT, COURT.west], [COURT.north, COURT.west], [COURT.north, -160.1], [COURT.far, -160.1], [COURT.far, COURT.east], [NORTH, COURT.east]];
const BRIDGE = { z0: -160.1, z1: -156.4, wall: 0.2 };
const WEST_STAIR = { x0: 206.4, x1: 209.2, high: COURT.west, low: -169.2, steps: 20 };
const EAST_STAIR = { x0: 204.6, x1: 206.2, high: COURT.east, low: -146.6, steps: 20 };
const PLANTERS = [[207.2, 209.6, -166.6, -162.8], [209.4, 214.2, -153.6, -149.8], [209.2, 213.2, -146.2, -143]];
const HEDGE_TOP = GARDEN + 0.95;

// The outside stair at the west end: up northward, a landing, back up southward
const STAIR = {
  x0: 195.3, x1: 202.3, z0: -178.2, z1: -173.45, wall: 0.2, mid: 2.3, middle: [-176, -175.6],
  first: { low: 196.9, high: 200.8, steps: 14 }, second: { low: 200.8, high: 197.1, steps: 13 },
};
const BALCONY = { x0: 185.2, x1: SOUTH, z0: -159, z1: -155, wall: 0.15 };
const SOUTH_DOOR = -157;

// Doors and windows by their middles' z
const GALLERY_DOORS = [-168.5, -166.1, -163.7, -162.3, -152.6, -150.2, -147.8, -145.5, -140.5];
const GALLERY_WINDOWS = [-167.3, -164.9, -160.9, -154.1, -151.4, -149.0, -144.3, -143.0, -141.7];
const GARDEN_DOORS = [-168.5, -157.5, -147.5];
const GARDEN_WINDOWS = [-171.4, -166.6, -165, -163.4, -161.8, -160.2, -155.2, -153.6, -152, -150.4, -144.5, -142.9];
const WINDOW_BOXES = [-169.3, -166.4, -163.5, -160.5];

// ---------- helpers ----------
const span = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const sides = (points) => points.slice(1).map((p, i) => [points[i], p]);
const box = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// A plain upright wall from p to q ([x, z]), its outside on the right of p -> q
function strip(b, layer, p, q, y0, y1) {
  const length = span(p, q);
  b.quad(layer, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [-(q[1] - p[1]) / length, 0, (q[0] - p[0]) / length]);
}

// An open line of points moved in by d, corners mitred
function inset(points, d) {
  const inward = (i) => {
    const [p, q] = [points[i], points[i + 1]], length = span(p, q);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(Math.min(i, points.length - 2)), before = inward(Math.max(i - 1, 0));
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// A free-standing wall along x or z, between c0 and c1 the other way. line: its
// top as [[along, y], ...]; cap: a dark rail as its uppermost 10 cm, or null.
// Draws it and returns its solids (a sloping top in steps of about a meter).
function parapet(b, axis, [c0, c1], line, base, { layer = CREAM, cap = TIMBER, y0 = -Infinity } = {}) {
  const at = (s, c, y) => (axis === 'z' ? [c, y, s] : [s, y, c]);
  const thick = cap ? 0.1 : 0, lip = cap ? 0.02 : 0, solids = [];
  for (const [[s0, t0], [s1, t1]] of sides(line)) {
    for (const [c, way] of [[c0, -1], [c1, 1]]) {
      const n = at(0, way, 0), out = c + way * lip;
      b.quad(layer, at(s0, c, base), at(s1, c, base), at(s1, c, t1 - thick), at(s0, c, t0 - thick), n);
      if (cap) b.quad(cap, at(s0, out, t0 - thick), at(s1, out, t1 - thick), at(s1, out, t1), at(s0, out, t0), n);
    }
    const level = (down) => [at(s0, c0 - lip, t0 - down), at(s1, c0 - lip, t1 - down), at(s1, c1 + lip, t1 - down), at(s0, c1 + lip, t0 - down)];
    b.quad(cap ?? layer, ...level(0), at(t0 - t1, 0, s1 - s0));
    if (cap) b.quad(cap, ...level(thick), at(t1 - t0, 0, s0 - s1));
    const n = Math.abs(t1 - t0) < 0.01 ? 1 : Math.ceil(s1 - s0);
    for (let i = 0; i < n; i++) {
      const [a, e] = [i / n, (i + 1) / n], top = Math.max(t0 + (t1 - t0) * a, t0 + (t1 - t0) * e);
      const [p, q] = [s0 + (s1 - s0) * a, s0 + (s1 - s0) * e];
      solids.push(axis === 'z' ? boxSolid(b, c0, c1, p, q, y0, top) : boxSolid(b, p, q, c0, c1, y0, top));
    }
  }
  for (const [[s, t], way] of [[line[0], -1], [line.at(-1), 1]]) {
    const n = at(way, 0, 0);
    b.quad(layer, at(s, c0, base), at(s, c1, base), at(s, c1, t - thick), at(s, c0, t - thick), n);
    if (cap) b.quad(cap, at(s, c0 - lip, t - thick), at(s, c1 + lip, t - thick), at(s, c1 + lip, t), at(s, c0 - lip, t), n);
  }
  return solids;
}

// The treads and risers of a flight along x or z, from its low end to its high
// end. The walk ramp from (low, y0) to (high, y1) touches each step's front edge.
function flight(b, axis, [c0, c1], low, high, y0, y1, steps) {
  const at = (s, c, y) => (axis === 'z' ? [c, y, s] : [s, y, c]);
  const s = (i) => low + ((high - low) * i) / steps, y = (i) => y0 + ((y1 - y0) * i) / steps;
  for (let i = 1; i <= steps; i++) {
    b.quad(CONCRETE, at(s(i), c0, y(i - 1)), at(s(i), c1, y(i - 1)), at(s(i), c1, y(i)), at(s(i), c0, y(i)), at(Math.sign(low - high), 0, 0));
    if (i < steps) b.quad(CONCRETE, at(s(i), c0, y(i)), at(s(i), c1, y(i)), at(s(i + 1), c1, y(i)), at(s(i + 1), c0, y(i)), [0, 1, 0]);
  }
}

const shutDoor = (at, y = 0, h = 2.4, w = 1.0) => ({ at, y, w, h, depth: 0.1, fill: FRAME, reveal: TIMBER, frame: 0.06, frameLayer: TIMBER });
const window = (at, y, h, w = 1.1) => ({ at, y, w, h, depth: 0.12, fill: GLASS, reveal: FRAME, frame: 0.06, frameLayer: FRAME });

// ---------- level 1 behind the galleries ----------
function levelOne(b) {
  // The north wall, either side of the entrance
  for (const [z1, z0] of [[EAST, SEAM], [RECESS.z0, WEST_WALL]]) {
    const here = (z) => z < z1 && z > z0;
    wall(b, CREAM, [NORTH, z1], [NORTH, z0], START, SOFFIT, [
      ...GALLERY_DOORS.filter(here).map((z) => shutDoor(z1 - z)),
      ...GALLERY_WINDOWS.filter(here).map((z) => window(z1 - z, 0.3, 2.2)),
    ]);
  }
  // The entrance: dark-framed glass across the whole recess
  const { x0, x1, z0, z1 } = RECESS, height = 2.9, width = 4.6, middle = (z0 + z1) / 2;
  wall(b, CREAM, [x0, z1], [x0, z0], START, SOFFIT, [{ at: z1 - middle, y: 0, w: width, h: height, depth: 0.1, fill: GLASS, reveal: FRAME, frame: 0.06, frameLayer: FRAME, bars: { across: 6, up: 1 }, barLayer: FRAME }]);
  for (const [y0, y1] of [[PAVED, 0.2], [1.0, 1.06], [2.2, 2.32]]) strip(b, FRAME, [x0 - 0.05, middle + width / 2], [x0 - 0.05, middle - width / 2], y0, y1);
  strip(b, CREAM, [x0, z0], [x1, z0], START, SOFFIT);
  strip(b, CREAM, [x1, z1], [x0, z1], START, SOFFIT);
  // The west gallery's back wall (entrance 3698) and its south end (entrance 3714)
  wall(b, CREAM, [NORTH, WEST_WALL], [WEST_END, WEST_WALL], START, SOFFIT, [shutDoor(NORTH - 194.02)]);
  wall(b, CREAM, [WEST_END, WEST_WALL], [WEST_END, WEST], START, SOFFIT, [shutDoor(WEST_WALL + 172.45, 0, 2.4, 0.9)]);
}

// ---------- the galleries, their posts and what they carry ----------
function galleries(b) {
  for (const z of POSTS) b.box(TIMBER, POST.x0, POST.x1, GARDEN, SOFFIT, z - POST.half, z + POST.half, { skip: 'top' });
  const inner = 204.3, face = FRONT + 0.02; // the beams stand 2 cm proud
  b.box(TIMBER, inner, face, SOFFIT, LEVEL_2, WEST - 0.02, EAST + 0.02, { bottom: true });
  b.box(TIMBER, WEST_END, inner, SOFFIT, LEVEL_2, WEST - 0.02, WEST + 0.2, { bottom: true, skip: 'right' });
  b.box(TIMBER, inner, face, -DECK, 0, -173.4, COURT.east, { bottom: true });
  // Ceilings
  b.flat(CREAM, [[inner, EAST], [inner, WEST + 0.2], [WEST_END, WEST + 0.2], [WEST_END, WEST_WALL], [NORTH, WEST_WALL], [NORTH, EAST]], SOFFIT, -1);
  b.flat(CREAM, box(RECESS), SOFFIT, -1);
  b.flat(CREAM, rectangle(NORTH, inner, -173.2, COURT.east), -DECK + 0.02, -1); // over the garden's edge
  // Floors
  b.flat(FLOOR, rectangle(NORTH, inner, WEST + 0.2, EAST), PAVED);
  b.flat(FLOOR, rectangle(WEST_END, NORTH, WEST, WEST_WALL), PAVED);
  b.flat(FLOOR, box(RECESS), PAVED);

  // The parapet, open only at the bridge. It is drawn past the posts; its solids stop at them
  for (const [z0, z1] of [[WEST + 0.2, BRIDGE.z0], [BRIDGE.z1, COURT.east]]) parapet(b, 'z', [inner, FRONT], [[z0, RAIL], [z1, RAIL]], 0);
  parapet(b, 'x', [WEST, WEST + 0.2], [[202.3, RAIL], [FRONT, RAIL]], START);
  const edges = POSTS.flatMap((z) => [z - POST.half, z + POST.half]), solids = [];
  const run = (z0, z1) => solids.push(boxSolid(b, inner, FRONT, z0, z1, -DECK, RAIL));
  run(edges[1], edges[2]);
  run(edges[3], edges[4]);
  run(edges[5], BRIDGE.z0);
  run(BRIDGE.z1, edges[6]);
  run(edges[7], edges[8]);
  run(edges[9], edges[10]);
  run(edges[11], COURT.east);
  solids.push(boxSolid(b, 202.3, POST.x0, WEST, -173.2, -Infinity, RAIL)); // and the court's wall under it
  for (const z of POSTS) solids.push(boxSolid(b, POST.x0, POST.x1, z - POST.half, z + POST.half, -Infinity, SOFFIT));
  return solids;
}

// ---------- the high block ----------
function highBlock(b) {
  // North front, over the gallery: cream band, ribbon windows, dark header
  const from = [FRONT, SEAM], corner = [FRONT, WEST];
  strip(b, CREAM, from, corner, LEVEL_2, BAND_TOP);
  const ribbon = (s0, s1) => ({ at: (s0 + s1) / 2, y: 5.75, w: s1 - s0, h: 1.6, depth: 0.12, fill: GLASS, reveal: TIMBER, bars: { across: 6, up: 1 }, barLayer: FRAME, barWidth: 0.04 });
  const bays = [[-155.35, -161.025], [-161.375, -167.125], [-167.475, -173.1]];
  wall(b, TIMBER, from, corner, BAND_TOP, WALL_TOP, bays.map(([z1, z0]) => ribbon(SEAM - z1, SEAM - z0)));
  // Capitals fill half a sign's height: letters from y 4.87 to 5.2
  b.sign('THE MUSIC COMPLEX', [FRONT - 0.03, -156.6], [FRONT - 0.03, -159.8], 4.705, 5.365, LETTERS, true, 'sans');

  // West: the band and one bay round the corner, then brick with the outside stair's upper door
  const turn = [198.4, WEST], end = [WEST_END, WEST];
  strip(b, CREAM, corner, turn, LEVEL_2, BAND_TOP);
  wall(b, TIMBER, corner, turn, BAND_TOP, WALL_TOP, [ribbon(0.32, 5.8)]);
  wall(b, BRICK, turn, end, LEVEL_2 - 0.02, WALL_TOP, [shutDoor(turn[0] - 196.3, LEVEL_2, 2.2)]);
  strip(b, BRICK, end, [SOUTH, WEST], START, WALL_TOP);

  // East, over the flat roof; the tail and the penthouse cover the rest
  strip(b, CREAM, [PENTHOUSE.x1, SEAM], from, LEVEL_2 - 0.05, WALL_TOP);
  b.hipRoof(HIGH_EAVES.x0, HIGH_EAVES.x1, HIGH_EAVES.z0, HIGH_EAVES.z1, EAVE - 0.2, APEX - EAVE, { overhang: 0, soffit: TIMBER, fascia: 0.2 });

  // The south wall: entrance 3697 with a cream panel and a window over it, and the four window boxes
  const s = (z) => z - WEST;
  wall(b, BRICK, [SOUTH, WEST], [SOUTH, SEAM], START, WALL_TOP, [shutDoor(s(SOUTH_DOOR), 0, 2.25), window(s(SOUTH_DOOR), 5.4, 1.9)]);
  strip(b, CREAM, [SOUTH - 0.015, SOUTH_DOOR - 0.6], [SOUTH - 0.015, SOUTH_DOOR + 0.6], 2.35, 5.3);
  for (const z of WINDOW_BOXES) windowBox(b, z);
}

// The south-east tail of the high roof, the brick under it, and the penthouse beside it
function tail(b) {
  const { x0, x1, z0, z1, slope } = TAIL, y = (z) => EAVE - slope * (z - z0), thick = 0.2;
  const plane = (down) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, y(z) - down, z, x, z * Math.hypot(1, slope)]);
  b.quad('roof', ...plane(0), [0, 1, slope]);
  b.quad(TIMBER, ...plane(thick), [0, -1, -slope]);
  b.quad(TIMBER, [x0, y(z0) - thick, z0], [x0, y(z1) - thick, z1], [x0, y(z1), z1], [x0, y(z0), z0], [-1, 0, 0]);
  strip(b, TIMBER, [x0, z1], [x1, z1], y(z1) - thick, y(z1));
  const top = (z) => y(z) - thick + 0.01, wallEnd = BUMP.z0;
  b.quad(BRICK, [SOUTH, START, SEAM], [SOUTH, START, wallEnd], [SOUTH, top(wallEnd), wallEnd], [SOUTH, top(SEAM), SEAM], [-1, 0, 0]);
  strip(b, BRICK, [SOUTH, wallEnd], [x1, wallEnd], LEVEL_2 - 0.05, top(wallEnd));

  const p = PENTHOUSE, eaveFoot = EAVE - 0.2;
  b.box(CREAM, p.x0, p.x1, LEVEL_2 - 0.05, eaveFoot, SEAM, p.z1, { skip: 'top back' });
  b.box(CREAM, p.x0, p.x1, eaveFoot, PENTHOUSE_TOP, p.z0, p.z1, { topLayer: FLAT });
}

// A cream box on the south wall, arched on top, with a window set back in it
// below and an arched one above, each over a sloping sill
function windowBox(b, z) {
  const out = 0.4, glass = 0.1, drop = 0.25; // from the wall's face; the sill's fall
  const at = ([s, y], t) => [SOUTH - t, y, z + s], face = [-1, 0, 0];
  const cover = (layer, outline, holes, t) => {
    const all = [outline, ...holes].flat(), vectors = (points) => points.map(([s, y]) => new THREE.Vector2(s, y));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(vectors(outline), holes.map(vectors))) b.tri(layer, at(all[i], t), at(all[j], t), at(all[k], t), face);
  };
  const body = openingOutline({ at: 0, y: 1.2, w: 1.8, h: 6.5, arch: 'round' });
  const openings = [{ at: 0, y: 2.55, w: 0.8, h: 1.6 }, { at: 0, y: 5.25, w: 1.1, h: 2.15, arch: 'round' }];
  const mouths = openings.map((o) => openingOutline({ ...o, y: o.y - drop, h: o.h + drop }));
  cover(CREAM, body, mouths, out);
  body.forEach((p, i) => { // its sides, top and underside
    const q = body[(i + 1) % body.length];
    b.quad(CREAM, at(p, 0), at(q, 0), at(q, out), at(p, out), [0, p[0] - q[0], q[1] - p[1]]);
  });
  openings.forEach((o, k) => {
    const mouth = mouths[k], back = openingOutline(o), edge = 0.07;
    mouth.forEach((p, i) => {
      const j = (i + 1) % mouth.length, q = mouth[j];
      b.quad(CREAM, at(p, out), at(q, out), at(back[j], glass), at(back[i], glass), i === 0 ? [-drop, out - glass, 0] : [0, q[0] - p[0], p[1] - q[1]]);
    });
    cover(GLASS, back, [], glass);
    cover(FRAME, back, [openingOutline({ ...o, y: o.y + edge, w: o.w - edge * 2, h: o.h - edge * 2 })], glass + 0.02);
    const [y0, y1] = [o.y + edge, o.y + o.h - edge];
    b.quad(FRAME, at([-0.025, y0], glass + 0.02), at([0.025, y0], glass + 0.02), at([0.025, y1], glass + 0.02), at([-0.025, y1], glass + 0.02), face);
  });
}

// ---------- the flat middle, the link and the pavilion ----------
function middle(b) {
  // Its outer edge from the tail round to the high block, the outside on the right
  const line = [[SOUTH, BUMP.z0], [BUMP.x, BUMP.z0], [BUMP.x, BUMP.z1], [SOUTH, BUMP.z1], [SOUTH, EAST], [FRONT, EAST], [FRONT, SEAM]];
  for (const [p, q] of sides(line.slice(0, 5))) strip(b, CREAM, p, q, START, PARAPET);
  strip(b, CREAM, [SOUTH, EAST], [LINK.x0, EAST], START, PARAPET);
  strip(b, CREAM, [LINK.x0, EAST], [LINK.x1, EAST], LEVEL_2 - 0.05, PARAPET); // over the link's roof
  strip(b, CREAM, [LINK.x1, EAST], [NORTH, EAST], START, SOFFIT);
  strip(b, CREAM, [LINK.x1, EAST], [FRONT, EAST], SOFFIT, PARAPET);
  strip(b, CREAM, [FRONT, EAST], [FRONT, SEAM], LEVEL_2, PARAPET);
  // The parapet's top and back
  const inner = sides(inset(line, 0.25));
  sides(line).forEach(([p, q], i) => {
    const [ip, iq] = inner[i];
    b.quad(CREAM, ...[p, q, iq, ip].map(([x, z]) => [x, PARAPET, z]), [0, 1, 0]);
    strip(b, CREAM, iq, ip, LEVEL_2, PARAPET);
  });
  // The parapet's open end beside the tail
  b.quad(CREAM, [SOUTH, LEVEL_2, BUMP.z0], [SOUTH, LEVEL_2, BUMP.z0 + 0.25], [SOUTH, PARAPET, BUMP.z0 + 0.25], [SOUTH, PARAPET, BUMP.z0], [1, 0, 0]);
  b.flat(FLAT, [...line, [SOUTH, SEAM]], LEVEL_2);

  // The link, with entrances 3696 and 3708
  const { x0, x1, z0, z1 } = LINK;
  wall(b, CREAM, [x0, z0], [x0, z1], START, LEVEL_2, [shutDoor(-138.27 - z0, 0, 2.2)]);
  wall(b, CREAM, [x1, z1], [x1, z0], START, LEVEL_2, [shutDoor(z1 + 138.31, 0, 2.2)]);
  strip(b, CREAM, [x0, z1], [x1, z1], PAVILION_EAVE - 0.25, LEVEL_2); // over the pavilion's roof
  b.flat(FLAT, box(LINK), LEVEL_2);
}

function pavilion(b) {
  const { x0, x1, z0, z1 } = PAVILION, foot = PAVILION_EAVE - 0.2;
  const lines = [
    [[LINK.x0, z0], [x0, z0], BRICK], [[x0, z0], [x0, z1], BRICK], [[x0, z1], [x1, z1], BRICK],
    [[x1, z1], [x1, z0], CREAM], [[x1, z0], [LINK.x1, z0], CREAM],
  ];
  for (const [p, q, layer] of lines) for (const [y0, y1, color] of [[START, 0.5, CREAM], [0.5, foot - 0.45, layer], [foot - 0.45, foot + 0.02, CREAM]]) strip(b, color, p, q, y0, y1);
  b.box(TIMBER, x0, x1, 0.52, 0.67, z1, z1 + 0.06, { skip: 'back', bottom: true }); // the dark rail on the east
  const e = PAVILION_EAVES;
  b.hipRoof(e.x0, e.x1, e.z0, e.z1, foot, PAVILION_RIDGE - PAVILION_EAVE, { overhang: 0, soffit: TIMBER, fascia: 0.2 });
}

// ---------- the bridge ----------
function bridge(b) {
  const { z0, z1, wall: t } = BRIDGE, inner = 204.3, face = FRONT + 0.02;
  b.flat(FLOOR, rectangle(inner, COURT.far, z0 + t, z1 - t), PAVED);
  b.flat(CREAM, rectangle(face, COURT.far - t, z0, z1), -DECK, -1);
  const line = [[inner, RAIL], [COURT.far, RAIL]];
  const solids = [[z0, z0 + t], [z1 - t, z1]].flatMap((c) => parapet(b, 'x', c, line, -DECK, { y0: -DECK }));
  // A shallow arch under each side: trim only, 2.4 m clear at its ends
  const spring = -0.8, crown = -0.5, n = 10;
  for (const [c0, c1, end] of [[z0, z0 + t, COURT.north], [z1 - t, z1, COURT.far - t]]) {
    const x = (i) => FRONT + ((end - FRONT) * i) / n, y = (i) => crown - (crown - spring) * ((2 * i) / n - 1) ** 2;
    for (let i = 0; i < n; i++) {
      for (const [c, way] of [[c0, -1], [c1, 1]]) b.quad(CREAM, [x(i), y(i), c], [x(i + 1), y(i + 1), c], [x(i + 1), -DECK, c], [x(i), -DECK, c], [0, 0, way]);
      b.quad(CREAM, [x(i), y(i), c0], [x(i + 1), y(i + 1), c0], [x(i + 1), y(i + 1), c1], [x(i), y(i), c1], [y(i + 1) - y(i), x(i) - x(i + 1), 0]);
    }
    b.quad(CREAM, [FRONT, spring, c0], [FRONT, spring, c1], [FRONT, -DECK, c1], [FRONT, -DECK, c0], [-1, 0, 0]);
  }
  // The court's walls under it, west and north
  b.box(CONCRETE, COURT.north, COURT.far, GARDEN, -DECK, z0, z0 + t, { skip: 'top back right' });
  b.box(CONCRETE, COURT.far - t, COURT.far, GARDEN, -DECK, z0 + t, z1, { skip: 'top back front right' });
  solids.push(boxSolid(b, COURT.north, COURT.far, z0, z0 + t, -Infinity, -DECK), boxSolid(b, COURT.far - t, COURT.far, z0 + t, z1, -Infinity, -DECK));
  return solids;
}

// ---------- the garden court ----------
function court(b) {
  b.flat(FLOOR, CUT, GARDEN + 0.01);
  // The garden wall under the gallery
  const { east, west, north, far } = COURT;
  wall(b, CREAM, [NORTH, east], [NORTH, -173.4], GARDEN - 0.02, -DECK + 0.02, [
    ...GARDEN_DOORS.map((z) => shutDoor(east - z, GARDEN, 2.3)),
    ...GARDEN_WINDOWS.map((z) => window(east - z, GARDEN + 0.5, 1.8)),
  ]);
  strip(b, CONCRETE, [FRONT, east], [NORTH, east], GARDEN, 0);
  b.box(CONCRETE, NORTH, FRONT, GARDEN, -DECK + 0.02, -173.4, -173.2, { skip: 'top back left' });

  // Its other walls stand just inside the opening and go on up as parapets
  const solids = [], t = 0.2, plain = { layer: CONCRETE, cap: null };
  const edge = (axis, c0, s0, s1, look) => {
    parapet(b, axis, [c0, c0 + t], [[s0, 0], [s1, 0]], GARDEN, plain);
    solids.push(...parapet(b, axis, [c0, c0 + t], [[s0, RAIL], [s1, RAIL]], 0, look));
  };
  const W = WEST_STAIR, E = EAST_STAIR;
  edge('z', north - t, west, BRIDGE.z0, plain);
  edge('z', FRONT, west, -173.4, plain);
  edge('x', west, FRONT + t, W.x0 - t, plain);
  edge('x', west, W.x1 + t, north - t, plain);
  edge('z', far - t, BRIDGE.z1, east);
  edge('x', east - t, E.x1 + t, far - t);

  // The two stairs, each between sloping walls
  const above = GARDEN + 1.0;
  flight(b, 'z', [W.x0, W.x1], W.low, W.high, GARDEN, 0, W.steps);
  flight(b, 'z', [E.x0, E.x1], E.low, E.high, GARDEN, 0, E.steps);
  for (const c of [[W.x0 - t, W.x0], [W.x1, W.x1 + t]]) solids.push(...parapet(b, 'z', c, [[W.high, RAIL], [W.low, above]], GARDEN, plain));
  for (const c of [[FRONT, E.x0], [E.x1, E.x1 + t]]) solids.push(...parapet(b, 'z', c, [[E.low, above], [E.high, RAIL]], GARDEN, plain));

  for (const [x0, x1, z0, z1] of PLANTERS) {
    b.box(CONCRETE, x0, x1, GARDEN, GARDEN + 0.45, z0, z1);
    b.box('hedge', x0 + 0.15, x1 - 0.15, GARDEN + 0.45, HEDGE_TOP, z0 + 0.15, z1 - 0.15);
    solids.push(boxSolid(b, x0, x1, z0, z1, -Infinity, HEDGE_TOP));
  }
  return solids;
}

// ---------- the outside stair and the south balcony ----------
function outsideStair(b) {
  const { x0, x1, z0, z1, wall: t, mid, middle: [m0, m1], first, second } = STAIR, low = mid + RAIL, top = LEVEL_2 + RAIL;
  flight(b, 'x', [z0 + t, m0], first.low, first.high, 0, mid, first.steps);
  flight(b, 'x', [m1, z1 - t], second.low, second.high, mid, LEVEL_2, second.steps);
  b.flat(CONCRETE, rectangle(first.high, x1 - t, z0 + t, z1 - t), mid);
  b.flat(CONCRETE, rectangle(x0 + t, second.high, m1, z1), LEVEL_2);
  strip(b, CREAM, [x0, z1], [second.high, z1], START, LEVEL_2); // toward the gallery, under the upper door
  return [
    ...parapet(b, 'z', [x1 - t, x1], [[z0, low], [z1, low]], START),
    ...parapet(b, 'x', [z0, z0 + t], [[first.low, RAIL], [first.high, low], [x1 - t, low]], START),
    ...parapet(b, 'x', [m0, m1], [[x0, top], [second.high, top], [first.high, low]], START),
    ...parapet(b, 'x', [z1 - t, z1], [[second.high, top], [second.low, low], [x1 - t, low]], START),
    ...parapet(b, 'z', [x0, x0 + t], [[m1, top], [z1, top]], START),
  ];
}

function balcony(b) {
  const { x0, x1, z0, z1, wall: t } = BALCONY;
  b.flat(FLOOR, box(BALCONY), PAVED);
  return [ // open at its east end
    ...parapet(b, 'z', [x0, x0 + t], [[z0, RAIL], [z1, RAIL]], START),
    ...parapet(b, 'x', [z0, z0 + t], [[x0 + t, RAIL], [x1, RAIL]], START),
  ];
}

// ---------- walking ----------
function walkSurfaces(b) {
  const ring = (x0, x1, z0, z1) => rectangle(x0, x1, z0, z1).map(([x, z]) => b.toScene(x, z));
  // Neighboring decks overlap a little, so that no seam between them is open
  const below = (more) => ({ ...more, below: true }), S = STAIR;
  const down = ({ x0, x1, low, high }) => {
    const x = (x0 + x1) / 2;
    return below({ ring: ring(x0, x1, Math.min(low, high), Math.max(low, high)), ramp: { from: b.toScene(x, low), to: b.toScene(x, high), y0: GARDEN, y1: 0 } });
  };
  const up = ({ low, high }, z0, z1, y0, y1) => {
    const z = (z0 + z1) / 2;
    return { ring: ring(Math.min(low, high), Math.max(low, high), z0, z1), ramp: { from: b.toScene(low, z), to: b.toScene(high, z), y0, y1 } };
  };
  return [
    below({ ring: ring(NORTH - 0.1, FRONT, WEST, -140.3), y: 0, deck: DECK }),
    below({ ring: ring(FRONT - 0.1, COURT.far + 0.1, BRIDGE.z0, BRIDGE.z1), y: 0, deck: DECK }),
    down(WEST_STAIR),
    down(EAST_STAIR),
    up(S.first, S.z0, S.middle[0], 0, S.mid),
    { ring: ring(S.first.high - 0.02, S.x1, S.z0, S.z1), y: S.mid },
    up(S.second, S.middle[0], S.z1, S.mid, LEVEL_2),
    { ring: ring(S.x0, S.second.high + 0.02, S.middle[0], S.z1), y: LEVEL_2 },
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open', y = 0) => passage(b, `Music Complex, ${name}`, from, to, y, kind);
  return [
    go('over the bridge', [218.2, -158.5], [203.4, -158.25]),
    go('along the north gallery', [203.3, -171.8], [203.3, -139]),
    go('along the west gallery', [203.2, -171.8], [194.1, -171.8]),
    go('into the west gallery', [194.05, -175.5], [194.05, -171.5]),
    go('garden, under the bridge', [205.6, -168], [205.6, -148], 'open', GARDEN),
    go('garden, under the gallery', [203.3, -171.5], [203.3, -142], 'open', GARDEN),
    go('out of the south balcony', [185.95, -157.6], [185.95, -153.6]),
    go("the bridge's west parapet", [210, -161.8], [210, -158.2], 'rail'),
    go('main entrance', [203, -157.46], [200.6, -157.46], 'blocked'),
    go('garden door', [203.6, -147.5], [201.8, -147.5], 'blocked', GARDEN),
  ];
}

export function buildMusicComplex({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  levelOne(b);
  highBlock(b);
  tail(b);
  middle(b);
  pavilion(b);
  const railings = [...galleries(b), ...bridge(b), ...court(b), ...outsideStair(b), ...balcony(b)];

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const over = { x0: NORTH, x1: FRONT, z0: SEAM, z1: EAST }; // the flat roof over the gallery
  const ground = [HIGH_RING, MIDDLE_RING, box(LINK), box(PAVILION)];
  const covered = [HIGH_OVER, box(over)].map((ring) => ({ height: SOFFIT, ring: scene(ring) }));
  const stairs = box(STAIR);
  return {
    height: APEX,
    collision: [
      // The footprint, in pieces as tall as each mass; they go down past the garden
      ringSolid(b, HIGH_RING, -Infinity, APEX),
      ringSolid(b, MIDDLE_RING, -Infinity, PARAPET),
      ringSolid(b, box(LINK), -Infinity, LEVEL_2),
      ringSolid(b, box(PAVILION), -Infinity, PAVILION_RIDGE),
      ringSolid(b, HIGH_OVER, SOFFIT, APEX),
      ringSolid(b, box(over), SOFFIT, PARAPET),
      ...WINDOW_BOXES.map((z) => boxSolid(b, SOUTH - 0.4, SOUTH, z - 0.9, z + 0.9, 1.2, 7.7)),
      ...railings,
    ],
    walk: walkSurfaces(b),
    cuts: [{ ring: scene(CUT), y: GARDEN }],
    // The solid ground plan first, so no surveyed tree stands inside
    roofs: [
      ...[...ground, stairs].map((ring) => ({ height: 0.1, ring: scene(ring) })),
      { height: EAVE, ring: scene(box(HIGH_EAVES)) },
      { height: EAVE - TAIL.slope * (TAIL.z1 - TAIL.z0), ring: scene(box(TAIL)) },
      { height: PENTHOUSE_TOP, ring: scene(box(PENTHOUSE)) },
      { height: LEVEL_2, ring: scene(MIDDLE_RING) },
      { height: LEVEL_2, ring: scene(box(LINK)) },
      { height: PAVILION_EAVE, ring: scene(box(PAVILION_EAVES)) },
      { height: LEVEL_2 + RAIL, ring: scene(stairs) },
      ...covered,
    ],
    ceilings: covered,
    paved: [box(RECESS), rectangle(WEST_END, NORTH, WEST, WEST_WALL), box(BALCONY)].map(scene),
    passages: passages(b),
    minimap: [...ground, HIGH_OVER, box(over)].map(scene),
  };
}
