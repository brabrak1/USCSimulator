// Inside the Ronald Tutor Campus Center (usc/TCC), ground floor: the round
// lounge under its dome, the halls, and the food court beside the plaza.
//
// What it is based on:
//   * The outside walls and the five doors are from the building's surveyed
//     outline and entrances.
//   * The look of the lounge is from photographs: twelve wood piers on dark
//     stone, the white coffered dome over a wood rim, rippled stone between
//     tall windows, the fireplace, the curved stair, the rayed floor, the red
//     sofas and the round wooden table in the middle.
//   * So is the food court's, from about 2010 (it may have changed): the white
//     grid under a black ceiling, the window aisle behind low dark walls with
//     frosted glass, slanted steel braces, colored benches, white tables.
// What is made up: where the rooms are, as no plan of this floor was found. The
// lounge is in the north block because it fits best there, and is smaller than
// in life (11 m across inside the piers for an estimated 15, and 11.6 m high for
// 13.5); which way its fireplace faces is not known. So are the halls and their
// information desk, every shut door, the food court's length, the number and
// order of its counters (named by what they serve, not by brand), the drinks,
// the restrooms, the bins and most plants. There are fewer tables than in life,
// so that one can walk between them. The stair runs wholly behind the piers and
// is roped off. A plain medallion stands for the university's seal. The door in
// the notch opens outside on the arcade, one floor up (UPPER), but here into the
// ground floor, the only one there is.
//
// All numbers are the building's own meters: x toward the plaza, z from the
// round lounge (-) to the food court (+), y = 0 the ground.
import { createKit, createFrame, finishPlan, insideDoors, outsideDoors, DARK, STEEL, LAMP } from './kit.js';
import { createDining, ceilingOver } from './dining.js';
import { sofa } from './furniture.js';
import { PICTURES } from './textures.js';

const PLACE = { x: -85, z: 26, angle: -0.4868 }, NAME = 'the Ronald Tutor Campus Center', frame = createFrame(PLACE);

const C = { x: -0.8, z: -33.9 }; // the middle of the round lounge. Angles there are in degrees: 0 east, 90 south (the way in), 270 north
const WALL_R = 7.3, PIER_R = 5.9, RIM = 5.5, TOP = 9.2; // the wall's inner face, the piers' middles, the rim's inner edge, the wall's top
const SOUTH = { from: 62, to: 118 }, EAST = 16.7; // the openings in the round wall
const HALL = 3.9, COURT = { x0: -11.4, x1: 6.6, z0: -15.5, z1: 19.5, grid: 4.1, top: 4.5 }, OUT = 6.8; // OUT: the outer face of the plaza wall
const LOW = { x0: 3.4, x1: 3.8 }; // the low walls along the window aisle
const NOTCH = 4, UPPER = 4.2; // the door in the notch (its place in DOORS), and the arcade's height

const CREAM = '#dccb9e', RIPPLE = '#e6dab8', DOME = '#f4f0e4', PIER = '#9a5b2b', JOINT = '#3a2415', RIMWOOD = '#b5793d', BASE = '#3e3f44', SLATE = '#55565a', PALE = '#d8c7b3';
const RED = '#651a14', TUB = '#c98a48', LEATHER = '#a85a2a', RAIL = '#4e566e', HANDRAIL = '#a8672f', HEARTH = '#cfc3a8';
const CONCRETE = '#9a9893', TAN = '#c9963f', RUST = '#a65a35', GRID = '#e6e6e2', BLACK = '#17181a', FROST = '#cfe0d8', FRAME = '#8c8b80', STRIPED = '#3a3029', SURROUND = '#2b2727', COFFEE = '#7a2a2c';
const BENCHES = ['#c9a227', '#e9e6dc', '#7a2a2c'], WHITE_TOP = '#f4f3ee', STEM = '#8c8b88';

const DOORS = [
  ...[7.66, 4, 11.31].map((z) => ({ x: 6.85, z, in: [-1, 0], out: 1.3 })), // the porch
  { x: 12.5, z: -34.29, in: [-1, 0], out: 1.1 }, // the north block
  { x: 5.35, z: -23.79, in: [0, 1], out: 1 }, // the notch
];
const ARCADE = frame.spot(4.93, -23.79, UPPER, 1, 0); // outside the door in the notch, looking at the plaza
export const TUTOR_DOORS = outsideDoors(PLACE, NAME, DOORS).map((door, i) => (i === NOTCH ? { ...door, at: { x: ARCADE.x, z: ARCADE.z, y: UPPER } } : door));

const WORDS = ['GRILL', 'TACOS', 'WOK', 'PIZZA', 'COFFEE', 'DRINKS', 'INFORMATION', 'RESTROOMS'];
const TO_SOUTH = Math.PI / 2, TO_NORTH = -Math.PI / 2, TO_WEST = Math.PI; // angles for d's furniture
const rad = (t) => (t * Math.PI) / 180, polar = (r, t) => [C.x + r * Math.cos(rad(t)), C.z + r * Math.sin(rad(t))];

