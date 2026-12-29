// USC Jimmy Iovine and Andre Young Hall (USC code IYH): a three-story brick
// bar on the campus grid, a one-story wing in the angle behind it (square to
// the map, not to the grid), and a small penthouse. Built from USC's
// footprint and entrance points, LiDAR roof heights (bar 14.5, wing 5.3,
// penthouse 17.9), and four Look Around photographs (see LANDMARKS.md).
// Heights on the walls are read off the photographs, not measured.
// Guesses:
//   * both parapet heights (15.3 and 6.3), good to about half a meter;
//   * the northeast side where trees hide it: its bays repeat the one seen
//     clearly, a wide window toward the east and a narrow one toward the west;
//   * the southwest side and the wing's south side: the same plain rhythm.
//     The wing's short east wall is left blank;
//   * all door sizes but the east entrance's, and how the windows make room
//     for the two doors on the northeast side;
//   * the penthouse's brick, and gravel on every roof.
// The interior is closed: every door is shut.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { boxSolid, ringSolid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

// Campus-grid meters: x toward campus north, z toward campus east.
// The walls between the piers; the piers stand PIER.out in front of them.
const BAR = { x0: -325.8, x1: -303.55, z0: -162.15, z1: -110.0, roof: 14.5, top: 15.3 };
const PIER = { half: 0.35, out: 0.3 };
const PIERS_X = [-325.0, -319.75, -314.5, -309.3, -304.05]; // on the short ends
const PIERS_Z = [-161.5, -153.03, -144.56, -136.1, -127.6, -119.15, -110.7]; // on the long sides
const PENTHOUSE = { x0: -320.6, x1: -314.6, z0: -146.9, z1: -139.5, top: 17.9 };

// The wing, in scene meters. Its long side lies on the bar's southwest wall,
// from (x0, barWest) to (x1, barEast).
const WING = { x0: -284.14, x1: -253.69, z1: 236.19, barWest: 217.8, barEast: 234.0, roof: 5.3, top: 6.3 };
// Its walls are drawn from a little inside the bar, so no gap shows where they meet at a slant
const WING_FROM = { west: 217.6, east: 233.7 };

// Heights of the stonework
const BASE = 0.5, LOW_COURSE = 5.0, HIGH_COURSE = 13.7, COURSE = 0.2, PROUD = 0.06;
const CAP = 9.2, CAP_HEIGHT = 0.35; // the lower caps, around 9.4
const COPING = 0.15, PARAPET = 0.3; // thickness of the coping (up and down) and of the parapet wall
const FLOORS = [5.9, 10.3]; // sills of the second and third floors

// Openings, without their place along the wall (`at`)
// (the lighter glass, so the dark bars show against it as they do in the photographs)
const DARK = { fill: 'glassLight', barLayer: 'darkFrame', reveal: 'brick', depth: 0.25 };
const NARROW = { ...DARK, w: 1.1, h: 2.25, bars: { across: 2, up: 3 } };
const WIDE = { ...DARK, w: 2.8, h: 2.25, bars: { across: 4, up: 1 } }; // four tall lights, about 2.6 to 3 m
const GROUND = { ...DARK, y: 0.9, w: 2.8, h: 2.9, bars: { across: 4, up: 1 } };
const STONE_SURROUND = { reveal: 'limestone', frame: 0.2, frameLayer: 'limestone' };
const DOUBLE_DOOR = { ...DARK, y: 0, w: 1.8, h: 2.4, bars: { across: 2, up: 1 } };
const SINGLE_DOOR = { ...DARK, y: 0, w: 1.0, h: 2.4, bars: { across: 1, up: 2 } };

const upstairs = (opening, at) => FLOORS.map((y) => ({ ...opening, at, y }));

// One face of the building with its own axes: x along it from its left end as
// seen from outside, z out of it. from, to: scene points.
const face = (layers, index, from, to) => new Builder(layers, { ...from, angle: Math.atan2(from.z - to.z, to.x - from.x) }, index);

// What is left of a run from s0 to s1 once the `cuts` ([start, end] pairs) are taken out
function pieces(s0, s1, cuts) {
  const out = [];
  let start = s0;
  for (const [a, b] of [...cuts].sort((p, q) => p[0] - q[0])) {
    if (a - start > 0.03) out.push([start, a]);
    start = Math.max(start, b);
  }
  if (s1 - start > 0.03) out.push([start, s1]);
  return out;
}
const across = (o) => [o.at - o.w / 2, o.at + o.w / 2];

