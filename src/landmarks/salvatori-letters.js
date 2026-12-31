// Grace Ford Salvatori Hall of Letters, Arts and Sciences (USC code GFS): a long
// three-story brick building under one deep white roof slab, with an arcade of
// eleven tall white arches down the middle of both long fronts, and a stair
// tower standing free at each end. Built from USC's footprint and entrance
// points, the LiDAR height and street photographs from five directions (see
// LANDMARKS.md).
// Measured: the body's and the stair towers' outlines, the slab's top (12.7 m),
// the doors' places. The roof boxes' top (15.8 m) is OpenStreetMap's height.
// Read from photographs: the arches' number, spacing and crown (10.2 m, +/-0.4),
// the slab's underside (11.6 m, +/-0.4) and overhang on the long sides (3.3 m,
// +/-0.5), the ribs, the holes over the notches, which walls are glass, the
// transoms (by eye), the name (+/-0.3), the roof boxes' z extents (+/-1.5).
// Guesses:
//   * the arcades' faces flush with the brick blocks (0 to 0.5 m back fits);
//   * how the notches' side walls divide into glass and brick;
//   * the slab's 2 m overhang at the ends, kept clear of the stair towers;
//   * the roof boxes' depth, and the east one's east end (mirrored);
//   * the stair towers' tops, and their landings' heights and rails; the whole
//     east one (copied from the west one), the east end, the rest of the west end;
//   * all door sizes. The door in the east recess stands 0.25 m from its surveyed
//     point, to clear the corner.
// The ground is flat at y = 0: the real arcades stand about 0.75 m up, on five
// steps. Every door is shut. src/interiors uses three of them (entrances 61, 978
// and 1020), so those and the ground outside them must not move.
// Left out: the steps, ramps, hand rails, hedges, planters, benches, lamps.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { wall, room } from './kit-walls.js';
import { boxSolid, ringSolid, wallSolids, openingPassages, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lettersBrick', WHITE = 'white', RIBBED = 'canopy', GLASS = 'glassLight', BAR = 'darkFrame';

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const SOFFIT = 11.6, ROOF = 12.7; // the slab's underside (the ribs' feet) and top
const COFFER = SOFFIT + 0.3; // the slab's underside between the ribs
const BOX_TOP = 15.8;
const LANDINGS = [3.9, 7.8]; // tops of the stair landings
const TRANSOMS = [2.5, 4, 7.8];

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const DOOR = { w: 1.0, h: 2.4 }, DOUBLE = { w: 1.9, h: 2.4, leaves: 2 };
const door = (id, at, size = DOOR) => ({ id, at, ...size });
// Each corner, and what the wall from it to the next one looks like: plain brick
// unless told. glass: true, or the stretch that is glass, as x or z along the
// wall; panes: how many side by side; notch: it stands under a hole in the slab.
// The outline runs with the outside on the right, the way wall() wants its ends.
const CORNERS = [
  // North front, east to west
  [-29.25, -206.3], // block
  [-29.25, -216.35, { glass: [-32.8, -31.1], notch: true }],
  [-32.8, -216.35, { glass: true, panes: 2, notch: true }],
  [-32.8, -219.65, { notch: true }],
  [-29.3, -219.65], // block
  [-29.3, -229.8, { glass: [-33.1, -30.15], panes: 2, door: door(440, -31.5) }], // the arcade begins
  [-33.1, -229.8, { glass: true, panes: 2 }],
  [-33.1, -231.8],
  [-31.8, -231.8],
  [-31.8, -241.9],
  [-33.15, -241.9, { glass: true, arcade: 'north', door: door(1020, -249.65, DOUBLE) }],
  [-33.15, -257.4],
  [-31.95, -257.4],
  [-31.95, -267.5],
  [-33.3, -267.5, { glass: true, panes: 2 }],
  [-33.3, -269.45, { glass: [-33.3, -30.15], panes: 2 }],
  [-29.55, -269.45], // block
  [-29.55, -279.65, { notch: true }],
  [-33.1, -279.65, { glass: true, panes: 2, notch: true, door: door(978, -280.5) }],
  [-33.1, -283.0, { glass: [-33.1, -31.4], notch: true }],
  [-29.6, -283.0], // block
  [-29.6, -293.0], // west end
  // South front, west to east
  [-51.85, -293.0], // block
  [-51.85, -282.95, { glass: [-50.0, -48.3], notch: true }],
  [-48.3, -282.95, { glass: true, panes: 2, notch: true, door: door(392, -280.5) }],
  [-48.3, -279.6, { notch: true }],
  [-51.75, -279.6], // block
  [-51.75, -269.45, { glass: [-50.9, -48.0], panes: 2 }], // the arcade begins
  [-48.0, -269.45, { glass: true, panes: 2 }],
  [-48.0, -267.45],
  [-49.3, -267.45],
  [-49.3, -257.35],
  [-47.95, -257.35, { glass: true, arcade: 'south', door: door(61, -249.6, DOUBLE) }],
  [-47.95, -241.9],
  [-49.15, -241.9],
  [-49.15, -231.8],
  [-47.8, -231.8, { glass: true, panes: 2, door: door(993, -230.75) }],
  [-47.8, -229.75, { glass: [-50.9, -47.8], panes: 2, door: door(441, -49.4) }],
  [-51.55, -229.75], // block
  [-51.55, -219.6, { notch: true }],
  [-48.0, -219.6, { glass: true, panes: 2, notch: true, door: door(1331, -217.2) }],
  [-48.0, -216.3, { glass: [-49.7, -48.0], notch: true }],
  [-51.5, -216.3], // block
  [-51.5, -206.25], // east end, with its recess
  [-46.35, -206.25],
  [-46.35, -208.2],
  [-34.35, -208.2, { door: door(1332, -207.65) }], // surveyed at z -207.9, too near the corner to fit
  [-34.35, -206.3],
];
const BODY = CORNERS.map(([x, z]) => [x, z]);
const RECESS = { x0: -46.35, x1: -34.35, z0: -208.2, z1: -206.25 };

const WEST_TOWER = { x0: -43.4, x1: -38.2, z0: -300.4, z1: -295.15 };
const EAST_TOWER = { x0: -42.95, x1: -37.75, z0: -204.15, z1: -198.9 };
const TOWERS = [WEST_TOWER, EAST_TOWER];
// The gaps between them and the body, as wide as the towers: landings cross them overhead
const GAPS = [{ ...WEST_TOWER, z0: WEST_TOWER.z1, z1: -293.0 }, { ...EAST_TOWER, z0: RECESS.z0, z1: EAST_TOWER.z0 }];
const LANDING = 0.2; // their thickness

const ROOF_BOXES = [[-272, -258.5], [-240.7, -227]].map(([z0, z1]) => ({ x0: -45, x1: -36, z0, z1 }));

// ---------- the arcades ----------
// face: the piers' front, flush with the blocks; out: the way it looks along x
const ARCADES = {
  north: { face: -29.55, out: 1, z0: -269.45, z1: -229.8, inside: [-31.8, -30.15] },
  south: { face: -51.5, out: -1, z0: -269.45, z1: -229.75, inside: [-50.9, -49.3] },
}; // inside: open to walk past the brick-backed bays, x
const BAYS = 11, THICK = 0.6, PIER = 0.8, ARCH_WIDTH = 2.3, CROWN = 10.2;
const SET = 0.06; // the white stands this far behind the piers' brick
// All eleven bays are equally wide between the piers, the end ones between pier
// and block: 2.88 m, so the piers stand 3.68 m apart and the white is 0.29 m
// wide either side of each arch
const bayWidth = ({ z0, z1 }) => (z1 - z0 - (BAYS - 1) * PIER) / BAYS;
const pitchOf = (a) => bayWidth(a) + PIER;
const archesOf = (a) => Array.from({ length: BAYS }, (_, i) => ({ at: bayWidth(a) / 2 + i * pitchOf(a), y: 0, w: ARCH_WIDTH, h: CROWN, arch: 'round', fill: null, reveal: WHITE }));
const endsOf = ({ face, out, z0, z1 }) => (out > 0 ? [[face, z1], [face, z0]] : [[face, z0], [face, z1]]);
// Drawn 10 cm into the ground, or the sliver wall() leaves under an opening would show between the piers
const SUNK = 0.1;

// ---------- the roof slab ----------
const SLAB = { x0: -55, x1: -26, z0: -295, z1: -204.2 };
const EDGE = 0.3; // thickness of its edge, below the coffers
const INNER = { x0: SLAB.x0 + EDGE, x1: SLAB.x1 - EDGE, z0: SLAB.z0 + EDGE, z1: SLAB.z1 - EDGE };
// Holes over the four notches, from their glass to the blocks' faces; out: the open side
const HOLES = [
  { x0: -33.1, x1: -29.6, z0: -283.0, z1: -279.65, out: 1 },
  { x0: -32.8, x1: -29.3, z0: -219.65, z1: -216.35, out: 1 },
  { x0: -51.75, x1: -48.3, z0: -282.95, z1: -279.6, out: -1 },
  { x0: -51.5, x1: -48.0, z0: -219.6, z1: -216.3, out: -1 },
];
const BEAM = 0.4; // along the open side of each hole
const RIB = 0.12, RIB_SPACING = 1.2;

// ---------- helpers ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// A wall's own coordinates: s along it from `from` (left, seen from outside), y up, o out from its face
function facing(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const spot = (s, o = 0) => [from[0] + dx * s - dz * o, from[1] + dz * s + dx * o];
  return { length, n: [-dz, 0, dx], spot, at: (s, y, o) => { const [x, z] = spot(s, o); return [x, y, z]; } };
}
const rect = (b, layer, f, s0, s1, y0, y1, o) => b.quad(layer, f.at(s0, y0, o), f.at(s1, y0, o), f.at(s1, y1, o), f.at(s0, y1, o), f.n);

// A level surface with holes in it
function holed(b, layer, ring, holes, y, up) {
  const flat = (points) => points.map(([x, z]) => new THREE.Vector2(x, z));
  const all = [ring, ...holes].flat(), p = (i) => [all[i][0], y, all[i][1]];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat(ring), holes.map(flat))) b.tri(layer, p(i), p(j), p(k), [0, up, 0]);
}

