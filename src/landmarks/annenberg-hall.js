// Wallis Annenberg Hall (USC code ANN; Harley Ellis Devereaux, opened 2014),
// the Collegiate Gothic home of USC Annenberg beside the bookstore: four rows of
// windows in brick with pale limestone trim, two gabled wings and a tile slope
// on each street side, and a flat-topped plaza corner with one big glazed arch
// on each of its two faces. What the numbers rest on:
//   * measured: the plan and the doors (USC's footprint and entrance points), the
//     centers of the street bays (the recesses in USC's detailed footprint), the
//     19.3 m wall top and the 22.5 m tile crest (LiDAR);
//   * read off five photographs (reference/building-photos/usc-ANN and the
//     Wikimedia Commons one in LANDMARKS.md): the heights and sizes of all the
//     windows, panels and arches, good to about 0.5 m.
// Guesses:
//   * the wings' apex at 22.5 m, LiDAR's highest value (OSM says 24.0);
//   * the plaza corner level with the walls beside it (LiDAR gives 20.5 m there);
//   * the north crest as high as the west one (LiDAR gives 20.9 m there);
//   * the wings' window sizes;
//   * the whole southeast courtyard, which no photograph shows: it repeats the
//     street bays, and its surveyed doors (467, 2201, 2202, 2203) are left out.
import { Builder } from './kit.js';
import { banded, openingOutline, row, wall } from './kit-walls.js';
import { wallsAround } from './village.js';
import { withChain } from './outline-cut.js';
import { CAMPUS_GRID } from './campus-grid.js';

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const COPING = 18.9, TOP = 19.3, RIDGE = 22.5;
const ROOF = TOP - 0.6; // the flat gravel roof
const BASE = { y0: START, y1: 1.0, out: 0.03 };
const CORNICE = { y0: 14.2, y1: 14.5, out: 0.12 };

// The plaza corner, campus-grid meters, in order along the building's edge.
// USC's footprint zigzags here; these straight faces replace that stretch of it
// for the walls, the roof, and walking alike.
const BAY = [[-38.0, -163.2], [-35.8, -160.8], [-30.0, -160.8], [-30.0, -161.8], [-28.1, -161.8], [-28.1, -159.9], [-29.1, -159.9], [-29.1, -154.1]];
// Its two main faces (the middle of each) and the arch on each, centered on a surveyed door
const PLAZA = [
  { middle: [-32.9, -160.8], arch: [-33.45, -160.8] }, // entrance 1024
  { middle: [-29.1, -157.0], arch: [-29.1, -156.44] }, // entrance 2200
];
const PLAZA_STONE = 10.1; // limestone up to here on those two faces

// The street bays, scene meters: the middles of the recesses in USC's detailed footprint
const STREET_BAYS = [
  { at: [-167.14, -30.93] }, { at: [-169.12, -27.16], door: true }, { at: [-171.14, -23.42] }, { at: [-173.14, -19.67] }, // west; entrance 1099
  { at: [-137.52, -41.82] }, { at: [-133.76, -39.83] }, { at: [-130.0, -37.83] }, // north
  { at: [-121.54, -25.76] }, { at: [-124.51, -20.16] }, // east
  { at: [-172.09, -3.17], door: true }, { at: [-176.48, -5.5] }, // south; entrance 425
];
const PANEL = { w: 2.5, depth: 0.15, fill: 'limestone', reveal: 'limestone' };

// The two street sides with tile roofs, campus-grid meters. axis: the coordinate
// that runs along the street (0 = x, 1 = z); inward: which way the other one runs
// into the building. The tiles rise from `eave` to `crest`. Wings in order along
// the street: the middle of each one's face, and how far its outer side wall
// goes back in the footprint (behind that, its eave stands over the flat roof).
const STREETS = [
  { axis: 0, inward: 1, eave: -162.52, crest: -158.8, wings: [{ middle: [-72.8, -162.9], sideTo: -160.86 }, { middle: [-42.5, -163.2], sideTo: -163.2 }] }, // west
  { axis: 1, inward: -1, eave: -27.25, crest: -31.2, wings: [{ middle: [-26.6, -148.3], sideTo: -28.05 }, { middle: [-26.9, -124.4], sideTo: -31.15 }] }, // north
];
const RAKE = { deep: 0.4, out: 0.08, back: 0.3 }; // the limestone coping up the gables

