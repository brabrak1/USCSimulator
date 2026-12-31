// Virginia Ramo Hall of Music (USC code RHM): a three-story block of folded
// plaster panels, tan-pink brick masses and thin brick fins, parted by narrow
// full-height glass slots, with an open stair well in its east side and a taller
// brick stair tower on the west. Built from USC's footprint and entrance points,
// LiDAR roof heights and street photographs from five directions (see
// LANDMARKS.md).
// Measured: the outline with every slot and return, the three doors' places, the
// roof deck (11.3 m) and the tops of the panels, fins and brick (12.1 m).
// Read from photographs, about 0.3 m: the tower's top (13.6 m; OpenStreetMap says
// 14.6, LiDAR 12.1), the glass bands, the west landings, the lettering, the plaque.
// Guesses:
//   * every stair flight: which side it is on, its steps, where it starts; the
//     floor landings; the east stair above its first landing;
//   * the plaster inside both stair wells, and that the east one is open to the sky;
//   * the upstands' thickness (0.3 m) and backs, the tower's roof slab and the
//     thickness of its east wall;
//   * all door sizes and looks, and all colors.
// Everything stands at y = 0 and all doors are shut. Left out: doors on the upper
// landings, rails along the flights, rooftop equipment, the bust, street sign,
// hedges and lamp on the north side.
import { Builder } from './kit.js';
import { wall } from './kit-walls.js';
import { ringSolid, passage } from './kit-solids.js';

const BRICK = 'lettersBrick', PLASTER = 'castStone', CLEAR = 'glassLight', OPAQUE = 'darkStone', METAL = 'darkFrame', JOINT = 'gravel';
const LETTERS = '#0E0C0B';
const GROUND = -0.02; // walls start 2 cm down

// ---------- plan ----------
// USC's footprint in scene meters [x, z]; it runs with the outside on the left
const S = [
  [16.17, -241.78], [16.72, -241.5], [16.78, -241.63], [17.82, -241.94], [20.1, -240.72], [20.41, -239.69], // 0
  [20.34, -239.56], [21.28, -239.06], [21.35, -239.2], [21.62, -239.05], [21.54, -238.92], [22.09, -238.63], // 6
  [22.15, -238.77], [23.19, -239.08], [25.02, -238.1], [25.34, -237.08], [25.26, -236.94], [25.8, -236.66], // 12
  [25.87, -236.79], [27.73, -237.35], [32.74, -234.68], [32.55, -234.32], [32.41, -234.39], [31.96, -233.55], // 18
  [32.09, -233.47], [32.4, -232.44], [31.55, -230.84], [30.51, -230.53], [30.38, -230.6], [30.1, -230.07], // 24
  [30.23, -229.99], [30.05, -229.66], [25.92, -231.87], [24.23, -231.35], [23.73, -230.43], [28.97, -227.64], // 30
  [28.8, -227.31], [28.66, -227.38], [28.37, -226.85], [28.51, -226.77], [28.81, -225.74], [28.39, -224.95], // 36
  [27.36, -224.63], [27.23, -224.71], [26.93, -224.16], [27.07, -224.1], [26.92, -223.83], [26.79, -223.9], // 42
  [26.51, -223.37], [26.64, -223.29], [26.95, -222.26], [26.09, -220.66], [25.06, -220.35], [24.93, -220.42], // 48
  [24.47, -219.57], [24.61, -219.5], [24.41, -219.15], [19.4, -221.81], [18.84, -223.67], [18.91, -223.8], // 54
  [18.38, -224.09], [18.31, -223.94], [17.27, -223.63], [15.44, -224.62], [15.12, -225.65], [15.2, -225.78], // 60
  [14.66, -226.07], [14.59, -225.93], [14.32, -226.08], [14.39, -226.21], [13.45, -226.71], [13.38, -226.57], // 66
  [12.35, -226.26], [10.07, -227.48], [9.75, -228.51], [10.96, -230.76], [11.4, -230.9], [11.23, -231.48], // 72
  [10.85, -231.36], [7.43, -233.18], [7.58, -233.46], [7.7, -233.38], [7.99, -233.92], [7.86, -233.99], // 78
  [7.55, -235.02], [8.12, -236.09], [9.15, -236.4], [9.28, -236.33], [9.58, -236.87], [7.23, -238.11], // 84
  [7.41, -238.45], [12.17, -235.91], [12.75, -236.99], [12.28, -238.51], [8.52, -240.52], [8.69, -240.86], // 90
  [12.59, -238.78], [12.98, -237.5], [14.67, -238], [14.36, -239.02], [15.98, -242.06], [16.25, -241.92], // 96
];
const P = (i) => S[i % S.length];
const points = (i0, i1) => Array.from({ length: i1 - i0 + 1 }, (_, k) => P(i0 + k));

