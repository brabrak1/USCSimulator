// Booth Ferris Rehearsal Hall (USC code BMH): a six-sided windowless brick hall
// whose pale roof floats over an open gap between six leaning corner piers, and
// west of it a low brick wing folded round a court, joined to the hall by a
// covered walk. Built from USC's footprint and entrance points, LiDAR heights
// and seven street photographs (see LANDMARKS.md).
// Measured: both outlines, the doors' places, the hall's roof edge (LiDAR 8.5 m)
// and the wing's roof (LiDAR 3.7 m).
// Read from photographs, about 0.3 m: brick top, coping, gap, fascia, pier tips,
// the wing's parapet, the canopy's heights and its first four posts.
// Guesses:
//   * the setback of the wall in the roof gap (1.2 m), how far the fascia stands
//     out (0.3 m), the piers' lean, and where along their depth they are widest;
//   * the fifth post, worked out from the others' 6.2 m spacing;
//   * the canopy round the wing's south and west arms (part B) and its two posts;
//   * the canopy covering the wing's door alcoves;
//   * every door's size, the look of the wing's doors, the notice cases' size;
//   * which of the wing's corners are toothed, and all colors.
// Everything stands at y = 0 and all doors are shut. Left out: the steps up to
// the northwest doors, the utility door 2140, the lettering over the south door,
// soffit lights, fences, bins, chairs and planting.
import { Builder } from './kit.js';
import { wall } from './kit-walls.js';
import { ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'vivianBrick', PALE = 'limestone', SHADE = 'castStone', GLASS = 'glassLight';
const GROUND = -0.02; // walls start 2 cm down

// ---------- the hall's plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const CENTER = [246.92, -54.32];
const FACES = [ // the six brick faces, in the footprint's order
  [[257.66, -59.24], [257.63, -49.28]], // N
  [[256.57, -47.45], [247.92, -42.52]], // NE
  [[245.82, -42.53], [237.22, -47.57]], // SE
  [[236.18, -49.4], [236.21, -59.37]], // S
  [[237.27, -61.19], [245.91, -66.11]], // SW
  [[248.01, -66.11], [256.61, -61.07]], // NW
];
const NOTCHES = [[256.57, -48.67], [246.88, -43.14], [237.22, -48.79], [237.27, -59.96], [246.96, -65.51], [256.62, -59.85]]; // the corner after each face
const HALL = FACES.flatMap((face, i) => [...face, NOTCHES[i]]);
const [NORTH, , , SOUTH, SOUTHWEST, NORTHWEST] = FACES.map(([p, q]) => [q, p]); // turned so the outside is on the right

const HALL_Y = { brick: 5.65, coping: 6.0, soffit: 7.1, fascia: 8.55, peak: 8.95, tip: 9.8 };
const across = (apothem) => apothem / Math.cos(Math.PI / 6); // center to face -> center to corner
const ROOF_R = across(10.7 + 0.3), RIM_R = across(10.6), SETBACK_R = across(10.7 - 1.2);

// ---------- the piers ----------
// Kites on the line from the center through each corner. r: distance from the
// center; w: half width
const PIER = {
  inner: 11.2, nose: 0.15,
  foot: { nose: 12.6, side: 11.6, w: 0.4 },
  head: { nose: 13.1, side: 11.75, w: 0.7 },
  tip: { nose: 12.9, side: 11.7, w: 0.1 },
};
const CORNERS = FACES.map((_, i) => (30 + 60 * i) * (Math.PI / 180)); // in the same order as NOTCHES
const polar = (angle, r, w = 0) => [CENTER[0] + Math.cos(angle) * r - Math.sin(angle) * w, CENTER[1] + Math.sin(angle) * r + Math.cos(angle) * w];
const hexagon = (r) => CORNERS.map((angle) => polar(angle, r));
const pierFront = (angle, { nose, side, w }) => [polar(angle, side, -w), polar(angle, nose, -PIER.nose), polar(angle, nose, PIER.nose), polar(angle, side, w)];
// What blocks walking: along each brick face and out round the piers, leaving no slot beside them
const HALL_SOLID = FACES.flatMap((face, i) => [...face, ...pierFront(CORNERS[i], PIER.foot)]);

// ---------- the wing's plan ----------
const WING = [
  [213.47, -43.18], [210.13, -45.14], [210.13, -46.0], [208.96, -46.68], [208.23, -46.25], [205.92, -47.59], [205.92, -48.45], [204.76, -49.13],
  [204.02, -48.71], [201.73, -50.05], [201.73, -52.72], [202.47, -53.15], [202.47, -54.49], [201.73, -54.92], [201.75, -57.59], [202.49, -58.01],
  [202.5, -59.36], [201.75, -59.8], [201.77, -63.98], [202.56, -64.43], [202.57, -65.34], [209.37, -69.22], [211.67, -67.86], [211.66, -65.08],
  // the court side, with its door alcoves
  [206.39, -62.07], [206.35, -59.95], [204.71, -59.0], [206.35, -58.05], [206.34, -54.47], [204.62, -53.48], [206.15, -52.58], [206.14, -50.68],
  [207.97, -51.75], [210.25, -50.4], [210.26, -48.51], [211.9, -49.44], [214.29, -48.06], [217.68, -50.0], [219.33, -49.05], [219.32, -50.95],
  [222.7, -52.86], [224.34, -51.91], [224.33, -53.81], [229.04, -56.49],
  // the end toward the hall, and back along the outer side
  [231.35, -55.13], [231.33, -52.46], [229.03, -51.15], [228.22, -51.61], [227.11, -50.97], [227.11, -50.07], [224.8, -48.73], [224.01, -49.2],
  [222.9, -48.56], [222.89, -47.64], [220.59, -46.32], [219.8, -46.79], [218.68, -46.16], [218.68, -45.24], [215.05, -43.17], [214.26, -43.62],
];
const TOOTHED = [0, 4, 8, 9, 13, 17, 20, 21, 44, 45, 49, 53, 57].map((i) => [WING[i + 1], WING[i]]); // the outer panels
const WING_Y = { roof: 3.7, brick: 4.6, top: 4.8 }, PARAPET = 0.3;

// ---------- the covered walk ----------
const WALK_Y = { soffit: 3.2, top: 3.8 };
const BEND = [214.48, -52.69], WEST_BEND = [210.45, -55.02], WEST_STOP = [210.45, -64.39];
const NORTH_TIP = [240.85, -67.86], NORTH_STOP = [242.9, -64.39], EAST_STOP = [236.2, -50.9], EAST_TIP = [231.34, -53.7];
const walkA = (corner) => [EAST_STOP, EAST_TIP, WING[44], ...WING.slice(36, 44).reverse(), BEND, NORTH_TIP, NORTH_STOP, ...corner];
const [S_FACE, SW_FACE] = [FACES[3][1], FACES[4][0]];
const WALK_A = walkA([SW_FACE, NOTCHES[3], S_FACE]); // drawn into the notch, the pier passing through it
const WALK_A_SOLID = walkA([SW_FACE, ...pierFront(CORNERS[3], PIER.foot).reverse(), S_FACE]);
const WALK_B = [WING[36], BEND, WEST_BEND, WEST_STOP, ...WING.slice(24, 36)];
const WALK_EDGES = [[EAST_TIP, EAST_STOP], [NORTH_STOP, NORTH_TIP], [NORTH_TIP, BEND], [BEND, WEST_BEND], [WEST_BEND, WEST_STOP]];
const ALONG_A = [0.8668, -0.4986], ALONG_B = [0, 1]; // the way each row of posts runs
const POSTS = [
  ...[[235.6, -64.5], [230.2, -61.4], [224.8, -58.3], [219.4, -55.2], [214.2, -52.2]].map((at) => ({ at, along: ALONG_A })),
  ...[[210.15, -54.84], [210.15, -59.5]].map((at) => ({ at, along: ALONG_B })), // a guess
];
const POST = { foot: 0.225, head: 0.31, solid: 0.3, groove: 0.025 }; // half widths

// ---------- doors: USC's entrance points. They must not move ----------
const DOORS = [
  { at: [236.2, -52.9], w: 1.8, h: 2.3, pair: true }, // 256
  { at: [236.2, -58.3], w: 1.0, h: 2.3 }, // 2139
  { at: [241.6, -63.65], w: 1.8, h: 2.4, pair: true, glazed: true }, // 142
  { at: [253.8, -62.7], w: 1.8, h: 2.3, pair: true }, // 259
  { at: [249.1, -65.5], w: 1.0, h: 2.3 }, // 2141
  // The wing: 136, 137, 361, 138, 139, 584, 2142, 140, 141
  ...[[211.67, -66.47], [205.5, -59.5], [205.5, -54.0], [206.1, -51.6], [210.25, -49.5], [211.1, -49.0], [218.5, -49.5], [219.3, -50.0], [224.3, -52.9]]
    .map((at) => ({ at, w: 0.9, h: 2.2 })),
];

// ---------- helpers ----------
const sides = (ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]]);
const outsideRight = (ring) => [...ring].reverse(); // USC's rings run with the outside on the left

