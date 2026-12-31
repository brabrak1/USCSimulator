// The outdoor spaces of the Ronald Tutor Campus Center: the courtyard between
// the Campus Center, Sample Hall, and the Student Union. Built from the four
// photographs in "Additional Source Imagery/TCC images" (see LANDMARKS.md).
//   * The grand stair climbs northward along the Campus Center's front, in
//     two flights with a landing, to a terrace level with the arcade. Its
//     plaza side is a stone wall with a sloping top.
//   * Under the terrace, an arched niche in that wall holds the Brunkow
//     Fountain (the pool and water are in fountains.js).
//   * The entrance porch near the south end: a stone lintel carrying the
//     building's name on striped piers.
//   * Dark stone paving divided into large squares by pale bands; stepped
//     stone seating and a hedge planter along the Student Union; lamp posts;
//     bollards across the north edge.
// Lengths along the building come from USC's footprints (the fountain's
// outline fixes where the niche is). Heights and the exact step count are
// estimates. Tables and umbrellas are in furniture.js.
import { rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';

export const TUTOR_PLACE = { x: -73.58, z: 32.69, angle: 1.0857 };

const FRONT = -5.8; // the Campus Center's plaza wall
const EDGE = -1.0; // plaza face of the stair wall (the fountain's back is at -1.1)
const WALL = 0.4;
const TERRACE = 4.2; // level of the arcade
const STAIR = { foot: 0, steps: 13, run: 0.4, landing: 2.2 }; // two flights of 13 steps
const TERRACE_END = 27.6; // the north block
const NICHE = 19.1; // middle of the fountain's outline
export const TUTOR_PLAZA = { south: -13.4, north: 42, west: FRONT, east: 23, turn: TUTOR_PLACE.angle };

const flightLength = STAIR.steps * STAIR.run;
const landing0 = STAIR.foot + flightLength, landing1 = landing0 + STAIR.landing, top = landing1 + flightLength;

// A stretch of the stair's plaza-side wall whose top follows the steps
function slopedWall(b, x0, h0, x1, h1) {
  const rail = 1.0;
  b.quad('stone', [x0, 0, EDGE, x0, 0], [x1, 0, EDGE, x1, 0], [x1, h1 + rail, EDGE, x1, h1 + rail], [x0, h0 + rail, EDGE, x0, h0 + rail], [0, 0, 1]);
  b.quad('stone', [x1, h1, EDGE - WALL, x1, h1], [x0, h0, EDGE - WALL, x0, h0], [x0, h0 + rail, EDGE - WALL, x0, h0 + rail], [x1, h1 + rail, EDGE - WALL, x1, h1 + rail], [0, 0, -1]);
  b.quad('limestone', [x0, h0 + rail, EDGE], [x1, h1 + rail, EDGE], [x1, h1 + rail, EDGE - WALL], [x0, h0 + rail, EDGE - WALL], [0, 1, 0]);
  // Metal handrail above the wall
  b.quad('darkFrame', [x0, h0 + rail + 0.22, EDGE - 0.2], [x1, h1 + rail + 0.22, EDGE - 0.2], [x1, h1 + rail + 0.3, EDGE - 0.2], [x0, h0 + rail + 0.3, EDGE - 0.2], [0, 0, 1]);
}

function stair(b) {
  const rise = TERRACE / (STAIR.steps * 2);
  for (const [start, base] of [[STAIR.foot, 0], [landing1, STAIR.steps * rise]]) {
    for (let i = 0; i < STAIR.steps; i++) {
      b.box('limestone', start + i * STAIR.run, start + (i + 1) * STAIR.run, 0, base + (i + 1) * rise, FRONT, EDGE - WALL, { skip: 'back front right' });
    }
  }
  b.box('limestone', landing0, landing1, 0, TERRACE / 2, FRONT, EDGE - WALL, { skip: 'back front left right' });
  slopedWall(b, STAIR.foot, 0, landing0, TERRACE / 2);
  slopedWall(b, landing0, TERRACE / 2, landing1, TERRACE / 2);
  slopedWall(b, landing1, TERRACE / 2, top, TERRACE);
  b.box('limestone', STAIR.foot - 0.5, STAIR.foot, 0, 1.25, EDGE - WALL - 0.1, EDGE + 0.1); // the post at the foot

  // The terrace over the fountain: floor, wall with the niche, parapet, rail
  b.flat('paving', rectangle(top, TERRACE_END, FRONT, EDGE - WALL), TERRACE);
  wall(b, 'stone', [top, EDGE], [TERRACE_END, EDGE], 0, TERRACE + 1, [
    { at: NICHE - top, y: 0.5, w: 3.4, h: 3.2, arch: 'round', depth: 1.2, fill: 'travertine', reveal: 'limestone', frame: 0.3, frameLayer: 'limestone' },
  ]);
  wall(b, 'stone', [TERRACE_END, EDGE - WALL], [top, EDGE - WALL], TERRACE, TERRACE + 1);
  b.flat('limestone', rectangle(top, TERRACE_END, EDGE - WALL, EDGE), TERRACE + 1);
  b.box('limestone', top, TERRACE_END, TERRACE - 0.15, TERRACE + 0.1, EDGE, EDGE + 0.12, { skip: 'back', bottom: true }); // string course
  b.box('darkFrame', top, TERRACE_END, TERRACE + 1.22, TERRACE + 1.3, EDGE - 0.24, EDGE - 0.16, { bottom: true });
  // The stone bowl bracketed out of the wall above the niche (water falls from it into the pool)
  b.cylinder('limestone', NICHE, EDGE + 0.15, 0.3, 3.75, 4.15, { sides: 14, r1: 1.05 });
  // Inside the niche: a small basin on a pedestal
  b.cylinder('limestone', NICHE, EDGE - 0.55, 0.22, 0.5, 1.5, { sides: 8 });
  b.cylinder('limestone', NICHE, EDGE - 0.55, 0.25, 1.5, 1.75, { sides: 12, r1: 0.6 });
  // Walking: only the wall on the plaza side blocks, as high as it is drawn
  // (its top follows the steps, 1 m above them; the terrace's parapet is 1 m
  // above the terrace). The flights, the landing, and the terrace are walked
  // on (see stairSurfaces below). The post at the foot stands on its own.
  const stairLevel = (x) => (x <= landing0 ? (TERRACE / 2) * Math.max(0, x - STAIR.foot) / flightLength : x <= landing1 ? TERRACE / 2 : Math.min(TERRACE, TERRACE / 2 + (TERRACE / 2) * (x - landing1) / flightLength));
  const solids = [boxSolid(b, STAIR.foot - 0.5, STAIR.foot, EDGE - WALL - 0.1, EDGE + 0.1, -Infinity, 1.25)];
  for (let x = STAIR.foot; x < TERRACE_END - 1e-6; x += 1) {
    const x1 = Math.min(TERRACE_END, x + 1);
    solids.push(boxSolid(b, x, x1, EDGE - WALL, EDGE, -Infinity, Math.max(stairLevel(x), stairLevel(x1)) + 1.0));
  }
  return solids;
}

// Where a character can stand on the grand stair: two flights treated as
// slopes touching the front edge of every step, the landing between them, and
// the terrace. rings are in the plaza's own meters.
export const TUTOR_TERRACE = { level: TERRACE, from: top, to: TERRACE_END, front: FRONT, edge: EDGE - WALL };
export function stairSurfaces() {
  const z = [FRONT, EDGE - WALL], mid = (FRONT + EDGE - WALL) / 2, half = TERRACE / 2;
  const flight = (start, y0) => ({
    ring: rectangle(start - STAIR.run, start + flightLength, ...z),
    ramp: { from: [start - STAIR.run, mid], to: [start + flightLength - STAIR.run, mid], y0, y1: y0 + half },
  });
  return [
    flight(STAIR.foot, 0),
    { ring: rectangle(landing0, landing1, ...z), y: half },
    flight(landing1, half),
    { ring: rectangle(top, TERRACE_END, ...z), y: TERRACE },
  ];
}

// Brick pier striped with pale stone
function stripedPier(b, x, z, half, height) {
  b.box('sampleBrick', x - half, x + half, 0, height, z - half, z + half);
  for (let y = 0; y < height - 0.3; y += 1.2) b.box('limestone', x - half - 0.03, x + half + 0.03, y, y + 0.55, z - half - 0.03, z + half + 0.03);
  return rectangle(x - half, x + half, z - half, z + half);
}

function porch(b) {
  const x0 = -13.4, x1 = -5.6, out = FRONT + 1.7;
  const blocks = [x0 + 0.5, (x0 + x1) / 2, x1 - 0.5].map((x) => stripedPier(b, x, out - 0.5, 0.5, 3.5)).map((ring) => boxSolid(b, ring[0][0], ring[2][0], ring[0][1], ring[2][1], -Infinity, 5.3));
  b.box('limestone', x0, x1, 3.5, 5.3, FRONT, out, { skip: 'back', bottom: true });
  b.sign('RONALD TUTOR CAMPUS CENTER', [x0 + 0.5, out], [x1 - 0.5, out], 4.15, 4.6, '#4A4038');
  blocks.push(boxSolid(b, x0, x1, FRONT, out, 3.5, 5.3)); // the lintel overhead
  return blocks;
}

// Crossings to check: in under the porch between its piers, to the front wall
export function porchPassages(b) {
  const x0 = -13.4, x1 = -5.6, out = FRONT + 1.7, mid = (x0 + x1) / 2;
  return [[(x0 + 1 + mid - 0.5) / 2, 1], [(mid + 0.5 + x1 - 1) / 2, 2]].map(([x, n]) => passage(b, `Tutor entrance porch, between its piers ${n}`, [x, out + 1.2], [x, FRONT + 0.45]))
    .concat([x0 + 0.5, mid, x1 - 0.5].map((x, i) => ({ ...passage(b, `Tutor entrance porch pier ${i + 1}`, [x, out + 1.2], [x, out - 0.5], 0, 'pier'), c: b.toScene(x, out - 0.5) })));
}

// Paving: dark stone squares between pale bands
function paving(b) {
  const { south, north, west, east } = TUTOR_PLAZA;
  const band = 0.55, y = 0.03;
  const lines = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  const xs = lines(south, north, 12), zs = lines(west, east, 6);
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) b.flat('slatePaving', rectangle(xs[i] + band / 2, xs[i + 1] - band / 2, zs[j] + band / 2, zs[j + 1] - band / 2), y);
  }
  for (const x of xs) b.flat('paving', rectangle(x - band / 2, x + band / 2, west, east), y);
  for (let i = 0; i < xs.length - 1; i++) for (const z of zs) b.flat('paving', rectangle(xs[i] + band / 2, xs[i + 1] - band / 2, z - band / 2, z + band / 2), y);
}