// Each run of wall between two glass slots: [kind, first point, last point]
const RUNS = [
  ['panel', 1, 6], ['fin', 7, 10], ['panel', 11, 16], ['mass', 17, 22], ['panel', 23, 28],
  ['mass', 29, 37], // round the east stair well
  ['panel', 38, 43], ['fin', 44, 47], ['panel', 48, 53], ['mass', 54, 59], ['panel', 60, 65], ['fin', 66, 69],
  ['panel', 70, 76], ['mass', 77, 81], ['panel', 82, 87],
];
const LETTERED = { first: 98, last: 102 }; // the thin wall beside door 962
const SLOTS = [0, 6, 10, 16, 22, 28, 37, 43, 47, 53, 59, 65, 69, 76, 81, 87]; // glass from this point to the next
const ENTRANCE = 97; // the wider slot that holds door 962
const inWell = (i) => (i >= 31 && i <= 34) || (i >= 90 && i <= 93); // the stair wells' inner walls

// The stair tower above the roof deck. Its hidden east wall stands 0.3 m behind
// the wall with door 2143 (a guess)
const TOWER_NE = [13.38, -237.62], TOWER_SE = [12.27, -235.45];
const TOWER = [P(89), P(90), P(94), P(95), P(96), P(97), TOWER_NE, TOWER_SE];
const DECK_RING = [...points(0, 88), TOWER_SE, TOWER_NE, ...points(98, 101)];

// What blocks walking: the outer faces, straight across the shallow glass slots
const SLOT_POINTS = new Set([0, 1, ...SLOTS.slice(1).flatMap((i) => [i, i + 1])]);
const SOLID = S.flatMap((p, i) => (i === 88 ? [[9.44, -236.94]] : SLOT_POINTS.has(i) ? [] : [p])); // 88: where the last panel meets the tower

// ---------- heights ----------
const DECK = 11.3, TOP = 12.1, TOWER_TOP = 13.6, TOWER_SOFFIT = 13.35;
const LEVELS = [2.7, 4.4, 6.2, 7.9, 9.7]; // mullions, and the joints in the plaster
const UPSTAND = 0.3, LIP = 0.03, COPING = 0.06;
const LAP = 0.05; // what stands on the roof starts this far below its surface

// ---------- doors: USC's entrance points. They must not move ----------
const DOORS = {
  33: { at: [23.98, -230.9], w: 0.9, h: 2.2 }, // 145, keyed by the wall it stands in
  91: { at: [12.46, -236.44], w: 0.9, h: 2.2 }, // 2143
};
const MAIN_DOOR = { at: [13.82, -237.75], w: 1.0, h: 2.3 }; // 962

