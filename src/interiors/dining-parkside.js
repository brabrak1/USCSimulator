// Inside Parkside Restaurant & Grill, the dining hall in the south wing of
// Parkside International Residential College (usc/IRC).
//
// What it is based on:
//   * The outside walls are the building's own: the straight wing, the round
//     glass bay on the courtyard, the link and the big round hall.
//   * The look follows photographs and walkthrough videos: the round room with
//     arched windows between gray piers, potted figs and a skylight in a
//     dropped round ceiling; light wood round tables on dark carpet; reddish
//     floorboards; bent serving counters under a lower curved ceiling; an oval
//     of seats inside a low curved wall, with stools along it.
// What is made up: every distance indoors (no floor plan was found; things were
// placed by eye from the photos), the heights of the ceilings, where the dish
// return is, which food is at which counter, and the kitchen behind them. The
// oval of seats may be on another side of the entrance, the bright windows in the
// photos are taken to be the glass bay, and the round room has a window in every
// section, where the outside model has one in every second.
//
// All numbers are meters in the frame of landmarks/parkside-international.js:
// x and z along the wing's walls, z from the entrance toward the round room.
import { createKit, finishPlan, insideDoors, outsideDoors, DARK, STEEL, LIGHT } from './kit.js';
import { createDining, ceilingOver } from './dining.js';
import { PICTURES } from './textures.js';

const PLACE = { x: -500, z: 150, angle: -0.488 };
const NAME = 'Parkside Restaurant & Grill';
const DOORS = [{ x: 1.48, z: 37.44, in: [0, 1], out: 1.75, inside: 1.4 }];

const TOP = 3.5, LOW = 3.0, HIGH = 4.8, DROP = 4.0; // ceilings: the hall; bay and counters; the round room, and the dropped part of it
const HALL = { x0: -3.43, x1: 21, z0: 37.74, z1: 57.13, kitchen: 25, turn: 50.44 }; // the kitchen's wall is at x 25, up to z `turn`
const ROUND = { x: 8.78, z: 59.86, r: 13.39, out: 13.69, z0: 57.43, facets: 16 }; // half a circle of flat pieces, from west through south to east
const SKY = { x: 8.78, z: 62, r: 2.6, out: 8.2 };
const BAY = { x: 16.18, z: 34.54, r: 4.3, out: 4.5, x0: 11.77, x1: 20.59 };
const OVAL = { x: 5.6, z: 45.6, a: 4.2, b: 3.2 }; // the low curved wall, and the ceiling ring over it

const CREAM = '#e9e0cb', PIER = '#b5ab9b', ROUND_WALL = '#cfc6b6', CEILING = '#e6decd', DROPPED = '#d8cdbb', WARM = '#fff0c8';
const BOARDS = '#8a4a32', CARPET = '#4a4038', TILE = '#d8d0bc', KITCHEN = '#edebe4', BASE = '#6b655d';
const MAPLE = '#d9a860', FRONT = '#c48a52', SPECKLED = '#6b6560', CABINET = '#8a4f2a', BLIND = '#e6e4d9', SCREEN = '#2f6fc0';
const FOOD = ['#6f9a3f', '#c9502e', '#e9dfc4', '#4f7d3a', '#e2a93b', '#b9372f', '#8fae55', '#d8c89a'];

const WORDS = ['PARKSIDE', 'DELI', 'GRILL', 'PIZZA', 'SALAD BAR', 'ZERO WASTE', 'DISHES'];
const word = (name) => WORDS.indexOf(name);

// A point of the round wall, r from its middle; t in radians from west through south
const round = (r, t) => [ROUND.x - r * Math.cos(t), ROUND.z + r * Math.sin(t)];
const oval = (a, c, t) => [OVAL.x + a * Math.cos(t), OVAL.z + c * Math.sin(t)];
const FACET = Math.PI / ROUND.facets, DEGREE = Math.PI / 180;

