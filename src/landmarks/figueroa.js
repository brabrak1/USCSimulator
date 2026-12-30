// Figueroa Building (USC code FIG): a plain two-story red brick box with strip
// windows on the upper floor, a thin ledge below them on the south and east
// fronts, and a low metal-capped parapet.
// Built from USC's footprint, three street directions (southwest, east, north)
// and an aerial photograph (see LANDMARKS.md).
// Measured: the outline (its corners are out of square by up to 3 cm, drawn
// straight here), the parapet's top, the main roof (LiDAR, 6.1), where the east
// door and the two west doors stand.
// Read from the photographs, to about 0.3-0.5 m: all windows, the ledge's
// height, the east entrance's size and transom.
// Guesses:
//   * the ledge's depth, the parapet's thickness, all colors;
//   * the west openings' size and panes, and that the south ground floor is
//     blank behind its hedge;
//   * the panes of the two north openings; no others were seen on that side;
//   * the rooftop units' sizes (places from the aerial, tops near LiDAR's 8.4).
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'parksideBrick', LEDGE_STONE = 'castStone', METAL = 'paleGranite', PALE = 'plazaPale', DARK = 'darkFrame';

// Campus-grid meters: x toward campus north, z toward campus east
const SOUTH = 89.96, NORTH = 109.72, WEST = 335.55, EAST = 353.8;
const GROUND = -0.02, DECK = 6.1, CAP = 7.2, TOP = 7.3; // walls start 2 cm down; CAP: the coping's underside
const PARAPET = 0.3, LIP = 0.03; // the parapet's thickness; how far the coping stands proud
const LEDGE = { y0: 3.3, y1: 3.5, depth: 0.35 };

// ---------- openings ----------
// from, to: campus-grid ends along the wall. lights: panes side by side;
// rails: heights of level bars between them.
const strip = (from, to) => ({ from, to, y: 4.2, top: 5.1, lights: 4, metal: PALE });
const westWindow = (x) => ({ from: x - 0.475, to: x + 0.475, y: 0.1, top: 2.4, lights: 2, rails: [0.87, 1.63], metal: DARK });
const westDoor = (x) => ({ from: x - 0.475, to: x + 0.475, y: 0, top: 2.4, rails: [1.0, 2.05], metal: DARK });
const EAST_DOOR = 100.4, WEST_DOORS = [97.1, 106.9]; // USC entrances 116, 114 and 115

// Each wall runs left to right as seen from outside; `along` turns a
// campus-grid position into meters from its left end
const WALLS = [
  { // south
    a: [SOUTH, WEST], c: [SOUTH, EAST], along: (z) => z - WEST,
    openings: [strip(336.9, 340.8), strip(342.4, 346.4), strip(347.9, 351.9)],
  },
  { // east, with the glazed entrance under the ledge
    a: [SOUTH, EAST], c: [NORTH, EAST], along: (x) => x - SOUTH,
    openings: [
      strip(90.7, 95.5), strip(97.2, 102.0), strip(103.5, 108.3),
      { from: EAST_DOOR - 0.625, to: EAST_DOOR + 0.625, y: 0, top: 3.0, rails: [2.4], metal: PALE },
    ],
  },
  { // north: one opening above the other at the west end
    a: [NORTH, EAST], c: [NORTH, WEST], along: (z) => EAST - z,
    openings: [
      { from: 336.8, to: 339.1, y: 4.0, top: 5.2, lights: 3, metal: DARK },
      { from: 336.8, to: 339.1, y: 1.0, top: 2.75, lights: 3, metal: DARK },
    ],
  },
  { // west: blank above
    a: [NORTH, WEST], c: [SOUTH, WEST], along: (x) => NORTH - x,
    openings: [westWindow(92.7), westWindow(103), ...WEST_DOORS.map(westDoor)],
  },
];
const DEPTH = 0.12, BAR = 0.06; // how far the glass is set back; the frames' width

// Air handlers on the roof: x0, x1, z0, z1, top
const UNITS = [
  [102.8, 104.6, 348.0, 350.0, 8.4],
  [105.2, 106.7, 345.2, 347.2, 8.3],
  [107.2, 108.8, 343.2, 345.2, 8.1],
  [97.2, 98.8, 346.8, 348.4, 7.9],
];

