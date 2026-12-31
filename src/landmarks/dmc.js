// The John Medicine Crow Center (USC code DMC, the former Von KleinSmid
// Center). Built from the photographs and courtyard plan listed in
// LANDMARKS.md, with sizes from USC's footprint and the LiDAR survey:
//   * two long brick wings and, between their north ends, a shorter
//     pavilion wing;
//   * one thin pale roof over all of it, 11.3 m up and hanging 3.3 m past
//     the walls, with a single opening over the courtyard;
//   * screens of tall round arches joining the two wings, on the 44 column
//     positions in USC's footprint (which the plan also shows): two rows
//     across the open south end, one across the north end, and a ring
//     around the courtyard.
//   * the paved deck all of it stands on, 0.7 m above the street to the
//     south and west, with broad steps down to the walks (photographs and
//     the LiDAR surface; the ground to the north rises to the deck's level);
//   * the sunken garden in the courtyard: about 18 m square and 4.7 m below
//     the deck, inside a low planted parapet (LiDAR surface; no photograph
//     reaches into it, so its stair and planting are a plain reading).
// The 51 m tower is NOT built here. It is still drawn from its own record,
// exactly as before; the roof opening is cut to stand clear of it.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';

const X0 = 95.0, X1 = 144.8; // south and north ends of the long wings
const WEST = { z0: 47.0, z1: 62.5 }, EAST = { z0: 110.2, z1: 125.7 }; // the two long wings
const SOFFIT = 10.4, TOP = 11.3; // underside and top of the roof (survey: 11.2-11.3 m)
const OVERHANG = 3.3; // survey: the roof edge is 3.2-3.4 m outside the walls
// The roof's opening over the courtyard (survey), pulled back 0.5-0.8 m on
// its north and west edges so that no part of the roof touches the tower
const COURT = { x0: 104.25, x1: 121.2, z0: 70.2, z1: 101.7 };

const STEP = 4.875; // spacing of the columns
const PIER = 1.1; // each column is 1.1 m square
const FIRST = 66.9; // the first column of every row (z); nine columns reach 105.9
const ARCH_TOP = 9.6;
// The deck and the sunken garden (campus grid meters; LiDAR surface, 2023-24)
const DECK = { top: 0.7, x0: 92.0, x1: 148.0, z0: 43.0, z1: 130.5 };
const STEPS = { count: 4, run: 0.5 }; // broad steps down to the street on the south, west and east
const NORTH_SLOPE = 10; // meters over which the deck meets the higher ground to the north
const PIT = { x0: 103.0, x1: 121.0, z0: 85.0, z1: 103.0, floor: -4.0 };
const PARAPET = { width: 1.0, height: 0.6 }; // planted kerb round the garden (survey: 0.6 m above the deck)
const PIT_STAIR = { z0: 85.0, z1: 87.0, x1: 112.4 }; // down the garden's west side, from its south edge
const columnZ = (i) => FIRST + STEP * i;

// A screen of tall open arches from `from` to `to`, PIER thick, seen from
// both sides. centers: where each arch stands, measured from `from`.
function screen(b, from, to, centers, width = STEP - PIER) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const half = PIER / 2;
  const shift = (p, side) => [p[0] - dz * half * side, p[1] + dx * half * side];
  const arches = centers.map((at) => ({ at, y: 0, w: width, h: ARCH_TOP, arch: 'round', depth: PIER, fill: null, reveal: 'limestone' }));
  wall(b, 'brick', shift(from, 1), shift(to, 1), 0, SOFFIT, arches);
  wall(b, 'brick', shift(to, -1), shift(from, -1), 0, SOFFIT, arches.map((o) => ({ ...o, at: length - o.at, depth: 0.01 })));
}

// A long wall of tall narrow windows between brick fins
const SLOT = { y: 0.8, w: 0.55, h: 8.9, depth: 0.45, reveal: 'brick', fill: 'glass' };
const fins = (length, blank) => row(Math.floor((length - blank * 2) / 1.5), blank, length - blank, SLOT);

