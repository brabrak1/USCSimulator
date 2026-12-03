// Edward L. Doheny Jr. Memorial Library (USC code DML).
// Built from photographs of the west front (see LANDMARKS.md): a recessed
// center with a white stone entrance, two wings that step forward around a
// raised terrace, and the taller book-stack tower behind with green louvers.
// Measurements along the ground come from the USC footprint; heights are
// estimated from photos (22.8 m tower top matches OpenStreetMap's height).
import { Builder, rectangle } from './kit.js';
import { wall, banded, mirrorWall, row } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';

// Local (0, 0) is the middle of the front, level with the wing fronts
const PLACE = { x: 125.84, z: 27.34, angle: -2.0563 };

const HALF = 26.6; // half the width of the building
const WING = 16.2; // the wings run from here out to HALF
const RECESS = -14.3; // the center front is set back this far
const BACK = -75.3;
const COURT = { x: 11, front: -58.4, back: -70.5 }; // open courtyard near the back
const STEPS = { steps: 11, run: 0.36 }; // the entrance steps up to the terrace
const H = { terrace: 1.8, wing: 13.5, center: 16.5, shoulder: 20, tower: 22.8 };
const TOWER = { x: 8, shoulder: 11.5, front: -24, back: -50 };

// Stripes of stone and brick, bottom to top
const wingZones = [[0, 4.6, 'stone'], [4.6, 8.8, 'brick'], [8.8, 9.2, 'stone'], [9.2, 12.8, 'brick'], [12.8, H.wing, 'stone']];
const sideWindows = (length) => [
  ...row(Math.round(length / 4.4), 1, length - 1, { y: 1.6, w: 1.2, h: 1.6, depth: 0.2 }),
  ...row(Math.round(length / 4.4), 1, length - 1, { y: 5.3, w: 1.5, h: 2.9, arch: 'round', depth: 0.25, bars: { across: 2, up: 2 } }),
  ...row(Math.round(length / 4.4), 1, length - 1, { y: 9.9, w: 1.3, h: 1.9, depth: 0.2, bars: { across: 2, up: 1 } }),
];

// A pair of arched windows as seen through one of the big blind arches
const pairedLights = (at, y, h) => [-0.85, 0.85].map((dx) => ({ at: at + dx, y, w: 1.25, h, arch: 'round', depth: 0.15, bars: { across: 1, up: 2 } }));

function buildWing(b, side) {
  const W = (zones, from, to, openings, options) => banded(b, zones, ...mirrorWall(side, from, to, openings), options);

  // Front of the wing: balcony window below, three small arches above
  const frontWidth = HALF - WING;
  const mid = frontWidth / 2;
  W(wingZones, [WING, 0], [HALF, 0], [
    { at: mid, y: 1.4, w: 1.3, h: 1.5, depth: 0.2 },
    { at: mid, y: 5.0, w: 3.4, h: 3.6, arch: 'round', depth: 0.3, fill: null, frame: 0.2 },
    ...[-1.15, 0, 1.15].map((dx) => ({ at: mid + dx, y: 9.9, w: 0.8, h: 2.1, arch: 'round', depth: 0.25, frame: 0.12 })),
  ]);
  W([[5, 8.8, 'brick']], [WING, 0], [HALF, 0], pairedLights(mid, 5.3, 2.6), { inset: 0.3 });
  // Balcony under the big window
  const bx = side * (WING + mid);
  b.box('limestone', bx - 2.1, bx + 2.1, 4.5, 5.5, 0, 0.7, { skip: 'back', bottom: true });
  // Diamond-shaped stone ornaments beside the upper windows
  for (const dx of [-3.3, 3.3]) {
    const x = bx + dx;
    b.quad('limestone', [x, 10.4, 0.05], [x + 0.45, 10.95, 0.05], [x, 11.5, 0.05], [x - 0.45, 10.95, 0.05], [0, 0, 1]);
  }

  // Inner side, facing the terrace
  W(wingZones, [WING, RECESS], [WING, 0], [
    ...row(2, 1.5, -RECESS - 1, { y: 5.0, w: 3.4, h: 3.6, arch: 'round', depth: 0.3, fill: null }),
    ...row(3, 1.5, -RECESS - 1, { y: 9.9, w: 1.1, h: 1.9, arch: 'round', depth: 0.2 }),
  ]);
  W([[5, 8.8, 'brick']], [WING, RECESS], [WING, 0], row(2, 1.5, -RECESS - 1, {}).flatMap((o) => pairedLights(o.at, 5.3, 2.6)), { inset: 0.3 });

  // Long outer side and the back
  W(wingZones, [HALF, 0], [HALF, BACK], sideWindows(-BACK));
  W(wingZones, [HALF, BACK], [WING, BACK], sideWindows(HALF - WING));
  b.flat('gravel', rectangle(side * WING, side * HALF, BACK, 0), H.wing);
}

