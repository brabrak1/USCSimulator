// The Elvon and Mabel Musick Law Building (USC code LAW): a warm grey concrete
// block whose upper floors hang about 3 m past the ground-floor glass, on
// free-standing blade piers, with a fourth storey set back on the roof. Built
// from USC's footprint (which gives every pier), the LiDAR survey and
// street-level photographs, listed in LANDMARKS.md:
//   * the main block is 14.0 m high and the fourth storey 18.6 m (LiDAR);
//   * the piers stand 6.09 m apart, and the windows follow them;
//   * the middle of the south side has no colonnade: its glass is flush.
// Simplified: the entrance porch and its steps are not measured, so everything
// stands at y = 0; the curved form and the well on the roof are left out.
import { Builder } from './kit.js';
import { wall, row } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const SOFFIT = 3.6; // underside of the overhang (from photographs)
const EAVE = 14.0, TOP = 18.6; // LiDAR: the main roof and the fourth storey's

// Campus-grid meters: x toward campus north, z toward campus east. Each ring
// runs with the outside on the right, the way wall() wants its two ends.
const OUTER = [ // the upper floors
  [-161.69, 144.39], [-161.69, 184.56], [-155.61, 184.56], [-155.61, 207.08], [-149.52, 207.08],
  [-149.52, 219.3], [-143.44, 219.3], [-143.44, 231.46], [-118.53, 231.46], [-118.53, 144.39],
];
const CORE = [ // the ground floor's glass line
  [-158.65, 147.42], [-158.65, 184.56], [-155.61, 184.56], [-155.61, 207.08], [-149.52, 207.08],
  [-149.52, 213.25], [-143.44, 213.25], [-143.44, 219.28], [-142.95, 219.28], [-142.95, 222.34],
  [-140.44, 222.34], [-140.44, 228.45], [-121.57, 228.45], [-121.57, 194.5], [-124.88, 194.5],
  [-124.88, 184.34], [-121.57, 184.34], [-121.57, 147.42],
];
const FOURTH = [ // simplified from noisy LiDAR, about 1 m either way
  [-156.9, 150.4], [-156.9, 182.7], [-149.5, 182.7], [-149.5, 219.3], [-138.4, 219.3],
  [-138.4, 226], [-124.3, 226], [-124.3, 150.4],
];

// The blade piers, from USC's footprint. outer: the end flush with the wall
// above; inner: the end facing the glass; at: their centers along the wall.
const PIER_WIDTH = 0.61;
const PIER_ROWS = [
  { along: 'z', outer: -118.53, inner: -120.67, at: [150.86, 156.95, 163.03, 169.12, 175.2, 181.3, 188.6, 194.68, 200.77, 206.86, 212.94, 219.02, 225.11] }, // north
  { along: 'z', outer: -161.69, inner: -159.55, at: [150.77, 156.86, 162.95, 169.03, 175.12, 181.2] }, // south-west wing
  { along: 'x', outer: 144.39, inner: 146.53, at: [-124.93, -131.0, -137.07, -143.15, -149.23, -155.31] }, // west
  { along: 'x', outer: 231.46, inner: 229.33, at: [-124.92, -130.99, -137.07] }, // east
  { along: 'z', outer: -143.44, inner: -141.3, at: [225.1] }, // south-east
];

// Where one window bay ends and the next begins: at every pier, at the edge of
// the joint on the north side, and, where there are no piers, on the same module
const BAY_LINES = [
  ...PIER_ROWS.flatMap(({ along, outer, at }) => at.map((c) => (along === 'z' ? [outer, c] : [c, outer]))),
  [-118.53, 187.2],
  [-155.61, 188.6], [-155.61, 194.68], [-155.61, 200.77],
  [-149.52, 213.25],
];

// The two rows of recessed windows (heights and depth read from photographs)
const WINDOW = { w: 5.4, depth: 0.6, reveal: 'lawConcrete', fill: 'glass', bars: { across: 4, up: 1 }, barLayer: 'darkFrame' };
const WINDOW_ROWS = [{ y: 5.5, h: 2.7 }, { y: 9.45, h: 2.7 }];
const BESIDE_LINE = 0.345; // concrete between a window and its bay line
const AT_CORNER = 0.62; // more at outside corners, so that two recesses never meet
const SMALLEST_BAY = 2; // narrower pieces (the joint) have no window
const CROSSBAR = { below: 0.6, height: 0.14, t0: 0.1, t1: 0.3 }; // concrete bar in front of the glass, below each head

