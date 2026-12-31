// The track and football practice area west of McClintock Avenue's east
// side: Allyson Felix Field at Katherine B. Loker Stadium (formerly
// Cromwell Field) and the football practice field beside the Bloom
// Football Performance Center. Sources: the photographs in "Additional
// Source Imagery/Bloom Football Images + track images", the 2024 aerial
// photo, USC's turf and stadium outlines, and USC's published figures
// (see LANDMARKS.md).
//   * Track: a red oval of eight lanes (USC: 8 lanes, 42 in wide) with the
//     west end of the infield paved red. The oval was re-measured from the
//     2024 aerial photo in the Track and Rawlinson data pack (red surface
//     edges): centre (31.65, -271.15), inner edge of lane 1 at 32.8 m,
//     straights 93.4 m. That makes the inside lane about 395 m round; the
//     0.6 m photo cannot settle whether it is a standard 400 m layout.
//     The steeplechase water jump inside the west curve and USC painted on
//     the track are from USC's photographs.
//   * Grandstand: one unbroken stand along the north straight and round the
//     west curve: a plain white front wall with a level deck at 2.2 m, ten rows
//     of aluminium benches, stair aisles, and a white back parapet leaning out
//     over the walk behind (top 7.6 m: LiDAR and a photograph agree). Four
//     passages run through under it. A cardinal banner hangs on the front's
//     far west end; the white tower (15.8 m, LiDAR) carries a gold SC shield.
//     Behind the curve are a brick and white corner building (LiDAR 4.2 m
//     roof) and, on McClintock, low curved brick rooms (LiDAR 2.7 m roof).
//     Light poles where the LiDAR has them.
//     Guesses: the row count (fitted to the LiDAR slope), the curved aisles'
//     places, handrails and end rails, the back wall's windows and all of it
//     west of z -285, the passages' insides, one section all along (the LiDAR
//     hints that the far west rows start higher), the exact plane of the west
//     end wall, the banner's lettering size, and the brick color.
//     Left out: the terrace rail before the front wall, a white platform
//     beside the tower, the storage door in the east end, gates.
//   * Football: white yard lines, cardinal end zones lettered USC in gold,
//     and yellow goal posts on USC's artificial turf outline. The photographs
//     show that style on the older fields; the exact markings and position
//     of the 2024 field inside the outline are estimates.
// Everything on the ground is laid as separate strips side by side (never
// one surface on top of another), so nothing flickers. All of it is flat
// and can be walked across.
import { Builder, rectangle } from './kit.js';
import { wall, row as evenly } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { buildColich } from './colich.js';
import { buildRawlinson } from './rawlinson.js';

const Y = 0.035; // just above the ground layers
const TRACK = { x: 31.65, west: -317.85, east: -224.45, radius: 32.8, lanes: 8, lane: 1.067, line: 0.07, apron: 0.45 };
const FIELD = { x0: 58.1, x1: 167.9, z0: -496.4, z1: -447.6 }; // 120 x 53.3 yards, middle of the turf outline
const YARD = 0.9144;

// Points round the oval at a distance `out` beyond the inside edge
function oval(out, steps = 28) {
  const r = TRACK.radius + out, points = [];
  for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 + (i / steps) * Math.PI; points.push([TRACK.x - Math.sin(a) * r * -1, TRACK.east + Math.cos(a) * r]); }
  for (let i = 0; i <= steps; i++) { const a = Math.PI / 2 + (i / steps) * Math.PI; points.push([TRACK.x - Math.sin(a) * r * -1, TRACK.west + Math.cos(a) * r]); }
  return points;
}

function band(b, layer, inner, outer) {
  const a = oval(inner), c = oval(outer);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    b.quad(layer, [a[i][0], Y, a[i][1]], [a[j][0], Y, a[j][1]], [c[j][0], Y, c[j][1]], [c[i][0], Y, c[i][1]], [0, 1, 0]);
  }
}