export function buildTutor() {
  const kit = createKit({ levels: [] }), d = createDining(kit);
  lounge(kit, d);
  halls(kit, d);
  court(kit, d);

  const y = 0, route = (name, ...points) => ({ name, points, from: 0, to: 0 }), porch = [5.45, 7.66], gap = [4.6, 4];
  const inside = [C.x, -32.65], round = [polar(1.25, 45), polar(1.25, 0), polar(1.25, 315), polar(1.25, 270)];
  return finishPlan({
    id: 'usc/TCC', name: 'Ronald Tutor Campus Center', place: PLACE, kit, rooms: WORDS,
    spots: insideDoors(PLACE, NAME, DOORS).map((spot, i) => (i === NOTCH ? { ...spot, out: ARCADE } : spot)),
    zones: [[C.x - WALL_R, 6.5, C.z - WALL_R, -27], [6, 12.3, -36, -31.8], [-4.3, 2.7, -28, -23.5], [-4.3, COURT.x1, -23.55, -15.4], [COURT.x0, COURT.x1, -15.7, COURT.z1]],
    layout: { rooms: [
      { name: 'Lounge', rect: [-8.1, 6.4, -41.2, -27.5], y },
      { name: 'East hall', rect: [6.4, 12.3, -36, -31.8], y },
      { name: 'Hallway', rect: [-4.3, 2.7, -27.35, -23.55], y },
      { name: 'North hall', rect: [-4.3, 6.6, -23.55, -15.7], y },
      { name: 'Dining court', rect: [-7, 6.6, -15.5, 19.5], y },
    ] },
    routes: [
      route('from the porch through the food court and the halls to the lounge', porch, gap, [1, 4], [-2, 4], [-5.6, 4], [-5.6, -10.6], [3, -10.6], [4.7, -14], [4.5, -18], [C.x, -22.5], [C.x, -27.5], inside),
      route('round the middle table to the fireplace', [C.x, -27.5], inside, ...round, [C.x, -39.8]),
      route('from the lounge to the east door', [C.x, -27.5], inside, round[0], round[1], [11, -34.1]),
      route('from the notch to the food court', [5.35, -22.3], [4.5, -18], [4.7, -14]),
      route('along the window aisle', [4.7, -14], [4.8, -9.5], gap, [4.6, 11.3], [4.6, 16.2]),
      route('from the south porch door to the coffee', [5.45, 11.31], [4.6, 11.3], [4.6, 16.2]),
      route('to the drinks and restrooms', gap, [-2, 4], [-5.6, 4], [-5.6, 18]),
      route('to the back of the halls', [4.5, -18], [2.6, -21], [C.x, -22.5], [C.x, -25.5]),
    ],
  });
}

