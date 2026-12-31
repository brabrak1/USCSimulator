// Heritage Hall (USC code HER), home of USC athletics (1971): two salmon brick
// end blocks with rounded corners and, between them, a glazed middle set back
// behind a white arcade on both long sides. Both short ends are arcades too, in
// a recess between the brick corners. Over it all lies one thin white roof
// whose underside curves up and out from the brick. What the numbers rest on:
//   * measured: every wall and pier (USC's survey footprint, which draws each
//     pier as a square) and the roof's outline (OpenStreetMap);
//   * read from four street photographs with known cameras (LANDMARKS.md): the
//     heights, the pylons and glass of the middle, the lettering.
// Guesses:
//   * the exact curve of the roof's underside, and its lip's thickness (by eye);
//   * what stands behind the arches of the short ends: plain dark-framed glass;
//   * the panes in the doors, and glass bars about 1.2 m apart everywhere;
//   * the small west annex: plain salmon brick, 4.7 m.
// Left out: the real floor stands about 1.5 m above the street behind wide
// steps; here it lies at y = 0, so the roof ends 1.8 m under its LiDAR height
// but walls and arches keep their proportions. Also the short ends' doors, the
// nook at the southwest door, planters, flagpoles, "The Wild Bunch" bronze, the
// north annex's lettering and any rooftop equipment. All doors are shut.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { wallSolids, ringSolid, openingPassages, passage } from './kit-solids.js';

// Local (0, 0): middle of the long entrance side, level with the end blocks.
// x runs toward campus north, z toward campus east (the entrance front).
const PLACE = { x: -117.67, z: -210.66, angle: 1.0794 };

const BRICK = 'heritageHallBrick', WHITE = 'white', GLASS = 'glassLight', BAR = 'darkFrame';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const BRICK_TOP = 7.1, GLASS_TOP = 6.9, CROWN = 7.3; // white wall from the brick or glass up to the soffit
const SOFFIT = 8.4, ROOF_TOP = 9.3;
// The roof's underside along the brick: [meters out from the wall, height]; from there on to the roof's edge at SOFFIT
const COVE = [[0, BRICK_TOP], [0.4, 7.6], [1.0, 8.0], [1.9, 8.25]];
const LIP = [[0, SOFFIT], [0, 8.95], [0.1, 9.2], [0.3, ROOF_TOP]]; // [meters in from the edge, height]

// ---------- plan ----------
const ROOF = { x0: -35.7, x1: 36.1, z0: -33.3, z1: 2.9, corner: 3.2 };
const ROUND = 1.3, PYLON_ROUND = 1.1, ARC = 6; // round brick corners, and the flat pieces in each
// The end blocks. recess: the z-range of the arcade in the short end, with glass at x = glass
// and the middles of its piers at x = pier, the first at z = first
const SOUTH = { outer: -32.45, inner: -14.8, front: -0.1, back: -29.5, recess: [-24.55, -5.1], glass: -29.78, pier: -31.08, first: -6.41 };
const NORTH = { outer: 32.03, inner: 14.38, front: 0, back: -29.5, recess: [-24.47, -4.96], glass: 29.22, pier: 30.5, first: -6.29 };
// The middle, on the entrance and the courtyard side: narrow glass beside the
// end blocks, two brick pylons, the main glass between them, the piers' middles
const EAST = { slot: -6.9, glass: -6.17, pylon: -4.78, pier: -2.6 };
const WEST = { slot: -22.7, glass: -23.47, pylon: -24.82, pier: -27.02 };
const PYLONS = [-12.37, -7.51, 7.08, 11.94]; // x of their sides
const DOORS = { x: -0.22, wide: 5, high: 2.6, proud: 0.15 };

// ---------- arcades ----------
const HALF = 0.21, THICK = 2 * HALF; // the piers are 0.42 m square
const EDGE = 0.04; // wall left at each end of an arcade: wall() drops an opening closer than 2 cm to it
const SUNK = 0.1; // drawn 10 cm into the ground, or the sliver wall() leaves under an opening shows between the piers
const ARCH = { y: 0, h: CROWN, arch: 'round', fill: null, reveal: WHITE, depth: THICK - 0.01 };

