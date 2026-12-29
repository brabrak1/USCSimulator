// Charles Lee Powell Hall (USC code PHE): a six-story block with white window
// bays, deep white ledges over ribbon windows, four blank brick corner piers,
// and a low brick wing round its west and north sides. Built from USC's
// footprint and entrance points, LiDAR roof heights, street photographs and a
// 2024 aerial photograph (see LANDMARKS.md).
// Measured: the wall lines, the main roof (22.1 m), the wing (4.5 m), the
// doors' places, the rooftop box's plan (from the aerial, roughly).
// Read from photographs: the ledges and ribbons, the northeast and southwest
// piers' tops (24.6 m), the southeast pier's (22.3 to 22.9 m), the lettering.
// Guesses:
//   * the rooftop box's height (3 m) and plain white finish;
//   * the northwest pier's top, the west ledges' depth (copied from the east);
//   * the south wall's plane, its pane count and its 3.6 m brick line; the
//     wing's white band (3.6 to 4.5 m) and its coping's thickness;
//   * the northeast glazed slot (by symmetry), the slots' white surrounds;
//   * every door's size, and the look of the two that no photograph shows;
//   * the main entrance recess being open to the sky; gravel on the high roofs.
// Everything stands at y = 0 and all doors are shut. Left out: the wall lamp
// and small dark panel on the wing's end wall, any steps, small roof equipment.
import { Builder, rectangle } from './kit.js';
import { wall, banded } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'powellBrick', WHITE = 'offWhite', FLAT = 'gravel', WING_FLAT = 'redStone', BAR = 'darkFrame';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // walls standing on a roof start this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const CORE = { x0: -294.95, x1: -274.57, z0: -212.5, z1: -194.04 };
const EAST_BAY = { x0: -289.4, x1: -280.0, z0: -194.04, z1: -191.72 };
const WEST_BAY = { x0: -289.4, x1: -280.0, z0: -214.91, z1: -212.5 };
const NE = { x0: -278.44, x1: -273.08, z0: -195.64, z1: -192.72 }; // the four piers
const SW = { x0: -296.46, x1: -291.07, z0: -213.88, z1: -210.89 };
const SE = { x0: -295.3, x1: -291.08, z0: -194.14, z1: -192.55 };
const NW = { x0: -278.44, x1: -274.3, z0: -213.88, z1: -212.3 };
const WING = { south: -289.4, north: -272.05, west: -223.8, end: -200.07 }; // end: its wall in the entrance recess
const BOX = { x0: -287.7, x1: -278.5, z0: -209.7, z1: -200.4 }; // on the main roof

// ---------- heights ----------
const ROOF = 22.1, LOW_TOP = 22.9, HIGH_TOP = 24.6, BOX_TOP = ROOF + 3;
const BRICK_LINE = 3.6, WING_DECK = 4.2, WING_TOP = 4.5, COPING = 0.25;
const LEDGES = [8.2, 11.5, 14.8, 18.1, 21.4], LEDGE = 0.4; // tops; thickness
const SILL = 2.3; // a ribbon's sill below its ledge's top; its head is the ledge's underside

// The four rows of ledges: plan, and the sides that lie against a wall
const LEDGE_ROWS = [
  [{ x0: -289.0, x1: -280.47, z0: EAST_BAY.z1, z1: -190.5 }, 'back'],
  [{ x0: -289.0, x1: -280.47, z0: -216.13, z1: WEST_BAY.z0 }, 'front'],
  [{ x0: -296.05, x1: CORE.x0, z0: SW.z1, z1: SE.z0 }, 'right back'], // its west end meets the southwest pier
  [{ x0: CORE.x1, x1: -273.47, z0: NW.z1, z1: NE.z0 }, 'left front'], // its east end meets the northeast pier
];