function buildTrack({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const t = TRACK;
  band(b, 'trackRed', -t.apron, 0);
  for (let lane = 0; lane < t.lanes; lane++) {
    band(b, 'white', lane * t.lane, lane * t.lane + t.line);
    band(b, 'trackRed', lane * t.lane + t.line, (lane + 1) * t.lane);
  }
  band(b, 'white', t.lanes * t.lane, t.lanes * t.lane + t.line);
  band(b, 'trackRed', t.lanes * t.lane + t.line, t.lanes * t.lane + t.line + t.apron);
  // The west end of the infield (jumps area) is the same red surface
  const r = t.radius - t.apron, half = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 + (i / 20) * Math.PI; half.push([t.x + Math.sin(a) * r, t.west + Math.cos(a) * r]); }
  b.flat('trackRed', half.reverse(), Y);
  // The steeplechase water jump inside the west curve, toward the stands, and its barrier
  const wa = Math.PI * 0.62, wr = t.radius - t.apron - 2.4, wx = t.x + Math.sin(wa) * wr, wz = t.west + Math.cos(wa) * wr;
  b.flat('water', rectangle(wx - 1.83, wx + 1.83, wz - 1.83, wz + 1.83), Y + 0.02);
  b.box('aisleGrey', wx - 1.95, wx + 1.95, 0, 0.12, wz + 1.83, wz + 2.0); // the curb
  b.box('white', wx - 1.83, wx + 1.83, 0.76, 0.91, wz + 2.15, wz + 2.3, { bottom: true });
  for (const x of [wx - 1.7, wx + 1.7]) b.box('black', x - 0.06, x + 0.06, 0, 0.76, wz + 2.15, wz + 2.3);
  // USC painted on the lanes at the start of the west curve, read from the stands
  const xs = t.x + t.radius + 1.0, xe = t.x + t.radius + t.lanes * t.lane - 1.0, z0 = t.west + 4, z1 = t.west + 11;
  layers.signs.push({ text: 'USC', color: '#FFFFFF', fill: true, corners: [[xs, Y + 0.02, z1], [xs, Y + 0.02, z0], [xe, Y + 0.02, z0], [xe, Y + 0.02, z1]].map(([x, y, z]) => b.corner([x, y, z]).slice(0, 3)) });
  return { height: 0.1 };
}

// ---------- the grandstand ----------
// Its cross-section runs on "stations": a point on the front wall's face and
// the direction outward (away from the track), with distances from the front.
// Between stations everything is straight. The stand goes west (z falling)
// along the straight, then round the curve by the angle t.
const FOOT = -0.1; // walls start 10 cm down, so no sliver shows in the passages
const DECK_TOP = 2.2; // the level deck behind the front wall
const TIERS = 10, TIER_RISE = 0.479, HALF_STEP = TIER_RISE / 2, BENCH = 0.42; // LiDAR slope: 0.656 per metre
const tierTop = (i) => 2.42 + i * TIER_RISE;
const BACK_TOP = 5.4, LIP = 6.2, STAND_TOP = 7.6; // the back wall's top; the parapet's lower edge and top
const SOFFIT = 2.05; // over the passages
const EAST_END = -246.6, STRAIGHT_END = -323.1;
const STAND_X = 75.25, STAND_BACK = 84.4;
const SECTION = [3.05, STAND_BACK - STAND_X, 10.35, 10.55]; // deck's edge, back wall, parapet's inner and outer face
const PASSAGES = [[-263.2, -261.4], [-283.8, -282.0], [-304.0, -302.2], [STRAIGHT_END, -319.2]]; // under the stand, open
const AISLE = 1.3, AISLES = [-262.3, -282.9, -303.1, -321.1];
const CURVE_AISLES = [21, 35], HALF_AISLE = 0.745; // degrees round the curve's middle, by eye from the photographs
const BENCH_GAP = 0.3; // benches stop short of the stand's two ends
// The curve: [angle, radius of the front, then SECTION there]; the west end is shallower
const CURVE = [...[[16.6, 44.86], [24.4, 45.14], [32.1, 45.43], [39.8, 45.74]].map((c) => [...c, ...SECTION]), [47.5, 46.05, 2.55, 7.55, 7.95, 8.15]];
const CURVE_END = 47.5, BANNER_FROM = 32.1;
const TOWER = { x0: 81.2, x1: 86.2, z0: -319.2, z1: -314.8, top: 15.8 };
const POLES = [[81.8, -295.5], [81.8, -244.4], [-10.2, -294.5], [-10.2, -244.5], [49.2, -378.0], [86.3, -378.2]];
const STORAGE_DOORS = [-271.8, -293.7]; // USC's surveyed storage entrances in the back wall

const station = (x, z, out, [deck, back, inner, outer]) => ({ x, z, out, deck, back, inner, outer, u: 0 });
const straight = (z) => station(STAND_X, z, [1, 0], SECTION);
function curved(t) {
  const k = CURVE.findIndex((c, i) => i === CURVE.length - 2 || t <= CURVE[i + 1][0]);
  const from = CURVE[k], to = CURVE[k + 1], share = (t - from[0]) / (to[0] - from[0]);
  const [, r, ...section] = from.map((v, i) => v + (to[i] - v) * share);
  const a = (t * Math.PI) / 180, out = [Math.cos(a), -Math.sin(a)];
  return station(TRACK.x + r * out[0], TRACK.west + r * out[1], out, section);
}
const tier = (g) => (st) => st.deck + ((st.inner - st.deck) * g) / TIERS; // distance of a tier's front edge from the front
const westward = (st) => [st.out[1], 0, -st.out[0]]; // along the stand
const pt = (st, d, y) => [st.x + st.out[0] * d, y, st.z + st.out[1] * d];
const ground = (st, d) => [st.x + st.out[0] * d, st.z + st.out[1] * d];

