// Bing Theatre (USC code BIT): a windowless brick auditorium with two round
// piers at the front, a plain cream stage tower behind it, a low rounded annex
// on either side and a low glazed lobby between the piers. Built from USC's
// footprint and entrance points, LiDAR roof heights and five street
// photographs (see LANDMARKS.md).
// Measured: the plan, the tower (22.5 m), the annexes (7.8 and 7.5 m), the
// lobby roof (5.2 m), the slope of the auditorium's roof, the doors' places.
// Read from photographs: the coping (12.2 m) and the cream band (5.6-6.25 m),
// both good to about 0.7 m because the real ground rises toward the front and
// here it is flat; the overhangs over the corner recesses and their curve; the
// plaster joints; the south annex's door; the number 3500.
// Guesses:
//   * the lobby front except its north end: glass, bars, doors, end panels;
//   * every door but the south annex's: only the places are known;
//   * the parapet's thickness, the flat tops of tower, annexes and lobby;
//   * all colors (by eye).
// Adjusted: the north half of the auditorium mirrors the south (5 cm off the
// footprint at most); curves run smoothly through the footprint's corners.
// All doors are shut. Left out: the front ramp, steps, rails, planters and
// lamps, the tower's ladder cage and the plaque.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'salvatoriBrick', PLASTER = 'castStone', CREAM = 'limestone', JOINT = 'birnkrantPanel';
const GLASS = 'glassLight', BAR = 'darkFrame', FLAT = 'gravel';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const TOWER_TOP = 22.5, SOUTH_TOP = 7.8, NORTH_TOP = 7.5;
const COPING = 11.5, TOP = 12.2; // the auditorium's coping
const BAND = 5.6, BAND_TOP = 6.25; // the band; also the overhangs' underside and the lobby's fascia
const LOBBY_ROOF = 5.2, GLASS_TOP = 3.6;
const PROUD = 0.02, RIM = 0.3; // how far band and coping stand out; the parapets' thickness

// The auditorium's roof falls from the stage toward the front, then lies level over the piers
const ROOF_LOW = 10.2, ROOF_HIGH = 11.8;
const roofY = (z) => ROOF_LOW + (ROOF_HIGH - ROOF_LOW) * Math.max(0, (SET_BACK - z) / (SET_BACK - STAGE));

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Lines are
// walked with the outside on the right hand: south side, front, north side.
const MIDDLE = 156.06; // the plan mirrors about this x
const STAGE = -155.5, SET_BACK = -128; // the tower's front; the brick wall over the lobby
const TOWER = { x0: 140.89, x1: 171.23, z0: -167.45, z1: STAGE };

const mirror = ([x, z]) => [2 * MIDDLE - x, z];
const flip = (points) => points.map(mirror).reverse();

// A smooth curve from p to q that passes through m halfway
function through(p, m, q, steps = 8) {
  const c = [0, 1].map((k) => 2 * m[k] - (p[k] + q[k]) / 2);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return [0, 1].map((k) => (1 - t) * (1 - t) * p[k] + 2 * t * (1 - t) * c[k] + t * t * q[k]);
  });
}

const S0 = [144.3, STAGE], S1 = [144.3, -147.79]; // the wall behind the south annex
const CORNER = [140.86, -133.86], INNER = [144.42, -132.94]; // the overhang's sharp corner; the recess's inner corner
const PIER = through([143.09, -126.9], [143.27, -126.08], [143.87, -125.58]); // the round corner of the south pier
const SWEEP = through(CORNER, [142.54, -130.49], PIER[0]); // the overhang's hollow outer edge
const FRONT = [147.86, -124.45], BACK = [149.2, SET_BACK]; // where the pier meets the lobby, and its return

const SIDE = [S0, S1, ...SWEEP, ...PIER.slice(1), FRONT]; // above the band
const GROUND = [S1, CORNER, INNER, ...PIER, FRONT]; // below it
const UPPER = [...SIDE, BACK, mirror(BACK), ...flip(SIDE)];
const HALF_LOBBY = [FRONT, [150.5, -124.1], [153.3, -123.9]];
const LOBBY = [...HALF_LOBBY, [MIDDLE, -123.85], ...flip(HALF_LOBBY)];
const BAND_LINE = [...SIDE.slice(1), ...LOBBY.slice(1, -1), ...flip(SIDE).slice(0, -1)];
const OVERHANG = [CORNER, INNER, ...[...SWEEP].reverse().slice(0, -1)];