// The four sides of a rectangle, facing into it
function lining(b, layer, { x0, x1, z0, z1 }, y0, y1) {
  for (const [x, n] of [[x0, 1], [x1, -1]]) b.quad(layer, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [n, 0, 0]);
  for (const [z, n] of [[z0, 1], [z1, -1]]) b.quad(layer, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, n]);
}

// The dark frames of a shut glass door, or a pair of them. o: how far out they stand
function doorFrames(b, f, s, { w, h, leaves = 1 }, o) {
  const s0 = s - w / 2, leaf = w / leaves, stile = 0.08;
  for (let i = 0; i < leaves; i++) {
    const a = s0 + leaf * i, c = a + leaf;
    rect(b, BAR, f, a, a + stile, 0, h, o);
    rect(b, BAR, f, c - stile, c, 0, h, o);
    for (const [y0, y1] of [[0, 0.22], [1.0, 1.08], [h - 0.1, h]]) rect(b, BAR, f, a + stile, c - stile, y0, y1, o);
  }
}

// ---------- the body ----------
const DOORS = []; // { id, inside, outside }: filled in below, for the passages
const EDGES = CORNERS.map(([x, z, look = {}], i) => {
  const to = BODY[(i + 1) % BODY.length], from = [x, z], f = facing(from, to), axis = x === to[0] ? 1 : 0;
  const along = (v) => Math.abs(v - from[axis]);
  const glass = look.glass === true ? [0, f.length] : look.glass?.map(along).sort((p, q) => p - q);
  const opening = look.door && { ...look.door, at: along(look.door.at) };
  if (opening) DOORS.push({ id: opening.id, outside: f.spot(opening.at, 1.0), inside: f.spot(opening.at, -0.8) });
  // The middle glass has its posts on the arches' and the piers' middles
  const a = ARCADES[look.arcade];
  const posts = a ? [7, 8, 9, 10, 11, 12, 13].map((k) => along(a.z0 + bayWidth(a) / 2 + (k * pitchOf(a)) / 2))
    : glass ? Array.from({ length: (look.panes ?? 1) - 1 }, (_, k) => glass[0] + ((glass[1] - glass[0]) * (k + 1)) / look.panes) : [];
  return { f, glass, posts, door: opening, notch: look.notch };
});