// The stretches between stations: which are aisles, and which lie over a passage
const BAYS = (() => {
  const zs = [EAST_END, EAST_END - BENCH_GAP, STRAIGHT_END, ...PASSAGES.slice(0, 3).flat(), PASSAGES[3][1], ...AISLES.flatMap((z) => [z - AISLE / 2, z + AISLE / 2])].sort((p, q) => q - p);
  const benchEnd = CURVE_END - 0.34; // the same gap as an angle
  const ts = [...CURVE.map((c) => c[0]), 28.3, 43.5, benchEnd, ...CURVE_AISLES.flatMap((t) => [t - HALF_AISLE, t + HALF_AISLE])].sort((p, q) => p - q);
  const stations = [...zs.map(straight), ...ts.map(curved)];
  for (let i = 1; i < stations.length; i++) stations[i].u = stations[i - 1].u + Math.hypot(stations[i].x - stations[i - 1].x, stations[i].z - stations[i - 1].z);
  return stations.slice(1).map((e, i) => {
    const s = stations[i], z = i < zs.length - 1 ? (zs[i] + zs[i + 1]) / 2 : null, k = i - zs.length;
    const t = k >= 0 ? (ts[k] + ts[k + 1]) / 2 : null;
    const aisle = z !== null ? AISLES.some((a) => Math.abs(z - a) < AISLE / 2) : t !== null && CURVE_AISLES.some((a) => Math.abs(t - a) < HALF_AISLE);
    return {
      s, e, aisle, curve: z === null,
      passage: z !== null && PASSAGES.some(([z0, z1]) => z > z0 && z < z1),
      bench: !aisle && i > 0 && !(t !== null && t > benchEnd),
      banner: t !== null && t > BANNER_FROM,
    };
  });
})();
const CURVE_BAYS = BAYS.filter((bay) => bay.curve); // the first one runs from the straight's end to the curve's first station
const WEST = CURVE_BAYS.at(-1).e; // the stand's west end
const curveLine = (d) => [CURVE_BAYS[0].s, ...CURVE_BAYS.map((bay) => bay.e)].map((st) => ground(st, st[d] ?? 0));

// The straight stand's ground blocks between the passages: [z0, z1], from the east
const BLOCKS = PASSAGES.map(([, z0], i) => [z0, i ? PASSAGES[i - 1][0] : EAST_END]);

// ---------- the buildings behind the curve ----------
const RED = 'hubbardBrick';
const NOTCH = [68.53, -357.29]; // where the corner building and the low rooms meet
// USC's outline, except that it starts and ends on the stand's back wall
const CORNER = { brick: 3.7, top: 5.1, roof: 4.2, line: [ground(CURVE_BAYS[0].e, CURVE_BAYS[0].e.back), [83.7, -337.8], [82.96, -344.65], [82.9, -351.7], [82.55, -357.24], [81.7, -358.6], [80.31, -359.22], [70.73, -359.3], NOTCH, ground(WEST, WEST.back)] };
const LOW = { top: 3.3, roof: 2.7, line: [NOTCH, [65.69, -360.0], [64.81, -360.3], [63.79, -359.97], [62.74, -358.69], [61.08, -359.76], [55.99, -359.67], [54.97, -359.0], [53.55, -356.85], [55.44, -355.33], [59.54, -351.86], [61.0, -353.49], ground(WEST, 0)] };
const CORNER_RING = [...CORNER.line, ...curveLine('back').slice(2, -1).reverse()];
const LOW_RING = [...LOW.line, CORNER.line.at(-1)];

// A straight bar between two points, `half` its thickness
function beam(b, layer, p, q, half) {
  const run = Math.hypot(q[0] - p[0], q[2] - p[2]), side = [-(q[2] - p[2]) / run, (q[0] - p[0]) / run];
  const at = (o, s, v) => [o[0] + side[0] * s * half, o[1] + v * half, o[2] + side[1] * s * half];
  for (const v of [1, -1]) b.quad(layer, at(p, -1, v), at(p, 1, v), at(q, 1, v), at(q, -1, v), [0, v, 0]);
  for (const s of [1, -1]) b.quad(layer, at(p, s, -1), at(q, s, -1), at(q, s, 1), at(p, s, 1), [side[0] * s, 0, side[1] * s]);
  for (const [o, way] of [[p, -1], [q, 1]]) b.quad(layer, at(o, -1, -1), at(o, 1, -1), at(o, 1, 1), at(o, -1, 1), [(q[0] - p[0]) * way, 0, (q[2] - p[2]) * way]);
}
const post = (b, layer, [x, y0, z], y1, half) => b.box(layer, x - half, x + half, y0, y1, z - half, z + half);

