// Vivian Hall of Engineering (USC code VHE): a white concrete office slab on nine
// columns between two low brick blocks, with a pair of tall red brick shafts at
// each end, round red ducts beside them, a one-story annex on the south and an
// open, walkable platform under the slab. Built from USC's footprint and entrance
// points, LiDAR roof heights, an aerial and street photographs from three
// directions only: east, southeast and southwest (see LANDMARKS.md).
// Measured: the blocks', annex's and shafts' outlines, the columns' centers, the
// roofs at 7.1 and 3.6 m, the shafts' top (37.9 m).
// Read from photographs, heights to about 0.5 m and places to about 0.7 m: the
// slab's outline and top (31.05 m), its six window rows, the beam and soffit, the
// raised boxes (11.3 m), the platform (0.45 m), steps and planters.
// Guesses:
//   * the north block's raised box, except its northeast corner; the northwest duct;
//   * the windows' and fins' depth (0.75 m); the west face's glass (copied from the
//     east); where the windows sit in the slab's end bays; the columns' arm width;
//   * the penthouse's west side, south end and posts; the lean-to's extent and slope;
//   * how far the platform runs west, and the ramp at its west edge;
//   * the planters' far ends and hedges, the ceiling lights' number and spacing;
//   * every door's size, and its look except in the south slot; all colors.
// Changed to fit: the slab's ends moved 4 cm out to the shafts' faces, so nothing
// shows between them; the north slot's glazed door moved 0.6 m, inside the slot.
// All doors are shut. Left out: the south block's lettering (unreadable), its
// ladder and pipes, the benches, the third handrail, the planters' curved corners
// and the '3651' street sign.
import { Builder, rectangle, circle, spread } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lokerBrick', SHAFT_BRICK = 'vivianBrick', PALE = 'offWhite', PAVING = 'plazaPale', FLAT = 'gravel', PANEL = 'sculptureStone', BAR = 'darkFrame';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // what stands on a roof starts this far below its surface
const LIP = 0.03; // how far copings stand out

// ---------- heights ----------
const FLOOR = 0.45; // the platform
const ROOF = 7.1, COPING_TOP = 7.6, BOX_TOP = 11.3; // the blocks' decks and copings, the raised boxes
const SOFFIT = 7.1, GRID_FOOT = 7.95, STORY = 3.85, ROWS = 6, GRID_TOP = GRID_FOOT + STORY * ROWS; // 31.05
const DECK = 30.6, SLAB_FOOT = 33.4, SLAB_TOP = 34.0;
const SHAFT_TOP = 37.9, SHAFT_WALL = SHAFT_TOP - 0.35;
const DUCT_TOP = 38.6, DUCT_CAP = 39.2;
const ANNEX_DECK = 3.6, ANNEX_WALL = 4.0, ANNEX_TOP = 4.2;

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
// The two shafts at either end share these lines; the slot lies between them.
const SHAFT_Z = [{ z0: -212.9, z1: -208.6, out: -1 }, { z0: -204.9, z1: -200.6, out: 1 }];
const [STUB_W, SLOT_W, SLOT_E, STUB_E] = [-212.9, -208.6, -204.9, -200.6];
// s: the way toward the tower. far, near: the block's walls; tower: the end of its
// stub, where the tower begins; back: the shafts' far side, against the raised box
const SOUTH = { s: 1, far: -199.78, near: -180.03, tower: -176.99, back: -183.5, w: -221.84, e: -191.4, ductX: -184.1 };
const NORTH = { s: -1, far: -125.0, near: -144.77, tower: -147.81, back: -141.3, w: -221.77, e: -191.34, ductX: -140.7 };
const ENDS = [SOUTH, NORTH];
const DUCT_Z = [-209.6, -204.4], DUCT_R = 0.6;
// Outlines run with the outside on their right, as kit-walls' walls do
SOUTH.box = [[-199.1, -197.8], [-183.5, -197.8], [-183.5, -221.5], [-192.9, -221.5], [-192.9, -216.8], [-199.1, -216.8]];
NORTH.box = rectangle(-141.3, -125.7, -221.4, -197.8);
// The blocks' edges from one shaft round to the other
SOUTH.edge = [[SOUTH.near, STUB_W], [SOUTH.near, SOUTH.w], [SOUTH.far, SOUTH.w], [SOUTH.far, SOUTH.e], [SOUTH.near, SOUTH.e], [SOUTH.near, STUB_E]];
NORTH.edge = [[NORTH.near, STUB_E], [NORTH.near, NORTH.e], [NORTH.far, NORTH.e], [NORTH.far, NORTH.w], [NORTH.near, NORTH.w], [NORTH.near, STUB_W]];
SOUTH.plan = [...SOUTH.edge, [SOUTH.tower, STUB_E], [SOUTH.tower, STUB_W]];
NORTH.plan = [...NORTH.edge, [NORTH.tower, STUB_W], [NORTH.tower, STUB_E]];

