// Steven and Kathryn Sample Hall (USC code SKS): the block that closes the
// south end of the Tutor Campus Center's plaza. A pale stone front with three
// arches and a colonnade on top, brick walls striped with stone, a round stone
// tower under a tile cone and lantern on the southwest corner, a chimney, and a
// tall stone doorway (the Epstein Family Alumni Center) on the east.
// Measured: the plan and its window recesses (USC's footprint, about 5 cm), the
// doors' places, and LiDAR heights of the roof deck (19.0 m), front terrace
// (14.5 m), cone (up to 26 m), chimney (23.2 m) and rooftop boxes.
// Read from photographs, about 0.4 m: every other height, the stripes, arches,
// windows, lettering, eaves and canopy.
// Guesses:
//   * the straight west wall and the corner between the tower and the south wall:
//     striped brick with one plain door each and no windows;
//   * the east wall's upper windows (the ground floor's places repeated, and an
//     even row on the top floor), which trees hide;
//   * the lantern and finial above 26 m, the tower's four upper brick bands;
//   * plain pale boxes on the roof, squared off from the LiDAR;
//   * window panes, door sizes, the depth of all recesses, the parapet's and the
//     eave's thickness, the front terrace's side parapets, and all colors (by eye).
// The patterns in the arch heads and carved rings are original and simplified.
// All doors are shut and the ground is flat. The Tutor Center's glass bridge,
// drawn by tutor.js, ends just inside the west wall. Left out: the fenced fig
// court on the east, planters, hanging signs.
import { Builder, circle, rectangle, spread } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'sampleBrick', STONE = 'stone', CARVED = 'castStone', PALE = 'limestone', GREEN = 'verdeMarble';
const GLASS = 'glassLight', BAR = 'castStone', DARK = 'darkFrame', DOOR = 'paleGranite';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const MAIN = { x0: -112.55, x1: -81.6, z0: -48.78, z1: -3.73, alcove: -29.55 }; // z0: the link beside the tower; alcove: the south wing's west face
const FRONT = { x0: MAIN.x1, x1: -78.0, z0: -48.2, z1: -29.3 };
const PORTAL = { x0: -93.8, x1: -83.8, z: -3.3, mid: -88.79 };
const CHIMNEY = { x0: -113.65, x1: -111.65, z0: -40.37, z1: -36.98, top: 23.2 };
const CANOPY = { x0: -114.4, x1: MAIN.x0, z0: -29.8, z1: -18.4, y0: 3.25, y1: 3.5 };
const PIERS = [-29.2, -25.8, -22.4, -19.0], PIER = { x0: -114.2, x1: -113.6, half: 0.3 }; // under the canopy
const BOXES = [ // on the roof
  { x0: -99, x1: -93, z0: -21.7, z1: -13.4, top: 23.8 },
  { x0: -109, x1: -104, z0: -20.5, z1: -12, top: 23.1 },
  { x0: -89.5, x1: -84, z0: -26, z1: -21, top: 22.4 },
  { x0: -92, x1: -83.1, z0: -17.5, z1: -5.2, top: 23.0 },
];

// The tower: 30 flat facets of 12 degrees. Azimuths run from campus north toward
// east; each facet is named by its middle.
const TOWER = { x: -101.46, z: -38.68, r: 11.1 };
const onTower = (azimuth, r = TOWER.r) => {
  const a = (azimuth * Math.PI) / 180;
  return [TOWER.x + r * Math.cos(a), TOWER.z + r * Math.sin(a)];
};
const FACET = 2 * TOWER.r * Math.sin(Math.PI / 30);
// The point of the facet between azimuths a and c whose x (axis 0) or z (axis 1) is `value`
function meet(a, c, axis, value) {
  const p = onTower(a), q = onTower(c), f = (value - p[axis]) / (q[axis] - p[axis]);
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
}
const SOUTH_JOIN = meet(126, 114, 1, MAIN.alcove), WEST_JOIN = meet(294, 306, 1, MAIN.z0); // where the straight walls run into it

const DECK_PLAN = [[MAIN.x1, MAIN.z0], [MAIN.x1, MAIN.z1], [MAIN.x0, MAIN.z1], [MAIN.x0, MAIN.alcove], SOUTH_JOIN, WEST_JOIN];
const OUTLINE = [
  [FRONT.x1, FRONT.z0], [FRONT.x1, FRONT.z1], [MAIN.x1, FRONT.z1], [MAIN.x1, MAIN.z1],
  [PORTAL.x1, MAIN.z1], [PORTAL.x1, PORTAL.z], [PORTAL.x0, PORTAL.z], [PORTAL.x0, MAIN.z1],
  [MAIN.x0, MAIN.z1], [MAIN.x0, MAIN.alcove], SOUTH_JOIN,
  ...[126, 138, 150, 162].map((a) => onTower(a)),
  meet(162, 174, 1, CHIMNEY.z1), [CHIMNEY.x0, CHIMNEY.z1], [CHIMNEY.x0, CHIMNEY.z0], meet(186, 198, 1, CHIMNEY.z0),
  ...[198, 210, 222, 234, 246, 258, 270, 282, 294].map((a) => onTower(a)),
  WEST_JOIN, [MAIN.x1, MAIN.z0], [MAIN.x1, FRONT.z0],
];

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const SPLIT = 14.72; // the top floor is drawn apart from the floors below; a stone sill covers the joint
const SILL = [14.62, 14.84];
const EAVE = { y0: 18.9, y1: 19.4, out: 1.0, in: 0.4 }, DECK = 19.0;
const FRIEZE = [18.3, 18.8];
const TERRACE = 14.5, PARAPET = 0.6; // the front's roof terrace, and the thickness of the wall round it
const LEDGE = [10.1, 10.4], CORNICE = [15.0, 15.3]; // the front's
const COLONNADE = 17.8, FRONT_ROOF = 18.6;
const PORTAL_CORNICE = [11.3, 11.6];
const TOWER_SPLIT = 18.95, TOWER_FRIEZE = [20.9, 21.5], TOWER_EAVE = 21.55;
const CONE = { r0: 11.6, r1: 2.9, y1: 25.7 };
const LANTERN = { r: 0.95, y0: 27.0, y1: 28.2, top: 28.7, finial: 31 };