function buildCenter(b) {
  const width = WING * 2;
  // Raised terrace between the wings, with its low wall and the entrance steps
  b.flat('paving', rectangle(-WING, WING, RECESS, -4), H.terrace);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -WING : 4.6, x1 = side < 0 ? -4.6 : WING;
    b.box('limestone', x0, x1, 0, H.terrace + 0.95, -4.45, -4, { skip: side < 0 ? 'left' : 'right' });
    // Red tile panels set into the terrace wall
    for (let x = x0 + 1.4; x < x1 - 1; x += 2.6) b.quad('tile', [x, 0.9, -3.97], [x + 1.5, 0.9, -3.97], [x + 1.5, 1.9, -3.97], [x, 1.9, -3.97], [0, 0, 1]);
  }
  b.stairs('limestone', -4.6, 4.6, -4, H.terrace, STEPS);

  // The recessed front. Bottom to top: stone basement, stone arcade of blind
  // arches, cornice, a brick floor of small windows, then the arched top floor.
  const zones = [
    [H.terrace, 10.1, 'stone'], [10.1, 12.1, 'brick'], [12.1, 12.5, 'stone'],
    [12.5, 15.6, 'brick'], [15.6, H.center, 'stone'],
  ];
  const arches = [7.0, 10.65, 14.3].flatMap((x) => [WING - x, WING + x]); // three each side of the entrance
  banded(b, zones, [-WING, RECESS], [WING, RECESS], [
    ...arches.map((at) => ({ at, y: 4.4, w: 2.9, h: 4.7, arch: 'round', depth: 0.3, fill: null })),
    ...arches.map((at) => ({ at, y: 2.2, w: 1.0, h: 1.1, depth: 0.2 })),
    ...row(8, 1.2, width - 1.2, { y: 10.5, w: 1.5, h: 1.2, depth: 0.2, bars: { across: 2, up: 1 } }).filter((o) => Math.abs(o.at - WING) > 5.6),
    ...row(7, WING - 11.9, WING + 11.9, { y: 12.8, w: 2.1, h: 2.5, arch: 'round', depth: 0.3, frame: 0.15, bars: { across: 2, up: 1 } }),
    ...[-13.7, 13.7].map((x) => ({ at: WING + x, y: 13.1, w: 1.1, h: 1.9, arch: 'round', depth: 0.25, frame: 0.12 })),
  ]);
  wall(b, 'brick', [-WING, RECESS], [WING, RECESS], 4.4, 9.4, arches.flatMap((at) => [-0.68, 0.68].map((dx) => ({ at: at + dx, y: 5.0, w: 1.05, h: 3.2, arch: 'round', depth: 0.15, bars: { across: 1, up: 2 } }))), { inset: 0.3 });
  b.box('limestone', -WING, WING, 9.55, 9.95, RECESS, RECESS + 0.3, { skip: 'back', bottom: true }); // cornice
  b.box('limestone', -WING, WING, 15.9, H.center + 0.25, RECESS, RECESS + 0.3, { skip: 'back', bottom: true });

  // White stone entrance pavilion with its deep arched doorway and statue niches
  const front = -10.7, px = 5.1, top = 11.7;
  wall(b, 'limestone', [-px, front], [px, front], H.terrace, top, [
    { at: px, y: H.terrace, w: 4.0, h: 6.7, arch: 'round', depth: 1.9, fill: 'door', reveal: 'castStone', frame: 0.45, frameLayer: 'castStone' },
    ...[-3.55, 3.55].map((x) => ({ at: px + x, y: 5.3, w: 0.95, h: 2.5, arch: 'round', depth: 0.4, fill: 'castStone', reveal: 'castStone' })),
  ]);
  wall(b, 'limestone', [px, front], [px, RECESS], H.terrace, top);
  wall(b, 'limestone', [-px, RECESS], [-px, front], H.terrace, top);
  b.flat('limestone', rectangle(-px, px, RECESS, front), top);
  b.box('limestone', -2.9, 2.9, top, top + 0.8, RECESS, front); // stepped top
  b.quad('tile', [0, top - 1.1, front + 0.05], [0.5, top - 0.5, front + 0.05], [0, top + 0.1, front + 0.05], [-0.5, top - 0.5, front + 0.05], [0, 0, 1]);
  // Carved panel above the doors, and the statues in their niches
  b.box('travertine', -2, 2, 5.6, 8.2, front - 1.85, front - 1.6, { skip: 'back top' });
  for (const x of [-3.55, 3.55]) b.box('white', x - 0.25, x + 0.25, 5.5, 7.2, front - 0.35, front - 0.1, { skip: 'back' });

  // The parts of the center block that stand above the wings
  wall(b, 'brick', [WING, RECESS], [WING, COURT.front], H.wing, H.center);
  wall(b, 'brick', [-WING, COURT.front], [-WING, RECESS], H.wing, H.center);
  wall(b, 'brick', [WING, COURT.front], [COURT.x, COURT.front], H.wing, H.center);
  wall(b, 'brick', [-COURT.x, COURT.front], [-WING, COURT.front], H.wing, H.center);
  b.flat('gravel', rectangle(-WING, WING, COURT.front, RECESS), H.center);
}