// ---------- openings (mid: their middle on the plan) ----------
const ribbons = (from, to, across) => LEDGES.map((top) => ({
  mid: (from + to) / 2, w: to - from, y: top - SILL, h: SILL - LEDGE,
  depth: 0.15, fill: 'glassLight', reveal: WHITE, bars: { across }, barLayer: BAR, barWidth: 0.04,
}));
const BAY_RIBBONS = ribbons(-288.95, -280.5, 6);
const SOUTH_RIBBONS = ribbons(-210.75, -194.3, 12);
const NORTH_RIBBONS = ribbons(-212.15, -195.8, 12);
const MAIN_DOOR = { mid: -197.85, y: GROUND, w: 2.4, h: 3.2 - GROUND, depth: 0.15, fill: 'glass', reveal: BRICK, bars: { across: 2 }, barLayer: BAR };
const TRANSOM = 2.2;
const SLOT_DOOR = { mid: -290.24, y: GROUND, w: 1.1, h: 2.2 - GROUND, depth: 0.1, fill: 'door', reveal: WHITE };
const PIER_DOOR = { mid: -295.18, y: GROUND, w: 1.0, h: 2.2 - GROUND, depth: 0.1, fill: 'door', reveal: BRICK };

// The dark slots' back walls: [from, to] as seen from outside, foot, the glass's
// middle and sill. out: the way they face along z.
const SLOT_GLASS = { w: 1.4, top: 21.5, depth: 0.15 };
const SLOTS = [
  { from: EAST_BAY.x1, to: NE.x0, z: CORE.z1, out: 1, low: GROUND, mid: -279.22, y: 0.1 },
  { from: SE.x1, to: EAST_BAY.x0, z: CORE.z1, out: 1, low: GROUND, mid: -290.24, y: 0.1 },
  { from: NW.x0, to: WEST_BAY.x1, z: CORE.z0, out: -1, low: WING_DECK - LAP, mid: -279.22, y: 4.6 },
  { from: WEST_BAY.x0, to: SW.x1, z: CORE.z0, out: -1, low: GROUND, mid: -290.24, y: 2.5, door: SLOT_DOOR },
];

// ---------- helpers ----------
const box = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// Openings given by their place on the plan, measured along a wall instead
const along = (openings, from, way) => openings.map((o) => ({ ...o, at: (o.mid - from) * way }));

// One side of a block that stands partly on the core: from `low` outside the
// core's walls, and only from the main roof up where it stands inside them
function side(b, layer, from, to, low, top, openings = []) {
  const axis = from[0] === to[0] ? 1 : 0, way = Math.sign(to[axis] - from[axis]);
  const spans = [[CORE.x0, CORE.x1], [CORE.z0, CORE.z1]], [lo, hi] = spans[axis], [near, far] = spans[1 - axis];
  const start = from[axis], end = to[axis], level = from[1 - axis] >= near && from[1 - axis] <= far;
  const cuts = level ? [lo, hi].filter((v) => (v - start) * (v - end) < 0).sort((p, q) => (p - q) * way) : [];
  const stops = [start, ...cuts, end], at = (v) => (axis ? [from[0], v] : [v, from[1]]);
  for (let i = 1; i < stops.length; i++) {
    const p = stops[i - 1], q = stops[i], middle = (p + q) / 2;
    const inside = level && middle > lo && middle < hi;
    wall(b, layer, at(p), at(q), inside ? ROOF - LAP : low, top, along(openings, p, way));
  }
}

// A pier or bay: four sides and a flat roof. low: where its sides start (south: that side alone)
function block(b, layer, { x0, x1, z0, z1 }, top, { low = GROUND, south = low, east = [], west = [] } = {}) {
  side(b, layer, [x0, z1], [x1, z1], low, top, east);
  side(b, layer, [x1, z1], [x1, z0], low, top);
  side(b, layer, [x1, z0], [x0, z0], low, top, west);
  side(b, layer, [x0, z0], [x0, z1], south, top);
  b.flat(FLAT, box({ x0, x1, z0, z1 }), top);
}

