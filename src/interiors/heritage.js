// Inside Heritage Hall (usc/HER): its two-story lobby, the Hall of Champions.
//
// What it is based on:
//   * The side walls and the six doors are from the building's surveyed
//     outline and entrances.
//   * The look is from photographs of 2014 to 2016: the round opening with its
//     wooden ring and gold letters, the bronze figure on its drum, the small
//     trophies round it, the white pedestals with tall slabs, the front desk,
//     the four display walls, the travertine and the stone circle in the floor.
// What is made up or simplified:
//   * No floor plan was found: the room's length (19 m) and its heights are
//     estimates. So are the number and exact spots of the trophies, which are
//     plain faceless shapes with no names. What stands there now may differ:
//     newer trophies may have moved to the football building of 2026.
//   * The desk is put at the z- end, and which display is on which wall is partly
//     guessed. The courtyard side is given the same glass wall as the front.
//   * The benches are added, to have somewhere to sit.
//   * The desk's sign says Heritage Hall; the real one names the university.
//   * The upper level is seen and not reached: no photograph shows its stairs.
//     Its glass rail is drawn as posts and a handrail, and the slabs on the
//     pedestals as frosted. Some lettering and a plaque stand are left out.
//
// All numbers are the building's own meters: x from the courtyard doors (-) to
// the main doors (+), z along the glass walls, y = 0 the ground.
import { createKit, finishPlan, insideDoors, outsideDoors, DARK, STEEL, LAMP } from './kit.js';
import { ceilingOver, createDining } from './dining.js';
import { officeChair } from './furniture.js';
import { PICTURES } from './textures.js';

const PLACE = { x: -141, z: -227, angle: -0.4912 }, NAME = 'Heritage Hall';

const X0 = 5, X1 = 21.9, Z0 = -5.9, Z1 = 13.1, WALL = 0.2; // inner faces of the outside walls, and their thickness
const C = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2 }; // the middle of the room, of the opening and of the circles
const LOW = 3.8, FLOOR2 = 4.4, TOP = 8.5; // the ceiling, the floor upstairs, the ceiling there
const OPENING = 4.12, STEPS = 48; // radius of the opening, in the middle of the wooden ring's thickness
const TURN = Math.PI * 2, RAD = Math.PI / 180;

const TRAVERTINE = '#f0dcb2', PLANKS = '#d0c0a0', CIRCLE = '#dcb988', MARBLE = '#6f655a', PALE = '#eeeae0';
const WALNUT = '#45291e', RING = '#7a3f24', LETTERS = '#e3c98f', WHITE = '#f4f3ef', PANEL = '#eceae4', FROST = '#c9cccb', SMOKE = '#2b2a2c';
const CARDINAL = '#990000', NICHE = '#a5182b', RED = '#c4141c', BRONZE = '#2e2620', BRONZE_LIT = '#4a3a2c', GOLD = '#d4a93a', PLATE = '#c9a24a', SILVER = '#c9ccd0', BLACK = '#23262b';

const FRONT = [1.93, 3.62, 5.3], COURT = [1.93, 3.61, 5.3]; // the doors, along z
const DOORS = [...FRONT.map((z) => ({ x: X1 + WALL, z, in: [-1, 0] })), ...COURT.map((z) => ({ x: 4.81, z, in: [1, 0] }))];
export const HERITAGE_DOORS = outsideDoors(PLACE, NAME, DOORS);

const WORDS = ["MEN'S", "WOMEN'S", 'NATIONAL', 'CHAMPIONS', 'USC', 'FOOTBALL', 'OLYMPIC', 'HERITAGE', 'ALL', 'AMERICANS', 'ACADEMIC', 'EXCELLENCE', 'HERITAGE HALL'];