// Courtyard near the back, and the low range behind it
function buildRear(b) {
  const windows = (length) => row(Math.round(length / 4.4), 1, length - 1, { y: 5.3, w: 1.4, h: 2.4, depth: 0.2, bars: { across: 2, up: 2 } });
  wall(b, 'brick', [COURT.x, COURT.front], [-COURT.x, COURT.front], 0, H.center, windows(COURT.x * 2));
  wall(b, 'brick', [-COURT.x, COURT.back], [COURT.x, COURT.back], 0, H.wing, windows(COURT.x * 2));
  wall(b, 'brick', [-COURT.x, COURT.front], [-COURT.x, COURT.back], 0, H.wing, windows(COURT.front - COURT.back));
  wall(b, 'brick', [COURT.x, COURT.back], [COURT.x, COURT.front], 0, H.wing, windows(COURT.front - COURT.back));
  banded(b, wingZones, [WING, BACK], [-WING, BACK], sideWindows(WING * 2));
  b.flat('gravel', rectangle(-WING, WING, BACK, COURT.back), H.wing);
  for (const side of [-1, 1]) b.flat('gravel', rectangle(side * COURT.x, side * WING, COURT.back, COURT.front), H.wing);
}

// The book-stack tower: tall narrow louvered arches in groups of three
function buildTower(b) {
  const louvers = (length, groups) =>
    row(groups, 1.3, length - 1.3, {}).flatMap((group) =>
      [-1.15, 0, 1.15].map((dx) => ({ at: group.at + dx, y: H.center + 1.6, w: 0.8, h: 3.6, arch: 'round', depth: 0.25, fill: 'louver', frame: 0.1 }))
    );
  const { x, shoulder, front, back } = TOWER;
  const zones = [[H.center, H.tower - 0.9, 'brick'], [H.tower - 0.9, H.tower, 'stone']];
  banded(b, zones, [-x, front], [x, front], louvers(x * 2, 3));
  banded(b, zones, [x, back], [-x, back], louvers(x * 2, 3));
  banded(b, zones, [x, front], [x, back], louvers(front - back, 5));
  banded(b, zones, [-x, back], [-x, front], louvers(front - back, 5));
  b.flat('gravel', rectangle(-x, x, back, front), H.tower);
  // Corner piers that rise a little above the roof line
  for (const cx of [-x, x]) for (const cz of [front, back]) b.box('brick', cx - 0.9, cx + 0.9, H.center, H.tower + 0.5, cz - 0.9, cz + 0.9, { topLayer: 'limestone' });
  // Lower shoulders on each side
  for (const side of [-1, 1]) {
    const a = side * x, c = side * shoulder;
    b.box('brick', Math.min(a, c), Math.max(a, c), H.center, H.shoulder, back + 2, front - 2, { skip: side < 0 ? 'right' : 'left', topLayer: 'gravel' });
    b.box('limestone', Math.min(a, c) - (side < 0 ? 0.1 : 0), Math.max(a, c) + (side > 0 ? 0.1 : 0), H.shoulder - 0.5, H.shoulder + 0.05, back + 1.9, front - 1.9, { skip: side < 0 ? 'right' : 'left', bottom: true });
  }
}

