// Michelson Hall, the USC Michelson Center for Convergent Bioscience (USC
// code MCB; HOK, opened 2017): a four-story brick block in a Collegiate Gothic
// dress. Two long wings under hipped tile roofs stand either side of a center
// with a flat top behind tile slopes. On the campus-east front three tall
// pointed arches, set back behind stepped shoulders, open into a porch; on the
// campus-west front five big pointed windows stand over three pairs of doors.
// What the numbers rest on:
//   * measured: the plan, the arcade's piers and the doors (USC's footprint and
//     entrance points); the roof slopes and the 26.3 m ridges (LiDAR);
//   * read off nine photographs (reference/building-photos/usc-MCB and the
//     architects' ones in LANDMARKS.md): heights and sizes of windows, bands and
//     arches, good to about 0.5 m.
// Guesses:
//   * the wall top at 20.6 m: photographs give 19.7-20.6, LiDAR about 21.4;
//   * the center's west eave level with the rest (LiDAR reads 20.6 m there);
//   * the exact spacing of the window columns, and the sizes of the few windows
//     on the shoulders and the wings' short west returns;
//   * ground-floor windows on the north part of the west side, behind a fence.
// Left out: whatever stands on the middle of the roof (LiDAR finds 27.3 m), the
// porch's steps, vaults and columns, the window tracery, the northwest service
// doors, and exit doors 760 and 761.
import { Builder } from './kit.js';
import { openingOutline, row, wall } from './kit-walls.js';
import { withChain } from './outline-cut.js';
import { CAMPUS_GRID } from './campus-grid.js';

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const SUNK = -0.1; // the open arches are cut from 10 cm below ground
const CORNICE = 19.6, TOP = 20.6; // brick up to the limestone cornice, and the wall top
const PORCH = 9.9; // the porch ceiling

// Bands standing `out` proud of the walls
const BASE = { layer: 'stone', y0: START, y1: 1.3, out: 0.08 };
const SILL = { layer: 'limestone', y0: 1.42, y1: 1.58, out: 0.1 };
const LOW_BAND = { layer: 'limestone', y0: 3.9, y1: 5.0, out: 0.12 };
const NAME_BAND = { layer: 'limestone', y0: 10.0, y1: 10.8, out: 0.12 }; // over the arches only
const TOP_BAND = { layer: 'limestone', y0: 14.7, y1: 15.5, out: 0.12 };
const CORBEL = { layer: 'brickPlain', y0: 18.6, y1: 18.9, out: 0.1 };
const CORNICE_BAND = { layer: 'limestone', y0: CORNICE, y1: TOP, out: 0.15 };
const LETTERS = '#4A3F30';

// ---------- windows ----------
const WINDOW = { w: 1.5, depth: 0.3, fill: 'glassLight', frame: 0.22, frameLayer: 'limestone', reveal: 'limestone', bars: { across: 2, up: 3 }, barLayer: 'darkFrame' };
const GROUND_ROW = { ...WINDOW, y: 1.6, h: 2.1 };
const SECOND_ROW = { ...WINDOW, y: 5.9, h: 2.4 };
const THIRD_ROW = { ...WINDOW, y: 10.2, h: 2.3 };
const THIRD_ARCHED = { ...WINDOW, y: 9.7, h: 2.7, arch: 'round' };
const SMALL_ARCHED = { y: 15.6, w: 0.85, h: 1.9, arch: 'round', depth: 0.25, fill: 'glassLight', frame: 0.12, frameLayer: 'limestone', reveal: 'limestone' };
const COLUMN_PAIR = 2.3, SMALL_PAIR = 1.25; // centers of two windows standing together

// Window columns on the wings, corner to corner: how many stand together, and
// which are round-arched (A) on the third floor. The Angle photograph's order.
const WING_END = { groups: [1, 1, 2, 1, 1], third: 'RAAAAR', small: [1, 2, 2, 2, 2, 1] };
const WING_SIDE = { groups: [1, 1, 1, 2, 1, 2, 1, 2, 1, 1, 1], third: 'RARAARAARAARAR', small: [1, ...Array(12).fill(2), 1] };