function wing(b, { z0, z1 }) {
  const length = X1 - X0;
  // The faces away from the courtyard have fins right up to both corners
  // (photographs), about 1.22 m apart: the plan draws four to a column bay
  const outerFins = row(40, 0.5, length - 0.5, SLOT);
  const west = z0 === WEST.z0;
  // West face (outside is toward -z), then east face
  wall(b, 'brick', [X1, z0], [X0, z0], 0, SOFFIT, west ? outerFins : fins(length, 3));
  wall(b, 'brick', [X0, z1], [X1, z1], 0, SOFFIT, west ? fins(length, 3) : outerFins);
  wall(b, 'brick', [X0, z0], [X0, z1], 0, SOFFIT); // south end: plain brick
  wall(b, 'brick', [X1, z1], [X1, z0], 0, SOFFIT); // north end
}

export function buildDmc({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  wing(b, WEST);
  wing(b, EAST);
  // The name, on the blank north end of the east wing (DMC-1.jpg; sizes are
  // estimated from it by perspective). The lines stand a little further apart
  // than in the photograph, so that their boxes do not overlap.
  const left = EAST.z1 - 1.5; // both lines start here
  b.sign('Dr. Joseph Medicine Crow', [X1, left], [X1, left - 4.2], 4.74, 5.33, '#0E0C0B', true);
  b.sign('Center for International and Public Affairs', [X1, left], [X1, left - 6.6], 4.14, 4.73, '#0E0C0B', true);

  // The pavilion wing: fins on its two long walls, plain brick ends. The
  // north wall shows through the arches in photographs; the south wall and
  // the ends follow the plan only. It is the record's only outline between the wings.
  const gridZ = (p) => p.x * b.sin + p.z * b.cos, gridX = (p) => p.x * b.cos - p.z * b.sin;
  const pavilion = record.polygons.map(([outer]) => outer).find((ring) => {
    const z = ring.reduce((sum, p) => sum + gridZ(p), 0) / ring.length;
    return ring.length <= 6 && z > WEST.z1 && z < EAST.z0;
  });
  if (pavilion) {
    const xs = pavilion.map(gridX), zs = pavilion.map(gridZ);
    const px0 = Math.min(...xs), px1 = Math.max(...xs), pz0 = Math.min(...zs), pz1 = Math.max(...zs);
    const length = pz1 - pz0;
    const slots = row(32, 0.4, length - 0.4, SLOT);
    const exit = 17.5; // the exit-only door in the south wall (entrance 205), meters from its west end
    wall(b, 'brick', [px1, pz1], [px1, pz0], 0, SOFFIT, slots); // north
    wall(b, 'brick', [px0, pz0], [px0, pz1], 0, SOFFIT, slots.filter((o) => Math.abs(o.at - exit) > 1.0)); // south
    wall(b, 'brick', [px1, pz0], [px0, pz0], 0, SOFFIT); // west end
    wall(b, 'brick', [px0, pz1], [px1, pz1], 0, SOFFIT); // east end
  }

  // Screens of arches. Across the two ends they run from wing to wing.
  const between = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => columnZ(i) + STEP / 2 - WEST.z1);
  const endBay = (FIRST - PIER / 2 - WEST.z1) / 2;
  const across = [endBay, ...between, EAST.z0 - WEST.z1 - endBay];
  for (const x of [X0 + PIER / 2, 100.5, X1 - PIER / 2]) screen(b, [x, WEST.z1], [x, EAST.z0], across);
  // Around the courtyard: the north side, then the two sides (five arches each)
  screen(b, [125, FIRST - PIER / 2], [125, columnZ(8) + PIER / 2], between.map((s) => s - (FIRST - PIER / 2 - WEST.z1)));
  const side = [0, 1, 2, 3, 4].map((i) => PIER + (STEP - PIER) / 2 + STEP * i);
  for (const z of [FIRST, columnZ(8)]) screen(b, [100.5 - PIER / 2, z], [125 + PIER / 2, z], side);

  // The roof: four slabs around the courtyard opening
  const out = { x0: X0 - OVERHANG, x1: X1 + OVERHANG, z0: WEST.z0 - OVERHANG, z1: EAST.z1 + OVERHANG };
  const slabs = [
    [out.x0, COURT.x0, out.z0, out.z1],
    [COURT.x1, out.x1, out.z0, out.z1],
    [COURT.x0, COURT.x1, out.z0, COURT.z0],
    [COURT.x0, COURT.x1, COURT.z1, out.z1],
  ];
  for (const [x0, x1, z0, z1] of slabs) b.box('limestone', x0, x1, SOFFIT, TOP, z0, z1, { bottom: true, topLayer: 'gravel' });

  const sunk = deck(b);

  // Walking: the wings, the pavilion, the tower's base, and every column
  // block; the arches between columns stay open.
  const collision = [...record.polygons.flat()];
  const columns = new Map();
  const column = (x, z) => columns.set(`${x.toFixed(1)},${z.toFixed(1)}`, [x, z]);
  for (let i = 0; i < 9; i++) for (const x of [X0 + PIER / 2, 100.5, 125, X1 - PIER / 2]) column(x, columnZ(i));
  for (let i = 1; i < 5; i++) for (const z of [FIRST, columnZ(8)]) column(100.5 + STEP * i, z);
  for (const [x, z] of columns.values()) collision.push(rectangle(x - PIER / 2, x + PIER / 2, z - PIER / 2, z + PIER / 2).map(([px, pz]) => b.toScene(px, pz)));
  // Roofed areas, so that no tree pokes up through the roof
  const roofs = slabs.map(([x0, x1, z0, z1]) => ({ height: SOFFIT, ring: rectangle(x0, x1, z0, z1).map(([px, pz]) => b.toScene(px, pz)) }));
  collision.push(...sunk.collision);
  return { height: TOP, collision, roofs, walk: sunk.walk, cuts: sunk.cuts };
}

