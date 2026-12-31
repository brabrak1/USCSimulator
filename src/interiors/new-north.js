// Inside New North Residential College (usc/EVK): the lobby, the stairs and
// elevator, and one floor of dorm rooms.
//
// What it is based on:
//   * The lobby's materials and furniture are from USC Housing's photographs of
//     it: slate tile, honey-wood columns with glowing sconces, the curved front
//     desk, the wall of mailboxes, the stone fireplace with the television,
//     green striped armchairs on a green rug, white bar tables, black sofas.
//   * The bedrooms follow USC Housing's drawings of this building's double and
//     single: wardrobes along the hall wall, beds with their heads at the
//     window, a desk at the foot of each, the refrigerator between them.
// What is made up: where things stand in the lobby (no floor plan of it was
// found), the stairs and elevator, the upstairs hall, and the room numbers.
//
// All numbers are campus-grid meters (landmarks/campus-grid.js), inside the
// south wing drawn by landmarks/newnorth.js: x from the street to the
// courtyard, z along the wing.
import { createKit, createFrame, finishPlan, insideDoors, outsideDoors, rect, WHITE, CEILING, HONEY, DARK, STEEL, LIGHT, LAMP } from './kit.js';
import { PICTURES } from './textures.js';
import { chair, sofa } from './furniture.js';
import { dormRoom } from './dorm-room.js';
import { CAMPUS_GRID } from '../landmarks/campus-grid.js';

const X0 = 195, X1 = 207, Z0 = 232.7, Z1 = 270.8; // inner faces of the wing's outside walls
const ENTRY = { x: 197.2, z0: 246, z1: 257.3, doors: [247.95, 251.65, 255.35] }; // the recessed front doors
const FLOOR2 = 3.6, LOW_CEILING = 3.3, TOP = 6.4;
const HALL = { x0: 200.2, x1: 202 }; // the upstairs hall, between its walls
const T = 0.1; // thickness of an inside wall
const CORE = { z0: 240, stair: 242.8, lift0: 242.9, z1: 245.2, landing: 205.6, foot: 202.7, middle: 241.45 };
const LOUNGE = { z0: CORE.z1 + T, z1: 252.6 };
const LIFT = { x: 203.2, z: (CORE.lift0 + CORE.z1) / 2 };

const SLATE = '#a59f97';
const FRONT_DOORS = ENTRY.doors.map((z) => ({ x: ENTRY.x, z, in: [1, 0] })), frame = createFrame(CAMPUS_GRID);