// The corner next to the tower is a cut corner in the footprint and round in the photographs
const SOUTH_ANNEX = [
  [TOWER.x0, -158.43], ...through([138.92, -158.4], [138.4, -158.26], [138.2, -157.87]),
  [137.99, -153.73], [138.01, -152.21], ...through([139.64, -146.61], [140.49, -146.2], [141.51, -146.41]),
  [142.4, -148.27], S1,
];
const NORTH_ANNEX = [
  mirror(S1), [169.71, -148.21], ...through([170.66, -146.31], [171.61, -146.12], [172.45, -146.52]),
  [174.11, -152.12], ...through([174.12, -157.12], [173.915, -157.98], [173.3, -158.29]), [TOWER.x1, -158.37],
];

// The solid plans, side by side and never overlapping
const RINGS = {
  tower: rectangle(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1),
  auditorium: [S0, ...GROUND, BACK, mirror(BACK), ...flip(GROUND), mirror(S0)],
  lobby: [...LOBBY, mirror(BACK), BACK],
  south: [...SOUTH_ANNEX, S0, [TOWER.x0, STAGE]],
  north: [...NORTH_ANNEX, [TOWER.x1, STAGE], mirror(S0)],
};
const OVERHANGS = [OVERHANG, flip(OVERHANG)];

// ---------- lines ----------
// A line's points with the distance walked so far: [x, z, s]
function trace(points) {
  let s = 0;
  return points.map(([x, z], i) => {
    if (i) s += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    return [x, z, s];
  });
}
const lengthOf = (line) => line[line.length - 1][2];

// The stretch of a line between two distances
function cut(line, s0, s1) {
  const at = (s) => {
    const found = line.findIndex((p) => p[2] >= s), i = found < 0 ? line.length - 1 : Math.max(found, 1);
    const p = line[i - 1], q = line[i], t = (s - p[2]) / (q[2] - p[2]);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, s];
  };
  return [at(s0), ...line.filter((p) => p[2] > s0 + 1e-6 && p[2] < s1 - 1e-6), at(s1)];
}

// The distance along a line of its point nearest to (x, z)
function nearest(line, x, z) {
  let best = Infinity, found = 0;
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], l = q[2] - p[2], dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
    const s = Math.min(l, Math.max(0, (x - p[0]) * dx + (z - p[1]) * dz));
    const d = Math.hypot(p[0] + dx * s - x, p[1] + dz * s - z);
    if (d < best) { best = d; found = p[2] + s; }
  }
  return found;
}

// An open line moved in by d (out, if d is negative), its corners kept sharp
function inset(points, d) {
  const last = points.length - 1;
  const out = (i) => {
    const p = points[i], q = points[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  };
  return points.map(([x, z], i) => {
    const a = out(Math.max(i - 1, 0)), c = out(Math.min(i, last - 1));
    const k = d / (1 + a[0] * c[0] + a[1] * c[1]);
    return [x - (a[0] + c[0]) * k, z - (a[1] + c[1]) * k];
  });
}

// ---------- drawing ----------
// An upright sheet along part of a line. The brick courses run on round every
// bend. out: how far it stands before the line; side -1 looks inward.
function sheet(b, layer, line, s0, s1, y0, y1, out = 0, side = 1) {
  const points = cut(line, s0, s1);
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i], l = q[2] - p[2];
    const n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    const at = ([x, z, s], y) => [x + n[0] * out, y, z + n[1] * out, s, y];
    b.quad(layer, at(p, y0), at(q, y0), at(q, y1), at(p, y1), [n[0] * side, 0, n[1] * side]);
  }
}
const whole = (b, layer, line, y0, y1, side = 1) => sheet(b, layer, line, 0, lengthOf(line), y0, y1, 0, side);