// ---------- the parts ----------
function core(b) {
  const { x0, x1 } = CORE, zones = (low, high) => [[low, BRICK_LINE, BRICK], [BRICK_LINE, high, WHITE]];
  // South wall, between its two piers
  banded(b, zones(GROUND, ROOF), [x0, SW.z1], [x0, SE.z0], along(SOUTH_RIBBONS, SW.z1, 1));
  // North wall: the entrance recess, the strip above the wing's roof, then the windows
  banded(b, zones(GROUND, WING_TOP), [x1, NE.z0], [x1, WING.end], along([MAIN_DOOR], NE.z0, -1));
  wall(b, WHITE, [x1, WING.end], [x1, NW.z1], WING_DECK - LAP, WING_TOP);
  wall(b, WHITE, [x1, NE.z0], [x1, NW.z1], WING_TOP, ROOF, along(NORTH_RIBBONS, NE.z0, -1));
  // The bar between the main doors and the glass over them
  const glass = x1 - MAIN_DOOR.depth, half = MAIN_DOOR.w / 2;
  b.box(BAR, glass, glass + 0.06, TRANSOM - 0.05, TRANSOM + 0.05, MAIN_DOOR.mid - half, MAIN_DOOR.mid + half, { skip: 'left', bottom: true });

  for (const s of SLOTS) {
    const way = Math.sign(s.to - s.from), pane = { mid: s.mid, y: s.y, w: SLOT_GLASS.w, h: SLOT_GLASS.top - s.y, depth: SLOT_GLASS.depth, fill: 'glass', reveal: WHITE };
    wall(b, WHITE, [s.from, s.z], [s.to, s.z], s.low, ROOF, along(s.door ? [pane, s.door] : [pane], s.from, way));
    const back = s.z - s.out * SLOT_GLASS.depth, front = back + s.out * 0.06;
    for (const top of LEDGES) {
      const y = top - LEDGE / 2;
      b.box(BAR, s.mid - SLOT_GLASS.w / 2, s.mid + SLOT_GLASS.w / 2, y - 0.06, y + 0.06, Math.min(back, front), Math.max(back, front), { skip: s.out > 0 ? 'back' : 'front', bottom: true });
    }
  }

  b.flat(FLAT, box(CORE), ROOF);
  b.box(WHITE, BOX.x0, BOX.x1, ROOF, BOX_TOP, BOX.z0, BOX.z1);
}

function baysAndPiers(b) {
  const onWing = WING_DECK - LAP;
  block(b, WHITE, EAST_BAY, LOW_TOP, { east: BAY_RIBBONS });
  // The west bay's south side continues the wing's south wall upward
  block(b, WHITE, WEST_BAY, LOW_TOP, { low: onWing, south: WING_TOP, west: BAY_RIBBONS });
  block(b, BRICK, NE, HIGH_TOP);
  block(b, BRICK, SW, HIGH_TOP, { west: [PIER_DOOR] });
  block(b, BRICK, SE, LOW_TOP);
  block(b, BRICK, NW, LOW_TOP, { low: onWing });
  for (const [r, skip] of LEDGE_ROWS) {
    for (const top of LEDGES) b.box(WHITE, r.x0, r.x1, top - LEDGE, top, r.z0, r.z1, { skip, bottom: true });
  }
  b.sign('CHARLES LEE POWELL HALL', [-276.85, NE.z1], [-273.6, NE.z1], 2.8, 3.05, '#1E1E20', true, 'sans');
}

// The wing's edge where it meets the tower, from the west bay round to the entrance recess
const WING_INNER = [
  [WEST_BAY.x1, WEST_BAY.z0], [WEST_BAY.x1, CORE.z0], [NW.x0, CORE.z0], [NW.x0, NW.z0], [NW.x1, NW.z0], [NW.x1, NW.z1], [CORE.x1, NW.z1],
];
// Its free edge from the recess round to the west bay, `d` in from the outer walls
const wingEdge = (d) => [
  [CORE.x1, WING.end - d], [WING.north - d, WING.end - d], [WING.north - d, WING.west + d], [WING.south + d, WING.west + d], [WING.south + d, WEST_BAY.z0],
];
const WING_PLAN = [...wingEdge(0), ...WING_INNER];

function wing(b) {
  const outer = wingEdge(0), inner = wingEdge(COPING);
  const zones = [[GROUND, BRICK_LINE, BRICK], [BRICK_LINE, WING_TOP, WHITE]];
  for (let i = 1; i < outer.length; i++) {
    const p = outer[i - 1], q = outer[i], ip = inner[i - 1], iq = inner[i];
    // The south wall runs on under the west bay, as far as the slot's back wall
    banded(b, zones, p, i === outer.length - 1 ? [WING.south, CORE.z0] : q);
    b.quad(WHITE, [p[0], WING_TOP, p[1]], [q[0], WING_TOP, q[1]], [iq[0], WING_TOP, iq[1]], [ip[0], WING_TOP, ip[1]], [0, 1, 0]);
    wall(b, WHITE, iq, ip, WING_DECK - LAP, WING_TOP);
  }
  b.flat(WING_FLAT, [...inner, ...WING_INNER], WING_DECK);
}

