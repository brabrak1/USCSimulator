// David X. Marks Tower (USC code DMT): an eight-story dormitory slab with ten
// brick piers on each long side, pale spandrels and three-light windows between
// them, blank brick ends, a glazed strip at each corner, a thin canopy over the
// ground floor and a brick penthouse. Built from USC's footprint and entrance
// points, LiDAR roof heights, an aerial and street photographs from three
// directions only: north, northeast and west (see LANDMARKS.md).
// Measured: the outline, the piers' places, the roof deck (22.9 m), the
// penthouse's top (27.8 m), the three east posts.
// Read from photographs, about 0.4 m overall: the parapet (24.3 m), seven window
// rows 2.8 m apart, the canopy's height and south edge, the south corner strips'
// depth, the penthouse's south face, the two kinds of bay.
// Guesses:
//   * the spandrels' fold (0.3 m), the windows' depth (0.4 m), the window widths
//     on the south, where the flat bays widen on the north;
//   * the whole southeast corner and the lower east end (copied from the west);
//   * the north canopy's projection (copied from the south), and the slab that
//     joins the canopies round the east end;
//   * the ground floor's glass, every door's size and look, and the exact place
//     of the south doors (the surveyed points are up to 2.5 m away);
//   * the parapets' thickness and backs, the corner railing's bars, all colors.
// Everything stands at y = 0 and all doors are shut. Left out: the north terrace
// with its steps and ramp, and the low wall on the south (sizes unknown).
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'marksBrick', PALE = 'offWhite', FLAT = 'gravel', METAL = 'steel', GLASS = 'glassLight', DARK_GLASS = 'glass';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // what stands on the roof starts this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. The east
// end mirrors the west one: z becomes MIRROR - z.
const MIRROR = 638.75;
const PIER_Z0 = 302.1, PIER_Z1 = 336.65; // the outer sides of the end piers
const PIERS = [302.55, 306.25, 310.0, 313.75, 317.5, 321.2, 324.95, 328.75, 332.5, 336.15].map((z, i) => [
  i === 0 ? PIER_Z0 : z - 0.475, i === 9 ? PIER_Z1 : z + 0.475,
]);
const BAYS = PIERS.slice(1).map(([z], i) => [PIERS[i][1], z]); // the gaps between them, from the west

// A face looks south (s -1) or north (s 1). x is its outermost plane; depths (d)
// are measured from there into the building.
const SOUTH = { s: -1, x: 54.95, flatLow: 2 }; // flatLow: the bay that is flat on its lower rows only
const NORTH = { s: 1, x: 67.55, flatLow: 6 };
const SOUTH_STRIP = { s: -1, x: 56.9 }, NORTH_STRIP = { s: 1, x: 67.1 }; // the corner strips' glass

const END = [[56.65, 299.5], [61.4, 298.75], [66.6, 299.6], [67.1, 299.85]]; // the west end wall's outer face
const JAMB = 299.9; // where the recess begins behind the end wall's south edge
const END_BACK = 300.15; // the inside of its parapet
const east = (points) => points.map(([x, z]) => [x, MIRROR - z]).reverse();
const NORTH_WEST = [[67.1, PIER_Z0], [67.55, PIER_Z0]];
const RECESS = [[54.95, PIER_Z0], [56.9, PIER_Z0], [56.9, JAMB], [56.65, JAMB]]; // the southwest corner, open to the sky
const OUTLINE = [...RECESS, ...END, ...NORTH_WEST, ...east(NORTH_WEST), ...east(END), ...east(RECESS)];
const PENTHOUSE = { x0: 57.5, x1: 64.3, z0: 312.7, z1: 324.2 };

// ---------- heights ----------
const CANOPY_FOOT = 3.0, CANOPY_TOP = 3.25;
const STORY = 2.8, WINDOW = 1.4;
const ROWS = Array.from({ length: 7 }, (_, r) => 4.3 + STORY * r); // window sills: 4.3 to 21.1
const PANEL_FOOT = 22.5, TOP = 24.3, DECK = 22.9, PENTHOUSE_TOP = 27.8;
const STRIP_TOP = 23.3; // the north strips' glass, with a railing above
const LOW_ROWS = 4; // the rows on which the flat bays widen by one
const JOG = ROWS[LOW_ROWS - 1] + WINDOW; // 14.1