// ---------- the two stairs ----------
// Each has its own axes: a runs from the open end into the well, c across it.
// The flight up from each floor stands at c = 0, the one up to the next floor on
// the other side. front: the inner edge of the landings at the open end.
const SLAB = 0.2, WAIST = 0.12; // landings' thickness; the flights' below their steps
const HALF_RISERS = 9, UP_RISERS = 12;
const stairway = ({ origin, a, c, width, flight, tread, front, firstRisers, ...rest }) => ({
  width, flight, tread, front, firstRisers, ...rest,
  plan: ([s, t]) => [origin[0] + a[0] * s + c[0] * t, origin[1] + a[1] * s + c[1] * t],
  along: a, across: c,
  split: width - flight, // the inner side of the upper flights
  foot: front + (firstRisers - 1) * tread, // where the first flight starts
  up: front + (UP_RISERS - 1) * tread, // where the others start
  half: front + (HALF_RISERS - 1) * tread, // where the flights reach the floor landings
});
const WEST = stairway({
  origin: P(90), a: [0.8822, 0.4708], c: [0.4708, -0.8822], width: 2.349, flight: 1.15, tread: 0.28, front: 0.25, firstRisers: 14,
  mids: [2.35, 5.9, 9.5], floors: [3.9, 7.5, 11.2],
  back: [[5.397, 0], [5.397, 1.226], [4.268, 2.349]],
  reach: 1.1, chamfer: 0.5, // the landings stand out past the wall ends
});
const EAST = stairway({
  origin: P(31), a: [-0.882, -0.4712], c: [-0.4712, 0.882], width: 2.291, flight: 1.1, tread: 0.25, front: 1.0, firstRisers: 13,
  mids: [2.35, 5.9], floors: [3.9, 7.5],
  back: [[4.684, 0], [5.93, 1.252], [5.937, 2.291]],
  reach: 0,
});

// Landing outlines, with the edges (by their first point) that stand in the open
function midLanding({ front, width: w, reach: r, chamfer: k }) {
  if (!r) return { ring: [[front, 0], [0, 0], [0, w], [front, w]], open: [1, 3] };
  return { ring: [[front, 0], [0, 0], [k - r, 0], [-r, k], [-r, w - k], [k - r, w], [0, w], [front, w]], open: [1, 2, 3, 4, 5, 7] };
}
const floorLanding = ({ up, half, split, width, back }) => ({ ring: [[up, 0], ...back, [half, width], [half, split], [up, split]], open: [4, 5, 6] });

// Every flight of a stair: start, direction, sides, heights, number of risers
function flightsOf(st) {
  return st.mids.flatMap((mid, k) => [
    { from: k ? st.up : st.foot, dir: -1, c0: 0, c1: st.flight, y0: k ? st.floors[k - 1] : 0, y1: mid, risers: k ? UP_RISERS : st.firstRisers },
    { from: st.front, dir: 1, c0: st.split, c1: st.width, y0: mid, y1: st.floors[k], risers: HALF_RISERS },
  ]);
}

// ---------- helpers ----------
// A line of points (outside on the left) moved into the building by d, corners mitred
function shift(line, d) {
  const normals = line.slice(1).map(([x, z], i) => {
    const dx = x - line[i][0], dz = z - line[i][1], length = Math.hypot(dx, dz);
    return [-dz / length, dx / length];
  });
  return line.map(([x, z], i) => {
    const m = normals[Math.max(i - 1, 0)], n = normals[Math.min(i, normals.length - 1)], k = d / (1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * k, z + (m[1] + n[1]) * k];
  });
}

// The face of the wall from point i to the next, seen from outside: s meters from
// its left end, y up, t meters out
function faceOf(i) {
  const from = P(i + 1), to = P(i), length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length], n = [-d[1], d[0]];
  return {
    length, d, out: [n[0], 0, n[1]],
    at: (s, y, t = 0) => [from[0] + d[0] * s + n[0] * t, y, from[1] + d[1] * s + n[1] * t],
    place: ([x, z]) => (x - from[0]) * d[0] + (z - from[1]) * d[1],
  };
}
const patch = (b, layer, f, s0, s1, y0, y1, t = 0) => b.quad(layer, f.at(s0, y0, t), f.at(s1, y0, t), f.at(s1, y1, t), f.at(s0, y1, t), f.out);

// The wall from point i to the next, with its door if it has one
function edge(b, i, top) {
  const door = DOORS[i];
  const openings = door ? [{ at: faceOf(i).place(door.at), y: 0, w: door.w, h: door.h, depth: 0.08, fill: OPAQUE, reveal: METAL }] : [];
  return (layer) => wall(b, layer, P(i + 1), P(i), GROUND, top, openings);
}