const ANNEX = { s: -206.7, w: -221.85, e: -198.12, nookX: -201.03, nookZ: -220.02 }; // the nook: its open northwest corner
const ANNEX_EDGE = [[SOUTH.far, ANNEX.nookZ], [ANNEX.nookX, ANNEX.nookZ], [ANNEX.nookX, ANNEX.w], [ANNEX.s, ANNEX.w], [ANNEX.s, ANNEX.e], [SOUTH.far, ANNEX.e]];
const LEAN = { x0: -203.3, x1: SOUTH.far, z0: -213.5, z1: -198.3, low: 4.0, high: 7.0 };

const TOWER = { x0: SOUTH.tower, x1: NORTH.tower, z0: -215.4, z1: -198.2 }; // the fins' fronts
const BEAM = { z0: -214.7, z1: -198.9 };
const PENTHOUSE = { x0: -175.6, x1: -152, z0: -213.2, z1: -200.4 }; // its walls; north of them the slab stands on posts
const SLAB = { x0: -176, x1: -148, z0: -213.6, z1: -200 };
const POSTS = [-213, -206.8, -200.6].map((z) => [-148.4, z]), POST = 0.2; // POST: half their width
const COLUMNS = [-170.03, -162.43, -154.83].flatMap((x) => [-213.77, -206.85, -199.93].map((z) => [x, z]));
const COLUMN = 0.425, ARM = 0.2; // half a column's width and half its arms'

const PLATFORM = { w: -221.8, e: -191.4 };
const PLATFORM_PLAN = [
  [SOUTH.near, PLATFORM.e], [NORTH.near, PLATFORM.e], [NORTH.near, STUB_E], [NORTH.tower, STUB_E], [NORTH.tower, STUB_W], [NORTH.near, STUB_W],
  [NORTH.near, PLATFORM.w], [SOUTH.near, PLATFORM.w], [SOUTH.near, STUB_W], [SOUTH.tower, STUB_W], [SOUTH.tower, STUB_E], [SOUTH.near, STUB_E],
];
const STEPS = { x0: -167.2, x1: -156.6, risers: [-190.5, -190.95, PLATFORM.e], rise: 0.15, foot: -190.05 };
const RAMP = { x0: -176.9, x1: -147.9, foot: -226.6 };
const RAILS = [-166.5, -157.3], RAIL = { z0: -191.75, z1: -190.35, height: 0.9 };
const PLANTERS = [{ x0: -178.0, x1: STEPS.x0, z0: PLATFORM.e, z1: -186.8 }, { x0: STEPS.x1, x1: -146.0, z0: PLATFORM.e, z1: -186.6 }];
const RIM_TOP = 0.55, RIM = 0.3, HEDGE = 1.0;

// ---------- the window grid ----------
const PITCH = 1.52, GLASS_D = 0.75; // the bays, and the glass's depth behind the fins' fronts
const LONG_BAYS = Array.from({ length: 19 }, (_, i) => -162.4 + PITCH * (i - 9));
const CORNER = 1.45; // from the tower's corner to the middle of its end window, clear of the long side's glass
const MIDDLE = (SLOT_W + SLOT_E) / 2;
// Openings narrow from the fins' fronts to the glass; heights are above each row's foot
const SILL = 0.1, FRONT = { half: 0.7, top: 3.4, r: 0.45 }, BACK = { half: 0.585, top: 3.25, r: 0.3 };
const PANES = [[SILL, 0.75, PANEL], [0.75, 2.05, 'glass'], [2.05, BACK.top, PANEL]];
const outline = ({ half, top, r }) => {
  const arc = (cx, from) => [0, 1, 2, 3].map((i) => {
    const a = from + (i * Math.PI) / 6;
    return [cx + r * Math.cos(a), top - r + r * Math.sin(a)];
  });
  return [[-half, SILL], [half, SILL], ...arc(half - r, 0), ...arc(r - half, Math.PI / 2)]; // points 2 to 5 and 6 to 9 are the corners
};
const FRONT_EDGE = outline(FRONT), BACK_EDGE = outline(BACK);