// ---------- the two fronts (campus-grid x of each bay's center) ----------
const ARCADE = {
  corners: [[-77.6, -382.93], [-56.65, -382.96]], // where the shoulders' side walls end in USC's footprint
  back: [[-77.61, -385.59], [-56.64, -385.6]],
  depth: 2.65,
  centers: [-73.85, -67.15, -60.45],
  windows: [-73.95, -70.55, -67.15, -63.75, -60.35],
};
const ARCH = { y: SUNK, w: 3.6, h: 8.6 - SUNK, arch: 'pointed' };
const PIER_BANDS = [['stone', SUNK, 1.5, 0.12], ['limestone', 4.1, 5.1, 0.08], ['limestone', 5.9, 6.3, 0.1]];
const SURROUND = { from: 6.3, wide: 0.5, out: 0.05 }; // the arches' raised brick edge starts on the top pier band
const PORCH_WINDOW = { y: 0.9, w: 2.9, h: 7.3, arch: 'pointed', depth: 0.3, fill: 'glassLight', reveal: 'limestone', frame: 0.2, frameLayer: 'limestone' };
const PORCH_WALLS = [
  { middle: [-73.85, -390.15] },
  { middle: [-67.15, -389.14], door: true }, // entrance 1062
  { middle: [-60.45, -390.16] },
];
const WEST = {
  middle: [-67.3, -420.2],
  bays: [{ x: -79.7 }, { x: -73.5, door: true }, { x: -67.3, door: true }, { x: -61.1, door: true }, { x: -54.9 }], // entrances 759, 757, 758
  window: { y: 5.9, w: 3.5, h: 7.7, arch: 'pointed', depth: 0.35, fill: 'glassLight', reveal: 'limestone', frame: 0.25, frameLayer: 'limestone' },
  entrance: { y: 0, w: 3.4, h: 3.8, depth: 0.35, fill: 'glassLight', reveal: 'limestone', frame: 0.2, frameLayer: 'limestone' },
};
const DOORS = { w: 1.9, h: 3.0 }; // one glazed pair

// ---------- the roof ----------
// All the slopes start at the top of the dark eave and rise at one pitch, so
// they meet along straight 45 degree hips and valleys. The tile edges are round
// numbers lying up to 0.2 m inside the eave board, which shows as a gutter.
const EAVE = { out: 0.7, y0: TOP, y1: 20.9 };
const RIDGE = 26.3, FLAT = 25.2;
const WING_ROOFS = [ // shoulder: where the tile of the shoulder beside this wing ends, over the arcade
  { outer: -27.25, inner: -50.35, east: -377.8, west: -427.2, shoulder: -57.3 },
  { outer: -107.15, inner: -84.1, east: -377.7, west: -427.1, shoulder: -76.95 },
];
const CENTER_ROOF = { shoulder: -380.5, arcade: -382.3, west: -420.85 };
const PITCH = (RIDGE - EAVE.y1) / 11.55; // half a wing's width