// What a wall is made of: [top of the zone, layer], from the ground up
const WALL = [
  [1.35, STONE], [1.55, BRICK], [2.15, STONE], [2.4, BRICK], [3.55, STONE],
  [5.0, BRICK], [5.25, STONE], [5.95, BRICK], [6.2, STONE], [9.7, BRICK], [9.95, STONE], [11.6, BRICK], [11.85, STONE], [14.6, BRICK],
  [17.45, STONE], [17.65, BRICK], [Infinity, STONE],
];
const FRONT_WALL = [[1.35, STONE], [1.55, BRICK], [2.25, STONE], [2.45, BRICK], [4.1, STONE], [4.3, BRICK], [12.6, STONE], [12.8, BRICK], [Infinity, STONE]];
const PORTAL_WALL = [[1.35, STONE], [1.55, BRICK], [2.15, STONE], [2.4, BRICK], [3.55, STONE], [3.75, BRICK], [Infinity, STONE]];
const TOWER_WALL = [
  [2.07, STONE], [2.54, BRICK], [3.88, STONE], [4.35, BRICK],
  ...[6.3, 8.5, 10.7, 12.84].flatMap((y) => [[y, STONE], [y + 0.28, BRICK]]), // the highest one kept just under the slots' round heads
  [15.8, STONE], [20.9, BRICK], [Infinity, STONE],
];
const ALL_BRICK = [[Infinity, BRICK]];

// ---------- openings ----------
// c: the middle, on the plan (x or z, along the wall). mullions: offsets from
// the middle; transoms: heights. marble: green edges. head: where a patterned
// half-round panel springs. lintel: a stone one's bottom and top.
const window4 = (c) => ({ c, w: 1.45, y0: 14.9, y1: 17.0, mullions: [0], transoms: [15.5] });
const window3 = (c) => ({ c, w: 1.62, y0: 9.95, y1: 12.5, mullions: [0], transoms: [10.6], marble: true, head: 12.58 });
const window2 = (c) => ({ c, w: 1.62, y0: 6.2, y1: 8.2, mullions: [0], transoms: [6.75], marble: true, lintel: [8.2, 8.6] });
const window1 = (c) => ({ c, w: 1.62, y0: 0.55, y1: 3.35, mullions: [0], transoms: [1.3], marble: true, head: 3.45 });
const glazedDoor = (c, y1 = 3.35) => ({ ...window1(c), y0: START, y1, transoms: [0.15, 2.35] });
const plainDoor = (c) => ({ c, w: 1.0, y0: START, y1: 2.2, depth: 0.1, fill: DOOR });

const NORTH = [-25.87, -18.16, -14.61, -11.46, -7.92];
const EAST_DOORS = [-109.01, -96.86], EAST_WINDOWS = [-105.46, -102.93, -100.4], EAST = [...EAST_DOORS, ...EAST_WINDOWS];
const SOUTH_DOOR = -24.17, LIFT = -20.82, SOUTH_WINDOWS = [-14.5, -11.1, -7.7], SOUTH = [SOUTH_DOOR, LIFT, ...SOUTH_WINDOWS];
const WEST_DOOR = -91.45, ALCOVE_DOOR = -109.54, SIDE_DOOR = -28.37; // SIDE_DOOR: on both the north and the south wall
const every = (n, first, step) => Array.from({ length: n }, (_, i) => first + step * i);
const upper = (places) => places.flatMap((c) => [window2(c), window3(c)]);

// ---------- wall faces ----------
// A flat upright face from p to q ([x, z], left to right as seen from outside).
// s runs along it, t back into the building (negative: out of the wall).
function face(p, q, u0) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length], out = [-d[1], 0, d[0]];
  const axis = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1, u = u0 ?? p[axis] * d[axis]; // so the courses run on from piece to piece
  return {
    length, d, out,
    at: (s, y, t = 0) => [p[0] + d[0] * s - out[0] * t, y, p[1] + d[1] * s - out[2] * t, u + s, y],
    s: (c) => (c - p[axis]) * d[axis], // from a place on the plan
  };
}
const rect = (b, f, layer, s0, s1, y0, y1, t = 0) => b.quad(layer, f.at(s0, y0, t), f.at(s1, y0, t), f.at(s1, y1, t), f.at(s0, y1, t), f.out);
// A level or an upright strip running into the wall, from depth t0 to t1
const flatStrip = (b, f, layer, s0, s1, y, t0, t1, up) => {
  const p = (s, t) => [...f.at(s, y, t).slice(0, 4), t];
  b.quad(layer, p(s0, t0), p(s1, t0), p(s1, t1), p(s0, t1), [0, up, 0]);
};
const sideStrip = (b, f, layer, s, y0, y1, t0, t1, toward) => {
  const p = (y, t) => [...f.at(s, y, t).slice(0, 3), t, y];
  b.quad(layer, p(y0, t0), p(y0, t1), p(y1, t1), p(y1, t0), [f.d[0] * toward, 0, f.d[1] * toward]);
};
// A block standing out of the wall
function ledge(b, f, layer, s0, s1, y0, y1, proud, ends = true) {
  rect(b, f, layer, s0, s1, y0, y1, -proud);
  flatStrip(b, f, layer, s0, s1, y1, -proud, 0, 1);
  if (y0 > 0) flatStrip(b, f, layer, s0, s1, y0, -proud, 0, -1);
  if (!ends) return;
  sideStrip(b, f, layer, s0, y0, y1, -proud, 0, -1);
  sideStrip(b, f, layer, s1, y0, y1, -proud, 0, 1);
}