// Glass from the ground to the slab, its bars standing a little proud of it
function glazing(b, { f, glass: [s0, s1], posts, door: d }) {
  const half = 0.05, inDoor = (s) => d && Math.abs(s - d.at) < d.w / 2 + half;
  rect(b, GLASS, f, s0, s1, GROUND, SOFFIT, 0);
  rect(b, BAR, f, s0, s0 + 2 * half, GROUND, SOFFIT, 0.03);
  rect(b, BAR, f, s1 - 2 * half, s1, GROUND, SOFFIT, 0.03);
  for (const s of posts) rect(b, BAR, f, s - half, s + half, inDoor(s) ? TRANSOMS[0] : GROUND, SOFFIT, 0.03);
  for (const y of TRANSOMS) rect(b, BAR, f, s0, s1, y - half, y + half, 0.04);
  rect(b, BAR, f, s0, s1, SOFFIT - 2 * half, SOFFIT, 0.04);
  for (const [a, c] of d ? [[s0, d.at - d.w / 2], [d.at + d.w / 2, s1]] : [[s0, s1]]) rect(b, BAR, f, a, c, GROUND, 0.12, 0.04);
  if (d) doorFrames(b, f, d.at, d, 0.05);
}

const DOOR_DEPTH = 0.12; // of the doors in brick walls
const inBrick = (d, at = d.at) => ({ at, y: 0, w: d.w, h: d.h, depth: DOOR_DEPTH, fill: GLASS, reveal: BAR });