export function buildMichelson({ layers, record, index }) {
  const g = new Builder(layers, CAMPUS_GRID, index);
  const toGrid = (p) => [p.x * g.cos - p.z * g.sin, p.x * g.sin + p.z * g.cos];
  const scene = ([x, z]) => g.toScene(x, z);
  const [[outer]] = record.polygons; // the block; the other two polygons are the arcade's middle piers
  // The outside walls: the footprint with the porch's notch closed along the arcade's front
  const whole = withChain(outer, [...ARCADE.corners].reverse().map(scene), scene([-67.1, -389.1]));
  // The porch: the notch behind the arcade's piers
  const porch = withChain(outer, ARCADE.back.map(scene), scene([-67.1, -426]));

  const edges = edgesOf((ringClockwise(whole) ? whole : [...whole].reverse()).map(toGrid));
  const arcade = nearest(edges, [-67.1, -382.95]), west = nearest(edges, WEST.middle);
  const notArcade = (e) => e !== arcade;
  for (const e of edges) {
    const f = face(g, e);
    if (e === arcade) arcadeFront(f, e);
    else {
      const openings = e === west ? westFront(f, e) : plainWall(f, e);
      for (const b of [BASE, SILL]) band(f, b, e, notArcade, openings);
      band(f, LOW_BAND, e, notArcade);
    }
    for (const b of [TOP_BAND, CORBEL, CORNICE_BAND]) band(f, b, e, () => true);
  }

  // The dark eave: edge board, underside, and a floor under the tiles
  const eave = edges.map((e) => {
    const p = e.previous.n, k = EAVE.out / (1 + dot(p, e.n));
    return [e.from[0] + (p[0] + e.n[0]) * k, e.from[1] + (p[1] + e.n[1]) * k];
  });
  g.prism('darkStone', eave, EAVE.y0, EAVE.y1);
  g.flat('darkStone', eave, EAVE.y0, -1);
  tileRoof(g);

  // The porch's walls, seen from inside it (the reverse of an outside wall), and its ceiling
  const inside = edgesOf((ringClockwise(porch) ? [...porch].reverse() : porch).map(toGrid));
  const screen = nearest(inside, [-67.1, -385.6]);
  const glazed = new Map(PORCH_WALLS.map((o) => [nearest(inside, o.middle), o]));
  for (const e of inside) {
    const f = face(g, e);
    if (e === screen) arcadeBack(f, e);
    else band(f, BASE, e, (other) => other !== screen, porchWall(f, e, glazed.get(e)));
  }
  g.flat('brick', porch.map(toGrid), PORCH, -1);

  // USC's footprint has the arcade's real piers and the open porch
  return { height: RIDGE, collision: record.polygons.flat(), ceilings: [{ height: PORCH, ring: porch }] };
}

// ---------- plan helpers (campus-grid [x, z] points) ----------
const ringClockwise = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + (q.x - p.x) * (q.z + p.z); }, 0) > 0;
const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
const alongEdge = (e, p) => dot([p[0] - e.from[0], p[1] - e.from[1]], e.d);
const nearest = (edges, middle) => edges.reduce((best, e) => (distance(e.middle, middle) < distance(best.middle, middle) ? e : best));

// An outline's walls, each left to right as seen by someone facing it: d along it, n toward them
function edgesOf(corners) {
  const edges = corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length], length = distance(from, to);
    const d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    return { from, to, length, d, n: [-d[1], d[0]], middle: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] };
  });
  edges.forEach((e, i) => { e.next = edges[(i + 1) % edges.length]; e.next.previous = e; });
  return edges;
}

// A wall's own axes: x along it from its left end, z out of it
const face = (g, e) => new Builder(g.layers, { ...g.toScene(...e.from), angle: g.place.angle + Math.atan2(e.from[1] - e.to[1], e.to[0] - e.from[0]) }, g.index);

// ---------- walls (their own axes) ----------
const rect = (f, layer, s0, s1, y0, y1, z) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, 1]);

// Centers of windows in groups, spread evenly between two margins; `pair` apart within a group
function columns(groups, length, margin, pair) {
  const within = groups.reduce((sum, n) => sum + (n - 1) * pair, 0);
  const gap = (length - 2 * margin - within) / (groups.length - 1), out = [];
  let s = margin;
  for (const n of groups) {
    for (let k = 0; k < n; k++) out.push(s + k * pair);
    s += (n - 1) * pair + gap;
  }
  return out;
}
const smallGroup = (at, n) => Array.from({ length: n }, (_, k) => ({ ...SMALL_ARCHED, at: at + (k - (n - 1) / 2) * SMALL_PAIR }));

// The windows of every wall but the two fronts, by the wall's length: the wings'
// long sides and ends, the shoulders beside the arcade, and the wings' short
// returns beside the west front. The two shorter jogs are plain brick.
function windowsOn({ length: L, middle }) {
  if (L > 20) {
    const { groups, third, small } = L > 40 ? WING_SIDE : WING_END;
    return [
      ...columns(groups, L, 2.2, COLUMN_PAIR).flatMap((at, i) => [{ ...GROUND_ROW, at }, { ...SECOND_ROW, at }, { ...(third[i] === 'A' ? THIRD_ARCHED : THIRD_ROW), at }]),
      ...columns(small, L, 1.6, SMALL_PAIR).map((at) => ({ ...SMALL_ARCHED, at })),
    ];
  }
  if (L > 6.6) { // a shoulder: its windows stand nearer the wing, three small ones over them
    const fromWing = (s) => (middle[0] > -67 ? L - s : s);
    const upper = [1.5, 3.5].flatMap((s) => [{ ...SECOND_ROW, at: fromWing(s), w: 1.3 }, { ...THIRD_ROW, at: fromWing(s), w: 1.3 }]);
    return [{ ...GROUND_ROW, at: fromWing(1.6) }, ...upper, ...smallGroup(L / 2, 3)];
  }
  if (L > 5) return [GROUND_ROW, SECOND_ROW, THIRD_ROW].map((o) => ({ ...o, at: L / 2 })).concat(smallGroup(L / 2, 2));
  return [];
}