// A ring (outside on the right) moved into the building by d, corners mitred
function offset(ring, d) {
  const inward = ([p, q]) => {
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  const normals = sides(ring).map(inward);
  return ring.map(([x, z], i) => {
    const m = normals.at(i - 1), n = normals[i], k = d / (1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * k, z + (m[1] + n[1]) * k];
  });
}

// How far a point lies along a wall, and how far off it
function along([from, to], [x, z]) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const dx = x - from[0], dz = z - from[1];
  return { s: dx * d[0] + dz * d[1], off: Math.abs(dx * d[1] - dz * d[0]), length };
}

// The doors standing on one wall, as openings for wall()
const doorsOn = (side) => DOORS.flatMap(({ at, w, h, pair, glazed }) => {
  const { s, off, length } = along(side, at);
  if (off > 0.15 || s < w / 2 || s > length - w / 2) return [];
  return [{
    at: s, y: 0, w, h, depth: 0.1, fill: glazed ? GLASS : 'charcoal', reveal: PALE,
    ...(pair ? { bars: { across: 2, up: glazed ? 2 : 1 }, barLayer: glazed ? 'darkFrame' : SHADE, barWidth: glazed ? 0.05 : 0.012 } : {}),
  }];
});

// A level strip between two rings with the same corners
const strip = (b, layer, outer, inner, y, up) => {
  const back = sides(inner);
  sides(outer).forEach(([p, q], i) => {
    const [r, s] = back[i];
    b.quad(layer, [p[0], y, p[1]], [q[0], y, q[1]], [s[0], y, s[1]], [r[0], y, r[1]], [0, up, 0]);
  });
};