export function buildAnnenbergHall({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const g = new Builder(layers, CAMPUS_GRID, index);
  const toGrid = (p) => [p.x * g.cos - p.z * g.sin, p.x * g.sin + p.z * g.cos];
  const [[outer]] = record.polygons;
  const ring = withChain(outer, BAY.map(([x, z]) => g.toScene(x, z)));
  const points = ring.map(toGrid);

  const edges = edgesOf(ringClockwise(ring) ? points : [...points].reverse());
  const nearest = (middle) => edges.reduce((best, e) => (distance(e.middle, middle) < distance(best.middle, middle) ? e : best));
  for (const { middle, arch } of PLAZA) nearest(middle).arch = arch;
  for (const { at, door } of STREET_BAYS) {
    const p = toGrid({ x: at[0], z: at[1] });
    const e = edges.reduce((best, other) => (offEdge(other, p) < offEdge(best, p) ? other : best));
    e.bays.push({ at: alongEdge(e, p), door });
  }
  const streets = STREETS.map((street) => layOut(street, nearest));
  for (const e of edges) {
    e.between = streets.some((street) => betweenWings(street, e.middle));
    // Elsewhere (the courtyard) evenly spaced bays on every wall long enough
    if (!e.bays.length && !e.wing && !e.arch && e.length >= 5.4) {
      e.bays = row(Math.floor((e.length - 1.0) / 4.4), 0.5, e.length - 0.5, {});
    }
  }

  const hasBase = (e) => !e.arch;
  const hasCornice = (e) => !e.wing && !e.previous.wing && !e.next.wing; // it stops at the wings' sides
  for (const e of edges) {
    const f = face(g, e);
    const openings = e.arch ? plazaFace(f, e) : e.wing ? wingFace(f, e) : bayWall(f, e);
    if (hasBase(e)) band(f, 'stone', e, hasBase, BASE, openings);
    if (hasCornice(e)) band(f, 'limestone', e, hasCornice, CORNICE);
  }

  // The parapet's inner face, seen from above across the roof; there is none under the tiles
  const gridRing = points.map(([x, z]) => ({ x, z }));
  wallsAround(g, [[ROOF, TOP, 'limestone']], gridRing, true, () => [], (p, q) => {
    const middle = [(p.x + q.x) / 2, (p.z + q.z) / 2];
    return streets.some((street) => underTiles(street, middle));
  });
  b.flat('gravel', ring.map((p) => [p.x, p.z]), ROOF);
  for (const street of streets) tileRoof(g, street);
  return { height: RIDGE, collision: [ring] };
}

// ---------- plan helpers (campus-grid [x, z] points) ----------
const ringClockwise = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + (q.x - p.x) * (q.z + p.z); }, 0) > 0;
const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
const alongEdge = (e, p) => dot([p[0] - e.from[0], p[1] - e.from[1]], e.d);
function offEdge(e, p) {
  const s = Math.max(0, Math.min(e.length, alongEdge(e, p)));
  return distance(p, [e.from[0] + e.d[0] * s, e.from[1] + e.d[1] * s]);
}

// The outline's walls, each left to right as seen from outside: d along it, n out of it
function edgesOf(corners) {
  const edges = corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length], length = distance(from, to);
    const d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    return { from, to, length, d, n: [-d[1], d[0]], middle: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], bays: [] };
  });
  edges.forEach((e, i) => { e.next = edges[(i + 1) % edges.length]; e.next.previous = e; });
  return edges;
}

// A wall's own axes: x along it from its left end, z out of it
const face = (g, e) => new Builder(g.layers, { ...g.toScene(...e.from), angle: g.place.angle + Math.atan2(e.from[1] - e.to[1], e.to[0] - e.from[0]) }, g.index);