function plainWall(f, e) {
  const openings = windowsOn(e);
  wall(f, 'brick', [0, 0], [e.length, 0], START, CORNICE, openings);
  return openings;
}

// Glazing bars of a pointed window, on its glass: `rows` crossbars between
// `from` and the spring of the arch, and a stone mullion making two lights
function lights(f, o, { across, rows, from = o.y }) {
  const rise = Math.min(o.h * 0.6, o.w * 0.8), spring = o.y + o.h - rise; // as openingOutline draws it
  const radius = (rise * rise + (o.w / 2) ** 2) / o.w, z = 0.04 - o.depth;
  for (let i = 1; i < across; i++) {
    const s = -o.w / 2 + (o.w * i) / across, middle = i * 2 === across, half = middle ? 0.08 : 0.025;
    const top = spring + Math.sqrt(radius ** 2 - (Math.abs(s) + radius - o.w / 2) ** 2) - (middle ? 0.05 : 0);
    rect(f, middle ? 'limestone' : 'darkFrame', o.at + s - half, o.at + s + half, from, top, middle ? z + 0.03 : z);
  }
  for (let i = 1; i <= rows; i++) {
    const y = from + ((spring - from) * i) / rows;
    rect(f, 'darkFrame', o.at - o.w / 2, o.at + o.w / 2, y - 0.03, y + 0.03, z);
  }
}

// The dark frames of a pair of shut glazed doors, sidelights beside them and a bar over all
function doorFrames(f, o) {
  const z = 0.06 - o.depth, half = DOORS.w / 2, stile = 0.08, post = 0.05, h = DOORS.h, side = o.w / 2;
  rect(f, 'darkFrame', o.at - half - stile, o.at - half + stile, 0, h, z);
  rect(f, 'darkFrame', o.at + half - stile, o.at + half + stile, 0, h, z);
  rect(f, 'darkFrame', o.at - post, o.at + post, 0, h, z);
  for (const [s0, s1] of [[-side, -half - stile], [-half + stile, -post], [post, half - stile], [half + stile, side]]) rect(f, 'darkFrame', o.at + s0, o.at + s1, 0, 0.2, z);
  rect(f, 'darkFrame', o.at - side, o.at + side, h, h + 0.12, z);
}

// The middle of the west side: five big pointed windows over doors and paired windows
function westFront(f, e) {
  const bays = WEST.bays.map((bay) => ({ ...bay, at: alongEdge(e, [bay.x, WEST.middle[1]]) }));
  const windows = bays.map(({ at }) => ({ ...WEST.window, at }));
  const entrances = bays.filter((bay) => bay.door).map(({ at }) => ({ ...WEST.entrance, at }));
  const paired = bays.filter((bay) => !bay.door).flatMap(({ at }) => [-0.95, 0.95].map((s) => ({ ...GROUND_ROW, at: at + s, w: 1.4 })));
  const small = row(10, 0, e.length, {}).flatMap(({ at }) => smallGroup(at, 2)); // ten pairs, counted in the Palm-Trees photograph (the last partly hidden)
  const openings = [...windows, ...entrances, ...paired, ...small];
  wall(f, 'brick', [0, 0], [e.length, 0], START, CORNICE, openings);
  for (const o of windows) lights(f, o, { across: 6, rows: 5 });
  for (const o of entrances) {
    doorFrames(f, o);
    rect(f, 'darkFrame', o.at - 0.05, o.at + 0.05, DOORS.h + 0.12, o.h, 0.06 - o.depth);
  }
  f.sign('MICHELSON HALL', [bays[2].at - 2.6, LOW_BAND.out], [bays[2].at + 2.6, LOW_BAND.out], 4.15, 4.75, LETTERS);
  return openings;
}

