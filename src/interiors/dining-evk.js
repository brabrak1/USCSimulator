// Everybody's Kitchen (usc/EVK/dining), the dining hall between Birnkrant and New
// North (landmarks/everybodys-kitchen.js), entered at the end of its covered walk.
//
// What it is based on: photographs of it from 2012 to 2025 and a 2026 video.
// The red petal lamps, the ceiling of deep beams with light hidden between
// them, the salad bar with its rippled red-brown front before a wall of green
// glass, brown tiled drinks walls, the pale wall with raised cells and the
// opening to the grill beside it, dark wood floor, patterned carpets, long
// dark tables. The chairs are red, as in the video (they were green before).
// What is made up: no floor plan was found, so the room's size, its ceiling
// height, every distance, the number of tables, the order of things along the
// counters, which machine stands at which drinks wall, the number of windows by
// the entrance, the entrance desk's corner and the way to the dish return. The
// mustard bench, the lattice and the pale divider are from older photographs.
//
// All numbers are meters of the hall's own (PLACE): the campus grid turned a quarter,
// so that the doors stand where the building's south doors do. Coming in one
// walks toward z+, with the salad bar at the x+ end and the grill at the x- end.
import { createKit, finishPlan, insideDoors, outsideDoors, rect, STEEL, LIGHT } from './kit.js';
import { createDining } from './dining.js';
import { PICTURES } from './textures.js';
import { CAMPUS_GRID } from '../landmarks/campus-grid.js';

const NAME = "Everybody's Kitchen";
const DOORS = [{ x: 219.1, z: 245.02, in: [0, 1], out: 1.02 }];
// The doors' middle is at campus-grid (215.3, 229.4); this hall's z+ is the grid's x+, and its x+ the grid's z-
const TURN = { sin: Math.sin(CAMPUS_GRID.angle), cos: Math.cos(CAMPUS_GRID.angle), x: 215.3 - DOORS[0].z, z: 229.4 + DOORS[0].x };
const PLACE = { x: TURN.x * TURN.cos + TURN.z * TURN.sin, z: -TURN.x * TURN.sin + TURN.z * TURN.cos, angle: CAMPUS_GRID.angle + Math.PI / 2 };
const WORDS = ['SALAD', 'FRUIT', 'SOUP', 'KITCHEN'];

const X0 = 212.05, X1 = 232.95, Z0 = 245.35, Z1 = 262.15; // the hall, between its walls
const WEST = 207.7, DESK_Z = 248.6, GRILL = { z0: 248.75, z1: 256.2 }, DISH = { x1: 217.9, z0: 262.3, z1: 265.2 };
const TOP = 3.7, SOFFIT = 3.05, LOW = 2.95; // the recess, the beams and the edges round it, the side rooms
const RECESS = { x0: 213.4, x1: 229.9, z0: 247, z1: 260.6 };
const BEAMS = [214.88, 216.82, 218.75, 220.68, 222.62, 224.55, 226.48, 228.42], BEAM_HALF = 0.45;

const WALL = '#CDBB86', UNDER = '#8F8468', EDGE = '#C3B485', FRAME = '#DAD8D0', RELIEF = '#E6DDC2', COPPER = '#8A3F28', SPECKLED = '#B9A47C';
const TABLE = '#4B3026', BLACK = '#25232A', MUSTARD = '#C2A84E', BROWN_TILE = '#7A3F1E', AMBER = '#FFC45A', DARK_WOOD = '#5a2f20';
const GREENS = ['#5E7A1E', '#6b8a25', '#526d19', '#77952f', '#5a7520', '#65821f'];
const CHAIRS = { style: 'shell', color: '#C4202E', leg: '#C9CDD0' };
const FLAT = { sides: false, under: false }, OVERHEAD = { sides: false, top: false, glow: true };

const chance = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }; // always the same for the same n