function seating(b) {
  BAYS.forEach((bay, k) => {
    const { s, e } = bay, out = [s.out[0] + e.out[0], 0, s.out[1] + e.out[1]], front = [-out[0], 0, -out[2]];
    const far = (d, st) => (typeof d === 'function' ? d(st) : d);
    const corner = (st, d, y, v) => [...pt(st, far(d, st), y), st.u, v];
    // A face from distance d0 at height y0 to distance d1 at height y1
    const strip = (layer, d0, y0, d1, y1, n) => {
      const v0 = y0 === y1 ? far(d0, s) : y0, v1 = y0 === y1 ? far(d1, s) : y1;
      b.quad(layer, corner(s, d0, y0, v0), corner(e, d0, y0, v0), corner(e, d1, y1, v1), corner(s, d1, y1, v1), n);
    };
    const inner = (st) => st.inner, outer = (st) => st.outer, up = [0, 1, 0];
    strip('white', 0, bay.passage ? SOFFIT : FOOT, 0, DECK_TOP, front);
    if (bay.passage) strip('concrete', 0, SOFFIT, (st) => st.back, SOFFIT, [0, -1, 0]);
    if (bay.banner) strip('cardinal', -0.02, 0.4, -0.02, 2.0, front);
    strip('concrete', 0, DECK_TOP, (st) => st.deck, DECK_TOP, up);
    // The tiers; in an aisle, a half-height step before each next one
    const layer = bay.aisle ? 'aisleGrey' : 'concrete';
    let y = DECK_TOP;
    const step = (g0, g1, top) => { strip(layer, tier(g0), y, tier(g0), top, front); strip(layer, tier(g0), top, tier(g1), top, up); y = top; };
    for (let i = 0; i < TIERS; i++) {
      if (!bay.aisle || i === TIERS - 1) { step(i, i + 1, tierTop(i)); continue; }
      step(i, i + 0.5, tierTop(i));
      step(i + 0.5, i + 1, tierTop(i) + HALF_STEP);
      for (const [st, way] of [[s, -1], [e, 1]]) {
        const d0 = tier(i + 0.5)(st), d1 = tier(i + 1)(st);
        b.quad(layer, pt(st, d0, tierTop(i)), pt(st, d1, tierTop(i)), pt(st, d1, y), pt(st, d0, y), westward(st).map((v) => v * way));
      }
    }
    if (bay.bench) for (let i = 0; i < TIERS; i++) {
      const d0 = tier(i + 0.137), d1 = tier(i + 0.575), y0 = tierTop(i), y1 = y0 + BENCH;
      strip('bleacher', d0, y0, d0, y1, front);
      strip('bleacher', d0, y1, d1, y1, up);
      strip('bleacher', d1, y0, d1, y1, out);
      for (const [st, way, next] of [[s, -1, BAYS[k - 1]], [e, 1, BAYS[k + 1]]]) {
        if (!next?.bench) b.quad('bleacher', pt(st, d0(st), y0), pt(st, d1(st), y0), pt(st, d1(st), y1), pt(st, d0(st), y1), westward(st).map((v) => v * way));
      }
    }
    // The back parapet, leaning out over the walk on a sloping underside
    strip('white', inner, tierTop(TIERS - 1), inner, STAND_TOP, front);
    strip('white', inner, STAND_TOP, outer, STAND_TOP, up);
    strip('white', outer, LIP, outer, STAND_TOP, out);
    strip('white', (st) => st.back, BACK_TOP, outer, LIP, [out[0], -2, out[2]]);
    // Handrails either side of an aisle
    if (bay.aisle) for (const st of [s, e]) {
      const height = (g) => tierTop(0) + g * TIER_RISE + 0.9;
      beam(b, 'steel', pt(st, tier(0.05)(st), height(0.05)), pt(st, tier(9.05)(st), height(9.05)), 0.025);
      for (const i of [0, 3, 6, 9]) post(b, 'steel', pt(st, tier(i + 0.05)(st), tierTop(i)), height(i + 0.05), 0.022);
    }
  });
}

// The passages' side walls. The last one's east side ends at the white tower, whose own face carries on.
function passageWalls(b) {
  for (const [z0, z1] of PASSAGES) {
    for (const [z, n] of [[z0, 1], [z1, -1]]) {
      const end = z === TOWER.z0 ? TOWER.x0 : STAND_BACK;
      b.quad('white', [STAND_X, FOOT, z], [end, FOOT, z], [end, SOFFIT, z], [STAND_X, SOFFIT, z], [0, 0, n]);
    }
  }
}

