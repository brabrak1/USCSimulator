// Ahmanson Center, Animal Section (USC code ACX): a windowless tower of red
// panels, with the open walkways that join it to the Ahmanson Center's two main
// blocks (usc/ACB) and to Stauffer Hall of Science (usc/SHS): four decks and a
// roof slab over a raised platform, a raised walk south to the garden, and two
// flights of steps. What the numbers rest on:
//   * measured: the tower's outline and the doors at the walkways' ends (USC's
//     footprints and entrance points), and its roof heights (LiDAR: 26.3 m, and
//     21.1 m over the northeast corner);
//   * from an aerial photograph, corrected for its lean: the walkways' plan;
//   * read off photographs from three directions (southwest, northwest and a
//     sliver from the south-southeast; reference/building-photos/usc-ACX, usc-SHS
//     and usc-CEM): the panels, parapets, cross-beams, both visible doors, the
//     south steps. The floors are shared with usc/ACB and usc/SHS, whose doors
//     open onto them; the photographs alone put them about 0.2 m higher.
// Guesses:
//   * the whole north face and nearly all of the east face: panels like the
//     south face's; the doors USC lists there are left out, as no photo shows them;
//   * the link to the east block on every level (the aerial shows its top only);
//   * the south walkway's closed east end, about 0.7 m either way;
//   * the west steps' place, width and direction, and their number of risers;
//   * the platform under all three walkways, and the south walk between
//     x -193 and the south walkway, where plants hide it;
//   * the parapets' thickness, how far they stand proud of the decks, the size
//     of the beams, the spacing of the lights, the size of the doors, the door on
//     the second level (a dark opening shows there), and the tower's pale cap.
// Left out: stairs between the decks (none show in any photograph, so the decks
// cannot be reached), the banners, and a slight outward bow of the south parapets.
import { Builder, rectangle, circle, spread } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const RED = 'ahmansonRed', PALE = 'limestone', STONE = 'castStone';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const TOWER = { x0: -181.35, x1: -169.2, z0: -69.95, z1: -57.8 };
const LOW = { x0: -174.0, z0: -65.2 }; // the lower northeast corner runs from here to the tower's north and east faces
const PANEL = (TOWER.x1 - TOWER.x0) / 8; // eight panels a face, 1.52 m; the tower is square
// The walkways end 1 cm short of the neighbors' outer faces, so their end faces
// (seen through the 0.5 m recesses of the neighbors' panels) do not lie in the ribs' plane
const GAP = 0.01;
const SOUTH = { x0: -184.3, x1: TOWER.x0, z0: -80.565 + GAP, z1: -56.2 }; // from the west block, past the tower's south face
const WEST = { x0: TOWER.x0, x1: -163.82 - GAP, z0: -73.0, z1: TOWER.z0 }; // past its west face to Stauffer Hall
const LINK = { x0: -185.655 + GAP, x1: SOUTH.x0, z0: -60.5, z1: -57.5 }; // to the east block
const WALK = { x0: -199.6, x1: SOUTH.x0, z0: -72.7, z1: -70.0 }; // the raised south walk, open to the sky
// Steps, climbing in the direction `axis` from foot to head; lo and hi: their outer sides.
// railed: which sides have a handrail; posts: whether it stands on posts or hangs on the side wall
const RISERS = 6; // counted on the south steps
const SOUTH_STEPS = { axis: 'x', foot: -201.15, head: WALK.x0, lo: WALK.z0, hi: WALK.z1, railed: [false, true], posts: false };
const WEST_STEPS = { axis: 'z', foot: -74.6, head: WEST.z0, lo: -174.0, hi: -171.5, railed: [true, true], posts: true };

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const PLATFORM = 0.8, DECKS = [4.8, 8.8, 12.8, 16.8], THICK = 0.5; // floors, and the decks' thickness
const COVER = { y0: 19.3, y1: 20.8 }; // the roof slab over the walkways
const TOP = 26.3, LOW_TOP = 21.1, CAP = 0.3, CAP_OUT = 0.05; // the tower's roofs and their pale edge
const SOFFIT = DECKS[0] - THICK; // over the platform
const PARAPET = 1.05, W = 0.15; // height above the floor, thickness
const SET = 0.06; // the decks' edges lie this far behind the parapets
const STEP_WALL = 0.9; // the top of the steps' side walls at the foot; at the head they meet the parapet
const RAIL = { size: 0.05, off: 0.05 }; // the handrails, and their distance from the side walls