// ---------- helpers ----------
// An upright face: axis = the way it runs, plane = where it stands, out = the way it looks (1 or -1)
const face = (axis, plane, out) => ({ axis, plane, out });
const at = (f, s, y, d = 0) => (f.axis === 'x' ? [s, y, f.plane - f.out * d] : [f.plane - f.out * d, y, s]);
const toward = (f, s, y, out) => (f.axis === 'x' ? [s, y, f.out * out] : [f.out * out, y, s]);

// An upright rectangle, d behind the face
const rect = (b, layer, f, s0, s1, y0, y1, d = 0) => b.quad(layer, at(f, s0, y0, d), at(f, s1, y0, d), at(f, s1, y1, d), at(f, s0, y1, d), toward(f, 0, 0, 1));

// Openings: mid = their middle on the plan
const door = (mid, w, y, h, fill, more = {}) => ({ mid, w, y, h, fill, depth: 0.12, reveal: PALE, bar: PANEL, ...more });

// A wall from s0 to s1 (s0 < s1), its doors with frames, middle lines and transoms
function wallOn(b, layer, f, s0, s1, y0, y1, openings = []) {
  const along = f.axis === 'x', from = along === f.out > 0 ? s0 : s1, to = from === s0 ? s1 : s0;
  const spot = (s) => (along ? [s, f.plane] : [f.plane, s]);
  // Brick courses run on from one piece of a wall to the next
  wall(b, layer, spot(from), spot(to), y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })), { uStart: (along ? 1 : -1) * f.out * from });
  for (const o of openings) {
    const a = o.mid - o.w / 2, z = o.mid + o.w / 2, top = o.y + o.h, t = 0.06, d = o.depth - 0.015;
    const bar = (p, q, low, high) => rect(b, o.bar, f, p, q, low, high, d);
    bar(a, a + t, o.y, top);
    bar(z - t, z, o.y, top);
    bar(a + t, z - t, top - t, top);
    if (o.transom) bar(a + t, z - t, o.transom, o.transom + t);
    if (o.pair) bar(o.mid - t / 2, o.mid + t / 2, o.y, o.transom ?? top - t);
    for (const y of o.slats ?? []) bar(a + t, z - t, y, y + 0.03);
  }
}

// A right-angled path moved outward by d (its outside is on the right)
function offset(path, d, closed) {
  const n = path.length;
  const normal = (i) => {
    if (!closed && (i < 0 || i >= n - 1)) return null;
    const p = path[(i + n) % n], q = path[(i + 1 + n) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  };
  return path.map(([x, z], i) => {
    const before = normal(i - 1) ?? [0, 0], after = normal(i) ?? [0, 0];
    return [x + d * (before[0] + after[0]), z + d * (before[1] + after[1])];
  });
}

// A coping along a path: outer face, top, back (down to `low`) and the underside of its lip
function coping(b, layer, path, closed, thick, y0, y1, low) {
  const outer = offset(path, LIP, closed), inner = offset(path, -thick, closed), n = path.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, p = path[i], q = path[j];
    const out = [-(q[1] - p[1]), 0, q[0] - p[0]], back = [-out[0], 0, -out[2]];
    const upright = (r, ya, n2) => b.quad(layer, [r[i][0], ya, r[i][1]], [r[j][0], ya, r[j][1]], [r[j][0], y1, r[j][1]], [r[i][0], y1, r[i][1]], n2);
    const level = (r, t, y, up) => b.quad(layer, [r[i][0], y, r[i][1]], [r[j][0], y, r[j][1]], [t[j][0], y, t[j][1]], [t[i][0], y, t[i][1]], [0, up, 0]);
    upright(outer, y0, out);
    upright(inner, low, back);
    level(outer, inner, y1, 1);
    level(outer, path, y0, -1);
  }
}