// A level strip between two lines of as many points
function ledge(b, layer, one, other, y, up = 1) {
  const p = ([x, z]) => [x, y, z];
  for (let i = 1; i < one.length; i++) b.quad(layer, p(one[i - 1]), p(one[i]), p(other[i]), p(other[i - 1]), [0, up, 0]);
}

function auditorium(b) {
  for (const points of [GROUND, flip(GROUND)]) whole(b, BRICK, trace(points), START, BAND);

  // Above the band, the annexes or the lobby's roof, up to the coping
  const upper = trace(UPPER), n = upper.length - 1, front = SIDE.length - 1;
  const stops = [0, 1, front, n - front, n - 1, n].map((i) => upper[i][2]);
  [SOUTH_TOP, BAND_TOP, LOBBY_ROOF, BAND_TOP, NORTH_TOP].forEach((foot, i) => sheet(b, BRICK, upper, stops[i], stops[i + 1], foot, COPING));

  // Coping and parapet; its ends stop against the tower
  const outer = inset(UPPER, -PROUD), inner = trace(inset(UPPER, RIM));
  whole(b, CREAM, trace(outer), COPING, TOP);
  ledge(b, CREAM, UPPER, outer, COPING, -1);
  ledge(b, CREAM, inner, outer, TOP);
  for (let i = 1; i < inner.length; i++) {
    const p = inner[i - 1], q = inner[i];
    sheet(b, CREAM, inner, p[2], q[2], Math.min(roofY(p[1]), roofY(q[1])), TOP, 0, -1);
  }

  // The band, carried across the lobby as its fascia; its ends stop against the annexes
  const face = inset(BAND_LINE, -PROUD);
  whole(b, CREAM, trace(face), BAND, BAND_TOP);
  ledge(b, CREAM, BAND_LINE, face, BAND, -1);
  ledge(b, CREAM, BAND_LINE, face, BAND_TOP);
  for (const ring of OVERHANGS) b.flat(CREAM, ring, BAND, -1);

  // The sunken roof, each half in a sloping and a level part
  const back = inner[SIDE.length]; // the parapet's inner corner behind BACK
  const half = [...inner.slice(0, SIDE.length + 1), [MIDDLE, back[1]], [MIDDLE, STAGE]];
  for (const ring of [half, half.map(mirror)]) for (const way of [-1, 1]) roofPart(b, clip(ring, SET_BACK, way));
}

// The part of a ring before (way -1) or beyond (way 1) a line of equal z
function clip(ring, z, way) {
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length], a = (p[1] - z) * way, c = (q[1] - z) * way, kept = a >= 0 ? [p] : [];
    if (a * c < 0) kept.push([p[0] + ((q[0] - p[0]) * a) / (a - c), z]);
    return kept;
  });
}
function roofPart(b, ring) {
  const p = (i) => [ring[i][0], roofY(ring[i][1]), ring[i][1]];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), [])) b.tri(FLAT, p(i), p(j), p(k), [0, 1, 0]);
}

// The lobby. Only its north end is in a photograph: a cream panel, then dark glass.
const PANEL = 1.0, SETBACK = 0.12, BAR_AT = -0.09, HALF_BAR = 0.03; // end panels; the glass and the bars behind the wall's face
const LIGHT = 1.4; // the bars are about this far apart
const LOBBY_DOORS = [150.5, 161.8], DOOR_W = 1.8, DOOR_H = 2.2;