export function buildNewNorth() {
  const kit = createKit({ levels: [[0, LOW_CEILING], [FLOOR2, TOP]] });
  const { b, walk, ceilings, wall, windowOn, facingX, facingZ } = kit;
  // A wall along z with doorways: [{ z, w, h }]
  const wallWithDoors = (x0, x1, y0, y1, z0, z1, doors, color) => kit.wallRun('z', x0, x1, y0, y1, z0, z1, doors.map((d) => ({ ...d, at: d.z })), color);

  // ---------- the shell ----------
  b.box('tile', X0, X1, -0.1, 0, Z0, Z1, SLATE, { sides: false, under: false });
  const slab = [[X0, CORE.foot, Z0, Z1], [CORE.foot, X1, Z0, CORE.z0], [CORE.foot, X1, CORE.stair, Z1]]; // the floor upstairs, open over the stairs
  for (const [x0, x1, z0, z1] of slab) {
    b.box('plain', x0, x1, LOW_CEILING, LOW_CEILING + 0.02, z0, z1, CEILING, { sides: false, top: false, glow: true });
    b.box('carpet', x0, x1, FLOOR2 - 0.02, FLOOR2, z0, z1, '#8d8172', { sides: false, under: false });
    walk.push({ ring: rect(x0, x1, z0, z1), y: FLOOR2, deck: FLOOR2 - LOW_CEILING });
  }
  b.box('plain', X0, X1, TOP, TOP + 0.02, Z0, Z1, CEILING, { sides: false, top: false, glow: true });
  ceilings.push({ ring: rect(X0, X1, Z0, Z1), height: TOP });
  wall(X0 - 0.2, X0, 0, TOP, Z0, ENTRY.z0); wall(X0 - 0.2, X0, 0, TOP, ENTRY.z1, Z1); wall(X0 - 0.2, X0, LOW_CEILING, TOP, ENTRY.z0, ENTRY.z1);
  wall(X1, X1 + 0.2, 0, TOP, Z0, Z1);
  wall(X0 - 0.2, X1 + 0.2, 0, TOP, Z0 - 0.2, Z0); wall(X0 - 0.2, X1 + 0.2, 0, TOP, Z1, Z1 + 0.2);
  // The front doors, set back from the street
  wall(X0, ENTRY.x, 0, LOW_CEILING, ENTRY.z0 - 0.1, ENTRY.z0); wall(X0, ENTRY.x, 0, LOW_CEILING, ENTRY.z1, ENTRY.z1 + 0.1);
  wall(ENTRY.x - 0.2, ENTRY.x, 0, LOW_CEILING, ENTRY.z0, ENTRY.z1);
  for (const z of ENTRY.doors) {
    windowOn(ENTRY.x, z, 1, 0, 2.9, 0.06, 2.95, { across: 2, color: DARK });
    b.box('plain', ENTRY.x, ENTRY.x + 0.07, 2.2, 2.28, z - 1.45, z + 1.45, DARK);
    for (const side of [-1, 1]) b.box('plain', ENTRY.x + 0.07, ENTRY.x + 0.12, 1.0, 1.06, z + side * 0.2, z + side * 1.2, STEEL);
  }
  b.picture(PICTURES.exit, ENTRY.x + 0.09, 2.62, ENTRY.doors[1], 1, 0, 0.6, 0.3);
  b.box('carpet', ENTRY.x + 0.05, ENTRY.x + 1.7, 0, 0.012, ENTRY.z0 + 0.5, ENTRY.z1 - 0.5, '#55565a');

  // ---------- the lobby ----------
  for (const [z0, z1] of [[Z0 + 0.5, 239], [239.6, 245.4], [258, 264], [264.6, 270.2]]) windowOn(X0, (z0 + z1) / 2, 1, 0, z1 - z0, 0.3, 3.0, { across: 3, up: 1 });
  b.box('plain', X0, X0 + 0.1, 0, 0.3, Z0, ENTRY.z0, DARK).box('plain', X0, X0 + 0.1, 0, 0.3, ENTRY.z1, Z1, DARK);
  for (const [z0, z1] of [[Z0, CORE.z0 - T], [CORE.z1 + T, 246.9], [254.3, Z1]]) b.box('plain', X1 - 0.03, X1, 0, 0.14, z0, z1, DARK);

  // Columns wrapped in wood, a lamp on two faces
  for (const [x, z] of [[198.9, 240], [198.9, 259.2], [198.9, 264.4], [204.2, 256.2]]) {
    b.box('wood', x - 0.42, x + 0.42, 0.16, 2.35, z - 0.42, z + 0.42, HONEY);
    b.box('plain', x - 0.4, x + 0.4, 0, 0.16, z - 0.4, z + 0.4, DARK).box('plain', x - 0.4, x + 0.4, 2.35, LOW_CEILING, z - 0.4, z + 0.4, WHITE);
    for (const y of [0.85, 1.6, 2.33]) b.box('plain', x - 0.425, x + 0.425, y, y + 0.018, z - 0.425, z + 0.425, '#d9d5cc');
    b.blockBox(x - 0.42, x + 0.42, 0, LOW_CEILING, z - 0.42, z + 0.42);
    b.box('plain', x - 0.5, x + 0.5, 1.72, 2.12, z - 0.11, z + 0.11, LAMP, { glow: true }).box('plain', x - 0.11, x + 0.11, 1.72, 2.12, z - 0.5, z + 0.5, LAMP, { glow: true });
  }

  // The front desk: a curve of honey wood under a dark counter, with the office behind it
  const D = { x: 208.3, z: 250.6, r: 5.7, half: 0.62 }, arc = (r, t) => [D.x - r * Math.cos(t), D.z + r * Math.sin(t)];
  const N = 14, turn = (i) => -D.half + (2 * D.half * i) / N;
  for (let i = 0; i < N; i++) {
    const strip = (r0, r1) => [arc(r0, turn(i)), arc(r0, turn(i + 1)), arc(r1, turn(i + 1)), arc(r1, turn(i))];
    b.prism('wood', strip(D.r, D.r - 0.12), 0.12, 1.04, HONEY).prism('plain', strip(D.r - 0.03, D.r - 0.12), 0, 0.12, DARK);
    b.prism('plain', strip(D.r + 0.1, D.r - 0.5), 1.04, 1.1, '#4b4d52').prism('plain', strip(D.r + 0.005, D.r - 0.02), 0.62, 0.635, '#e3ddd0');
    b.prism('plain', strip(D.r - 0.5, D.r - 1.1), 0.72, 0.76, '#5a5c60');
  }
  const front = Array.from({ length: N + 1 }, (_, i) => arc(D.r + 0.1, turn(i)));
  b.block([...front, [X1, front[N][1]], [X1, front[0][1]]], 0, 1.1);
  for (const [, z] of [front[0], front[N]]) b.box('wood', front[0][0] + 0.1, X1, 0, 1.04, z - 0.06, z + 0.06, HONEY).box('plain', front[0][0], X1, 1.04, 1.1, z - 0.14, z + 0.14, '#4b4d52');
  b.box('wood', X1 - 0.05, X1, 0, LOW_CEILING, 246.9, 254.3, '#dba05c');
  for (let i = 0; i < 5; i++) b.box('wood', X1 - 0.4, X1 - 0.05, 1.75, 2.5, 247.7 + i * 1.22, 248.88 + i * 1.22, HONEY);
  b.box('plain', X1 - 0.6, X1 - 0.05, 0, 0.95, 247.7, 253.8, '#d8d3c7');
  b.picture(PICTURES.desk, X1 - 0.07, 2.85, D.z, -1, 0, 2.6, 0.65);
  for (const [t, turnBy] of [[-0.3, 0], [0.12, 0], [0.42, 0]]) { // screens, their backs to the visitor
    const [x, z] = arc(D.r - 0.78, t + turnBy);
    b.box('plain', x - 0.03, x + 0.03, 0.92, 1.28, z - 0.27, z + 0.27, '#1f2226').box('plain', x - 0.04, x + 0.04, 0.76, 0.94, z - 0.03, z + 0.03, DARK);
    chair(facingX(0), x + 0.85, z, { color: '#4d5a72', facing: -1, seat: 0.5 });
  }
  for (const [x, z] of [[204.6, 248.6], [204.2, 250.6], [204.6, 252.6]]) b.cylinder('plain', x, z, 0.55, 3.16, LOW_CEILING, WHITE, { segments: 28 }).cylinder('plain', x, z, 0.45, 3.13, 3.16, LIGHT, { glow: true, segments: 28 });
  b.box('plain', HALL.x1 + 0.1, HALL.x1 + 0.16, 2.72, 3.12, 248.6, 252.6, '#990000', { glow: true }).picture(PICTURES.welcome, HALL.x1 + 0.09, 2.92, D.z, -1, 0, 1.6, 0.4); // hung over the counter
  for (const z of [248.8, 252.4]) b.box('plain', HALL.x1 + 0.12, HALL.x1 + 0.14, 3.12, LOW_CEILING, z - 0.01, z + 0.01, STEEL);

  // The fireplace, with wood panels either side and the television over it
  const F = 201;
  b.box('wood', X0 + 0.4, X1 - 0.4, 0.12, 2.75, Z1 - 0.06, Z1, HONEY).box('plain', X0, X1, 0, 0.12, Z1 - 0.08, Z1, DARK);
  for (const x of [196.8, 198.2, 203.8, 205.2]) b.box('plain', x - 0.008, x + 0.008, 0.12, 2.75, Z1 - 0.07, Z1, '#e3ddd0');
  wall(F - 1.7, F + 1.7, 0, LOW_CEILING, Z1 - 0.45, Z1, '#ffffff', 'stone');
  b.box('plain', F - 1.0, F + 1.0, 0.16, 0.88, Z1 - 0.47, Z1 - 0.4, '#17171a').box('plain', F - 0.8, F + 0.8, 0.18, 0.24, Z1 - 0.49, Z1 - 0.47, '#ff8b3d', { glow: true });
  for (let i = 0; i < 7; i++) b.prism('plain', [[F - 0.78 + i * 0.22, Z1 - 0.48], [F - 0.66 + i * 0.22, Z1 - 0.475], [F - 0.54 + i * 0.22, Z1 - 0.48]], 0.24, 0.42 + (i % 3) * 0.09, i % 2 ? '#ffb347' : '#ff7a2f', { glow: true });
  b.box('stone', F - 1.15, F + 1.15, 1.02, 1.16, Z1 - 0.62, Z1 - 0.45, '#ffffff');
  b.box('plain', F - 0.72, F + 0.72, 1.55, 2.38, Z1 - 0.53, Z1 - 0.45, '#141518').picture(PICTURES.fightOn, F, 1.965, Z1 - 0.54, 0, -1, 1.36, 0.74);
  b.cylinder('plain', F, 266.6, 1.7, 3.02, LOW_CEILING, WHITE, { segments: 40 }).cylinder('plain', F, 266.6, 0.3, 2.86, 3.02, LIGHT, { glow: true });

  // The mailboxes
  b.box('mail', X1 - 0.07, X1, 0.55, 2.0, 259, 267.4, '#c9cdd1').box('plain', X1 - 0.09, X1, 0.5, 0.55, 258.95, 267.45, STEEL).box('plain', X1 - 0.09, X1, 2.0, 2.05, 258.95, 267.45, STEEL);
  b.picture(PICTURES.notices, X1 - 0.02, 1.6, 257.2, -1, 0, 1.6, 0.8);

  // Around the fire: black sofa, ottomans, tub chairs; white bar tables behind
  const lx = facingX(0), lz = facingZ(0);
  b.box('carpet', F - 2.6, F + 2.6, 0, 0.014, 264.9, 268.9, '#6f7b4e').box('carpet', F - 2.6, F - 0.6, 0.014, 0.018, 264.9, 268.9, '#a9a04e').box('carpet', F + 1.1, F + 1.9, 0.014, 0.018, 264.9, 268.9, '#44484b');
  sofa(lz, 265.2, F, { length: 2.4, depth: 0.9, color: '#3b3836', seats: 3 });
  for (const x of [F - 0.6, F + 0.6]) { b.box('carpet', x - 0.42, x + 0.42, 0.14, 0.42, 266.6, 267.4, '#3b3836', { solid: true }); }
  for (const side of [-1, 1]) sofa(lx, F + side * 2.35, 267.3, { length: 0.85, depth: 0.8, color: '#8d8062', facing: -side });
  for (const x of [199.9, 202.5]) {
    const z = 261.6;
    b.cylinder('plain', x, z, 0.5, 1.02, 1.06, '#fbfaf7', { segments: 24 }).cylinder('plain', x, z, 0.04, 0.03, 1.02, STEEL).cylinder('plain', x, z, 0.28, 0, 0.03, STEEL);
    b.blockBox(x - 0.32, x + 0.32, 0, 1.06, z - 0.32, z + 0.32);
    for (const [dx, dz] of [[0, -0.75], [0, 0.75]]) {
      b.cylinder('plain', x + dx, z + dz, 0.2, 0.72, 0.77, '#f4f3ef').box('plain', x - 0.19, x + 0.19, 0.77, 1.02, z + dz * 1.24 - 0.02, z + dz * 1.24 + 0.02, '#f4f3ef');
      b.cylinder('plain', x + dx, z + dz, 0.03, 0.03, 0.72, STEEL, { segments: 8 }).cylinder('plain', x + dx, z + dz, 0.2, 0, 0.03, STEEL);
      b.blockBox(x - 0.17, x + 0.17, 0, 0.8, z + dz - 0.17, z + dz + 0.17);
    }
  }

  // Green armchairs on their rug, at the other end
  b.box('carpet', 196, 201.6, 0, 0.014, 233.5, 238.9, '#7c8450').box('carpet', 196, 197.6, 0.014, 0.018, 233.5, 238.9, '#4a4f45').box('carpet', 199.2, 200.4, 0.014, 0.018, 233.5, 238.9, '#b7ad58');
  for (const z of [234.6, 237.5]) for (const [x, facing] of [[196.9, 1], [200.6, -1]]) { sofa(lx, x, z, { length: 0.9, depth: 0.85, color: '#75803c', facing }); kit.seat(x + facing * 0.08, z, facing, 0, { room: 'Lobby', via: [[x + facing * 0.72, z]] }); }
  for (const z of [234.6, 237.5]) { b.cylinder('plain', 198.75, z, 0.36, 0.52, 0.55, '#fbfaf7', { segments: 24 }).cylinder('plain', 198.75, z, 0.03, 0.02, 0.52, DARK, { segments: 8 }).cylinder('plain', 198.75, z, 0.24, 0, 0.02, DARK); b.blockBox(198.5, 199, 0, 0.55, z - 0.25, z + 0.25); }
  // The tabletop video game, and the notice board beside it
  b.box('plain', 204, 204.9, 0.1, 0.72, 235.4, 236.4, '#202226', { solid: true }).box('plain', 204.15, 204.75, 0.72, 0.73, 235.6, 236.2, '#4fc3e8', { glow: true }).box('plain', 203.95, 204.95, 0.68, 0.72, 235.35, 236.45, '#990000');
  chair(lz, 234.85, 204.45, { facing: 1, color: '#990000' }); chair(lz, 236.95, 204.45, { facing: -1, color: '#990000' });
  b.picture(PICTURES.notices, X1 - 0.02, 1.6, 236, -1, 0, 2.4, 1.2);
  b.picture(PICTURES.fightOn, 199, 1.8, Z0 + 0.02, 0, 1, 2.4, 1.2);
  const plant = (x, z, y = 0) => {
    b.cylinder('plain', x, z, 0.2, y, y + 0.42, '#d8d3c7').blockBox(x - 0.2, x + 0.2, y, y + 0.8, z - 0.2, z + 0.2);
    for (let i = 0; i < 9; i++) { const t = i * 2.4, r = 0.12 + (i % 3) * 0.1, px = x + r * Math.cos(t), pz = z + r * Math.sin(t); b.box('plain', px - 0.09, px + 0.09, y + 0.42 + (i % 4) * 0.13, y + 0.66 + (i % 4) * 0.17, pz - 0.09, pz + 0.09, ['#4f7d42', '#3e6b38', '#659152'][i % 3]); }
  };
  plant(195.6, 258); plant(206.4, 233.3); plant(197.7, 245.4); plant(206.4, 268.6);
  // Square ceiling lights
  for (const x of [197.6, 201]) for (const z of [234.6, 238, 243, 247.6, 251.6, 255.6, 259.4, 262.8]) b.box('plain', x - 0.3, x + 0.3, LOW_CEILING - 0.015, LOW_CEILING, z - 0.3, z + 0.3, LIGHT, { glow: true });
  for (const z of [234.6, 238, 258.5, 263]) b.box('plain', 204.4, 205, LOW_CEILING - 0.015, LOW_CEILING, z - 0.3, z + 0.3, LIGHT, { glow: true });

  // ---------- the stairs and the elevator ----------
  const lower = { z: (CORE.middle + CORE.stair) / 2 + 0.02, w: 1.24, h: 2.3 }, upper = { z: (CORE.z0 + CORE.middle) / 2 - 0.02, w: 1.24, h: 2.2 }, lift = { z: LIFT.z, w: 1.2, h: 2.15, frame: '#8d9196' };
  wallWithDoors(HALL.x1, HALL.x1 + T, 0, LOW_CEILING, CORE.z0 - T, CORE.z1 + T, [lower, lift], '#dcd6c9');
  wallWithDoors(HALL.x1, HALL.x1 + T, FLOOR2, TOP, CORE.z0 - T, CORE.z1 + T, [upper, lift], '#dcd6c9');
  wall(HALL.x1, X1, 0, TOP, CORE.z0 - T, CORE.z0); wall(HALL.x1, X1, 0, TOP, CORE.stair, CORE.lift0); wall(HALL.x1, X1, 0, TOP, CORE.z1, CORE.z1 + T);
  wall(CORE.foot, CORE.landing, 0, TOP, CORE.middle - 0.05, CORE.middle + 0.05, '#dcd6c9');
  wall(CORE.foot - 0.05, CORE.foot, 0, LOW_CEILING, CORE.z0, CORE.middle); wall(CORE.foot - 0.05, CORE.foot, LOW_CEILING, TOP, CORE.middle, CORE.stair);
  const half = FLOOR2 / 2, STEPS = 10, run = (CORE.landing - CORE.foot) / STEPS;
  for (let i = 0; i < STEPS; i++) {
    const x = CORE.foot + i * run, step = (y, z0, z1) => { b.box('plain', x, x + run, 0, y, z0, z1, '#9b958c', { under: false }).box('plain', x, x + run, y, y + 0.004, z0, z1, i % 2 ? '#a7a198' : '#9f998f', { sides: false, under: false }); };
    step(((i + 1) * half) / STEPS, CORE.middle + 0.05, CORE.stair);
    step(FLOOR2 - (i * half) / STEPS, CORE.z0, CORE.middle - 0.05);
  }
  b.box('plain', CORE.landing, X1, 0, half, CORE.z0, CORE.stair, '#9b958c');
  walk.push({ ring: rect(CORE.landing, X1, CORE.z0, CORE.stair), y: half });
  walk.push({ ring: rect(CORE.foot, CORE.landing, CORE.middle, CORE.stair), ramp: { from: { x: CORE.foot, z: 242 }, to: { x: CORE.landing, z: 242 }, y0: 0, y1: half } });
  walk.push({ ring: rect(CORE.foot, CORE.landing, CORE.z0, CORE.middle), ramp: { from: { x: CORE.foot, z: 241 }, to: { x: CORE.landing, z: 241 }, y0: FLOOR2, y1: half } });
  const rail = (y0, y1, z, n) => { // a handrail along a flight, seen from its own side
    const p = [[CORE.foot, y0, z], [CORE.landing, y1, z], [CORE.landing, y1 + 0.06, z], [CORE.foot, y0 + 0.06, z]];
    b.quad('plain', n > 0 ? p : [...p].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], DARK, 1);
  };
  rail(0.9, half + 0.9, CORE.stair - 0.03, -1); rail(0.9, half + 0.9, CORE.middle + 0.08, 1); rail(FLOOR2 + 0.9, half + 0.9, CORE.z0 + 0.03, 1); rail(FLOOR2 + 0.9, half + 0.9, CORE.middle - 0.08, -1);
  b.box('plain', 205.8, 206.6, TOP - 0.02, TOP, 240.6, 242.2, LIGHT, { glow: true });
  windowOn(X1, 241.4, -1, 0, 1.6, 3.4, 5.4, { across: 2, up: 1 });
  for (const y of [0, FLOOR2]) {
    b.picture(PICTURES.stairs, HALL.x1 - 0.02, y + 2.5, y ? upper.z : lower.z, -1, 0, 0.8, 0.4).picture(PICTURES.elevator, HALL.x1 - 0.02, y + 2.42, lift.z, -1, 0, 0.8, 0.4);
    b.box('plain', HALL.x1 - 0.03, HALL.x1, y + 1.0, y + 1.25, lift.z + 0.8, lift.z + 0.92, STEEL).box('plain', HALL.x1 - 0.04, HALL.x1 - 0.03, y + 1.1, y + 1.15, lift.z + 0.835, lift.z + 0.885, LAMP, { glow: true });
    // The car: steel walls, a rail, a lit ceiling
    wall(204.4, 204.5, y, y + 2.9, CORE.lift0, CORE.z1, '#b9b3a8');
    b.box('wood', 204.36, 204.4, y + 0.15, y + 2.3, CORE.lift0 + 0.1, CORE.z1 - 0.1, HONEY).box('plain', 204.28, 204.33, y + 0.92, y + 0.97, CORE.lift0 + 0.15, CORE.z1 - 0.15, STEEL);
    for (const [z0, z1] of [[CORE.lift0, CORE.lift0 + 0.03], [CORE.z1 - 0.03, CORE.z1]]) b.box('plain', HALL.x1 + T, 204.4, y, y + 2.5, z0, z1, STEEL);
    b.box('plain', HALL.x1 + T, 204.4, y + 0.002, y + 0.008, CORE.lift0, CORE.z1, '#5c5f64', { sides: false, under: false }).box('plain', HALL.x1 + T, 204.4, y + 2.5, y + 2.52, CORE.lift0, CORE.z1, '#d3d6d8', { glow: true });
    b.box('plain', 202.8, 203.8, y + 2.47, y + 2.5, lift.z - 0.6, lift.z + 0.6, LIGHT, { glow: true });
    ceilings.push({ ring: rect(HALL.x1 + T, 204.4, CORE.lift0, CORE.z1), height: y + 2.47 });
  }

  // ---------- upstairs: the hall ----------
  const F2 = FLOOR2, rooms = [];
  const west = 10, wide = (Z1 - Z0) / west, east = 5, deep = (Z1 - LOUNGE.z1) / east;
  for (let i = 0; i < west; i++) rooms.push({ side: -1, z0: Z0 + i * wide + (i ? T / 2 : 0), z1: Z0 + (i + 1) * wide - (i < west - 1 ? T / 2 : 0), number: 200 + (i + 1) * 2, flip: i % 2 === 1 });
  rooms.push({ side: 1, z0: Z0, z1: 236.35, number: 201, flip: false });
  for (let i = 0; i < east; i++) rooms.push({ side: 1, z0: LOUNGE.z1 + i * deep + T / 2, z1: LOUNGE.z1 + (i + 1) * deep - (i < east - 1 ? T / 2 : 0), number: 211 + i * 2, flip: i % 2 === 0 });
  const doorAt = (r) => (r.flip ? r.z1 - 0.8 : r.z0 + 0.8);
  const doorway = (r) => ({ z: doorAt(r), w: 1.0, h: 2.1 });
  wallWithDoors(HALL.x0 - T, HALL.x0, F2, TOP, Z0, Z1, rooms.filter((r) => r.side < 0).map(doorway));
  wallWithDoors(HALL.x1, HALL.x1 + T, F2, TOP, Z0, CORE.z0 - T, rooms.filter((r) => r.number === 201).map(doorway));
  wallWithDoors(HALL.x1, HALL.x1 + T, F2, TOP, LOUNGE.z1, Z1, rooms.filter((r) => r.side > 0 && r.number > 210).map(doorway));
  for (let i = 1; i < west; i++) wall(X0, HALL.x0 - T, F2, TOP, Z0 + i * wide - T / 2, Z0 + i * wide + T / 2);
  wall(HALL.x1 + T, X1, F2, TOP, 236.35, 236.45);
  for (let i = 0; i < east; i++) wall(i ? HALL.x1 + T : HALL.x1, X1, F2, TOP, LOUNGE.z1 + i * deep - T / 2, LOUNGE.z1 + i * deep + T / 2);
  b.box('carpet', HALL.x0, HALL.x1, F2, F2 + 0.006, Z0, Z1, '#7b6a62', { sides: false, under: false });
  for (const x of [HALL.x0 + 0.14, HALL.x1 - 0.2]) b.box('carpet', x, x + 0.06, F2 + 0.006, F2 + 0.01, Z0, Z1, '#a3342c', { sides: false, under: false });
  for (let z = Z0 + 1.9; z < Z1; z += 3.79) b.box('plain', 200.85, 201.35, TOP - 0.02, TOP, z - 0.55, z + 0.55, LIGHT, { glow: true });
  windowOn(201.1, Z0, 0, 1, 1.3, F2 + 0.8, F2 + 2.4, { across: 2 }); windowOn(201.1, Z1, 0, -1, 1.3, F2 + 0.8, F2 + 2.4, { across: 2 });
  b.box('wood', HALL.x1 - 0.03, HALL.x1, F2, F2 + 2.1, 237.6, 238.6, '#a8763f').picture(PICTURES.restroom, HALL.x1 - 0.04, F2 + 1.6, 238.1, -1, 0, 0.6, 0.3).box('plain', HALL.x1 - 0.06, HALL.x1 - 0.03, F2 + 0.95, F2 + 1.1, 238.45, 238.52, STEEL);
  b.picture(PICTURES.notices, HALL.x0 + 0.02, F2 + 1.5, Z0 + 5 * wide, 1, 0, 1.5, 0.75);
  b.picture(PICTURES.exit, HALL.x1 - 0.03, F2 + 2.62, 239.4, -1, 0, 0.5, 0.25);

  // The lounge, open to the hall
  const ux = facingX(F2), uz = facingZ(F2), mid = (LOUNGE.z0 + LOUNGE.z1) / 2;
  b.box('carpet', 202.6, 206.4, F2, F2 + 0.014, mid - 2.6, mid + 1.1, '#7c8450');
  b.picture(PICTURES.lounge, 204.5, F2 + 2.3, LOUNGE.z1 - T / 2 - 0.02, 0, -1, 0.8, 0.4);
  b.box('plain', 203.7, 205.3, F2 + 1.15, F2 + 2.05, LOUNGE.z0, LOUNGE.z0 + 0.07, '#141518').picture(PICTURES.wave, 204.5, F2 + 1.6, LOUNGE.z0 + 0.08, 0, 1, 1.5, 0.8);
  sofa(uz, mid + 0.4, 204.5, { length: 2.2, depth: 0.85, color: '#4f5b66', seats: 3, facing: -1 });
  sofa(ux, 206.3, mid - 1.3, { length: 0.9, depth: 0.85, color: '#75803c', facing: -1 });
  b.box('wood', 204, 205, F2 + 0.32, F2 + 0.38, mid - 1.4, mid - 0.8, HONEY).box('plain', 204.4, 204.6, F2, F2 + 0.32, mid - 1.2, mid - 1, DARK).blockBox(204, 205, F2, F2 + 0.38, mid - 1.4, mid - 0.8);
  b.box('wood', 204.3, 206, F2 + 0.7, F2 + 0.75, mid + 1.9, mid + 2.7, '#d9a862').box('plain', 204.6, 205.7, F2, F2 + 0.7, mid + 2.2, mid + 2.4, DARK).blockBox(204.3, 206, F2, F2 + 0.75, mid + 1.9, mid + 2.7);
  for (const x of [204.7, 205.6]) { chair(uz, mid + 1.62, x, { facing: 1 }); chair(uz, mid + 2.98, x, { facing: -1 }); }
  windowOn(X1, mid, -1, 0, 4.4, F2 + 0.7, F2 + 2.4, { across: 4 });
  b.box('plain', 204.1, 204.9, TOP - 0.02, TOP, mid - 1.6, mid - 0.8, LIGHT, { glow: true }).box('plain', 204.1, 204.9, TOP - 0.02, TOP, mid + 1.4, mid + 2.2, LIGHT, { glow: true });
  plant(206.4, LOUNGE.z0 + 0.5, F2);

  // ---------- upstairs: the rooms ----------
  rooms.forEach((r, index) => dormRoom(kit, { side: r.side, z0: r.z0, z1: r.z1, flip: r.flip, hall: r.side < 0 ? HALL.x0 - T : HALL.x1 + T, window: r.side < 0 ? X0 : X1, wall: T, y: F2, height: TOP - F2, index, single: index % 5 === 3 }));

  const middle = (HALL.x0 + HALL.x1) / 2, landing = (CORE.landing + X1) / 2;
  const list = rooms.map((r) => ({ name: String(r.number), rect: r.side < 0 ? [X0, HALL.x0 - T, r.z0, r.z1] : [HALL.x1 + T, X1, r.z0, r.z1], y: F2 }));
  return finishPlan({
    id: 'usc/EVK', name: 'New North', place: CAMPUS_GRID, kit, zones: [[X0, X1, Z0, Z1]], rooms: list.map((r) => r.name),
    // Places where E does something indoors: { at, radius, say, to } (or `out`: back outside)
    spots: [
      ...insideDoors(CAMPUS_GRID, 'New North', FRONT_DOORS),
      { at: frame.spot(LIFT.x, LIFT.z, 0, -1), radius: 1.7, say: 'Take the elevator to floor 2', to: frame.spot(LIFT.x, LIFT.z, FLOOR2, -1) },
      { at: frame.spot(LIFT.x, LIFT.z, FLOOR2, -1), radius: 1.7, say: 'Take the elevator to the lobby', to: frame.spot(LIFT.x, LIFT.z, 0, -1) },
    ],
    layout: { rooms: [{ name: 'Lobby', rect: [X0, HALL.x1, Z0, Z1], y: 0 }, { name: 'Lounge', rect: [HALL.x1, X1, LOUNGE.z0, LOUNGE.z1], y: F2 }, ...list] },
    routes: [
      ...ENTRY.doors.map((z) => ({ name: `front door ${z} to the stairs`, points: [[198.7, z], [201.2, 246], [201.2, lower.z]], from: 0, to: 0 })),
      { name: 'to the armchairs', points: [[198.7, 251.65], [201.6, 245], [201.5, 239.3], [198.75, 236]], from: 0, to: 0 },
      { name: 'to the fireplace and mailboxes', points: [[198.7, 251.65], [201.2, 257], [201.2, 263.5], [205.8, 263.5]], from: 0, to: 0 },
      { name: 'up the stairs', points: [[201.2, lower.z], [landing, lower.z], [landing, upper.z], [middle, upper.z]], from: 0, to: F2 },
      ...[0, F2].map((y) => ({ name: `into the elevator at ${y}`, points: [[middle, LIFT.z], [LIFT.x, LIFT.z]], from: y, to: y })),
      { name: 'the length of the hall', points: [[middle, 233.3], [middle, 270.2]], from: F2, to: F2 },
      { name: 'into the lounge', points: [[middle, 249], [202.9, LOUNGE.z0 + 1.1], [203.3, LOUNGE.z0 + 1.1]], from: F2, to: F2 },
      ...rooms.map((r) => { const hall = r.side < 0 ? HALL.x0 - T : HALL.x1 + T, c = (r.z0 + r.z1) / 2, x = (a) => hall + r.side * a; return { name: `room ${r.number}`, points: [[middle, doorAt(r)], [x(1.05), doorAt(r)], [x(1.15), c], [x(3.3), c]], from: F2, to: F2 }; }),
    ],
  });
}

// The doors from the street: known without building anything indoors
export const NEW_NORTH_DOORS = outsideDoors(CAMPUS_GRID, 'New North', FRONT_DOORS);