// ---------- the tower ----------
function windowCell(b, f, s, y) {
  const p = (edge, i, d) => at(f, s + edge[i][0], y + edge[i][1], d);
  FRONT_EDGE.forEach(([s0, y0], i) => { // the sides, curved head and sill, from the fins' fronts back to the glass
    const j = (i + 1) % FRONT_EDGE.length, [s1, y1] = FRONT_EDGE[j];
    b.quad(PALE, p(FRONT_EDGE, i, 0), p(FRONT_EDGE, j, 0), p(BACK_EDGE, j, GLASS_D), p(BACK_EDGE, i, GLASS_D), toward(f, -(s0 + s1) / 2, 1.7 - (y0 + y1) / 2, 0));
  });
  for (const [first, side] of [[2, 1], [6, -1]]) { // the front's rounded upper corners
    const corner = at(f, s + side * FRONT.half, y + FRONT.top);
    for (let i = first; i < first + 3; i++) b.tri(PALE, corner, p(FRONT_EDGE, i, 0), p(FRONT_EDGE, i + 1, 0), toward(f, 0, 0, 1));
  }
  rect(b, PALE, f, s - FRONT.half, s + FRONT.half, y, y + SILL);
  rect(b, PALE, f, s - FRONT.half, s + FRONT.half, y + FRONT.top, y + STORY);
  for (const [low, high, layer] of PANES) rect(b, layer, f, s - BACK.half, s + BACK.half, y + low, y + high, GLASS_D);
  for (const [low] of PANES.slice(1)) rect(b, 'steel', f, s - BACK.half, s + BACK.half, y + low - 0.025, y + low + 0.025, GLASS_D - 0.02);
}

// Six rows of windows between s0 and s1, with the uprights between them
function windowGrid(b, f, s0, s1, bays) {
  const edges = [s0, ...bays.flatMap((s) => [s - FRONT.half, s + FRONT.half]), s1];
  for (let i = 0; i < edges.length; i += 2) rect(b, PALE, f, edges[i], edges[i + 1], GRID_FOOT, GRID_TOP);
  for (const s of bays) for (let r = 0; r < ROWS; r++) windowCell(b, f, s, GRID_FOOT + STORY * r);
}

function tower(b) {
  const { x0, x1, z0, z1 } = TOWER, low = DECK - LAP;
  windowGrid(b, face('x', z0, -1), x0, x1, LONG_BAYS);
  windowGrid(b, face('x', z1, 1), x0, x1, LONG_BAYS);
  for (const { s, tower: x } of ENDS) {
    const f = face('z', x, -s);
    windowGrid(b, f, z0, STUB_W, [z0 + CORNER]);
    windowGrid(b, f, SLOT_W, SLOT_E, [MIDDLE - PITCH / 2, MIDDLE + PITCH / 2]);
    windowGrid(b, f, STUB_E, z1, [z1 - CORNER]);
    // The beam's ends, and the foot of the wall at the back of the slot
    rect(b, PALE, f, BEAM.z0, STUB_W, SOFFIT, GRID_FOOT);
    rect(b, PALE, f, STUB_E, BEAM.z1, SOFFIT, GRID_FOOT);
    rect(b, PALE, f, SLOT_W, SLOT_E, ROOF - LAP, GRID_FOOT);
    // Parapet pieces beside and between the shafts
    const xs = s > 0 ? [x, x + GLASS_D] : [x - GLASS_D, x], outer = s > 0 ? 'left' : 'right';
    b.box(PALE, ...xs, low, GRID_TOP, z0 + GLASS_D, STUB_W, { skip: `${outer} back` });
    b.box(PALE, ...xs, low, GRID_TOP, SLOT_W, SLOT_E, { skip: outer });
    b.box(PALE, ...xs, low, GRID_TOP, STUB_E, z1 - GLASS_D, { skip: `${outer} front` });
  }
  b.box(PALE, x0, x1, low, GRID_TOP, z0, z0 + GLASS_D, { skip: 'back left right' });
  b.box(PALE, x0, x1, low, GRID_TOP, z1 - GLASS_D, z1, { skip: 'front left right' });
  b.flat(FLAT, rectangle(x0, x1, z0 + GLASS_D, z1 - GLASS_D), DECK);

  // Underneath: the soffit, the beams' faces and the grid's overhang, all closed
  b.flat(PALE, rectangle(x0, x1, BEAM.z0, BEAM.z1), SOFFIT, -1);
  rect(b, PALE, face('x', BEAM.z0, -1), x0, x1, SOFFIT, GRID_FOOT);
  rect(b, PALE, face('x', BEAM.z1, 1), x0, x1, SOFFIT, GRID_FOOT);
  b.flat(PALE, rectangle(x0, x1, z0, BEAM.z0), GRID_FOOT, -1);
  b.flat(PALE, rectangle(x0, x1, BEAM.z1, z1), GRID_FOOT, -1);
  for (const x of spread(8, x0, x1)) for (const z of [-211.9, -208.8, -204.9, -201.8]) b.flat(BAR, circle(x, z, 0.1, 6), SOFFIT - 0.015, -1);
  for (const [x, z] of COLUMNS) b.prism(PALE, cross(x, z), FLOOR - 0.02, SOFFIT, { cap: false });
  b.sign('USC Viterbi School of Engineering', [-164.7, BEAM.z1], [-159.2, BEAM.z1], 7.25, 7.67, '#34363A', true, 'sans');
  b.sign('3651', [-166.0, BEAM.z1], [-165.5, BEAM.z1], 7.25, 7.67, '#34363A', true, 'sans');

  // The penthouse: one roof slab over solid walls and, at the north end, open posts
  const p = PENTHOUSE;
  b.box(PALE, p.x0, p.x1, low, SLAB_FOOT, p.z0, p.z1, { skip: 'top' });
  b.box(PALE, SLAB.x0, SLAB.x1, SLAB_FOOT, SLAB_TOP, SLAB.z0, SLAB.z1, { bottom: true });
  for (const [x, z] of POSTS) b.box(PALE, x - POST, x + POST, low, SLAB_FOOT, z - POST, z + POST, { skip: 'top' });
}