function backWall(b) {
  const window = { y: 3.8, w: 1.4, h: 1.0, depth: 0.12, fill: 'glassLight', reveal: 'white', bars: { across: 2, up: 1 }, barLayer: 'darkFrame', barWidth: 0.025 };
  const door = { y: FOOT, w: 1.8, h: 2.2 - FOOT, depth: 0.12, fill: 'colRim', reveal: 'white', bars: { across: 2, up: 1 }, barLayer: 'black', barWidth: 0.012 };
  for (const [z0, z1] of BLOCKS) {
    const low = z0 === TOWER.z0 ? TOWER.z1 : z0, length = z1 - low; // nothing is drawn inside the tower
    const doors = STORAGE_DOORS.filter((z) => z > low && z < z1).map((z) => ({ ...door, at: z1 - z }));
    wall(b, 'white', [STAND_BACK, z1], [STAND_BACK, low], FOOT, BACK_TOP, [...evenly(Math.round(length / 3), 0, length, window), ...doors]);
  }
  for (const [z0, z1] of PASSAGES) wall(b, 'white', [STAND_BACK, z1], [STAND_BACK, z0], SOFFIT, BACK_TOP);
  // Round the curve; past the first piece the corner building stands against it
  const line = curveLine('back');
  for (let i = 1; i < line.length; i++) wall(b, 'white', line[i - 1], line[i], i === 1 ? FOOT : CORNER.roof - 0.1, BACK_TOP);
}

// One end of the stand, closed under the steps. foot: where it starts;
// lowest: its top where the steps are lower; brick: brick up to this height.
function endWall(b, st, way, { foot = FOOT, lowest = 0, brick = -Infinity } = {}) {
  const n = westward(st).map((v) => v * way);
  const under = (d) => BACK_TOP + ((LIP - BACK_TOP) * (d - st.back)) / (st.outer - st.back); // the overhang's sloping underside
  const at = (d, y) => [...pt(st, d, y), d, y];
  const face = (layer, d0, d1, low0, low1, top) => b.quad(layer, at(d0, low0), at(d1, low1), at(d1, top), at(d0, top), n);
  const steps = [[0, st.deck, DECK_TOP], ...Array.from({ length: TIERS }, (_, i) => [tier(i)(st), tier(i + 1)(st), tierTop(i)]), [st.inner, st.outer, STAND_TOP]];
  for (const [from, to, step] of steps) {
    const top = Math.max(step, lowest);
    for (const [d0, d1] of from < st.back && to > st.back ? [[from, st.back], [st.back, to]] : [[from, to]]) {
      if (d0 >= st.back - 1e-6) { face('white', d0, d1, under(d0), under(d1), top); continue; }
      if (brick > foot) face(RED, d0, d1, foot, foot, brick);
      face('white', d0, d1, Math.max(foot, brick), Math.max(foot, brick), top);
    }
  }
}

// The dark rail along an end, a metre above the steps and no higher than the
// parapet. over: only what stands above this height is drawn.
function endRail(b, st, over = 0) {
  const slope = (g) => tierTop(0) + 1 + g * TIER_RISE, atHeight = (y) => (y - slope(0)) / TIER_RISE;
  const level = DECK_TOP + 1, bend = atHeight(STAND_TOP);
  for (const drop of [0, 0.35, 0.7]) {
    const points = over ? [[tier(atHeight(over + drop))(st), over]] : [[0, level - drop], [tier(atHeight(level))(st), level - drop]];
    points.push([tier(bend)(st), STAND_TOP - drop], [st.inner, STAND_TOP - drop]);
    for (let i = 1; i < points.length; i++) beam(b, 'darkFrame', pt(st, ...points[i - 1]), pt(st, ...points[i]), 0.025);
  }
  if (!over) for (const d of [0.1, st.deck / 2]) post(b, 'darkFrame', pt(st, d, DECK_TOP), level, 0.022);
  for (let i = 0; i < TIERS; i++) {
    const top = Math.min(STAND_TOP, slope(i + 0.1));
    if (top > over + 0.1) post(b, 'darkFrame', pt(st, tier(i + 0.1)(st), Math.max(over, tierTop(i))), top, 0.022);
  }
}

const WEST_WALL = { brick: 3.9, top: 5.5, thick: 0.23 }; // thick: in degrees round the curve, about 0.2 m
function ends(b) {
  endWall(b, BAYS[0].s, -1);
  endRail(b, straight(EAST_END - 0.1));
  // The west end stands on as a wall above the lower steps, so its back shows from the seats
  endWall(b, WEST, 1, { foot: LOW.roof - 0.1, lowest: WEST_WALL.top, brick: WEST_WALL.brick });
  const back = curved(CURVE_END - WEST_WALL.thick), clear = 7; // from this tier up the steps are higher than the wall
  const east = westward(back).map((v) => -v);
  for (const [d0, d1, y] of [[0, back.deck, DECK_TOP], ...Array.from({ length: clear }, (_, i) => [tier(i)(back), tier(i + 1)(back), tierTop(i)])]) {
    b.quad('white', pt(back, d0, y), pt(back, d1, y), pt(back, d1, WEST_WALL.top), pt(back, d0, WEST_WALL.top), east);
  }
  const top = WEST_WALL.top;
  b.quad('white', pt(back, 0, top), pt(WEST, 0, top), pt(WEST, tier(clear)(WEST), top), pt(back, tier(clear)(back), top), [0, 1, 0]);
  b.quad('white', pt(back, 0, DECK_TOP), pt(WEST, 0, DECK_TOP), pt(WEST, 0, top), pt(back, 0, top), [-WEST.out[0], 0, -WEST.out[1]]);
  endRail(b, curved(CURVE_END - WEST_WALL.thick / 2), top);
}