// Half circles, drawn in n straight pieces from the right to the left
const onArc = (s, y, r, n, i) => { const a = (i / n) * Math.PI; return [s + r * Math.cos(a), y + r * Math.sin(a)]; };
function arcBand(b, f, layerOf, s, y, r0, r1, n, t) {
  for (let i = 0; i < n; i++) {
    b.quad(layerOf(i), f.at(...onArc(s, y, r0, n, i), t), f.at(...onArc(s, y, r1, n, i), t), f.at(...onArc(s, y, r1, n, i + 1), t), f.at(...onArc(s, y, r0, n, i + 1), t), f.out);
  }
}
// The surface running into the wall along a half circle. side: 1 looks away from the middle, -1 toward it
function arcEdge(b, f, layer, s, y, r, n, t0, t1, side) {
  for (let i = 0; i < n; i++) {
    const p = onArc(s, y, r, n, i), q = onArc(s, y, r, n, i + 1), a = ((i + 0.5) / n) * Math.PI;
    b.quad(layer, f.at(...p, t0), f.at(...q, t0), f.at(...q, t1), f.at(...p, t1), [f.d[0] * Math.cos(a) * side, Math.sin(a) * side, f.d[1] * Math.cos(a) * side]);
  }
}
const ARC = 12;
const halfDisc = (b, f, layer, s, y, r, n, t) => {
  for (let i = 0; i < n; i++) b.tri(layer, f.at(s, y, t), f.at(...onArc(s, y, r, n, i), t), f.at(...onArc(s, y, r, n, i + 1), t), f.out);
};

const steps = (values) => [...values].sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > 1e-6);

// A wall between two heights, with its zones, and its openings left out and filled
function panel(b, f, y0, y1, zones, openings = []) {
  const holes = openings.map((o) => ({ ...o, s: f.s(o.c) }));
  const ss = steps([0, f.length, ...holes.flatMap((o) => [o.s - o.w / 2, o.s + o.w / 2])]);
  const ys = steps([y0, y1, ...zones.map(([top]) => top).filter((y) => y > y0 && y < y1), ...holes.flatMap((o) => [o.y0, o.y1])]);
  for (let i = 1; i < ss.length; i++) for (let j = 1; j < ys.length; j++) {
    const s = (ss[i - 1] + ss[i]) / 2, y = (ys[j - 1] + ys[j]) / 2;
    if (holes.some((o) => Math.abs(s - o.s) < o.w / 2 && y > o.y0 && y < o.y1)) continue;
    rect(b, f, zones.find(([top]) => y < top)[1], ss[i - 1], ss[i], ys[j - 1], ys[j]);
  }
  for (const o of holes) opening(b, f, o);
}

const FRAME = 0.06, MARBLE = 0.12;
function opening(b, f, { s, w, y0, y1, arch = false, depth = 0.18, fill = GLASS, mullions = [], transoms = [], marble, head, lintel, lattice }) {
  const r = w / 2, a = s - r, c = s + r, spring = arch ? y1 - r : y1, front = depth - 0.03;
  // Glass or door, and the sides of the recess
  rect(b, f, fill, a, c, y0, spring, depth);
  sideStrip(b, f, STONE, a, y0, spring, 0, depth, 1);
  sideStrip(b, f, STONE, c, y0, spring, 0, depth, -1);
  if (y0 > 0) flatStrip(b, f, STONE, a, c, y0, 0, depth, 1);
  if (arch) {
    halfDisc(b, f, fill, s, spring, r, ARC, depth);
    arcEdge(b, f, STONE, s, spring, r, ARC, 0, depth, -1);
    arcBand(b, f, () => BAR, s, spring, r - FRAME, r, ARC, front);
    // The wall between the arch and the corners of its square
    for (let i = 0; i < ARC; i++) b.tri(STONE, f.at(i < ARC / 2 ? c : a, y1), f.at(...onArc(s, spring, r, ARC, i)), f.at(...onArc(s, spring, r, ARC, i + 1)), f.out);
  } else flatStrip(b, f, STONE, a, c, y1, 0, depth, -1);
  // The frame and its bars
  const half = FRAME / 2;
  rect(b, f, BAR, a, a + FRAME, y0, spring, front);
  rect(b, f, BAR, c - FRAME, c, y0, spring, front);
  if (!arch) rect(b, f, BAR, a + FRAME, c - FRAME, y1 - FRAME, y1, front);
  if (fill === GLASS && y0 > 0) rect(b, f, BAR, a + FRAME, c - FRAME, y0, y0 + FRAME, front);
  for (const m of mullions) rect(b, f, BAR, s + m - half, s + m + half, y0, arch ? spring + Math.sqrt(r * r - m * m) - half : y1, front);
  for (const y of arch ? [...transoms, spring] : transoms) rect(b, f, BAR, a + FRAME, c - FRAME, y - half, y + half, front);
  if (lattice) {
    for (const m of [-r / 2, r / 2]) rect(b, f, BAR, s + m - 0.02, s + m + 0.02, spring, spring + r * 0.85, front);
    rect(b, f, BAR, s - r * 0.85, s + r * 0.85, spring + r / 2 - 0.02, spring + r / 2 + 0.02, front);
  }
  if (marble) marbleEdges(b, f, s, r, y0, spring, arch);
  if (lintel) rect(b, f, STONE, a - MARBLE, c + MARBLE, ...lintel, -0.02);
  if (head) patternedHead(b, f, s, head);
}