// The arches between piers `at` meters along a wall, with a narrower one at either end
function arches(length, at) {
  const stops = [EDGE - HALF, ...at, length - EDGE + HALF];
  return stops.slice(1).map((stop, i) => {
    const lo = stops[i] + HALF, hi = stop - HALF;
    return { ...ARCH, at: (lo + hi) / 2, w: hi - lo };
  });
}
const longPiers = Array.from({ length: 12 }, (_, k) => -13.63 + 2.431 * k);
const endPiers = ({ first }) => Array.from({ length: 8 }, (_, k) => first - 2.434 * k);
const long = NORTH.inner - SOUTH.inner, deep = ({ recess: [z0, z1] }) => z1 - z0;
// from -> to: the outer face, with the outside on the right. inner: how far behind the arches a body can stand.
const ARCADES = [
  { name: 'Heritage entrance loggia arch', from: [SOUTH.inner, EAST.pier + HALF], to: [NORTH.inner, EAST.pier + HALF], inner: 1.2,
    openings: arches(long, longPiers.map((x) => x - SOUTH.inner)) },
  { name: 'Heritage courtyard loggia arch', from: [NORTH.inner, WEST.pier - HALF], to: [SOUTH.inner, WEST.pier - HALF], inner: 1.2,
    openings: arches(long, longPiers.map((x) => NORTH.inner - x).reverse()) },
  { name: 'Heritage south end arch', from: [SOUTH.pier - HALF, SOUTH.recess[0]], to: [SOUTH.pier - HALF, SOUTH.recess[1]], inner: 0.55,
    openings: arches(deep(SOUTH), endPiers(SOUTH).map((z) => z - SOUTH.recess[0]).reverse()) },
  { name: 'Heritage north end arch', from: [NORTH.pier + HALF, NORTH.recess[1]], to: [NORTH.pier + HALF, NORTH.recess[0]], inner: 0.55,
    openings: arches(deep(NORTH), endPiers(NORTH).map((z) => NORTH.recess[1] - z)) },
];

function arcade(b, { from, to, openings }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const back = ([x, z]) => [x + dz * THICK, z - dx * THICK];
  const sunk = openings.map((o) => ({ ...o, y: -SUNK, h: o.h + SUNK }));
  wall(b, WHITE, from, to, START - SUNK, SOFFIT, sunk);
  // Its inside face: the same wall seen from behind, so measured from the other end
  wall(b, WHITE, back(to), back(from), START - SUNK, SOFFIT, sunk.map((o) => ({ ...o, at: length - o.at, depth: 0.01 })));
}

// ---------- outlines ----------
// A rectangle with rounded corners, as [[x, z], ...]
const ROOF_ARC = 8;
function rounded({ x0, x1, z0, z1, corner }) {
  const points = [];
  const centers = [[x1 - corner, z1 - corner, 0], [x0 + corner, z1 - corner, 1], [x0 + corner, z0 + corner, 2], [x1 - corner, z0 + corner, 3]];
  for (const [cx, cz, quarter] of centers) {
    for (let i = 0; i <= ROOF_ARC; i++) {
      const a = (quarter + i / ROOF_ARC) * (Math.PI / 2);
      points.push([cx + Math.cos(a) * corner, cz + Math.sin(a) * corner]);
    }
  }
  return points;
}
const roofLine = (d = 0) => rounded({ x0: ROOF.x0 + d, x1: ROOF.x1 - d, z0: ROOF.z0 + d, z1: ROOF.z1 - d, corner: ROOF.corner - d });
const ROOF_LINE = roofLine();