// ---------- walls along a line of points, the outside on the right hand ----------
const facing = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
// The same line moved outward by d
const moved = (line, d) => line.map(([x, z], i) => {
  const a = facing(...(i ? [line[i - 1], line[i]] : [line[0], line[1]])), c = facing(...(i < line.length - 1 ? [line[i], line[i + 1]] : [line[i - 1], line[i]]));
  const k = d / (1 + a[0] * c[0] + a[1] * c[1]);
  return [x + (a[0] + c[0]) * k, z + (a[1] + c[1]) * k];
});
// Faces between two lines of points; look: 'up', 'down', 'out' or 'in'
function ribbon(b, layer, p, y0, q, y1, look) {
  for (let i = 1; i < p.length; i++) {
    const out = facing(p[i - 1], p[i]), way = look === 'in' ? -1 : 1;
    const n = look === 'up' ? [0, 1, 0] : look === 'down' ? [0, -1, 0] : [out[0] * way, 0, out[1] * way];
    const at = ([x, z], y) => [x, y, z];
    b.quad(layer, at(p[i - 1], y0), at(p[i], y0), at(q[i], y1), at(q[i - 1], y1), n);
  }
}
// The top and back of a parapet round a sunken roof
function parapet(b, layer, face, inner, floor, top) {
  ribbon(b, layer, face, top, inner, top, 'up');
  ribbon(b, layer, inner, floor, inner, top, 'in');
}

function cornerBuilding(b) {
  const { line, brick, top, roof } = CORNER;
  // Small square windows in the west wall, from x 79 down to 72 (count and spacing from the photograph)
  const westWall = line.findIndex(([x]) => x === 80.31);
  const windows = Array.from({ length: 8 }, (_, i) => ({ at: 80.31 - (78.825 - i * 0.95), y: 1.8, w: 0.45, h: 0.45, depth: 0.1, fill: 'glassLight', reveal: RED }));
  let uStart = 0;
  for (let i = 1; i < line.length; i++) {
    const beside = i === line.length - 1; // the last piece rises behind the low rooms
    wall(b, RED, line[i - 1], line[i], beside ? LOW.roof - 0.1 : FOOT, brick, i - 1 === westWall ? windows : [], { uStart });
    uStart += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  }
  // The white band stands 4 cm proud
  const face = moved(line, 0.04), last = line.length - 1;
  ribbon(b, 'white', line, brick, face, brick, 'down');
  ribbon(b, 'white', face, brick, face, top, 'out');
  parapet(b, 'white', face, moved(line, -0.3), roof, top);
  for (const [i, j] of [[0, 1], [last, last - 1]]) {
    const [p, q] = [line[i], face[i]];
    b.quad('white', [p[0], brick, p[1]], [q[0], brick, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], [line[i][0] - line[j][0], 0, line[i][1] - line[j][1]]);
  }
  b.flat('gravel', CORNER_RING, roof);
}

function lowRooms(b) {
  const { line, top, roof } = LOW;
  const door = { y: FOOT, depth: 0.12, fill: 'colRim', reveal: RED };
  const openings = { 0: [{ ...door, at: 1.29, w: 0.95, h: 2.2 - FOOT }], 7: [{ ...door, at: 1.288, w: 1.8, h: 2.4 - FOOT, bars: { across: 2, up: 1 }, barLayer: 'black', barWidth: 0.012 }] };
  let uStart = 0;
  for (let i = 1; i < line.length; i++) {
    wall(b, RED, line[i - 1], line[i], FOOT, top, openings[i - 1], { uStart });
    uStart += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  }
  parapet(b, RED, line, moved(line, -0.25), roof, top);
  b.flat('gravel', LOW_RING, roof);
}

