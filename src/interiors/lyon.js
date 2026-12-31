// Inside Lyon Recreation Center (usc/LRC), one floor: the lobby, the weight
// room, the yellow hall beside it and the main gym with its three courts.
//
// What it is based on:
//   * The outside walls and all eight doors are the building's own outline; the
//     gym's edges come from a survey of its roof.
//   * The gym follows a photograph of 2012: pale wood, cream walls with a gray
//     band, cardinal roof beams and pilasters under a dark ceiling, small bright
//     lamps, rolled-up curtains, backboards hung from the roof.
//   * The lobby's white, gray and cardinal are from a photograph of 2011, before
//     the remodel of 2017. The weight room and the yellow hall follow the
//     architects' drawing of 2017, not a photograph.
// What is made up: no floor plan was found, so how the rooms join, the lobby's
// size, desk, gates and benches, and the number and places of the machines. The
// gym is on the lobby's level, though an article puts it on the second floor.
// Its height and the number of its beams and lamps are judged by eye; the courts
// have standard sizes, from memory. The stands are pulled out along the south
// wall (the photograph has them folded, on some wall). The USC sign, the letters
// of the courts, the scoreboard's place and the south passage are invented too.
//
// All numbers are meters in the building's own frame: x along it from the gym
// (west) to the lobby (east), z across it toward the south.
import { createKit, finishPlan, insideDoors, outsideDoors, LIGHT, STEEL } from './kit.js';
import { createDining } from './dining.js';
import { PICTURES } from './textures.js';

const PLACE = { x: -272, z: -420, angle: -0.487 };
const NAME = 'Lyon Recreation Center';
const GYM_TOP = 11, TOP = 4.2, WEIGHTS_TOP = 3.5, PASSAGE_TOP = 3; // ceilings

// Inner faces of the walls: [x0, x1, z0, z1]
const LOBBY = [23.5, 35, -19.2, 10.2], HALL = [12.5, 23.5, 2.7, 10.2], WEIGHTS = [12.5, 23.2, -19.2, 2.4], GYM = [-45.1, 12.2, -19.2, 16.3], PASSAGE = [-26.1, -23.75, 16.6, 24.1];

// face: the inner face of the outside wall there; w: the width of its glass; exit: the height of the sign over it
const DOORS = [
  ...[-9.02, -12.04, -6.02].map((z) => ({ x: 35.28, z, in: [-1, 0], face: 35, w: 1.8, out: 0.9, exit: 3.75 })),
  { x: 25.75, z: -19.5, in: [0, 1], face: -19.2, w: 1.7, out: 0.9, exit: 3.75 },
  { x: 28.26, z: -19.5, in: [0, 1], face: -19.2, w: 1.6, out: 0.9, exit: 3.75 },
  { x: -31.7, z: -18, in: [0, 1], face: -17.7, w: 1.2, out: 0.8, exit: 2.8 }, // two in recesses, straight into the gym
  { x: -17.32, z: -17.99, in: [0, 1], face: -17.7, w: 1.1, out: 0.8, exit: 2.8 },
  { x: -24.93, z: 24.37, in: [0, -1], face: 24.1, w: 1.5, out: 0.75, exit: 2.72 },
];
const RECESSES = [[-32.76, -32.46, -30.92, -30.62], [-18.33, -18.03, -16.61, -16.31]]; // x of their two side walls

const CREAM = '#dccdae', RED = '#a3202a', DOOR_RED = '#8e2a2e', LINE = '#8e1b22', BLACK = '#1f2022', DULL = '#4b4d52';
const PINE = '#d2ae78', RUBBER = '#6b6d74', FLECKED = '#3a3a3e', YELLOW = '#e3be2c', BAND = '#8a3a22', FRAME = '#b9b5ac', PAD = '#232427', GLOW = '#5fc6e6';

const COURTS = [-34.05, -16.45, 1.15], COURT = { half: 7.62, z0: -15.4, z1: 10.2 }; // the middle of each; half its width; its ends
const TRUSSES = Array.from({ length: 9 }, (_, i) => -39.37 + 5.73 * i);
const STANDS = [[-41.4, -27.6], [-22.4, -8.6], [-5.9, 7.9]];

const WORDS = ['USC', 'GYM', 'WEIGHTS', 'LOCKERS', 'COURT A', 'COURT B', 'COURT C'];
const word = (name) => WORDS.indexOf(name);