// A wall line with rounded right-angled corners, walked with the outside on the
// right hand. arcs: for each corner its points, each with the way the wall faces there.
const toward = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
function line(start, corners, end, r = ROUND) {
  const all = [start, ...corners, end];
  const arcs = corners.map((p, i) => {
    const d0 = toward(all[i], p), d1 = toward(p, all[i + 2]);
    const cx = p[0] + (d1[0] - d0[0]) * r, cz = p[1] + (d1[1] - d0[1]) * r;
    return Array.from({ length: ARC + 1 }, (_, k) => {
      const a = (k / ARC) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a);
      const n = [d0[0] * s - d1[0] * c, d0[1] * s - d1[1] * c];
      return { p: [cx + n[0] * r, cz + n[1] * r], n };
    });
  });
  return { arcs, points: [start, ...arcs.flat().map(({ p }) => p), end] };
}

// The brick of each end block, in two lines: round its front half and its back
// half, from the glass of the middle to the glass of the short end
const BLOCKS = [
  [
    line([SOUTH.glass, SOUTH.recess[1]], [[SOUTH.outer, SOUTH.recess[1]], [SOUTH.outer, SOUTH.front], [SOUTH.inner, SOUTH.front]], [SOUTH.inner, EAST.slot]),
    line([SOUTH.inner, WEST.slot], [[SOUTH.inner, SOUTH.back], [SOUTH.outer, SOUTH.back], [SOUTH.outer, SOUTH.recess[0]]], [SOUTH.glass, SOUTH.recess[0]]),
  ],
  [
    line([NORTH.inner, EAST.slot], [[NORTH.inner, NORTH.front], [NORTH.outer, NORTH.front], [NORTH.outer, NORTH.recess[1]]], [NORTH.glass, NORTH.recess[1]]),
    line([NORTH.glass, NORTH.recess[0]], [[NORTH.outer, NORTH.recess[0]], [NORTH.outer, NORTH.back], [NORTH.inner, NORTH.back]], [NORTH.inner, WEST.slot]),
  ],
];
const BLOCK_RINGS = BLOCKS.map((lines) => lines.flatMap(({ points }) => points));

// The middle's two long sides: its pylons and its stretches of glass
const SIDES = [EAST, WEST].map((side) => {
  const x = [SOUTH.inner, ...PYLONS, NORTH.inner];
  if (side === WEST) x.reverse();
  return {
    pylons: [
      line([x[1], side.slot], [[x[1], side.pylon], [x[2], side.pylon]], [x[2], side.glass], PYLON_ROUND),
      line([x[3], side.glass], [[x[3], side.pylon], [x[4], side.pylon]], [x[4], side.slot], PYLON_ROUND),
    ],
    glass: [[[x[0], side.slot], [x[1], side.slot]], [[x[2], side.glass], [x[3], side.glass]], [[x[4], side.slot], [x[5], side.slot]]],
    ends: [[x[0], side.slot], [x[5], side.slot]],
  };
});
const MIDDLE_RING = SIDES.flatMap(({ pylons, ends }) => [ends[0], ...pylons.flatMap(({ points }) => points), ends[1]]);

// ---------- drawing ----------
// Upright wall along a line of points, its courses running on round the corners
function band(b, layer, points, y0, y1) {
  let u = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [cx, cz] = points[i], length = Math.hypot(cx - ax, cz - az);
    b.quad(layer, [ax, y0, az, u, y0], [cx, y0, cz, u + length, y0], [cx, y1, cz, u + length, y1], [ax, y1, az, u, y1], [-(cz - az) / length, 0, (cx - ax) / length]);
    u += length;
  }
}

// Upright rectangles on the wall from -> to: s along it, t out from its face
function face(b, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), [dx, dz] = toward(from, to), out = [-dz, 0, dx];
  const at = (s, y, t) => [from[0] + dx * s + out[0] * t, y, from[1] + dz * s + out[2] * t];
  return { length, rect: (layer, s0, s1, y0, y1, t = 0) => b.quad(layer, at(s0, y0, t), at(s1, y0, t), at(s1, y1, t), at(s0, y1, t), out) };
}