// A shield on the tower's track side: [half-widths, heights] as shares, down its right edge
const SHIELD = [[0, 1], [0.5, 0.94], [0.82, 1], [1, 0.84], [0.93, 0.68], [0.97, 0.42], [0.8, 0.2], [0.45, 0.08], [0, 0]];
function towerAndBanner(b) {
  const { x0, x1, z0, z1, top } = TOWER, mid = (z0 + z1) / 2;
  b.box('white', x0, x1, 0, top, z0, z1, { topLayer: 'gravel' });
  const outline = [...SHIELD, ...SHIELD.slice(1, -1).reverse().map(([w, h]) => [-w, h])];
  const shield = (layer, x, size) => {
    const at = ([w, h]) => [x, 13.3 + (h - 0.5) * 2 * size, mid + w * size];
    outline.forEach((p, i) => b.tri(layer, [x, 13.3, mid], at(p), at(outline[(i + 1) % outline.length]), [-1, 0, 0]));
  };
  shield('cardinal', x0 - 0.02, 1); // 2 m wide, y 12.3 to 14.3
  shield('gold', x0 - 0.04, 0.88); // leaves a 0.12 m edge
  // Capitals fill half of a sign's height: SC comes out 0.95 m tall, the line below 0.45 m (y 11.5 to 11.95)
  b.sign('SC', [x0 - 0.04, mid - 0.58], [x0 - 0.04, mid + 0.58], 12.4, 14.3, '#990000', true, 'sans');
  b.sign('TRACK & FIELD', [x0, mid - 1.6], [x0, mid + 1.6], 11.275, 12.175, '#990000', true, 'sans');
  // The banner's words, read from the track: TROJANS is on the left, which is the far west
  const words = (text, left, right) => b.sign(text, ground(curved(left), -0.06), ground(curved(right), -0.06), 0.7, 1.7, '#E8C27A', true, 'sans');
  words('TROJANS', 45.6, 41.7);
  words('TRACK & FIELD', 39.2, 32.8);
}

function standCollision(b) {
  const curve = [...curveLine('back'), ...curveLine('front').reverse()];
  const lip = [[SECTION[3] + STAND_X, EAST_END], ...curveLine('outer'), ...curveLine('back').reverse(), [STAND_BACK, EAST_END]];
  return [
    ...BLOCKS.map(([z0, z1]) => boxSolid(b, STAND_X, STAND_BACK, z0, z1, -Infinity, STAND_TOP)),
    ringSolid(b, curve, -Infinity, STAND_TOP),
    ringSolid(b, CORNER_RING, -Infinity, CORNER.top),
    ringSolid(b, LOW_RING, -Infinity, LOW.top),
    boxSolid(b, STAND_BACK, TOWER.x1, TOWER.z0, TOWER.z1, -Infinity, TOWER.top),
    ...POLES.filter(([x, z]) => !(x > STAND_X && z < EAST_END && z > STRAIGHT_END)).map(([x, z]) => boxSolid(b, x - 0.25, x + 0.25, z - 0.25, z + 0.25, -Infinity, 20.8)),
    // Overhead: the tower above the seats, the stand over its passages, the back overhang
    boxSolid(b, TOWER.x0, STAND_BACK, TOWER.z0, TOWER.z1, STAND_TOP, TOWER.top),
    ...PASSAGES.map(([z0, z1]) => boxSolid(b, STAND_X, STAND_BACK, z0, z1, SOFFIT, STAND_TOP)),
    ringSolid(b, lip, BACK_TOP, STAND_TOP),
  ];
}