function bodyWalls(b) {
  for (const e of EDGES) {
    const { f, glass, notch } = e;
    // Under the ribs and over the arcades' ceilings brick runs up to the coffers; in the notches it stops at the holes' white sides
    const brick = (s0, s1, openings = []) => { if (s1 - s0 > 0.02) wall(b, BRICK, f.spot(s0), f.spot(s1), GROUND, notch ? SOFFIT : COFFER, openings, { uStart: s0 }); };
    if (glass) {
      brick(0, glass[0]);
      brick(glass[1], f.length);
      glazing(b, e);
    } else {
      brick(0, f.length, e.door ? [inBrick(e.door)] : []);
      if (e.door) doorFrames(b, f, e.door.at, e.door, 0.03 - DOOR_DEPTH);
    }
  }
  // The name, on the block east of the south arcade (y: the whole line's height, letters about half of it)
  b.sign('GRACE FORD SALVATORI HALL', [-51.55, -229.5], [-51.55, -226.1], 3.1, 3.35, '#0E0C0B', true, 'sans');
  b.sign('LETTERS, ARTS AND SCIENCES', [-51.55, -229.5], [-51.55, -226.1], 2.8, 2.98, '#0E0C0B', false, 'sans');
}

function arcade(b, a) {
  const { face, out, z0, z1 } = a, [[, from], [, to]] = endsOf(a);
  const front = face - out * SET, back = face - out * (THICK - SET);
  const openings = archesOf(a).map((o) => ({ ...o, y: -SUNK, h: o.h + SUNK })); // the same from either end
  wall(b, WHITE, [front, from], [front, to], -SUNK, COFFER, openings.map((o) => ({ ...o, depth: THICK - 2 * SET - 0.01 })));
  wall(b, WHITE, [back, to], [back, from], -SUNK, SOFFIT, openings.map((o) => ({ ...o, depth: 0.01 })));
  const rear = face - out * THICK, x = [Math.min(face, rear), Math.max(face, rear)];
  for (let i = 1; i < BAYS; i++) {
    const z = z0 + i * pitchOf(a) - PIER;
    b.box(BRICK, ...x, -SUNK, COFFER, z, z + PIER, { skip: 'top' });
  }
  // The flat ceiling, its edges inside the arcade's wall and the body
  const ceiling = out > 0 ? [-33.35, -29.9] : [-51.2, -47.75];
  b.flat(WHITE, rectangle(...ceiling, z0 - 0.03, z1 + 0.03), SOFFIT, -1);
}