function marbleEdges(b, f, s, r, y0, spring, arch) {
  rect(b, f, GREEN, s - r - MARBLE, s - r, y0, spring, -0.02);
  rect(b, f, GREEN, s + r, s + r + MARBLE, y0, spring, -0.02);
  if (arch) arcBand(b, f, () => GREEN, s, spring, r, r + MARBLE, ARC, -0.02);
}

// The half-round panel over a window: a pale lattice with square holes in a ring
// of alternating green and pale blocks
const HEAD = { inner: 0.75, outer: 1.02, blocks: 11, hole: 0.045 };
function patternedHead(b, f, s, y) {
  const { inner, outer, blocks, hole } = HEAD;
  halfDisc(b, f, CARVED, s, y, inner, blocks, -0.03);
  arcBand(b, f, (i) => (i % 2 ? PALE : GREEN), s, y, inner, outer, blocks, -0.03);
  for (const up of [0.12, 0.31, 0.5]) for (let k = -3; k <= 3; k++) {
    const m = k * 0.19;
    if (Math.hypot(Math.abs(m) + hole, up + hole) < inner - 0.06) rect(b, f, DARK, s + m - hole, s + m + hole, y + up - hole, y + up + hole, -0.045);
  }
}

// A row of dark squares on the pale band under an eave
function frieze(b, f, [y0, y1], count = Math.round(f.length / 0.9)) {
  const step = f.length / count;
  for (const s of spread(count, 0, f.length)) rect(b, f, GREEN, s - step / 4, s + step / 4, y0 + 0.05, y1 - 0.05, -0.02);
}

// Lettering between two places on a face, its capitals reaching from y0 to y1
// (they fill about 0.43 of the height of a sign)
function letters(b, f, text, c0, c1, y0, y1) {
  const p = f.at(f.s(c0), 0), q = f.at(f.s(c1), 0), mid = (y0 + y1) / 2, half = (y1 - y0) * 1.15;
  b.sign(text, [p[0], p[2]], [q[0], q[2]], mid - half, mid + half, '#40372F', true);
}

// ---------- the brick walls ----------
const NAME = 'STEVEN AND KATHRYN SAMPLE HALL';

function brickWalls(b) {
  const m = MAIN, wall = (p, q, y0, y1, openings) => { const f = face(p, q); panel(b, f, y0, y1, WALL, openings); return f; };
  // Below the top floor
  const north = wall([m.x1, m.z1], [m.x1, FRONT.z1], START, SPLIT, [plainDoor(SIDE_DOOR), ...NORTH.map(window1), ...upper(NORTH)]);
  wall([m.x1, FRONT.z1], [m.x1, FRONT.z0], TERRACE, SPLIT); // behind the front's terrace
  wall([m.x1, FRONT.z0], [m.x1, m.z0], START, SPLIT);
  wall([m.x0, m.z1], [PORTAL.x0, m.z1], START, SPLIT, [...EAST_DOORS.map((c) => glazedDoor(c)), ...EAST_WINDOWS.map(window1), ...upper(EAST)]);
  wall([PORTAL.x0, m.z1], [PORTAL.x1, m.z1], PORTAL_CORNICE[1], SPLIT); // over the portal
  wall([PORTAL.x1, m.z1], [m.x1, m.z1], START, SPLIT);
  const south = wall([m.x0, m.alcove], [m.x0, m.z1], START, SPLIT, [
    plainDoor(SIDE_DOOR), glazedDoor(SOUTH_DOOR, 3.2),
    { ...glazedDoor(LIFT, 3.2), fill: 'steel', transoms: [2.35] },
    ...SOUTH_WINDOWS.map(window1), ...upper(SOUTH),
    { c: -18.0, w: 0.8, y0: 11.85, y1: 12.5 },
  ]);
  wall([SOUTH_JOIN[0], m.alcove], [m.x0, m.alcove], START, SPLIT, [plainDoor(ALCOVE_DOOR)]);
  wall([m.x1, m.z0], [WEST_JOIN[0], m.z0], START, SPLIT, [plainDoor(WEST_DOOR)]);

  // The top floor, its sill, and the squares under the eave
  const top = [
    [[m.x1, m.z1], [m.x1, m.z0], [...every(11, -27.1, 2.1), ...spread(8, FRONT.z0 + PARAPET, FRONT.z1 - PARAPET)]],
    [[m.x0, m.z1], [m.x1, m.z1], every(14, -110.725, 2.1)],
    [[m.x0, m.alcove], [m.x0, m.z1], every(8, -24.4, 2.5)],
    [[SOUTH_JOIN[0], m.alcove], [m.x0, m.alcove], []],
    [[m.x1, m.z0], [WEST_JOIN[0], m.z0], []],
  ];
  for (const [p, q, places] of top) {
    const f = wall(p, q, SPLIT, EAVE.y0, places.map(window4));
    ledge(b, f, STONE, -0.04, f.length + 0.04, ...SILL, 0.04, false);
    frieze(b, f, FRIEZE);
  }

  // Below the stripe at 11.6 m, so that no letter crosses it
  letters(b, north, 'EPSTEIN FAMILY', -20.2, -23.8, 11.15, 11.5);
  letters(b, north, 'ALUMNI CENTER', -20.2, -23.8, 10.6, 10.95);
  letters(b, south, NAME, -22.5, -11.0, 5.4, 5.8);
}