// ---------- the arcade and its porch ----------
function arcadeFront(f, e) {
  const L = e.length, at = (x) => alongEdge(e, [x, ARCADE.corners[0][1]]);
  const arches = ARCADE.centers.map((x) => ({ ...ARCH, at: at(x), depth: ARCADE.depth, fill: null, reveal: 'brick' }));
  const windows = ARCADE.windows.map((x) => ({ ...WINDOW, at: at(x), y: 11.0, w: 2.4, h: 3.2, bars: { across: 4, up: 4 } }));
  const small = ARCADE.windows.flatMap((x) => smallGroup(at(x), 2));
  wall(f, 'brick', [0, 0], [L, 0], SUNK - 0.02, CORNICE, [...arches, ...windows, ...small]);
  for (const o of windows) rect(f, 'limestone', o.at - 0.07, o.at + 0.07, o.y, o.y + o.h, -0.23); // its stone mullion
  for (const o of arches) archSurround(f, o);

  // Bands round the piers. The end piers stand against the shoulders' side walls.
  const sides = [0, ...arches.flatMap((o) => [o.at - o.w / 2, o.at + o.w / 2]), L];
  for (let i = 0; i < sides.length; i += 2) {
    const first = i === 0, last = i === sides.length - 2;
    for (const [layer, y0, y1, out] of PIER_BANDS) {
      f.box(layer, sides[i] - (first ? 0 : out), sides[i + 1] + (last ? 0 : out), y0, y1, -ARCADE.depth - out, out, { skip: first ? 'left' : last ? 'right' : '', bottom: y0 > 0 });
    }
  }

  band(f, NAME_BAND, e, (other) => other === e);
  const middle = at(ARCADE.centers[1]);
  f.sign('MICHELSON HALL', [middle - 2.6, NAME_BAND.out], [middle + 2.6, NAME_BAND.out], 10.1, 10.7, LETTERS);
}

// The same wall seen from inside the porch
function arcadeBack(f, e) {
  const arches = ARCADE.centers.map((x) => ({ ...ARCH, at: alongEdge(e, [x, ARCADE.back[0][1]]), depth: 0.01, fill: null, reveal: 'brick' }));
  wall(f, 'brick', [0, 0], [e.length, 0], SUNK - 0.02, PORCH, arches);
}

// A raised brick edge round the head of an arch, with its rim
function archSurround(f, o) {
  const rise = Math.min(o.h * 0.6, o.w * 0.8), spring = o.y + o.h - rise, radius = (rise * rise + (o.w / 2) ** 2) / o.w;
  const swing = o.w / 2 - radius; // the right-hand curve's center, along the wall from the middle
  const inner = openingOutline({ ...o, at: 0 }).slice(1, 7); // up the right side to the point
  const outer = inner.map(([s, y], i) => {
    if (i === inner.length - 1) return [0, spring + Math.sqrt((radius + SURROUND.wide) ** 2 - swing ** 2)];
    if (y <= spring) return [s + SURROUND.wide, y];
    return [s + ((s - swing) / radius) * SURROUND.wide, y + ((y - spring) / radius) * SURROUND.wide];
  });
  const above = (line) => { // the part of a line over the pier's top band
    const i = line.findIndex(([, y]) => y > SURROUND.from), [s0, y0] = line[i - 1], [s1, y1] = line[i];
    return [[s0 + ((s1 - s0) * (SURROUND.from - y0)) / (y1 - y0), SURROUND.from], ...line.slice(i)];
  };
  const low = above(inner), high = above(outer), out = SURROUND.out;
  for (const side of [1, -1]) {
    const p = ([s, y], z) => [o.at + side * s, y, z];
    for (let i = 1; i < low.length; i++) {
      const [a, b, c, d] = [low[i - 1], low[i], high[i], high[i - 1]];
      const away = [side * (c[1] - d[1]), Math.abs(d[0] - c[0]), 0]; // out from the arch, square to its curve
      f.quad('brickPlain', p(a, out), p(b, out), p(c, out), p(d, out), [0, 0, 1]);
      f.quad('brickPlain', p(d, 0), p(c, 0), p(c, out), p(d, out), away);
      f.quad('brickPlain', p(a, 0), p(b, 0), p(b, out), p(a, out), [-away[0], -away[1], 0]);
    }
  }
}