function lobby(b) {
  const line = trace(LOBBY), end = lengthOf(line), g0 = PANEL, g1 = end - PANEL;
  sheet(b, CREAM, line, 0, g0, START, GLASS_TOP);
  sheet(b, CREAM, line, g1, end, START, GLASS_TOP);
  whole(b, CREAM, line, GLASS_TOP, BAND);
  sheet(b, GLASS, line, g0, g1, START, GLASS_TOP, -SETBACK);

  // The recess's head and sides
  const face = cut(line, g0, g1), deep = inset(face, SETBACK), last = face.length - 1;
  ledge(b, CREAM, face, deep, GLASS_TOP, -1);
  for (const [i, next] of [[0, 1], [last, last - 1]]) {
    const at = ([x, z], y) => [x, y, z];
    b.quad(CREAM, at(face[i], START), at(deep[i], START), at(deep[i], GLASS_TOP), at(face[i], GLASS_TOP), [face[next][0] - face[i][0], 0, face[next][1] - face[i][1]]);
  }

  const bar = (s0, s1, y0, y1) => sheet(b, BAR, line, s0, s1, y0, y1, BAR_AT);
  const post = (s, top = GLASS_TOP) => bar(s - HALF_BAR, s + HALF_BAR, START, top);
  bar(g0, g1, START, 0.1);
  bar(g0, g1, GLASS_TOP - 0.06, GLASS_TOP);
  const doors = LOBBY_DOORS.map((x) => nearest(line, x, -124.1));
  for (const s of doors) {
    const s0 = s - DOOR_W / 2, s1 = s + DOOR_W / 2;
    post(s0); post(s1); post(s, DOOR_H);
    bar(s0, s1, DOOR_H, DOOR_H + 0.06);
    bar(s0, s1, 1.0, 1.05); // push bars
  }
  const from = doors[0] + DOOR_W / 2, to = doors[1] - DOOR_W / 2, lights = Math.round((to - from) / LIGHT);
  for (let i = 1; i < lights; i++) post(from + ((to - from) * i) / lights);

  // The roof behind the fascia, and the fascia's top and back
  const inner = inset(LOBBY, RIM);
  b.flat(FLAT, RINGS.lobby, LOBBY_ROOF);
  ledge(b, CREAM, LOBBY, inner, BAND_TOP);
  whole(b, CREAM, trace(inner), LOBBY_ROOF, BAND_TOP, -1);
}

// ---------- plaster ----------
const JOINT_STEP = 2.4, JOINT_WIDTH = 0.02, JOINT_PROUD = 0.01;
const levelJoint = (b, line, s0, s1, y) => sheet(b, JOINT, line, s0, s1, y - JOINT_WIDTH / 2, y + JOINT_WIDTH / 2, JOINT_PROUD);

// A shut door, flush and in the wall's own color: only its outline shows
const GAP = 0.03;
function plainDoor(b, line, { x, z, w, h }) {
  const s = nearest(line, x, z), s0 = s - w / 2, s1 = s + w / 2;
  sheet(b, JOINT, line, s0, s0 + GAP, START, h, JOINT_PROUD);
  sheet(b, JOINT, line, s1 - GAP, s1, START, h, JOINT_PROUD);
  sheet(b, JOINT, line, s0 + GAP, s1 - GAP, h - GAP, h, JOINT_PROUD);
}
const SOUTH_DOORS = [
  { x: 138.0, z: -153.9, w: 1.1, h: 2.05 }, // seen in a photograph, 0.9 m from its surveyed point
  { x: 143.35, z: -148.04, w: 1.0, h: 2.1 },
];
const NORTH_DOORS = [{ x: 168.75, z: -147.97, w: 1.0, h: 2.1 }, { x: 174.12, z: -152.7, w: 1.0, h: 2.1 }];
const TOWER_DOORS = [{ x: 156.07, z: TOWER.z0, w: 1.0, h: 2.1 }, { x: 148.5, z: TOWER.z0, w: 1.0, h: 2.1 }];

function annex(b, points, ring, top, doors) {
  const line = trace(points), end = lengthOf(line);
  whole(b, PLASTER, line, START, top);
  b.flat(FLAT, ring, top);
  for (let y = JOINT_STEP; y < top; y += JOINT_STEP) levelJoint(b, line, 0, end, y);
  for (let s = JOINT_STEP / 2; s < end - 0.5; s += JOINT_STEP) { // upright joints stop above a door
    const over = doors.some((d) => Math.abs(nearest(line, d.x, d.z) - s) < d.w / 2 + 0.1);
    sheet(b, JOINT, line, s - JOINT_WIDTH / 2, s + JOINT_WIDTH / 2, over ? JOINT_STEP : START, top, JOINT_PROUD);
  }
  for (const d of doors) plainDoor(b, line, d);
}

