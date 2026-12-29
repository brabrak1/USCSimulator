// Parkside Arts and Humanities Residential College (USC code PRB): three
// four-storey brick wings under tiled hip roofs, flat-topped bays, a taller
// tower where two wings meet, a one-storey hall with a rounded end, and an
// arcade along the north front. Built from USC's footprint (which gives every
// pier and column), the LiDAR survey and four photographs (see LANDMARKS.md):
//   * measured by LiDAR: eaves 13.3 m, ridges 17.4 m, flat tops 14.4 m, the
//     low hall 3.7 m, the tower 18.1 m on average;
//   * from the photographs: the striped ground storey, the cream top storey on
//     the bays, the window shapes, the chimneys' places.
// Guesses:
//   * the tower's eave (17.2) and top (18.6), and its windows, about 1 m;
//   * the arcade's soffit (3.6), the hall's parapet (4.0), the chimneys' size;
//   * flat tops at 14.4 on the east wing's and north bays, which LiDAR blurs
//     into the slopes; they follow the cornices in the photographs;
//   * the south faces, unseen, repeat the same windows, the tower's too;
//   * west of the wing only the strip over the arcade is four storeys high;
//   * the passage through the north wing is open, and the tower's ground
//     floor is closed. No photograph shows either clearly;
//   * how the flat tops run back into the hip roofs, and gravel on them.
// Left out: the timber pergola in the garden, a possible patio cover west of
// the hall, and the doors, whose looks are not known. Everything is at y = 0.
import { facadeRowFor } from '../facades.js';
import { addFacadeWalls } from '../walls.js';
import { Builder, circle, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';

// Local x runs along the arcade wing, to the east-southeast; the arcade faces -z
const PLACE = { x: -435.16, z: 191.81, angle: -0.4957 };

// Heights
const SOFFIT = 3.6; // underside of the arcade and the passage
const STRIPED = 2.7, GROUND = 4.2; // tops of the striped wall and of the whole ground storey
const CREAM = 10.2; // where the bays' and the tower's cream upper part starts
const EAVE = 13.3, RIDGE = 17.4, FLAT = 14.4;
const TOWER_EAVE = 17.2, TOWER_TOP = 18.6;
const HALL_ROOF = 3.7, HALL_TOP = 4.0;
const FASCIA = 0.25; // edge board of the eaves; part of the rise from eave to ridge
const OVERHANG = 0.5, TOWER_OVERHANG = 0.6;

// The blocks. top: of the walls; ridge: of the hip roof, where there is one;
// out: which way a bay stands out from the wing behind it.
const block = (x0, x1, z0, z1, top, more = {}) => ({ x0, x1, z0, z1, top, ...more });
const WING_GROUND = [block(-8.45, -2.0, 0, 14.13, SOFFIT), block(0, 47.0, 0, 14.13, SOFFIT)]; // either side of the passage
const WING = block(-8.45, 47.0, 0, 14.13, EAVE, { ridge: RIDGE, along: 'x' });
const STRIP = block(-14.41, 47.0, -3.14, 0, FLAT); // the upper floors over the arcade
const LINK = block(56.5, 61.3, -2.61, 5.0, FLAT);
const EAST = block(61.3, 75.4, -51.09, 6.4, EAVE, { ridge: RIDGE, along: 'z' });
const NORTHEAST = block(68.83, 98.73, -52.91, -38.66, EAVE, { ridge: RIDGE, along: 'x' });
const BAYS = [
  block(29.32, 39.57, 14.13, 17.16, FLAT, { out: [0, 1] }),
  block(58.6, 61.3, -49.0, -38.64, FLAT, { out: [-1, 0] }),
  block(58.6, 61.3, -34.36, -23.98, FLAT, { out: [-1, 0] }),
  block(58.4, 61.3, -19.58, -9.18, FLAT, { out: [-1, 0] }),
  block(75.4, 78.43, -34.29, -23.97, FLAT, { out: [1, 0] }),
  block(75.4, 78.32, -19.56, -9.19, FLAT, { out: [1, 0] }),
  block(75.4, 78.2, -4.82, 4.2, FLAT, { out: [1, 0] }),
  block(71.25, 81.72, -55.81, -52.91, FLAT, { out: [0, -1] }),
  block(85.96, 96.24, -55.81, -52.91, FLAT, { out: [0, -1] }),
  block(98.73, 102.18, -52.83, -43.14, FLAT, { out: [1, 0] }),
];
const SOUTH_BLOCK = block(85.7, 98.73, -38.66, -31.07, FLAT, { out: [0, 1] }); // of the northeast wing
const SOUTH_STEP = block(92.17, 98.73, -31.07, -29.71, FLAT); // its small step further south
const TOWER_BODY = block(47.0, 56.5, 0, 16.96, TOWER_TOP);
const TOWER_BAY = block(50.89, 56.54, -5.17, 0, TOWER_TOP);
const TOWER_OVERHANG_BLOCK = block(47.0, 50.89, -3.14, 0, TOWER_TOP); // upper floors only
const TOWER = [TOWER_BODY, TOWER_BAY, TOWER_OVERHANG_BLOCK];

const STANDING = [LINK, EAST, NORTHEAST, ...BAYS, SOUTH_BLOCK, SOUTH_STEP]; // the same outline from the ground up
const ON_GROUND = [...WING_GROUND, ...STANDING, TOWER_BODY, TOWER_BAY];
const UPPER = [WING, STRIP, ...STANDING];
const HIPPED = [WING, EAST, NORTHEAST];

// Open ground under the building
const ARCADE = block(-14.41, 50.89, -3.14, 0, SOFFIT);
const PASSAGE = block(-2.0, 0, 0, 14.13, SOFFIT);
const COVERED = [ARCADE, PASSAGE];

// The low hall's walls, outside on the right, from the north wing round to it
// again. The first stretch is the arcade's back wall.
const HALL = [
  [-8.45, 0], [-14.41, 0], [-29.7, 0], [-32.52, 0.61], [-34.68, 2.01], [-36.11, 4.19],
  [-36.85, 6.72], [-36.85, 14.13], [-8.45, 14.13],
];
const HALL_BOX = block(-36.85, -8.45, 0, 14.13, HALL_TOP); // for finding the walls it covers
const PARAPET = 0.3; // thickness: a guess

// The arcade's supports, from USC's footprint
const PIERS_X = [[-14.41, -11.37], [-7.11, -4.07], [-0.03, 3.02], [7.28, 10.32], [14.58, 17.62], [21.89, 24.93], [29.2, 32.24], [36.5, 39.54]];
const PIERS = PIERS_X.map(([x0, x1]) => block(x0, x1, -3.14, -2.43, SOFFIT));
const COLUMN_RADIUS = 0.3;
const COLUMNS = [[-9.37, -2.81], [-2.3, -2.81], [5.29, -2.84], [12.53, -2.83], [19.75, -2.79], [26.95, -2.8], [34.44, -2.83], [43.55, -2.95], [47.84, -3.02]];

// Stonework
const LEDGE = { y: 4.0, out: 0.1 };
const CORNICE = { height: 0.5, out: 0.4 };
// How far a flat top runs back over the slope behind it before the tiles rise
// past it (they reach 14.4 about 1.2 m in from the wall)
const RUN_BACK = 1.3;
const NECK = 0.3; // closes the few centimeters under it, next to the wall

// Tower windows (positions estimated, about 1 m). x: their centers
const ARCHED = { arch: 'round', depth: 0.25, reveal: 'limestone', fill: 'glassLight', barLayer: 'darkFrame', barWidth: 0.03 };
const TOWER_WINDOWS = [
  { z: -3.14, x: [47.95, 48.95, 49.95], opening: { ...ARCHED, w: 0.75, y: 10.9, h: 5.0, bars: { across: 2, up: 4 } } },
  { z: -5.17, x: [52.5, 53.7, 54.9], opening: { ...ARCHED, w: 0.8, y: 14.6, h: 1.2, bars: { across: 2, up: 1 } } },
  // The south face is unseen: the north face's tall windows again, in its middle (a guess)
  { z: 16.96, x: [50.65, 51.75, 52.85], opening: { ...ARCHED, w: 0.75, y: 10.9, h: 5.0, bars: { across: 2, up: 4 } } },
];

const CHIMNEY = { half: 0.75, y0: 16.8, y1: 18.4 }; // starts below the tiles; the size is a guess
const CHIMNEYS = [[26.3, 7.1], [68.35, -8.7], [68.35, -38.9]];

// Walls painted by the facade shader
const BRICK = '#AC5A43', STONE = '#E0D2B6', CREAM_WALL = '#E2D6BE';
const STRIPES = { material: 'striped', wall: BRICK, trim: STONE, stripes: [0.9, 0.58], style: 'sash', floor: 2.7, bay: 3.2, win: [1.5, 1.6], sill: 0.9, panes: [2, 1], base: 0, cornice: 0, lintel: 0 };
const SASHES = { preset: 'revival', wall: BRICK, style: 'sash', floor: 3.0, bay: 3.2, win: [1.4, 1.6], sill: 0.85, panes: [1, 2], base: 0, cornice: 0.5, groundHeight: 0 };
const facadeRows = () => ({
  ground: facadeRowFor('usc/PRB ground', STRIPES),
  plainGround: facadeRowFor('usc/PRB plain ground', { ...STRIPES, style: 'none' }), // piers and tower
  upper: facadeRowFor('usc/PRB upper', SASHES),
  bay: facadeRowFor('usc/PRB bay', { ...SASHES, cornice: 0 }),
  bayTop: facadeRowFor('usc/PRB bay top', { ...SASHES, material: 'stucco', wall: CREAM_WALL }),
  tower: facadeRowFor('usc/PRB tower', { ...SASHES, style: 'none', cornice: 0 }),
});

// Unit direction of a wall, left to right as seen from outside; the outside is [-dz, dx]
function direction(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { length, dx: (to[0] - from[0]) / length, dz: (to[1] - from[1]) / length };
}

// The four sides of a block, cut wherever another block starts or stops
// covering them. Returns [{ from, to, by }]; by = the block just outside, or
// null where the side is free.
const PROBE = 0.05;
function stretches(rect, others) {
  const { x0, x1, z0, z1 } = rect;
  const corners = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  return corners.flatMap((from, i) => {
    const { length, dx, dz } = direction(from, corners[(i + 1) % 4]);
    const px = from[0] - dz * PROBE, pz = from[1] + dx * PROBE; // just outside
    const spans = [];
    for (const o of others) {
      if (o === rect || (dx ? pz <= o.z0 || pz >= o.z1 : px <= o.x0 || px >= o.x1)) continue;
      const ends = dx ? [(o.x0 - from[0]) * dx, (o.x1 - from[0]) * dx] : [(o.z0 - from[1]) * dz, (o.z1 - from[1]) * dz];
      spans.push({ by: o, s0: Math.min(...ends), s1: Math.max(...ends) });
    }
    const stops = [0, length, ...spans.flatMap((s) => [s.s0, s.s1])].filter((s) => s >= 0 && s <= length).sort((p, q) => p - q);
    const runs = [];
    for (let k = 1; k < stops.length; k++) {
      const s0 = stops[k - 1], s1 = stops[k], middle = (s0 + s1) / 2;
      if (s1 - s0 < 0.01) continue;
      const by = spans.find((s) => s.s0 < middle && middle < s.s1)?.by ?? null;
      const last = runs.at(-1);
      if (last && last.by === by) last.s1 = s1;
      else runs.push({ by, s0, s1 });
    }
    const at = (s) => [from[0] + dx * s, from[1] + dz * s];
    return runs.map((r) => ({ by: r.by, from: at(r.s0), to: at(r.s1) }));
  });
}

// One wall painted by the facade shader. addFacadeWalls wants a closed ring to
// tell the outside by, so the wall gets a third point behind it; only the
// first edge is drawn.
function painted(b, row, from, to, y0, y1) {
  const { dx, dz } = direction(from, to);
  const ring = [from, to, [(from[0] + to[0]) / 2 + dz, (from[1] + to[1]) / 2 - dx]];
  addFacadeWalls(b.layers.facade, ring.map((p) => b.toScene(...p)), false, y1, row, b.index, y0, '100');
}

// The plain stone above the stripes, and the ledge that ends the ground
// storey. The ledge runs on past both ends, round the corners.
function stoneCourse(b, from, to, y0) {
  wall(b, 'limestone', from, to, y0, GROUND);
  const { dx, dz } = direction(from, to), e = LEDGE.out;
  const p = [from[0] - dx * e, from[1] - dz * e], q = [to[0] + (dx - dz) * e, to[1] + (dz + dx) * e];
  b.box('limestone', Math.min(p[0], q[0]), Math.max(p[0], q[0]), LEDGE.y, GROUND, Math.min(p[1], q[1]), Math.max(p[1], q[1]), { bottom: true });
}

function groundStorey(b, rows) {
  for (const rect of ON_GROUND) {
    const row = TOWER.includes(rect) ? rows.plainGround : rows.ground;
    for (const { from, to, by } of stretches(rect, [...ON_GROUND, HALL_BOX, ...COVERED])) {
      if (by && !COVERED.includes(by)) continue; // against another block
      painted(b, row, from, to, 0, STRIPED);
      if (by) wall(b, 'limestone', from, to, STRIPED, SOFFIT); // under a soffit
      else stoneCourse(b, from, to, STRIPED);
    }
  }
}

function arcade(b, rows) {
  for (const pier of PIERS) {
    for (const { from, to } of stretches(pier, [])) {
      painted(b, rows.plainGround, from, to, 0, STRIPED);
      wall(b, 'limestone', from, to, STRIPED, SOFFIT);
    }
  }
  // Capped, because the last two columns stand a little proud of the beam
  for (const [x, z] of COLUMNS) b.cylinder('limestone', x, z, COLUMN_RADIUS, 0, SOFFIT, { sides: 12 });
  for (const { x0, x1, z0, z1 } of COVERED) b.flat('limestone', rectangle(x0, x1, z0, z1), SOFFIT, -1);
  // The beam: along the front, round the west end, and behind it over the hall
  stoneCourse(b, [ARCADE.x1, ARCADE.z0], [ARCADE.x0, ARCADE.z0], SOFFIT);
  stoneCourse(b, [ARCADE.x0, ARCADE.z0], [ARCADE.x0, 0], SOFFIT);
  stoneCourse(b, [ARCADE.x0, 0], [WING.x0, 0], SOFFIT);
  stoneCourse(b, [WING.x0, 0], [WING.x0, WING.z1], SOFFIT); // the wing's end, over the hall
  stoneCourse(b, [PASSAGE.x0, PASSAGE.z1], [PASSAGE.x1, PASSAGE.z1], SOFFIT); // over the passage's south end
}

function lowHall(b, rows) {
  const last = HALL.length - 1;
  const outs = HALL.slice(0, last).map((from, i) => { const { dx, dz } = direction(from, HALL[i + 1]); return [-dz, dx]; });
  // The parapet's inside edge, mitered at the corners
  const inner = HALL.map(([x, z], i) => {
    const p = outs[Math.max(0, i - 1)], q = outs[Math.min(last - 1, i)];
    const k = PARAPET / (1 + p[0] * q[0] + p[1] * q[1]);
    return [x - (p[0] + q[0]) * k, z - (p[1] + q[1]) * k];
  });
  for (let i = 0; i < last; i++) {
    const from = HALL[i], to = HALL[i + 1], a = inner[i], c = inner[i + 1], out = outs[i];
    painted(b, rows.ground, from, to, 0, STRIPED);
    wall(b, 'limestone', from, to, STRIPED, i === 0 ? SOFFIT : HALL_TOP);
    b.quad('limestone', [a[0], HALL_ROOF, a[1]], [c[0], HALL_ROOF, c[1]], [c[0], HALL_TOP, c[1]], [a[0], HALL_TOP, a[1]], [-out[0], 0, -out[1]]);
    b.quad('limestone', [from[0], HALL_TOP, from[1]], [to[0], HALL_TOP, to[1]], [c[0], HALL_TOP, c[1]], [a[0], HALL_TOP, a[1]], [0, 1, 0]);
  }
  b.flat('gravel', HALL, HALL_ROOF);
}

function upperFloors(b, rows) {
  for (const rect of UPPER) {
    for (const { from, to, by } of stretches(rect, [...UPPER, ...TOWER])) {
      if (by) continue;
      if (BAYS.includes(rect)) {
        painted(b, rows.bay, from, to, GROUND, CREAM);
        painted(b, rows.bayTop, from, to, CREAM, FLAT);
      } else {
        painted(b, rows.upper, from, to, GROUND, rect.top);
      }
    }
  }
}

// A flat top's slab: cream edges all round, gravel on top
const slab = (b, x0, x1, z0, z1, skip = '') => b.box('limestone', x0, x1, FLAT - CORNICE.height, FLAT, z0, z1, { skip, bottom: true, topLayer: 'gravel' });

// The flat top of a bay: its cornice on three sides, running back into the hip
// roof behind on the fourth
function flatTop(b, { x0, x1, z0, z1, out: [ox, oz] }) {
  const c = CORNICE.out;
  slab(b, x0 - (ox > 0 ? RUN_BACK : c), x1 + (ox < 0 ? RUN_BACK : c), z0 - (oz > 0 ? RUN_BACK : c), z1 + (oz < 0 ? RUN_BACK : c));
  const nx = ox > 0 ? [x0 - NECK, x0] : ox < 0 ? [x1, x1 + NECK] : [x0, x1];
  const nz = oz > 0 ? [z0 - NECK, z0] : oz < 0 ? [z1, z1 + NECK] : [z0, z1];
  b.box('limestone', ...nx, EAVE + 0.1, FLAT - CORNICE.height, ...nz, { skip: 'top' });
}

function flatTops(b) {
  const c = CORNICE.out;
  for (const bay of [...BAYS, SOUTH_BLOCK]) flatTop(b, bay);
  slab(b, SOUTH_STEP.x0 - c, SOUTH_STEP.x1 + c, SOUTH_BLOCK.z1 + c, SOUTH_STEP.z1 + c, 'back');
  // Over the arcade: the front and the west end, then the short back over the
  // hall, then the part that runs back into the north wing's roof
  slab(b, STRIP.x0 - c, STRIP.x1, STRIP.z0 - c, 0, 'front');
  slab(b, STRIP.x0 - c, WING.x0, 0, c, 'back right');
  b.box('limestone', WING.x0, WING.x1, EAVE, FLAT, 0, RUN_BACK, { skip: 'back right', topLayer: 'gravel' });
  // The link has no cornice of its own; it runs back into the east wing's roof
  b.flat('gravel', rectangle(LINK.x0, LINK.x1, LINK.z0, LINK.z1), FLAT);
  b.box('limestone', LINK.x1, LINK.x1 + RUN_BACK, EAVE, FLAT, LINK.z0, LINK.z1, { skip: 'left', topLayer: 'gravel' });
}

function hipRoofs(b) {
  for (const { x0, x1, z0, z1, along } of HIPPED) {
    b.hipRoof(x0, x1, z0, z1, EAVE, RIDGE - EAVE - FASCIA, { overhang: OVERHANG, ridge: along, soffit: 'limestone', fascia: FASCIA });
  }
  const { half, y0, y1 } = CHIMNEY;
  for (const [x, z] of CHIMNEYS) b.box('brick', x - half, x + half, y0, y1, z - half, z + half);
}

function towerWalls(b, rows) {
  for (const rect of TOWER) {
    for (const { from, to, by } of stretches(rect, [...TOWER, ...UPPER])) {
      if (TOWER.includes(by)) continue;
      if (by) { // over a lower roof
        wall(b, 'limestone', from, to, by.top, TOWER_EAVE);
        continue;
      }
      painted(b, rows.tower, from, to, GROUND, CREAM);
      const openings = TOWER_WINDOWS.filter((w) => w.z === from[1] && w.z === to[1]).flatMap((w) => w.x.map((x) => ({ ...w.opening, at: Math.abs(from[0] - x) })));
      wall(b, 'limestone', from, to, CREAM, TOWER_EAVE, openings);
    }
  }
}

// One hip roof over the tower, and a smaller one of the same slope over its
// front bay. The small one ends exactly where it meets the big one.
function towerRoof(b) {
  const o = TOWER_OVERHANG, rise = TOWER_TOP - TOWER_EAVE - FASCIA;
  b.hipRoof(TOWER_BODY.x0, TOWER_BODY.x1, STRIP.z0, TOWER_BODY.z1, TOWER_EAVE, rise, { overhang: o, ridge: 'z', soffit: 'limestone', fascia: FASCIA });
  const pitch = rise / ((TOWER_BODY.x1 - TOWER_BODY.x0) / 2 + o);
  // Its east edge lies in line with the big roof's, so their east slopes are one plane
  const x0 = TOWER_BAY.x0 - o, x1 = TOWER_BODY.x1 + o, z0 = TOWER_BAY.z0 - o, z1 = STRIP.z0 - o;
  b.box('limestone', x0, x1, TOWER_EAVE, TOWER_EAVE + FASCIA, z0, z1, { skip: 'top front', bottom: true });
  const half = (x1 - x0) / 2, x = (x0 + x1) / 2, y = TOWER_EAVE + FASCIA, top = y + half * pitch;
  const slope = Math.hypot(half, top - y);
  const front = [x, top, z0 + half], back = [x, top, z1 + half];
  b.tri('roof', [x1, y, z0, x1, 0], [x0, y, z0, x0, 0], [...front, x, slope], [0, 1, -1]);
  b.quad('roof', [x0, y, z0, z0, 0], [x0, y, z1, z1, 0], [...back, back[2], slope], [...front, front[2], slope], [-1, 1, 0]);
  b.quad('roof', [x1, y, z1, z1, 0], [x1, y, z0, z0, 0], [...front, front[2], slope], [...back, back[2], slope], [1, 1, 0]);
}

// The whole plan with the arcade, for the map: the ground-level solids leave the arcade out
const PLAN = [
  ...HALL.slice(1, -1).reverse(), // from the hall's southwest corner to the arcade
  [-14.41, -3.14], [50.89, -3.14], [50.89, -5.17], [56.54, -5.17], [56.54, -2.61], [61.3, -2.61],
  [61.3, -9.18], [58.4, -9.18], [58.4, -19.58], [61.3, -19.58], [61.3, -23.98], [58.6, -23.98], [58.6, -34.36],
  [61.3, -34.36], [61.3, -38.64], [58.6, -38.64], [58.6, -49.0], [61.3, -49.0], [61.3, -51.09], [68.83, -51.09],
  [68.83, -52.91], [71.25, -52.91], [71.25, -55.81], [81.72, -55.81], [81.72, -52.91], [85.96, -52.91],
  [85.96, -55.81], [96.24, -55.81], [96.24, -52.91], [98.73, -52.91], [98.73, -52.83], [102.18, -52.83],
  [102.18, -43.14], [98.73, -43.14], [98.73, -29.71], [92.17, -29.71], [92.17, -31.07], [85.7, -31.07],
  [85.7, -38.66], [75.4, -38.66], [75.4, -34.29], [78.43, -34.29], [78.43, -23.97], [75.4, -23.97],
  [75.4, -19.56], [78.32, -19.56], [78.32, -9.19], [75.4, -9.19], [75.4, -4.82], [78.2, -4.82], [78.2, 4.2],
  [75.4, 4.2], [75.4, 6.4], [61.3, 6.4], [61.3, 5.0], [56.5, 5.0], [56.5, 16.96], [47.0, 16.96], [47.0, 14.13],
  [39.57, 14.13], [39.57, 17.16], [29.32, 17.16], [29.32, 14.13],
];

const passages = (b) => [
  passage(b, 'Parkside arcade, west end', [-16, -1.2], [-12, -1.2]),
  passage(b, 'Parkside arcade, east end by the tower', [49.5, -4.5], [49.5, -1.2]),
  passage(b, 'Parkside arcade, gap opposite the passage', [-3.33, -4.5], [-3.33, -1.2]),
  passage(b, 'Parkside arcade, middle gap', [18.53, -4.5], [18.53, -1.2]),
  passage(b, 'Parkside passage, from the arcade', [-1, -1.2], [-1, 7]),
  passage(b, 'Parkside passage, to the south side', [-1, 7], [-1, 15.5]),
  passage(b, 'Parkside tower, ground floor', [49.9, -1.2], [49.9, 1.2], 0, 'blocked'),
];

export function buildParksideResidential({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  const rows = facadeRows();
  groundStorey(b, rows);
  arcade(b, rows);
  lowHall(b, rows);
  upperFloors(b, rows);
  flatTops(b);
  hipRoofs(b);
  towerWalls(b, rows);
  towerRoof(b);

  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const ringOf = ({ x0, x1, z0, z1 }) => scene(rectangle(x0, x1, z0, z1));
  const topOf = (rect) => rect.ridge ?? rect.top;
  return {
    height: TOWER_TOP,
    collision: [
      ringSolid(b, HALL, -Infinity, HALL_TOP),
      ...WING_GROUND.map((g) => box(g, -Infinity, SOFFIT)),
      ...[...STANDING, TOWER_BODY, TOWER_BAY].map((s) => box(s, -Infinity, topOf(s))),
      ...PIERS.map((p) => box(p, -Infinity, SOFFIT)),
      ...COLUMNS.map(([x, z]) => ringSolid(b, circle(x, z, COLUMN_RADIUS, 12), -Infinity, SOFFIT)),
      ...[WING, STRIP, TOWER_OVERHANG_BLOCK].map((s) => box(s, SOFFIT, topOf(s))), // over the arcade and the passage
    ],
    ceilings: COVERED.map((c) => ({ ring: ringOf(c), height: SOFFIT })),
    roofs: [
      // The soffits count as roofs too: a tree recorded under them is left out, not squeezed in
      ...COVERED.map((c) => ({ height: SOFFIT, ring: ringOf(c) })),
      { height: HALL_TOP, ring: scene(HALL) },
      ...[...UPPER, ...TOWER].map((s) => ({ height: topOf(s), ring: ringOf(s) })),
    ],
    passages: passages(b),
    minimap: [scene(PLAN)],
  };
}