function standPassages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Loker Track Stadium, ${name}`, from, to, 0, kind);
  return [
    ...PASSAGES.map(([z0, z1], i) => go(`passage ${i + 1} under the stand`, [STAND_X - 1.2, (z0 + z1) / 2], [STAND_BACK + 2.2, (z0 + z1) / 2])),
    go('front wall', [STAND_X - 1.2, -272], [STAND_X + 1.2, -272], 'blocked'),
    ...STORAGE_DOORS.map((z, i) => go(`storage door ${i + 1}`, [STAND_BACK + 1.2, z], [STAND_BACK - 1.2, z], 'blocked')),
    go('doors of the low rooms', [53.26, -358.59], [55.01, -357.43], 'blocked'),
  ];
}

function buildStands({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  seating(b);
  passageWalls(b);
  backWall(b);
  ends(b);
  cornerBuilding(b);
  lowRooms(b);
  towerAndBanner(b);
  // Light poles where the LiDAR sees them (about 20.6 m)
  for (const [x, z] of POLES) {
    b.cylinder('steel', x, z, 0.25, 0, 19.4, { sides: 8 });
    b.box('steel', x - 1.4, x + 1.4, 19.2, 20.8, z - 0.35, z + 0.35, { bottom: true });
  }

  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const seats = [...BLOCKS.map(([z0, z1]) => rectangle(STAND_X, STAND_BACK, z0, z1)), [...curveLine('back'), ...curveLine('front').reverse()]].map(scene);
  const corner = scene(CORNER_RING), low = scene(LOW_RING), tower = scene(rectangle(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1));
  const towerFoot = scene(rectangle(STAND_BACK, TOWER.x1, TOWER.z0, TOWER.z1));
  const covered = PASSAGES.map(([z0, z1]) => ({ height: SOFFIT, ring: scene(rectangle(STAND_X, STAND_BACK, z0, z1)) }));
  const overhang = { height: BACK_TOP, ring: scene([[STAND_X + SECTION[3], EAST_END], ...curveLine('outer'), ...curveLine('back').reverse(), [STAND_BACK, EAST_END]]) };
  return {
    height: TOWER.top,
    collision: standCollision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the real tops; then the undersides
    roofs: [
      ...[...seats, corner, low, towerFoot].map((ring) => ({ height: 0.1, ring })),
      ...seats.map((ring) => ({ height: STAND_TOP, ring })),
      { height: CORNER.roof, ring: corner }, { height: LOW.roof, ring: low }, { height: TOWER.top, ring: tower },
      ...covered, overhang,
    ],
    ceilings: [...covered, overhang],
    passages: standPassages(b),
    minimap: [
      scene([[STAND_X, EAST_END], [STAND_BACK, EAST_END], [STAND_BACK, STRAIGHT_END], ...CORNER.line.slice(0, -1), ...LOW.line.slice(1), ...curveLine('front').slice(0, -1).reverse()]),
      towerFoot,
    ],
  };
}

function buildFootball({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const f = FIELD, line = 0.12, end = 10 * YARD;
  const strip = (layer, x0, x1, z0, z1) => b.flat(layer, rectangle(x0, x1, z0, z1), Y);
  // Sidelines and end lines
  strip('white', f.x0 - line, f.x1 + line, f.z0 - line, f.z0);
  strip('white', f.x0 - line, f.x1 + line, f.z1, f.z1 + line);
  strip('white', f.x0 - line, f.x0, f.z0, f.z1);
  strip('white', f.x1, f.x1 + line, f.z0, f.z1);
  // End zones (cardinal), goal lines, and a line every five yards
  strip('cardinal', f.x0, f.x0 + end - line / 2, f.z0, f.z1);
  strip('cardinal', f.x1 - end + line / 2, f.x1, f.z0, f.z1);
  for (let yard = 0; yard <= 100; yard += 5) {
    const x = f.x0 + end + yard * YARD;
    strip('white', x - line / 2, x + line / 2, f.z0, f.z1);
  }
  // USC in gold across each end zone, lying flat, read from midfield
  const letters = (xNear, xFar) => {
    const corner = (x, z) => b.corner([x, Y + 0.02, z]).slice(0, 3);
    const zA = f.z0 + 10, zB = f.z1 - 10;
    const flip = xFar > xNear;
    layers.signs.push({ text: 'USC', color: '#FFCC00', corners: flip ? [corner(xNear, zB), corner(xNear, zA), corner(xFar, zA), corner(xFar, zB)] : [corner(xNear, zA), corner(xNear, zB), corner(xFar, zB), corner(xFar, zA)] });
  };
  letters(f.x0 + end - 1.6, f.x0 + 1.6);
  letters(f.x1 - end + 1.6, f.x1 - 1.6);
  // Yellow goal posts on the end lines
  const middle = (f.z0 + f.z1) / 2, blocks = [];
  for (const [x, away] of [[f.x0 - 0.4, -1], [f.x1 + 0.4, 1]]) {
    b.cylinder('gold', x + away * 1.6, middle, 0.09, 0, 3.05, { sides: 6 });
    b.box('gold', Math.min(x, x + away * 1.6), Math.max(x, x + away * 1.6), 2.97, 3.13, middle - 0.08, middle + 0.08, { bottom: true });
    b.box('gold', x - 0.07, x + 0.07, 2.97, 3.13, middle - 2.82, middle + 2.82, { bottom: true });
    for (const z of [middle - 2.82, middle + 2.82]) b.box('gold', x - 0.06, x + 0.06, 3.05, 9.1, z - 0.06, z + 0.06);
    blocks.push(rectangle(x + away * 1.6 - 0.2, x + away * 1.6 + 0.2, middle - 0.2, middle + 0.2).map(([px, pz]) => b.toScene(px, pz)));
  }
  // USC's tree list predates the 2024 field: any tree it still shows on the playing surface is left out
  const surface = rectangle(f.x0 - 3, f.x1 + 3, f.z0 - 3, f.z1 + 3).map(([px, pz]) => b.toScene(px, pz));
  return { height: 9.1, collision: blocks, collisionHeight: 3, roofs: [{ height: 0.1, ring: surface }] };
}

export const ATHLETICS_BUILDINGS = { 'usc/LTS': buildStands, 'usc/CTF': buildColich, 'usc/RWS': buildRawlinson };
export const ATHLETICS_SITES = [
  { id: 'landmark/loker-track', name: 'Allyson Felix Field track', build: buildTrack },
  { id: 'landmark/football-practice-field', name: 'Football practice field markings', build: buildFootball },
];