function cross(x, z) {
  const c = COLUMN, a = ARM;
  return [[a, c], [a, a], [c, a], [c, -a], [a, -a], [a, -c], [-a, -c], [-a, -a], [-c, -a], [-c, a], [-a, a], [-a, c]].map(([dx, dz]) => [x + dx, z + dz]);
}

// ---------- shafts and ducts ----------
function shafts(b, { s, near, tower: end, back, ductX }) {
  const low = ROOF - LAP, pair = (p, q) => [Math.min(p, q), Math.max(p, q)];
  for (const { z0, z1, out } of SHAFT_Z) {
    const outer = out < 0 ? z0 : z1, slot = out < 0 ? z1 : z0;
    rect(b, SHAFT_BRICK, face('x', outer, out), back, near, low, SHAFT_WALL); // over the block's roof
    rect(b, SHAFT_BRICK, face('x', outer, out), near, end, GROUND, SHAFT_WALL); // beside the platform, to the ground
    rect(b, SHAFT_BRICK, face('x', slot, -out), back, end, low, SHAFT_WALL);
    rect(b, SHAFT_BRICK, face('z', end, s), z0, z1, GROUND, SOFFIT); // toward the tower: below it, and above its roof
    rect(b, SHAFT_BRICK, face('z', end, s), z0, z1, DECK - LAP, SHAFT_WALL);
    rect(b, SHAFT_BRICK, face('z', back, -s), z0, z1, BOX_TOP - LAP, SHAFT_WALL); // over the raised box
    const [x0, x1] = pair(back, end);
    b.box(PALE, x0 - LIP, x1 + LIP, SHAFT_WALL, SHAFT_TOP, z0 - LIP, z1 + LIP, { bottom: true, topLayer: FLAT });
    // The thin pale joint down the outer corner, 0.12 wide and 2 cm proud
    b.box(PALE, ...pair(back - s * 0.02, back + s * 0.12), low, SHAFT_WALL, ...pair(outer + out * 0.02, outer - out * 0.12), { skip: 'top' });
  }
  for (const z of DUCT_Z) {
    b.cylinder('ahmansonRed', ductX, z, DUCT_R, BOX_TOP - LAP, DUCT_TOP, { sides: 14 });
    b.cylinder('steel', ductX, z, 0.4, DUCT_TOP, DUCT_CAP, { sides: 12 });
  }
}

// ---------- the blocks ----------
const GREY = 'stuccoGrey', LIGHT = 'paleGranite';
const single = (mid, y, fill = GREY, h = 2.2) => door(mid, 0.95, y, h, fill);
const HEAD = 3.1, LEAF = FLOOR + 2.15; // the slot doors' heads, and the foot of the panes over them
const glazedPair = (mid) => door(mid, 1.5, FLOOR, HEAD - FLOOR, 'glassLight', { bar: BAR, pair: true, transom: LEAF });
const greyPair = (mid, w) => door(mid, w, FLOOR, HEAD - FLOOR, GREY, { bar: BAR, pair: true, transom: LEAF });
// Doors by wall, at USC's entrance points or where the photographs show them
SOUTH.doors = {
  near: [-220.3, -218.25, -216.2, -198.4].map((z) => single(z, FLOOR)),
  west: [single(-191.5, 0, BAR), door(-187.8, 4.4, 0, 5.0, BAR, { depth: 0.25, slats: Array.from({ length: 9 }, (_, i) => 0.5 * (i + 1)) })], // a roller door
  east: [single(-189.1, 0, GREY, 2.3)],
  slot: [glazedPair(-205.7), greyPair(-207.9, 1.3)],
};
NORTH.doors = { near: [single(-197.2, FLOOR, BAR)], west: [single(-131.9, 0)], east: [single(-134.6, 0)], slot: [glazedPair(-205.7), greyPair(-207.8, 1.3)] };