// A street with its two wings found in the outline: lo and hi are a wing's sides
// along the street, `outer` the side away from the other wing
function layOut(street, nearest) {
  const wings = street.wings.map(({ middle, sideTo }, k) => {
    const e = nearest(middle);
    e.wing = true;
    const [lo, hi] = [e.from, e.to].sort((p, q) => p[street.axis] - q[street.axis]);
    return { e, sideTo, outer: k ? hi : lo, inner: k ? lo : hi, way: k ? 1 : -1, ridge: e.middle[street.axis] };
  });
  return { ...street, wings };
}
const beforeCrest = (street, p) => (p[1 - street.axis] - street.crest) * street.inward < 0;
const underTiles = (street, p) => beforeCrest(street, p)
  && p[street.axis] > street.wings[0].outer[street.axis] - 0.05 && p[street.axis] < street.wings[1].outer[street.axis] + 0.05;
const betweenWings = (street, p) => beforeCrest(street, p)
  && p[street.axis] > street.wings[0].inner[street.axis] + 0.1 && p[street.axis] < street.wings[1].inner[street.axis] - 0.1;

// ---------- pieces on one wall (its own axes) ----------
const rect = (f, layer, s0, s1, y0, y1, z) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, 1]);

// A window in front of a panel's stone back (which is at z = -PANEL.depth): glass, then stone mullions
function glaze(f, at, w, y0, y1, lights = 3) {
  rect(f, 'glassLight', at - w / 2, at + w / 2, y0, y1, -0.11);
  for (let i = 1; i < lights; i++) {
    const s = at - w / 2 + (w * i) / lights;
    rect(f, 'limestone', s - 0.05, s + 0.05, y0, y1, -0.07);
  }
}

// The dark frames of a pair of glazed doors
function doorFrames(f, at, w, h, z) {
  const half = w / 2, stile = 0.08, post = 0.05;
  rect(f, 'darkFrame', at - half, at - half + stile, 0, h, z);
  rect(f, 'darkFrame', at + half - stile, at + half, 0, h, z);
  rect(f, 'darkFrame', at - post, at + post, 0, h, z);
  for (const [s0, s1] of [[at - half + stile, at - post], [at + post, at + half - stile]]) {
    rect(f, 'darkFrame', s0, s1, 0, 0.2, z);
    rect(f, 'darkFrame', s0, s1, h - 0.1, h, z);
  }
}

// The third-floor and top-floor panels of one bay
const upperPanels = (at, w = PANEL.w) => [
  { ...PANEL, at, w, y: 10.3, h: 3.5 },
  { ...PANEL, at, w, y: 14.8, h: 3.6, arch: 'pointed' },
];
function glazeUpper(f, at, w = 1.9) {
  glaze(f, at, w, 10.5, 12.1);
  glaze(f, at, w, 14.9, 16.3);
}

// A brick wall with its bays: a tall pointed panel holding the two lower rows, and the two upper panels
function bayWall(f, e) {
  const openings = e.bays.flatMap(({ at, door }) => {
    const y = door ? 0 : 0.4;
    return [{ ...PANEL, at, y, h: 9.0 - y, arch: 'pointed' }, ...upperPanels(at)];
  });
  // Between the wings the coping stands in front of the wall (see tileRoof)
  const zones = [[START, COPING, 'brick'], ...(e.between ? [] : [[COPING, TOP, 'limestone']])];
  banded(f, zones, [0, 0], [e.length, 0], openings);
  for (const { at, door } of e.bays) {
    if (door) {
      rect(f, 'glassLight', at - 1.0, at + 1.0, 0, 2.6, -0.11);
      doorFrames(f, at, 2.0, 2.6, -0.07);
    } else glaze(f, at, 1.9, 0.6, 3.5);
    glaze(f, at, 1.9, 5.2, 7.1);
    glazeUpper(f, at);
  }
  return openings;
}