// ---------- the slab ----------
function slab(b) {
  const outer = plan(SLAB), holes = HOLES.map(plan);
  b.loft(WHITE, outer.map(([x, z]) => [x, SOFFIT, z]), outer.map(([x, z]) => [x, ROOF, z]));
  holed(b, 'gravel', outer, holes, ROOF, 1);
  holed(b, WHITE, outer, [plan(INNER)], SOFFIT, -1);
  lining(b, WHITE, INNER, SOFFIT, COFFER);
  holed(b, RIBBED, plan(INNER), holes, COFFER, -1);
  for (const h of HOLES) {
    lining(b, WHITE, h, SOFFIT, ROOF);
    const x = h.out > 0 ? [h.x1, h.x1 + BEAM] : [h.x0 - BEAM, h.x0];
    b.box(RIBBED, ...x, SOFFIT, COFFER, h.z0, h.z1, { skip: h.out > 0 ? 'top left' : 'top right', bottom: true });
  }
  // Ribs across the long overhangs. They start inside the walls, or at the beam beside a hole.
  const evenly = (from, to) => { const n = Math.round((to - from) / RIB_SPACING); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
  for (const z of evenly(-292.85, -206.45)) {
    const beside = (out) => HOLES.find((h) => h.out === out && z + RIB / 2 > h.z0 && z - RIB / 2 < h.z1);
    const north = beside(1), south = beside(-1), sides = (hole, inner) => ({ skip: `top ${hole ? '' : inner} ${inner === 'left' ? 'right' : 'left'}`, bottom: true }); // a rib that starts at a beam shows its end
    b.box(RIBBED, north ? north.x1 + BEAM : -29.9, INNER.x1, SOFFIT, COFFER, z - RIB / 2, z + RIB / 2, sides(north, 'left'));
    b.box(RIBBED, INNER.x0, south ? south.x0 - BEAM : -51.2, SOFFIT, COFFER, z - RIB / 2, z + RIB / 2, sides(south, 'right'));
  }
  // And across the short ones at the ends; the corners between are plain
  for (const x of evenly(-51.35, -29.75)) {
    const inRecess = x + RIB / 2 > RECESS.x0 && x - RIB / 2 < RECESS.x1, sides = { skip: 'top front back', bottom: true };
    b.box(RIBBED, x - RIB / 2, x + RIB / 2, SOFFIT, COFFER, INNER.z0, -292.9, sides);
    b.box(RIBBED, x - RIB / 2, x + RIB / 2, SOFFIT, COFFER, inRecess ? RECESS.z0 - 0.1 : -206.5, INNER.z1, sides);
  }
  for (const r of ROOF_BOXES) b.box(BRICK, r.x0, r.x1, ROOF - 0.05, BOX_TOP, r.z0, r.z1, { topLayer: 'gravel' });
}

// ---------- the stair towers ----------
// Their doors open into the gaps: entrance 1330 in the west one, 1033 in the east one
const TOWER_DOORS = [
  { ...door(1330, -42.2), f: facing([WEST_TOWER.x0, WEST_TOWER.z1], [WEST_TOWER.x1, WEST_TOWER.z1]), s: -42.2 - WEST_TOWER.x0, side: 'front' },
  { ...door(1033, -41.75), f: facing([EAST_TOWER.x1, EAST_TOWER.z0], [EAST_TOWER.x0, EAST_TOWER.z0]), s: EAST_TOWER.x1 + 41.75, side: 'back' },
];
for (const { id, f, s } of TOWER_DOORS) DOORS.push({ id, outside: f.spot(s, 1.0), inside: f.spot(s, -0.8) });

function stairTowers(b) {
  TOWERS.forEach((t, i) => {
    const d = TOWER_DOORS[i];
    room(b, BRICK, t.x0, t.x1, t.z0, t.z1, GROUND, SOFFIT, { [d.side]: [inBrick(d, d.s)] });
    b.flat('gravel', plan(t), SOFFIT);
    doorFrames(b, d.f, d.s, d, 0.03 - DOOR_DEPTH);
  });
  // Pale landings across the gaps, with a rail along each open side: out of reach, for show
  for (const { x0, x1, z0, z1 } of GAPS) for (const y of LANDINGS) {
    b.box(RIBBED, x0, x1, y - LANDING, y, z0, z1, { skip: 'front back', bottom: true });
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      for (const h of [0.35, 0.7, 1.05]) b.box(BAR, x - 0.02, x + 0.02, y + h - 0.04, y + h, z0, z1, { skip: 'front back', bottom: true });
      const n = Math.round((z1 - z0) / 1.1);
      for (let k = 0; k <= n; k++) {
        const z = z0 + 0.05 + ((z1 - z0 - 0.1) * k) / n;
        b.box(BAR, x - 0.025, x + 0.025, y, y + 1.06, z - 0.025, z + 0.025);
      }
    }
  }
}