// A wall of the porch, with its glazed arch if it has one
function porchWall(f, e, glazed) {
  const at = glazed && alongEdge(e, glazed.middle);
  const opening = glazed?.door ? { ...PORCH_WINDOW, at, y: 0, h: 8.2 } : { ...PORCH_WINDOW, at };
  const openings = glazed ? [opening] : [];
  wall(f, 'brick', [0, 0], [e.length, 0], START, PORCH, openings);
  if (glazed?.door) {
    doorFrames(f, opening);
    lights(f, opening, { across: 6, rows: 3, from: DOORS.h + 0.12 });
  } else if (glazed) lights(f, opening, { across: 6, rows: 5 });
  return openings;
}

// A band standing proud of a wall, mitred where the next wall has it too and
// closed where it stops. At an opening it stops, or runs under its sill.
function band(f, { layer, y0, y1, out }, e, has, openings = []) {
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

// ---------- the tile roof ----------
// The wings' hipped roofs, and between them the center's slopes up to a flat
// top. Neighboring faces share their corners, so there are no gaps to see into:
// v and w are the ends of the valleys where the center meets a wing (from the
// eave, 0, to the flat top, 1), h the hip and c the valley at the shoulder's
// end, where the eave steps back over the arcade.
function tileRoof(g) {
  // One tiled face. facing: [x, z] downhill; line: where its eave lies along that axis
  const slope = (facing, line, points) => {
    const axis = facing[0] ? 0 : 1, stretch = Math.hypot(1, PITCH);
    const [first, ...rest] = points.map((p) => {
      const inward = (line - p[axis]) * facing[axis];
      return [p[0], EAVE.y1 + PITCH * inward, p[1], p[1 - axis], inward * stretch];
    });
    for (let i = 1; i < rest.length; i++) g.tri('roof', first, rest[i - 1], rest[i], [facing[0], 1, facing[1]]);
  };
  const C = CENTER_ROOF, run = (FLAT - EAVE.y1) / PITCH; // from an eave in to the flat top's edge

  const [A, B] = WING_ROOFS.map(({ outer, inner, east, west, shoulder }) => {
    const way = Math.sign(outer - inner), half = Math.abs(outer - inner) / 2, ridge = (outer + inner) / 2;
    const r0 = [ridge, east - half], r1 = [ridge, west + half]; // the ridge's ends
    const at = {
      v0: [inner, C.shoulder], v1: [inner + way * run, C.shoulder - run],
      w0: [inner, C.west], w1: [inner + way * run, C.west + run],
      h0: [shoulder, C.shoulder], h1: [shoulder + way * run, C.shoulder - run],
      c0: [shoulder, C.arcade], c1: [shoulder + way * run, C.arcade - run],
    };
    slope([way, 0], outer, [[outer, east], [outer, west], r1, r0]);
    slope([0, 1], east, [[inner, east], [outer, east], r0]);
    slope([0, -1], west, [[inner, west], [outer, west], r1]);
    // The inner side, down to the eave at both ends and to the center's roof between
    slope([-way, 0], inner, [[inner, east], at.v0, at.v1, r0]);
    slope([-way, 0], inner, [at.v1, at.w1, r1, r0]);
    slope([-way, 0], inner, [at.w1, at.w0, [inner, west], r1]);
    // The shoulder beside this wing, and its end over the arcade
    slope([0, 1], C.shoulder, [at.v0, at.h0, at.h1, at.v1]);
    slope([-way, 0], shoulder, [at.h0, at.c0, at.c1, at.h1]);
    return at;
  });
  slope([0, 1], C.arcade, [A.c0, B.c0, B.c1, A.c1]);
  slope([0, -1], C.west, [A.w0, B.w0, B.w1, A.w1]);
  g.flat('gravel', [A.v1, A.h1, A.c1, B.c1, B.h1, B.v1, B.w1, A.w1], FLAT);
}