export function buildDiningParkside() {
  const kit = createKit({ levels: [[0, TOP]] }), d = createDining(kit), { b, wall, wallRun, windowOn, room } = kit;
  // Flat pieces from any convex ring: a floor covering, a ceiling, and a dropped part of a ceiling with its edge
  const floor = (material, ring, y, color) => b.prism(material, ring, y - 0.01, y, color, { sides: false, under: false });
  const over = (ring, y, color) => b.prism('plain', ring, y, y + 0.01, color, { sides: false, top: false, glow: true });
  const dropped = (ring, y0, y1) => { over(ring, y0, DROPPED); b.prism('plain', ring, y0, y1, '#e9dfcd', { top: false, under: false }); };
  const downlight = (x, z, y) => b.cylinder('plain', x, z, 0.14, y - 0.015, y, LIGHT, { segments: 10, glow: true, top: false });

  // ---------- floors, ceilings and walls of the hall ----------
  room(HALL.x0 - 0.15, HALL.kitchen + 0.1, HALL.z0 - 0.15, HALL.turn, { ceiling: TOP, floor: 'wood', color: BOARDS, ceilingColor: CEILING });
  room(HALL.x0 - 0.15, HALL.x1 + 0.15, HALL.turn, HALL.z1 + 0.15, { ceiling: TOP, floor: 'wood', color: BOARDS, ceilingColor: CEILING });
  for (const [x0, x1, z0, z1] of [[4.4, 11.4, HALL.z0, 39.9], [21.5, HALL.kitchen, HALL.z0, 50.29]]) b.box('tile', x0, x1, -0.01, 0.006, z0, z1, TILE, { sides: false, under: false });
  wall(HALL.x0 - 0.3, BAY.x0, 0, TOP, HALL.z0 - 0.3, HALL.z0, CREAM); // the entrance is drawn on it
  wall(BAY.x1, HALL.kitchen + 0.3, 0, TOP, HALL.z0 - 0.3, HALL.z0, CREAM);
  wall(BAY.x0, BAY.x1, LOW - 0.02, TOP, HALL.z0 - 0.3, HALL.z0, CREAM); // over the way into the bay
  wallRun('z', HALL.x0 - 0.3, HALL.x0, 0, TOP, HALL.z0, HALL.z1, [{ at: 47.2, w: 1.6, h: 2.3 }], CREAM);
  wall(HALL.kitchen, HALL.kitchen + 0.3, 0, TOP, HALL.z0, 50.29, KITCHEN, 'tile');
  wall(HALL.x1, HALL.kitchen + 0.3, 0, TOP, 50.29, 50.59, KITCHEN, 'tile');
  wall(HALL.x1, HALL.x1 + 0.3, 0, TOP, 50.59, HALL.z1, KITCHEN, 'tile');
  for (const [x0, x1, z0, z1] of [[10.9, 11.7, 40.7, 41.3], [20.95, 21.55, 43, 43.6], [19.9, 21, 49.6, 50.6]]) wall(x0, x1, 0, TOP, z0, z1, '#f1ece0'); // white piers
  for (const [x, z] of [[11.7, 50.45], [1.65, 53.8], [11.6, 53.8]]) d.column(x, z, 0.35, TOP, CREAM);

  // The entrance: a pair of glass doors between two panes
  const [door] = DOORS;
  windowOn(door.x, HALL.z0, 0, 1, 3.8, 0.06, 2.9, { across: 4, color: DARK });
  b.box('plain', door.x - 1.9, door.x + 1.9, 2.2, 2.28, HALL.z0, HALL.z0 + 0.07, DARK);
  for (const side of [-1, 1]) b.box('plain', door.x + side * 0.15, door.x + side * 0.8, 1.0, 1.05, HALL.z0 + 0.07, HALL.z0 + 0.12, STEEL);
  b.picture(PICTURES.exit, door.x, 2.58, HALL.z0 + 0.09, 0, 1, 0.5, 0.25);
  b.box('carpet', 0.38, 2.58, 0, 0.012, HALL.z0 + 0.15, 39.6, '#55565a', { under: false });
  b.picture(PICTURES.welcome, HALL.x0 + 0.02, 1.9, 43.6, 1, 0, 3.2, 0.8);
  d.cashier(-1.5, 40.2, 0, { length: 2, color: FRONT, top: SPECKLED });
  d.screen(HALL.x0 + 0.04, 40.2, 0, { y: 2.05, w: 1.2, h: 0.7, ceiling: 0, color: SCREEN });
  d.queue([[3.9, 38.7], [3.9, 39.8], [3.9, 40.9]]);

  // ---------- the drinks, and the counter along the west wall ----------
  for (const x of [5.6, 7.8, 10]) windowOn(x, HALL.z0, 0, 1, 1.5, 1.35, 2.7, { across: 2 });
  const drinks = d.sideCounter(7.8, 38.115, { angle: Math.PI / 2, length: 6.8, depth: 0.75, color: CABINET, top: SPECKLED }), along = (x) => 7.8 - x;
  d.coffeeUrns(drinks, along(4.9)); d.plates(drinks, along(5.7), 0, 2); d.cereal(drinks, along(6.7), 6); d.plates(drinks, along(7.8), 0, 2);
  d.juiceMachine(drinks, along(8.6), { color: '#c22a2f' }); d.sodaMachine(drinks, along(9.6)); d.juiceMachine(drinks, along(10.6));
  d.softServe(-3.03, 51.6, 0);
  const west = d.sideCounter(-3.055, 53.85, { length: 3.5, depth: 0.75, color: FRONT, top: SPECKLED });
  d.plates(west, -1.1, 0, 2); d.juiceMachine(west, 0.1, { color: '#e9c46a' }); d.coffeeUrns(west, 1.1);
  d.screen(HALL.x0 + 0.04, 56.3, 0, { y: 2.05, w: 1.2, h: 0.7, ceiling: 0, color: SCREEN });

  // ---------- the serving line: bent counters, their customers on the west ----------
  const DEPTH = 0.85;
  function counters(edge) { // edge: the customers' side, from north to south
    for (let i = 1; i < edge.length; i++) {
      const [x0, z0] = edge[i - 1], [x1, z1] = edge[i], l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l, nz = -(x1 - x0) / l; // (nx, nz): toward the staff
      const x = (x0 + x1) / 2 + nx * (DEPTH / 2), z = (z0 + z1) / 2 + nz * (DEPTH / 2), angle = Math.atan2(-nz, -nx);
      d.counter(x, z, { angle, length: l + 0.04, depth: DEPTH, front: { color: FRONT }, top: SPECKLED });
      d.at(x, z, angle).block(-DEPTH / 2, -DEPTH / 2 + 0.08, 0, LOW, -l / 2 - 0.08, l / 2 + 0.08); // nobody jumps over, off a table or a queue belt
    }
  }
  counters([[21.7, 37.74], [21.2, 40.2], [20.95, 43]]);
  counters([[20.9, 44.5], [20.7, 47], [20.05, 49.6]]);
  counters([[19.5, 50.6], [18.9, 52.6], [18.6, 54.6], [18.6, HALL.z1]]);
  b.box('plain', 21.3, 21.36, 0.1, 1, 43.5, 44.65, STEEL).blockBox(21.3, 21.36, 0, LOW, 43.5, 44.65); // the staff's gate
  for (const [x, z] of [[21.8, 39.2], [21.52, 41.4]]) { // oranges piled on the glass
    b.cylinder('plain', x, z, 0.09, 1.435, 1.5, DARK, { segments: 8, under: false });
    [[0.21, 1.5], [0.16, 1.58], [0.09, 1.66]].forEach(([r, y], i) => b.cylinder('carpet', x, z, r, y, y + 0.08, i % 2 ? '#f29a2e' : '#e98a1f', { segments: 9 }));
  }
  // Screens and names hung over the counters
  for (const [x, z, name, at] of [[20.9, 41, 'DELI', 39.7], [20.5, 46.2, 'GRILL', 47.5], [19, 53.6, 'PIZZA', 54.9]]) {
    d.screen(x, z, Math.PI, { y: 2.32, w: 1, h: 0.55, ceiling: LOW, color: SCREEN });
    b.box('plain', x, x + 0.03, 2.36, 2.84, at - 0.5, at + 0.5, DARK).box('plain', x, x + 0.03, 2.84, LOW, at - 0.015, at + 0.015, DARK, { top: false });
    d.sign(x, 2.6, at, -1, 0, word(name), 1);
  }
  b.box('plain', 19.88, 19.9, 1.1, 2.7, 49.65, 50.55, '#4f8a5b'); d.sign(19.88, 2.2, 50.1, -1, 0, word('ZERO WASTE'), 0.8);
  d.queue([[19.25, 45], [19.25, 46.6], [19.25, 48.2]]);
  // Behind them
  d.kitchenLine(24.6, 40.9, { angle: Math.PI, length: 4.6 }); d.kitchenLine(24.6, 47.4, { angle: Math.PI, length: 4.8 });
  kit.shutDoor(HALL.kitchen, 43.9, -1, 0, { color: STEEL });
  d.roundGrill(23.1, 46.8, { hood: 2.2, ceiling: LOW });
  d.pizzaOven(20.55, 53.2, Math.PI, { w: 2, depth: 0.9 });
  // The lower ceiling over it all, its west edge a long curve with light behind it
  const curve = [[20.3, HALL.z0], [19.7, 41], [19.5, 43.2], [19.5, 45], [19.2, 47.5], [18.5, 50], [18.35, HALL.turn], [17.6, 52.6], [17.3, 55], [17.4, HALL.z1]];
  for (let i = 1; i < curve.length; i++) {
    const [x0, z0] = curve[i - 1], [x1, z1] = curve[i], back = z1 <= HALL.turn ? HALL.kitchen : HALL.x1;
    dropped([[x0, z0], [x1, z1], [back, z1], [back, z0]], LOW, TOP);
    b.prism('plain', [[x0 - 0.06, z0], [x1 - 0.06, z1], [x1, z1], [x0, z0]], TOP - 0.08, TOP, WARM, { glow: true, top: false });
  }

  // ---------- the oval: seats inside a low curved wall ----------
  const all = Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2), strip = (a0, c0, a1, c1, t0, t1) => [oval(a0, c0, t0), oval(a0, c0, t1), oval(a1, c1, t1), oval(a1, c1, t0)];
  floor('carpet', all.map((t) => oval(4.1, 3.1, t)), 0.006, CARPET);
  for (let i = 0; i < 16; i++) {
    const t0 = (-50 + (i * 180) / 16) * DEGREE, t1 = (-50 + ((i + 1) * 180) / 16) * DEGREE, { a, b: c } = OVAL;
    b.prism('wood', strip(a - 0.075, c - 0.075, a + 0.075, c + 0.075, t0, t1), 0, 1.07, MAPLE, { solid: true, top: false, under: false });
    b.prism('wood', strip(a - 0.1, c - 0.1, a + 0.3, c + 0.3, t0, t1), 1.07, 1.11, FRONT);
  }
  all.forEach((t, i) => {
    const next = all[i + 1] ?? Math.PI * 2;
    dropped(strip(3.6, 2.6, 5, 4, t, next), 3.05, TOP);
    b.prism('plain', strip(3.54, 2.54, 3.6, 2.6, t, next), TOP - 0.1, TOP, WARM, { glow: true, top: false });
  });
  over(all.map((t) => oval(3.5, 2.5, t)), TOP - 0.02, '#fff4da');
  // Stools along the outside of the low wall, looking over it
  for (const [x, z] of [[9.72, 43.64], [10.38, 45.25], [10.09, 46.95], [8.93, 48.34], [7.2, 49.19], [5.19, 49.39], [3.26, 48.92]]) {
    const put = d.at(x, z, Math.atan2(-(z - OVAL.z) / OVAL.b ** 2, -(x - OVAL.x) / OVAL.a ** 2)); // a: toward the wall
    put('wood', -0.17, 0.17, 0.68, 0.72, -0.18, 0.18, MAPLE); put('wood', -0.18, -0.15, 0.8, 1.05, -0.17, 0.17, MAPLE);
    for (const p of [-1, 1]) for (const q of [-1, 1]) put('plain', p * 0.15 - 0.014, p * 0.15 + 0.014, 0, p < 0 ? 0.82 : 0.68, q * 0.15 - 0.014, q * 0.15 + 0.014, DARK, { top: false, under: false });
    put.block(-0.2, 0.5, 0, 1.05, -0.2, 0.2);
    kit.seat(x, z, ...put.dir(1, 0), { height: 0.72, room: 'Dining hall', via: [put.spot(-0.65, 0)] });
  }

  // ---------- tables. Chairs on the diagonals, so that people pass between two tables ----------
  const DIAGONAL = Math.PI / 4;
  const table = (x, z, turn = DIAGONAL, name = 'Dining hall') => d.roundTable(x, z, { radius: 0.535, seats: 4, turn, top: MAPLE, chairs: { color: MAPLE }, room: name });
  function squareTable(x, z) {
    b.box('wood', x - 0.45, x + 0.45, 0.71, 0.75, z - 0.45, z + 0.45, MAPLE).box('plain', x - 0.04, x + 0.04, 0.04, 0.71, z - 0.04, z + 0.04, DARK, { top: false, under: false });
    b.box('plain', x - 0.28, x + 0.28, 0, 0.04, z - 0.28, z + 0.28, DARK, { under: false }).box('plain', x - 0.06, x + 0.06, 0.75, 0.87, z - 0.08, z + 0.08, STEEL, { under: false });
    for (let i = 0; i < 4; i++) {
      const put = d.at(x, z, (i * Math.PI) / 2);
      d.chair(put, 0.68, 0, { facing: -1, color: MAPLE });
      kit.seat(...put.spot(0.68, 0), ...put.dir(-1, 0), { room: 'Dining hall', via: [put.spot(1.33, 0)] });
    }
    b.block([[0.76, -0.45], [0.76, 0.45], [0.45, 0.76], [-0.45, 0.76], [-0.76, 0.45], [-0.76, -0.45], [-0.45, -0.76], [0.45, -0.76]].map(([u, w]) => [x + u, z + w]), 0, 0.85);
  }
  for (const [x, z] of [[3, 45.6], [7.95, 45.6], [5.6, 43.9], [5.6, 47.1]]) table(x, z); // in the oval
  for (const z of [40.4, 43.3, 46.2, 49.1]) for (const x of [13.3, 16.1]) table(x, z); // the middle of the hall
  for (const x of [0.2, 3.1, 6, 10.2, 13]) { squareTable(x, 52.4); table(x, 55.2, 0); } // the link: square to it, clear of the columns

  // ---------- the round glass bay ----------
  const bay = (r, i) => { const t = (i / 8) * Math.PI; return [BAY.x - r * Math.cos(t), BAY.z - r * Math.sin(t)]; };
  const bayFloor = [[BAY.x0, HALL.z0 - 0.15], ...Array.from({ length: 9 }, (_, i) => bay(BAY.r + 0.1, i)), [BAY.x1, HALL.z0 - 0.15]];
  floor('wood', bayFloor, 0, BOARDS); over(bayFloor, LOW, CEILING); ceilingOver(kit, bayFloor, LOW);
  wall(BAY.x0 - 0.3, BAY.x0, 0, TOP, BAY.z - 0.2, HALL.z0 - 0.3, CREAM); wall(BAY.x1, BAY.x1 + 0.3, 0, TOP, BAY.z - 0.2, HALL.z0 - 0.3, CREAM);
  for (let i = 0; i < 8; i++) {
    b.prism('plain', [bay(BAY.r, i), bay(BAY.r, i + 1), bay(BAY.out, i + 1), bay(BAY.out, i)], 0, LOW + 0.1, '#8d9196', { solid: true });
    const t = ((i + 0.5) / 8) * Math.PI, r = BAY.r * Math.cos(Math.PI / 16);
    d.archWindow(BAY.x - r * Math.cos(t), BAY.z - r * Math.sin(t), Math.cos(t), Math.sin(t), 1.56, 0.15, 2.85, { arch: null, across: 2, up: 3, frame: '#7f858a', bar: '#7f858a' });
  }
  for (const [x, z] of [[16.18, 32], [13.9, 34], [18.46, 34], [14, 36.8], [18.36, 36.8]]) table(x, z, DIAGONAL, 'Dining bay');

  // ---------- the dish return ----------
  room(-7.9, HALL.x0 - 0.15, 45, 50.29, { ceiling: 2.9, floor: 'tile', color: '#e6e3da', ceilingColor: CEILING });
  wall(-8.05, -7.9, 0, TOP, 44.85, 50.44, CREAM); wall(-8.05, HALL.x0 - 0.3, 0, TOP, 44.85, 45, CREAM); wall(-8.05, HALL.x0 - 0.3, 0, TOP, 50.29, 50.44, CREAM);
  b.box('plain', -7.9, HALL.x0 - 0.3, 0.1, 1.1, 45, 45.02, '#a9a69f').box('plain', -7.9, HALL.x0 - 0.3, 0.1, 1.1, 50.27, 50.29, '#a9a69f').box('plain', -7.9, -7.88, 0.1, 1.1, 45, 50.29, '#a9a69f');
  d.dishReturn(-7.88, 47.6, 0, 2.4); b.blockBox(-7.9, -7.5, 0, 1.2, 46.3, 48.9);
  d.sign(HALL.x0, 2.72, 47.2, 1, 0, word('DISHES'), 0.9);

  // ---------- the round room ----------
  const ends = [ROUND.x - ROUND.r, ROUND.x + ROUND.r], N = ROUND.facets;
  const roundFloor = [[ends[0], ROUND.z0 - 0.15], ...Array.from({ length: N + 1 }, (_, i) => round(ROUND.r, i * FACET)), [ends[1], ROUND.z0 - 0.15]];
  floor('wood', roundFloor, 0, BOARDS); over(roundFloor, HIGH, CEILING); ceilingOver(kit, roundFloor, HIGH);
  floor('carpet', [8, ...Array.from({ length: N - 1 }, (_, i) => (i + 1) * 11.25), 172].map((a) => round(13.25, a * DEGREE)), 0.006, CARPET);
  // Its straight side: solid in the east, open to the hall under a deep beam
  const slab = (x0, x1, y0, z0, z1, color) => b.box('plain', x0, x1, y0, HIGH, z0, z1, color, { solid: true });
  slab(13, ends[1] + 0.3, 0, HALL.z1, ROUND.z0, CREAM); slab(ends[0] - 0.3, HALL.x0, 0, HALL.z1, ROUND.z0, CREAM); slab(HALL.x0, 13, 3.2, HALL.z1, ROUND.z0, CREAM);
  slab(ends[0] - 0.3, ends[0], 0, ROUND.z0, ROUND.z, ROUND_WALL); slab(ends[1], ends[1] + 0.3, 0, ROUND.z0, ROUND.z, ROUND_WALL);
  b.box('plain', 13, ends[1], 0, 0.1, HALL.z1 - 0.015, ROUND.z0 + 0.015, BASE, { under: false });
  for (let i = 0; i < 4; i++) b.box('wood', 13.02 + i * 0.6, 13.58 + i * 0.6, 0.12, 2.9, HALL.z1 - 0.04 - (i % 2) * 0.02, HALL.z1, i % 2 ? '#d8b98a' : '#d2b180'); // folding panels
  d.sign(16.6, 1.6, HALL.z1, 0, -1, word('PARKSIDE'), 0.8); d.sign(11.3, 1.6, 41.3, 0, 1, word('PARKSIDE'), 0.6);
  d.sign(2.7, 3.6, ROUND.z0, 0, 1, word('SALAD BAR'), 1.5);
  d.screen(15.8, ROUND.z0 + 0.04, Math.PI / 2, { y: 2.35, w: 1.2, h: 0.7, ceiling: 0, color: SCREEN });
  // Its curve: an arched window in every piece, pale blinds let down to different heights, and gray piers between
  for (let i = 0; i < N; i++) {
    b.prism('plain', [round(ROUND.r, i * FACET), round(ROUND.r, (i + 1) * FACET), round(ROUND.out, (i + 1) * FACET), round(ROUND.out, i * FACET)], 0, HIGH, ROUND_WALL, { solid: true });
    b.prism('plain', [round(ROUND.r - 0.02, i * FACET), round(ROUND.r - 0.02, (i + 1) * FACET), round(ROUND.r, (i + 1) * FACET), round(ROUND.r, i * FACET)], 0, 0.12, BASE, { under: false });
    const t = (i + 0.5) * FACET, [x, z] = round(ROUND.r * Math.cos(FACET / 2), t);
    d.archWindow(x, z, Math.cos(t), -Math.sin(t), 1.6, 1, 3.8, { across: 2, up: 2, frame: '#8b8a86' });
    const down = [1.06, 1.06, 2.05, 1.06, 1.5][i % 5];
    d.at(x, z, -t)('plain', 0.045, 0.06, down, 2.96, -0.73, 0.73, BLIND);
    if (i) { const [u, w] = round(ROUND.r, i * FACET); d.at(u, w, -i * FACET)('plain', -0.05, 0.2, 0, HIGH, -0.35, 0.35, PIER, { top: false, under: false }); }
  }
  d.archWindow(ends[1], 58.5, -1, 0, 1.6, 1, 3.8, { across: 2, up: 2, frame: '#8b8a86' });
  // An arched glass door at the west end, always shut
  d.archWindow(ends[0], 58.5, 1, 0, 1.7, 0.06, 3.8, { across: 2, up: 0, frame: '#8b8a86' });
  b.box('plain', ends[0], ends[0] + 0.06, 2.2, 2.28, 57.65, 59.35, '#8b8a86').box('plain', ends[0] + 0.03, ends[0] + 0.1, 1.0, 1.05, 57.8, 59.2, STEEL);
  // The dropped round ceiling, cut off straight at the hall's side, with the skylight in it
  const M = 32, rim = (t) => (Math.sin(t) < 0 ? Math.min(SKY.out, (ROUND.z0 + 0.02 - SKY.z) / Math.sin(t)) : SKY.out), sky = (r, t) => [SKY.x + r * Math.cos(t), SKY.z + r * Math.sin(t)];
  for (let i = 0; i < M; i++) {
    const t0 = (i / M) * Math.PI * 2, t1 = ((i + 1) / M) * Math.PI * 2;
    dropped([sky(SKY.r, t0), sky(SKY.r, t1), sky(rim(t1), t1), sky(rim(t0), t0)], DROP, HIGH);
  }
  d.roundSkylight(SKY.x, SKY.z, SKY.r, HIGH - 0.05, { spokes: 8, color: '#f1ece0', hub: 0.12 });

  // Salad bars, served from both long sides
  for (const [x0, x1] of [[-1.9, 2.1], [3.3, 7]]) {
    const put = d.at((x0 + x1) / 2, 58.1), l = (x1 - x0) / 2, n = Math.floor((x1 - x0 - 0.3) / 0.46);
    put('plain', -l + 0.05, l - 0.05, 0, 0.1, -0.42, 0.42, '#2b2a29', { top: false, under: false }); put('wood', -l, l, 0.1, 0.86, -0.48, 0.48, FRONT, { top: false }); put('plain', -l - 0.03, l + 0.03, 0.86, 0.92, -0.5, 0.5, STEEL);
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) put('carpet', (i - n / 2) * 0.46 + 0.03, (i - n / 2) * 0.46 + 0.43, 0.92, 0.94, s * 0.06, s * 0.38, FOOD[(i * 3 + (s > 0 ? 4 : 0)) % FOOD.length], { under: false });
      put('plain', -l + 0.05, l - 0.05, 1.42, 1.435, s * 0.04, s * 0.42, '#bcd8d2');
    }
    for (let i = 0; i < 4; i++) { const a = -l + 0.1 + (i * (2 * l - 0.2)) / 3; put('plain', a - 0.015, a + 0.015, 0.92, 1.42, -0.015, 0.015, STEEL, { top: false, under: false }); }
    put('plain', -l + 0.1, l - 0.1, 1.38, 1.42, -0.04, 0.04, LIGHT, { glow: true });
    put.block(-l - 0.03, l + 0.03, 0, 1.4, -0.5, 0.5);
  }

  // Rings of round tables, chairs on the diagonals of the ring
  for (const [r, count, from, step] of [[11.6, 11, 15, 15], [8.3, 8, 20, 20], [5, 4, 36, 36]]) for (let i = 0; i < count; i++) {
    const t = (from + i * step) * DEGREE;
    table(...round(r, t), DIAGONAL - t, 'Dining rotunda');
  }
  table(8.78, 61.4, DIAGONAL, 'Dining rotunda');
  for (const x of [14.6, 17, 19.4]) d.longTable(x, 58.2, { length: 0.75, width: 0.75, seats: 1, top: MAPLE, chairs: { color: MAPLE }, room: 'Dining rotunda' }); // for two, along the wall
  for (const a of [22.5, 67.5, 112.5, 157.5]) d.plant(...round(12.93, a * DEGREE), { tall: 2.2 });

  // ---------- lamps ----------
  for (const [x, z] of [[-1.6, 39.5], [1.5, 40], [7, 40.6], [-1.6, 44.5], [-1.6, 50], [11.4, 39.4], [14.7, 39], [14.7, 41.9], [14.7, 44.8], [14.7, 47.7], [17.3, 44.8], [-1.6, 54], [1.6, 51], [4.6, 53.8], [8.1, 51.2], [8.1, 54.6], [14.6, 53.8], [15.9, 56]]) downlight(x, z, TOP);
  for (const [x, z] of [[20.3, 39.5], [20, 42.4], [19.9, 46], [19.4, 48.6], [18.3, 52], [18, 55.6], [23.4, 40], [23.4, 44], [23.4, 48], [14.3, 34.8], [18.06, 34.8], [16.18, 32.4]]) downlight(x, z, LOW);
  for (let i = 0; i <= 6; i++) downlight(...sky(6.2, (i * Math.PI) / 6), DROP);
  downlight(-5.8, 47.6, 2.9);

  const start = [1.48, 38.84], past = [[2.6, 41.7], [9.9, 41.7], [10.2, 39.9], [11.5, 38.7]]; // past: round the oval and the pier
  return finishPlan({
    id: 'usc/IRC/dining', name: NAME, place: PLACE, kit, rooms: WORDS,
    zones: [
      [-3.75, 25.32, 37.42, 50.62], [-3.75, 21.32, 50.55, 57.5], [-7.95, -3.4, 44.95, 50.35], // the hall, the link, the dish return
      [11.45, 20.91, 34.5, 37.8], [11.32, 21.04, 31.95, 34.6], [12.04, 20.32, 30.45, 32], [13.49, 18.87, 29.65, 30.5], // the bay
      [-4.93, 22.49, 57.1, 65.05], [-3.93, 21.49, 65, 69.05], [-1.43, 18.99, 69, 71.55], [1.56, 16, 71.5, 73.58], // the round room
    ],
    spots: insideDoors(PLACE, NAME, DOORS),
    layout: { rooms: [
      { name: 'Dining hall', rect: [HALL.x0, HALL.x1, HALL.z0, HALL.z1], y: 0 },
      { name: 'Dining rotunda', rect: [-1.2, 18.76, ROUND.z0, 68.6], y: 0 },
      { name: 'Dining bay', rect: [13, 19.36, 31.7, HALL.z0], y: 0 },
      { name: 'Dish return', rect: [-7.9, HALL.x0 - 0.3, 45, 50.29], y: 0 },
    ] },
    routes: [
      { name: 'to the round room', points: [start, [2.6, 41.7], [9.9, 42], [11.4, 42.4], [11.4, 49], [8.1, 50.7], [8.1, 57], [8.5, 59.2]], from: 0, to: 0 },
      { name: 'along the counters', points: [start, ...past, [18, 38.7], [18.3, 43], [18.2, 49.8], [16.4, 53], [16, 56.2]], from: 0, to: 0 },
      { name: 'to the bay', points: [start, ...past, [16.18, 38.7], [16.18, 34.2]], from: 0, to: 0 },
      { name: 'to the dish return', points: [start, [0.2, 41.9], [-1, 43.5], [-1.6, 47.2], [-5.6, 47.2]], from: 0, to: 0 },
      { name: 'west way to the round room', points: [[-1.6, 47.2], [-1.8, 50.9], [-1.8, 55.4], [-2.7, 56.9], [-3, 58], [-3, 59.8]], from: 0, to: 0 },
    ],
  });
}

// The door from the courtyard: known without building anything indoors
export const DINING_PARKSIDE_DOORS = outsideDoors(PLACE, NAME, DOORS);