// ---------- depths ----------
const FRAME_D = 0.45, GLASS_D = 0.47; // window frames and glass
const FLAT_D = 0.05; // a flat spandrel's face
const FOLD = { edge: 0.33, crease: 0.03 }; // a folded one's, at its sides and at mid-bay
const LINING = 0.2; // the front of the pale strips lining the piers of a folded bay
const PARAPET = 0.65; // the parapet's back
const WALL_D = 0.35; // the ground floor's wall
const RECESS_BACK = 57.2; // the back of the parapet round the south recesses

const WINDOW_W = 2.4;

// ---------- canopy ----------
// One slab along the south, round the east end and along the north, where it
// stops against Pardee Tower's corner (z 301.26)
const SLAB = { x0: 53.75, x1: 68.75, z0: 299.5, z1: 342.5, north: 301.3 };
// south, north: its inner edges between the piers. The drawn slab goes in to the
// ground floor's glass (in line with the strips' on the north); its solid stops
// at the main one.
const slabRing = (south, north) => [
  [SLAB.x0, SLAB.z0], [SLAB.x0, SLAB.z1], [SLAB.x1, SLAB.z1], [SLAB.x1, SLAB.north], [67.1, SLAB.north],
  ...(north > 67.2 ? [[67.1, PIER_Z0], [north, PIER_Z0], [north, PIER_Z1], [67.1, PIER_Z1]] : []),
  ...east(END), [56.65, MIRROR - JAMB], [56.9, MIRROR - JAMB], [56.9, PIER_Z1],
  [south, PIER_Z1], [south, PIER_Z0], [56.9, PIER_Z0], [56.9, JAMB], [56.65, JAMB], [56.65, SLAB.z0],
];
const SLAB_DRAWN = slabRing(SOUTH.x + FRAME_D, NORTH.x - FRAME_D);
const SLAB_SOLID = slabRing(SOUTH.x, NORTH.x);
const POSTS = [62.9, 65.6, 68.3], POST_Z = 342.2, POST = 0.15; // POST: half their width

// ---------- ground-floor openings (mid: their middle on the plan) ----------
const pane = (z0, z1, y0 = 0.3, y1 = 2.8, more = {}) => ({ mid: (z0 + z1) / 2, w: z1 - z0, y: y0, h: y1 - y0, depth: 0.1, fill: GLASS, reveal: METAL, ...more });
const leaf = (mid, w, more = {}) => pane(mid - w / 2, mid + w / 2, 0, 2.2, { door: true, ...more });
const MAIN_DOOR = 319.35, SIDE_DOOR = 311.2, SET_BACK = { depth: 0.3, reveal: PALE };
const MAIN_ENTRANCE = [
  leaf(MAIN_DOOR, 1.8, { ...SET_BACK, split: true }),
  pane(MAIN_DOOR - 0.9, MAIN_DOOR + 0.9, 2.28, 2.8, SET_BACK),
  pane(MAIN_DOOR - 1.25, MAIN_DOOR - 0.95), pane(MAIN_DOOR + 0.95, MAIN_DOOR + 1.25),
];
const SIDE_ENTRANCE = [leaf(SIDE_DOOR, 0.95), pane(SIDE_DOOR - 0.475, SIDE_DOOR + 0.475, 2.28, 2.8), pane(311.8, 313.1)];
const middle = ([z0, z1]) => (z0 + z1) / 2;
const shopfront = (bay) => [pane(middle(bay) - WINDOW_W / 2, middle(bay) + WINDOW_W / 2, 0.3, 2.8, { split: true })];
const groundBay = (face, i) => (i === 4 ? MAIN_ENTRANCE : i === 2 && face === SOUTH ? SIDE_ENTRANCE : shopfront(BAYS[i]));
const CORNERS = [
  { strip: SOUTH_STRIP, z0: JAMB, z1: PIER_Z0, openings: [pane(300.025, 300.775), leaf(301.45, 0.95)] },
  { strip: SOUTH_STRIP, z0: PIER_Z1, z1: MIRROR - JAMB, openings: [leaf(337.3, 0.95), pane(337.975, 338.725)] },
  { strip: NORTH_STRIP, z0: END_BACK, z1: PIER_Z0, openings: [pane(300.3, 302.0)] },
  { strip: NORTH_STRIP, z0: PIER_Z1, z1: MIRROR - END_BACK, openings: [pane(336.8, 337.4), leaf(338, 0.95)] },
];