// The deck, its steps, and the sunken garden. Returns what can be walked on,
// the garden's parapet (it blocks walking), and the garden as a cut below the street.
function deck(b) {
  const D = DECK, P = PIT, top = D.top;
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  // The deck's top, in four pieces round the garden, and its edges
  const pieces = [
    [D.x0, P.x0, D.z0, D.z1], [P.x1, D.x1, D.z0, D.z1],
    [P.x0, P.x1, D.z0, P.z0], [P.x0, P.x1, P.z1, D.z1],
  ];
  for (const [x0, x1, z0, z1] of pieces) b.box('castStone', x0, x1, 0, top, z0, z1, { skip: 'front back left right', topLayer: 'paving' });
  b.box('castStone', D.x0, D.x1, 0, top, D.z0, D.z1, { skip: 'top' });
  // Steps: south (toward -x), west (toward -z) and east (toward +z)
  const rise = top / STEPS.count, run = STEPS.run;
  for (let i = 0; i < STEPS.count - 1; i++) {
    const y = top - (i + 1) * rise, out = (i + 1) * run;
    b.box('castStone', D.x0 - out, D.x0 - i * run, 0, y, D.z0 - out, D.z1 + out, { skip: 'right', topLayer: 'paving' });
    b.box('castStone', D.x0 - out, D.x1, 0, y, D.z0 - out, D.z0 - i * run, { skip: 'front', topLayer: 'paving' });
    b.box('castStone', D.x0 - out, D.x1, 0, y, D.z1 + i * run, D.z1 + out, { skip: 'back', topLayer: 'paving' });
  }
  const reach = STEPS.count * run;
  // To the north the deck meets the rising ground in a gentle paved slope
  const n0 = D.x1, n1 = D.x1 + NORTH_SLOPE;
  b.quad('paving', [n0, top, D.z0, n0, D.z0], [n1, 0.02, D.z0, n1, D.z0], [n1, 0.02, D.z1, n1, D.z1], [n0, top, D.z1, n0, D.z1], [top, NORTH_SLOPE, 0]);
  for (const z of [D.z0, D.z1]) b.tri('castStone', [n0, 0, z], [n1, 0, z], [n0, top, z], [0, 0, z === D.z0 ? -1 : 1]);

  // The sunken garden: walls down to its floor, the floor, and the stair
  const f = P.floor;
  // its four walls, facing in
  b.quad('castStone', [P.x0, f, P.z0], [P.x0, f, P.z1], [P.x0, top, P.z1], [P.x0, top, P.z0], [1, 0, 0]);
  b.quad('castStone', [P.x1, f, P.z0], [P.x1, f, P.z1], [P.x1, top, P.z1], [P.x1, top, P.z0], [-1, 0, 0]);
  b.quad('castStone', [P.x0, f, P.z0], [P.x1, f, P.z0], [P.x1, top, P.z0], [P.x0, top, P.z0], [0, 0, 1]);
  b.quad('castStone', [P.x0, f, P.z1], [P.x1, f, P.z1], [P.x1, top, P.z1], [P.x0, top, P.z1], [0, 0, -1]);
  b.flat('paving', rectangle(P.x0, P.x1, P.z0, P.z1), f + 0.01);
  for (const [x0, x1, z0, z1] of [[107, 110, 92, 99], [114, 118.5, 89, 92], [114, 118.5, 97, 101]]) b.box('hedge', x0, x1, f, f + 0.7, z0, z1);
  const S = PIT_STAIR, n = Math.round((top - f) / 0.17), tread = (S.x1 - P.x0 - 1) / n, riseIn = (top - f) / n;
  b.box('castStone', P.x0, P.x0 + 1, f, top, S.z0, S.z1); // landing at the top
  for (let i = 0; i < n; i++) b.box('castStone', P.x0 + 1 + i * tread, P.x0 + 1 + (i + 1) * tread, f, top - (i + 1) * riseIn, S.z0, S.z1, { skip: 'left' });
  b.box('castStone', P.x0 + 1, S.x1, f, top + 0.9, S.z1, S.z1 + 0.2, { skip: 'top' }); // the stair's side wall
  // The planted parapet round the garden, open at the stair's head
  const W = PARAPET.width, H = top + PARAPET.height;
  const kerb = [
    [P.x0 - W, P.x0, S.z1, P.z1 + W], // south side, beside the stair's head
    [P.x1, P.x1 + W, P.z0 - W, P.z1 + W],
    [P.x0 - W, P.x1 + W, P.z0 - W, P.z0], [P.x0 - W, P.x1 + W, P.z1, P.z1 + W],
  ];
  kerb[2][0] = P.x0; // leave the stair's head open on the west side too
  for (const [x0, x1, z0, z1] of kerb) {
    b.box('castStone', x0, x1, top, H, z0, z1);
    b.box('hedge', x0 + 0.15, x1 - 0.15, H, H + 0.45, z0 + 0.15, z1 - 0.15);
  }

  const mid = (D.z0 + D.z1) / 2, midX = (D.x0 + D.x1) / 2;
  const walk = [
    { ring: scene(rectangle(D.x0, D.x1, D.z0, D.z1)), y: top },
    { ring: scene(rectangle(D.x0 - reach, D.x0, D.z0 - reach, D.z1 + reach)), ramp: { from: b.toScene(D.x0 - reach, mid), to: b.toScene(D.x0, mid), y0: 0, y1: top } },
    { ring: scene(rectangle(D.x0, D.x1, D.z0 - reach, D.z0)), ramp: { from: b.toScene(midX, D.z0 - reach), to: b.toScene(midX, D.z0), y0: 0, y1: top } },
    { ring: scene(rectangle(D.x0, D.x1, D.z1, D.z1 + reach)), ramp: { from: b.toScene(midX, D.z1 + reach), to: b.toScene(midX, D.z1), y0: 0, y1: top } },
    { ring: scene(rectangle(n0, n1, D.z0, D.z1)), ramp: { from: b.toScene(n1, mid), to: b.toScene(n0, mid), y0: 0, y1: top } },
    // the stair down into the garden counts inside the cut
    { ring: scene(rectangle(P.x0, S.x1, S.z0, S.z1)), ramp: { from: b.toScene(P.x0 + 1, (S.z0 + S.z1) / 2), to: b.toScene(S.x1, (S.z0 + S.z1) / 2), y0: top, y1: f }, below: true },
  ];
  const collision = kerb.map(([x0, x1, z0, z1]) => scene(rectangle(x0, x1, z0, z1)));
  collision.push(scene(rectangle(P.x0 + 1, S.x1, S.z1, S.z1 + 0.2)));
  const cuts = [{ ring: scene(rectangle(P.x0, P.x1, P.z0, P.z1)), y: f }];
  return { walk, collision, cuts };
}