// The ring's letters as strokes in a box 0.6 wide and 1 high
const STROKES = {
  A: [[0, 0, 0.3, 1, 0.6, 0], [0.12, 0.38, 0.48, 0.38]], C: [[0.6, 0.85, 0.4, 1, 0.15, 1, 0, 0.8, 0, 0.2, 0.15, 0, 0.4, 0, 0.6, 0.15]],
  F: [[0, 0, 0, 1, 0.55, 1], [0, 0.52, 0.42, 0.52]], H: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.5, 0.6, 0.5]], I: [[0.3, 0, 0.3, 1]], L: [[0, 1, 0, 0, 0.5, 0]],
  M: [[0, 0, 0, 1, 0.3, 0.4, 0.6, 1, 0.6, 0]], N: [[0, 0, 0, 1, 0.6, 0, 0.6, 1]], O: [[0.15, 0, 0, 0.2, 0, 0.8, 0.15, 1, 0.45, 1, 0.6, 0.8, 0.6, 0.2, 0.45, 0, 0.15, 0]],
  P: [[0, 0, 0, 1, 0.45, 1, 0.6, 0.85, 0.6, 0.6, 0.45, 0.48, 0, 0.48]], S: [[0.58, 0.85, 0.42, 1, 0.15, 1, 0, 0.85, 0, 0.62, 0.15, 0.52, 0.45, 0.48, 0.6, 0.36, 0.6, 0.15, 0.45, 0, 0.15, 0, 0, 0.15]],
};