// ---------- helpers ----------
const at = (f, z, y, d) => [f.x - f.s * d, y, z];

// An upright piece of a face at depth d
const panel = (b, layer, f, z0, z1, y0, y1, d = 0) => b.quad(layer, at(f, z0, y0, d), at(f, z1, y0, d), at(f, z1, y1, d), at(f, z0, y1, d), [f.s, 0, 0]);
// An upright piece running into the building at z, looking east (out 1) or west (-1)
const side = (b, layer, f, z, out, d0, d1, y0, y1) => b.quad(layer, at(f, z, y0, d0), at(f, z, y0, d1), at(f, z, y1, d1), at(f, z, y1, d0), [0, 0, out]);
// A level piece, looking up (1) or down (-1)
const level = (b, layer, f, z0, z1, d0, d1, y, up) => b.quad(layer, at(f, z0, y, d0), at(f, z1, y, d0), at(f, z1, y, d1), at(f, z0, y, d1), [0, up, 0]);

// A flat metal frame round a pane, with uprights at the given places
function frame(b, f, z0, z1, y0, y1, d, uprights = [], width = 0.06) {
  panel(b, METAL, f, z0, z0 + width, y0, y1, d);
  panel(b, METAL, f, z1 - width, z1, y0, y1, d);
  panel(b, METAL, f, z0 + width, z1 - width, y0, y0 + width, d);
  panel(b, METAL, f, z0 + width, z1 - width, y1 - width, y1, d);
  for (const z of uprights) panel(b, METAL, f, z - width / 2, z + width / 2, y0 + width, y1 - width, d);
}

// The ground floor's wall between z0 and z1 at depth d, with its glass and doors
function groundWall(b, f, d, z0, z1, openings) {
  const x = f.x - f.s * d, from = f.s < 0 ? z0 : z1, to = f.s < 0 ? z1 : z0;
  wall(b, PALE, [x, from], [x, to], GROUND, CANOPY_FOOT, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })));
  for (const o of openings) {
    frame(b, f, o.mid - o.w / 2, o.mid + o.w / 2, o.y, o.y + o.h, d + o.depth - 0.02, o.split ? [o.mid] : [], o.door ? 0.1 : 0.06);
  }
}

// ---------- the long faces ----------
const isFlat = (f, bay, row) => (bay >= 3 && bay <= 5) || (bay === f.flatLow && row < LOW_ROWS);

// A pale band across a bay, in front of the glass: flat, or folded out to an
// upright crease at mid-bay. back: how deep its top and underside run.
function spandrel(b, f, folded, z0, z1, y0, y1, back, underside) {
  if (!folded) {
    panel(b, PALE, f, z0, z1, y0, y1, FLAT_D);
    level(b, PALE, f, z0, z1, FLAT_D, back, y1, 1);
    if (underside) level(b, PALE, f, z0, z1, FLAT_D, back, y0, -1);
    return;
  }
  const mid = (z0 + z1) / 2, { edge, crease } = FOLD, out = edge - crease, half = (z1 - z0) / 2;
  b.quad(PALE, at(f, z0, y0, edge), at(f, mid, y0, crease), at(f, mid, y1, crease), at(f, z0, y1, edge), [f.s * half, 0, -out]);
  b.quad(PALE, at(f, mid, y0, crease), at(f, z1, y0, edge), at(f, z1, y1, edge), at(f, mid, y1, crease), [f.s * half, 0, out]);
  const plan = [[z0, back], [z0, edge], [mid, crease], [z1, edge], [z1, back]].map(([z, d]) => [f.x - f.s * d, z]);
  b.flat(PALE, plan, y1, 1);
  if (underside) b.flat(PALE, plan, y0, -1);
}