// Glass in dark bars, about 1.2 m apart and in four rows, with white wall above
const HALF_BAR = 0.04, ROWS = 4;
function glazing(b, from, to) {
  const { length, rect } = face(b, from, to), across = Math.round(length / 1.2);
  rect(GLASS, 0, length, START, GLASS_TOP);
  rect(WHITE, 0, length, GLASS_TOP, SOFFIT);
  for (let i = 0; i <= across; i++) {
    const s = (length * i) / across;
    rect(BAR, Math.max(0, s - HALF_BAR), Math.min(length, s + HALF_BAR), START, GLASS_TOP, 0.04);
  }
  for (let i = 0; i <= ROWS; i++) {
    const y = (GLASS_TOP * i) / ROWS;
    rect(BAR, 0, length, Math.max(START, y - HALF_BAR), Math.min(GLASS_TOP, y + HALF_BAR), 0.035);
  }
}

// The entrance: a dark metal portal standing out from the glass, two pairs of glass doors in it
function doors(b, { glass }, out) {
  const { x, wide, high, proud } = DOORS, front = glass + out * proud;
  b.box(BAR, x - wide / 2, x + wide / 2, START, high, Math.min(glass, front), Math.max(glass, front), { skip: out > 0 ? 'back' : 'front' });
  const from = [x - (out * wide) / 2, front], to = [x + (out * wide) / 2, front], { rect } = face(b, from, to);
  for (const middle of [-1.75, -0.56, 0.56, 1.75]) rect(GLASS, wide / 2 + middle - 0.5, wide / 2 + middle + 0.5, 0.08, 2.25, 0.02);
}

// How far the roof reaches beyond point p, looking along n
function overhang(p, n) {
  let best = Infinity;
  ROOF_LINE.forEach((a, i) => {
    const c = ROOF_LINE[(i + 1) % ROOF_LINE.length], e = [c[0] - a[0], c[1] - a[1]], w = [a[0] - p[0], a[1] - p[1]];
    const across = n[0] * e[1] - n[1] * e[0];
    if (Math.abs(across) < 1e-9) return;
    const t = (w[0] * e[1] - w[1] * e[0]) / across, s = (w[0] * n[1] - w[1] * n[0]) / across;
    if (t > 0 && s > -1e-6 && s < 1 + 1e-6) best = Math.min(best, t);
  });
  return best;
}

// The curved underside of the roof along one brick line: round its outer corner
// and along the straight walls either side. Where the two inner corners begin
// to turn it stops at an upright white cheek; from there the soffit is level.
function cove(b, { arcs: [first, outer, last] }) {
  const stations = [first.at(-1), ...outer, last[0]].map(({ p, n }) => ({
    n, curve: [...COVE, [overhang(p, n), SOFFIT]].map(([d, y]) => [p[0] + n[0] * d, y, p[1] + n[1] * d]),
  }));
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], c = stations[i];
    for (let k = 1; k < a.curve.length; k++) b.quad(WHITE, a.curve[k - 1], c.curve[k - 1], c.curve[k], a.curve[k], [a.n[0] + c.n[0], -1, a.n[1] + c.n[1]]);
  }
  for (const [{ curve }, next] of [[stations[0], stations[1]], [stations.at(-1), stations.at(-2)]]) {
    const [x, , z] = curve[0], away = toward([next.curve[0][0], next.curve[0][2]], [x, z]);
    for (let k = 1; k < curve.length; k++) b.tri(WHITE, [x, SOFFIT, z], curve[k - 1], curve[k], [away[0], 0, away[1]]);
  }
}

function blocks(b) {
  for (const brick of BLOCKS.flat()) {
    band(b, BRICK, brick.points, START, BRICK_TOP);
    // Above the brick: the cove, and upright white wall round the inner corners and along the returns
    cove(b, brick);
    const [first, , last] = brick.arcs;
    band(b, WHITE, [brick.points[0], ...first.map(({ p }) => p)], BRICK_TOP, SOFFIT);
    band(b, WHITE, [...last.map(({ p }) => p), brick.points.at(-1)], BRICK_TOP, SOFFIT);
  }
  glazing(b, [SOUTH.glass, SOUTH.recess[0]], [SOUTH.glass, SOUTH.recess[1]]);
  glazing(b, [NORTH.glass, NORTH.recess[1]], [NORTH.glass, NORTH.recess[0]]);
}