export function buildLyon() {
  const kit = createKit({ levels: [[0, GYM_TOP]] }), d = createDining(kit), { b, wall, wallRun, room, light, windowOn, shutDoor } = kit;
  const exit = (x, z, nx, nz, y) => b.picture(PICTURES.exit, x + nx * 0.04, y, z + nz * 0.04, nx, nz, 0.5, 0.25);

  // A round bar along x or z, w from its middle line to its rim, with flat ends
  function tube(axis, from, to, u, y, r, color, { n = 10, ends = true } = {}) { // u: where it is across
    const at = (along, i) => { const t = (i / n) * Math.PI * 2, out = u + r * Math.cos(t), up = y + r * Math.sin(t); return axis === 'x' ? [along, up, out] : [out, up, along]; };
    const uv = (points) => points.map(() => [0, 0]), all = Array.from({ length: n }, (_, i) => i), flip = axis === 'z';
    for (const i of all) {
      const q = [at(from, i), at(to, i), at(to, i + 1), at(from, i + 1)];
      b.quad('plain', flip ? q.reverse() : q, uv(q), color, 0.86 + 0.14 * Math.sin(((i + 0.5) / n) * Math.PI * 2));
    }
    if (ends) for (const [along, back] of [[from, flip], [to, !flip]]) { const q = all.map((i) => at(along, i)); b.quad('plain', back ? q.reverse() : q, uv(q), color, 0.9); }
  }
  // An open frame in a wall along z, seen through and not walked through; the wall goes on above it
  function pane(x0, x1, z0, z1, top, color) {
    const x = (x0 + x1) / 2, n = Math.ceil((z1 - z0) / 1.8);
    for (const [y0, y1] of [[0, 0.1], [1.08, 1.12], [2.6, 2.7]]) b.box('plain', x - 0.04, x + 0.04, y0, y1, z0, z1, BLACK);
    for (let i = 0; i <= n; i++) { const z = z0 + 0.03 + (i * (z1 - z0 - 0.06)) / n; b.box('plain', x - 0.03, x + 0.03, 0.1, 2.6, z - 0.03, z + 0.03, BLACK, { top: false, under: false }); }
    wall(x0, x1, 2.7, top, z0, z1, color);
    b.blockBox(x0, x1, 0, 2.7, z0, z1);
  }

  // ---------- floors and ceilings (they meet under the walls) ----------
  room(23.35, LOBBY[1], LOBBY[2], LOBBY[3], { ceiling: TOP, color: RUBBER });
  room(12.35, 23.35, 2.55, HALL[3], { ceiling: TOP, floor: 'tile', color: YELLOW });
  room(WEIGHTS[0], 23.35, WEIGHTS[2], 2.55, { ceiling: WEIGHTS_TOP, color: FLECKED, ceilingColor: '#e4e1da' });
  room(GYM[0], 12.35, GYM[2], 16.45, { ceiling: GYM_TOP, floor: 'wood', color: PINE, ceilingColor: '#2b2c2f' });
  room(PASSAGE[0], PASSAGE[1], 16.45, PASSAGE[3], { ceiling: PASSAGE_TOP, floor: 'tile', color: '#cfc8bb' });

  // ---------- walls ----------
  wall(-45.38, GYM[0], 0, GYM_TOP, GYM[2], GYM[3], CREAM);
  for (const [x0, x1] of [[-45.38, RECESSES[0][1]], [RECESSES[0][2], RECESSES[1][1]], [RECESSES[1][2], 12.5]]) wall(x0, x1, 0, GYM_TOP, -19.48, GYM[2], CREAM);
  for (const [a, c, e, f] of RECESSES) { wall(a, c, 0, GYM_TOP, GYM[2], -17.99, CREAM); wall(e, f, 0, GYM_TOP, GYM[2], -17.99, CREAM); wall(a, f, 0, GYM_TOP, -17.99, -17.7, CREAM); }
  wallRun('x', GYM[3], 16.6, 0, GYM_TOP, -45.38, 12.5, [{ at: -24.93, w: 2, h: 2.4, frame: BLACK }], CREAM);
  // Between the gym and the east rooms: open frames either side of the way in from the hall
  for (const [z0, z1] of [[GYM[2], 3], [9.9, GYM[3]]]) wall(12.2, 12.5, 0, GYM_TOP, z0, z1, CREAM);
  for (const [z0, z1] of [[3, 5.2], [7.7, 9.9]]) pane(12.2, 12.5, z0, z1, GYM_TOP, CREAM);
  wallRun('z', 12.2, 12.5, 0, GYM_TOP, 5.2, 7.7, [{ at: 6.45, w: 2.4, h: 2.5, frame: BLACK }], CREAM);
  // Between the weight room and the lobby, and the hall
  wall(23.2, 23.5, 0, TOP, -19.2, -14.2); pane(23.2, 23.5, -14.2, -2.3, TOP);
  wallRun('z', 23.2, 23.5, 0, TOP, -2.3, 2.4, [{ at: -1.2, w: 2, h: 2.5, frame: BLACK }]);
  wallRun('x', 2.4, 2.7, 0, TOP, 12.5, 23.5, [{ at: 18, w: 2, h: 2.5, frame: BLACK }]);
  // The outside walls of the east rooms. The outline has a notch in the north, with a brick pier round it
  wall(35, 35.28, 0, TOP, -19.48, 10.5); wall(12.5, 35, 0, TOP, 10.2, 10.5);
  wall(12.5, 20.35, 0, TOP, -19.48, -19.2); wall(23.26, 35, 0, TOP, -19.48, -19.2);
  for (const ring of [[[19.7, -19.2], [19.7, -17.7], [21.82, -17.7], [21.82, -18.07], [20.7, -19.2]], [[21.82, -18.07], [21.82, -17.7], [23.2, -17.7], [23.2, -19.2], [22.97, -19.2]]]) b.prism('tile', ring, 0, TOP, '#9a5038', { solid: true });
  // The south passage
  wall(-26.4, -26.1, 0, PASSAGE_TOP, 16.6, 24.35); wall(-23.75, -23.45, 0, PASSAGE_TOP, 16.6, 24.35); wall(-26.1, -23.75, 0, PASSAGE_TOP, 24.1, 24.35);
  for (const z of [18.6, 22]) light(-24.93, z, PASSAGE_TOP, 0.6, 1.2);

  // ---------- the doors ----------
  for (const { x, z, in: [nx, nz], face, w, exit: y } of DOORS) {
    const fx = nx ? face : x, fz = nx ? z : face, bar = (c, half, y0, y1, out) => (nx ? b.box('plain', fx, fx + nx * out, y0, y1, fz + c - half, fz + c + half, STEEL) : b.box('plain', fx + c - half, fx + c + half, y0, y1, fz, fz + nz * out, STEEL));
    windowOn(fx, fz, nx, nz, w, 0.06, 2.4, { across: 2, color: BLACK });
    if (y > 3) windowOn(fx, fz, nx, nz, w, 2.5, 3.5, { across: 2, color: BLACK });
    for (const side of [-1, 1]) bar((side * w) / 4, w / 5, 1, 1.06, 0.12);
    exit(fx, fz, nx, nz, y);
  }
  exit(GYM[1], 6.45, -1, 0, 2.8); exit(-24.93, GYM[3], 0, -1, 2.8);

  lobby(); hall(); weightRoom(); gym();

  // ---------- the lobby ----------
  function lobby() {
    // The check-in desk, up against the east wall, and the gates beside it
    b.box('plain', 29, 35, 0, 0.1, -4.35, -3.65, BLACK).box('plain', 29, 35, 0.1, 1, -4.4, -3.6, '#990000').box('plain', 29, 35, 1, 1.05, -4.45, -3.55, '#e6e2da');
    b.blockBox(29, 35, 0, 2.8, -4.45, -3.55);
    for (const x of [30.8, 33.2]) b.box('plain', x - 0.27, x + 0.27, 1.15, 1.48, -3.86, -3.82, BLACK).box('plain', x - 0.04, x + 0.04, 1.05, 1.15, -3.87, -3.81, BLACK);
    b.box('plain', 29.95, 34.05, 2.66, 3.74, -3.6, -3.54, BLACK).picture(PICTURES.welcome, 32, 3.2, -3.62, 0, -1, 4, 1);
    for (const x of [30.4, 33.6]) b.box('plain', x - 0.015, x + 0.015, 3.74, TOP, -3.585, -3.555, BLACK, { top: false, under: false });
    for (const x of [23.7, 25, 26.3, 27.6, 28.9]) {
      b.box('plain', x - 0.11, x + 0.11, 0, 0.97, -4.65, -3.35, STEEL).box('plain', x - 0.04, x + 0.04, 0.97, 1, -4.6, -3.4, '#49d07a', { glow: true });
      b.blockBox(x - 0.11, x + 0.11, 0, 1, -4.65, -3.35);
    }
    // Padded benches along the walls: the way they face, how many sit on each
    for (const [x0, x1, z0, z1, dx, dz, count] of [[34.35, 34.85, -17.4, -13.4, -1, 0, 5], [29.6, 33.2, -19.1, -18.6, 0, 1, 4], [24.5, 28.1, 9.6, 10.1, 0, -1, 4], [29.5, 33.1, 9.6, 10.1, 0, -1, 4]]) {
      b.box('carpet', x0, x1, 0.3, 0.45, z0, z1, '#9c2a2e');
      for (const x of [x0 + 0.08, x1 - 0.14]) for (const z of [z0 + 0.08, z1 - 0.14]) b.box('plain', x, x + 0.06, 0, 0.3, z, z + 0.06, BLACK, { top: false, under: false });
      b.blockBox(x0, x1, 0, 0.45, z0, z1);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count, x = dx ? (x0 + x1) / 2 : x0 + t * (x1 - x0), z = dx ? z0 + t * (z1 - z0) : (z0 + z1) / 2;
        kit.seat(x, z, dx, dz, { room: 'Lobby', via: [[x + dx * 0.7, z + dz * 0.7]] });
      }
    }
    for (const [x, z] of [[34.55, -18.75], [24, -14.8], [34.5, 9.6]]) d.plant(x, z, { pot: '#9c2a2e' });
    for (const [z, sign, color = DOOR_RED, w] of [[0.5, PICTURES.restroom], [3.2, PICTURES.stairs], [6, PICTURES.elevator, '#a9adb1', 1.1]]) shutDoor(35, z, -1, 0, { sign, color, w });
    d.sign(23.5, 3.1, -1.2, 1, 0, word('WEIGHTS'), 1.6);
    for (const x of [26.4, 32]) for (let z = -17; z <= 7; z += 4) light(x, z, TOP, 1.2, 0.6);
  }

  // ---------- the yellow hall ----------
  function hall() {
    for (const x of [13.5, 15.7, 17.9, 20.1, 22.3]) b.box('tile', x - 0.225, x + 0.225, 0, 0.006, HALL[2], HALL[3], BAND, { sides: false, under: false });
    b.box('plain', HALL[0], HALL[1], 3.6, TOP, HALL[2], 3, '#d9a21f', { top: false });
    for (const x of [14.6, 21.3]) b.box('plain', x - 1.7, x + 1.7, 0.1, 2.8, HALL[2], HALL[2] + 0.03, '#b5222b').picture(PICTURES.fightOn, x, 1.7, HALL[2] + 0.05, 0, 1, 2.8, 1.4);
    for (const x of [14.5, 19]) { shutDoor(x, HALL[3], 0, -1, { color: DOOR_RED }); d.sign(x, 2.45, HALL[3], 0, -1, word('LOCKERS'), 1); }
    d.sign(HALL[0], 3.2, 6.45, 1, 0, word('GYM'), 1.6); d.sign(18, 3.1, HALL[2], 0, 1, word('WEIGHTS'), 1.6);
    for (const x of [14.5, 18, 21.5]) light(x, 6.45, TOP, 1.2, 0.6);
  }

  // ---------- the weight room ----------
  function weightRoom() {
    const lamp = LIGHT, across = kit.facingZ(0); // across: a is z, b is x
    for (const x of [15, 18, 21]) for (let z = -17; z <= -1; z += 4) light(x, z, WEIGHTS_TOP, 1.2, 0.6);
    for (const [x, z] of [[17.6, -15.8], [19.2, -9.6], [19.2, -3.2]]) { // lamps like stars
      b.box('plain', x - 0.03, x + 0.03, 2.9, WEIGHTS_TOP, z - 0.03, z + 0.03, BLACK, { top: false });
      for (let i = 0; i < 8; i++) { const put = d.at(x, z, (i * Math.PI) / 4 + 0.2); put('plain', 0.05, 0.89, 2.93, 2.98, -0.025, 0.025, lamp, { glow: true }); put('plain', 0.89, 0.95, 2.925, 2.985, -0.03, 0.03, '#f0c52e', { glow: true }); }
    }
    for (const x of [14.3, 17.7]) windowOn(x, WEIGHTS[2], 0, 1, 3, 0.9, 3.2, { across: 3, up: 1, color: BLACK });
    b.box('plain', 12.5, 12.52, 0.4, 2.2, -12.6, -0.4, '#c3cdd2');
    for (let z = -12.6; z < 0; z += 1.525) b.box('plain', 12.5, 12.525, 0.4, 2.2, z - 0.01, z + 0.01, '#8d979c');
    for (const x of [14.3, 16.6, 18.9]) d.screen(x, -18.7, Math.PI / 2, { y: 2.55, w: 1, ceiling: WEIGHTS_TOP });

    // Treadmills at the windows and ellipticals behind them. Each row blocks as one, with the strip beside the wall
    for (let i = 0; i < 6; i++) {
      const x = 13.5 + 1.15 * i;
      across('plain', -18.15, -16.25, 0, 0.18, x - 0.42, x + 0.42, '#8b8e92', { under: false }); across('plain', -17.75, -16.3, 0.18, 0.188, x - 0.29, x + 0.29, '#17181a', { under: false }); across('plain', -18.15, -17.75, 0.18, 0.34, x - 0.36, x + 0.36, DULL, { under: false });
      for (const s of [-0.37, 0.37]) { across('plain', -18, -17.92, 0.18, 1.2, x + s - 0.03, x + s + 0.03, '#9a9da1', { under: false }); across('plain', -17.92, -17.2, 0.98, 1.03, x + s - 0.025, x + s + 0.025, PAD); }
      across('plain', -18.04, -17.88, 1.1, 1.3, x - 0.38, x + 0.38, PAD); across('plain', -17.88, -17.87, 1.15, 1.26, x - 0.15, x + 0.15, GLOW, { glow: true });

      across('plain', -15.2, -13.6, 0.02, 0.12, x - 0.12, x + 0.12, PAD); across('plain', -15.15, -15.05, 0, 0.08, x - 0.35, x + 0.35, DULL); across('plain', -13.75, -13.65, 0, 0.08, x - 0.35, x + 0.35, DULL);
      tube('x', x - 0.1, x + 0.1, -14, 0.45, 0.34, '#9a9da1', { n: 12 });
      for (const s of [-0.24, 0.24]) { across('plain', -14.75, -13.95, 0.3, 0.35, x + s - 0.09, x + s + 0.09, '#17181a'); d.beam([x + s, 0.3, -14.8], [x + s, 1.55, -14.62], 0.04, 0.04, STEEL); }
      across('plain', -14.98, -14.9, 0.12, 1.3, x - 0.04, x + 0.04, '#9a9da1', { under: false }); across('plain', -15, -14.88, 1.2, 1.4, x - 0.17, x + 0.17, PAD); across('plain', -14.88, -14.87, 1.25, 1.36, x - 0.12, x + 0.12, GLOW, { glow: true });
    }
    // (so high that nobody jumps over from a bench, into the closed strip at the windows)
    b.blockBox(12.5, 19.7, 0, 2.8, -18.15, -16.25); b.blockBox(12.5, 19.6, 0, 2.8, -15.2, -13.6);

    for (const z of [-11.2, -8, -4.8, -1.6]) { // power racks, a bench under each bar
      for (const x of [12.8, 14]) { for (const s of [-0.6, 0.6]) b.box('plain', x - 0.04, x + 0.04, 0, 2.3, z + s - 0.04, z + s + 0.04, FRAME, { under: false }); b.box('plain', x - 0.04, x + 0.04, 2.22, 2.3, z - 0.56, z + 0.56, FRAME); }
      for (const s of [-0.6, 0.6]) for (const y of [0, 2.22]) b.box('plain', 12.84, 13.96, y, y + 0.08, z + s - 0.04, z + s + 0.04, FRAME);
      b.box('plain', 13.685, 13.715, 1.235, 1.265, z - 1.05, z + 1.05, STEEL);
      for (const s of [-1, 1]) { b.box('plain', 13.66, 13.96, 1.17, 1.22, z + s * 0.6 - 0.03, z + s * 0.6 + 0.03, PAD); tube('z', z + s * 0.86 - 0.05, z + s * 0.86 + 0.05, 13.7, 1.25, 0.22, '#1a1b1d', { n: 12 }); }
      b.box('carpet', 13.2, 14.6, 0.36, 0.45, z - 0.15, z + 0.15, PAD).box('plain', 13.3, 14.5, 0, 0.36, z - 0.03, z + 0.03, FRAME, { under: false });
      b.blockBox(12.7, 14.6, 0, 2.3, z - 1.05, z + 1.05);
      kit.seat(14.35, z, 1, 0, { room: 'Weight room', via: [[15.3, z]] });
    }
    for (const z of [-11.2, -8, -4.8]) { // machines for the chest, facing the lobby
      b.box('plain', 16.9, 17, 0, 2.1, z - 0.33, z - 0.25, FRAME).box('plain', 16.9, 17, 0, 2.1, z + 0.25, z + 0.33, FRAME).box('plain', 16.93, 17.13, 0.08, 1.25, z - 0.2, z + 0.2, '#2b2c30').box('plain', 16.9, 17, 2.02, 2.1, z - 0.25, z + 0.25, FRAME);
      b.box('plain', 17, 17.9, 2.02, 2.1, z - 0.04, z + 0.04, FRAME).box('plain', 16.9, 18.25, 0, 0.07, z - 0.04, z + 0.04, FRAME).box('plain', 17.4, 17.48, 0, 0.07, z - 0.7, z + 0.7, FRAME).box('plain', 17.4, 17.48, 0.07, 2.02, z - 0.04, z + 0.04, FRAME);
      b.box('carpet', 17.48, 17.58, 0.6, 1.35, z - 0.17, z + 0.17, PAD).box('carpet', 17.58, 18.02, 0.42, 0.5, z - 0.2, z + 0.2, PAD).box('plain', 17.75, 17.83, 0.07, 0.42, z - 0.04, z + 0.04, FRAME);
      for (const s of [-1, 1]) { d.beam([17.44, 1.8, z], [17.7, 1.65, z + s * 0.58], 0.06, 0.06, FRAME); d.beam([17.7, 1.68, z + s * 0.58], [17.85, 0.9, z + s * 0.58], 0.05, 0.05, FRAME); b.cylinder('carpet', 17.95, z + s * 0.58, 0.09, 0.9, 1.4, PAD, { segments: 8 }); }
      b.blockBox(16.9, 18.3, 0, 2.1, z - 0.7, z + 0.7);
      kit.seat(17.8, z, 1, 0, { height: 0.5, room: 'Weight room', via: [[19, z]] });
    }
    for (const z of [-11.5, -9.3, -7.1, -4.9]) { // flat benches before the dumbbells
      b.box('carpet', 20, 21.25, 0.36, 0.45, z - 0.15, z + 0.15, PAD).box('plain', 20.1, 21.15, 0.28, 0.36, z - 0.03, z + 0.03, FRAME);
      for (const x of [20.1, 21.07]) b.box('plain', x, x + 0.08, 0, 0.28, z - 0.225, z + 0.225, FRAME);
      b.blockBox(20, 21.25, 0, 0.45, z - 0.225, z + 0.225);
      kit.seat(21.05, z, 1, 0, { room: 'Weight room', via: [[21.9, z]] });
    }
    for (const z of [-12.5, -8.79, -5.08]) b.box('plain', 22.58, 23.08, 0, 1.0, z, z + 0.08, FRAME, { under: false });
    for (let i = 0; i < 3; i++) { // the dumbbell rack: each shelf a little farther back
      const y = 0.35 + i * 0.3, x = 22.55 + i * 0.08;
      b.box('plain', x, x + 0.39, y - 0.04, y, -12.5, -5, FRAME);
      for (let k = 0; k < 24; k++) { const z = -12.3 + k * 0.305; for (const e of [0.02, 0.24]) b.box('plain', x + e, x + e + 0.13, y, y + 0.13, z - 0.065, z + 0.065, '#1c1d20', { under: false }); }
    }
    b.blockBox(22.55, 23.2, 0, 2.8, -12.5, -5);
  }

  // ---------- the main gym ----------
  function gym() {
    const [X0, X1, Z0, Z1] = GYM;
    // Lines on the floor
    const flat = { sides: false, under: false }, strip = (x0, x1, z0, z1) => b.box('plain', x0, x1, 0.004, 0.008, z0, z1, LINE, flat);
    const alongX = (x0, x1, z) => strip(x0, x1, z - 0.025, z + 0.025), alongZ = (x, z0, z1) => strip(x - 0.025, x + 0.025, z0, z1);
    const arc = (x, z, r, from, to) => { const n = 24, p = (q, i) => { const t = from + ((to - from) * i) / n; return [x + q * Math.cos(t), z + q * Math.sin(t)]; }; for (let i = 0; i < n; i++) b.prism('plain', [p(r - 0.025, i), p(r - 0.025, i + 1), p(r + 0.025, i + 1), p(r + 0.025, i)], 0.004, 0.008, LINE, flat); };
    for (const x of COURTS) {
      const { half, z0, z1 } = COURT, mid = (z0 + z1) / 2;
      for (const z of [z0, mid, z1]) alongX(x - half, x + half, z);
      for (const s of [-1, 1]) alongZ(x + s * half, z0, z1);
      arc(x, mid, 1.83, 0, Math.PI * 2);
      for (const [end, s] of [[z0, 1], [z1, -1]]) { // s: from this end toward the middle
        const ring = end + s * 1.575, bend = Math.acos(6.6 / 6.75);
        for (const e of [-1, 1]) { alongZ(x + e * 1.83, Math.min(end, end + s * 5.79), Math.max(end, end + s * 5.79)); alongZ(x + e * 6.6, Math.min(end, end + s * 2.99), Math.max(end, end + s * 2.99)); }
        alongX(x - 1.83, x + 1.83, end + s * 5.79); arc(x, end + s * 5.79, 1.83, 0, Math.PI * 2);
        arc(x, ring, 6.75, s * bend, s * (Math.PI - bend));
        hoop(x, ring, s);
      }
    }
    // A backboard hung from the roof: (x, z) the middle of the rim, s the way the board faces along z
    function hoop(x, z, s) {
      const board = z - s * 0.355, back = board - s * 0.04; // the board's face and its back
      b.box('plain', x - 0.915, x + 0.915, 2.9, 3.97, back, board, '#dde5e7').box('plain', x - 0.95, x + 0.95, 2.86, 4.01, back - s * 0.03, back + s * 0.02, '#33353a');
      for (const e of [-1, 1]) { b.box('plain', x + e * 0.3 - 0.025, x + e * 0.3 + 0.025, 3.05, 3.5, board, board + s * 0.005, '#ffffff'); d.beam([x + e * 0.6, 3.9, back - s * 0.03], [x + e * 0.6, 8.6, back - s * 2.53], 0.1, 0.1, '#2a2b2f'); }
      for (const y of [3.05, 3.45]) b.box('plain', x - 0.3, x + 0.3, y, y + 0.05, board, board + s * 0.005, '#ffffff');
      d.beam([x - 0.6, 6.25, back - s * 1.28], [x + 0.6, 6.25, back - s * 1.28], 0.08, 0.08, '#2a2b2f');
      d.curvedWall(x, z, 0.215, 0.245, 0, Math.PI * 2, 3.03, 3.06, '#d8481e', { steps: 12 });
      b.box('plain', x - 0.06, x + 0.06, 3, 3.05, board, z - s * 0.23, '#d8481e');
      for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4, u = t + 0.4; d.beam([x + 0.23 * Math.cos(t), 3.03, z + 0.23 * Math.sin(t)], [x + 0.13 * Math.cos(u), 2.6, z + 0.13 * Math.sin(u)], 0.014, 0.014, '#f4f4f0'); }
    }

    // The roof: cardinal trusses, ties across them, ducts, rolled-up curtains, lamps on rods
    const LOW = 8.6, HIGH = 10.4, n = 8, at = (i) => Z0 + (i * (Z1 - Z0)) / n;
    for (const x of TRUSSES) {
      for (const y of [LOW, HIGH]) d.beam([x, y, Z0], [x, y, Z1], 0.25, 0.25, RED);
      for (let i = 0; i <= n; i++) b.box('plain', x - 0.06, x + 0.06, LOW + 0.12, HIGH - 0.12, at(i) - 0.06, at(i) + 0.06, RED, { top: false, under: false });
      for (let i = 0; i < n; i++) d.beam([x, i % 2 ? HIGH : LOW, at(i)], [x, i % 2 ? LOW : HIGH, at(i + 1)], 0.12, 0.12, RED);
    }
    for (const z of [-10.3, -1.45, 7.4]) d.beam([X0, HIGH, z], [X1, HIGH, z], 0.2, 0.2, RED);
    for (const z of [-14, 12]) tube('x', X0, X1, z, 9.8, 0.45, '#6a6d70', { n: 14, ends: false });
    for (const x of [-25.25, -7.65]) tube('z', -18.5, 15.5, x, 8.2, 0.3, '#cfc3a6', { n: 12 });
    for (const x of [-42.2, -36.5, -30.8, -25, -19.3, -13.6, -7.9, -2.1, 3.6]) for (let z = -16; z <= 14; z += 6) {
      b.box('plain', x - 0.6, x + 0.6, 9.2, 9.25, z - 0.25, z + 0.25, '#ffffff', { glow: true });
      for (const s of [-0.45, 0.45]) b.box('plain', x + s - 0.012, x + s + 0.012, 9.25, GYM_TOP, z - 0.012, z + 0.012, '#8a8d91', { top: false, under: false });
    }

    // The walls: a gray and a cardinal band, pilasters under the trusses
    for (const [y0, y1, color] of [[4.6, 5, '#a79f92'], [7.4, 7.6, RED]]) b.box('plain', X0, X1, y0, y1, Z0, Z0 + 0.02, color).box('plain', X0, X1, y0, y1, Z1 - 0.02, Z1, color).box('plain', X0, X0 + 0.02, y0, y1, Z0, Z1, color).box('plain', X1 - 0.02, X1, y0, y1, Z0, Z1, color);
    for (const x of TRUSSES) {
      if (!RECESSES.some(([a, , , f]) => x > a - 0.3 && x < f + 0.3)) b.box('plain', x - 0.3, x + 0.3, 0, LOW, Z0, Z0 + 0.12, RED);
      b.box('plain', x - 0.3, x + 0.3, 0, LOW, Z1 - 0.12, Z1, RED);
    }
    for (const z of [-13.3, -7.4, -1.5, 4.4, 10.3]) b.box('plain', X0, X0 + 0.12, 0, LOW, z - 0.3, z + 0.3, RED);
    b.box('plain', X0, X0 + 0.1, 3.45, 4.55, -11.3, -9.4, '#232427'); // the scoreboard, between two pilasters
    for (const [z, y, w] of [[-10.85, 4.2, 0.4], [-9.85, 4.2, 0.4], [-10.35, 4.2, 0.24], [-10.85, 3.75, 0.2], [-9.85, 3.75, 0.2]]) b.box('plain', X0 + 0.1, X0 + 0.105, y - 0.1, y + 0.1, z - w / 2, z + w / 2, '#e23b2e', { glow: true });
    d.sign(X0, 6.2, 1.45, 1, 0, word('USC'), 2.2);
    for (const [x, name] of [[-36.5, 'COURT C'], [-13.6, 'COURT B'], [3.6, 'COURT A']]) d.sign(x, 3.4, Z0, 0, 1, word(name), 1.4);

    // The stands along the south wall. One sits on the front row; nobody climbs
    for (const [x0, x1] of STANDS) {
      for (let i = 0; i < 4; i++) { const z = 13.3 + i * 0.75, y = (i + 1) * 0.42; b.box('plain', x0, x1, 0, y - 0.05, z + 0.05, z + 0.75, '#4a3a2c', { top: false, under: false }).box('wood', x0, x1, y - 0.05, y, z, z + 0.8 - (i === 3 ? 0.05 : 0), '#c79a62'); }
      b.blockBox(x0, x1, 0, 2.9, 13.3, Z1);
      for (let i = 0; i < 15; i++) { const x = (x0 + x1) / 2 + (i - 7) * 0.9; kit.seat(x, 13.5, 0, -1, { height: 0.42, room: 'Main gym', via: [[x, 12.65]] }); }
    }
  }

  // ---------- what the game and the checks need ----------
  const level = (name, points) => ({ name, points, from: 0, to: 0 });
  return finishPlan({
    id: 'usc/LRC', name: NAME, place: PLACE, kit, rooms: WORDS,
    zones: [[-45.4, 12.5, -19.5, 16.6], [12.2, 35.3, -19.5, 10.5], [-26.4, -23.4, 16.3, 24.4]],
    spots: insideDoors(PLACE, NAME, DOORS),
    layout: { rooms: [['Lobby', LOBBY], ['Gym hall', HALL], ['Weight room', WEIGHTS], ['Main gym', GYM], ['South passage', PASSAGE]].map(([name, rect]) => ({ name, rect, y: 0 })) },
    routes: [
      level('main door to the gym', [[33.6, -9.02], [26.95, -9.02], [26.95, -1.5], [25.5, 6.45], [13.5, 6.45], [10.6, 6.45], [-16.45, 11.8]]),
      level('north door to the weight room', [[25.75, -17.8], [25.65, -9], [25.65, -1.2], [22.2, -1.2], [19.2, -2], [19.2, -13], [15.7, -13], [15.7, 0.6]]),
      level('weight room to the gym hall', [[22.2, -1.2], [18, 0.8], [18, 5]]),
      level('north gym doors', [[-31.7, -16.3], [-17.32, -16.3], [10.5, -16.6]]),
      level('south passage', [[-24.93, 22.7], [-24.93, 12.2], [-43.4, 11.8]]),
    ],
  });
}

// The doors from outside: known without building anything indoors
export const LYON_DOORS = outsideDoors(PLACE, NAME, DOORS);