// A level band of limestone standing slightly proud of a wall
const band = (f, s0, s1, y0, y1) => f.box('limestone', s0, s1, y0, y1, 0, PROUD, { skip: 'back', bottom: y0 > 0 });

// A flat-roofed wall's top: the parapet's inside face and its coping
function parapet(f, roof, top, inside, coping) {
  wall(f, 'brick', [inside[1], -PARAPET], [inside[0], -PARAPET], roof, top - COPING);
  f.box('limestone', coping[0], coping[1], top - COPING, top, -PARAPET - 0.04, 0.08, { bottom: true });
}

// A brick pier with limestone at its foot, at its waist and at its head, all flush
function pier(f, s) {
  const stage = (layer, y0, y1, skip = 'back top') => f.box(layer, s - PIER.half, s + PIER.half, y0, y1, 0, PIER.out, { skip });
  stage('limestone', 0, BASE);
  stage('brick', BASE, CAP);
  stage('limestone', CAP, CAP + CAP_HEIGHT);
  stage('brick', CAP + CAP_HEIGHT, HIGH_COURSE - CAP_HEIGHT);
  stage('limestone', HIGH_COURSE - CAP_HEIGHT, HIGH_COURSE, 'back');
  f.box('limestone', s - 0.25, s + 0.25, BAR.top - 0.6, BAR.top - COPING, 0, PROUD, { skip: 'back top', bottom: true }); // the block in the parapet above
}

// Piers and stonework on one side of the bar. doors: the openings that reach
// the ground. corner: the short ends carry their stonework round the corners;
// the long sides stop against it.
function barTrim(f, length, piers, doors, corner) {
  const over = corner ? PROUD : 0;
  const pierCuts = piers.map((s) => [s - PIER.half, s + PIER.half]);
  for (const s of piers) pier(f, s);
  for (const [a, b] of pieces(-over, length + over, [...pierCuts, ...doors.map(across)])) band(f, a, b, 0, BASE);
  for (const [a, b] of pieces(-over, length + over, pierCuts)) band(f, a, b, LOW_COURSE, LOW_COURSE + COURSE);
  band(f, -over, length + over, HIGH_COURSE, HIGH_COURSE + COURSE);
  const end = PARAPET + 0.04;
  parapet(f, BAR.roof, BAR.top, [PARAPET, length - PARAPET], corner ? [-0.08, length + 0.08] : [end, length - end]);
}

// A pointed recess with a shut double door in the stone behind it. Returns the
// opening to cut into the wall in front.
function archedDoor(f, arch, door) {
  const half = arch.w / 2 + 0.1; // the stone runs on a little behind the wall in front
  // A shade darker than the stone around it, or the shallow arch would not show in even light
  wall(f, 'stuccoStone', [arch.at - half, 0], [arch.at + half, 0], 0, arch.h + 0.1, [{ ...door, at: half, reveal: 'limestone', depth: 0.15 }], { inset: arch.depth });
  return { ...arch, y: 0, arch: 'pointed', fill: null, reveal: 'limestone' };
}

// The tall limestone panel over the end bays: a pair of lights on each upper
// floor. It lies flush, in a hole cut for it in the brick.
const PANEL = { w: 1.5, y: 5.3, h: 8.1 };
function panel(f, at) {
  const s0 = at - PANEL.w / 2;
  const lights = [-0.32, 0.32].flatMap((d) => upstairs({ ...DARK, w: 0.48, h: 2.25, reveal: 'limestone' }, PANEL.w / 2 + d));
  wall(f, 'limestone', [s0, 0], [s0 + PANEL.w, 0], PANEL.y, PANEL.y + PANEL.h, lights, { uStart: s0 });
  return { ...PANEL, at, depth: 0, fill: null, reveal: 'limestone' };
}

// The upper floors of one bay on the long sides, between piers at a and b:
// a wide window near the left pier, a narrow one `narrowIn` meters short of the right one
const plainBay = (a, b, narrowIn) => [...upstairs(WIDE, a + 2.15), ...upstairs(NARROW, b - narrowIn)];
// ...and its ground floor
const groundPair = (a, b) => [-2.05, 2.05].map((d) => ({ ...GROUND, at: (a + b) / 2 + d }));

const WALL_TOP = BAR.top - COPING;