function block(b, end) {
  const { s, far, near, tower: x, w, e, box, edge, doors } = end;
  const [x0, x1] = [Math.min(far, near), Math.max(far, near)], inner = face('z', near, s);
  wallOn(b, BRICK, inner, w, STUB_W, GROUND, ROOF, doors.near.filter((o) => o.mid < STUB_W));
  wallOn(b, BRICK, inner, STUB_E, e, GROUND, ROOF, doors.near.filter((o) => o.mid > STUB_E));
  wallOn(b, BRICK, face('x', w, -1), x0, x1, GROUND, ROOF, doors.west);
  wallOn(b, BRICK, face('x', e, 1), x0, x1, GROUND, ROOF, doors.east);
  wallOn(b, PALE, face('z', x, s), SLOT_W, SLOT_E, GROUND, SOFFIT, doors.slot); // the pale panel between the shafts, from the ground so that its doors get a sill
  coping(b, PALE, edge, false, 0.3, ROOF, COPING_TOP, ROOF - LAP);
  b.flat(FLAT, rectangle(x0, x1, w, e), ROOF);
  b.flat(FLAT, rectangle(Math.min(near, x), Math.max(near, x), SLOT_W, SLOT_E), ROOF); // the slot's floor over the stub
  // The raised box: blank plaster with a thin metal edge
  b.prism(PALE, box, ROOF - LAP, BOX_TOP, { capLayer: FLAT });
  coping(b, 'steel', box, true, 0.12, BOX_TOP - 0.1, BOX_TOP + 0.04, BOX_TOP - LAP);
}

// The far walls: blank on the north; on the south, whatever the annex leaves in sight
function farWalls(b) {
  wallOn(b, BRICK, face('z', NORTH.far, 1), NORTH.w, NORTH.e, GROUND, ROOF);
  const f = face('z', SOUTH.far, -1), over = ANNEX_DECK - LAP;
  wallOn(b, BRICK, f, SOUTH.w, ANNEX.nookZ, GROUND, ROOF, [single(-220.9, 0, BAR)]);
  wallOn(b, BRICK, f, ANNEX.nookZ, LEAN.z0, over, ROOF);
  wallOn(b, BRICK, f, LEAN.z0, LEAN.z1, LEAN.high - LAP, ROOF);
  wallOn(b, BRICK, f, LEAN.z1, ANNEX.e, over, ROOF);
  wallOn(b, BRICK, f, ANNEX.e, SOUTH.e, GROUND, ROOF);
}

function annex(b) {
  const { s, w, e, nookX, nookZ } = ANNEX, low = ANNEX_DECK - LAP;
  const side = (f, s0, s1, doors) => wallOn(b, BRICK, f, s0, s1, GROUND, ANNEX_WALL, doors);
  side(face('x', nookZ, -1), nookX, SOUTH.far);
  side(face('z', nookX, 1), w, nookZ);
  side(face('x', w, -1), s, nookX);
  side(face('z', s, -1), w, e, [single(-217.5, 0, LIGHT), door(-202.0, 1.7, 0, 2.2, LIGHT, { pair: true })]);
  side(face('x', e, 1), s, SOUTH.far);
  coping(b, PALE, ANNEX_EDGE, false, 0.3, ANNEX_WALL, ANNEX_TOP, low);
  b.flat(FLAT, ANNEX_EDGE, ANNEX_DECK);
  // The brown lean-to roof against the block's wall, closed at the eave and both ends
  const { x0, x1, z0, z1, low: eave, high } = LEAN, brown = 'shingleBrown';
  b.quad(brown, [x0, eave, z0], [x0, eave, z1], [x1, high, z1], [x1, high, z0], [eave - high, x1 - x0, 0]);
  rect(b, brown, face('z', x0, -1), z0, z1, low, eave);
  for (const [z, out] of [[z0, -1], [z1, 1]]) b.quad(brown, [x0, low, z], [x1, low, z], [x1, high, z], [x0, eave, z], [0, 0, out]);
}

