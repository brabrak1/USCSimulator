// Inside the USC Village Dining Hall (usc/MHC/dining): the tall hall under
// its timber roof, and the serving areas behind the arches on both sides.
//
// What it is based on:
//   * The outside walls and the seven doors are from the building's surveyed
//     outline and entrances.
//   * The look is from photographs: roof, trusses and skylights, ring lamps,
//     stained glass, banners, pointed arches, the wood screen with red booths
//     at the west end, long dark tables, which counter is on which side.
// What is made up: how deep each serving area is and where its counters end,
// the food and most drink machines, the corner lobby with its cashier. The number
// of skylights and lamps is simplified, and the side windows over the glass doors
// stand nearer the middle than in the photographs, over the surveyed doors. There
// are fewer tables than in life, so that one can walk between them. The rooms
// behind the dark glass doors were not seen, so those doors stay shut.
//
// All numbers are the hall's own meters: x from the wood end (-) to the glass
// doors (+), z from the north side (-) to the south side (+), y = 0 the ground.
import { createKit, finishPlan, insideDoors, outsideDoors, rect, DARK, STEEL, LAMP } from './kit.js';
import { createDining } from './dining.js';
import { PICTURES } from './textures.js';

const PLACE = { x: -59, z: -586.5, angle: -0.5148721 }, NAME = 'the Village Dining Hall';

const WEST = -15.35, EAST = 15.7, SIDE = 7.3; // inner faces of the tall hall
const AISLE = { x0: -12.35, x1: 13.3, in: 7.75, out: 13.7, h: 3.4 }; // the low parts on both sides: |z| from `in` to `out`
const EAVE = 6.5, RIDGE = 11.3, SPRING = 3, CROWN = 4.7;
const ARCHES = [-9.9, -6, -2.2, 8.2, 11.6], HALF = 1.4, WIDE = [0, 6.1]; // middles of the pointed arches; the wide flat opening
const BAYS = [-10.25, -6.45, -2.65, 1.15, 4.95, 8.75, 12.55], BAY = 1.9; // middles of the roof's bays, and half of one
const roofY = (z) => RIDGE - ((RIDGE - EAVE) / SIDE) * Math.abs(z);

const WALL = '#f4f0e7', HEAD = '#e5e2d9', TRIM = '#fbf8f0', BASE = '#d6ccb6'; // HEAD: the wall's color as archHead shades it
const ROOF = '#b06e34', TRUSS = '#7a4524', DARKWOOD = '#5a3320', LATTICE = '#6b3f26', BACKING = '#17110f';
const TILE = '#a9a8a4', JOINT = '#8f8e8a', STRIP = '#54514d', TOP = '#35302d', CHAIR = '#a65f2c', RED = '#c22a22';
const CLOTH = '#8b0000', GOLD = '#e0b04a', MARBLE = '#dad9d6', STONE = '#3b3d40', COUNTER_WOOD = '#7b4526';

// The middle of each door, the way in, and how far outside it one asks
const GABLE_DOORS = [3.5, 0.77, -1.7, -4.6];
const DOORS = [
  ...GABLE_DOORS.map((z) => ({ x: 16, z, in: [-1, 0], out: 1.2 })),
  { x: 13.5, z: 9.22, in: [-1, 0], out: 1 }, { x: 13.5, z: 12.43, in: [-1, 0], out: 1.1 }, // the corner lobby
  { x: -2.97, z: 13.95, in: [0, -1], out: 1.05 }, // by the drinks
];
export const DINING_VILLAGE_DOORS = outsideDoors(PLACE, NAME, DOORS);

const WORDS = ['SKILLFUL', 'COURAGEOUS', 'FAITHFUL', 'SCHOLARLY', 'AMBITIOUS', 'SUSTAINABILITY', 'IS A WORK OF ART', 'DRINKS'];
const SHIELD = -1, BANNERS = [[-7.95, 0, 4], [-4.1, 1, 3], [-0.4, SHIELD, 2], [6.45, 2, SHIELD], [9.9, 3, 1], [13.35, 4, 0]]; // x, north, south
const TO_SOUTH = Math.PI / 2, TO_NORTH = -Math.PI / 2, TO_WEST = Math.PI; // angles for d's furniture