// ---------- the walkways' outline ----------
// All round the three walkways, the outside on the right, the way wall() wants
// its two ends. set: how far the free edges are drawn in. A third value marks
// an edge that lies against the tower, starting at that point.
const AGAINST = true;
const outline = (set, southWalk = false) => [
  [SOUTH.x0 + set, SOUTH.z0],
  ...(southWalk ? [[WALK.x1, WALK.z0], [WALK.x0, WALK.z0], [WALK.x0, WALK.z1], [WALK.x1, WALK.z1]] : []),
  [SOUTH.x0 + set, LINK.z0 + set], [LINK.x0, LINK.z0 + set], [LINK.x0, LINK.z1 - set], [SOUTH.x0 + set, LINK.z1 - set],
  [SOUTH.x0 + set, SOUTH.z1 - set], [SOUTH.x1 - set, SOUTH.z1 - set], [SOUTH.x1 - set, TOWER.z1],
  [SOUTH.x1, TOWER.z1, AGAINST], [TOWER.x0, TOWER.z0, AGAINST], [TOWER.x1, WEST.z1],
  [TOWER.x1, WEST.z1 - set], [WEST.x1, WEST.z1 - set], [WEST.x1, WEST.z0 + set],
  [SOUTH.x1 - set, WEST.z0 + set], [SOUTH.x1 - set, SOUTH.z0],
];
// The same as a plain ring, without the points that fall together when set is 0
const ringOf = (points) => points
  .filter((p, i) => { const q = points[(i + 1) % points.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.01; })
  .map(([x, z]) => [x, z]);

// ---------- parapets: [x0, x1, z0, z1] ----------
// No two overlap. The same on every level, but for the two that the platform
// opens: to the south walk, and at the west steps.
const SOUTH_EDGE = [SOUTH.x0, SOUTH.x0 + W, SOUTH.z0, LINK.z0 + W], WEST_EDGE = [WEST.x0, WEST.x1, WEST.z0, WEST.z0 + W];
const SAME = [
  [LINK.x0, LINK.x1, LINK.z0, LINK.z0 + W], [LINK.x0, LINK.x1, LINK.z1 - W, LINK.z1],
  [SOUTH.x0, SOUTH.x0 + W, LINK.z1 - W, SOUTH.z1], [SOUTH.x0 + W, SOUTH.x1, SOUTH.z1 - W, SOUTH.z1], // the south walkway's east end
  [SOUTH.x1 - W, SOUTH.x1, TOWER.z1, SOUTH.z1 - W], // past the tower the wall no longer closes its north side
  [TOWER.x1, WEST.x1, WEST.z1 - W, WEST.z1], // the bridge to Stauffer Hall
  [SOUTH.x1 - W, SOUTH.x1, SOUTH.z0, WEST.z0 + W], // the bridge to the west block
];
const DECK_PARAPETS = [SOUTH_EDGE, WEST_EDGE, ...SAME];
const PLATFORM_PARAPETS = [
  [SOUTH_EDGE[0], SOUTH_EDGE[1], SOUTH.z0, WALK.z0 + W], [SOUTH_EDGE[0], SOUTH_EDGE[1], WALK.z1 - W, LINK.z0 + W],
  [WEST.x0, WEST_STEPS.lo + W, WEST_EDGE[2], WEST_EDGE[3]], [WEST_STEPS.hi - W, WEST.x1, WEST_EDGE[2], WEST_EDGE[3]],
  [WALK.x0, WALK.x1, WALK.z0, WALK.z0 + W], [WALK.x0, WALK.x1, WALK.z1 - W, WALK.z1],
  ...SAME,
];

// ---------- the tower ----------
const DOOR = { w: 0.95, h: 2.2, depth: 0.12, fill: 'door', reveal: STONE };
const DOORS = { south: -64.9, west: -174.0 }; // USC's entrance points: z on the south face, x on the west
const southDoors = [{ ...DOOR, at: DOORS.south - TOWER.z0, y: PLATFORM }];
const westDoors = [PLATFORM, DECKS[0]].map((y) => ({ ...DOOR, at: TOWER.x1 - DOORS.west, y }));
const highRing = (out = 0) => [
  [TOWER.x0 - out, TOWER.z0 - out], [TOWER.x0 - out, TOWER.z1 + out], [LOW.x0 + out, TOWER.z1 + out],
  [LOW.x0 + out, LOW.z0 + out], [TOWER.x1 + out, LOW.z0 + out], [TOWER.x1 + out, TOWER.z0 - out],
];

// One wall of red panels: the thin pale joints between them stand 2 cm proud,
// on one grid for the whole tower, and stop at the doors
function panels(b, from, to, y0, y1, openings = []) {
  wall(b, RED, from, to, y0, y1, openings);
  const axis = from[0] === to[0] ? 1 : 0, way = Math.sign(to[axis] - from[axis]), length = Math.abs(to[axis] - from[axis]), half = 0.025;
  const point = (s) => from.map((v, i) => (i === axis ? v + way * s : v));
  for (let k = 1; k < 8; k++) {
    const s = ((axis ? TOWER.z0 : TOWER.x0) + k * PANEL - from[axis]) * way;
    if (s < 0.1 || s > length - 0.1) continue;
    let low = y0;
    const joint = (high) => wall(b, PALE, point(s - half), point(s + half), low, high, [], { inset: -0.02 });
    for (const o of openings.filter((d) => Math.abs(d.at - s) < d.w / 2 + half)) { joint(o.y); low = o.y + o.h; } // doors are listed from the bottom up
    joint(y1);
  }
}

function tower(b) {
  const { x0, x1, z0, z1 } = TOWER, high = TOP - CAP + 0.05, low = LOW_TOP - CAP + 0.05; // the walls end inside the caps
  panels(b, [x1, z0], [x0, z0], START, high, westDoors);
  panels(b, [x0, z0], [x0, z1], START, high, southDoors);
  panels(b, [x0, z1], [LOW.x0, z1], START, high); // east, then its lower part
  panels(b, [LOW.x0, z1], [x1, z1], START, low);
  panels(b, [x1, z1], [x1, LOW.z0], START, low); // north, the same
  panels(b, [x1, LOW.z0], [x1, z0], START, high);
  panels(b, [LOW.x0, z1], [LOW.x0, LOW.z0], LOW_TOP - 0.05, high); // the two walls above the low corner
  panels(b, [LOW.x0, LOW.z0], [x1, LOW.z0], LOW_TOP - 0.05, high);
  b.prism(PALE, highRing(CAP_OUT), TOP - CAP, TOP, { capLayer: 'gravel' });
  b.flat(PALE, highRing(CAP_OUT), TOP - CAP, -1);
  b.box(PALE, LOW.x0, x1 + CAP_OUT, LOW_TOP - CAP, LOW_TOP, LOW.z0, z1 + CAP_OUT, { bottom: true, topLayer: 'gravel' });
}

// ---------- the walkways ----------
// The upright faces along an outline's free edges
function skirt(b, layer, points, y0, y1) {
  points.forEach((p, i) => { if (p[2] !== AGAINST) wall(b, layer, p, points[(i + 1) % points.length], y0, y1); });
}

// Cross-beams under a slab whose underside is at y, and small round lights between every other pair
function soffit(b, y) {
  const deep = 0.25, half = 0.1, inside = (v, lo, hi) => v > lo && v < hi;
  const beam = (xa, xb, za, zb) => b.box(STONE, xa, xb, y - deep, y, za, zb, { skip: 'top', bottom: true });
  const light = (x, z) => b.flat('white', circle(x, z, 0.11, 8), y - 0.01, -1);
  const south = spread(15, SOUTH.z0, SOUTH.z1), west = spread(11, WEST.x0, WEST.x1); // 1.6 m apart
  south.forEach((z, i) => {
    beam(SOUTH.x0 + SET, SOUTH.x1 - (inside(z, TOWER.z0, TOWER.z1) ? 0 : SET), z - half, z + half);
    if (i % 2) light((SOUTH.x0 + SOUTH.x1) / 2, (z + south[i - 1]) / 2);
  });
  west.forEach((x, i) => {
    beam(x - half, x + half, WEST.z0 + SET, WEST.z1 - (inside(x, TOWER.x0, TOWER.x1) ? 0 : SET));
    if (i % 2) light((x + west[i - 1]) / 2, (WEST.z0 + WEST.z1) / 2);
  });
}

function walkways(b) {
  const parapets = (list, y) => { for (const [x0, x1, z0, z1] of list) b.box(PALE, x0, x1, y, y + PARAPET, z0, z1, { bottom: true }); };
  // The platform with the south walk
  const base = outline(0, true);
  skirt(b, PALE, base, START, PLATFORM);
  b.flat(STONE, ringOf(base), PLATFORM);
  parapets(PLATFORM_PARAPETS, PLATFORM);
  // The decks
  const deck = outline(SET), ring = ringOf(deck);
  for (const y of DECKS) {
    skirt(b, STONE, deck, y - THICK, y);
    b.flat(STONE, ring, y);
    b.flat(PALE, ring, y - THICK, -1);
    parapets(DECK_PARAPETS, y);
    soffit(b, y - THICK);
  }
  // The slab over them all: a deep pale edge, no parapet
  const cover = outline(0);
  skirt(b, PALE, cover, COVER.y0, COVER.y1);
  b.flat('gravel', ringOf(cover), COVER.y1);
  b.flat(PALE, ringOf(cover), COVER.y0, -1);
  soffit(b, COVER.y0);
}

// ---------- steps ----------
// A convex shape seen from the side, [[along, y], ...], drawn out from c0 to c1 across
function extrude(b, layer, axis, shape, c0, c1) {
  const p = (a, y, c) => (axis === 'x' ? [a, y, c] : [c, y, a]);
  const middle = [0, 1].map((k) => shape.reduce((sum, q) => sum + q[k], 0) / shape.length);
  shape.forEach(([a, y], i) => {
    const [a1, y1] = shape[(i + 1) % shape.length];
    b.quad(layer, p(a, y, c0), p(a1, y1, c0), p(a1, y1, c1), p(a, y, c1), p((a + a1) / 2 - middle[0], (y + y1) / 2 - middle[1], 0));
    if (i > 0 && i < shape.length - 1) for (const [c, out] of [[c0, -1], [c1, 1]]) b.tri(layer, p(...shape[0], c), p(a, y, c), p(a1, y1, c), p(0, 0, out));
  });
}

const RISE = PLATFORM / RISERS;
const runOf = (s) => (s.head - s.foot) / (RISERS - 1); // the platform is the top step
const RAIL_REACH = RAIL.off + RAIL.size; // from the side wall's inner face

function steps(b, s) {
  const { axis, foot, head, lo, hi } = s, run = runOf(s);
  for (let i = 0; i < RISERS - 1; i++) {
    const a0 = foot + i * run, a1 = a0 + run, y0 = i ? i * RISE : START, y1 = (i + 1) * RISE;
    if (axis === 'x') b.box(STONE, a0, a1, y0, y1, lo + W, hi - W, { skip: 'right front back' });
    else b.box(STONE, lo + W, hi - W, y0, y1, a0, a1, { skip: 'front left right' });
  }
  for (const c of [lo, hi - W]) extrude(b, PALE, axis, [[foot, START], [head, START], [head, PLATFORM + PARAPET], [foot, STEP_WALL]], c, c + W);
  const above = s.posts ? 0.85 : 0.6; // over the steps' front edges; a rail on a wall stays below the wall's top
  s.railed.forEach((railed, i) => {
    if (!railed) return;
    const c0 = i ? hi - W - RAIL_REACH : lo + W + RAIL.off, c1 = c0 + RAIL.size, metal = s.posts ? 'darkFrame' : 'steel';
    const y = (a) => RISE + ((PLATFORM - RISE) * (a - foot)) / (head - foot) + above;
    extrude(b, metal, axis, [[foot, y(foot)], [head, y(head)], [head, y(head) + RAIL.size], [foot, y(foot) + RAIL.size]], c0, c1);
    if (s.posts) for (const a of [foot + 0.1, head - 0.1]) extrude(b, metal, axis, [[a - 0.02, 0], [a + 0.02, 0], [a + 0.02, y(a)], [a - 0.02, y(a)]], c0, c1);
  });
}

// ---------- walking ----------
// The tower is closed. The platform is a walk surface, solid down to the ground:
// its parapets block, and it opens at the two flights of steps only. Each deck is
// a solid from its underside up, so the platform and the ground below are free.
function collision(b) {
  const box = ([x0, x1, z0, z1], y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const plan = [SOUTH, WEST, LINK].map(({ x0, x1, z0, z1 }) => [x0, x1, z0, z1]);
  const sides = [SOUTH_STEPS, WEST_STEPS].flatMap((s) => [0, 1, 2].flatMap((i) => { // the sloping side walls, in three pieces each
    const a = s.foot + ((s.head - s.foot) * i) / 3, a1 = s.foot + ((s.head - s.foot) * (i + 1)) / 3;
    const top = STEP_WALL + ((PLATFORM + PARAPET - STEP_WALL) * (i + 1)) / 3;
    return [[s.lo, s.lo + W + (s.railed[0] ? RAIL_REACH : 0)], [s.hi - W - (s.railed[1] ? RAIL_REACH : 0), s.hi]]
      .map(([c0, c1]) => box(s.axis === 'x' ? [a, a1, c0, c1] : [c0, c1, a, a1], -Infinity, top));
  }));
  return [
    ringSolid(b, highRing(), -Infinity, TOP),
    box([LOW.x0, TOWER.x1, LOW.z0, TOWER.z1], -Infinity, LOW_TOP),
    ...PLATFORM_PARAPETS.map((p) => box(p, -Infinity, PLATFORM + PARAPET)),
    ...sides,
    ...DECKS.flatMap((y) => [...plan.map((p) => box(p, y - THICK, y)), ...DECK_PARAPETS.map((p) => box(p, y, y + PARAPET))]),
    ...plan.map((p) => box(p, COVER.y0, COVER.y1)),
  ];
}

function passages(b) {
  const x = (SOUTH.x0 + SOUTH.x1) / 2, z = (WEST.z0 + WEST.z1) / 2, walk = (WALK.z0 + WALK.z1) / 2, link = (LINK.z0 + LINK.z1) / 2;
  const middle = (WEST_STEPS.lo + WEST_STEPS.hi) / 2, half = PLATFORM / 2; // a flight is given at half its height, within a step of both ends
  return [
    passage(b, 'Ahmanson tower south steps', [SOUTH_STEPS.foot - 1, walk], [WALK.x0 + 1.5, walk], half),
    passage(b, 'Ahmanson tower south walk to the platform', [WALK.x0 + 1, walk], [x, walk], PLATFORM),
    passage(b, 'Ahmanson tower south walkway, west to east', [x, SOUTH.z0 + 1.2], [x, SOUTH.z1 - 0.8], PLATFORM),
    passage(b, 'Ahmanson tower west walkway, south to north', [x, z], [WEST.x1 - 1.2, z], PLATFORM),
    passage(b, 'Ahmanson tower link to the east block', [x, link], [LINK.x0 + 0.5, link], PLATFORM),
    passage(b, 'Ahmanson tower west steps', [middle, WEST_STEPS.foot - 1], [middle, z], half),
    passage(b, 'Ahmanson tower west court', [-178, -76.2], [-166, -76.2]),
    passage(b, 'Ahmanson tower east side', [-179.5, TOWER.z1 + 0.9], [-170.5, TOWER.z1 + 0.9]),
    passage(b, 'Ahmanson tower south door', [x, DOORS.south], [TOWER.x0 + 1, DOORS.south], PLATFORM, 'blocked'),
    passage(b, 'Ahmanson tower west door', [DOORS.west, z], [DOORS.west, TOWER.z0 + 1], PLATFORM, 'blocked'),
    passage(b, 'Ahmanson tower walkway, west block door', [x, SOUTH.z0 + 1.2], [x, SOUTH.z0 - 1], PLATFORM, 'blocked'),
    passage(b, 'Ahmanson tower walkway, Stauffer Hall door', [WEST.x1 - 1.2, z], [WEST.x1 + 1, z], PLATFORM, 'blocked'),
    passage(b, 'Ahmanson tower walkway, east block door', [x, link], [LINK.x0 - 1, link], PLATFORM, 'blocked'),
  ];
}

export function buildAhmansonTower({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  tower(b);
  walkways(b);
  for (const s of [SOUTH_STEPS, WEST_STEPS]) steps(b, s);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const footprint = scene(rectangle(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1));
  const platform = scene(ringOf(outline(0, true))), covered = scene(ringOf(outline(0)));
  // Each flight is a slope through the front edge of every step, so it starts one
  // tread before the foot. It runs 5 cm on over the platform, to leave no seam.
  const flights = [SOUTH_STEPS, WEST_STEPS].map((s) => {
    const start = s.foot - runOf(s), end = s.head + 0.05, middle = (s.lo + s.hi) / 2;
    const at = (a) => (s.axis === 'x' ? b.toScene(a, middle) : b.toScene(middle, a));
    const ring = scene(s.axis === 'x' ? rectangle(start, end, s.lo, s.hi) : rectangle(s.lo, s.hi, start, end));
    return { ring, ramp: { from: at(start), to: at(s.head), y0: 0, y1: PLATFORM } };
  });
  return {
    height: TOP,
    collision: collision(b),
    walk: [{ ring: platform, y: PLATFORM }, ...flights],
    ceilings: [{ ring: covered, height: SOFFIT }],
    // The tower's whole footprint first, so no surveyed tree stands inside it, however short; the platform and steps are in `paved`
    roofs: [
      { height: 0.1, ring: footprint },
      { height: TOP, ring: scene(highRing()) }, { height: LOW_TOP, ring: scene(rectangle(LOW.x0, TOWER.x1, LOW.z0, TOWER.z1)) },
      { height: COVER.y1, ring: covered }, { height: SOFFIT, ring: covered },
    ],
    paved: [platform, ...flights.map((f) => f.ring)],
    passages: passages(b),
    minimap: [footprint, platform],
  };
}