function windowRow(b, f, z0, z1, y) {
  const q = (z1 - z0) / 4, top = y + WINDOW; // a wide middle light between two narrow ones, which look darker
  panel(b, DARK_GLASS, f, z0, z0 + q, y, top, GLASS_D);
  panel(b, GLASS, f, z0 + q, z1 - q, y, top, GLASS_D);
  panel(b, DARK_GLASS, f, z1 - q, z1, y, top, GLASS_D);
  frame(b, f, z0, z1, y, top, FRAME_D, [z0 + q, z1 - q]);
}

function bay(b, f, i) {
  const [g0, g1] = BAYS[i], w0 = middle(BAYS[i]) - WINDOW_W / 2, w1 = w0 + WINDOW_W;
  groundWall(b, f, WALL_D, g0, g1, groundBay(f, i));
  for (let r = 0; r <= ROWS.length; r++) { // the last band is the parapet's
    const flat = isFlat(f, i, r), last = r === ROWS.length;
    const y0 = r ? ROWS[r - 1] + WINDOW : CANOPY_TOP, y1 = last ? TOP : ROWS[r];
    spandrel(b, f, !flat, flat ? g0 : w0, flat ? g1 : w1, y0, y1, last ? PARAPET : GLASS_D, r > 0);
    if (last) continue;
    windowRow(b, f, w0, w1, y1);
    if (flat) for (const [z0, z1] of [[g0, w0], [w1, g1]]) panel(b, PALE, f, z0, z1, y1, y1 + WINDOW, FRAME_D);
  }
  // Pale strips lining the piers wherever the bay is folded
  if (isFlat(f, i, ROWS.length)) return;
  const foot = i === f.flatLow ? JOG : CANOPY_TOP;
  for (const [z0, z1, glassSide, out] of [[g0, w0, w0, 1], [w1, g1, w1, -1]]) {
    panel(b, PALE, f, z0, z1, foot, TOP, LINING);
    side(b, PALE, f, glassSide, out, LINING, GLASS_D, foot, TOP);
    level(b, PALE, f, z0, z1, LINING, PARAPET, TOP, 1);
    if (foot === JOG) level(b, PALE, f, z0, z1, LINING, GLASS_D, foot, -1);
  }
}

function longFace(b, f) {
  PIERS.forEach(([z0, z1], i) => {
    panel(b, BRICK, f, z0, z1, GROUND, TOP);
    // The end piers' outer sides run back to the corner strips and the parapet's back
    const corner = f === SOUTH ? SOUTH_STRIP.x - SOUTH.x : PARAPET;
    side(b, BRICK, f, z0, -1, 0, i === 0 ? corner : 0.5, GROUND, TOP);
    side(b, BRICK, f, z1, 1, 0, i === 9 ? corner : 0.5, GROUND, TOP);
    level(b, BRICK, f, z0, z1, 0, PARAPET, TOP, 1);
  });
  BAYS.forEach((_, i) => bay(b, f, i));
}