// A main face of the plaza corner: one big arch in limestone, two bays of brick above
function plazaFace(f, e) {
  const at = alongEdge(e, e.arch), L = e.length;
  const arch = { at, y: 0, w: 3.2, h: 7.8, arch: 'pointed', depth: 0.6, fill: 'glassLight', reveal: 'limestone', bars: { across: 4, up: 2 }, barLayer: 'darkFrame' };
  const bays = row(2, 0.3, L - 0.3, {}).map((o) => o.at); // panels a little narrower here, to fit two
  const openings = [arch, ...bays.flatMap((s) => upperPanels(s, 2.3))];
  banded(f, [[START, PLAZA_STONE, 'limestone'], [PLAZA_STONE, COPING, 'brick'], [COPING, TOP, 'limestone']], [0, 0], [L, 0], openings);
  doorFrames(f, at, 1.6, 2.57, -0.53); // under the arch's crossbar
  for (const s of bays) glazeUpper(f, s, 1.8);
  f.sign('WALLIS ANNENBERG HALL', [L / 2 - 2.7, 0], [L / 2 + 2.7, 0], 9.3, 9.8, '#4A3F30');
  return openings;
}

// A wing's front: small pointed windows in a stone panel, a limestone bay standing
// 0.5 m out over them, and a brick gable with a limestone coping
function wingFace(f, e) {
  const L = e.length, at = L / 2;
  const low = { at, y: 0.4, w: 3.4, h: 3.4, depth: PANEL.depth, fill: 'limestone', reveal: 'limestone' };
  wall(f, 'brick', [0, 0], [L, 0], START, TOP, [low]);
  for (const s of [-1.2, -0.4, 0.4, 1.2]) {
    const light = openingOutline({ at: at + s, y: 0.8, w: 0.6, h: 2.6, arch: 'pointed' }).map(([x, y]) => [x, y, -0.11]);
    for (let i = 1; i < light.length - 1; i++) f.tri('glassLight', light[0], light[i], light[i + 1], [0, 0, 1]);
  }

  const s0 = at - 2.3, s1 = at + 2.3, y0 = 4.6, y1 = 16.4, out = 0.5;
  const windows = [[5.6, 1.9], [10.5, 1.7], [14.4, 1.5]].map(([y, h]) => ({ at: (s1 - s0) / 2, y, w: 2.8, h, depth: 0.15, reveal: 'limestone', fill: 'glassLight', bars: { across: 4, up: 1 }, barLayer: 'limestone' }));
  wall(f, 'limestone', [s0, out], [s1, out], y0, y1, windows);
  f.box('limestone', s0, s1, y0, y1, 0, out, { skip: 'front back top' });
  f.box('limestone', s0 - 0.08, s1 + 0.08, y0 - 0.2, y0, 0, out + 0.08, { skip: 'back', bottom: true });
  f.box('limestone', s0 - 0.1, s1 + 0.1, y1, y1 + 0.25, 0, out + 0.1, { skip: 'back', bottom: true });

  f.tri('brick', [0, TOP, 0, 0, TOP], [L, TOP, 0, L, TOP], [at, RIDGE, 0, at, RIDGE], [0, 0, 1]);
  const R = RAKE;
  for (const [s, way] of [[0, -1], [L, 1]]) {
    f.quad('limestone', [at, RIDGE - R.deep, R.out], [s, TOP - R.deep, R.out], [s, TOP, R.out], [at, RIDGE, R.out], [0, 0, 1]);
    f.quad('limestone', [at, RIDGE - R.deep, 0], [s, TOP - R.deep, 0], [s, TOP - R.deep, R.out], [at, RIDGE - R.deep, R.out], [0, -1, 0]);
    f.quad('limestone', [s, TOP - R.deep, 0], [s, TOP - R.deep, R.out], [s, TOP, R.out], [s, TOP, 0], [way, 0, 0]);
    f.quad('limestone', [at, RIDGE, R.out], [s, TOP, R.out], [s, TOP, -R.back], [at, RIDGE, -R.back], [0, 1, 0]); // level with the tiles, which start behind it
  }
  return [low];
}