// A thin dark coping standing out along a line of wall tops
function lip(b, line, top) {
  const outer = shift(line, -LIP), low = top - COPING;
  const v = ([x, z], y) => [x, y, z];
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], r = outer[i - 1], s = outer[i], out = [q[1] - p[1], 0, p[0] - q[0]];
    b.quad(OPAQUE, v(r, low), v(s, low), v(s, top), v(r, top), out);
    b.quad(OPAQUE, v(p, top), v(q, top), v(s, top), v(r, top), [0, 1, 0]);
    b.quad(OPAQUE, v(p, low), v(q, low), v(s, low), v(r, low), [0, -1, 0]);
  }
  for (const [i, j] of [[0, 1], [line.length - 1, line.length - 2]]) {
    const p = line[i], r = outer[i];
    b.quad(OPAQUE, v(p, low), v(r, low), v(r, top), v(p, top), [p[0] - line[j][0], 0, p[1] - line[j][1]]);
  }
}

// ---------- walls ----------
// What stands above the roof deck behind a run of wall: ends, back and top
function upstand(b, layer, outer, inner, capLayer) {
  const behind = [outer.at(-1), ...[...inner].reverse(), outer[0]];
  for (let i = 1; i < behind.length; i++) wall(b, layer, behind[i], behind[i - 1], DECK - LAP, TOP);
  b.flat(capLayer, [...outer, ...behind.slice(1, -1)], TOP);
}

function run(b, [kind, first, last]) {
  const layer = kind === 'panel' ? PLASTER : BRICK;
  for (let i = first; i < last; i++) edge(b, i, TOP)(inWell(i) ? PLASTER : layer);
  const main = points(first + 1, last - 1); // without the short returns beside the glass
  upstand(b, layer, points(first, last), shift(main, UPSTAND), kind === 'fin' ? BRICK : OPAQUE);
  if (kind !== 'fin') lip(b, main, TOP);
  if (kind !== 'panel') return;
  for (let i = first + 1; i < last - 1; i++) {
    const f = faceOf(i);
    for (const y of LEVELS) patch(b, JOINT, f, 0, f.length, y - 0.012, y + 0.012, 0.012);
  }
}

function letteredWall(b) {
  const { first, last } = LETTERED;
  for (let i = first; i < last; i++) edge(b, i, TOP)(BRICK);
  // Its last two points already are its back, so only the other two are moved in
  upstand(b, BRICK, points(first, last), shift(points(first, first + 2), UPSTAND).slice(0, 2), BRICK);

  const f = faceOf(99), sign = (text, y) => {
    const [p, q] = [1.8 - 0.95, 1.8 + 0.95].map((s) => { const [x, , z] = f.at(s, 0); return [x, z]; });
    b.sign(text, p, q, y - 0.1, y + 0.3, LETTERS, true, 'sans'); // capitals fill half the sign's height: 0.2 m
  };
  sign('VIRGINIA RAMO', 3.35);
  sign('HALL OF MUSIC', 3.05);
}

// ---------- glass ----------
const JAMB = 0.04, BAR = 0.03, PROUD = 0.02;
function slot(b, i) {
  const f = faceOf(i), s0 = JAMB, s1 = f.length - JAMB;
  const stops = [GROUND, ...LEVELS, DECK];
  for (let k = 1; k < stops.length; k++) patch(b, k % 2 ? CLEAR : OPAQUE, f, 0, f.length, stops[k - 1], stops[k]);
  patch(b, METAL, f, 0, s0, GROUND, DECK, PROUD);
  patch(b, METAL, f, s1, f.length, GROUND, DECK, PROUD);
  for (const y of LEVELS) patch(b, METAL, f, s0, s1, y - BAR, y + BAR, PROUD);
  // The cap, level with the roof deck
  patch(b, METAL, f, 0, f.length, DECK - 0.1, DECK, 0.03);
  b.quad(METAL, f.at(0, DECK), f.at(f.length, DECK), f.at(f.length, DECK, 0.03), f.at(0, DECK, 0.03), [0, 1, 0]);
  if (i === ENTRANCE) entrance(b, f, s0, s1);
  else patch(b, METAL, f, s0, s1, GROUND, 0.1, PROUD);
}