// ---------- the ends ----------
// e: -1 the west end, 1 the east one
function end(b, e) {
  const Z = (z) => (e < 0 ? z : MIRROR - z), low = DECK - LAP;
  let u = 0;
  for (let i = 1; i < END.length; i++) { // blank brick, coming to a shallow point
    const [ax, az] = END[i - 1], [bx, bz] = END[i], v = u + Math.hypot(bx - ax, bz - az);
    b.quad(BRICK, [ax, GROUND, Z(az), u, GROUND], [bx, GROUND, Z(bz), v, GROUND], [bx, TOP, Z(bz), v, TOP], [ax, TOP, Z(az), u, TOP], [bz - az, 0, e * (bx - ax)]);
    u = v;
  }
  b.flat(BRICK, [...END, [67.1, END_BACK], [56.9, END_BACK], [56.9, JAMB], [56.65, JAMB]].map(([x, z]) => [x, Z(z)]), TOP);
  b.quad(BRICK, [RECESS_BACK, low, Z(END_BACK)], [67.1, low, Z(END_BACK)], [67.1, TOP, Z(END_BACK)], [RECESS_BACK, TOP, Z(END_BACK)], [0, 0, -e]);

  // South corner: the wall's pale edge, the recessed glass, a pale panel on top
  const edge = { s: -1, x: 56.65 };
  panel(b, PALE, edge, Z(299.5), Z(JAMB), GROUND, TOP);
  side(b, PALE, edge, Z(JAMB), -e, 0, 0.25, GROUND, TOP);
  strip(b, SOUTH_STRIP, Z(JAMB), Z(PIER_Z0), PANEL_FOOT);
  panel(b, PALE, SOUTH_STRIP, Z(JAMB), Z(PIER_Z0), PANEL_FOOT, TOP);
  const thick = RECESS_BACK - SOUTH_STRIP.x, long = SOUTH.x + PARAPET, inner = PIER_Z0 + thick;
  level(b, PALE, SOUTH_STRIP, Z(END_BACK), Z(PIER_Z0), 0, thick, TOP, 1);
  b.quad(PALE, [RECESS_BACK, low, Z(END_BACK)], [RECESS_BACK, low, Z(inner)], [RECESS_BACK, TOP, Z(inner)], [RECESS_BACK, TOP, Z(END_BACK)], [1, 0, 0]);
  // and the parapet over the end pier's long side
  level(b, BRICK, SOUTH, Z(PIER_Z0), Z(inner), PARAPET, RECESS_BACK - SOUTH.x, TOP, 1);
  b.quad(BRICK, [long, low, Z(inner)], [RECESS_BACK, low, Z(inner)], [RECESS_BACK, TOP, Z(inner)], [long, TOP, Z(inner)], [0, 0, -e]);

  // North corner: the pale edge, the glass almost flush, a railing on top
  const back = NORTH_STRIP.x - (NORTH.x - PARAPET); // level with the long parapet's back
  panel(b, PALE, NORTH_STRIP, Z(299.85), Z(END_BACK), GROUND, TOP);
  strip(b, NORTH_STRIP, Z(END_BACK), Z(PIER_Z0), STRIP_TOP);
  level(b, PALE, NORTH_STRIP, Z(END_BACK), Z(PIER_Z0), 0, back, STRIP_TOP, 1);
  railing(b, Math.min(Z(END_BACK), Z(PIER_Z0)), Math.max(Z(END_BACK), Z(PIER_Z0)));
}

// A corner strip's glass from the canopy up: a metal frame, one upright, and at
// each floor a broad bar with a thin rail a meter above it
function strip(b, f, za, zb, top) {
  const z0 = Math.min(za, zb), z1 = Math.max(za, zb);
  panel(b, GLASS, f, z0, z1, CANOPY_TOP, top);
  frame(b, f, z0, z1, CANOPY_TOP, top, -0.015, [(z0 + z1) / 2]);
  for (let k = 0; k <= 7; k++) {
    const floor = 2.9 + STORY * k;
    if (k > 0 && floor + 0.12 < top) panel(b, PALE, f, z0, z1, floor, floor + 0.12, -0.03);
    if (floor + 1.05 < top) panel(b, METAL, f, z0, z1, floor + 1, floor + 1.05, -0.03);
  }
}

function railing(b, z0, z1) {
  const x = 67.0, half = 0.015, n = 13;
  b.box('white', x - 0.03, x + 0.03, TOP - 0.05, TOP, z0, z1, { skip: 'front back', bottom: true });
  for (let i = 0; i < n; i++) {
    const z = z0 + ((z1 - z0) * (i + 0.5)) / n;
    b.box('white', x - half, x + half, STRIP_TOP, TOP - 0.05, z - half, z + half, { skip: 'top' });
  }
}