// The dark eave slab: strips from 1 m outside the walls to 0.4 m inside. The
// two that end at the tower run into it.
const EAVES = (() => {
  const { out, in: inner } = EAVE, m = MAIN;
  return [
    { x0: m.x1 - inner, x1: m.x1 + out, z0: m.z0 - out, z1: m.z1 + out, skip: '' },
    { x0: m.x0 - out, x1: m.x1 - inner, z0: m.z1 - inner, z1: m.z1 + out, skip: 'right' },
    { x0: m.x0 - out, x1: m.x0 + inner, z0: m.alcove - out, z1: m.z1 - inner, skip: 'front' },
    { x0: m.x0 + inner, x1: -107.0, z0: m.alcove - out, z1: m.alcove + inner, skip: 'left right' },
    { x0: onTower(282)[0], x1: m.x1 - inner, z0: m.z0 - out, z1: m.z0 + inner, skip: 'right' },
  ];
})();

function roof(b) {
  b.flat('offWhite', DECK_PLAN, DECK); // white in the aerial photograph; its part inside the tower is hidden
  for (const r of EAVES) b.box(DARK, r.x0, r.x1, EAVE.y0, EAVE.y1, r.z0, r.z1, { skip: r.skip, bottom: true });
  for (const r of BOXES) b.box('offWhite', r.x0, r.x1, DECK - 0.05, r.top, r.z0, r.z1);
}

// ---------- columns beside the arches ----------
const PLINTH = { half: 0.36, proud: 0.4 };
// shaft: its layer; neck: where the marble gives way to stone; impost: its bottom and top
function engaged(b, f, s, { shaft, plinth, neck, impost, r }) {
  const [x, , z] = f.at(s, 0, -0.04);
  ledge(b, f, STONE, s - PLINTH.half, s + PLINTH.half, START, plinth, PLINTH.proud);
  b.cylinder(shaft, x, z, r, plinth, neck, { sides: 14, cap: false });
  b.cylinder(CARVED, x, z, r, neck, impost[0], { sides: 14, cap: false });
}
// A carved ring standing 6 cm out of the wall, with a row of small leaves (an original pattern)
function carvedRing(b, f, s, y, r0, r1) {
  const n = 24, proud = 0.06, mid = (r0 + r1) / 2, reach = (r1 - r0) * 0.32;
  arcBand(b, f, () => CARVED, s, y, r0, r1, n, -proud);
  arcEdge(b, f, CARVED, s, y, r1, n, -proud, 0, 1);
  arcEdge(b, f, CARVED, s, y, r0, n, -proud, 0, -1);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI, turn = (Math.PI / n) * 0.36, p = (r, w) => f.at(s + r * Math.cos(w), y + r * Math.sin(w), -proud - 0.015);
    b.quad(i % 2 ? PALE : 'paving', p(mid - reach, a), p(mid, a + turn), p(mid + reach, a), p(mid, a - turn), f.out);
  }
}

// ---------- the plaza front ----------
const ARCHES = [-44.07, -38.77, -33.45], ARCH = { w: 3.04, top: 7.0, column: 1.83, ring: 2.17 };
const ARCH_SPRING = ARCH.top - ARCH.w / 2;
const COLUMNS = spread(8, FRONT.z0 - 0.85, FRONT.z1 + 0.85); // the ones on top, the outer two near the corners

function plazaFront(b) {
  const { x0, x1, z0, z1 } = FRONT;
  const f = face([x1, z1], [x1, z0]);
  panel(b, f, START, CORNICE[0], FRONT_WALL, [
    ...ARCHES.map((c) => ({ c, w: ARCH.w, y0: START, y1: ARCH.top, arch: true, depth: 0.35, mullions: [-0.95, 0, 0.95], transoms: [0.15, 2.5, 4.0] })),
    ...ARCHES.map((c) => ({ c, w: 1.5, y0: 10.5, y1: 13.7, mullions: [0], transoms: [11.4, 12.9], marble: true })),
  ]);
  panel(b, face([x0, z1], [x1, z1]), START, CORNICE[0], FRONT_WALL);
  panel(b, face([x1, z0], [x0, z0]), START, CORNICE[0], FRONT_WALL);
  for (const c of ARCHES) {
    const s = f.s(c), impost = [5.1, ARCH_SPRING];
    for (const side of [-1, 1]) {
      engaged(b, f, s + side * ARCH.column, { shaft: GREEN, plinth: 0.5, neck: 4.6, impost, r: 0.29 });
      const [a, e] = [side * (ARCH.w / 2), side * (ARCH.ring + 0.05)].sort((p, q) => p - q);
      ledge(b, f, STONE, s + a, s + e, ...impost, 0.4);
    }
    carvedRing(b, f, s, ARCH_SPRING, ARCH.w / 2, ARCH.ring);
    balcony(b, c);
  }
  letters(b, f, NAME, -32.05, -45.45, 8.6, 9.1);
  letters(b, f, 'RONALD TUTOR CAMPUS CENTER', -32.65, -44.85, 14.2, 14.6);

  b.flat('paving', rectangle(x1, -76.95, z0, z1), 0.02); // up to the plaza's own paving (0.03)

  // The ledge over the arches, and the cornice, which is also the parapet's top
  const l = 0.3, k = 0.35;
  b.box(STONE, x1, x1 + l, ...LEDGE, z0 - l, z1 + l, { skip: 'left', bottom: true });
  b.box(STONE, x0, x1, ...LEDGE, z1, z1 + l, { skip: 'back left right', bottom: true });
  b.box(STONE, x0, x1, ...LEDGE, z0 - l, z0, { skip: 'front left right', bottom: true });
  b.box(STONE, x1 - PARAPET, x1 + k, ...CORNICE, z0 - k, z1 + k, { bottom: true });
  b.box(STONE, x0, x1 - PARAPET, ...CORNICE, z1 - PARAPET, z1 + k, { skip: 'left right', bottom: true });
  b.box(STONE, x0, x1 - PARAPET, ...CORNICE, z0 - k, z0 + PARAPET, { skip: 'left right', bottom: true });

  // The terrace and the parapet's back
  const inner = { x1: x1 - PARAPET, z0: z0 + PARAPET, z1: z1 - PARAPET };
  b.flat('gravel', rectangle(x0, inner.x1, inner.z0, inner.z1), TERRACE);
  const back = (p, q) => rect(b, face(p, q), STONE, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), TERRACE, CORNICE[0]);
  back([inner.x1, inner.z0], [inner.x1, inner.z1]);
  back([inner.x1, inner.z1], [x0, inner.z1]);
  back([x0, inner.z0], [inner.x1, inner.z0]);

  // The colonnade and its roof: solid round the edge, open slats behind
  const line = x1 - 0.35;
  for (const z of COLUMNS) b.cylinder(STONE, line, z, 0.25, CORNICE[1], COLONNADE, { sides: 12, cap: false });
  const beam = COLONNADE + 0.3, edge = { x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 }, solidTo = edge.x1 - 2.3, end = 1.6;
  b.box(STONE, line - 0.25, line + 0.25, COLONNADE, beam, z0 + 0.1, z1 - 0.1, { skip: 'top', bottom: true });
  for (const z of [z0 + 0.1, z1 - 0.6]) b.box(STONE, x0, line - 0.25, COLONNADE, beam, z, z + 0.5, { skip: 'top left right', bottom: true });
  b.box(CARVED, solidTo, edge.x1, beam, FRONT_ROOF, edge.z0, edge.z1, { bottom: true });
  for (const z of [edge.z0, edge.z1 - end]) b.box(CARVED, x0, solidTo, beam, FRONT_ROOF, z, z + end, { skip: 'right', bottom: true });
  const slats = 34;
  for (const z of spread(slats, edge.z0 + end, edge.z1 - end)) b.box(CARVED, x0, solidTo, beam + 0.1, beam + 0.35, z - 0.05, z + 0.05, { skip: 'left right', bottom: true });
}

