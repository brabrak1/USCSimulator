// Inside the Eileen Norris Cinema Theatre (usc/NCT): the foyer, called Frank
// Sinatra Hall, and the cinema behind it.
//
// What it is based on:
//   * The outside walls and all the outside doors are USC survey points.
//   * Photographs of the cinema: curved rows of dark red seats, black ribbed
//     walls with gray columns and barrel-shaped panels over the exits, the lit
//     coffered ceiling between deep gold beams, and the curved cardinal steps
//     up to the screen with its curtains.
//   * A photograph of the foyer: the curved wall of lit wooden display cases,
//     the dark carpet, and part of the curved lit ceiling.
//   * The number of seats, 341, is USC's.
// What is made up (no floor plan was found): the rest of the foyer, with its
// sofas, posters, plants, restrooms and stairs door; what is in the cases; how
// the seats are arranged (14 curved rows and one along the back wall); every
// height; the floor's 1.2 m drop, which puts most side doors a little below
// the ground outside; the curve of the back wall and where it stands; that both
// sides of the hall are alike; the two passages beside the stage; and the
// projection windows; and that the curtain is drawn back from a plain, lit
// screen. The screen is taken to be at the east end, which fits the
// side doors. The photographs date from about 2015 or earlier.
//
// All numbers are meters in the building's own frame: x runs from the front
// doors toward the screen, z across the hall from north to south.
import { createKit, finishPlan, insideDoors, outsideDoors, rect, DARK, STEEL, LIGHT } from './kit.js';
import { createDining, ceilingOver } from './dining.js';
import { PICTURES } from './textures.js';
import { sofa } from './furniture.js';

const PLACE = { x: 20, z: -167, angle: -0.4858 };
const NAME = 'Eileen Norris Cinema Theatre';

const LOBBY = 3.4, SOFFIT = 5.4, COFFER = 7.8, PASSAGE = 1.7; // undersides of the ceilings
const X = { west: -18, front: -16.65, dark: -7.6, screen: 14.6, east: 17.95 }, Z = { north: -10.15, south: 10.85 }; // inner faces of the outside walls
const SLOPE = { x0: -6, x1: 8, drop: 1.2 };
const floorY = (x) => -SLOPE.drop * Math.max(0, Math.min(1, (x - SLOPE.x0) / (SLOPE.x1 - SLOPE.x0)));

// The back wall, the display cases, the rows and the steps are all round one point. th: radians from the middle, north negative
const C = { x: 20, z: 0.35 };
const P = (r, th) => [C.x - r * Math.cos(th), C.z + r * Math.sin(th)];
const span = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const BACK = { hall: 29.4, middle: 29.5, lobby: 29.6, end: 0.3665, door: [0.2423, 0.3033], head: 2.2 };
const DOOR_TH = (BACK.door[0] + BACK.door[1]) / 2;
const CASE = { r0: 29.6, r1: 30.5, half: 0.1815, bays: 8 };

const SIDE_X = [-5.21, -0.03, 5.14], COLUMNS = [-2.66, 2.54, 7.74, 12.89], PANELS = [...SIDE_X, 10.3];
const DOORS = [
  { x: -16.87, z: 0.38, in: [1, 0] },
  ...SIDE_X.map((x, i) => ({ x, z: [-10.39, -10.4, -10.41][i], in: [0, 1] })),
  ...SIDE_X.map((x, i) => ({ x, z: [11.09, 11.08, 11.07][i], in: [0, -1] })),
  { x: 18.17, z: 9.88, in: [-1, 0] }, { x: 18.18, z: -9.31, in: [-1, 0] },
];

const CREAM = '#e6ddcc', CASE_WOOD = '#c88129', FOYER_CARPET = '#3a1512', CHERRY = '#8f4526', RAIL = '#9a6a45';
const CARDINAL = '#8e2a2a', CUSHION = '#7a3a34', SEAT_BACK = '#5a2420', CURTAIN = ['#651516', '#84202a'];
const WALL = '#1b1512', RIB = '#2c211c', BLACK = '#0d0b0b', COLUMN = '#8a857d', PANEL = '#a8a49c', STRIP = '#a8622e';
const DARK_CEILING = '#2a1d1b', BEAM = '#e8d9b4', GOLD = '#c9a23f';