// East end, toward the sculptures: the named entrance
function eastEnd(f, length) {
  const s = (x) => x - BAR.x0;
  const upper = [-307.8, -311.0, -312.9].flatMap((x) => upstairs(NARROW, s(x)));
  const ground = [-307.6, -311.0].map((x) => ({ ...GROUND, ...STONE_SURROUND, at: s(x), w: 1.7, bars: { across: 2, up: 1 } }));
  const p0 = s(-324.65), p1 = s(-320.1); // the entrance bay, limestone up to the string course
  const arch = archedDoor(f, { at: s(-322.4), w: 2.9, h: 4.3, depth: 0.35 }, { ...DOUBLE_DOOR, w: 2.1 });
  wall(f, 'brick', [0, 0], [p0, 0], 0, LOW_COURSE);
  wall(f, 'limestone', [p0, 0], [p1, 0], 0, LOW_COURSE, [{ ...arch, at: arch.at - p0 }]);
  wall(f, 'brick', [p1, 0], [length, 0], 0, LOW_COURSE, ground.map((o) => ({ ...o, at: o.at - p1 })), { uStart: p1 });
  wall(f, 'brick', [0, 0], [length, 0], LOW_COURSE, WALL_TOP, [...upper, panel(f, s(-320.95))]);
  f.sign('IOVINE AND YOUNG HALL', [s(-324.35), 0], [s(-320.45), 0], 4.45, 4.85, '#4A4038');
  barTrim(f, length, PIERS_X.map(s), [arch], true);
}

// West end
function westEnd(f, length) {
  const s = (x) => BAR.x1 - x;
  const bays = [[-304.05, -309.3], [-309.3, -314.5], [-314.5, -319.75]].map(([a, b]) => s((a + b) / 2));
  const upper = bays.flatMap((at) => [-0.95, 0.95].flatMap((d) => upstairs(NARROW, at + d)));
  const ground = bays.map((at) => ({ ...GROUND, ...STONE_SURROUND, at, w: 2.6, bars: { across: 3, up: 1 } })); // partly behind trees: the width is a guess
  const pointed = { ...DARK, ...STONE_SURROUND, at: s(-322.6), y: 0.9, w: 1.9, h: 3.2, arch: 'pointed', bars: { across: 2, up: 1 } };
  wall(f, 'brick', [0, 0], [length, 0], 0, WALL_TOP, [...upper, ...ground, pointed, panel(f, s(-320.95))]);
  barTrim(f, length, PIERS_X.map(s), [], true);
}

// Northeast side. Its bays run from the east (left) to the west.
function northeastSide(f, length) {
  const s = (z) => BAR.z1 - z;
  const piers = PIERS_Z.map(s).sort((p, q) => p - q);
  const bays = piers.slice(1).map((b, i) => [piers[i], b]);
  const [a, b] = bays[4]; // z -144.56 to -153.03: three narrow windows a floor
  const three = [-2.3, 0, 2.3].flatMap((d) => upstairs(NARROW, (a + b) / 2 + d));
  const upper = [...bays.filter((_, i) => i !== 4).flatMap(([p, q]) => plainBay(p, q, 2.8)), ...three];
  // USC's two entrance points stand either side of one pier. The windows of
  // those two bays are narrower and closer together, to leave room (a guess).
  const doors = [-151.2, -153.93].map((z) => ({ ...SINGLE_DOOR, at: s(z) }));
  const ground = [
    ...bays.slice(0, 4).flatMap(([p, q]) => groundPair(p, q)),
    ...[-146.38, -149.15].map((z) => ({ ...GROUND, at: s(z), w: 2.1 })),
    ...[-156.23, -159.43].map((z) => ({ ...GROUND, at: s(z), w: 2.6 })),
  ];
  wall(f, 'brick', [0, 0], [length, 0], 0, WALL_TOP, [...upper, ...ground, ...doors]);
  barTrim(f, length, piers, doors, false);
}

// Southwest side, west (left) to east. The wing covers its ground floor from
// z -148.4 to -113.9; the wall behind the wing is not seen.
function southwestSide(f, length) {
  const s = (z) => z - BAR.z0;
  const piers = PIERS_Z.map(s);
  const bays = piers.slice(1).map((b, i) => [piers[i], b]);
  const upper = bays.flatMap(([p, q]) => plainBay(p, q, 1.9)); // 1.9 keeps them clear of the wing's parapet
  const ground = [...groundPair(...bays[0]), groundPair(...bays[1])[0]];
  wall(f, 'brick', [0, 0], [length, 0], 0, WALL_TOP, [...upper, ...ground]);
  barTrim(f, length, piers, [], false);
}