// Door 962, a glazed leaf in a dark frame, under the lowest mullion
function entrance(b, f, s0, s1) {
  const mid = f.length / 2, { w, h } = MAIN_DOOR, c = f.place(MAIN_DOOR.at), d0 = c - w / 2, d1 = c + w / 2, post = 0.07;
  for (let k = 0; k < LEVELS.length; k++) patch(b, METAL, f, mid - BAR, mid + BAR, LEVELS[k] + BAR, (LEVELS[k + 1] ?? DECK - 0.1 + BAR) - BAR, PROUD);
  patch(b, METAL, f, s0, d0 - post, GROUND, 0.1, PROUD);
  patch(b, METAL, f, d1 + post, s1, GROUND, 0.1, PROUD);
  patch(b, METAL, f, d0 - post, d0, GROUND, h + post, 0.03);
  patch(b, METAL, f, d1, d1 + post, GROUND, h + post, 0.03);
  patch(b, METAL, f, d0, d1, h, h + post, 0.03);
  patch(b, 'glass', f, d0, d1, GROUND, h, 0.01);
  patch(b, METAL, f, d0, d0 + 0.08, GROUND, h, PROUD);
  patch(b, METAL, f, d1 - 0.08, d1, GROUND, h, PROUD);
  patch(b, METAL, f, d0 + 0.08, d1 - 0.08, GROUND, 0.2, PROUD);
  patch(b, METAL, f, d0 + 0.08, d1 - 0.08, h - 0.1, h, PROUD);
  patch(b, 'steel', f, d0 + 0.02, d0 + 0.055, 0.9, 1.25, 0.035);
}

// ---------- the stair tower ----------
function tower(b) {
  for (const i of [88, 89, 94, 95, 96]) edge(b, i, TOWER_TOP)(BRICK);
  for (const i of [90, 91, 92, 93]) edge(b, i, TOWER_SOFFIT)(PLASTER);
  // Its faces over the roof deck
  wall(b, BRICK, TOWER_NE, P(97), DECK, TOWER_TOP);
  wall(b, BRICK, TOWER_SE, TOWER_NE, DECK - LAP, TOWER_TOP);
  wall(b, BRICK, P(88), TOWER_SE, DECK - LAP, TOWER_TOP, [], { uStart: faceOf(88).length });
  // The roof slab: soffit, open west edge, top
  b.flat(PLASTER, points(90, 94), TOWER_SOFFIT, -1);
  wall(b, PLASTER, P(94), P(90), TOWER_SOFFIT, TOWER_TOP);
  b.flat(JOINT, [P(88), ...TOWER], TOWER_TOP);
  lip(b, [TOWER_SE, P(89), P(95), P(96), P(97), TOWER_NE, TOWER_SE], TOWER_TOP);

  // On the north face: the plaque and the street number
  const f = faceOf(95), s0 = 0.65, s1 = 1.35, y0 = 1.5, y1 = 2.35, t = 0.03;
  patch(b, 'bronze', f, s0, s1, y0, y1, t);
  for (const [s, turn] of [[s0, -1], [s1, 1]]) b.quad('bronze', f.at(s, y0), f.at(s, y0, t), f.at(s, y1, t), f.at(s, y1), [f.d[0] * turn, 0, f.d[1] * turn]);
  for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad('bronze', f.at(s0, y), f.at(s1, y), f.at(s1, y, t), f.at(s0, y, t), [0, up, 0]);
  const [p, q] = [3.55, 4.05].map((s) => { const [x, , z] = f.at(s, 0); return [x, z]; });
  b.sign('830', p, q, 2.3, 2.7, LETTERS, true, 'sans'); // capitals fill half the sign's height: 0.2 m
}

// ---------- stairs ----------
// A landing with its top at y; only the edges in the open are drawn
function landing(b, st, { ring, open }, y) {
  const plan = ring.map(st.plan);
  b.flat(OPAQUE, plan, y, 1);
  b.flat(OPAQUE, plan, y - SLAB, -1);
  let area = 0;
  plan.forEach(([x, z], i) => { const [p, q] = plan[(i + 1) % plan.length]; area += x * q - p * z; });
  const turn = Math.sign(area);
  for (const i of open) {
    const [ax, az] = plan[i], [bx, bz] = plan[(i + 1) % plan.length];
    b.quad(METAL, [ax, y - SLAB, az], [bx, y - SLAB, bz], [bx, y, bz], [ax, y, az], [(bz - az) * turn, 0, (ax - bx) * turn]);
  }
}