// ---------- platform, steps, planters ----------
function platform(b) {
  const { w, e } = PLATFORM, { x0, x1, risers, rise } = STEPS;
  b.flat(PAVING, PLATFORM_PLAN, FLOOR);
  const [south, north] = PLANTERS;
  for (const [p, q] of [[SOUTH.near, south.x0], [north.x1, NORTH.near]]) rect(b, PAVING, face('x', e, 1), p, q, GROUND, FLOOR);
  for (const [p, q] of [[SOUTH.near, RAMP.x0], [RAMP.x1, NORTH.near]]) rect(b, PAVING, face('x', w, -1), p, q, GROUND, FLOOR);
  // East steps, between the planters
  risers.forEach((z, i) => {
    rect(b, PAVING, face('x', z, 1), x0, x1, i ? rise * i : GROUND, rise * (i + 1));
    if (i < risers.length - 1) b.flat(PAVING, rectangle(x0, x1, risers[i + 1], z), rise * (i + 1));
  });
  for (const x of RAILS) handrail(b, x);
  // West ramp
  b.quad(PAVING, [RAMP.x0, 0, RAMP.foot], [RAMP.x1, 0, RAMP.foot], [RAMP.x1, FLOOR, w], [RAMP.x0, FLOOR, w], [0, w - RAMP.foot, -FLOOR]);
  for (const [x, out] of [[RAMP.x0, -1], [RAMP.x1, 1]]) {
    b.quad(PAVING, [x, GROUND, RAMP.foot], [x, GROUND, w], [x, FLOOR, w], [x, 0, RAMP.foot], [out, 0, 0]);
  }
  for (const p of PLANTERS) {
    const rim = rectangle(p.x0, p.x1, p.z0, p.z1), bed = offset(rim, -RIM, true);
    b.prism(PAVING, rim, GROUND, RIM_TOP);
    b.prism('hedge', bed, RIM_TOP - 0.02, HEDGE);
  }
}

// Two posts and a sloping bar, all square
function handrail(b, x) {
  const { z0, z1, height } = RAIL, half = 0.025, t = 0.05, high = FLOOR + height;
  b.box(BAR, x - half, x + half, GROUND, height - 0.02, z1 - t, z1);
  b.box(BAR, x - half, x + half, FLOOR - 0.02, high - 0.02, z0, z0 + t);
  const l = x - half, r = x + half, bar = (p, q, u, v, n) => b.quad(BAR, p, q, u, v, n);
  bar([l, height, z1], [r, height, z1], [r, high, z0], [l, high, z0], [0, 1, 0]);
  bar([l, height - t, z1], [r, height - t, z1], [r, high - t, z0], [l, high - t, z0], [0, -1, 0]);
  for (const [side, out] of [[l, -1], [r, 1]]) bar([side, height - t, z1], [side, height, z1], [side, high, z0], [side, high - t, z0], [out, 0, 0]);
  bar([l, height - t, z1], [r, height - t, z1], [r, height, z1], [l, height, z1], [0, 0, 1]);
  bar([l, high - t, z0], [r, high - t, z0], [r, high, z0], [l, high, z0], [0, 0, -1]);
}

// ---------- walking ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
const SHAFTS = ENDS.flatMap(({ back, tower: end }) => SHAFT_Z.map(({ z0, z1 }) => ({ x0: Math.min(back, end), x1: Math.max(back, end), z0, z1 })));

// Solids at the outer faces. On the ground none overlaps another.
function collision(b) {
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1), all = -Infinity;
  const middle = (LEAN.x0 + LEAN.x1) / 2, half = (LEAN.low + LEAN.high) / 2;
  return [
    ...ENDS.map((end) => ringSolid(b, end.plan, all, COPING_TOP)),
    ...ENDS.map((end) => ringSolid(b, end.box, ROOF, BOX_TOP)),
    ringSolid(b, ANNEX_EDGE, all, ANNEX_TOP),
    box(LEAN, ANNEX_DECK, half),
    box({ ...LEAN, x0: middle }, half, LEAN.high),
    ...SHAFTS.map((r) => box(r, ROOF, SHAFT_TOP)),
    ...ENDS.flatMap(({ ductX }) => DUCT_Z.map((z) => ringSolid(b, circle(ductX, z, DUCT_R, 8), BOX_TOP, DUCT_CAP))),
    // Overhead: the beams with the soffit, then the window grid
    box({ ...TOWER, ...BEAM }, SOFFIT, GRID_FOOT),
    box(TOWER, GRID_FOOT, GRID_TOP),
    box(PENTHOUSE, DECK, SLAB_FOOT),
    box(SLAB, SLAB_FOOT, SLAB_TOP),
    ...POSTS.map(([x, z]) => boxSolid(b, x - POST, x + POST, z - POST, z + POST, DECK, SLAB_FOOT)),
    ...COLUMNS.map(([x, z]) => boxSolid(b, x - COLUMN, x + COLUMN, z - COLUMN, z + COLUMN, all, SOFFIT)),
    ...PLANTERS.map((r) => box(r, all, RIM_TOP)),
    ...PLANTERS.map((r) => ringSolid(b, offset(plan(r), -RIM, true), RIM_TOP, HEDGE)),
    // Two steps down along each sloping handrail
    ...RAILS.flatMap((x) => { const mid = (RAIL.z0 + RAIL.z1) / 2; return [
      boxSolid(b, x - 0.03, x + 0.03, RAIL.z0, mid, all, FLOOR + RAIL.height),
      boxSolid(b, x - 0.03, x + 0.03, mid, RAIL.z1, all, FLOOR / 2 + RAIL.height),
    ]; }),
  ];
}