// A block on the face of a wall, s0 to s1 along it, standing `out` proud.
// back: also close it behind, where it reaches past the wall's end
function board(b, layer, [from, to], s0, s1, y0, y1, out, { back = false } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length], n = [-d[1], d[0]];
  const at = (s, y, t) => [from[0] + d[0] * s + n[0] * t, y, from[1] + d[1] * s + n[1] * t];
  b.quad(layer, at(s0, y0, out), at(s1, y0, out), at(s1, y1, out), at(s0, y1, out), [n[0], 0, n[1]]);
  b.quad(layer, at(s0, y0, 0), at(s0, y0, out), at(s0, y1, out), at(s0, y1, 0), [-d[0], 0, -d[1]]);
  b.quad(layer, at(s1, y0, 0), at(s1, y0, out), at(s1, y1, out), at(s1, y1, 0), [d[0], 0, d[1]]);
  b.quad(layer, at(s0, y1, 0), at(s1, y1, 0), at(s1, y1, out), at(s0, y1, out), [0, 1, 0]);
  b.quad(layer, at(s0, y0, 0), at(s1, y0, 0), at(s1, y0, out), at(s0, y0, out), [0, -1, 0]);
  if (back) b.quad(layer, at(s0, y0, 0), at(s1, y0, 0), at(s1, y1, 0), at(s0, y1, 0), [-n[0], 0, -n[1]]);
}

// Bricks standing out at both ends of a wall; its two ends take turns in
// height, so that two toothed walls lock together where they meet
const TOOTH = { high: 0.12, step: 0.25, out: 0.08, past: 0.06, wide: 0.2 };
function teeth(b, side, top, bottom = 0) {
  const { length } = along(side, side[0]);
  for (const [s0, s1, start] of [[-TOOTH.past, TOOTH.wide, 0.1], [length - TOOTH.wide, length + TOOTH.past, 0.225]]) {
    for (let y = start; y + TOOTH.high < top; y += TOOTH.step) if (y > bottom) board(b, BRICK, side, s0, s1, y, y + TOOTH.high, TOOTH.out, { back: true });
  }
}