export function buildDoheny({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  buildWing(b, 1);
  buildWing(b, -1);
  buildCenter(b);
  buildRear(b);
  buildTower(b);
  // Walking: the entrance steps and the terrace can be walked on (see
  // player/walk-surfaces.js). What blocks comes from the drawing's own
  // measurements (USC's footprint, used before, strayed from the drawn walls
  // by up to 2 m): the wings, the center block, the courtyard range at the
  // back (its courtyard open), the entrance pavilion on the terrace with the
  // deep recess of its doors, the wing balconies, and the terrace's front
  // wall, 0.95 m above the terrace: from the terrace it can be jumped (a
  // 1.8 m drop to the street), from the street it is too high.
  const ring = (points) => points.map(([x, z]) => b.toScene(x, z));
  const point = (x, z) => b.toScene(x, z);
  const { steps, run } = STEPS;
  const pavilion = { front: -10.7, px: 5.1, door: 2.0, recess: 1.9, top: 11.7 };
  const collision = [
    boxSolid(b, -WING, WING, COURT.front, RECESS, -Infinity, H.center), // the center block
    boxSolid(b, -WING, WING, BACK, COURT.back, -Infinity, H.wing), // the range behind the courtyard
    ...[-1, 1].flatMap((side) => [
      boxSolid(b, side * WING, side * HALF, BACK, 0, -Infinity, H.wing), // a wing
      boxSolid(b, side * COURT.x, side * WING, COURT.back, COURT.front, -Infinity, H.wing), // beside the courtyard
      boxSolid(b, side * (WING + (HALF - WING) / 2) - 2.1, side * (WING + (HALF - WING) / 2) + 2.1, 0, 0.7, 4.5, 5.5), // balcony
      boxSolid(b, side < 0 ? -WING : 4.6, side < 0 ? -4.6 : WING, -4.45, -4, -Infinity, H.terrace + 0.95), // terrace wall
    ]),
    // The pavilion: solid either side of its doors, the doors 1.9 m in, the arch over them
    ...[-1, 1].map((side) => boxSolid(b, side * pavilion.door, side * pavilion.px, RECESS, pavilion.front, -Infinity, pavilion.top + 0.8)),
    boxSolid(b, -pavilion.door, pavilion.door, RECESS, pavilion.front - pavilion.recess, -Infinity, pavilion.top + 0.8),
    boxSolid(b, -pavilion.door, pavilion.door, pavilion.front - pavilion.recess, pavilion.front, H.terrace + 6.7 - pavilion.door, pavilion.top + 0.8),
  ];
  const walk = [
    { ring: ring(rectangle(-WING, WING, RECESS, -4)), y: H.terrace },
    // The steps count as a slope touching the front edge of every step, so feet never sink into them
    { ring: ring(rectangle(-4.6, 4.6, -4, -4 + run * (steps + 1))), ramp: { from: point(0, -4 + run * (steps + 1)), to: point(0, -4 + run), y0: 0, y1: H.terrace } },
  ];
  // Crossings to check: across the terrace into the pavilion's recess, up to its doors (which stay shut)
  const passages = [
    passage(b, 'Doheny pavilion recess, to the doors', [0, -6], [0, pavilion.front - pavilion.recess + 0.45], H.terrace),
    passage(b, 'Doheny pavilion doors', [0, -6], [0, pavilion.front - pavilion.recess - 1.5], H.terrace, 'blocked'),
  ];
  return { height: H.tower, collision, walk, passages };
}