function tower(b) {
  const { x0, x1, z0, z1 } = TOWER;
  // North, west and south walls; below the annexes' tops only the part between them
  const around = trace([[x1, z1], [x1, z0], [x0, z0], [x0, z1]]), end = lengthOf(around);
  const n = nearest(around, x1, -158.37), s = nearest(around, x0, -158.43);
  sheet(b, PLASTER, around, n, s, START, SOUTH_TOP);
  sheet(b, PLASTER, around, 0, n, NORTH_TOP, SOUTH_TOP);
  whole(b, PLASTER, around, SOUTH_TOP, TOWER_TOP);
  // The front, above the annexes and the auditorium's roof
  const front = trace([[x0, z1], [x1, z1]]), a0 = S0[0] - x0, a1 = mirror(S0)[0] - x0, wide = x1 - x0;
  sheet(b, PLASTER, front, 0, a0, SOUTH_TOP, TOWER_TOP);
  sheet(b, PLASTER, front, a0, a1, ROOF_HIGH - 0.1, TOWER_TOP);
  sheet(b, PLASTER, front, a1, wide, NORTH_TOP, TOWER_TOP);
  b.flat(FLAT, RINGS.tower, TOWER_TOP);

  for (let y = JOINT_STEP; y < TOWER_TOP; y += JOINT_STEP) {
    if (y < SOUTH_TOP) { levelJoint(b, around, n, s, y); continue; }
    levelJoint(b, around, 0, end, y);
    if (y > TOP) levelJoint(b, front, 0, wide, y);
    else for (const [from, to] of [[0, a0], [a1, wide]]) levelJoint(b, front, from, to, y);
  }
  for (const d of TOWER_DOORS) plainDoor(b, around, d);
  // Capitals fill half of a sign's height: 0.25 m figures. Stretched to the
  // sign's width, which is the width four figures of that height need.
  b.sign('3500', [169.895, z0], [169.105, z0], 3.95, 4.45, '#0E0C0B', true, 'sans');
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Bing Theatre, ${name}`, from, to, 0, kind);
  const recess = [[139.5, -129.5], [142.6, -131.0]], gap = [[141.0, -143.0], [142.5, -147.0]];
  return [
    go('south corner recess', ...recess),
    go('north corner recess', ...recess.map(mirror)),
    go('gap beside the south annex', ...gap),
    go('gap beside the north annex', ...gap.map(mirror)),
    ...LOBBY_DOORS.map((x, i) => go(`lobby, ${i ? 'north' : 'south'} doors`, [x, -122.9], [x, -125.3], 'blocked')),
    go('south wall', [141.12, -140.31], [143.55, -139.71], 'blocked'),
    go('tower, west wall', [152.0, -168.6], [152.0, -166.2], 'blocked'),
  ];
}

export function buildBingTheatre({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  tower(b);
  annex(b, SOUTH_ANNEX, RINGS.south, SOUTH_TOP, SOUTH_DOORS);
  annex(b, NORTH_ANNEX, RINGS.north, NORTH_TOP, NORTH_DOORS);
  auditorium(b);
  lobby(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const tops = { tower: TOWER_TOP, auditorium: TOP, lobby: BAND_TOP, south: SOUTH_TOP, north: NORTH_TOP };
  const masses = Object.entries(RINGS).map(([name, points]) => ({ points, ring: scene(points), height: tops[name] }));
  const overhead = OVERHANGS.map(scene), covered = overhead.map((ring) => ({ height: BAND, ring }));
  return {
    height: TOWER_TOP,
    collision: [
      ...masses.map(({ points, height }) => ringSolid(b, points, -Infinity, height)),
      ...OVERHANGS.map((points) => ringSolid(b, points, BAND, TOP)), // overhead only
    ],
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      ...masses.map(({ ring }) => ({ height: 0.1, ring })),
      ...masses.map(({ ring, height }) => ({ height, ring })),
      ...overhead.map((ring) => ({ height: TOP, ring })),
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [...masses.map(({ ring }) => ring), ...overhead],
  };
}