// A shallow metal rail in front of a window, standing on the ledge
function balcony(b, z) {
  const x = FRONT.x1, front = x + 0.27, half = 0.95, bar = 0.04, y0 = LEDGE[1], y1 = 11.4;
  for (const y of [y0 + 0.08, y1 - bar]) {
    b.box(DARK, front - bar, front, y, y + bar, z - half, z + half, { bottom: true });
    for (const side of [z - half, z + half - bar]) b.box(DARK, x, front - bar, y, y + bar, side, side + bar, { skip: 'left right', bottom: true });
  }
  for (const m of [...spread(13, z - half, z + half), z - half + 0.02, z + half - 0.02]) b.box(DARK, front - 0.03, front - 0.01, y0, y1 - bar, m - 0.01, m + 0.01, { skip: 'top' });
}

// ---------- the east portal ----------
const DOORWAY = { w: 3.0, top: 8.3, column: 1.77, ring: 2.55 };
const LAMPS = [-92.35, -85.25];

function portal(b) {
  const { x0, x1, z, mid } = PORTAL, wall = MAIN.z1, spring = DOORWAY.top - DOORWAY.w / 2, impost = [6.4, spring];
  const f = face([x0, z], [x1, z]), s = f.s(mid);
  panel(b, f, START, PORTAL_CORNICE[0], PORTAL_WALL, [
    { c: mid, w: DOORWAY.w, y0: START, y1: DOORWAY.top, arch: true, depth: 0.4, mullions: [-0.9, 0, 0.9], transoms: [0.15, 3.2, 3.7, 5.1] },
    ...[-3.2, 3.2].map((d) => ({ c: mid + d, w: 0.5, y0: 7.65, y1: 8.55, depth: 0.25 })),
  ]);
  panel(b, face([x0, wall], [x0, z]), START, PORTAL_CORNICE[0], PORTAL_WALL);
  panel(b, face([x1, z], [x1, wall]), START, PORTAL_CORNICE[0], PORTAL_WALL);
  b.box(STONE, x0 - 0.25, x1 + 0.25, ...PORTAL_CORNICE, wall, z + 0.25, { skip: 'back', bottom: true });
  for (const side of [-1, 1]) {
    engaged(b, f, s + side * DOORWAY.column, { shaft: 'roseMarble', plinth: 0.9, neck: 6.15, impost, r: 0.26 });
    const [a, e] = [side * (DOORWAY.w / 2), side * (DOORWAY.ring + 0.05)].sort((p, q) => p - q);
    ledge(b, f, STONE, s + a, s + e, ...impost, 0.4);
  }
  carvedRing(b, f, s, spring, DOORWAY.w / 2 + 0.25, DOORWAY.ring); // a plain margin inside it
  letters(b, f, NAME, -92.9, -84.7, 10.2, 10.6);
  letters(b, f, 'EPSTEIN FAMILY', -93.5, -91.6, 1.89, 2.07);
  letters(b, f, 'ALUMNI CENTER', -93.5, -91.6, 1.62, 1.8);
  for (const x of LAMPS) {
    const c = z + 0.32;
    b.box(DARK, x - 0.05, x + 0.05, 2.85, 3.1, z, z + 0.04, { skip: 'back', bottom: true });
    b.box(DARK, x - 0.03, x + 0.03, 2.95, 3.01, z, c, { skip: 'back', bottom: true });
    b.box('lanternGlass', x - 0.13, x + 0.13, 3.06, 3.55, c - 0.13, c + 0.13, { skip: 'top' });
    b.box(DARK, x - 0.15, x + 0.15, 3.0, 3.06, c - 0.15, c + 0.15, { bottom: true });
    b.flat(DARK, rectangle(x - 0.18, x + 0.18, c - 0.18, c + 0.18), 3.55, -1);
    b.pyramid(DARK, rectangle(x - 0.18, x + 0.18, c - 0.18, c + 0.18), 3.55, [x, 3.8, c]);
  }
}