// ---------- the hall ----------
const PLINTH = 0.3, COPING_LIP = 0.03;
function hall(b) {
  const line = outsideRight(HALL), y = HALL_Y;
  for (const side of sides(line)) wall(b, BRICK, ...side, GROUND, y.brick, doorsOn(side));
  for (const [p, q] of FACES) {
    const side = [q, p], raised = side[0] === NORTH[0] || side[0] === NORTHWEST[0];
    teeth(b, side, y.brick, raised ? PLINTH : 0);
  }
  // The pale plinth on the north and northwest faces, broken at the doors
  for (const side of [NORTH, NORTHWEST]) {
    let start = 0;
    const doors = doorsOn(side).sort((p, q) => p.at - q.at);
    for (const [s0, s1] of [...doors.map((o) => [o.at - o.w / 2, o.at + o.w / 2]), [along(side, side[0]).length, 0]]) {
      board(b, PALE, side, start, s0, GROUND, PLINTH, 0.03);
      start = s1;
    }
  }

  // Coping, the ledge behind it, and the wall set back in the gap
  const lip = offset(line, -COPING_LIP);
  b.prism(PALE, lip, y.brick, y.coping);
  strip(b, PALE, lip, line, y.brick, -1);
  b.prism(SHADE, hexagon(SETBACK_R), y.coping - 0.02, y.soffit, { cap: false });

  // The floating roof: soffit, fascia, a flat rim, and six low slopes meeting in the middle
  const edge = hexagon(ROOF_R), rim = hexagon(RIM_R);
  b.flat(SHADE, edge, y.soffit, -1);
  b.prism(PALE, edge, y.soffit, y.fascia, { cap: false });
  strip(b, PALE, edge, rim, y.fascia, 1);
  b.pyramid('offWhite', rim, y.fascia, [CENTER[0], y.peak, CENTER[1]]);

  CORNERS.forEach((angle) => pier(b, angle));

  // On the south face: a plaque right of the double door, two vents over the canopy
  const main = along(SOUTH, DOORS[0].at).s;
  board(b, 'bronze', SOUTH, main + 1.55, main + 2.15, 1.3, 2.4, 0.04);
  for (const s of [main - 1.1, main + 1.1]) board(b, 'charcoal', SOUTH, s - 0.35, s + 0.35, 4.35, 4.6, 0.02);
  // On the southwest face: a notice case each side of the glazed door
  const glazed = along(SOUTHWEST, DOORS[2].at).s;
  for (const s of [glazed - 2.2, glazed + 2.2]) {
    board(b, PALE, SOUTHWEST, s - 0.65, s + 0.65, 1.0, 2.1, 0.06);
    board(b, GLASS, SOUTHWEST, s - 0.57, s + 0.57, 1.08, 2.02, 0.075);
  }
}

// A pier flaring up to the soffit, then a fin that narrows to its tip. The
// fascia runs into the fin's sides, and the fin's back end is under the roof.
function pier(b, angle) {
  const level = (points, y) => points.map(([x, z]) => [x, y, z]);
  const inner = polar(angle, PIER.inner), foot = pierFront(angle, PIER.foot), head = pierFront(angle, PIER.head);
  b.loft(PALE, level([...foot, inner], GROUND), level([...head, inner], HALL_Y.soffit));

  const [sideA, noseA, noseB, sideB] = level(head, HALL_Y.soffit);
  const { nose, side, w } = PIER.tip, high = (r, k, y) => { const [x, z] = polar(angle, r, k); return [x, y, z]; };
  const [tipA, tipB] = [-w, w].map((k) => high(nose, k, HALL_Y.tip)), [backA, backB] = [-w, w].map((k) => high(side, k, HALL_Y.fascia));
  b.quad(PALE, noseA, noseB, tipB, tipA, [Math.cos(angle), 0, Math.sin(angle)]);
  b.quad(PALE, tipA, tipB, backB, backA, [0, 1, 0]);
  for (const [turn, s, n, t, k] of [[-1, sideA, noseA, tipA, backA], [1, sideB, noseB, tipB, backB]]) {
    const out = [-Math.sin(angle) * turn, 0, Math.cos(angle) * turn];
    b.tri(PALE, n, s, t, out);
    b.tri(PALE, s, k, t, out);
  }
}