export function buildDiningEvk() {
  const kit = createKit({ levels: [[0, SOFFIT]] }), d = createDining(kit), { b, wall, wallRun, windowOn } = kit;

  // ---------- walls. The outside doors are drawn on them: E goes through ----------
  wall(WEST - 0.15, X1 + 0.2, 0, TOP, Z0 - 0.2, Z0, WALL);
  wall(X1, X1 + 0.2, 0, TOP, Z0, Z1, WALL);
  wall(WEST - 0.15, WEST, 0, TOP, Z0, GRILL.z1 + 0.15, WALL);
  wall(WEST, X0, 0, TOP, DESK_Z, GRILL.z0, WALL);
  wall(WEST, X0 - 0.15, 0, TOP, GRILL.z1, GRILL.z1 + 0.15, WALL);
  wallRun('z', X0 - 0.15, X0, 0, TOP, GRILL.z0, Z1, [{ at: 252.8, w: 5.2, h: 2.5, frame: '#B9A872' }], WALL);
  wallRun('x', Z1, DISH.z0, 0, TOP, X0 - 0.15, X1 + 0.2, [{ at: 213.4, w: 1.8, h: 2.4, frame: '#B9A872' }], WALL);
  wall(X0 - 0.15, X0, 0, TOP, DISH.z0, DISH.z1); wall(DISH.x1, DISH.x1 + 0.15, 0, TOP, DISH.z0, DISH.z1); wall(X0 - 0.15, DISH.x1 + 0.15, 0, TOP, DISH.z1, DISH.z1 + 0.15);

  // Windows with a bar at the height of a door; doors: with handles, and an exit sign over them
  const glazing = (x, z, nz, w, { doors = false } = {}) => {
    windowOn(x, z, 0, nz, w, doors ? 0.04 : 0.1, 2.85, { across: 2, color: FRAME });
    b.box('plain', x - w / 2, x + w / 2, 2.11, 2.19, z, z + nz * 0.075, FRAME);
    if (!doors) return;
    for (const side of [-1, 1]) b.box('plain', x + side * 0.12 - 0.02, x + side * 0.12 + 0.02, 0.85, 1.35, z + nz * 0.07, z + nz * 0.12, STEEL);
    b.picture(PICTURES.exit, x, 2.965, z + nz * 0.03, 0, nz, 0.3, 0.15);
  };
  glazing(DOORS[0].x, Z0, 1, 1.9, { doors: true });
  glazing(211, Z0, 1, 2); glazing(213.92, Z0, 1, 1.9); for (const x of [216.55, 221.65, 224.2]) glazing(x, Z0, 1, 2.2);
  glazing(219.4, Z1, -1, 1.6); glazing(223.45, Z1, -1, 1.7); glazing(225.45, Z1, -1, 1.7);
  glazing(221.4, Z1, -1, 1.8, { doors: true });
  kit.shutDoor(230.9, Z1, 0, -1); d.sign(230.9, 1.6, Z1 - 0.02, 0, -1, 3, 0.55);
  for (const [x0, x1] of [[214.8, 216.2], [216.8, 218.2]]) { // rough strips of wall between the dish return and the windows
    b.box('carpet', x0, x1, 0.1, 2.85, Z1 - 0.02, Z1, '#8C7A66');
    for (let i = 0; i < 34; i++) { const x = x0 + 0.03 + chance(i + x0) * (x1 - x0 - 0.08), y = 0.15 + chance(i * 3 + x0) * 2.1; b.box('plain', x, x + 0.03, y, y + 0.2 + chance(i * 7) * 0.35, Z1 - 0.026, Z1 - 0.02, i % 3 ? '#a8957c' : '#6d5b4a', { top: false, under: false }); }
  }

  // ---------- floors ----------
  // Dark boards along x, each its own shade
  const BOARDS = ['#4A3730', '#523d34', '#43312b', '#59433a', '#4d3930'];
  const boards = (x0, x1, z0, z1) => {
    b.box('wood', x0, x1, -0.06, -0.01, z0, z1, BOARDS[0], FLAT);
    for (let row = 0, z = z0; z < z1 - 0.001; row++, z += 0.28) for (let x = x0 - chance(row) * 2.4, i = 0; x < x1; x += 2.4, i++) {
      const a = Math.max(x0, x), c = Math.min(x1, x + 2.4), e = Math.min(z1, z + 0.28);
      if (c > a) b.quad('wood', [[a, 0, z], [a, 0, e], [c, 0, e], [c, 0, z]], [[z / 1.6, a / 1.6], [e / 1.6, a / 1.6], [e / 1.6, c / 1.6], [z / 1.6, c / 1.6]], BOARDS[Math.floor(chance(row * 17 + i) * BOARDS.length)], 1);
    }
  };
  boards(X0, X1, Z0, Z1); boards(WEST, X0, Z0, DESK_Z);
  b.box('tile', WEST, X0, -0.05, 0, GRILL.z0, GRILL.z1, '#8f8a82', FLAT).box('tile', X0, DISH.x1, -0.05, 0, Z1, DISH.z1, '#d8d5cc', FLAT);
  // Gray carpets with straw-colored lines crossing on them
  [[217.5, 229, 246.6, 251.4], [217.5, 229, 253.1, 257.9], [214.7, 217.1, 254.3, 259.7]].forEach(([x0, x1, z0, z1], k) => {
    b.box('carpet', x0, x1, 0, 0.014, z0, z1, '#6B6A66', { under: false });
    for (let i = 0, n = Math.round((x1 - x0) * (z1 - z0) * 2.4); i < n; i++) {
      const r = (j) => chance(k * 1000 + i * 5 + j), half = 0.35 + r(0) * 0.4, t = r(1) * Math.PI, ux = Math.cos(t), uz = Math.sin(t), px = Math.abs(ux) * half + 0.03, pz = Math.abs(uz) * half + 0.03;
      const x = x0 + px + r(2) * (x1 - x0 - 2 * px), z = z0 + pz + r(3) * (z1 - z0 - 2 * pz), w = 0.014, p = (a, e) => [x + ux * a - uz * e, z + uz * a + ux * e];
      b.prism('plain', [p(-half, -w), p(half, -w), p(half, w), p(-half, w)], 0.014, 0.021, '#A8966A', FLAT);
    }
  });

  // ---------- the ceiling ----------
  b.box('carpet', RECESS.x0, RECESS.x1, TOP, TOP + 0.02, RECESS.z0, RECESS.z1, '#d9d3c0', OVERHEAD);
  for (const [x0, x1, z0, z1] of [[X0, X1, Z0, RECESS.z0], [X0, X1, RECESS.z1, Z1], [X0, RECESS.x0, RECESS.z0, RECESS.z1], [RECESS.x1, X1, RECESS.z0, RECESS.z1]]) b.box('plain', x0, x1, SOFFIT, TOP, z0, z1, WALL, { top: false, under: false }).box('plain', x0, x1, SOFFIT, SOFFIT + 0.01, z0, z1, EDGE, OVERHEAD);
  for (const x of BEAMS) {
    b.box('plain', x - BEAM_HALF, x + BEAM_HALF, SOFFIT, TOP, RECESS.z0, RECESS.z1, WALL, { top: false, under: false }).box('plain', x - BEAM_HALF, x + BEAM_HALF, SOFFIT, SOFFIT + 0.01, RECESS.z0, RECESS.z1, UNDER, OVERHEAD);
    const e = x + BEAM_HALF; // light hidden along its side, and the glow of it on the concrete
    for (let z = RECESS.z0 + 0.1; z < RECESS.z1 - 0.5; z += 1.2) {
      const z1 = Math.min(RECESS.z1 - 0.05, z + 1.05);
      b.box('plain', e, e + 0.12, 3.45, 3.49, z, z1, LIGHT, { glow: true }).box('carpet', e, e + 0.6, TOP - 0.012, TOP - 0.01, z - 0.04, z1 + 0.04, '#f7e6b8', OVERHEAD).box('plain', e, e + 0.35, TOP - 0.018, TOP - 0.016, z + 0.05, z1 - 0.05, '#fff6da', OVERHEAD);
    }
  }
  const downlight = (x, z, y) => b.cylinder('plain', x, z, 0.09, y - 0.015, y, LIGHT, { glow: true, segments: 10, top: false });
  BEAMS.forEach((x, i) => { if (i % 2) for (const z of [248.5, 252.2, 255.8, 259.4]) downlight(x, z, SOFFIT); });
  for (const x of [213.92, 217.8, 221.65, 225.5, 229.5]) { downlight(x, 246.2, SOFFIT); downlight(x, 261.4, SOFFIT); }
  for (const z of [247.9, 259.4]) downlight(231.6, z, SOFFIT);
  kit.ceilings.push({ ring: rect(X0, X1, Z0, Z1), height: SOFFIT }); // where one may not go higher: the beams
  kit.room(WEST, X0, Z0, DESK_Z, { floor: null, ceiling: SOFFIT, ceilingColor: EDGE });
  kit.room(WEST, X0 - 0.15, GRILL.z0, GRILL.z1, { floor: null, ceiling: LOW, ceilingColor: '#d6cfba' });
  kit.room(X0, DISH.x1, DISH.z0, DISH.z1, { floor: null, ceiling: LOW });
  for (const z of [250, 252.8, 255.4]) downlight(211, z, LOW);
  for (const x of [209.2, 211]) downlight(x, 247.2, SOFFIT);
  for (const x of [213.6, 216.2]) kit.light(x, 264, LOW, 0.6, 0.6);
  for (const [x, z] of [[222.62, 247.5], [220.68, 250.5], [226.48, 250.5], [220.68, 254], [226.48, 254], [218.75, 257], [224.55, 257]]) d.petalLamp(x, z, 2.55, { radius: 0.6, top: SOFFIT, color: '#D3151C' });

  // ---------- the salad bar's end ----------
  const section = (x, angle, z0, z1, options) => d.counter(x, (z0 + z1) / 2, { angle, length: z1 - z0, front: { color: COPPER, material: 'wood' }, top: SPECKLED, kick: STEEL, ...options });
  const joints = (x, z0, z1) => { for (let z = z0 + 1.6; z < z1 - 0.4; z += 1.6) b.box('plain', x - 0.004, x + 0.004, 0.1, 0.86, z - 0.006, z + 0.006, '#5d2817'); };
  const BAR = 230.65;
  section(BAR, Math.PI, 249.7, 250.4, { pans: false }); section(BAR, Math.PI, 250.4, 255.8); section(BAR, Math.PI, 255.8, 257.7, { pans: false });
  joints(BAR - 0.45, 249.7, 257.7);
  d.plates(d.at(BAR, 250.05, Math.PI), 0, 0, 2); d.plates(d.at(BAR, 257.35, Math.PI), 0, 0, 2);
  for (const [z, soup] of [[256.2, '#b5532a'], [256.75, '#d9b66a']]) b.cylinder('plain', BAR, z, 0.2, 0.92, 0.97, STEEL, { segments: 14, under: false }).cylinder('carpet', BAR, z, 0.17, 0.97, 0.975, soup, { segments: 14, ...FLAT });
  // The cooks' side: a steel counter along the wall, a low gate at both ends
  b.box('plain', 232.35, X1, 0, 0.88, 250, 257.4, STEEL).box('plain', 232.32, X1, 0.88, 0.92, 250, 257.4, '#cdd1d4').blockBox(232.35, X1, 0, 1.4, 250, 257.4);
  for (const z of [249.6, 257.7]) b.box('plain', 231.1, X1, 0.1, 0.95, z, z + 0.1, STEEL).blockBox(231.1, X1, 0, 1.4, z, z + 0.1);
  // Green glass, streaked from top to bottom, in tall panes
  const GLASS = { z0: 250, z1: 257.4, y0: 0.92, y1: 2.75 }, STREAKS = 60, streak = (GLASS.z1 - GLASS.z0) / STREAKS;
  for (let i = 0; i < STREAKS; i++) { const m = 1.3 + chance(i) * 1.1, z = GLASS.z0 + i * streak; [[GLASS.y0, m], [m, GLASS.y1]].forEach(([y0, y1], j) => b.box('plain', X1 - 0.03, X1, y0, y1, z, z + streak, GREENS[Math.floor(chance(i * 2 + j + 0.5) * GREENS.length)], { top: false, under: false, glow: true })); }
  for (let i = 1; i < 5; i++) { const z = GLASS.z0 + (i * (GLASS.z1 - GLASS.z0)) / 5; b.box('plain', X1 - 0.034, X1 - 0.03, GLASS.y0, GLASS.y1, z - 0.005, z + 0.005, '#c4d29a', { top: false, under: false }); }
  for (const [z0, z1] of [[249.6, 250], [257.4, 257.9]]) b.box('plain', X1 - 0.08, X1, 0.1, SOFFIT, z0, z1, '#E2D6AC', { top: false });
  // The steel canopy over the bar, and the three words on its edge
  b.box('plain', 230, 231.4, 2.55, 2.68, 249.9, 257.5, '#c3c8cc').box('plain', 230.45, 230.55, 2.54, 2.55, 250.1, 257.3, LIGHT, { glow: true, top: false });
  for (const z of [250.4, 253.7, 257]) for (const x of [230.2, 231.2]) b.box('plain', x - 0.012, x + 0.012, 2.68, SOFFIT, z - 0.012, z + 0.012, BLACK, { top: false, under: false });
  [251.3, 254.2, 257].forEach((z, i) => { b.box('plain', 229.99, 230.02, 2.66, 3.03, z - 0.39, z + 0.39, '#990000'); d.sign(230.01, 2.845, z, -1, 0, i, 0.77); });
  // Drinks, either side of the glass
  for (const [z0, z1] of [[246.3, 249.6], [257.9, 261.4]]) b.box('tile', X1 - 0.02, X1, 0.9, SOFFIT, z0, z1, BROWN_TILE, { top: false });
  const side = { angle: Math.PI, depth: 0.65, color: '#77695a', top: '#3b3632' };
  const first = d.sideCounter(232.62, 247.9, { ...side, length: 3 }), second = d.sideCounter(232.62, 259.35, { ...side, length: 2.5 });
  for (const e of [1, 0.4]) { first('plain', -0.17, 0.17, 0.91, 1.0, e - 0.15, e + 0.15, BLACK); first('plain', -0.14, 0.14, 1.0, 1.06, e - 0.12, e + 0.12, STEEL); } // waffle irons
  for (const e of [-0.24, -0.56]) { first('plain', -0.18, 0.12, 0.91, 1.42, e - 0.13, e + 0.13, '#b3121d'); first('plain', -0.15, 0.09, 1.42, 1.5, e - 0.1, e + 0.1, BLACK); first('plain', 0.12, 0.18, 1.0, 1.06, e - 0.02, e + 0.02, BLACK); }
  d.plates(first, -1.1, 0, 2);
  d.sodaMachine(second, 0.75); d.juiceMachine(second, 0.11, { color: '#c4202e' }); d.cereal(second, -0.64, 5); d.softServe(232.54, 260.97, Math.PI);
  for (const [z, y, w, h] of [[253.4, 1.75, 0.95, 0.55], [247.6, 2, 1, 0.6], [259.4, 2, 1, 0.6]]) d.screen(X1 - 0.075, z, Math.PI, { y, w, h, ceiling: 0, color: '#b5382a' });

  // ---------- the grill and pizza ----------
  const COOK = 209.65;
  section(COOK, 0, GRILL.z0, 249.6, { pans: false }); section(COOK, 0, 249.6, 251.7); section(COOK, 0, 251.7, 254, { pans: false, guard: false }); section(COOK, 0, 254, GRILL.z1, { pans: false });
  joints(COOK + 0.45, GRILL.z0, GRILL.z1);
  d.plates(d.at(COOK, 249.25, 0), 0, 0, 2);
  for (const [i, z] of [254.4, 254.85, 255.3, 255.75].entries()) b.box('wood', COOK - 0.2, COOK + 0.2, 0.92, 0.94, z - 0.2, z + 0.2, '#b98a55', { under: false }).cylinder('carpet', COOK, z, 0.17, 0.94, 0.96, i % 2 ? '#d9862f' : '#e0a93b', { segments: 12, under: false }).cylinder('carpet', COOK, z, 0.12, 0.96, 0.963, i % 2 ? '#b9372f' : '#e9c25a', { segments: 8, ...FLAT });
  b.cylinder('plain', 208.45, 252.8, 0.6, 0, 0.88, STEEL, { segments: 18, under: false }).cylinder('plain', 208.45, 252.8, 0.65, 0.88, 0.95, '#1b1b1c', { segments: 18 }).cylinder('plain', 208.45, 252.8, 0.75, 2.3, LOW, STEEL, { segments: 18, top: false });
  d.kitchenLine(WEST + 0.4, 250.4, { length: 2.8 }); d.pizzaOven(WEST + 0.45, 255, 0, { w: 1.6, depth: 0.9, h: 1.7 });
  for (const z of [250.6, 252.8, 255]) d.screen(209.6, z, 0, { y: 2.3, w: 0.95, h: 0.5, ceiling: LOW, color: '#b5382a' });

  // ---------- the pale wall ----------
  // Flat on the wall at x, which faces x+: strip(z0, y0, z1, y1, wide, color, out)
  const strip = (za, ya, zc, yc, wide, color, out) => {
    const u0 = -za, u1 = -zc, l = Math.hypot(u1 - u0, yc - ya) || 1, ox = (-(yc - ya) / l) * (wide / 2), oy = ((u1 - u0) / l) * (wide / 2), p = (u, y) => [X0 + out, y, -u];
    b.quad('plain', [p(u0 - ox, ya - oy), p(u1 - ox, yc - oy), p(u1 + ox, yc + oy), p(u0 + ox, ya + oy)], [[0, 0], [1, 0], [1, 1], [0, 1]], color, 1);
  };
  const disc = (z, y, r, color, out) => { const ring = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8); b.quad('plain', ring.map((t) => [X0 + out, y + r * Math.sin(t), z - r * Math.cos(t)]), ring.map(() => [0, 0]), color, 1); };
  // Panels with raised, rounded cells, like pebbles side by side
  const PANEL = { y0: 1.1, y1: 2.75 };
  for (const [z0, z1] of [[248.8, 250], [255.9, 260.8]]) {
    b.box('plain', X0, X0 + 0.02, PANEL.y0, PANEL.y1, z0, z1, RELIEF, { glow: true });
    const n = Math.round((z1 - z0) / 0.8), w = (z1 - z0) / n, h = (PANEL.y1 - PANEL.y0) / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const s = i * 2 + j + z0, cz = z0 + (i + 0.5) * w, cy = PANEL.y0 + (j + 0.5) * h, turn = chance(s) * 3, rz = w * (0.38 + chance(s + 0.3) * 0.08), ry = h * (0.36 + chance(s + 0.6) * 0.1);
      const at = (k) => { const t = (k / 14) * Math.PI * 2, r = 1 + 0.09 * Math.sin(2 * t + turn); return [cz + rz * r * Math.cos(t), cy + ry * r * Math.sin(t)]; };
      for (let k = 0; k < 14; k++) { const [za, ya] = at(k), [zc, yc] = at(k + 1); strip(za, ya - 0.012, zc, yc - 0.012, 0.03, '#c3b793', 0.023); strip(za, ya, zc, yc, 0.022, '#faf5e4', 0.026); }
    }
  }
  disc(252.8, 2.77, 0.17, '#55585c', 0.02); disc(252.8, 2.77, 0.15, '#f7f6f1', 0.026); // the clock, at ten past ten
  strip(252.8, 2.77, 252.86, 2.82, 0.016, BLACK, 0.032); strip(252.8, 2.77, 252.71, 2.83, 0.011, BLACK, 0.032);

  // The mustard bench along it, with three small tables. Only its back blocks: tables and arms keep the player off it, and
  // those who sit there come in between two tables
  const BENCH = { x1: X0 + 0.6, z0: 256, z1: 260.7 }, SMALL = [256.7, 258.3, 259.9];
  b.box('plain', X0, BENCH.x1 - 0.05, 0, 0.12, BENCH.z0, BENCH.z1, BLACK).box('plain', X0, BENCH.x1, 0.12, 0.45, BENCH.z0, BENCH.z1, MUSTARD).box('plain', X0, X0 + 0.15, 0.45, 0.98, BENCH.z0, BENCH.z1, '#cdb35a').box('plain', X0, X0 + 0.17, 0.98, 1.03, BENCH.z0, BENCH.z1, BLACK);
  b.blockBox(X0, X0 + 0.2, 0, 1.03, BENCH.z0, BENCH.z1);
  for (const z of [257.5, 259.1]) b.box('plain', X0 + 0.15, X0 + 0.156, 0.47, 0.97, z - 0.008, z + 0.008, '#8f7a34').box('plain', X0 + 0.15, BENCH.x1 + 0.004, 0.2, 0.454, z - 0.008, z + 0.008, '#8f7a34');
  for (const z of [BENCH.z0 - 0.05, BENCH.z1 - 0.05]) b.box('plain', X0, X0 + 0.7, 0, 0.8, z, z + 0.1, BLACK, { solid: true });
  SMALL.forEach((z, i) => {
    d.longTable(213.05, z, { length: 1.1, width: 0.6, seats: 2, sides: [1], top: TABLE, base: STEEL, chairs: CHAIRS });
    const gap = i ? 259.1 : 257.5; // the way in between two tables
    for (const off of [-0.28, 0.28]) kit.seat(X0 + 0.4, z + off, 1, 0, { room: 'Dining hall', via: [[214.3, gap], [X0 + 0.45, gap]] });
  });
  // A lattice of dark wood hung over it, and amber lamps over the high tables
  const LATTICE = { x0: 212.3, x1: 216.6, z0: 255.4, z1: 260.4 };
  for (let i = 0; i <= 7; i++) { const x = LATTICE.x0 + 0.03 + (i * (LATTICE.x1 - LATTICE.x0 - 0.06)) / 7; b.box('wood', x - 0.03, x + 0.03, 2.85, 2.95, LATTICE.z0, LATTICE.z1, DARK_WOOD); }
  for (let i = 0; i <= 8; i++) { const z = LATTICE.z0 + 0.03 + (i * (LATTICE.z1 - LATTICE.z0 - 0.06)) / 8; b.box('wood', LATTICE.x0, LATTICE.x1, 2.86, 2.94, z - 0.03, z + 0.03, DARK_WOOD); }
  for (const x of [212.9, 214.9]) for (const z of [256, 259.8]) b.box('plain', x - 0.008, x + 0.008, 2.94, SOFFIT, z - 0.008, z + 0.008, BLACK, { top: false, under: false });
  for (const z of [255.6, 257, 258.4, 248.2, 249.6]) b.cylinder('plain', 215.9, z, 0.075, 2.2, 2.36, AMBER, { segments: 8, glow: true }).cylinder('plain', 215.9, z, 0.045, 2.36, 2.45, '#c9772a', { segments: 8, glow: true }).box('plain', 215.893, 215.907, 2.45, TOP, z - 0.007, z + 0.007, BLACK, { top: false, under: false });

  // ---------- tables ----------
  const along = { angle: Math.PI / 2, top: TABLE, base: STEEL, chairs: CHAIRS }; // running along x
  for (const z of [250.5, 254, 257]) for (const x of [220.2, 226.2]) d.longTable(x, z, { ...along, length: 4.6, seats: 7 });
  for (const x of [223.5, 225.975, 228.45]) d.longTable(x, 247.5, { ...along, length: 1.25, seats: 2 });
  for (const x of [219.2, 224.55, 227.4]) d.roundTable(x, 260.02, { radius: 0.45, top: TABLE, base: STEEL, chairs: CHAIRS });
  for (const [z0, z1, seats] of [[254.9, 259.1, 6], [247.2, 250.6, 5]]) {
    d.highTable(215.9, (z0 + z1) / 2, { length: z1 - z0, width: 0.7, seats, top: BLACK, base: BLACK, stool: BLACK });
    for (const z of [z0 + 0.9, z1 - 0.9]) b.box('plain', 215.83, 215.97, 1.05, 1.18, z - 0.09, z + 0.09, STEEL, { under: false });
  }

  // ---------- the rest ----------
  // The desk at the door, boxes to take food out in, the queue's blue belt
  d.cashier(211.35, 247.3, 0, { length: 1.8, color: COPPER, top: SPECKLED });
  const RACK = { x0: 208, x1: 208.9, z0: 245.45, z1: 245.9 };
  for (const x of [RACK.x0, RACK.x1 - 0.03]) for (const z of [RACK.z0, RACK.z1 - 0.03]) b.box('plain', x, x + 0.03, 0, 1.7, z, z + 0.03, STEEL, { under: false });
  for (const y of [0.25, 0.75, 1.25, 1.68]) { b.box('plain', RACK.x0, RACK.x1, y, y + 0.02, RACK.z0, RACK.z1, STEEL); if (y < 1.6) for (let i = 0; i < 3; i++) b.box('plain', RACK.x0 + 0.06 + i * 0.27, RACK.x0 + 0.29 + i * 0.27, y + 0.02, y + 0.3 + (i % 2) * 0.08, RACK.z0 + 0.08, RACK.z1 - 0.08, '#f0ede4', { under: false }); }
  b.blockBox(RACK.x0, RACK.x1, 0, 1.7, RACK.z0, RACK.z1);
  d.queue([[217.6, 246.9], [217.6, 248]]); b.box('plain', 217.59, 217.61, 0.85, 0.92, 246.93, 247.97, '#2456a8');
  // A low divider by the back windows: a bench against a rippled panel, a pale streaked screen on top
  const D = { x0: 222.15, x: 222.6, x1: 222.85, z0: 259.1, z1: 260.9 };
  b.box('wood', D.x, D.x1, 0, 0.82, D.z0, D.z1, COPPER).box('wood', D.x - 0.03, D.x1 + 0.03, 0.82, 0.85, D.z0, D.z1, DARK_WOOD).box('wood', D.x0, D.x, 0, 0.4, D.z0, D.z1, COPPER).box('wood', D.x0 - 0.02, D.x, 0.4, 0.45, D.z0, D.z1, DARK_WOOD);
  b.box('plain', 222.71, 222.74, 0.85, 1.35, D.z0, D.z1, '#e4e8e2').blockBox(D.x0, D.x1, 0, 1.35, D.z0, D.z1);
  for (let i = 0; i < 40; i++) { const z = D.z0 + 0.03 + chance(i + 300) * (D.z1 - D.z0 - 0.06), y = 0.88 + chance(i + 350) * 0.3; b.box('plain', 222.706, 222.744, y, y + 0.08 + chance(i + 390) * 0.08, z - 0.005, z + 0.005, ['#c98a3a', '#7f9a55', '#a9583a', '#8a9aa0'][i % 4], { top: false, under: false }); }
  for (const [x, z] of [[216.5, 261.86], [229.3, 261.8], [208.1, 248.2], [232.55, 245.75]]) d.plant(x, z, { tall: 1.7 });

  // The dish return: steel below, white above, the hatch in the far wall
  b.box('plain', X0, X0 + 0.02, 0, 0.9, DISH.z0, DISH.z1, STEEL).box('plain', DISH.x1 - 0.02, DISH.x1, 0, 0.9, DISH.z0, DISH.z1, STEEL).box('plain', X0, DISH.x1, 0, 0.9, DISH.z1 - 0.02, DISH.z1, STEEL);
  d.dishReturn(214.9, DISH.z1, -Math.PI / 2, 3); b.blockBox(213.32, 216.48, 0, 1.4, DISH.z1 - 0.36, DISH.z1);
  for (let i = 0; i < 5; i++) b.box('plain', 213.55 + i * 0.56, 213.99 + i * 0.56, 0.91, 1.02, DISH.z1 - 0.32, DISH.z1 - 0.08, i % 2 ? '#3f6f8f' : '#7c7f83', { under: false });
  b.box('plain', 217.1, 217.7, 0, 0.95, 262.5, 263.1, '#4a4d52', { solid: true }).box('plain', 217.25, 217.55, 0.95, 0.955, 262.65, 262.95, '#17181a', FLAT);

  const door = [DOORS[0].x, 246.3], lane = [213.92, 246.2], bar = [229.35, 252.25];
  return finishPlan({
    id: 'usc/EVK/dining', name: NAME, place: PLACE, kit, rooms: WORDS,
    zones: [[WEST - 0.1, X1 + 0.05, Z0 - 0.1, Z1 + 0.1], [X0 - 0.1, DISH.x1 + 0.1, Z1, DISH.z1 + 0.1]],
    spots: insideDoors(PLACE, NAME, DOORS),
    layout: { rooms: [
      { name: 'Dining hall', rect: [X0, X1, Z0, Z1], y: 0 }, { name: 'Entrance desk', rect: [WEST, X0, Z0, DESK_Z], y: 0 },
      { name: 'Grill and pizza', rect: [WEST, X0 - 0.15, GRILL.z0, GRILL.z1], y: 0 }, { name: 'Dish return', rect: [X0, DISH.x1, DISH.z0, DISH.z1], y: 0 },
    ] },
    routes: [
      { name: 'door to salad bar', points: [door, lane, [213.92, 252.25], bar] },
      { name: 'door to grill', points: [door, lane, [213.92, 252.25], [211, 252.25], [211, 255]] },
      { name: 'door to dish return', points: [door, lane, [213.92, 254], [214.5, 256], [214.5, 260.9], [213.4, 261.6], [213.4, 264]] },
      { name: 'door to entrance desk', points: [door, [212.6, 245.87], [210.1, 245.87], [209.8, 247.2]] },
      { name: 'salad bar to drinks', points: [bar, [229.35, 258.6], [231.4, 259.6]] },
      { name: 'salad bar to waffles', points: [bar, [229.75, 249], [231.4, 248]] },
      { name: 'back windows', points: [[214.5, 260.9], [217.5, 261.3], [228.6, 261.4], [229.35, 258.6]] },
    ].map((route) => ({ ...route, from: 0, to: 0 })),
  });
}

// The door from outside: known without building anything indoors
export const DINING_EVK_DOORS = outsideDoors(PLACE, NAME, DOORS);