// ---------- the tower ----------
const VISIBLE = every(14, 288, -12); // facets outside the main block, from the bridge round to the south wing
const HIDDEN = every(16, 300, 12); // the rest, which show only above its roof
const BEHIND_CHIMNEY = 180;
const SLOTS = [156, 204, 228, 276], BLIND_SLOT = 252;
const SLOT = { w: 1.35, y0: 0.9, y1: 13.8 };
const along = (middle) => ((300 - middle) / 12) * FACET; // where a facet's brick courses start
const facet = (middle) => face(onTower(middle + 6), onTower(middle - 6), along(middle));

function tower(b) {
  // Openings are placed by `c`; on a facet that is measured from its own left end
  const own = (f) => ({ ...f, s: (c) => c });
  for (const a of VISIBLE) {
    if (a === BEHIND_CHIMNEY) continue;
    const f = own(facet(a)), c = f.length / 2;
    const openings = [{ c, w: 1.1, y0: 16.2, y1: TOWER_SPLIT - 0.05, mullions: [0], transoms: [16.9] }];
    if (SLOTS.includes(a)) openings.push({ c, w: SLOT.w, y0: SLOT.y0, y1: SLOT.y1, arch: true, mullions: [0], transoms: [2.9, 5.1, 7.3, 9.5, 11.7], marble: true, lattice: true });
    panel(b, f, START, TOWER_FRIEZE[1], TOWER_WALL, openings);
    if (a === BLIND_SLOT) marbleEdges(b, f, c, SLOT.w / 2, START, SLOT.y1 - SLOT.w / 2, true);
    frieze(b, f, TOWER_FRIEZE, 3);
  }
  for (const a of HIDDEN) {
    const f = facet(a);
    panel(b, f, TOWER_SPLIT, TOWER_FRIEZE[1], TOWER_WALL);
    frieze(b, f, TOWER_FRIEZE, 3);
  }
  // The slivers of facet between the first and last corners and the straight walls
  const [w0, w1] = [WEST_JOIN, onTower(294)];
  panel(b, face(w0, w1, along(300) + FACET - Math.hypot(w1[0] - w0[0], w1[1] - w0[1])), START, TOWER_SPLIT, TOWER_WALL);
  panel(b, face(onTower(126), SOUTH_JOIN, along(120)), START, TOWER_SPLIT, TOWER_WALL);

  // The eave and the tile cone
  const y0 = TOWER_FRIEZE[1], { r0, r1, y1 } = CONE;
  const half = Math.sin(Math.PI / 30), slope = Math.hypot((r0 - r1) * Math.cos(Math.PI / 30), y1 - TOWER_EAVE);
  const at = (a, r, y, ...uv) => { const [x, z] = onTower(a, r); return [x, y, z, ...uv]; };
  for (const a of [...VISIBLE, ...HIDDEN]) {
    const l = a + 6, r = a - 6, u = along(a), n = [Math.cos((a * Math.PI) / 180), 0, Math.sin((a * Math.PI) / 180)];
    b.quad(CARVED, at(l, TOWER.r, y0), at(r, TOWER.r, y0), at(r, r0, y0), at(l, r0, y0), [0, -1, 0]);
    b.quad(CARVED, at(l, r0, y0), at(r, r0, y0), at(r, r0, TOWER_EAVE), at(l, r0, TOWER_EAVE), n);
    b.quad('roof', at(l, r0, TOWER_EAVE, u - half * r0, 0), at(r, r0, TOWER_EAVE, u + half * r0, 0), at(r, r1, y1, u + half * r1, slope), at(l, r1, y1, u - half * r1, slope), [n[0], (r0 - r1) / (y1 - TOWER_EAVE), n[2]]);
  }

  // The lantern
  const t = TOWER, L = LANTERN, ring = (r, y, sides) => circle(t.x, t.z, r, sides).map(([x, z]) => [x, y, z]);
  const skirt = every(30, 6, 12); // in line with the cone's corners
  b.loft('steel', skirt.map((a) => at(a, r1, y1)), skirt.map((a) => at(a, L.r, L.y0)));
  b.loft(GLASS, ring(L.r, L.y0, 8), ring(L.r, L.y1, 8));
  b.flat('steel', circle(t.x, t.z, L.r + 0.05, 8), L.y0 + 0.01); // over the chinks between eight sides and thirty
  for (const [x, z] of circle(t.x, t.z, L.r, 8)) b.cylinder('steel', x, z, 0.05, L.y0, L.y1, { sides: 4, cap: false });
  b.flat('steel', circle(t.x, t.z, L.r + 0.2, 8), L.y1, -1);
  b.loft('steel', ring(L.r + 0.2, L.y1, 8), ring(L.r + 0.2, L.y1 + 0.1, 8));
  b.pyramid('steel', circle(t.x, t.z, L.r + 0.2, 8), L.y1 + 0.1, [t.x, L.top, t.z]);
  b.cylinder('steel', t.x, t.z, 0.06, L.top - 0.1, L.finial, { sides: 6, r1: 0.02 });
}

function chimney(b) {
  const { x0, x1, z0, z1, top } = CHIMNEY;
  const side = (p, q, y0) => panel(b, face(p, q), y0, top, ALL_BRICK);
  side([x0, z0], [x0, z1], START);
  side([x0, z1], [x1, z1], START);
  side([x1, z0], [x0, z0], START);
  side([x1, z1], [x1, z0], 21.6); // its back, above the tiles
  b.box(STONE, x0 - 0.12, x1 + 0.12, top, top + 0.25, z0 - 0.12, z1 + 0.12, { bottom: true });
  b.cylinder(DARK, (x0 + x1) / 2, (z0 + z1) / 2, 0.35, top + 0.25, 24.5, { sides: 10, r1: 0.28 });
}