function passages(b) {
  const go = (name, from, to, y = FLOOR, kind = 'open') => passage(b, `Vivian Hall, ${name}`, from, to, y, kind);
  const [cx, cz] = COLUMNS[4]; // the middle one
  return [
    // Slopes are given at half their height, within a step of both their ends
    go('east steps', [-162, -189.4], [-162, -192.2], FLOOR / 2),
    go('west ramp', [-162, -221.0], [-162, -227.2], FLOOR / 2),
    go('under the tower, east to west', [-158.6, -197.5], [-158.6, -216.0]),
    go('under the tower, south to north', [-175.5, -203.4], [-149.3, -203.4]),
    go('nook beside the annex', [-200.4, -222.8], [-200.4, -220.6], 0),
    go('south slot, glazed doors', [-175.8, -205.7], [-178.2, -205.7], FLOOR, 'blocked'),
    go('north slot, glazed doors', [-149.0, -205.7], [-146.6, -205.7], FLOOR, 'blocked'),
    go('south block, north door', [-178.8, -198.4], [-181.2, -198.4], FLOOR, 'blocked'),
    { ...go('middle column', [cx, cz + 1.6], [cx, cz - 1.6], FLOOR, 'pier'), c: b.toScene(cx, cz) },
  ];
}

export function buildVivianHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const end of ENDS) {
    block(b, end);
    shafts(b, end);
  }
  farWalls(b);
  annex(b);
  tower(b);
  platform(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const slope = (x, from, to) => ({ from: b.toScene(x, from), to: b.toScene(x, to), y0: 0, y1: FLOOR });
  const blocks = ENDS.map((end) => scene(end.plan)), low = scene(ANNEX_EDGE), platformRing = scene(PLATFORM_PLAN);
  const steps = (z) => scene(rectangle(STEPS.x0, STEPS.x1, z, STEPS.foot)), ramp = (z) => scene(rectangle(RAMP.x0, RAMP.x1, RAMP.foot, z));
  const covered = { height: SOFFIT, ring: scene(plan(TOWER)) };
  return {
    height: SHAFT_TOP,
    collision: collision(b),
    walk: [
      { ring: platformRing, y: FLOOR },
      { ring: steps(PLATFORM.e - 0.05), ramp: slope(STEPS.x0, STEPS.foot, PLATFORM.e) }, // touches every step's front edge
      { ring: ramp(PLATFORM.w + 0.05), ramp: slope(RAMP.x0, RAMP.foot, PLATFORM.w) },
    ],
    ceilings: [covered],
    // The solid footprint first, so no surveyed tree stands inside it, however short
    roofs: [
      ...[...blocks, low].map((ring) => ({ height: 0.1, ring })),
      ...blocks.map((ring) => ({ height: ROOF, ring })),
      { height: ANNEX_DECK, ring: low },
      ...ENDS.map((end) => ({ height: BOX_TOP, ring: scene(end.box) })),
      ...SHAFTS.map((r) => ({ height: SHAFT_TOP, ring: scene(plan(r)) })),
      { height: DECK, ring: scene(plan(TOWER)) },
      { height: SLAB_TOP, ring: scene(plan(SLAB)) },
      covered,
    ],
    paved: [platformRing, steps(PLATFORM.e), ramp(PLATFORM.w)],
    passages: passages(b),
    minimap: [...blocks, scene(plan(TOWER)), low],
  };
}