// One flight. Its last riser is the edge of the landing it reaches
function flight(b, st, { from, dir, c0, c1, y0, y1, risers }) {
  const rise = (y1 - y0) / risers, steps = risers - 1;
  const at = (s, c, y) => { const [x, z] = st.plan([s, c]); return [x, y, z]; };
  const a = (i) => from + dir * i * st.tread, under = (i) => y0 + i * rise - WAIST;
  const back = [-st.along[0] * dir, 0, -st.along[1] * dir];
  const inner = c0 === 0 ? c1 : c0, turn = c0 === 0 ? 1 : -1, side = [st.across[0] * turn, 0, st.across[1] * turn];
  for (let i = 0; i < steps; i++) {
    const low = y0 + i * rise, high = low + rise;
    b.quad(OPAQUE, at(a(i), c0, low), at(a(i), c1, low), at(a(i), c1, high), at(a(i), c0, high), back);
    b.quad(OPAQUE, at(a(i), c0, high), at(a(i), c1, high), at(a(i + 1), c1, high), at(a(i + 1), c0, high), [0, 1, 0]);
    b.quad(METAL, at(a(i), inner, under(i)), at(a(i + 1), inner, under(i + 1)), at(a(i + 1), inner, high), at(a(i), inner, high), side);
  }
  const end = a(steps);
  b.quad(OPAQUE, at(a(0), c0, under(0)), at(a(0), c1, under(0)), at(end, c1, under(steps)), at(end, c0, under(steps)), [0, -1, 0]);
  // The bit of its end below the landing's underside
  b.quad(OPAQUE, at(end, c0, under(steps)), at(end, c1, under(steps)), at(end, c1, y1 - SLAB), at(end, c0, y1 - SLAB), back.map((v) => -v));
}

// A thin dark rail 1.05 m high along a line on a landing
function rail(b, st, line, y) {
  const top = y + 1.05, half = 0.02, pin = 0.01;
  for (let i = 1; i < line.length; i++) {
    const p = st.plan(line[i - 1]), q = st.plan(line[i]), length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length], n = [-d[1], d[0]];
    const at = (s, h, t) => [p[0] + d[0] * s + n[0] * t, h, p[1] + d[1] * s + n[1] * t];
    const upright = (s0, s1, y0, y1, t) => b.quad(METAL, at(s0, y0, t), at(s1, y0, t), at(s1, y1, t), at(s0, y1, t), [n[0] * Math.sign(t), 0, n[1] * Math.sign(t)]);
    for (const [y0, y1] of [[y + 0.08, y + 0.12], [top - 0.05, top]]) {
      for (const t of [-half, half]) upright(0, length, y0, y1, t);
      for (const [h, up] of [[y0, -1], [y1, 1]]) b.quad(METAL, at(0, h, -half), at(length, h, -half), at(length, h, half), at(0, h, half), [0, up, 0]);
    }
    const count = Math.max(1, Math.round(length / 0.13));
    for (let k = 0; k <= count; k++) {
      const s = pin + ((length - 2 * pin) * k) / count;
      for (const t of [-pin, pin]) upright(s - pin, s + pin, y, top - 0.05, t);
    }
  }
}

function stairs(b, st) {
  const mid = midLanding(st), floor = floorLanding(st), w = st.width, r = st.reach, k = st.chamfer, e = 0.05;
  const edgeRail = r
    ? [[-0.02, e], [k - r + 0.02, e], [e - r, k + 0.02], [e - r, w - k - 0.02], [k - r + 0.02, w - e], [-0.02, w - e]]
    : [[e, 0.03], [e, w - 0.03]];
  for (const y of st.mids) {
    landing(b, st, mid, y);
    rail(b, st, edgeRail, y);
  }
  for (const y of st.floors) landing(b, st, floor, y);
  for (const f of flightsOf(st)) flight(b, st, f);
  // No flight leaves the top landing, so a rail closes it there
  rail(b, st, [[st.up + e, 0.03], [st.up + e, st.split + e], [st.half + e, st.split + e]], st.floors.at(-1));
}