export function buildDiningVillage() {
  const kit = createKit({ levels: [] }), d = createDining(kit), { b, wall, windowOn } = kit;
  const flat = (x0, x1, z0, z1, y, color) => b.box('plain', x0, x1, 0, y, z0, z1, color, { sides: false, under: false }); // laid on the floor

  // ---------- floor ----------
  flat(WEST, EAST, -AISLE.in, AISLE.in, 0, TILE);
  for (const s of [-1, 1]) flat(AISLE.x0, AISLE.x1, s * AISLE.in, s * AISLE.out, 0, TILE);
  for (let x = 14.85; x > WEST; x -= 1.25) { const z = x > AISLE.x0 && x < AISLE.x1 ? AISLE.out : SIDE; flat(x - 0.008, x + 0.008, -z, z, 0.004, JOINT); }
  for (let z = -13.6; z < AISLE.out; z += 1.6) { const low = Math.abs(z) > SIDE; flat(low ? AISLE.x0 : WEST, low ? AISLE.x1 : EAST, z - 0.008, z + 0.008, 0.004, JOINT); }
  for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) if ((i + 2 * j) % 3) { const x = 15 - 1.25 * i - 0.4 * (j % 3), z = -6.4 + 1.6 * j; flat(x - 0.11, x + 0.11, z - 0.75, z + 0.75, 0.008, STRIP); }

  // ---------- the tall hall's end walls ----------
  wall(WEST - 0.3, WEST, 0, EAVE, -SIDE - 0.1, SIDE + 0.1, WALL); wall(EAST, EAST + 0.3, 0, EAVE, -SIDE - 0.1, SIDE + 0.1, WALL);
  d.gable(WEST, 1, -SIDE, SIDE, EAVE, RIDGE, WALL); d.gable(EAST, -1, -SIDE, SIDE, EAVE, RIDGE, WALL);
  const glass = { arch: 'pointed', material: 'glass', frame: '#2b2a2b', bar: '#2b2a2b' };
  d.archWindow(WEST, 0, 1, 0, 4.6, 3.6, 10, { ...glass, rise: 2.7, across: 4, up: 3 });
  d.archWindow(EAST, 0, -1, 0, 4.6, 3.1, 10, { ...glass, rise: 2.7, across: 4, up: 3 });
  for (const s of [-1, 1]) {
    d.archWindow(WEST, s * 5.2, 1, 0, 2.1, 3.6, 7.4, { ...glass, rise: 1.5 });
    d.archWindow(EAST, s * 4.2, -1, 0, 2.1, 3.1, 6.4, { ...glass, rise: 1.5 });
  }
  for (const z of GABLE_DOORS) {
    windowOn(EAST, z, -1, 0, 1.8, 0.05, 2.5, { across: 2, color: DARK });
    b.box('plain', EAST - 0.12, EAST - 0.07, 1, 1.06, z - 0.7, z + 0.7, STEEL).picture(PICTURES.exit, EAST - 0.03, 2.74, z, -1, 0, 0.4, 0.2);
  }
  d.screen(EAST - 0.05, 2.13, TO_WEST, { y: 1.95, w: 0.85, h: 0.5, ceiling: 0 }); d.screen(EAST - 0.05, -3.15, TO_WEST, { y: 1.92, w: 1, h: 0.56, ceiling: 0 });

  // ---------- the long walls, the same on both sides ----------
  const openings = [...ARCHES.map((x) => [x - HALF, x + HALF]), WIDE].sort((p, q) => p[0] - q[0]);
  for (const s of [-1, 1]) {
    let from = WEST;
    for (const [x0, x1] of [...openings, [AISLE.x1, AISLE.x1]]) {
      wall(from, x0, 0, EAVE, s * SIDE, s * AISLE.in, WALL);
      b.box('plain', from, x0 + 0.03, 0, 0.25, s * (SIDE - 0.03), s * (AISLE.in + 0.03), BASE, { under: false });
      from = x1;
    }
    wall(AISLE.x1, EAST, 0, EAVE, s * SIDE, s * (SIDE + 0.15), WALL);
    wall(WIDE[0], WIDE[1], SPRING, EAVE, s * SIDE, s * AISLE.in, WALL);
    b.box('plain', WIDE[0] - 0.15, WIDE[1] + 0.15, SPRING, SPRING + 0.15, s * (SIDE - 0.05), s * SIDE, TRIM);
    for (const x of [WIDE[0] - 0.15, WIDE[1]]) b.box('plain', x, x + 0.15, 0.25, SPRING, s * (SIDE - 0.05), s * SIDE, TRIM);
    for (const x of ARCHES) arch(x, s);
    b.box('wood', WEST, EAST, 6.2, EAVE, s * (SIDE - 0.25), s * SIDE, TRUSS);
    latticeBox((WIDE[0] + WIDE[1]) / 2, s);
  }
  // A pointed arch's head: its wall, a white molding round it, and brown lattice before a dark backing
  function arch(m, s) {
    const steps = 14, h = (x) => SPRING + (CROWN - SPRING) * (1 - Math.min(1, Math.abs(x - m) / HALF) ** 1.8), z = s * (SIDE - 0.02), back = s * 7.47, grid = s * 7.44;
    d.archHead(m - HALF, m + HALF, Math.min(s * SIDE, s * AISLE.in), Math.max(s * SIDE, s * AISLE.in), SPRING, CROWN, EAVE, { color: HEAD, steps });
    b.blockBox(m - HALF, m + HALF, SPRING, EAVE, s * SIDE, s * AISLE.in);
    const line = Array.from({ length: steps + 1 }, (_, i) => { const x = m - HALF + (2 * HALF * i) / steps; return [x, h(x)]; });
    line.slice(1).forEach(([x, y], i) => d.beam([line[i][0], line[i][1], z], [x, y, z], 0.06, 0.15, TRIM));
    for (const e of [-1, 1]) b.box('plain', m + e * HALF, m + e * (HALF + 0.1), 0.25, SPRING, s * (SIDE - 0.05), s * SIDE, TRIM);
    d.sheet('plain', line.map(([x, y]) => [x, y, back]), line.map(() => [0, 0]), BACKING);
    b.box('wood', m - HALF, m + HALF, 2.95, 3.1, s * 7.36, s * 7.58, LATTICE);
    for (const lean of [-1, 1]) for (let i = -8; i <= 8; i++) {
      const p = (k) => { const t = k / 6; return [m + i * 0.36 - lean * 0.6 + lean * 1.2 * t ** 1.5, SPRING + 0.1 + t * (CROWN - SPRING)]; };
      for (let k = 0; k < 6; k++) { const [x0, y0] = p(k), [x1, y1] = p(k + 1); if ([[x0, y0], [x1, y1]].every(([x, y]) => Math.abs(x - m) < HALF && y < h(x) + 0.03)) d.beam([x0, y0, grid], [x1, y1, grid], 0.03, 0.05, LATTICE); }
    }
  }
  // Diagonal lattice in an upright rectangle. p(u, y) -> [x, y, z]
  function crossed(p, u0, u1, y0, y1, step, color) {
    const h = y1 - y0;
    for (let c = u0 - h; c < u1; c += step) {
      const a = Math.max(u0, c), e = Math.min(u1, c + h);
      if (e - a < 0.03) continue;
      d.beam(p(a, y0 + a - c), p(e, y0 + e - c), 0.03, 0.045, color); d.beam(p(a, y1 - (a - c)), p(e, y1 - (e - c)), 0.03, 0.045, color);
    }
  }
  // The box of lattice over the wide opening, with the post that carries a truss
  function latticeBox(x, s) {
    b.box('plain', x - 1.25, x + 1.25, 4.25, 6.25, s * 7.2, s * SIDE, BACKING);
    b.box('wood', x - 0.2, x + 0.2, 4, EAVE, s * 6.88, s * SIDE, TRUSS).box('wood', x - 0.12, x + 0.12, 3.85, 4, s * 7, s * SIDE, TRUSS);
    for (const e of [-1, 1]) {
      const u0 = e < 0 ? x - 1.28 : x + 0.2, u1 = u0 + 1.08;
      for (const u of [u0, u1 - 0.09]) b.box('wood', u, u + 0.09, 4.2, 6.3, s * 7, s * SIDE, TRUSS);
      for (const y of [4.2, 6.21]) b.box('wood', u0, u1, y, y + 0.09, s * 7, s * SIDE, TRUSS);
      crossed((u, y) => [u, y, s * 7.08], u0 + 0.09, u1 - 0.09, 4.29, 6.21, 0.26, LATTICE);
    }
  }

  // ---------- the roof ----------
  const share = (z) => 1 - z / SIDE, BARS = [-1.4, -0.3, 0.3, 1.4]; // bars between the panels stand at the skylights' edges
  for (const s of [-1, 1]) {
    d.slope(WEST, EAST, s * SIDE, EAVE, 0, RIDGE, { color: ROOF, skylights: BAYS.flatMap((c) => [[c - 1.4, c - 0.3, share(5.9), share(3.9)], [c + 0.3, c + 1.4, share(2.3), share(0.5)]]) });
    const along = (x0, x1, z, w, h, drop, color = TRUSS) => d.beam([x0, roofY(z) - drop, s * z], [x1, roofY(z) - drop, s * z], w, h, color, 'wood');
    const up = (x, w, h, drop) => d.beam([x, EAVE - drop, s * SIDE], [x, RIDGE - drop, 0], w, h, TRUSS, 'wood');
    for (const z of [0.5, 2.3, 3.9, 5.9, 6.6]) along(WEST, EAST, z, 0.05, 0.04, 0.02);
    along(WEST, EAST, 3.4, 0.15, 0.2, 0.12);
    for (const c of BAYS) {
      for (const [x0, x1, z] of [[-BAY, 0.3, 1.4], [1.4, BAY, 1.4], [-BAY, -1.4, 4.9], [-0.3, BAY, 4.9]]) along(c + x0, c + x1, z, 0.05, 0.04, 0.02);
      for (const x of BARS) up(c + x, 0.05, 0.04, 0.02);
      up(c, 0.12, 0.18, 0.11);
    }
    for (const x of [...BAYS.map((c) => c - BAY), BAYS[6] + BAY]) {
      up(x, 0.3, 0.4, 0.24);
      d.beam([x, 6.5, s * 7.2], [x, 9.2, s * -3], 0.03, 0.03, '#8d8578');
    }
  }
  d.beam([WEST, RIDGE - 0.2, 0], [EAST, RIDGE - 0.2, 0], 0.25, 0.35, TRUSS, 'wood');
  kit.ceilings.push({ ring: rect(WEST, EAST, -AISLE.in, AISLE.in), height: EAVE });
  for (const x of BAYS) for (const s of [-1, 1]) d.ringLamp(x, s * 2.5, 5, { radius: 0.95, lamps: 14, top: 9.6 });

  // ---------- banners, standing out from the walls ----------
  function banner(x, s, index) {
    const z = s * 6.825, w = 0.75, y0 = 2.95, y1 = 4.95, m = (y0 + y1) / 2;
    b.box('plain', x - 0.012, x + 0.012, y0, y1, z - w / 2, z + w / 2, CLOTH).box('plain', x - 0.02, x + 0.02, y1, y1 + 0.04, s * 6.38, s * SIDE, '#232427');
    for (const n of [-1, 1]) {
      if (index === SHIELD) { // a plain torch on a shield
        const shape = (points, out, color) => d.sheet('plain', points.map(([u, y]) => [x + n * out, m + y, z + u]), points.map(() => [0, 0]), color);
        const shield = (k) => [[-0.22, 0.27], [-0.22, -0.02], [-0.13, -0.2], [0, -0.3], [0.13, -0.2], [0.22, -0.02], [0.22, 0.27]].map(([u, y]) => [u * k, y * k]);
        shape(shield(1), 0.018, GOLD); shape(shield(0.86), 0.022, CLOTH);
        shape([[-0.02, -0.2], [0.02, -0.2], [0.045, 0.02], [-0.045, 0.02]], 0.026, GOLD); shape([[-0.06, 0.05], [0.06, 0.05], [0.07, 0.11], [0, 0.22], [-0.07, 0.11]], 0.026, GOLD);
        continue;
      }
      const [u0, v0, u1, v1] = PICTURES.room(index), v = (v0 + v1) / 2, e = (v1 - v0) * 0.2, k = (u1 - u0) * 0.03, X = x + n * 0.016, t = -n * (w / 2), l = 0.9;
      b.quad('pictures', [[X, m - l, z - t], [X, m - l, z + t], [X, m + l, z + t], [X, m + l, z - t]], [[u0 + k, v + e], [u0 + k, v - e], [u1 - k, v - e], [u1 - k, v + e]], GOLD, 1);
    }
  }
  for (const [x, north, south] of BANNERS) { banner(x, -1, north); banner(x, 1, south); }

  // ---------- red booths ----------
  // (x, z): the seat on the bench; its table and a chair stand toward `angle`. side: the way round the table to the bench
  function booth(x, z, angle, side, width) {
    const put = d.at(x, z, angle), w = width / 2;
    put('plain', -0.34, 0.24, 0.12, 0.45, -w, w, RED); put('plain', -0.34, 0.16, 0, 0.12, -w, w, '#201d1c', { top: false, under: false }); put('plain', -0.37, -0.2, 0.45, 1, -w, w, RED);
    for (let i = 1; i < 4; i++) { const e = -w + (i * width) / 4; put('plain', -0.2, -0.195, 0.5, 0.97, e - 0.008, e + 0.008, '#8e1a15'); }
    put('wood', 0.47, 1.12, 0.71, 0.75, -0.32, 0.32, TOP); put('plain', 0.76, 0.83, 0.04, 0.71, -0.035, 0.035, '#262524', { top: false, under: false }); put('plain', 0.57, 1.02, 0, 0.04, -0.22, 0.22, '#262524', { under: false });
    d.chair(put, 1.35, 0, { facing: -1, color: CHAIR });
    put.block(0.47, 1.43, 0, 0.85, -0.32, 0.32);
    const seat = (a, face, via) => { const [sx, sz] = put.spot(a, 0), [dx, dz] = put.dir(face, 0); kit.seat(sx, sz, dx, dz, { room: 'Dining hall', via: via.map(([u, e]) => put.spot(u, e)) }); };
    seat(0, 1, [[1.32, side * 0.76], [0.62, side * 0.58]]); seat(1.35, -1, [[2, 0]]);
  }

  // ---------- the wood end ----------
  const FRONT = -14.3, PITCH = 1.525, post = (i) => (i - 4.5) * PITCH; // ten posts, nine bays
  b.box('wood', WEST, -15.25, 0, 2.7, -SIDE, SIDE, DARKWOOD).box('wood', WEST, -14.2, 2.7, 2.9, -SIDE, SIDE, DARKWOOD);
  b.blockBox(WEST, -14.55, 0, 3.6, -SIDE, SIDE);
  for (let i = 0; i < 10; i++) b.box('wood', FRONT - 0.09, FRONT + 0.09, 0, 3.75, post(i) - 0.09, post(i) + 0.09, DARKWOOD, { solid: true });
  for (const s of [-1, 1]) b.box('wood', -15.25, FRONT, 0, 2.7, s * (post(9) + 0.09), s * SIDE, DARKWOOD, { solid: true });
  for (let i = -4; i <= 4; i++) {
    const z = i * PITCH;
    if (Math.abs(i) < 2) { // closed with panels
      b.box('wood', -15.25, -14.42, 0, 2.7, z - 0.67, z + 0.67, DARKWOOD, { solid: true });
      if (i) for (const [y0, y1] of [[0.2, 1.05], [1.2, 2.5]]) for (const e of [-1, 1]) b.box('wood', -14.42, -14.4, y0, y1, z + e * 0.06, z + e * 0.58, '#6d3f27');
    } else {
      b.box('wood', -15.25, -15.23, 1.15, 2.45, z - 0.5, z + 0.5, '#93491f', { glow: true }).box('plain', -15.05, -14.95, 2.66, 2.7, z - 0.08, z + 0.08, LAMP, { glow: true });
      booth(-14.62, z, 0, -Math.sign(i), 1.34);
    }
  }
  d.screen(-14.38, 0, 0, { y: 1.3, w: 1.3, h: 0.85, ceiling: 0 });
  crossed((u, y) => [-14.25, y, u], -SIDE, SIDE, 2.9, 3.5, 0.3, LATTICE);
  b.box('wood', -14.32, -14.18, 3.5, 3.6, -SIDE, SIDE, DARKWOOD);

  // ---------- tables in the hall ----------
  const chairs = { color: CHAIR };
  for (const z of [-5.1, -1.9, 1.9, 5.1]) for (const x of [-7.7, -0.7, 6.3]) d.longTable(x, z, { angle: Math.PI / 2, length: 5.4, width: 0.9, seats: 9, top: TOP, chairs });
  for (const z of [-4.1, 4.1]) d.highTable(11.3, z, { length: 2, width: 0.7, seats: 3, top: TOP, stool: CHAIR });

  // ---------- the low parts: outside walls, ceilings, what is shut ----------
  for (const s of [-1, 1]) {
    wall(AISLE.x0 - 0.25, AISLE.x1 + 0.25, 0, 3.5, s * AISLE.out, s * (AISLE.out + 0.25), WALL);
    wall(AISLE.x0 - 0.25, AISLE.x0, 0, 3.5, s * AISLE.in, s * AISLE.out, WALL); wall(AISLE.x1, AISLE.x1 + 0.25, 0, 3.5, s * AISLE.in, s * AISLE.out, WALL);
    kit.room(AISLE.x0, AISLE.x1, Math.min(s * AISLE.in, s * AISLE.out), Math.max(s * AISLE.in, s * AISLE.out), { floor: null, ceiling: AISLE.h, ceilingColor: '#e6e2d8' });
    for (let x = -6.5; x < AISLE.x1; x += 2.5) for (const z of [8.5, 11.5]) kit.light(x, s * z, AISLE.h, 1.2, 0.15);
    // Dark glass doors in the arch nearest the wood end
    const m = ARCHES[0], z = s * 7.6;
    b.box('plain', m - HALF, m + HALF, 0, SPRING, z, s * AISLE.in, '#2a3136', { solid: true });
    for (let i = 0; i <= 4; i++) { const x = m - HALF + (i * HALF) / 2; b.box('plain', x - 0.05, x + 0.05, 0, 2.95, s * 7.54, z, '#4a3a30'); }
    for (const y of [0, 2.3, 2.87]) b.box('plain', m - HALF, m + HALF, y, y + 0.09, s * 7.54, z, '#4a3a30');
    for (const e of [-1, 1]) b.box('plain', m + e * 0.12 - 0.015, m + e * 0.12 + 0.015, 0.95, 1.35, s * 7.48, s * 7.54, STEEL);
  }
  // A white wall with a screen in the third arch, north
  wall(ARCHES[2] - HALF, ARCHES[2] + HALF, 0, SPRING, -AISLE.in, -7.6, WALL);
  d.screen(ARCHES[2], -7.55, TO_SOUTH, { y: 1.75, w: 1.6, h: 0.9, ceiling: 0 });

  // ---------- north: dish return ----------
  wall(-8.05, -7.9, 0, AISLE.h, -9.4, -AISLE.in, WALL); wall(-4.1, -3.95, 0, AISLE.h, -9.4, -AISLE.in, WALL); wall(-8.05, -3.95, 0, AISLE.h, -9.55, -9.4, WALL);
  b.box('tile', -7.9, -4.1, 0, AISLE.h, -9.4, -9.38, '#fbfaf6');
  d.dishReturn(-6, -9.38, TO_SOUTH, 1.9);
  for (const x of [-7.18, -4.98]) b.box('plain', x, x + 0.16, 0.66, 2.16, -9.38, -9.28, '#b98a35');
  for (const y of [0.64, 2.02]) b.box('plain', -7.18, -4.82, y, y + 0.16, -9.38, -9.27, '#c99a42');
  const words = (index, y, w) => { const [u0, v0, u1, v1] = PICTURES.room(index), v = (v0 + v1) / 2, e = (v1 - v0) * 0.09; b.picture([u0, v - e, u1, v + e], -6, y, -9.36, 0, 1, w, w * 0.18); };
  words(5, 2.72, 2.5); words(6, 2.36, 1.7);

  // ---------- north servery ----------
  wall(-0.75, -0.6, 0, AISLE.h, -AISLE.out, -AISLE.in, WALL);
  const dark = { front: { color: COUNTER_WOOD, stripe: MARBLE }, top: STONE };
  d.counter(2.7, -9.75, { ...dark, angle: TO_SOUTH, length: 6.6 }); d.counter(5.55, -11.95, { ...dark, length: 3.5, guard: false, pans: false });
  b.box('plain', -0.6, 6, 0.02, 0.06, -9.33, -9.29, LAMP, { glow: true });
  d.plates(d.at(5.55, -11.5), 0);
  b.box('tile', -0.6, 5.1, 0.94, AISLE.h, -AISLE.out, -13.68, '#fbfaf6');
  d.kitchenLine(2.25, -13.3, { angle: TO_SOUTH, length: 5.7 });
  for (const x of [1, 3, 5]) d.screen(x, -9.8, TO_SOUTH, { y: 2.35, w: 1.1, ceiling: AISLE.h });
  kit.shutDoor(6.7, -AISLE.out, 0, 1, { w: 1, color: COUNTER_WOOD });
  d.highTable(9.5, -9.9, { angle: Math.PI / 2, length: 3, width: 0.7, seats: 5, top: TOP, stool: CHAIR });
  b.blockBox(7.6, 12.4, 0, 1, -AISLE.out, -13.26);
  for (const x of [8.4, 10, 11.6]) { booth(x, -13.33, TO_SOUTH, 1, 1.6); b.box('plain', x - 0.06, x + 0.06, 1.75, 2.1, -AISLE.out, -13.6, LAMP, { glow: true }); }
  windowOn(AISLE.x1, -11.2, -1, 0, 1.8, 0.9, 2.9, { across: 3, up: 1, color: DARK });

  // ---------- south servery ----------
  const pale = { front: { color: MARBLE, material: 'plain' }, top: '#e6e5e1' };
  d.counter(3.1, 9.75, { ...pale, angle: TO_NORTH, length: 7 }); d.counter(8.225, 9.75, { ...pale, angle: TO_NORTH, length: 3.25, guard: false, pans: false });
  d.counter(0.05, 11.95, { ...pale, angle: TO_WEST, length: 3.5, guard: false, pans: false }); d.plates(d.at(0.05, 11.2, TO_WEST), 0);
  { // the deli case: trays under a bent glass front, seen by its frame
    const put = d.at(8.25, 9.75, TO_NORTH), bend = [[0.34, 0.95], [0.32, 1.1], [0.22, 1.26], [0.02, 1.36]];
    put('plain', -0.36, 0.36, 0.92, 0.95, -1.35, 1.35, STEEL); put('plain', -0.36, 0.04, 1.34, 1.37, -1.35, 1.35, '#cdd1d4'); put('plain', -0.36, 0.1, 1.13, 1.145, -1.3, 1.3, '#cdd1d4');
    ['#c9502e', '#e9dfc4', '#6f9a3f', '#b9372f', '#e2a93b', '#d8c89a'].forEach((color, i) => { const e = -1.1 + i * 0.44; put('carpet', -0.1, 0.27, 0.95, 1.01, e - 0.19, e + 0.19, color); put('carpet', -0.3, 0.05, 1.145, 1.2, e - 0.19, e + 0.19, i % 2 ? '#c98b4a' : '#ecd9b0'); });
    for (const e of [-1.35, -0.45, 0.45, 1.35]) bend.slice(1).forEach(([a, y], i) => { const [x0, z0] = put.spot(bend[i][0], e), [x1, z1] = put.spot(a, e); d.beam([x0, bend[i][1], z0], [x1, y, z1], 0.03, 0.03, '#8f9498'); });
  }
  b.box('tile', 0.5, 9.85, 0.94, AISLE.h, 13.68, AISLE.out, '#fbfaf6');
  d.kitchenLine(5.175, 13.3, { angle: TO_NORTH, length: 9.35 });
  for (const x of [1.5, 4, 8.2]) d.screen(x, 9.8, TO_NORTH, { y: 2.35, w: 1.1, ceiling: AISLE.h });

  // ---------- drinks and cereal ----------
  wall(-8, -7.85, 0, AISLE.h, AISLE.in, AISLE.out, WALL);
  const drinks = d.sideCounter(-7.5, 10.95, { length: 3.9, color: COUNTER_WOOD, top: STONE, tiles: '#fbfaf6' });
  d.sodaMachine(drinks, -1.35); d.sodaMachine(drinks, -0.35); d.coffeeUrns(drinks, 0.65); d.plates(drinks, 1.5, 0, 2);
  const back = d.sideCounter(-6.425, 13.35, { angle: TO_NORTH, length: 2.85, color: COUNTER_WOOD, top: STONE });
  d.cereal(back, 0.35); d.plates(back, -0.75, 0, 3);
  d.softServe(-4.55, 13.3, TO_NORTH);
  d.sign(-7.85, 2.72, 10.6, 1, 0, 7, 1.2);
  d.highTable(-4.6, 10.4, { angle: Math.PI / 2, length: 1.2, width: 0.7, seats: 2, top: TOP, stool: CHAIR });
  windowOn(-6, AISLE.out, 0, -1, 2.4, 1.75, 3.1, { across: 3, color: DARK });
  windowOn(-2.97, AISLE.out, 0, -1, 1.8, 0.05, 2.4, { across: 2, color: DARK }); b.picture(PICTURES.exit, -2.97, 2.65, AISLE.out - 0.03, 0, -1, 0.4, 0.2);

  // ---------- the corner lobby ----------
  wall(9.85, 10, 0, AISLE.h, 9.3, AISLE.out, WALL);
  b.box('wood', 10, 10.03, 0, 2.6, 9.3, AISLE.out, DARKWOOD).box('wood', 10, AISLE.x1, 0, 2.6, AISLE.out - 0.03, AISLE.out, DARKWOOD);
  for (let i = 0; i < 4; i++) b.box('wood', 10.03, 10.045, 0.25, 2.4, 9.45 + i * 1.07, 10.35 + i * 1.07, '#6d3f27').box('wood', 10.12 + i * 0.8, 10.8 + i * 0.8, 0.25, 2.4, AISLE.out - 0.045, AISLE.out - 0.03, '#6d3f27');
  d.cashier(11.2, 11.1, 0, { color: COUNTER_WOOD, top: STONE });
  for (const z of [9.22, 12.43]) { windowOn(AISLE.x1, z, -1, 0, 1.8, 0.05, 2.4, { across: 2, color: DARK }); b.picture(PICTURES.exit, AISLE.x1 - 0.03, 2.65, z, -1, 0, 0.4, 0.2); }

  // ---------- the plan ----------
  const start = [13, 0], gapEast = 2.8, gapWest = -4.2, lane = 8.5; // the gaps between the tables' blocks
  const route = (name, ...points) => ({ name, points, from: 0, to: 0 });
  return finishPlan({
    id: 'usc/MHC/dining', name: 'USC Village Dining Hall', place: PLACE, kit, rooms: WORDS, spots: insideDoors(PLACE, NAME, DOORS),
    zones: [[WEST, EAST, -SIDE, SIDE], [AISLE.x0, AISLE.x1, -AISLE.out, AISLE.out]],
    layout: { rooms: [
      { name: 'Dining hall', rect: [WEST, EAST, -SIDE, SIDE], y: 0 },
      { name: 'North servery', rect: [-0.6, AISLE.x1, -AISLE.out, -AISLE.in], y: 0 },
      { name: 'Dish return', rect: [-7.9, -4.1, -9.4, -AISLE.in], y: 0 },
      { name: 'South servery', rect: [-0.4, 9.85, AISLE.in, AISLE.out], y: 0 },
      { name: 'Drinks and cereal', rect: [-7.85, -0.4, AISLE.in, AISLE.out], y: 0 },
      { name: 'South lobby', rect: [10, AISLE.x1, AISLE.in, AISLE.out], y: 0 },
    ] },
    routes: [
      ...GABLE_DOORS.map((z) => route(`door ${z} to the middle of the hall`, [14.6, z], start, [gapWest, 0])),
      route('to the booths', start, [-12.2, 0], [-12.2, post(6)], [-13.3, post(6)]),
      route('to the dish return', start, [gapWest, 0], [gapWest, -6.55], [ARCHES[1], -6.55], [ARCHES[1], -8.5]),
      route('to the north counter and the booths there', start, [gapEast, 0], [gapEast, -lane], [12.2, -lane], [12.2, -11.25], [7, -11.25]),
      route('to the south counter', start, [gapEast, 0], [gapEast, lane], [9, lane]),
      route('to the drinks and the door by them', start, [gapWest, 0], [gapWest, 6.55], [ARCHES[2], 6.55], [ARCHES[2], lane], [-2.6, 12.55]),
      route('to the corner lobby', start, [13, 6.55], [ARCHES[4], 6.55], [ARCHES[4], lane], [12.2, 9.22], [12.2, 12.43]),
      route('along the south lane', [ARCHES[4], lane], [-6, lane]),
    ],
  });
}