// The ribbed joint west of the entrance: four grooves between z 187.08 and 188.13
const GROOVES = [187.15, 187.45, 187.75, 188.05];
const GROOVE = { y: 3.75, w: 0.15, h: 10.1, depth: 0.12, reveal: 'lawConcrete', fill: 'lawConcrete' };

// Fourth storey: narrow windows between fins on the south and east. No
// photograph shows the other two sides, which are left plain.
const FIN_PITCH = 1.52;
const FIN_WINDOW = { y: 14.8, w: 0.9, h: 1.9, depth: 0.3, reveal: 'lawConcrete', fill: 'glass' };

// Ground-floor glass; its sill height is an estimate
const GLAZING = { y: 0.6, h: 2.8, depth: 0.15, reveal: 'darkFrame', fill: 'glass', barLayer: 'darkFrame', barWidth: 0.03 };
const PANE = 1.3; // spacing of its bars
const GLAZING_MARGIN = 0.3;
// The north entrance's double doors, from USC's entrance points; their width is a guess
const ENTRANCE = { x: -124.88, z: 191.6 };
const DOORS = { y: 0, w: 1.8, h: 2.4, depth: 0.15, reveal: 'darkFrame', fill: 'glass', bars: { across: 2, up: 1 }, barLayer: 'darkFrame', barWidth: 0.05 };
const TRANSOM = { ...DOORS, y: 2.5, h: 0.9 };
const BESIDE_DOORS = 0.15;

// The sides of a ring: ends, length, direction, which way they face, and
// whether each end is an outside corner
function sides(ring) {
  const n = ring.length;
  const list = ring.map((from, i) => {
    const to = ring[(i + 1) % n];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
    return { from, to, length, dx, dz, out: [-dz, dx] };
  });
  const outside = (p, q) => p.dx * q.dz - p.dz * q.dx < 0;
  return list.map((s, i) => ({ ...s, startOutside: outside(list[(i + n - 1) % n], s), endOutside: outside(s, list[(i + 1) % n]) }));
}

// How far along a side a grid point lies, or null when it is not on that side
function along({ from, length, dx, dz }, [x, z]) {
  const s = (x - from[0]) * dx + (z - from[1]) * dz;
  const off = (x - from[0]) * dz - (z - from[1]) * dx;
  return Math.abs(off) < 0.05 && s > 0.05 && s < length - 0.05 ? s : null;
}

// One window per bay of a side of the upper floors. End bays that are
// narrower than the module get a narrower window.
function windows(side) {
  const lines = BAY_LINES.map((p) => along(side, p)).filter((s) => s !== null).sort((p, q) => p - q);
  const stops = [0, ...lines, side.length];
  const out = [];
  for (let i = 1; i < stops.length; i++) {
    if (stops[i] - stops[i - 1] < SMALLEST_BAY) continue;
    const s0 = stops[i - 1] + (i === 1 && side.startOutside ? AT_CORNER : BESIDE_LINE);
    const s1 = stops[i] - (i === stops.length - 1 && side.endOutside ? AT_CORNER : BESIDE_LINE);
    for (const level of WINDOW_ROWS) out.push({ ...WINDOW, ...level, at: (s0 + s1) / 2, w: Math.min(WINDOW.w, s1 - s0) });
  }
  return out;
}

// The thin concrete bar across a window, standing free in its recess
function crossbar(b, { from, dx, dz }, o) {
  const at = (s, t) => [from[0] + dx * s + dz * t, from[1] + dz * s - dx * t]; // t: back into the wall
  const [ax, az] = at(o.at - o.w / 2, CROSSBAR.t0), [bx, bz] = at(o.at + o.w / 2, CROSSBAR.t1);
  const y = o.y + o.h - CROSSBAR.below;
  b.box('lawConcrete', Math.min(ax, bx), Math.max(ax, bx), y - CROSSBAR.height / 2, y + CROSSBAR.height / 2, Math.min(az, bz), Math.max(az, bz), { bottom: true });
}