// ---------- the wing ----------
function wing(b) {
  const line = outsideRight(WING), y = WING_Y, lip = offset(line, -0.04), inner = offset(line, PARAPET);
  for (const side of sides(line)) wall(b, BRICK, ...side, GROUND, y.brick, doorsOn(side));
  for (const side of TOOTHED) teeth(b, side, y.brick);
  // Coping, the parapet's back, and the roof behind it
  b.prism(PALE, lip, y.brick, y.top, { cap: false });
  strip(b, PALE, lip, line, y.brick, -1);
  strip(b, PALE, lip, inner, y.top, 1);
  for (const [p, q] of sides(inner)) {
    wall(b, BRICK, q, p, y.roof, y.brick);
    wall(b, PALE, q, p, y.brick, y.top);
  }
  b.flat('gravel', inner, y.roof);
}

// ---------- the covered walk ----------
function coveredWalk(b) {
  for (const ring of [WALK_A, WALK_B]) {
    b.flat(SHADE, ring, WALK_Y.soffit, -1);
    b.flat(PALE, ring, WALK_Y.top, 1);
  }
  for (const [from, to] of WALK_EDGES) wall(b, PALE, from, to, WALK_Y.soffit, WALK_Y.top);
  for (const post of POSTS) {
    const at = (a, c, y) => { const [x, z] = postPoint(post, a, c); return [x, y, z]; };
    const square = (h, y) => [at(-h, h, y), at(h, h, y), at(h, -h, y), at(-h, -h, y)];
    b.loft(PALE, square(POST.foot, GROUND), square(POST.head, WALK_Y.soffit));
    b.quad(PALE, ...square(POST.head, WALK_Y.soffit), [0, 1, 0]);
    // One groove down the front and the back, drawn as a darker line
    for (const turn of [-1, 1]) {
      const g = POST.groove, low = (POST.foot + 0.012) * turn, up = (POST.head + 0.012) * turn;
      b.quad('darkStone', at(-g, low, GROUND), at(g, low, GROUND), at(g, up, WALK_Y.soffit), at(-g, up, WALK_Y.soffit), [-post.along[1] * turn, 0, post.along[0] * turn]);
    }
  }
}
// A point a meters along a post's row and c meters across it, from its middle
const postPoint = ({ at: [x, z], along: d }, a, c) => [x + d[0] * a - d[1] * c, z + d[1] * a + d[0] * c];

// ---------- walking ----------
function collision(b) {
  const h = POST.solid;
  return [
    ringSolid(b, HALL_SOLID, -Infinity, HALL_Y.soffit),
    ringSolid(b, hexagon(ROOF_R), HALL_Y.soffit, HALL_Y.fascia),
    ringSolid(b, WING, -Infinity, WING_Y.top),
    ...[WALK_A_SOLID, WALK_B].map((ring) => ringSolid(b, ring, WALK_Y.soffit, WALK_Y.top)), // overhead only
    ...POSTS.map((post) => ringSolid(b, [[-h, h], [h, h], [h, -h], [-h, -h]].map(([a, c]) => postPoint(post, a, c)), -Infinity, WALK_Y.soffit)),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Booth Ferris, ${name}`, from, to, 0, kind);
  return [
    go('between hall and wing', [233.8, -50.5], [233.8, -58]),
    go('covered walk, along the wing', [227, -57.5], [216.5, -51.6]),
    go('covered walk, between two posts', [227.5, -61.2], [227.5, -57.5]),
    go('covered walk, west arm', [208.2, -61], [208.2, -55]),
    go('court door alcove', [223, -55], [223.75, -53]),
    go('south double door', [234.6, -52.9], [237.8, -52.9], 'blocked'),
    go('outer wall of the wing', [211.2, -43.1], [212.4, -45.2], 'blocked'),
  ];
}

export function buildBoothFerris({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  hall(b);
  wing(b);
  coveredWalk(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const main = scene(HALL), low = scene(WING);
  const covered = [WALK_A_SOLID, WALK_B].map((ring) => ({ height: WALK_Y.soffit, ring: scene(ring) }));
  return {
    height: HALL_Y.tip,
    collision: collision(b),
    // First the ground plans, so no surveyed tree stands inside; then the real roofs; then the covered walk. The court stays open
    roofs: [
      { height: 0.1, ring: main }, { height: 0.1, ring: low },
      { height: HALL_Y.peak, ring: main }, { height: WING_Y.top, ring: low },
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [main, low],
  };
}