// ---------- the round lounge ----------
function lounge(kit, d) {
  const { b, wall } = kit;
  // A piece of a ring round the middle, r0 to r1 and t0 to t1, in straight pieces of at most `step` degrees
  function sector(material, r0, r1, t0, t1, y0, y1, color, options, step = 15) {
    const n = Math.max(1, Math.ceil((t1 - t0) / step - 1e-6));
    for (let i = 0; i < n; i++) { const a = t0 + ((t1 - t0) * i) / n, c = t0 + ((t1 - t0) * (i + 1)) / n; b.prism(material, [polar(r0, a), polar(r0, c), polar(r1, c), polar(r1, a)], y0, y1, color, options); }
  }
  const laid = { sides: false, under: false }; // on the floor
  const at3 = (r, t, y) => { const [x, z] = polar(r, t); return [x, y, z]; };
  const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];

  // The floor: slate, a pale disc with dark rays, four carpets
  b.box('tile', -8.1, 6.4, -0.05, 0, -41.3, -27.25, SLATE, laid);
  b.cylinder('tile', C.x, C.z, RIM, 0, 0.004, PALE, { ...laid, segments: 48 });
  const ray = (t, r0, r1, w0, w1) => { const put = d.at(C.x, C.z, rad(t)); b.prism('plain', [put.spot(r0, -w0 / 2), put.spot(r0, w0 / 2), put.spot(r1, w1 / 2), put.spot(r1, -w1 / 2)], 0, 0.008, SLATE, laid); };
  for (let i = 0; i < 12; i++) ray(15 + 30 * i, 1.6, RIM - 0.02, 0.25, 0.7);
  for (let i = 0; i < 24; i++) ray(15 * i, 0.9, 1.6, 0.1, 0.1);
  b.cylinder('plain', C.x, C.z, 0.95, 0, 0.008, SLATE, { ...laid, segments: 24 });
  for (const [t0, t1] of [[20, 70], [110, 160], [200, 250], [290, 340]]) sector('carpet', 1.8, 4.9, t0, t1, 0, 0.012, '#c9b99c', laid);

  // The walls
  d.curvedWall(C.x, C.z, WALL_R, WALL_R + 0.2, rad(EAST), rad(SOUTH.from), 0, TOP, CREAM);
  d.curvedWall(C.x, C.z, WALL_R, WALL_R + 0.2, rad(SOUTH.to), rad(360 - EAST), 0, TOP, CREAM);
  wall(6.2, 6.4, HALL, TOP, -36, -31.8, CREAM);
  // Over the way in: a lit screen behind dark bars
  wall(-4.3, 2.7, HALL, TOP, -27.42, -27.25, CREAM);
  b.box('plain', -4.3, 2.7, HALL, TOP, -27.45, -27.42, '#e9ebdd', { glow: true });
  for (let i = 0; i < 9; i++) b.box('plain', -4.3, 2.7, HALL + 0.02 + i * 0.6, HALL + 0.08 + i * 0.6, -27.51, -27.45, BASE);
  for (let i = 0; i <= 4; i++) { const x = -4.27 + i * 1.735; b.box('plain', x - 0.03, x + 0.03, HALL, TOP, -27.51, -27.45, BASE); }

  // Rippled stone: slopes that lean out and back, by turns
  const lean = (t0, t1, r0, r1, y0, y1, shade) => b.quad('plain', [at3(r0, t0, y0), at3(r0, t1, y0), at3(r1, t1, y1), at3(r1, t0, y1)], UV, RIPPLE, shade);
  for (const t of [28, 42, 54, 150, 170, 188, 222, 242, 298, 320]) for (let i = 0; i < 29; i++) { const y = 0.3 + i * 0.3; lean(t - 5, t + 5, 7.28, 7.22, y, y + 0.2, 0.84); lean(t - 5, t + 5, 7.22, 7.28, y + 0.2, y + 0.3, 1); }

  // Tall windows
  for (const t of [231, 309, 336]) {
    const put = d.at(...polar(WALL_R, t), rad(t)), [x, z] = polar(7.24, t), brown = '#7a4a28', y0 = 0.9, y1 = 8.4;
    b.picture([t / 40, 0, t / 40 + 0.13, 1], x, (y0 + y1) / 2, z, -Math.cos(rad(t)), -Math.sin(rad(t)), 0.9, y1 - y0, 'view');
    for (const e of [-0.45, 0.45]) put('wood', -0.13, 0, y0, y1, e - 0.04, e + 0.04, brown);
    for (const y of [y0, 2.8, 4.7, y1]) put('wood', -0.13, 0, y - 0.04, y + 0.04, -0.49, 0.49, brown);
    put('plain', -0.09, 0, y0, y1, -0.02, 0.02, brown); put('plain', -0.14, 0, 6.4, 6.8, -0.41, 0.41, RIPPLE);
  }

  // The piers, each with a hanging lamp and a lit case toward the middle
  const cases = [PICTURES.photos, PICTURES.wave, PICTURES.sun, PICTURES.city, PICTURES.flowers];
  for (let i = 0; i < 12; i++) {
    const t = 15 + 30 * i, put = d.at(...polar(PIER_R, t), rad(t)), side = { top: false, under: false };
    put('tile', -0.37, 0.37, 0, 1.2, -0.37, 0.37, '#5a5b61', { under: false });
    put('wood', -0.35, 0.35, 1.2, 8.6, -0.35, 0.35, PIER, side);
    for (let y = 1.65; y < 8.4; y += 0.45) put('plain', -0.353, 0.353, y, y + 0.015, -0.353, 0.353, JOINT, side);
    put.block(-0.37, 0.37, 0, 8.6, -0.37, 0.37);
    b.cylinder('plain', ...put.spot(-0.52, 0), 0.09, 2.1, 2.45, LAMP, { glow: true, segments: 10 });
    put('plain', -0.526, -0.514, 2.45, 6, -0.006, 0.006, STEEL, side); put('plain', -0.526, -0.35, 6, 6.04, -0.02, 0.02, STEEL);
    put('plain', -0.4, -0.35, 1.29, 2.01, -0.26, 0.26, STEEL);
    b.picture(cases[i % cases.length], ...(([x, z]) => [x, 1.65, z])(put.spot(-0.41, 0)), -Math.cos(rad(t)), -Math.sin(rad(t)), 0.45, 0.65);
  }

  // The rim, the light hidden behind it, and the dome
  d.curvedWall(C.x, C.z, RIM, 6.3, 0, Math.PI * 2, 8.4, 9.6, RIMWOOD, { material: 'wood', steps: 48 });
  d.curvedWall(C.x, C.z, RIM - 0.05, RIM, 0, Math.PI * 2, 9.52, 9.58, '#fffaf0', { glow: true, steps: 48 });
  const RINGS = [[5.6, 9.6], [4.6, 10.26], [3.7, 10.76], [2.8, 11.13], [1.9, 11.39], [1, 11.54], [0, 11.6]], CELLS = 24;
  for (let i = 0; i < CELLS; i++) {
    const t0 = (i * 360) / CELLS, t1 = t0 + 360 / CELLS;
    b.quad('plain', [at3(6.25, t0, TOP), at3(6.25, t1, TOP), at3(7.4, t1, TOP), at3(7.4, t0, TOP)].reverse(), UV, '#efe6cc', 1); // the flat ceiling behind the rim
    for (let k = 0; k < RINGS.length - 1; k++) {
      const [r0, y0] = RINGS[k], [r1, y1] = RINGS[k + 1], cell = [at3(r0, t0, y0), at3(r0, t1, y0), at3(r1, t1, y1), at3(r1, t0, y1)];
      if (!r1) { b.quad('plain', cell.slice(0, 3), UV.slice(0, 3), DOME, 0.95); continue; }
      b.quad('plain', cell, UV, DOME, 1 - k * 0.01);
      const mid = [0, 1, 2].map((j) => cell.reduce((s, p) => s + p[j], 0) / 4), down = [C.x - mid[0], 4 - mid[1], C.z - mid[2]], far = Math.hypot(...down);
      const inset = (size, below, color) => b.quad('plain', cell.map((p) => p.map((v, j) => mid[j] + (v - mid[j]) * size + (down[j] / far) * below)), UV, color, 1);
      inset(0.7, 0.03, '#ddd7c6'); inset(0.48, 0.06, '#fbf8ef');
    }
  }
  ceilingOver(kit, Array.from({ length: 24 }, (_, i) => polar(WALL_R, i * 15)), 8.4);

  // The fireplace
  const FACE = -40.7, X = C.x;
  wall(X - 1.2, X + 1.2, 0, TOP, -41.2, FACE, HEARTH);
  b.box('tile', X - 1.2, X + 1.2, 0, 0.2, FACE, -40.3, '#6a6b70', { solid: true, under: false });
  b.box('plain', X - 0.8, X + 0.8, 0.3, 1.8, FACE, FACE + 0.01, '#1e1a18');
  for (let i = 0; i < 4; i++) {
    const y = 0.42 + i * 0.32;
    b.box('plain', X - 0.6, X + 0.6, y, y + 0.03, FACE, FACE + 0.1, '#3a332e');
    for (let k = 0; k < 7; k++) b.box('plain', X - 0.535 + k * 0.17, X - 0.485 + k * 0.17, y + 0.03, y + 0.1, FACE + 0.03, FACE + 0.08, '#ffb65a', { glow: true, under: false });
  }
  const carved = (points) => b.quad('plain', points.map(([u, y]) => [X + u, 3.6 + y, FACE + 0.012]), points.map(() => [0, 0]), '#8f8570', 1);
  const ringed = (r0, r1) => { for (let i = 0; i < 28; i++) { const p = (r, k) => [r * Math.cos((k * Math.PI) / 14), r * Math.sin((k * Math.PI) / 14)]; carved([p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)]); } };
  ringed(0.71, 0.75); ringed(0.56, 0.58);
  carved([[-0.03, -0.42], [0.03, -0.42], [0.07, 0.04], [-0.07, 0.04]]); carved([[-0.12, 0.07], [0.12, 0.07], [0.13, 0.17], [0, 0.42], [-0.13, 0.17]]);
  for (const x of [-2.35, 0.75]) d.plant(x, -40.75, { tall: 1.1 });

  // The stair behind the piers, up to a shut door; roped off
  const FOOT = 120, HEAD = 196, END = 214, STEPS = 26, FLOOR = 4.5, turn = (HEAD - FOOT) / STEPS, rise = FLOOR / STEPS;
  for (let i = 0; i < STEPS; i++) {
    const t = FOOT + i * turn, y = (i + 1) * rise, low = Math.max(0, y - 0.3);
    sector('plain', 6.35, 7.28, t, t + turn, low, y, '#e4d9c4'); sector('plain', 6.31, 6.35, t, t + turn, Math.max(0, low - 0.05), y + 0.02, BASE);
  }
  sector('plain', 6.35, 7.28, HEAD, END, 4.25, FLOOR, '#e4d9c4', {}, 9); sector('plain', 6.31, 6.35, HEAD, END, 4.2, FLOOR + 0.02, BASE, {}, 9);
  const step = (t) => FLOOR * Math.min(1, Math.max(0, (t - FOOT) / (HEAD - FOOT))) + 0.08, SPACING = 1.62; // degrees between the bars: 0.18 m
  for (let i = 0, t = FOOT + 0.8; t < END; i++, t += SPACING) { const tip = Math.min(END, t + (i % 2 ? 1.5 : -1.5)); d.beam(at3(6.33, t, step(t)), at3(6.33, tip, step(tip) + 0.9), 0.02, 0.03, RAIL); }
  for (let t = FOOT; t < END - 0.01; t += 3.8) { const u = Math.min(END, t + 3.8); d.beam(at3(6.33, t, step(t) + 0.93), at3(6.33, u, step(u) + 0.93), 0.06, 0.05, HANDRAIL, 'wood'); d.beam(at3(6.33, t, step(t) + 0.8), at3(6.33, u, step(u) + 0.8), 0.02, 0.03, RAIL); }
  d.beam(at3(6.33, END, 5.51), at3(WALL_R, END, 5.51), 0.06, 0.05, HANDRAIL, 'wood');
  for (let r = 6.33; r < WALL_R; r += 0.18) d.beam(at3(r, END, FLOOR), at3(r, END, 5.5), 0.02, 0.03, RAIL);
  const upstairs = d.at(...polar(WALL_R, 205), rad(205));
  upstairs('wood', -0.06, 0, FLOOR, 6.66, -0.53, 0.53, '#5f4a34'); upstairs('wood', -0.08, -0.06, FLOOR, 6.6, -0.47, 0.47, '#4a2c1c'); upstairs('plain', -0.14, -0.08, 5.48, 5.54, 0.3, 0.42, STEEL);
  for (let i = 0; i < 8; i++) { const a = FOOT + i * 9.5, c = a + 9.5; b.block([polar(6.3, a), polar(6.3, c), polar(WALL_R, c), polar(WALL_R, a)], 0, 5.5); }
  d.queue([[-3.64, -28.33], [-4.09, -27.44]]);

  // The table in the middle, with its white flowers
  const ring = (x, z, r, n = 12) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), z + r * Math.sin((i * 2 * Math.PI) / n)]);
  b.cylinder('wood', C.x, C.z, 0.75, 0.69, 0.75, HANDRAIL, { segments: 28 }).cylinder('wood', C.x, C.z, 0.13, 0.1, 0.69, PIER, { top: false, under: false }).cylinder('wood', C.x, C.z, 0.24, 0.3, 0.45, PIER).cylinder('wood', C.x, C.z, 0.3, 0, 0.1, PIER, { under: false });
  b.cylinder('plain', C.x, C.z, 0.17, 0.75, 1.02, '#4b3a30', { under: false }).cylinder('carpet', C.x, C.z, 0.25, 1.0, 1.16, '#4f7a42', { segments: 8 });
  for (let i = 0; i < 7; i++) {
    const t = i * 0.9 + 0.3, r = 0.14 + (i % 3) * 0.09, y = 1.36 + (i % 4) * 0.07, x = C.x + r * Math.cos(t), z = C.z + r * Math.sin(t);
    d.beam([C.x, 1.1, C.z], [x, y, z], 0.012, 0.012, '#5b6b3a'); b.box('plain', x - 0.045, x + 0.045, y - 0.03, y + 0.04, z - 0.045, z + 0.045, '#fbfaf6');
  }
  b.block(ring(C.x, C.z, 0.75), 0, 1.6);

  // Seats. Places are measured from the middle
  const lx = kit.facingX(0), lz = kit.facingZ(0), room = 'Lounge';
  function armchair(dx, dz, facing, wing) {
    const x = C.x + dx, z = C.z + dz;
    sofa(lx, x, z, { length: 0.8, depth: 0.8, color: wing ? RED : TUB, facing, base: wing ? '#3a2018' : '#8f5f30' });
    if (wing) { lx('carpet', x - facing * 0.4, x - facing * 0.26, 0.8, 1.12, z - 0.38, z + 0.38, RED); for (const s of [-1, 1]) lx('carpet', x - facing * 0.28, x - facing * 0.04, 0.6, 1.02, z + s * 0.3, z + s * 0.39, RED); }
    kit.seat(x + facing * 0.08, z, facing, 0, { room, via: [[x + facing * 0.7, z]] });
  }
  function couch(dx, dz, facing, length, seats) {
    const x = C.x + dx, z = C.z + dz, pitch = (length - 0.24) / seats;
    sofa(lz, z, x, { length, depth: 0.8, color: '#74201a', facing, seats, base: '#3a2018' });
    for (let i = 0; i < seats; i++) { const at = x + (i - (seats - 1) / 2) * pitch; kit.seat(at, z + facing * 0.08, 0, facing, { room, via: [[at, z + facing * 0.76]] }); }
  }
  function sideTable(dx, dz, h, top) {
    const x = C.x + dx, z = C.z + dz;
    b.cylinder('wood', x, z, 0.35, h - 0.05, h, top, { segments: 20 }).cylinder('wood', x, z, 0.07, 0.05, h - 0.05, PIER, { segments: 8, top: false, under: false }).cylinder('wood', x, z, 0.2, 0, 0.05, PIER, { segments: 12, under: false }).block(ring(x, z, 0.35, 10), 0, h);
  }
  for (const s of [-1, 1]) {
    couch(s * 2.4, -3.7, 1, 1.9, 3); sideTable(s * 2.4, -2.2, 0.5, '#e6dcc6'); armchair(s * 3.9, -2.2, -s, true); armchair(s * 1.05, -1.9, s, false);
    couch(s * 2.6, 3.5, -1, 1.6, 2); sideTable(s * 2.6, 2, 0.7, HANDRAIL); armchair(s * 4, 1.8, -s, true); armchair(s * 1.25, 1.8, s, false);
  }
  armchair(-3.4, 0, 1, true);
  for (const t of [30, 55, 245, 295, 325]) {
    sector('carpet', 6.75, 7.25, t - 5, t + 5, 0.33, 0.45, LEATHER); sector('wood', 6.85, 7.25, t - 4.6, t + 4.6, 0, 0.33, PIER, { top: false, under: false });
    b.block([polar(6.75, t - 5), polar(6.75, t + 5), polar(7.25, t + 5), polar(7.25, t - 5)], 0, 0.45);
    for (const s of [-1, 1]) kit.seat(...polar(6.95, t + s * 2.6), -Math.cos(rad(t)), -Math.sin(rad(t)), { room, via: [polar(5.2, t)] });
  }
  for (const t of [65, 340]) d.plant(...polar(6.75, t), { tall: 1.2 });
}