// ---------- roof and canopy ----------
function roof(b) {
  const x0 = SOUTH.x + PARAPET, x1 = NORTH.x - PARAPET, low = DECK - LAP;
  const inner = PIER_Z0 + RECESS_BACK - SOUTH_STRIP.x;
  b.flat(FLAT, [
    [RECESS_BACK, END_BACK], [x1, END_BACK], [x1, MIRROR - END_BACK], [RECESS_BACK, MIRROR - END_BACK],
    [RECESS_BACK, MIRROR - inner], [x0, MIRROR - inner], [x0, inner], [RECESS_BACK, inner],
  ], DECK);
  // The long parapets' backs, lower behind the north strips' railings
  const back = (x, out, z0, z1, top) => b.quad(PALE, [x, low, z0], [x, low, z1], [x, top, z1], [x, top, z0], [out, 0, 0]);
  back(x0, 1, inner, MIRROR - inner, TOP);
  back(x1, -1, PIER_Z0, PIER_Z1, TOP);
  back(x1, -1, END_BACK, PIER_Z0, STRIP_TOP);
  back(x1, -1, PIER_Z1, MIRROR - END_BACK, STRIP_TOP);
  const p = PENTHOUSE;
  b.box(BRICK, p.x0, p.x1, low, PENTHOUSE_TOP, p.z0, p.z1, { topLayer: FLAT });
}

function canopy(b) {
  const { x0, x1, z0, z1, north } = SLAB, y0 = CANOPY_FOOT, y1 = CANOPY_TOP;
  b.flat(PALE, SLAB_DRAWN, y1, 1);
  b.flat(PALE, SLAB_DRAWN, y0, -1);
  const face = (ax, az, bx, bz, n) => b.quad(PALE, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], n);
  face(x0, z0, x0, z1, [-1, 0, 0]);
  face(x0, z1, x1, z1, [0, 0, 1]);
  face(x1, z1, x1, north, [1, 0, 0]);
  face(x1, north, 67.1, north, [0, 0, -1]);
  face(56.65, z0, x0, z0, [0, 0, -1]);
  for (const x of POSTS) b.box(PALE, x - POST, x + POST, GROUND, y0, POST_Z - POST, POST_Z + POST, { skip: 'top' });
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Marks Tower, ${name}`, from, to, 0, kind);
  return [
    go('southwest corner recess', [54.3, 301], [56.3, 301]),
    go('southeast corner recess', [54.3, 337.75], [56.3, 337.75]),
    go('under the south canopy', [52.9, 308], [54.3, 308]),
    go('under the north canopy', [69.6, 308], [68.2, 308]),
    go('under the east slab, between the posts and the wall', [61.4, 343.5], [61.4, 340.7]),
    go('south main door', [54.0, MAIN_DOOR], [56.5, MAIN_DOOR], 'blocked'),
    go('north main door', [68.5, MAIN_DOOR], [66.0, MAIN_DOOR], 'blocked'),
    go('south side door', [54.0, SIDE_DOOR], [56.5, SIDE_DOOR], 'blocked'),
    go('southwest corner door', [56.3, 301.45], [58.3, 301.45], 'blocked'),
    go('northeast corner door', [68.2, 338], [66.0, 338], 'blocked'),
  ];
}

export function buildMarksTower({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longFace(b, SOUTH);
  longFace(b, NORTH);
  end(b, -1);
  end(b, 1);
  for (const c of CORNERS) groundWall(b, c.strip, 0, c.z0, c.z1, c.openings);
  roof(b);
  canopy(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const p = PENTHOUSE, outline = scene(OUTLINE);
  const covered = { height: CANOPY_FOOT, ring: scene(SLAB_SOLID) };
  return {
    height: PENTHOUSE_TOP,
    collision: [
      ringSolid(b, OUTLINE, -Infinity, TOP), // at the piers' fronts, over the shallow gaps between them
      boxSolid(b, p.x0, p.x1, p.z0, p.z1, DECK, PENTHOUSE_TOP),
      ringSolid(b, SLAB_SOLID, CANOPY_FOOT, CANOPY_TOP),
      ...POSTS.map((x) => boxSolid(b, x - POST, x + POST, POST_Z - POST, POST_Z + POST, -Infinity, CANOPY_FOOT)),
    ],
    // The whole outline first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: outline }, { height: DECK, ring: outline },
      { height: PENTHOUSE_TOP, ring: scene(rectangle(p.x0, p.x1, p.z0, p.z1)) },
      covered,
    ],
    ceilings: [covered],
    passages: passages(b),
    minimap: [outline],
  };
}