// Along the Student Union: three broad stone steps to sit on, then a planter with a hedge
function unionEdge(b) {
  const { east } = TUTOR_PLAZA;
  const tiers = [];
  for (let i = 0; i < 3; i++) {
    b.box('limestone', -4, 17.6, 0, 0.42 * (i + 1), east - 2.8 + 0.93 * i, east, {});
    tiers.push(boxSolid(b, -4, 17.6, east - 2.8 + 0.93 * i, east, -Infinity, 0.42 * (i + 1))); // each tier as high as it is
  }
  b.box('limestone', 17.6, 24.8, 0, 0.95, east - 2.4, east);
  b.box('hedge', 17.9, 24.5, 0.95, 1.55, east - 2.1, east - 0.2);
  return [...tiers, boxSolid(b, 17.6, 24.8, east - 2.4, east, -Infinity, 1.55)];
}

function posts(b) {
  const blocks = [];
  // Lamp posts in a row down the plaza
  for (let x = -6; x <= 36; x += 7) {
    b.cylinder('darkFrame', x, 17.2, 0.16, 0, 0.9, { sides: 8, r1: 0.09 });
    b.cylinder('darkFrame', x, 17.2, 0.08, 0.9, 3.5, { sides: 6 });
    b.cylinder('white', x, 17.2, 0.16, 3.5, 4.0, { sides: 6, r1: 0.26 });
    b.pyramid('darkFrame', rectangle(x - 0.3, x + 0.3, 16.9, 17.5), 4.0, [x, 4.35, 17.2]);
    blocks.push(boxSolid(b, x - 0.2, x + 0.2, 17.0, 17.4, -Infinity, 4.35));
  }
  // Bollards across the north edge
  for (let z = 1.5; z <= 21.5; z += 2.5) {
    b.cylinder('black', TUTOR_PLAZA.north - 1, z, 0.2, 0, 0.75, { sides: 8, r1: 0.14 });
    b.cylinder('black', TUTOR_PLAZA.north - 1, z, 0.17, 0.75, 0.95, { sides: 8, r1: 0.05 });
    blocks.push(boxSolid(b, TUTOR_PLAZA.north - 1.2, TUTOR_PLAZA.north - 0.8, z - 0.2, z + 0.2, -Infinity, 0.95)); // low enough to jump
  }
  return blocks;
}

// Returns the solids (scene rings with heights, see kit-solids.js) of
// everything that blocks walking. The seating steps along the Student Union
// are for sitting on, not a stair: each tier is solid to its own top.
export function buildTutorPlaza(b) {
  paving(b);
  return [...stair(b), ...porch(b), ...unionEdge(b), ...posts(b)];
}