export function buildHeritage() {
  const kit = createKit({ levels: [] }), d = createDining(kit), { b, wall, windowOn } = kit;
  const round = (r, t) => [C.x + r * Math.cos(t), C.z + r * Math.sin(t)]; // a spot at radius r, angle t (0: x+, a quarter turn: z+)
  const around = (r, t) => d.at(...round(r, t), t); // things that stand there: a points outward, b along the circle
  // A flat or upright ring round the middle of the room
  const ring = (r0, r1, y0, y1, color, { material = 'plain', from = 0, to = TURN, steps = STEPS, ...options } = {}) => {
    for (let i = 0; i < steps; i++) { const t0 = from + ((to - from) * i) / steps, t1 = from + ((to - from) * (i + 1)) / steps; b.prism(material, [round(r0, t0), round(r0, t1), round(r1, t1), round(r1, t0)], y0, y1, color, options); }
  };
  const disc = (material, r, y0, y1, color, options) => b.cylinder(material, C.x, C.z, r, y0, y1, color, { segments: STEPS, ...options });
  const laid = { sides: false, under: false }, overhead = { sides: false, top: false, glow: true };

  // ---------- walls, floor, ceilings ----------
  wall(X0 - WALL, X0, 0, TOP, Z0 - WALL, Z1 + WALL, TRAVERTINE, 'tile'); wall(X1, X1 + WALL, 0, TOP, Z0 - WALL, Z1 + WALL, TRAVERTINE, 'tile');
  wall(X0, X1, 0, TOP, Z0 - WALL, Z0, TRAVERTINE, 'tile'); wall(X0, X1, 0, TOP, Z1, Z1 + WALL, TRAVERTINE, 'tile');
  b.box('tile', X0, X1, -0.05, 0, Z0, Z1, PLANKS, laid);
  disc('tile', 4.35, 0, 0.004, CIRCLE, laid); ring(1.5, 1.9, 0, 0.012, MARBLE, laid); ring(4.3, 4.8, 0, 0.012, MARBLE, laid);

  // The low ceiling and the floor over it, from the opening out to the walls: cut by angle, also at the room's corners
  const half = { x: (X1 - X0) / 2, z: (Z1 - Z0) / 2 }, corner = Math.atan2(half.z, half.x);
  const cuts = [...Array.from({ length: STEPS }, (_, i) => (i * TURN) / STEPS), corner, Math.PI - corner, Math.PI + corner, TURN - corner].sort((p, q) => p - q);
  const edge = (t) => round(Math.min(half.x / Math.max(1e-9, Math.abs(Math.cos(t))), half.z / Math.max(1e-9, Math.abs(Math.sin(t)))), t);
  cuts.forEach((t0, i) => {
    const t1 = cuts[i + 1] ?? TURN, sector = [round(OPENING, t0), round(OPENING, t1), edge(t1), edge(t0)];
    b.prism('plain', sector, LOW, LOW + 0.02, PALE, overhead).prism('tile', sector, FLOOR2 - 0.02, FLOOR2, PLANKS, laid);
    ceilingOver(kit, sector, LOW);
  });
  ceilingOver(kit, cuts.map((t) => round(OPENING, t)), TOP);
  b.box('plain', X0, X1, TOP, TOP + 0.02, Z0, Z1, PALE, overhead);

  // ---------- the round opening ----------
  // The wooden ring closes the edge of the opening, from below the ceiling to above the floor upstairs
  ring(4, OPENING, 3.2, 4.5, WALNUT, { material: 'wood' }); ring(OPENING, 4.25, 3.2, 4.5, RING, { material: 'wood' });
  ring(4.23, 4.7, LOW - 0.02, LOW, LAMP, { glow: true, top: false });
  const TITLE = 'HALL OF CHAMPIONS', tall = 0.36;
  for (const middle of [0, Math.PI]) [...TITLE].forEach((letter, k) => {
    const put = around(3.96, middle + (k - (TITLE.length - 1) / 2) * 7.45 * RAD);
    for (const line of STROKES[letter] ?? []) for (let i = 0; i + 3 < line.length; i += 2) {
      const p = (n) => { const [x, z] = put.spot(0, (line[n] - 0.3) * tall); return [x, 3.67 + line[n + 1] * tall, z]; };
      d.beam(p(i), p(i + 2), 0.035, 0.035, LETTERS);
    }
  });
  // The rail upstairs
  for (let i = 0; i < 24; i++) around(4.3, (i / 24) * TURN)('plain', -0.015, 0.015, FLOOR2, 5.45, -0.015, 0.015, STEEL, { top: false, under: false });
  ring(4.28, 4.33, 5.42, 5.47, STEEL); ring(4.29, 4.31, 4.5, 4.56, '#bcd8d2');
  // The dark ring in the upper ceiling and the pale disc in it
  ring(4.5, 4.75, 7.7, TOP, WALNUT, { material: 'wood', top: false }); disc('plain', 4.55, 8.47, 8.49, '#ddd8cc', overhead);

  // ---------- lights ----------
  const spots = (count, r, y, turn = 0) => { for (let i = 0; i < count; i++) kit.light(...round(r, turn + (i / count) * TURN), y, 0.16, 0.16); };
  spots(12, 6.2, LOW, 15 * RAD); spots(16, 6, TOP); spots(8, 3, 8.47);
  for (const [x, z] of [[6.25, -4.6], [20.65, -4.6], [6.25, 11.8], [20.65, 11.8], [C.x, -4.3], [C.x, 11.5]]) kit.light(x, z, LOW, 0.16, 0.16);

  // ---------- the glass walls and the doors ----------
  const FRAME = { z0: 1.09, z1: 6.14 }; // of the three doors on a side
  for (const [x, nx, doors] of [[X1, -1, FRONT], [X0, 1, COURT]]) {
    const out = (w) => x + nx * w;
    for (const [z0, z1] of [[Z0, FRAME.z0], [FRAME.z1, Z1]]) windowOn(x, (z0 + z1) / 2, nx, 0, z1 - z0, 0.05, 3.75, { across: 4, color: STEEL });
    windowOn(x, (FRAME.z0 + FRAME.z1) / 2, nx, 0, FRAME.z1 - FRAME.z0, 2.5, 3.75, { across: 3, color: STEEL });
    b.box('plain', x, out(0.01), 0, 2.4, FRAME.z0, FRAME.z1, DARK).box('plain', x, out(0.08), 2.4, 2.5, FRAME.z0, FRAME.z1, DARK);
    for (const z of doors) {
      windowOn(x, z, nx, 0, 1.5, 0.05, 2.4, { across: 2, color: DARK });
      for (const side of [-1, 1]) b.box('plain', out(0.07), out(0.12), 1, 1.06, z + side * 0.12, z + side * 0.65, STEEL);
      b.picture(PICTURES.exit, out(0.09), 2.72, z, nx, 0, 0.5, 0.25);
    }
    for (const z of [-4, -0.2, C.z, 7.4, 11.2]) d.archWindow(x, z, nx, 0, 3.2, 4.5, 8.2, { across: 2, up: 1, frame: '#f1eee6', border: 0.25 });
  }

  // ---------- the end walls ----------
  // on(x, z, nz): draws on an end wall that faces nz: u to the viewer's right of x, `out` from the wall
  const on = (x, z, nz) => (material, u0, u1, y0, y1, out0, out1, color, options) => b.box(material, x + nz * u0, x + nz * u1, y0, y1, z + nz * out0, z + nz * out1, color, options);
  // Shut doors of smoked glass in a wooden frame, `w` wide
  function smokedDoors(put, w, y0, y1) {
    put('plain', -w / 2, w / 2, y0, y1, 0, 0.03, SMOKE);
    for (const side of [-1, 1]) put('wood', side * (w / 2), side * (w / 2 + 0.12), y0, y1 + 0.12, 0, 0.06, WALNUT);
    put('wood', -w / 2, w / 2, y1, y1 + 0.12, 0, 0.06, WALNUT);
    for (const u of [-1.1, 0, 1.1]) put('plain', u - 0.015, u + 0.015, y0, y1, 0.03, 0.04, STEEL);
    for (const u of [-0.1, 0.1]) put('plain', u - 0.015, u + 0.015, y0 + 0.9, y0 + 1.5, 0.03, 0.09, STEEL);
  }
  // Words on a cardinal strip, each its own small sign. words: indexes into WORDS
  const title = (x, z, nz, y, words) => words.forEach((word, i) => d.sign(x + nz * (i - (words.length - 1) / 2) * 0.54, y, z + nz * 0.065, 0, nz, word, 0.52));
  function displayWall(x, z, nz, words) {
    const put = on(x, z, nz), w = 2.3;
    put('wood', -w, w, 0.15, 1, 0, 0.05, WALNUT); put('wood', -w, w, 2.6, 3.4, 0, 0.05, WALNUT); put('plain', -w, w, 1, 2.6, 0, 0.03, PANEL);
    for (const y of [0.8, 2.82]) put('plain', -w, w, y, y + 0.03, 0.05, 0.08, STEEL);
    put('plain', -w, w, 2.85, 3.1, 0.05, 0.09, CARDINAL); title(x, z, nz, 2.975, words);
    // A jersey, two rows of pictures and a touch screen
    put('plain', -2.2, -1.4, 1.05, 2.55, 0.03, 0.04, NICHE); put('plain', -2.05, -1.55, 1.4, 2.1, 0.04, 0.09, CARDINAL); put('plain', -2.16, -1.44, 1.86, 2.1, 0.04, 0.08, CARDINAL); put('plain', -2.05, -1.55, 1.62, 1.72, 0.09, 0.095, '#ffcc00');
    for (let i = 0; i < 8; i++) { const u = -1.1 + (i % 4) * 0.37, y = i < 4 ? 1.85 : 1.3; put('plain', u, u + 0.3, y, y + 0.4, 0.03, 0.05, '#f7f6f2'); put('plain', u + 0.04, u + 0.26, y + 0.12, y + 0.36, 0.05, 0.055, ['#8d8f92', '#a39b90', '#77797d'][i % 3]); }
    put('plain', 0.8, 2.1, 1.3, 2.1, 0.03, 0.08, '#1b1b1d'); put('plain', 0.85, 2.05, 1.35, 2.05, 0.08, 0.085, '#7a1420', { glow: true });
  }
  function upperDisplay(x, z, nz, words) {
    const put = on(x, z, nz), w = 2.2;
    put('plain', -w, w, 5.2, 6.8, 0, 0.03, PANEL); put('plain', -w, w, 6.95, 7.2, 0, 0.09, CARDINAL); put('wood', -w, w, 7.2, 7.4, 0, 0.05, WALNUT);
    put('plain', -0.9, 0.8, 5.35, 6.65, 0.03, 0.04, '#fbfaf7'); put('plain', 1.05, 2, 5.35, 6.65, 0.03, 0.04, NICHE);
    if (words) title(x, z, nz, 7.075, words);
  }
  for (const [z, nz] of [[Z0, 1], [Z1, -1]]) { smokedDoors(on(C.x, z, nz), 4.4, 0, 2.7); smokedDoors(on(C.x, z, nz), 4, FLOOR2, 7); }
  on(C.x, Z0, 1)('plain', 1.2, 2.1, 0.1, 2.6, 0.03, 0.045, FROST);
  displayWall(8.1, Z0, 1, [0, 2, 3]); displayWall(18.8, Z0, 1, [1, 2, 3]); displayWall(18.8, Z1, -1, [4, 5]); displayWall(8.1, Z1, -1, [6, 7]);
  upperDisplay(8.2, Z0, 1, [8, 9]); upperDisplay(18.7, Z0, 1, [10, 11]); upperDisplay(8.2, Z1, -1); upperDisplay(18.7, Z1, -1);

  // ---------- the bronze figure in the middle, kneeling with raised arms ----------
  disc('plain', 0.75, 0, 1.2, WHITE, { top: false, under: false, segments: 32 }); disc('plain', 0.77, 1.2, 1.28, NICHE, { segments: 32 });
  b.block(Array.from({ length: 16 }, (_, i) => round(0.78, (i / 16) * TURN)), 0, 2.8);
  const figure = d.at(C.x, C.z), foot = 1.28, limb = (from, to, w, h, color = BRONZE) => d.beam([C.x + from[0], foot + from[1], C.z + from[2]], [C.x + to[0], foot + to[1], C.z + to[2]], w, h, color);
  figure('plain', -0.35, 0.35, foot, foot + 0.08, -0.3, 0.3, BRONZE);
  limb([-0.32, 0.14, 0.14], [0, 0.14, 0.14], 0.15, 0.15); limb([0, 0.14, 0.14], [-0.05, 0.55, 0.1], 0.18, 0.18, BRONZE_LIT);
  limb([0.25, 0.08, -0.14], [0.25, 0.5, -0.14], 0.14, 0.14); limb([0.25, 0.5, -0.14], [-0.05, 0.55, -0.1], 0.18, 0.18, BRONZE_LIT);
  figure('plain', -0.13, 0.11, foot + 0.48, foot + 0.76, -0.15, 0.15, BRONZE); figure('plain', -0.12, 0.14, foot + 0.76, foot + 1.02, -0.2, 0.2, BRONZE_LIT);
  for (const s of [-1, 1]) { limb([0, 0.95, s * 0.2], [0.05, 1, s * 0.42], 0.11, 0.11); limb([0.05, 1, s * 0.42], [0.08, 1.32, s * 0.38], 0.09, 0.09, BRONZE_LIT); }
  b.cylinder('plain', C.x, C.z, 0.1, foot + 1.02, foot + 1.26, BRONZE, { segments: 10 }); limb([-0.14, 1.2, 0], [0.1, 1.36, 0], 0.05, 0.12, BRONZE_LIT);
  figure('plain', -0.3, -0.2, foot + 0.1, foot + 0.95, -0.2, 0.2, BRONZE);

  // ---------- the small trophies on two curved bases ----------
  for (const from of [35, 215]) {
    const steps = 12;
    ring(1.9, 2.7, 0, 0.2, WHITE, { from: from * RAD, to: (from + 110) * RAD, steps, under: false });
    for (let i = 0; i < steps; i++) { const t0 = (from + (110 * i) / steps) * RAD, t1 = (from + (110 * (i + 1)) / steps) * RAD; b.block([round(1.9, t0), round(1.9, t1), round(2.7, t1), round(2.7, t0)], 0, 1.6); }
  }
  for (const angle of [50, 76.7, 103.3, 130, 230, 256.7, 283.3, 310]) {
    const [x, z] = round(2.3, angle * RAD), put = d.at(x, z, angle * RAD), y = 1.03;
    b.cylinder('plain', x, z, 0.33, 0.2, 0.95, WHITE, { segments: 24, top: false, under: false }).cylinder('plain', x, z, 0.34, 0.95, y, RED, { segments: 24 });
    if (angle > 250 && angle < 290) { // a silver cup
      b.cylinder('plain', x, z, 0.13, y, y + 0.12, BLACK, { segments: 12 }).cylinder('plain', x, z, 0.03, y + 0.12, y + 0.25, SILVER, { segments: 8 }).cylinder('plain', x, z, 0.14, y + 0.25, y + 0.42, SILVER, { segments: 14 });
      continue;
    }
    // a runner leaning into his stride
    put('plain', -0.13, 0.13, y, y + 0.14, -0.17, 0.17, BLACK); put('plain', 0.13, 0.135, y + 0.035, y + 0.105, -0.08, 0.08, PLATE);
    const p = (e, h) => { const [u, w] = put.spot(0, e); return [u, y + h, w]; }, line = (e0, h0, e1, h1, w, h = w) => d.beam(p(e0, h0), p(e1, h1), w, h, '#3a2d22');
    line(-0.15, 0.16, 0, 0.34, 0.05); line(0, 0.34, 0.12, 0.15, 0.05); line(0, 0.33, 0.08, 0.52, 0.1, 0.08); line(0.07, 0.49, 0.22, 0.47, 0.035);
    b.cylinder('plain', ...put.spot(0, 0.1), 0.035, y + 0.53, y + 0.6, '#3a2d22', { segments: 8 });
  }

  // ---------- ten white pedestals with tall frosted slabs ----------
  for (let i = 0; i < 10; i++) {
    const put = around(4.3, (18 + 36 * i) * RAD), [x, z] = put.spot(0.05, 0);
    put('plain', -0.3, 0.3, 0, 0.1, -0.5, 0.5, '#d9d6cf', { top: false, under: false }); put('plain', -0.35, 0.35, 0.1, 0.85, -0.33, 0.33, WHITE);
    for (const s of [-1, 1]) put('plain', -0.35, 0.35, 0.1, 1.3, s * 0.33, s * 0.55, WHITE);
    put('plain', -0.22, -0.16, 0.85, 1.3, -0.3, 0.3, RED); put('plain', -0.3, -0.27, 0.85, 2.9, -0.33, 0.33, '#dfe7e4');
    for (let k = 0; k < 8; k++) put('plain', -0.27, -0.265, 2.5 - k * 0.08, 2.515 - k * 0.08, -0.25, k % 4 === 3 ? 0.05 : 0.25, '#b9c1c0', { top: false, under: false });
    put.block(-0.35, 0.35, 0, 2.9, -0.55, 0.55);
    if (i % 2) b.cylinder('plain', x, z, 0.1, 0.85, 0.95, BLACK, { segments: 12 }).cylinder('plain', x, z, 0.03, 0.95, 1.1, GOLD, { segments: 8 }).cylinder('plain', x, z, 0.13, 1.1, 1.35, GOLD, { segments: 14 });
    else { // a wooden plaque with a gold medallion
      put('wood', 0.02, 0.08, 0.85, 1.45, -0.15, 0.15, '#4a2a1c'); put('plain', 0.08, 0.085, 0.94, 1.02, -0.08, 0.08, PLATE);
      const rim = Array.from({ length: 8 }, (_, k) => { const [u, w] = put.spot(0.085, 0.11 * Math.cos((k / 8) * TURN)); return [u, 1.25 + 0.11 * Math.sin((k / 8) * TURN), w]; });
      d.sheet('plain', rim, rim.map(() => [0, 0]), GOLD);
    }
  }

  // ---------- the front desk ----------
  b.box('plain', 13.3, 15.9, 0, 1, -4.4, -3.6, '#f1f0ec', { top: false }).box('plain', 13.28, 15.92, 1, 1.06, -4.42, -3.55, '#6f6a64').box('plain', 13.28, 13.42, 0, 1, -4.42, -3.55, '#6f6a64', { top: false });
  b.box('wood', 13.7, 15.7, 0.25, 0.85, -3.6, -3.56, WALNUT); d.sign(C.x + 1.25, 0.55, -3.56, 0, 1, 12, 1);
  b.box('plain', 14.35, 14.85, 1.12, 1.42, -4.1, -4.06, BLACK).box('plain', 14.55, 14.65, 1.06, 1.12, -4.14, -4.02, BLACK);
  b.blockBox(13.28, 15.92, 0, 1.1, -4.42, -3.55);
  officeChair(kit.facingZ(0), -4.95, 14.6); kit.seat(14.6, -4.95, 0, 1, { height: 0.48, room: 'Lobby', via: [[16.6, -4.95]] });

  // ---------- benches, each looking toward (dx, dz) ----------
  for (const [x, z, dx, dz] of [[20.9, -1.4, -1, 0], [20.9, 8.6, -1, 0], [6, -1.4, 1, 0], [6, 8.6, 1, 0], [8.1, 10.9, 0, 1], [18.8, 10.9, 0, 1]]) {
    const put = d.at(x, z, Math.atan2(dz, dx));
    put('plain', -0.17, 0.17, 0, 0.39, -0.95, 0.95, WHITE, { top: false, under: false }); put('wood', -0.22, 0.22, 0.39, 0.45, -1, 1, WALNUT);
    put.block(-0.22, 0.22, 0, 0.45, -1, 1);
    for (const e of [-0.62, 0, 0.62]) kit.seat(...put.spot(0, e), dx, dz, { room: 'Lobby', via: [put.spot(0.7, e)] });
  }

  // ---------- the plan ----------
  const route = (name, ...points) => ({ name, points, from: 0, to: 0 }), start = [20.8, C.z];
  return finishPlan({
    id: 'usc/HER', name: NAME, place: PLACE, kit, rooms: WORDS, spots: insideDoors(PLACE, NAME, DOORS),
    zones: [[X0 - WALL, X1 + WALL, Z0 - WALL, Z1 + WALL]],
    layout: { rooms: [{ name: 'Lobby', rect: [X0, X1, Z0, Z1], y: 0 }] },
    routes: [
      route('main doors to the courtyard doors, past the figure', start, [17.75, 3.6], [15.3, 3.6], [14.4, 4.55], [13.45, 4.95], [12.5, 4.55], [11.6, 3.6], [9.15, 3.6], [6.1, 3.6]),
      route('main doors to the desk', start, [19.3, 1], [18.6, -2.4], [14.6, -2.6]),
      route('main doors to the far displays', start, [19.3, 6.2], [18.8, 9.7], [C.x, 10.2], [8.1, 9.7]),
      ...FRONT.map((z) => route(`main door ${z}`, start, [20.7, z])), ...COURT.map((z) => route(`courtyard door ${z}`, [6.3, C.z], [6.2, z])),
      route('behind the desk', [18.6, -2.4], [16.8, -4.95], [15.4, -4.95]),
    ],
  });
}