// ---------- walking ----------
// A flight's plan in two halves, each with the lowest height of its underside
const halves = (st, { from, dir, c0, c1, y0, y1, risers }) => [0, 1].map((k) => {
  const long = (risers - 1) * st.tread, climb = ((y1 - y0) * (risers - 1)) / risers;
  const a0 = from + (dir * long * k) / 2, a1 = from + (dir * long * (k + 1)) / 2;
  return { ring: [[a0, c0], [a1, c0], [a1, c1], [a0, c1]].map(st.plan), low: y0 + (climb * k) / 2 - WAIST, high: y0 + ((y1 - y0) * (k + 1)) / 2 };
});

// The first flight stands full height from the ground (nobody can climb it, or
// go under it); all the rest is overhead only
function stairSolids(b, st) {
  const [first, ...others] = flightsOf(st);
  const slab = (ring, y) => ringSolid(b, ring.map(st.plan), y - SLAB, y);
  return [
    ringSolid(b, [[st.front, 0], [st.foot, 0], [st.foot, st.flight], [st.front, st.flight]].map(st.plan), -Infinity, first.y1),
    ...others.flatMap((f) => halves(st, f).map(({ ring, low, high }) => ringSolid(b, ring, low, high))),
    ...st.mids.map((y) => slab(midLanding(st).ring, y)),
    ...st.floors.map((y) => slab(floorLanding(st).ring, y)),
  ];
}

// What one walks under: the first landing, the flight up from it, the first floor's landing
const covers = (st) => [
  { height: st.mids[0] - SLAB, ring: midLanding(st).ring.map(st.plan) },
  { height: st.floors[0] - SLAB, ring: floorLanding(st).ring.map(st.plan) },
  ...halves(st, flightsOf(st)[1]).map(({ ring, low }) => ({ height: low, ring })),
];

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Ramo Hall, ${name}`, from, to, 0, kind);
  const westDoor = [11.8, -236.8], eastDoor = [24.64, -230.54], mainDoor = [13.61, -238.47]; // the doors' standing points
  const turn = WEST.plan([4.2, 1.75]);
  return [
    go('west stair, lane beside the flight', WEST.plan([-2, 1.75]), turn),
    go('west stair, round the flight to the door', turn, westDoor),
    go('east stair, lane to the door', EAST.plan([-1.5, 1.75]), eastDoor),
    go('entrance recess', [12.9, -240.87], mainDoor),
    go('main door', mainDoor, [14.0, -237.1], 'blocked'),
    go('east stair door', eastDoor, EAST.plan([6.9, 1.77]), 'blocked'),
    go('west stair door', westDoor, WEST.plan([6.3, 0.61]), 'blocked'),
    go('north glass slot', [21.37, -240.37], [20.34, -238.43], 'blocked'),
  ];
}

export function buildRamoHall({ layers, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // drawn straight in scene meters
  for (const r of RUNS) run(b, r);
  letteredWall(b);
  for (const i of [...SLOTS, ENTRANCE]) slot(b, i);
  b.flat(JOINT, DECK_RING, DECK);
  tower(b);
  stairs(b, WEST);
  stairs(b, EAST);

  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const main = scene(SOLID), high = scene(TOWER);
  const covered = [WEST, EAST].flatMap(covers).map(({ height, ring }) => ({ height, ring: scene(ring) }));
  return {
    height: TOWER_TOP,
    collision: [
      ringSolid(b, SOLID, -Infinity, TOP),
      ringSolid(b, TOWER, DECK, TOWER_TOP), // overhead only: the well under it stays open
      ...stairSolids(b, WEST),
      ...stairSolids(b, EAST),
    ],
    // First the ground plan, so no surveyed tree stands inside; then the real roofs; then the covered parts of the wells
    roofs: [{ height: 0.1, ring: main }, { height: TOP, ring: main }, { height: TOWER_TOP, ring: high }, ...covered],
    ceilings: covered,
    passages: passages(b),
    minimap: [main, high],
  };
}