// ---------- the halls between ----------
function halls(kit, d) {
  const { b, wall, windowOn } = kit, slate = { ceiling: HALL, floor: 'tile', color: SLATE }, E = COURT.x1;
  const exit = (x, y, z, nx, nz) => b.picture(PICTURES.exit, x + nx * 0.09, y, z + nz * 0.09, nx, nz, 0.4, 0.2);

  // From the lounge east to the door
  kit.room(6.4, 12.3, -36, -31.8, slate);
  wall(6.2, 12.5, 0, HALL, -36.2, -36, CREAM); wall(6.2, 12.5, 0, HALL, -31.8, -31.6, CREAM); wall(12.3, 12.5, 0, HALL, -36, -31.8, CREAM);
  windowOn(12.3, -34.29, -1, 0, 1.8, 0.05, 2.5, { color: DARK }); exit(12.3, 2.75, -34.29, -1, 0);
  for (const z of [-35.6, -32.7]) windowOn(12.3, z, -1, 0, 0.7, 0.4, 3.2, { across: 1, up: 2, color: DARK });
  kit.shutDoor(9.3, -36, 0, 1); kit.shutDoor(9.3, -31.8, 0, -1);
  for (const z of [-35.5, -32.3]) d.plant(11.8, z, { tall: 1.4 });
  for (const x of [8, 10.5]) kit.light(x, C.z, HALL, 1.2, 0.2);

  // From the lounge south, and the wider hall before the food court
  kit.room(-4.3, 2.7, -27.25, -23.55, slate); kit.room(-4.3, E, -23.55, -15.7, slate);
  wall(-4.5, -4.3, 0, HALL, -27.5, -15.7); wall(2.7, 2.9, 0, HALL, -27.5, -23.55); wall(2.9, OUT, 0, HALL, -23.79, -23.55); wall(E, OUT, 0, HALL, -23.55, -15.7);
  windowOn(5.35, -23.55, 0, 1, 1.8, 0.05, 2.5, { color: DARK }); exit(5.35, 2.75, -23.55, 0, 1);
  for (const z of [-21.5, -17.9]) windowOn(E, z, -1, 0, 2.6, 0.3, 3.5, { across: 3, up: 2, color: '#c9bdae' });
  for (const z of [-22.3, -16.8]) kit.shutDoor(-4.3, z, 1, 0);
  d.cashier(-3, -19.5, 0, { length: 2.4, color: PIER }); d.sign(-4.3, 2.4, -19.5, 1, 0, 6, 1.8);
  wall(0.55, 1.05, 0, HALL, -19.75, -19.25);
  b.box('carpet', -0.2, 1.8, 0.35, 0.45, -16.35, -15.85, LEATHER).box('wood', -0.1, 1.7, 0, 0.35, -16.25, -15.9, PIER, { top: false, under: false }).blockBox(-0.2, 1.8, 0, 0.45, -16.35, -15.85);
  for (const x of [0.15, 0.8, 1.45]) kit.seat(x, -16.12, 0, -1, { room: 'North hall', via: [[x, -16.85]] });
  d.plant(2.25, -24.2); d.plant(6.15, -19.7); d.plant(-3.9, -15.99, { tall: 1.5 });
  for (const [x, z] of [[C.x, -26], [C.x, -24.2], [-1.5, -21.7], [4, -21.7], [-1.5, -17.7], [4, -17.7]]) kit.light(x, z, HALL, 1.2, 0.2);
}