function middle(b) {
  for (const { pylons, glass } of SIDES) {
    for (const { points } of pylons) { band(b, BRICK, points, START, BRICK_TOP); band(b, WHITE, points, BRICK_TOP, SOFFIT); }
    for (const [from, to] of glass) glazing(b, from, to);
  }
  doors(b, EAST, 1);
  doors(b, WEST, -1);
}

function roof(b) {
  b.flat(WHITE, ROOF_LINE, SOFFIT, -1);
  const rings = LIP.map(([d, y]) => roofLine(d).map(([x, z]) => [x, y, z]));
  for (let i = 1; i < rings.length; i++) b.loft(WHITE, rings[i - 1], rings[i]);
  b.flat('gravel', roofLine(LIP.at(-1)[0]), ROOF_TOP);
}

// Capitals fill the middle half of a sign's height: these stand at about 2.3 to 2.75 m and 7.7 to 8.0 m
function lettering(b) {
  b.sign('HERITAGE HALL', [17.0, NORTH.front], [21.2, NORTH.front], 2.1, 2.95, '#0E0C0B', true, 'sans');
  b.sign('3501', [-0.66, EAST.pier + HALF], [0.14, EAST.pier + HALF], 7.55, 8.15, '#0E0C0B', true, 'sans');
}

// The two smaller buildings that share Heritage Hall's code. The one to the
// north (its sign reads GALEN) is a dark glass front between brick end piers
// under a deep white fascia; its heights are read from a street photograph. The
// small one to the west has not been seen: plain salmon brick is a guess.
function buildAnnexes(layers, record, index) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  record.polygons.slice(1).forEach(([outer]) => {
    const points = outer.map((p) => [p.x, p.z]);
    if (!isNorthAnnex(outer)) { b.prism(BRICK, points, 0, WEST_ANNEX_TOP, { capLayer: 'gravel' }); return; }
    const top = NORTH_ANNEX_TOP, fascia = 3.15; // fascia: its underside
    // Walls run with the outside on the right, so go round the outline clockwise as seen from above
    let area = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) area += points[j][0] * points[i][1] - points[i][0] * points[j][1];
    const ring = area > 0 ? [...points].reverse() : points;
    ring.forEach((from, i) => {
      const to = ring[(i + 1) % ring.length];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const glass = length > 6 ? [{ at: length / 2, y: 0.3, w: length - 3.2, h: fascia - 0.6, depth: 0.25, fill: 'glass', reveal: BAR, bars: { across: Math.round(length / 2.2), up: 2 }, barLayer: BAR }] : [];
      wall(b, BRICK, from, to, 0, fascia, glass);
      wall(b, WHITE, from, to, fascia, top);
    });
    b.flat('gravel', points, top);
  });
}
const NORTH_ANNEX_TOP = 5.2, WEST_ANNEX_TOP = 4.7;
const isNorthAnnex = (ring) => ring.reduce((sum, p) => sum + p.z, 0) / ring.length < -240; // scene z runs south

// ---------- walking ----------
// What blocks, from the drawing's own outlines and arch lists: the two end
// blocks (each with its recess left open), the middle at its glass and pylons,
// the piers and arch heads of all four arcades, and the roof overhead. Loggias
// and end strips are open ground. The two annexes keep USC's footprints.
function collision(b, record) {
  return [
    ...[...BLOCK_RINGS, MIDDLE_RING].map((ring) => ringSolid(b, ring, -Infinity, SOFFIT)),
    ...ARCADES.flatMap(({ from, to, openings }) => wallSolids(b, from, to, 0, SOFFIT, openings, THICK)),
    ringSolid(b, ROOF_LINE, SOFFIT, ROOF_TOP),
    ...record.polygons.slice(1).flat(),
  ];
}

// The open walks behind the arches
const LOGGIAS = [
  rectangle(SOUTH.inner, NORTH.inner, EAST.slot, EAST.pier + HALF),
  rectangle(SOUTH.inner, NORTH.inner, WEST.pier - HALF, WEST.slot),
];
const END_STRIPS = [
  rectangle(SOUTH.outer, SOUTH.glass, ...SOUTH.recess),
  rectangle(NORTH.glass, NORTH.outer, ...NORTH.recess),
];