// The wing's west front, with its two pointed entrances. s = scene z - WING_FROM.west
function wingWest(f, length) {
  const s = (z) => z - WING_FROM.west, top = WING.top - COPING;
  // The limestone portal lies back in the brick, as USC's outline shows
  const p0 = s(218.99), p1 = s(222.15), back = 0.23, height = 5.0; // the height is a guess
  const stone = (from, to, n) => f.quad('limestone', [from[0], from[1], 0, 0, from[1]], [from[0], from[1], -back, back, from[1]], [to[0], to[1], -back, back, to[1]], [to[0], to[1], 0, 0, to[1]], n);
  stone([p0, 0], [p0, height], [1, 0, 0]);
  stone([p1, 0], [p1, height], [-1, 0, 0]);
  stone([p0, height], [p1, height], [0, -1, 0]);
  const glazed = { ...DARK, at: s(220.57) - p0, y: 0, w: 2.4, h: 4.4, arch: 'pointed', reveal: 'limestone', bars: { across: 4, up: 1 } };
  wall(f, 'limestone', [p0, 0], [p1, 0], 0, height, [glazed], { inset: back });

  const arch = archedDoor(f, { at: s(224.34), w: 2.35, h: 4.5, depth: 0.25 }, DOUBLE_DOOR);
  const doors = [arch, ...[229.17, 233.59].map((z) => ({ ...DOUBLE_DOOR, at: s(z) }))]; // the last two are hidden in the photograph
  wall(f, 'brick', [0, 0], [p0, 0], 0, height);
  wall(f, 'brick', [p1, 0], [length, 0], 0, height, doors.map((o) => ({ ...o, at: o.at - p1 })), { uStart: p1 });
  wall(f, 'brick', [0, 0], [length, 0], height, top);
  for (const [a, b] of pieces(0, length, [[p0, p1], ...doors.map(across)])) band(f, a, b, 0, BASE);
  parapet(f, WING.roof, WING.top, [0, length - PARAPET], [0, length - PARAPET - 0.04]);
}

function wing(layers, index, b) {
  const w = WING, side = (from, to) => face(layers, index, b.toScene(...from), b.toScene(...to)), top = w.top - COPING;
  wingWest(side([w.x0, WING_FROM.west], [w.x0, w.z1]), w.z1 - WING_FROM.west);
  // South side: not in any photograph
  const south = side([w.x0, w.z1], [w.x1, w.z1]), length = w.x1 - w.x0;
  wall(south, 'brick', [0, 0], [length, 0], 0, top, row(7, 0, length, GROUND));
  band(south, -PROUD, length + PROUD, 0, BASE);
  parapet(south, w.roof, w.top, [PARAPET, length - PARAPET], [-0.08, length + 0.08]);
  // The short east wall
  const east = side([w.x1, w.z1], [w.x1, WING_FROM.east]), depth = w.z1 - WING_FROM.east;
  wall(east, 'brick', [0, 0], [depth, 0], 0, top);
  band(east, 0, depth, 0, BASE);
  parapet(east, w.roof, w.top, [PARAPET, depth], [PARAPET + 0.04, depth]);
  // The roof's edges run on inside the parapets and the bar's wall
  b.flat('gravel', [[w.x0 + 0.15, 217.7], [w.x0 + 0.15, w.z1 - 0.15], [w.x1 - 0.15, w.z1 - 0.15], [w.x1 - 0.15, WING_FROM.east]], w.roof);
}

export function buildIovineYoung({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const { x0, x1, z0, z1, roof, top } = BAR;
  const side = (from, to) => face(layers, index, b.toScene(...from), b.toScene(...to));
  eastEnd(side([x0, z1], [x1, z1]), x1 - x0);
  northeastSide(side([x1, z1], [x1, z0]), z1 - z0);
  westEnd(side([x1, z0], [x0, z0]), x1 - x0);
  southwestSide(side([x0, z0], [x0, z1]), z1 - z0);
  b.flat('gravel', rectangle(x0 + 0.15, x1 - 0.15, z0 + 0.15, z1 - 0.15), roof);
  const p = PENTHOUSE;
  b.box('brick', p.x0, p.x1, roof, p.top, p.z0, p.z1, { topLayer: 'gravel' });

  const map = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // the wing's axes are the map's
  wing(layers, index, map);

  // Two closed blocks: the bar at the outer face of its piers, and the wing.
  // The door and arch recesses are too shallow to step into.
  const w = WING, out = PIER.out;
  return {
    height: roof,
    collision: [
      boxSolid(b, x0 - out, x1 + out, z0 - out, z1 + out, -Infinity, top),
      ringSolid(map, [[w.x0, w.barWest], [w.x0, w.z1], [w.x1, w.z1], [w.x1, w.barEast]], -Infinity, w.top),
    ],
  };
}