// ---------- walking ----------
// The core without the corners that its piers take up, so that no two solids overlap on the ground
const CORE_PLAN = [
  [CORE.x0, SE.z0], [SE.x1, SE.z0], [SE.x1, CORE.z1], [NE.x0, CORE.z1], [NE.x0, NE.z0], [CORE.x1, NE.z0],
  [CORE.x1, NW.z1], [NW.x0, NW.z1], [NW.x0, CORE.z0], [SW.x1, CORE.z0], [SW.x1, SW.z1], [CORE.x0, SW.z1],
];
const BLOCKS = [[EAST_BAY, LOW_TOP], [WEST_BAY, LOW_TOP], [NE, HIGH_TOP], [SW, HIGH_TOP], [SE, LOW_TOP], [NW, LOW_TOP]];

// The whole building's edge on the ground. The three slots and the entrance recess lie outside it.
const OUTLINE = [
  [SE.x0, SE.z1], [SE.x1, SE.z1], [SE.x1, CORE.z1], [EAST_BAY.x0, CORE.z1], [EAST_BAY.x0, EAST_BAY.z1], [EAST_BAY.x1, EAST_BAY.z1], [EAST_BAY.x1, CORE.z1],
  [NE.x0, CORE.z1], [NE.x0, NE.z1], [NE.x1, NE.z1], [NE.x1, NE.z0], [CORE.x1, NE.z0],
  [CORE.x1, WING.end], [WING.north, WING.end], [WING.north, WING.west], [WING.south, WING.west], [WING.south, CORE.z0],
  [SW.x1, CORE.z0], [SW.x1, SW.z0], [SW.x0, SW.z0], [SW.x0, SW.z1], [CORE.x0, SW.z1], [CORE.x0, SE.z0], [SE.x0, SE.z0],
];

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Powell Hall, ${name}`, from, to, 0, kind);
  const door = MAIN_DOOR.mid, [ne, se, , sw] = SLOTS.map((s) => s.mid);
  return [
    go('main entrance recess', [-270.6, door], [-273.9, door]),
    go('main doors', [-273.9, door], [-275.9, door], 'blocked'),
    go('northeast slot', [ne, -190.2], [ne, -193.5]),
    go('southeast slot', [se, -190.2], [se, -193.5]),
    go('southwest slot', [sw, -215.4], [sw, -213.1]),
    go('southwest slot door', [sw, -213.1], [sw, -211.3], 'blocked'),
    go('southwest pier door', [PIER_DOOR.mid, -215.2], [PIER_DOOR.mid, -212.6], 'blocked'),
  ];
}

export function buildPowellHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  core(b);
  baysAndPiers(b);
  wing(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  return {
    height: BOX_TOP,
    collision: [
      ringSolid(b, CORE_PLAN, -Infinity, ROOF),
      ringSolid(b, WING_PLAN, -Infinity, WING_TOP),
      ...BLOCKS.map(([r, top]) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, -Infinity, top)),
      boxSolid(b, BOX.x0, BOX.x1, BOX.z0, BOX.z1, ROOF, BOX_TOP),
    ],
    // The whole outline first, so no surveyed tree stands inside it, however short.
    // The ledges' undersides last: no tall tree grows up through them.
    roofs: [
      { height: 0.1, ring: scene(OUTLINE) },
      { height: WING_TOP, ring: scene(WING_PLAN) }, { height: ROOF, ring: scene(CORE_PLAN) },
      ...BLOCKS.map(([r, height]) => ({ height, ring: scene(box(r)) })),
      { height: BOX_TOP, ring: scene(box(BOX)) },
      ...LEDGE_ROWS.map(([r]) => ({ height: LEDGES[0] - LEDGE, ring: scene(box(r)) })),
    ],
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