// A band standing `out` proud of a wall, mitred where the next wall has it too
// and closed where it stops. At an opening it stops, or runs under its sill.
function band(f, layer, e, has, { y0, y1, out }, openings = []) {
  const miter = (other) => (has(other) ? (out * dot(other.n, e.d)) / (1 + dot(other.n, e.n)) : 0);
  const pieces = [];
  let start = miter(e.previous);
  for (const o of openings.filter((p) => p.y < y1).sort((p, q) => p.at - q.at)) {
    const s0 = o.at - o.w / 2, s1 = o.at + o.w / 2;
    pieces.push([start, s0, y1]);
    if (o.y > y0 + 0.05) pieces.push([s0, s1, o.y]);
    start = s1;
  }
  pieces.push([start, e.length + miter(e.next), y1]);
  pieces.forEach(([s0, s1, top], i) => {
    const first = i === 0, last = i === pieces.length - 1;
    const back0 = first ? 0 : s0, back1 = last ? e.length : s1; // where it meets the wall
    f.quad(layer, [s0, y0, out, s0, y0], [s1, y0, out, s1, y0], [s1, top, out, s1, top], [s0, top, out, s0, top], [0, 0, 1]);
    const level = (y, up) => f.quad(layer, [back0, y, 0, back0, 0], [back1, y, 0, back1, 0], [s1, y, out, s1, out], [s0, y, out, s0, out], [0, up, 0]);
    level(top, 1);
    if (y0 > 0) level(y0, -1);
    const end = (s, way) => f.quad(layer, [s, y0, 0, 0, y0], [s, y0, out, out, y0], [s, top, out, out, top], [s, top, 0, 0, top], [way, 0, 0]);
    if (!first || !has(e.previous)) end(s0, -1);
    if (!last || !has(e.next)) end(s1, 1);
  });
}

// ---------- the tile roof of one street side ----------
// One slope from the coping up to the crest, and the two wings' gable roofs, whose
// ridges run back to the same crest. All of it starts at TOP and ends at RIDGE, so
// the slopes meet along straight valleys from the coping's corner at a wing's side
// to the point where its ridge meets the crest.
function tileRoof(g, { axis, inward, eave, crest, wings }) {
  const at = (a, d, y) => (axis === 0 ? [a, y, d] : [d, y, a]); // a: along the street, d: across it
  const brick = (a, d, y, u) => [...at(a, d, y), u, y];
  const UP = [0, 1, 0];
  const [A, B] = wings, a0 = A.inner[axis], a1 = B.inner[axis];

  g.quad('villageTile', at(a0, eave, TOP), at(a1, eave, TOP), at(B.ridge, crest, RIDGE), at(A.ridge, crest, RIDGE), UP);
  // The straight coping under it, across the front of the recessed bays, with an underside reaching behind the walls
  g.quad('limestone', at(a0, eave, COPING), at(a1, eave, COPING), at(a1, eave, TOP), at(a0, eave, TOP), at(0, -inward, 0));
  g.quad('limestone', at(a0, eave, COPING), at(a1, eave, COPING), at(a1, eave + inward * 0.8, COPING), at(a0, eave + inward * 0.8, COPING), [0, -1, 0]);

  for (const { e, sideTo, outer, inner, way, ridge } of wings) {
    const front = (p, y) => [p[0] - e.n[0] * RAKE.back, y, p[1] - e.n[1] * RAKE.back]; // the back edge of the gable's coping
    const top = front(e.middle, RIDGE), end = at(ridge, crest, RIDGE), side = outer[axis];
    g.quad('villageTile', front(inner, TOP), at(inner[axis], eave, TOP), end, top, UP);
    g.quad('villageTile', front(outer, TOP), at(side, crest, TOP), end, top, UP);
    // Under the outer eave, where it stands over the flat roof instead of a wall
    g.quad('brick', brick(side, sideTo, ROOF, sideTo), brick(side, crest, ROOF, crest), brick(side, crest, TOP, crest), brick(side, sideTo, TOP, sideTo), at(way, 0, 0));
  }

  // The upright back, from the flat roof to the crest and down the outer slopes
  const back = [[A.outer[axis], ROOF], [B.outer[axis], ROOF], [B.outer[axis], TOP], [B.ridge, RIDGE], [A.ridge, RIDGE], [A.outer[axis], TOP]].map(([a, y]) => brick(a, crest, y, a));
  for (let i = 1; i < back.length - 1; i++) g.tri('brick', back[0], back[i], back[i + 1], at(0, inward, 0));
}