function upperFloors(b) {
  for (const side of sides(OUTER)) {
    const openings = windows(side);
    const grooves = GROOVES.map((z) => along(side, [OUTER[8][0], z])).filter((s) => s !== null).map((at) => ({ ...GROOVE, at }));
    wall(b, 'lawConcrete', side.from, side.to, SOFFIT, EAVE, [...openings, ...grooves]);
    for (const o of openings) crossbar(b, side, o);
  }
  b.flat('lawConcrete', OUTER, SOFFIT, -1); // closes the overhang from below
  b.flat('gravel', OUTER, EAVE); // gravel is a guess: no photograph shows the roof
}

function fourthStorey(b) {
  for (const side of sides(FOURTH)) {
    const glazed = side.out[0] < -0.5 || side.out[1] > 0.5; // south or east
    const n = Math.floor((side.length - (FIN_PITCH - FIN_WINDOW.w)) / FIN_PITCH);
    const middle = side.length / 2, half = (n * FIN_PITCH) / 2;
    wall(b, 'lawConcrete', side.from, side.to, EAVE, TOP, glazed ? row(n, middle - half, middle + half, FIN_WINDOW) : []);
  }
  b.flat('gravel', FOURTH, TOP);
}

// Ground-floor glass between two points along a wall
const glazing = (s0, s1) => ({ ...GLAZING, at: (s0 + s1) / 2, w: s1 - s0, bars: { across: Math.max(1, Math.round((s1 - s0) / PANE)), up: 1 } });

function groundFloor(b) {
  for (const side of sides(CORE)) {
    const s0 = GLAZING_MARGIN, s1 = side.length - GLAZING_MARGIN;
    const door = along(side, [ENTRANCE.x, ENTRANCE.z]);
    const beside = DOORS.w / 2 + BESIDE_DOORS;
    const openings = door !== null
      ? [glazing(s0, door - beside), { ...DOORS, at: door }, { ...TRANSOM, at: door }, glazing(door + beside, s1)]
      : s1 - s0 > 1 ? [glazing(s0, s1)] : [];
    // 2 cm down: wall() leaves a strip that high under an opening, which would show below the doors
    wall(b, 'lawConcrete', side.from, side.to, -0.02, SOFFIT, openings);
  }
}

// Each pier as [x0, x1, z0, z1]
const PIERS = PIER_ROWS.flatMap(({ along: axis, outer, inner, at }) => at.map((c) => {
  const deep = [Math.min(outer, inner), Math.max(outer, inner)], wide = [c - PIER_WIDTH / 2, c + PIER_WIDTH / 2];
  return axis === 'z' ? [...deep, ...wide] : [...wide, ...deep];
}));

// Ways through the colonnade, and the shut doors at the back of the entrance recess
const passages = (b) => [
  passage(b, 'Law Building colonnade, north bay', [-117.3, 159.99], [-121.12, 159.99]),
  passage(b, 'Law Building colonnade, behind the north piers', [-121.12, 159.99], [-121.12, 172.16]),
  passage(b, 'Law Building colonnade, west bay', [-134.03, 143.2], [-134.03, 146.97]),
  passage(b, 'Law Building entrance recess', [-117.3, ENTRANCE.z], [ENTRANCE.x + 0.5, ENTRANCE.z]),
  passage(b, 'Law Building entrance doors', [ENTRANCE.x + 1.2, ENTRANCE.z], [ENTRANCE.x - 1.2, ENTRANCE.z], 0, 'blocked'),
];

export function buildLaw({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  groundFloor(b);
  for (const [x0, x1, z0, z1] of PIERS) b.box('lawConcrete', x0, x1, 0, SOFFIT, z0, z1, { skip: 'top' });
  upperFloors(b);
  fourthStorey(b);

  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  return {
    height: TOP,
    collision: [
      ringSolid(b, CORE, -Infinity, SOFFIT),
      ...PIERS.map((p) => boxSolid(b, ...p, -Infinity, SOFFIT)),
      ringSolid(b, OUTER, SOFFIT, EAVE),
      ringSolid(b, FOURTH, EAVE, TOP),
    ],
    // The whole outline: the ground floor inside it is solid, so only the colonnade can be under it
    ceilings: [{ ring: scene(OUTER), height: SOFFIT }],
    // The soffit counts as a roof too: a tree recorded inside the colonnade is left out, not squeezed under it
    roofs: [{ height: SOFFIT, ring: scene(OUTER) }, { height: EAVE, ring: scene(OUTER) }, { height: TOP, ring: scene(FOURTH) }],
    passages: passages(b),
    minimap: [scene(OUTER)], // the whole building, not just its ground floor
  };
}