// ---------- the parts ----------
// A wall with its openings, each framed all round just in front of the glass
function facade(b, { a, c, along, openings }) {
  const cut = openings.map((o) => {
    const s = [along(o.from), along(o.to)];
    return { ...o, at: (s[0] + s[1]) / 2, w: Math.abs(s[1] - s[0]), h: o.top - o.y, depth: DEPTH, fill: 'glassLight', reveal: o.metal };
  });
  wall(b, BRICK, a, c, GROUND, CAP, cut);

  const length = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / length, dz = (c[1] - a[1]) / length;
  const bar = (layer, s0, s1, y0, y1, back) => {
    const p = (s, y) => [a[0] + dx * s + dz * back, y, a[1] + dz * s - dx * back];
    b.quad(layer, p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), [-dz, 0, dx]);
  };
  for (const { at, w, y, top, lights = 1, rails = [], metal } of cut) {
    const left = at - w / 2, right = at + w / 2;
    for (let i = 0; i <= lights; i++) {
      const s = left + ((w - BAR) * i) / lights;
      bar(metal, s, s + BAR, y, top, DEPTH - 0.03);
    }
    for (const low of [y, ...rails, top - BAR]) bar(metal, left, right, low, low + BAR, DEPTH - 0.04);
  }
}

// The ledge: along the south wall, round the southeast corner and along the east wall
function ledge(b) {
  const { y0, y1, depth } = LEDGE;
  b.box(LEDGE_STONE, SOUTH - depth, SOUTH, y0, y1, WEST, EAST + depth, { skip: 'right', bottom: true });
  b.box(LEDGE_STONE, SOUTH, NORTH, y0, y1, EAST, EAST + depth, { skip: 'left back', bottom: true });
}

function roof(b) {
  const x0 = SOUTH + PARAPET, x1 = NORTH - PARAPET, z0 = WEST + PARAPET, z1 = EAST - PARAPET;
  b.flat('gravel', rectangle(x0, x1, z0, z1), DECK);
  const inner = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  inner.forEach((p, i) => wall(b, BRICK, p, inner[(i + 1) % 4], DECK - 0.05, CAP));
  // The coping: two full lengths, and two between them
  for (const [a, c] of [[SOUTH - LIP, x0 + LIP], [x1 - LIP, NORTH + LIP]]) b.box(METAL, a, c, CAP, TOP, WEST - LIP, EAST + LIP, { bottom: true });
  for (const [a, c] of [[WEST - LIP, z0 + LIP], [z1 - LIP, EAST + LIP]]) b.box(METAL, x0 + LIP, x1 - LIP, CAP, TOP, a, c, { skip: 'left right', bottom: true });
  for (const [a, c, d, e, top] of UNITS) b.box('stuccoPale', a, c, DECK, top, d, e);
}

export function buildFigueroa({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const side of WALLS) facade(b, side);
  ledge(b);
  roof(b);

  const outline = rectangle(SOUTH, NORTH, WEST, EAST).map(([x, z]) => b.toScene(x, z));
  const { y0, y1, depth } = LEDGE;
  const shut = (name, from, to) => passage(b, `Figueroa Building, ${name}`, from, to, 0, 'blocked');
  return {
    height: TOP,
    collision: [
      boxSolid(b, SOUTH, NORTH, WEST, EAST, -Infinity, TOP),
      boxSolid(b, SOUTH - depth, SOUTH, WEST, EAST + depth, y0, y1),
      boxSolid(b, SOUTH, NORTH, EAST, EAST + depth, y0, y1),
      ...UNITS.map(([a, c, d, e, top]) => boxSolid(b, a, c, d, e, TOP, top)),
    ],
    roofs: [{ height: 0.1, ring: outline }, { height: TOP, ring: outline }],
    passages: [
      shut('east door', [EAST_DOOR, EAST + 1.2], [EAST_DOOR, EAST - 1.2]),
      ...WEST_DOORS.map((x, i) => shut(`west door ${i + 1}`, [x, WEST - 1.2], [x, WEST + 1.2])),
    ],
    minimap: [outline],
  };
}