// ---------- the food court ----------
function court(kit, d) {
  const { b, wall, windowOn } = kit, { x0: W, x1: E, z0: N, z1: S, grid, top } = COURT, open = { top: false, under: false };
  const flat = (material, x0, x1, z0, z1, y, color) => b.box(material, x0, x1, y - 0.05, y, z0, z1, color, { sides: false, under: false });

  // The shell and its floor
  wall(E, OUT, 0, top, -15.7, S + 0.25); wall(W - 0.25, W, 0, top, -15.7, S + 0.25); wall(W, E, 0, top, S, S + 0.25);
  kit.wallRun('x', -15.7, N, 0, top, W, E, [{ at: 4.5, w: 4.2, h: 3.2, frame: '#d8d4ca' }]);
  flat('plain', W, E, -15.7, -11.6, 0, CONCRETE); flat('plain', LOW.x0, E, -11.6, S, 0, CONCRETE);
  flat('plain', -7.1, LOW.x0, -11.6, S, 0, TAN); flat('tile', W, -7.1, -11.6, S, 0, '#a9a8a4');
  for (const [z0, z1] of [[-6, -1], [5, 10]]) flat('plain', -4.9, 1.4, z0, z1, 0.004, RUST);

  // The ceiling: black, and white grids hung under it
  b.box('plain', W, E, top, top + 0.02, -15.7, S, BLACK, { sides: false, top: false });
  kit.ceilings.push({ ring: [{ x: W, z: -15.7 }, { x: W, z: S }, { x: E, z: S }, { x: E, z: -15.7 }], height: grid });
  const from = N + 0.1, to = S - 0.1, noTop = { top: false }, STRIPS = Array.from({ length: 8 }, (_, i) => -6.3 + i * 1.6);
  STRIPS.forEach((x, i) => {
    for (const s of [-0.46, 0.46]) b.box('plain', x + s - 0.04, x + s + 0.04, grid, grid + 0.1, from, to, GRID, noTop);
    for (const s of [-0.21, 0, 0.21]) b.box('plain', x + s - 0.02, x + s + 0.02, grid + 0.02, grid + 0.08, from, to, '#d6d6d1', noTop);
    for (let z = from + 0.25; z < to; z += 0.5) b.box('plain', x - 0.42, x + 0.42, grid + 0.02, grid + 0.08, z - 0.02, z + 0.02, '#d6d6d1', noTop);
    if (i < STRIPS.length - 1) for (let z = from + 0.6; z < to; z += 1.2) b.box('plain', x + 0.5, x + 1.1, grid + 0.01, grid + 0.09, z - 0.03, z + 0.03, GRID, noTop);
  });
  for (const x of [-3.9, -0.7, 2.5, 5.7]) for (let z = -13; z < 18.3; z += 4.8) kit.light(x, z, grid, 0.2, 1.4);

  // The plaza side
  const pale = '#c9bdae', exit = (z) => b.picture(PICTURES.exit, E - 0.09, 2.86, z, -1, 0, 0.44, 0.22);
  for (const z of [-14.2, -10.6, -6.9, -3.3, 0.3, 15]) windowOn(E, z, -1, 0, 2.6, 0.3, 3.7, { across: 3, up: 2, color: pale });
  for (const { z } of DOORS.slice(0, 3)) {
    windowOn(E, z, -1, 0, 1.8, 0.05, 2.5, { across: 2, up: 1, color: pale }); windowOn(E, z, -1, 0, 1.8, 2.6, 3.7, { across: 2, color: pale }); exit(z);
    b.box('plain', E - 0.12, E - 0.07, 1, 1.05, z - 0.75, z + 0.75, STEEL);
  }
  // The low walls: striped wood, a block of frosted glass, planting on the rest
  for (const [z0, z1, m] of [[-9.5, -4, -6.75], [-2, 3, 0.5], [5, 10.3, 7.65], [12.3, 15.6, 13.95]]) {
    const { x0, x1 } = LOW, half = 1.1;
    b.box('wood', x0, x1, 0.12, 1, z0, z1, STRIPED, { under: false }).box('plain', x0 - 0.008, x1 + 0.008, 0, 0.12, z0 - 0.008, z1 + 0.008, STEEL, { under: false }).blockBox(x0, x1, 0, 1.3, z0, z1);
    b.box('plain', x0 + 0.04, x1 - 0.04, 1, 2, m - half, m + half, '#e2e0cf', open).box('plain', x0 + 0.04, x1 - 0.04, 2, grid, m - half, m + half, FROST, open).blockBox(x0, x1, 1, grid, m - half, m + half);
    for (const y of [1, 1.97, 2.97, grid - 0.05]) b.box('plain', x0 + 0.02, x1 - 0.02, y, y + 0.05, m - half - 0.02, m + half + 0.02, FRAME);
    for (const e of [-half, -0.35, 0.45, half]) for (const x of [x0 + 0.045, x1 - 0.045]) b.box('plain', x - 0.025, x + 0.025, 1, grid, m + e - 0.025, m + e + 0.025, FRAME, open);
    for (const [a, c] of [[z0 + 0.05, m - half - 0.05], [m + half + 0.05, z1 - 0.05]]) {
      if (c - a < 0.3) continue;
      b.box('plain', x0 + 0.04, x1 - 0.04, 1, 1.14, a, c, WHITE_TOP);
      for (let i = 0, n = Math.round((c - a) / 0.22); i < n; i++) { const z = a + ((i + 0.5) * (c - a)) / n, h = 1.26 + ((i * 5) % 3) * 0.05; b.box('carpet', x0 + 0.05 - (i % 2) * 0.04, x1 - 0.05 + ((i + 1) % 2) * 0.04, 1.12, h, z - 0.12, z + 0.12, ['#4f7a42', '#5f8c4b', '#446e3a'][i % 3], { under: false }); }
    }
  }
  for (const [z0, z1] of [[-9.6, -7.9], [-2.1, -0.6], [4.9, 6.5], [12.2, 12.8]]) d.beam([3.6, 4.3, z0], [3.6, 1.9, z1], 0.35, 0.35, '#4a4644');

  // Tables
  const room = 'Dining court', chairs = { style: 'shell', color: '#2a2826', leg: '#b5b8ba' }, look = { top: WHITE_TOP, base: STEM, chairs, room };
  // The booth of the Village's hall: (x, z) the seat on the bench; its table and a chair stand toward `angle`. side: the way round the table to the bench
  function booth(x, z, angle, side, width, color) {
    const put = d.at(x, z, angle), w = width / 2;
    put('plain', -0.34, 0.24, 0.12, 0.45, -w, w, color); put('plain', -0.34, 0.16, 0, 0.12, -w, w, '#201d1c', open); put('plain', -0.37, -0.2, 0.45, 1.04, -w, w, color);
    put('wood', 0.47, 1.12, 0.71, 0.75, -0.32, 0.32, WHITE_TOP); put('plain', 0.76, 0.83, 0.04, 0.71, -0.035, 0.035, STEM, open); put('plain', 0.57, 1.02, 0, 0.04, -0.22, 0.22, STEM, { under: false });
    d.chair(put, 1.35, 0, { facing: -1, ...chairs });
    put.block(0.47, 1.43, 0, 0.85, -0.32, 0.32);
    const seat = (a, face, via) => { const [sx, sz] = put.spot(a, 0), [dx, dz] = put.dir(face, 0); kit.seat(sx, sz, dx, dz, { room, via: via.map(([u, e]) => put.spot(u, e)) }); };
    seat(0, 1, [[1.32, side * 0.76], [0.62, side * 0.58]]); seat(1.35, -1, [[2, 0]]);
  }
  let shade = 0;
  for (const row of [[-8.3, -6.75, -5.2], [-1.05, 0.5, 2.05], [6.1, 7.65, 9.2], [13.2, 14.75]]) {
    for (const z of row) booth(3.05, z, TO_WEST, 1, 1.34, BENCHES[shade++ % BENCHES.length]);
    b.blockBox(2.98, LOW.x0, 0, 1, row[0] - 0.67, row.at(-1) + 0.67); // the benches, as one piece
  }
  for (const z of [-10.6, -8.3, -6, -3.7, -1.4, 0.9, 14.2]) d.longTable(6.15, z, { ...look, angle: Math.PI / 2, length: 0.75, width: 0.7, seats: 1, napkins: false });
  for (const z of [-7.9, -4.5, -1.1, 2.3, 5.7, 9.1, 12.5, 15.9]) d.longTable(-3.5, z, { ...look, length: 2.4, width: 0.76, seats: 4 });
  for (const z of [-8.2, -5.6, -3, -0.4, 2.2, 7.4, 10, 12.6, 15.2]) d.roundTable(-0.5, z, { ...look, radius: 0.5, seats: 4, turn: Math.PI / 4, napkins: false }); // none at 4.8: the way in from the doors

  // The counters along the back
  const dark = { front: { color: SURROUND, stripe: '#d9d5cb' }, top: '#4b4844' };
  for (const z of [-10.5, -3.5, 3.5, 10.5]) wall(W, -6.9, 0, top, z - 0.2, z + 0.2, SURROUND);
  ['#c8693a', '#5f7f4a', '#8e2b2b'].forEach((color, i) => {
    const z = -7 + 7 * i;
    d.counter(-7.6, z, { ...dark, length: 6.52 }); d.kitchenLine(-11, z, { length: 6.4 });
    b.box('tile', W, W + 0.02, 0.94, top, z - 3.3, z + 3.3, color).box('plain', -7.3, -6.9, 2.7, 3.7, z - 3.3, z + 3.3, SURROUND);
    d.sign(-6.9, 3.2, z, 1, 0, i, 1.8);
    for (const e of [-2, 0, 2]) d.screen(-8.3, z + e, 0, { y: 2.05, ceiling: grid });
  });
  // Pizza, at the north end
  wall(1.9, 2.2, 0, grid, N, -11.6, SURROUND);
  d.counter(-2.5, -12.2, { ...dark, angle: TO_SOUTH, length: 8.72 }); d.kitchenLine(-2.5, -15.1, { angle: TO_SOUTH, length: 8 });
  b.box('tile', -6.9, 1.9, 0.94, top, N, N + 0.02, '#c8693a').box('plain', -6.9, 1.9, 2.7, 3.7, -12.3, -11.9, SURROUND);
  d.sign(-2.4, 3.2, -11.9, 0, 1, 3, 2);
  for (const x of [-5, -2.4, 0.2]) d.screen(x, -12.9, TO_SOUTH, { y: 2.05, ceiling: grid });
  // Coffee, at the end of the window aisle
  wall(3, 3.3, 0, grid, 16.7, S, SURROUND);
  d.counter(4.95, 17.3, { angle: TO_NORTH, length: 3.22, pans: false, front: { color: COFFEE, material: 'plain' }, top: '#d9d5cb' }); d.kitchenLine(4.95, 19.05, { angle: TO_NORTH, length: 3.2 });
  b.box('tile', 3.3, E, 0.94, top, S - 0.02, S, '#d8c9ac').box('plain', 3.3, E, 2.7, 3.7, 17, 17.4, COFFEE);
  d.sign(4.95, 3.2, 17, 0, -1, 4, 1.8);

  // What is shut: the kitchen store, the restrooms, the south half of the building
  wall(W, -6.9, 0, top, N, -10.7); wall(W, -6.9, 0, top, 10.7, S);
  for (const z of [16.9, 18.4]) kit.shutDoor(-6.9, z, 1, 0);
  d.sign(-6.9, 2.6, 17.65, 1, 0, 7, 1.4);
  for (const x of [-1.98, -1.02]) kit.shutDoor(x, S, 0, -1, { color: '#6b4a33' });

  // Drinks, bins and a plant
  const drinks = d.sideCounter(-6.55, 13, { length: 4, color: STRIPED, top: '#d9d5cb' });
  d.sodaMachine(drinks, -1.3); d.sodaMachine(drinks, -0.3); d.coffeeUrns(drinks, 0.8); d.sign(-6.9, 2.6, 13, 1, 0, 5, 1.4);
  for (const [x, z] of [[-6.6, 15.75], [2.6, 17]]) b.box('plain', x - 0.25, x + 0.25, 0, 1.1, z - 0.25, z + 0.25, '#5b5e63', { solid: true }).box('plain', x - 0.16, x + 0.16, 1.1, 1.11, z - 0.16, z + 0.16, BLACK);
  d.plant(2.5, 19);
}