// ---------- the south canopy ----------
function canopy(b) {
  const { x0, x1, z0, z1, y0, y1 } = CANOPY, w = 0.2;
  b.box(CARVED, x0, x0 + w, y0, y1, z0, z1, { bottom: true });
  b.box(CARVED, x1 - w, x1, y0, y1, z0, z1, { bottom: true });
  for (const z of [z0, z1 - w]) b.box(CARVED, x0 + w, x1 - w, y0, y1, z, z + w, { skip: 'left right', bottom: true });
  for (const z of spread(27, z0 + w, z1 - w)) b.box(CARVED, x0 + w, x1 - w, y0 + 0.05, y1 - 0.02, z - 0.04, z + 0.04, { skip: 'left right', bottom: true });
  for (const z of PIERS) {
    for (const [layer, from, to] of [[STONE, START, 1.35], [BRICK, 1.35, 3.05], [STONE, 3.05, y0]]) {
      b.box(layer, PIER.x0, PIER.x1, from, to, z - PIER.half, z + PIER.half, { skip: 'top' });
    }
  }
}

// ---------- walking ----------
const boxRing = (r) => rectangle(r.x0, r.x1, r.z0, r.z1);
const FRONT_ROOF_PLAN = { x0: FRONT.x0, x1: FRONT.x1 + 1, z0: FRONT.z0 - 1, z1: FRONT.z1 + 1 };
const towerRing = (r) => every(30, 6, 12).map((a) => onTower(a, r));

function collision(b) {
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1), low = CORNICE[1];
  const plinth = PLINTH.half;
  return [
    ringSolid(b, OUTLINE, -Infinity, low), // everything at the ground, in one piece
    // The columns' feet beside the plaza's arches and the portal
    ...ARCHES.flatMap((z) => [-1, 1].map((side) => z + side * ARCH.column)).map((z) => box({ x0: FRONT.x1, x1: FRONT.x1 + PLINTH.proud, z0: z - plinth, z1: z + plinth }, -Infinity, ARCH_SPRING)),
    ...[-1, 1].map((side) => PORTAL.mid + side * DOORWAY.column).map((x) => box({ x0: x - plinth, x1: x + plinth, z0: PORTAL.z, z1: PORTAL.z + PLINTH.proud }, -Infinity, DOORWAY.top - DOORWAY.w / 2)),
    ...PIERS.map((z) => box({ x0: PIER.x0, x1: PIER.x1, z0: z - PIER.half, z1: z + PIER.half }, -Infinity, CANOPY.y0)),
    box(CANOPY, CANOPY.y0, CANOPY.y1),
    // Overhead
    ringSolid(b, DECK_PLAN, low, DECK),
    ...EAVES.map((r) => box(r, EAVE.y0, EAVE.y1)),
    box(FRONT_ROOF_PLAN, COLONNADE, FRONT_ROOF),
    ...BOXES.map((r) => box(r, DECK, r.top)),
    box(CHIMNEY, low, CHIMNEY.top + 0.25),
    ringSolid(b, towerRing(TOWER.r), low, TOWER_EAVE),
    ...[[8, 23.2], [5, 24.65], [CONE.r1, LANTERN.top]].map(([r, top]) => ringSolid(b, towerRing(r), TOWER_EAVE, top)), // the cone, in steps inside its slope
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Sample Hall, ${name}`, from, to, 0, kind);
  const walk = (PIER.x1 + MAIN.x0) / 2, middle = ARCHES[1];
  return [
    go('under the south canopy, end to end', [walk, -30.4], [walk, -17.6]),
    go('between two canopy piers', [-115.4, -27.5], [walk, -27.5]),
    go('under the bridge to the Tutor Center', [-83.5, -52], [-92.5, -52]),
    go('between the north wall and the pergola', [-79.95, -23], [-79.95, -5]),
    go('plaza doors', [FRONT.x1 + 1.2, middle], [FRONT.x1 - 1.5, middle], 'blocked'),
    go('east portal', [PORTAL.mid, PORTAL.z + 1.2], [PORTAL.mid, PORTAL.z - 1.5], 'blocked'),
    go('south door', [walk, SOUTH_DOOR], [MAIN.x0 + 1.5, SOUTH_DOOR], 'blocked'),
    go('west door', [WEST_DOOR, MAIN.z0 - 1.2], [WEST_DOOR, MAIN.z0 + 1.5], 'blocked'),
    go('door beside the tower', [ALCOVE_DOOR, MAIN.alcove - 0.65], [ALCOVE_DOOR, MAIN.alcove + 1.5], 'blocked'),
  ];
}

export function buildSampleHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  brickWalls(b);
  roof(b);
  plazaFront(b);
  portal(b);
  tower(b);
  chimney(b);
  canopy(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(OUTLINE), covered = { height: CANOPY.y0, ring: scene(boxRing(CANOPY)) };
  return {
    height: LANTERN.top,
    collision: collision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffit
    roofs: [
      { height: 0.1, ring: outline },
      { height: DECK, ring: scene(DECK_PLAN) },
      { height: FRONT_ROOF, ring: scene(boxRing(FRONT_ROOF_PLAN)) },
      { height: TOWER_FRIEZE[1], ring: scene(towerRing(TOWER.r)) },
      ...BOXES.map((r) => ({ height: r.top, ring: scene(boxRing(r)) })),
      { height: CANOPY.y1, ring: covered.ring },
      covered,
    ],
    ceilings: [covered],
    paved: [covered.ring, scene(rectangle(FRONT.x1, -76.95, FRONT.z0, FRONT.z1))],
    passages: passages(b),
    minimap: [outline],
  };
}