// ---------- walking ----------
// The ground under the slab, outside the body: the long sides, the ends, the east recess
const OVERHANGS = [
  { ...SLAB, x0: -29.25 }, { ...SLAB, x1: -51.85 },
  { ...SLAB, x0: -51.85, x1: -29.25, z1: -293.0 }, { ...SLAB, x0: -51.85, x1: -29.25, z0: -206.25 }, RECESS,
];
const WALKS = Object.values(ARCADES).map(({ inside: [x0, x1], z0, z1 }) => ({ x0, x1, z0, z1 }));

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Salvatori Hall, ${name}`, from, to, 0, kind);
  const middle = (h) => (h.z0 + h.z1) / 2;
  return [
    ...Object.entries(ARCADES).flatMap(([name, a]) => openingPassages(b, ...endsOf(a), archesOf(a), THICK, { name: `Salvatori Hall, ${name} arch`, reach: 1.2, inner: 1.0 })
      .filter((p) => p.kind !== 'pier')), // the strips of white at the two ends have a block right beside them
    ...WALKS.map(({ x0, x1, z0, z1 }) => go('arcade, end to end', [(x0 + x1) / 2, z0 + 0.8], [(x0 + x1) / 2, z1 - 0.8])),
    ...HOLES.map((h) => (h.out > 0 ? go('north notch', [h.x1 + 0.8, middle(h)], [h.x0 + 0.6, middle(h)]) : go('south notch', [h.x0 - 0.8, middle(h)], [h.x1 - 0.6, middle(h)]))),
    go('gap to the west stair tower', [-28.6, middle(GAPS[0])], [-52.8, middle(GAPS[0])]),
    go('gap to the east stair tower', [-28.6, -205.2], [-52.4, -205.2]),
    ...DOORS.map(({ id, outside, inside }) => go(`door ${id}`, outside, inside, 'blocked')),
  ];
}

export function buildSalvatoriLetters({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  bodyWalls(b);
  for (const a of Object.values(ARCADES)) arcade(b, a);
  slab(b);
  stairTowers(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  const at = (height) => (r) => ({ height, ring: scene(plan(r)) });
  // From the glass out to the piers' fronts
  const floors = Object.values(ARCADES).map(({ face, out, z0, z1 }) => (out > 0 ? { x0: -33.3, x1: face, z0, z1 } : { x0: face, x1: -47.8, z0, z1 }));
  const overhead = Object.values(ARCADES).map(({ inside, out, z0, z1 }) => (out > 0 ? { x0: -33.3, x1: inside[1], z0, z1 } : { x0: inside[0], x1: -47.8, z0, z1 })); // the slab over them, back to the glass
  const covered = [...OVERHANGS, ...floors].map(at(SOFFIT));
  const underLandings = GAPS.map(at(LANDINGS[0] - LANDING));
  return {
    height: ROOF, // the main roof; the two brick boxes on it reach 15.8 m
    collision: [
      ringSolid(b, BODY, -Infinity, ROOF),
      ...TOWERS.map((t) => box(t, -Infinity, SOFFIT)),
      ...Object.values(ARCADES).flatMap((a) => wallSolids(b, ...endsOf(a), 0, ROOF, archesOf(a), THICK)),
      // Overhead: the slab outside the body, the landings; and the boxes on the roof
      ...[...OVERHANGS, ...overhead].map((r) => box(r, SOFFIT, ROOF)),
      ...GAPS.flatMap((r) => LANDINGS.map((y) => box(r, y - LANDING, y))),
      ...ROOF_BOXES.map((r) => box(r, ROOF, BOX_TOP)),
    ],
    // The solid parts first, so no surveyed tree stands inside them, however short
    roofs: [
      { height: 0.1, ring: scene(BODY) }, ...TOWERS.map(at(0.1)),
      { height: ROOF, ring: scene(BODY) }, ...TOWERS.map(at(SOFFIT)), ...ROOF_BOXES.map(at(BOX_TOP)),
      ...covered, ...underLandings,
    ],
    ceilings: [...covered, ...underLandings],
    paved: [...floors, ...HOLES].map((r) => scene(plan(r))), // no grass or trees in the arcades and the notches
    passages: passages(b),
    minimap: [scene(BODY), ...TOWERS.map((t) => scene(plan(t))), ...floors.map((r) => scene(plan(r)))],
  };
}