const WORDS = ['SINATRA HALL', 'AUDITORIUM'];

// The part of a round floor or ceiling between the hall's long walls: from radius r to the straight line x = end
function roundEnd(r, end) {
  const n = Math.asin((C.z - Z.north) / r), s = Math.asin((Z.south - C.z) / r);
  return [...span(-n, s, 20).map((th) => P(r, th)), [end, Z.south], [end, Z.north]];
}

export function buildNorris() {
  const kit = createKit({ levels: [[0, LOBBY]] }), d = createDining(kit), { b, wall, windowOn, light } = kit;
  const arcWall = (r0, r1, t0, t1, ...rest) => d.curvedWall(C.x, C.z, r0, r1, Math.PI - t1, Math.PI - t0, ...rest);
  const toStage = (r, th) => d.at(...P(r, th), -th), toLobby = (r, th) => d.at(...P(r, th), Math.PI - th);
  const solid = (x0, x1, y0, y1, z0, z1, color) => b.box('plain', x0, x1, y0, y1, z0, z1, color, { solid: true });
  const over = (ring, y, color) => b.prism('plain', ring, y, y + 0.02, color, { sides: false, top: false, glow: true });
  const exit = (x, y, z, nx, nz) => b.picture(PICTURES.exit, x, y, z, nx, nz, 0.5, 0.25);

  foyer();
  shell();
  sideWalls();
  ceiling();
  seats();
  stage();

  // ---------- the foyer ----------
  function foyer() {
    // Its floor and ceiling end at the curved wall
    const zs = span(Z.north, Z.south, 12), edge = (z) => C.x - Math.sqrt((BACK.middle + 0.05) ** 2 - (z - C.z) ** 2);
    const pieces = zs.slice(1).map((z1, i) => [[X.front, zs[i]], [X.front, z1], [edge(z1), z1], [edge(zs[i]), zs[i]]]);
    for (const [z0, z1] of [[Z.north, -4.3], [5.05, Z.south]]) pieces.push([[X.west, z0], [X.west, z1], [X.front, z1], [X.front, z0]]);
    for (const ring of pieces) {
      b.prism('carpet', ring, -0.05, 0, FOYER_CARPET, { sides: false, under: false });
      over(ring, LOBBY, '#e9e3d6'); ceilingOver(kit, ring, LOBBY);
    }
    wall(-18.23, X.west, 0, LOBBY, -10.38, -4.1, CREAM); wall(-18.23, X.west, 0, LOBBY, 4.85, 11.08, CREAM);
    wall(X.west, X.front, 0, LOBBY, -4.3, -4.1, CREAM); wall(X.west, X.front, 0, LOBBY, 4.85, 5.05, CREAM);
    wall(-16.87, X.front, 0, LOBBY, -4.3, 5.05, CREAM);
    wall(X.west, X.dark, 0, LOBBY, -10.38, Z.north, CREAM); wall(X.west, X.dark, 0, LOBBY, Z.south, 11.08, CREAM);

    // The front doors, between two panes
    const front = X.front, mid = DOORS[0].z;
    windowOn(front, mid, 1, 0, 2.7, 0.06, 2.3, { across: 3, color: DARK }); windowOn(front, mid, 1, 0, 2.7, 2.75, 3.2, { across: 3, color: DARK });
    for (const z of [-2.03, 2.78]) windowOn(front, z, 1, 0, 2.1, 0.06, 3.2, { across: 2, color: DARK });
    b.box('plain', front, front + 0.07, 2.3, 2.75, mid - 1.35, mid + 1.35, DARK); exit(front + 0.08, 2.52, mid, 1, 0);
    for (const i of [-1, 0, 1]) b.box('plain', front + 0.07, front + 0.12, 1.0, 1.05, mid + i * 0.9 - 0.36, mid + i * 0.9 + 0.36, STEEL);

    displayCases();
    // Beside them a picture and a doorway into the cinema on each side
    for (const side of [-1, 1]) {
      const th = side * 0.212, put = toLobby(BACK.lobby, th), [x, z] = P(BACK.lobby + 0.05, th);
      put('wood', -0.02, 0.04, 0.9, 2.4, -0.55, 0.55, '#2c211c');
      b.picture(side < 0 ? PICTURES.sun : PICTURES.flowers, x, 1.65, z, -Math.cos(th), Math.sin(th), 1.0, 1.4);
      const [u, w] = P(BACK.lobby + 0.01, side * DOOR_TH);
      d.sign(u, 2.75, w, -Math.cos(DOOR_TH), side * Math.sin(DOOR_TH), WORDS.indexOf('AUDITORIUM'), 0.9);
    }

    // Lamps: a curved lit panel over the cases, small ones at the sides
    arcWall(31.2, 32.6, -0.17, 0.17, LOBBY - 0.04, LOBBY, '#e8cf98', { glow: true });
    for (const th of span(-0.17, 0.17, 10)) toLobby(31.9, th)('plain', -0.7, 0.7, LOBBY - 0.055, LOBBY - 0.04, -0.02, 0.02, '#f7f0d8', { glow: true });
    for (const z of [-8.5, -5.5, 6.2, 9.2]) light(-14.6, z, LOBBY, 0.2, 0.2);

    for (const z of [-7.2, 7.9]) {
      sofa(kit.facingX(0), -17.35, z, { length: 2.2, seats: 3, color: '#6b2020' });
      for (const along of [-0.65, 0, 0.65]) kit.seat(-17.3, z + along, 1, 0, { height: 0.45, room: 'Lobby', via: [[-16.2, z + along]] });
    }
    const upright = ([u0, v0, u1, v1], share) => { const m = (u0 + u1) / 2, h = ((u1 - u0) * share) / 2; return [m - h, v0, m + h, v1]; }; // the middle of a wide picture
    [[PICTURES.wave, 1 / 3, -9.3], [PICTURES.city, 1 / 3, -5.1], [PICTURES.sun, 2 / 3, 5.9], [PICTURES.flowers, 2 / 3, 10]].forEach(([cell, share, z]) => {
      b.box('plain', X.west, X.west + 0.04, 0.95, 2.55, z - 0.55, z + 0.55, DARK).picture(upright(cell, share), X.west + 0.05, 1.75, z, 1, 0, 1.0, 1.5);
    });
    d.plant(-16.2, -3.7); d.plant(-16.2, 4.4);
    kit.shutDoor(-12.6, Z.north, 0, 1, { sign: PICTURES.restroom }); kit.shutDoor(-12.6, Z.south, 0, -1, { sign: PICTURES.restroom });
    kit.shutDoor(-15.6, Z.north, 0, 1, { sign: PICTURES.stairs });
  }

  // The curved wall of cases: a wooden base, a sloping glass top, lit cabinets, a header
  function displayCases() {
    const { r0, r1, half, bays } = CASE, back = 30.05, lines = span(-half, half, bays), opts = { steps: bays, material: 'wood' };
    arcWall(r0, r1, -half, half, 0, 0.76, CASE_WOOD, opts); arcWall(r0, back, -half, half, 0.76, 1.0, CASE_WOOD, opts);
    arcWall(r1 - 0.03, r1 + 0.02, -half, half, 0.74, 0.79, '#a86a20', opts);
    arcWall(r0, r0 + 0.03, -half, half, 1.0, 2.45, '#3a1820', { steps: bays, glow: true });
    arcWall(r0 + 0.05, 30, -half, half, 1.72, 1.74, '#bcd8d2', { steps: bays });
    arcWall(r0, 30.1, -half, half, 2.45, 3.05, CASE_WOOD, opts); arcWall(29.95, 30, -half, half, 2.43, 2.45, LIGHT, { steps: bays, glow: true });
    // A point on the sloping top: s from 0 at the front to 1 at the back
    const top = (th, s, lift = 0) => { const [x, z] = P(r1 - (r1 - back) * s, th); return [x, 0.76 + 0.24 * s + lift, z]; };
    const card = (t0, t1, s0, s1, lift, color) => b.quad('plain', [top(t0, s0, lift), top(t1, s0, lift), top(t1, s1, lift), top(t0, s1, lift)], [[0, 0], [1, 0], [1, 1], [0, 1]], color, 1);
    for (const th of lines) {
      toLobby((r0 + back) / 2, th)('wood', -0.225, 0.225, 1.0, 2.45, -0.03, 0.03, CASE_WOOD);
      d.beam(top(th, 0, 0.01), top(th, 1, 0.01), 0.05, 0.03, CASE_WOOD, 'wood');
    }
    for (const th of [-half, half]) { const [x, z] = P(back, th); d.sheet('wood', [top(th, 0), top(th, 1), [x, 0.76, z]], [[0, 0], [1, 0], [1, 1]], CASE_WOOD, 0.85); }
    for (let i = 0; i < bays; i++) {
      const t0 = lines[i], t1 = lines[i + 1], th = (t0 + t1) / 2, at = (share) => t0 + (t1 - t0) * share, put = toLobby(29.8, th);
      card(t0, t1, 0, 1, 0, '#4a3226');
      for (let k = 0; k < 3; k++) card(at(0.1 + k * 0.28), at(0.32 + k * 0.28), 0.25 + 0.1 * ((i + k) % 2), 0.75, 0.008, ['#e9e2d0', '#d8d0bf', '#cfc9bd'][(i + k) % 3]);
      put('plain', -0.14, -0.11, 1.04, 1.49, -0.275, 0.275, '#efece4'); // a matted picture on the lower shelf
      const [x, z] = put.spot(-0.1, 0);
      if (i % 2) put('plain', -0.11, -0.105, 1.13, 1.4, -0.18, 0.18, ['#6f7f8a', '#8a7460'][(i >> 1) % 2]); else b.picture(PICTURES.photos, x, 1.265, z, -Math.cos(th), Math.sin(th), 0.47, 0.34);
      for (let k = 0; k < 2 + (i % 2); k++) { const e = (k - (1 + (i % 2)) / 2) * 0.34; put('plain', -0.06, -0.04, 1.74, 2.04, e - 0.11, e + 0.11, ['#b5423a', '#2f6f8f', '#d9a23a', '#59683f', '#e6dcc4'][(i * 2 + k) % 5]); }
      if (i === 3 || i === 4) for (const e of [-0.45, 0.45]) { put('plain', -0.05, 0.05, 1.0, 1.06, e - 0.05, e + 0.05, '#2c211c'); put('plain', -0.02, 0.02, 1.06, 1.3, e - 0.02, e + 0.02, GOLD); }
      b.block([P(r0, t0), P(r0, t1), P(r1, t1), P(r1, t0)], 0, 2.8);
    }
    const [x, z] = P(30.1, 0);
    d.sign(x, 2.75, z, -1, 0, WORDS.indexOf('SINATRA HALL'), 1.2);
  }

  // ---------- the hall's floor and outer walls, and the passages beside the stage ----------
  function shell() {
    b.prism('carpet', roundEnd(BACK.middle + 0.05, SLOPE.x0), -0.05, 0, CARDINAL, { sides: false, under: false });
    for (const [x0, x1] of [[SLOPE.x0, SLOPE.x1], [SLOPE.x1, X.east]]) {
      const ring = [[x0, Z.north], [x0, Z.south], [x1, Z.south], [x1, Z.north]];
      b.quad('carpet', ring.map(([x, z]) => [x, floorY(x), z]), ring.map(([x, z]) => [x / 1.2, z / 1.2]), CARDINAL, 1);
    }
    kit.walk.push({ ring: rect(SLOPE.x0, X.east, Z.north, Z.south), ramp: { from: { x: SLOPE.x0, z: 0 }, to: { x: SLOPE.x1, z: 0 }, y0: 0, y1: -SLOPE.drop }, cut: true });
    kit.ceilings.push({ ring: rect(-9.6, X.screen, Z.north, Z.south), height: SOFFIT });

    // The curved back wall: dark toward the hall, cream toward the foyer
    const { hall, middle, lobby, end, door: [d0, d1], head } = BACK;
    const skins = (t0, t1, y0) => { arcWall(hall, middle, t0, t1, y0, SOFFIT, WALL); arcWall(middle, lobby, t0, t1, y0, LOBBY, CREAM); };
    skins(-d0, d0, 0);
    for (const side of [-1, 1]) {
      const [a, c] = side < 0 ? [-d1, -d0] : [d0, d1], th = side * DOOR_TH;
      skins(...(side < 0 ? [-end, -d1] : [d1, end]), 0); skins(a, c, head);
      b.block([P(hall, a), P(hall, c), P(lobby, c), P(lobby, a)], head, SOFFIT);
      for (const t of [a, c]) toStage(middle, t)('wood', -0.12, 0.12, 0, head, -0.04, 0.04, CHERRY);
      const [x, z] = P(hall - 0.03, th);
      exit(x, 2.45, z, Math.cos(th), -Math.sin(th));
    }
    for (const th of [-0.05, 0, 0.05]) { // projection windows
      const put = toStage(hall - 0.02, th);
      put('plain', -0.02, 0.02, 3.85, 4.4, -0.4, 0.4, '#4a443f'); put('plain', 0.02, 0.03, 3.9, 4.35, -0.35, 0.35, th ? '#2b3440' : '#cfe0ff', { glow: true });
    }

    const low = -SLOPE.drop, PLAIN = '#3a322e';
    for (const [z0, z1] of [[-10.38, Z.north], [Z.south, 11.08]]) { solid(X.dark, X.screen, low, SOFFIT, z0, z1, WALL); solid(X.screen, X.east, low, PASSAGE, z0, z1, PLAIN); }
    solid(X.screen, X.east, low, SOFFIT, -7.95, 8.65, BLACK); // all that is behind the screen
    for (const { z0, z1, at, door } of [{ z0: Z.north, z1: -7.95, at: -9.1, door: -9.31 }, { z0: 8.65, z1: Z.south, at: 9.8, door: 9.88 }]) {
      solid(X.east, 18.19, low, PASSAGE, z0 < 0 ? -10.38 : z0, z0 < 0 ? z1 : 11.08, PLAIN);
      kit.room(14.7, X.east, z0, z1, { y: low, ceiling: PASSAGE - low, floor: null, ceilingColor: '#4a413c' });
      light(16.3, (z0 + z1) / 2, PASSAGE, 0.4, 0.4);
      // The way in from the hall
      solid(14.5, 14.7, low, SOFFIT, z0, at - 0.7, WALL); solid(14.5, 14.7, low, SOFFIT, at + 0.7, z1, WALL); solid(14.5, 14.7, 1.0, SOFFIT, at - 0.7, at + 0.7, WALL);
      for (const z of [at - 0.7, at + 0.7]) b.box('wood', 14.47, 14.73, low, 1.0, z - 0.03, z + 0.03, CHERRY);
      exit(14.47, 1.3, at, -1, 0);
      // The narrow door outside
      b.box('plain', X.east - 0.02, X.east, low, low + 2.16, door - 0.45, door + 0.45, '#5a504a').box('plain', X.east - 0.04, X.east, low, low + 2.1, door - 0.39, door + 0.39, '#17110f');
      b.box('plain', X.east - 0.1, X.east - 0.04, low + 1, low + 1.05, door - 0.3, door + 0.3, STEEL); exit(X.east - 0.03, low + 2.4, door, -1, 0);
    }
  }

  // ---------- the long walls ----------
  function sideWalls() {
    for (const [face, s] of [[Z.north, 1], [Z.south, -1]]) {
      const on = (material, x0, x1, y0, y1, out0, out1, color, options) => b.box(material, x0, x1, y0, y1, face + s * out0, face + s * out1, color, options);
      for (let i = 0; i < 110; i++) {
        const x = -7.4 + i * 0.2, near = PANELS.find((p) => Math.abs(p - x) < 1);
        if (COLUMNS.some((c) => Math.abs(c - x) < 0.3) || (near && near !== PANELS[3])) continue;
        on('plain', x - 0.035, x + 0.035, floorY(x) - 0.02, near ? floorY(near) + 2.15 : SOFFIT, 0, 0.06, RIB, { top: false, under: false });
      }
      for (const x of COLUMNS) {
        on('plain', x - 0.25, x + 0.25, -SLOPE.drop, SOFFIT, 0, 0.3, COLUMN, { solid: true, top: false, under: false });
        on('plain', x + 0.32, x + 0.62, 4.5, 4.9, 0, 0.25, '#121212'); // a speaker
      }
      PANELS.forEach((x, i) => {
        const y = floorY(x), ring = [[-0.9, 0], [-0.6, 0.22], [0, 0.32], [0.6, 0.22], [0.9, 0]].map(([u, v]) => [x + u, face + s * v]);
        b.prism('plain', ring, y + 2.45, y + 4.7, PANEL).prism('wood', ring, y + 2.15, y + 2.45, STRIP);
        for (const side of [-1, 1]) on('wood', x + side * 0.92 - 0.03, x + side * 0.92 + 0.03, y + 2.15, y + 4.7, 0, 0.1, STRIP);
        if (i === 3) return;
        exit(x, y + 2.3, face + s * 0.33, 0, s);
        on('plain', x - 1.0, x + 1.0, y - 0.1, y + 2.15, 0, 0.02, '#3a2e27'); on('plain', x - 0.95, x + 0.95, y - 0.1, y + 2.1, 0, 0.04, '#17110f');
        on('plain', x - 0.008, x + 0.008, y - 0.1, y + 2.1, 0.04, 0.045, '#4a4039');
        for (const side of [-1, 1]) on('plain', x + side * 0.12, x + side * 0.82, y + 1.0, y + 1.05, 0.04, 0.1, STEEL);
      });
    }
  }

  // ---------- the ceiling: a dark edge round a lit opening crossed by four beams ----------
  function ceiling() {
    const O = { x0: -4.5, x1: 11, z0: -8, z1: 8.7 }, flat = (x0, x1, z0, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
    for (const ring of [roundEnd(BACK.hall + 0.05, O.x0), flat(O.x0, O.x1, Z.north, O.z0), flat(O.x0, O.x1, O.z1, Z.south), flat(O.x1, X.screen, Z.north, Z.south)]) over(ring, SOFFIT, DARK_CEILING);
    const lamp = (x, z) => light(x, z, SOFFIT, 0.14, 0.14);
    for (let i = 0; i < 6; i++) for (const z of [O.z0 - 0.4, O.z1 + 0.4]) lamp(-2.75 + i * 2.4, z);
    for (let i = -3; i <= 3; i++) for (const x of [O.x0 - 0.4, O.x1 + 0.4]) lamp(x, C.z + i * 2.4);

    for (const [z0, z1] of [[O.z0 - 0.05, O.z0], [O.z1, O.z1 + 0.05]]) b.box('plain', O.x0, O.x1, SOFFIT, COFFER, z0, z1, '#cfc6b8', { glow: true, under: false });
    for (const [x0, x1] of [[O.x0 - 0.05, O.x0], [O.x1, O.x1 + 0.05]]) b.box('plain', x0, x1, SOFFIT, COFFER, O.z0, O.z1, DARK_CEILING, { under: false });
    over(flat(O.x0, O.x1, O.z0, O.z1), COFFER, '#cdbb98');
    const beams = [[-2.12, -1.22], [1.16, 2.06], [4.44, 5.34], [7.72, 8.62]];
    for (const [x0, x1] of beams) {
      b.box('plain', x0, x1, 5.5, COFFER, O.z0, O.z1, '#241a17', { top: false });
      for (const [u0, u1] of [[x0 - 0.02, x0], [x1, x1 + 0.02]]) b.box('carpet', u0, u1, 5.7, COFFER, O.z0, O.z1, BEAM, { top: false, glow: true });
      for (let i = 0; i < 8; i++) { // lamplight on the side that looks to the back
        const z = O.z0 + ((i + 0.5) * (O.z1 - O.z0)) / 8, x = x0 - 0.03;
        b.quad('plain', [[x, 5.75, z - 0.8], [x, 5.75, z + 0.8], [x, 7.6, z]], [[0, 0], [1, 0], [0.5, 1]], '#fff3d2', 1);
      }
    }
    const edges = [O.x0, ...beams.flat(), O.x1];
    for (let i = 0; i < edges.length; i += 2) for (let k = -4; k <= 4; k++) {
      const x = (edges[i] + edges[i + 1]) / 2, z = C.z + k * 1.86;
      b.box('plain', x - 0.65, x + 0.65, COFFER - 0.01, COFFER, z - 0.65, z + 0.65, '#8a7a62', { top: false, glow: true });
    }
  }

  // ---------- 341 seats: 14 curved rows, and one along the back wall ----------
  function seats() {
    const PITCH = 0.6, open = { under: false };
    function armrest(put, y, e) {
      put('wood', -0.18, 0.16, y + 0.6, y + 0.64, e - 0.025, e + 0.025, RAIL, open);
      put('plain', -0.1, 0.05, y - 0.03, y + 0.6, e - 0.02, e + 0.02, '#17181a', open);
    }
    // via: (th) -> the way in to the seat there
    function row(r, count, via) {
      for (let j = 0; j < count; j++) {
        const th = ((j - (count - 1) / 2) * PITCH) / r, [x, z] = P(r, th), y = floorY(x), put = toStage(r, th);
        put('carpet', -0.2, 0.22, y + 0.36, y + 0.46, -0.25, 0.25, CUSHION, open);
        put('carpet', -0.2, -0.16, y + 0.46, y + 0.88, -0.25, 0.25, CUSHION, open);
        put('wood', -0.27, -0.2, y + 0.34, y + 0.93, -0.28, 0.28, SEAT_BACK, open);
        armrest(put, y, -0.3); if (j === count - 1) armrest(put, y, 0.3);
        kit.seat(x, z, Math.cos(th), -Math.sin(th), { y, height: 0.46, room: 'Auditorium', via: via(th) });
      }
      // It blocks as four long pieces, each as high as the floor there needs
      const half = ((count / 2) * PITCH + 0.02) / r, ends = span(-half, half, 4);
      for (let i = 0; i < 4; i++) {
        const ths = span(ends[i], ends[i + 1], 6);
        b.block([...ths.map((th) => P(r + 0.29, th)), ...ths.reverse().map((th) => P(r - 0.1, th))], -1.3, floorY(P(r, (ends[i] + ends[i + 1]) / 2)[0]) + 0.92);
      }
    }
    for (let i = 0; i < 14; i++) {
      const r = 26.95 - 0.95 * i, count = i === 13 ? 22 : 23, lane = r - 0.44, edge = ((count / 2) * PITCH) / r + 0.6 / lane;
      // In from the nearer aisle, along the curve in front of the row
      row(r, count, (th) => { const side = th < 0 ? -1 : 1, far = edge - Math.abs(th); return span(edge, Math.abs(th), Math.max(1, Math.ceil((far * lane) / 1.4))).map((t) => P(lane, side * t)); });
    }
    row(29.05, 20, (th) => [P(28.2, th)]);
  }

  // ---------- the stage ----------
  function stage() {
    const Z0 = -7.95, Z1 = 8.65, half = Z1 - C.z, low = -SLOPE.drop;
    for (let k = 0; k < 5; k++) {
      const r = 12.1 - 0.35 * k, y = -1.05 + 0.15 * k, reach = Math.asin(half / r), ths = span(-reach, reach, 24), ring = [...ths.map((th) => P(r, th)), [X.screen, Z1], [X.screen, Z0]];
      b.prism('carpet', ring, low, y, CARDINAL, { under: false });
      for (let i = 0; i < 24; i++) b.prism('plain', [P(r + 0.005, ths[i]), P(r + 0.005, ths[i + 1]), P(r - 0.03, ths[i + 1]), P(r - 0.03, ths[i])], y - 0.03, y + 0.004, '#5e1717', { under: false });
      kit.walk.push({ ring: ring.map(([x, z]) => ({ x, z })), y, below: true });
    }
    const TOP = -0.45;
    // The screen, lit and empty, in front of the black wall, a curtain drawn back at each side
    b.box('plain', 14.57, X.screen, -0.12, 5.22, -4.57, 5.27, '#dcd8cc', { glow: true }).box('plain', 14.55, 14.57, 0, 5.1, -4.45, 5.15, '#f4f1e6', { glow: true });
    for (const z0 of [-7.85, 6.75]) {
      for (let i = 0; i < 10; i++) b.box('carpet', X.screen - (i % 2 ? 0.18 : 0.28), X.screen, TOP, SOFFIT, z0 + i * 0.18, z0 + (i + 1) * 0.18, CURTAIN[i % 2], { top: false, under: false });
      b.blockBox(14.3, X.screen, TOP, SOFFIT, z0, z0 + 1.8);
    }
    for (const [z0, z1, rail] of [[-8.05, Z0, Z0 + 0.06], [Z1, 8.75, Z1 - 0.06]]) {
      solid(12.6, X.screen, low, SOFFIT, z0, z1, BLACK);
      d.beam([12.65, 0.05, rail], [13.75, 0.48, rail], 0.05, 0.06, RAIL, 'wood');
    }
  }

  // ---------- what the game and the checks need ----------
  const north = [-7.06, -7.22], south = [-7.06, 7.92], start = [-15.4, 0.38];
  return finishPlan({
    id: 'usc/NCT', name: NAME, place: PLACE, kit, rooms: WORDS, zones: [[-18.25, 18.2, -10.4, 11.1]],
    spots: insideDoors(PLACE, NAME, DOORS).map((s, i) => ({ ...s, at: { ...s.at, y: floorY(DOORS[i].x) } })), // the ground outside stays at 0
    layout: { rooms: [
      { name: 'Lobby', rect: [X.front, -9.6, Z.north, Z.south], y: 0 }, { name: 'Auditorium', rect: [-9.4, 14.5, Z.north, Z.south], y: 0 },
      { name: 'North passage', rect: [14.7, X.east, Z.north, -7.95], y: -SLOPE.drop }, { name: 'South passage', rect: [14.7, X.east, 8.65, Z.south], y: -SLOPE.drop },
    ] },
    routes: [
      { name: 'front doors to the north hall door', points: [start, [-13.2, -5], [-9.47, -7.89], north], from: 0, to: 0 },
      { name: 'front doors to the south hall door', points: [start, [-13.2, 5.7], [-9.47, 8.59], south], from: 0, to: 0 },
      { name: 'down the north aisle and up onto the stage', points: [north, [-5.2, -8.7], [5.14, -8.7], [7.9, -7.2], [7.7, -4.65], [6.75, 0.35], [11.5, 0.35]], from: 0, to: -0.45 },
      { name: 'down the south aisle to the south passage', points: [south, [-5.2, 9.4], [5.14, 9.4], [10.5, 9.8], [16.7, 9.8]], from: 0, to: -SLOPE.drop },
      { name: 'north passage', points: [[5.14, -8.7], [10.5, -9.1], [16.7, -9.1]], from: floorY(5.14), to: -SLOPE.drop },
    ],
  });
}

// The doors from outside: known without building anything indoors. The hall's floor is below the ground at most of them
export const NORRIS_DOORS = outsideDoors(PLACE, NAME, DOORS).map((door, i) => ({ ...door, to: { ...door.to, y: floorY(DOORS[i].x) } }));