// What a jump or a drone meets overhead: the level soffit in front of and
// behind each arcade, and the foot of the cove at each of the four brick corners
function overhead() {
  const { x0, x1, z0, z1 } = ROOF, south = SOUTH.inner - ROUND, north = NORTH.inner + ROUND; // where the cove stops on the long sides
  const ends = ({ recess }) => [recess[0] - ROUND, recess[1] + ROUND]; // and on the short ones
  const [southBack, southFront] = ends(SOUTH), [northBack, northFront] = ends(NORTH);
  // [inner x, inner z, roof's edge x, roof's edge z], in the order rounded() goes round the corners
  const corners = [[north, northFront, x1, z1], [south, southFront, x0, z1], [south, southBack, x0, z0], [north, northBack, x1, z0]];
  return [
    ...[
      rectangle(south, north, EAST.slot, z1), rectangle(south, north, z0, WEST.slot),
      rectangle(x0, SOUTH.glass, southBack, southFront), rectangle(NORTH.glass, x1, northBack, northFront),
    ].map((ring) => ({ ring, height: SOFFIT })),
    ...corners.map(([ix, iz, ex, ez], i) => {
      const arc = ROOF_LINE.slice(i * (ROOF_ARC + 1), (i + 1) * (ROOF_ARC + 1)), sides = [[ex, iz], [ix, ez]];
      if (i % 2) sides.reverse();
      return { ring: [[ix, iz], sides[0], ...arc, sides[1]], height: BRICK_TOP };
    }),
  ];
}

// Crossings to check: every arch, along each loggia and end strip from end to
// end, and the shut doors and glass behind them
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Heritage ${name}`, from, to, 0, kind);
  const out = ARCADES.flatMap(({ name, from, to, openings, inner }) => openingPassages(b, from, to, openings, THICK, { name, inner }));
  for (const [name, side, dir] of [['entrance', EAST, 1], ['courtyard', WEST, -1]]) {
    const lane = (side.pier - dir * HALF + side.pylon) / 2;
    out.push(go(`${name} loggia, end to end`, [SOUTH.inner + 0.6, lane], [NORTH.inner - 0.6, lane]));
    out.push(go(`glass ${name} wall`, [DOORS.x, side.glass + dir * 2], [DOORS.x, side.glass - dir * 2], 'blocked'));
  }
  for (const [name, end, dir] of [['south', SOUTH, -1], ['north', NORTH, 1]]) {
    const lane = (end.pier - dir * HALF + end.glass) / 2, [z0, z1] = end.recess, z = end.first - 2.434 * 3.5; // behind the middle arch
    out.push(go(`${name} end strip, end to end`, [lane, z0 + 0.6], [lane, z1 - 0.6]));
    out.push(go(`${name} end glass`, [lane, z], [lane - dir * 1.6, z], 'blocked'));
  }
  return out;
}

export function buildHeritage({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  blocks(b);
  middle(b);
  for (const a of ARCADES) arcade(b, a);
  roof(b);
  lettering(b);
  buildAnnexes(layers, record, index);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const annexes = record.polygons.slice(1).map(([outer]) => outer), top = scene(ROOF_LINE);
  return {
    height: ROOF_TOP,
    collision: collision(b, record),
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      ...[...[...BLOCK_RINGS, MIDDLE_RING].map(scene), ...annexes].map((ring) => ({ height: 0.1, ring })),
      { height: ROOF_TOP, ring: top },
      ...annexes.map((ring) => ({ height: isNorthAnnex(ring) ? NORTH_ANNEX_TOP : WEST_ANNEX_TOP, ring })),
      ...[...LOGGIAS, ...END_STRIPS].map((ring) => ({ height: SOFFIT, ring: scene(ring) })),
    ],
    ceilings: overhead().map(({ ring, height }) => ({ ring: scene(ring), height })),
    passages: passages(b),
    minimap: [top, ...annexes],
  };
}
