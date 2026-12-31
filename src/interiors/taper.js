// Inside Taper Hall (usc/THH), floor 1: the lobby, the long hallway with its
// classrooms, lecture halls 101 and 102, and the block of offices.
//
// What it is based on:
//   * The walls and most doors follow USC's floor plan of this floor.
//   * The lecture halls' cherry wood, maroon screens and dark ceiling, and the
//     look of the classrooms, are from USC's photographs of 101, 102 and 108.
// What is made up: the lobby's furniture and colors, all ceiling heights,
// where seats stand, the slope of the lecture halls, what is in the offices,
// and how the offices join the hallway. The stairs and elevators are closed:
// there are no other floors yet.
//
// All numbers are campus-grid meters (landmarks/campus-grid.js): x runs up
// campus along the wing, z across it.
import { createKit, finishPlan, insideDoors, outsideDoors, LIGHT, DARK, STEEL } from './kit.js';
import { PICTURES } from './textures.js';
import { classroom } from './classroom.js';
import { lectern, lectureRow, officeChair, tabletChair } from './furniture.js';
import { CAMPUS_GRID } from '../landmarks/campus-grid.js';

const NAME = 'Taper Hall', ROOM = 3, LOBBY = 3.6, AUDITORIUM = 3.4; // ceilings
const T = 0.06; // half the thickness of an inside wall
const TILE = '#cbb795', CARPET = '#8a8175', CHERRY = '#8f4526', PLASTER = '#c4beb4';

// face: the inner face of the outside wall there; w: the width of its glass
const DOORS = [
  ...[231.6, 233.76, 235.9].map((x) => ({ x, z: 4.64, in: [0, -1], face: 4.4, w: 1.7 })),
  { x: 236, z: -27.8, in: [0, 1], face: -27.55, w: 1.6 },
  { x: 163.53, z: -21.7, in: [1, 0], face: 163.75, w: 1.5 },
  { x: 249.31, z: -11.18, in: [0, 1], face: -10.94, w: 1.5, inside: 0.9 },
];

// Classrooms, [name, x0, x1, door]: to the middles of the walls; two rows along the hallway
const ODD = { z0: -27.35, z1: -22.61, rooms: [['121', 169.53, 178.87, 170.84], ['119', 178.87, 187.89, 180.13], ['117', 187.89, 193.95, 188.74], ['115', 193.95, 200.02, 194.8], ['113', 200.02, 206.08, 200.87],
  ['111', 206.08, 210.23, 206.74], ['109', 210.23, 215.01, 210.9], ['107', 215.01, 219.79, 215.68], ['105', 219.79, 224.36, 220.45], ['103', 224.36, 229.84, 225.13]] };
const EVEN = { z0: -19.65, z1: -11.5, rooms: [['118', 173.27, 182.28, 181.02], ['116', 182.28, 190.92, 189.71], ['114', 190.92, 200.02, 198.75], ['112', 200.02, 206.08, 205.23], ['110', 206.08, 212.1, 211.26],
  ['108', 212.1, 218.12, 217.28], ['106', 218.12, 224.44, 223.56]] };
const MOST = { 121: 25, 119: 24, 117: 16, 115: 16, 113: 16, 111: 10, 109: 14, 107: 14, 105: 14, 103: 12, 118: 40, 116: 36, 114: 40, 112: 30, 110: 32, 108: 32, 106: 36 };
const TABLES = ['106', '108', '119'];

// Offices, [x0, x1, z0, z1, the wall with the door, the door's middle, its width]
const W = 144.85, E = 181.95, S = 5.55, N = -19.6, MID = -11.3; // inner faces of the block's outside walls
const OFFICES = [
  [W, 150.81, N, -16.2, 'z1', 150.07], [150.81, 154.06, N, -16.2, 'z1', 153.6], [154.06, 157.17, N, -16.2, 'z1', 156.73], [157.17, 161.07, N, -16.2, 'z1', 160.41],
  [W, 148.99, -16.2, -12.87, 'x1', -15.53], [W, 148.99, -12.87, -9.78, 'x1', -12.44], [W, 148.99, -9.78, -6.48, 'x1', -9.32], [W, 148.99, -6.48, -3.2, 'x1', -6.03], [W, 148.99, -3.2, 0.83, 'z1', 148.01],
  [150.42, 153.67, -14.31, -10.55, 'x0', -13.79], [150.42, 153.67, -10.55, -6.58, 'x0', -9.95], [150.42, 153.67, -6.58, -2.57, 'x0', -6.02], [150.42, 153.67, -2.57, 0.83, 'x0', -2.09],
  [153.67, 157.3, -14.31, -9.42, 'x1', -13.6], [153.67, 157.3, -9.42, -5.24, 'x1', -8.12], [153.67, 157.3, -5.24, -0.92, 'x1', -4.64],
  [159.38, 163.1, -14.1, -8.28, 'z0', 161.13], [164.7, 168.2, MID, -8.28, 'x0', -10.31], [168.2, 171.71, MID, -8.28, 'z1', 171.22], [171.71, 175.21, MID, -8.28, 'z1', 174.72], [175.21, 178.72, MID, -8.28, 'z1', 178.23],
  [159.38, 163.72, -6.48, -0.92, 'x0', -4.26], [163.72, 169.89, -6.48, -3.08, 'z0', 166.8, 1.7], [163.72, 166.78, -3.08, 0.73, 'z1', 165.53], [166.78, 169.89, -3.08, 0.73, 'z1', 168.65],
  [169.89, 173.53, -6.48, -3.03, 'z0', 173.02], [169.89, 173.53, -3.03, 0.73, 'z1', 173.02], [173.53, 177.16, -6.48, -3.03, 'z0', 176.65], [173.53, 177.16, -3.03, 0.73, 'z1', 176.65],
  [178.72, E, MID, -6.27, 'x0', -6.92], [178.72, E, -6.27, -2.77, 'x0', -3.26], [178.72, E, -2.77, 0.83, 'x0', 0.33], [178.72, E, 0.83, S, 'x0', 1.55],
  [W, 148.35, 2.28, S, 'z0', 147.88], [148.35, 151.46, 2.28, S, 'z0', 151.02], [151.46, 155.1, 2.28, S, 'z0', 154.59],
  [163.92, 167.82, 2.28, S, 'z0', 167.29], [167.82, 171.45, 2.28, S, 'z0', 170.94], [171.45, 175.08, 2.28, S, 'z0', 174.57], [175.08, 178.72, 2.28, S, 'z0', 178.21],
  [155.1, 161.72, 0.73, S, 'z0', 158.41, 1.7], // the meeting room
].map(([x0, x1, z0, z1, side, at, w = 1], i, all) => {
  const alongX = side[0] === 'z', from = alongX ? x0 : z0, to = alongX ? x1 : z1;
  const t = { x0, x1, z0, z1 }[side], dir = side[1] === '0' ? 1 : -1, door = Math.max(from + w / 2 + 0.15, Math.min(to - w / 2 - 0.15, at));
  // a: meters in from the door's wall, b: along it
  const map = (a, b) => (alongX ? [x0 + b, t + dir * a] : [t + dir * a, z0 + b]);
  return { name: i === all.length - 1 ? 'Meeting room' : `Office ${i + 1}`, x0, x1, z0, z1, map, deep: alongX ? z1 - z0 : x1 - x0, wide: to - from, at: door - from, door: { axis: alongX ? 'x' : 'z', t, at: door, w }, meeting: i === all.length - 1 };
});

// Lecture halls. map: a from the back wall to the front, b across; the floor slopes from s0 to s1; first: the back row
const HALLS = [
  { name: '101', map: (a, b) => [237.5 + a, -9.48 + b], dir: [1, 0], deep: 19.95, wide: 14.88, s0: 1.9, s1: 16.5, drop: 1.3, first: 3.15, rows: 15, blocks: [5, 8, 5] },
  { name: '102', map: (a, b) => [237.5 + b, -13 - a], dir: [0, -1], deep: 14.55, wide: 10.6, s0: 2.1, s1: 12.1, drop: 0.8, first: 2.75, rows: 11, blocks: [6, 6] },
];
const HALL_DOORS = [{ at: -13.99, sign: '102', signAt: -15.25 }, { at: -5.89, sign: '101', signAt: -7.1 }, { at: 1.86, sign: '101', signAt: 3.1 }];
const NAMES = [...ODD.rooms, ...EVEN.rooms].map((r) => r[0]).concat('101', '102');

function lectureHall(kit, { name, map, dir: [dx, dz], deep, wide, s0, s1, drop, first, rows, blocks }) {
  const { b } = kit, put = kit.placer(map), height = (a) => -drop * Math.max(0, Math.min(1, (a - s0) / (s1 - s0)));
  const corner = (a, c) => { const [x, z] = map(a, c); return { x, z }; };
  const [p, q] = [corner(0, 0), corner(deep, wide)];
  for (const [a0, a1] of [[0, s0], [s0, s1], [s1, deep]]) {
    const ring = [[a0, 0], [a0, wide], [a1, wide], [a1, 0]].map(([a, c]) => { const [x, z] = map(a, c); return [x, height(a), z]; });
    b.quad('carpet', ring, ring.map(([x, , z]) => [x / 1.2, z / 1.2]), '#45434b', 1);
  }
  kit.walk.push({ ring: [corner(s0, 0), corner(s0, wide), corner(deep, wide), corner(deep, 0)], ramp: { from: corner(s0, 0), to: corner(s1, 0), y0: 0, y1: -drop }, cut: true });
  kit.room(Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(p.z, q.z), Math.max(p.z, q.z), { floor: null, ceiling: AUDITORIUM, ceilingColor: '#3c3b40' });
  for (const c of [0.2, 0.5, 0.8]) put('plain', 1, deep - 2, AUDITORIUM - 0.015, AUDITORIUM, c * wide - 0.08, c * wide + 0.08, LIGHT, { glow: true });

  // The cherry wall at the front: a chalkboard between two screens
  put('wood', deep - 0.1, deep, -drop, AUDITORIUM, 0, wide, CHERRY);
  for (let c = 1; c < wide; c += 1.6) put('plain', deep - 0.105, deep - 0.1, -drop, AUDITORIUM, c - 0.01, c + 0.01, '#5d2a16');
  kit.board(...map(deep - 0.1, wide / 2), -dx, -dz, wide * 0.34, { y: -drop, screens: 0 });
  const w = wide * 0.25, h = w * 0.6, y = 2.35 - drop;
  for (const side of [-1, 1]) {
    const c = wide * (0.5 + side * 0.3), [x, z] = map(deep - 0.15, c);
    put('plain', deep - 0.14, deep - 0.1, y - h / 2 - 0.05, y + h / 2 + 0.05, c - w / 2 - 0.05, c + w / 2 + 0.05, '#1b1b1d');
    b.picture(PICTURES.screen, x, y, z, -dx, -dz, w, h);
  }
  lectern(kit.placer(map, -drop), deep - 1.2, wide / 2, { facing: -1, length: 1.6, wood: true });

  // Cherry pilasters with lamps down both sides
  for (let a = 3; a < s1; a += 3) for (const [c0, c1, lamp] of [[0, 0.08, 0.16], [wide, wide - 0.08, wide - 0.16]]) {
    put('wood', a - 0.18, a + 0.18, -drop, AUDITORIUM, c0, c1, CHERRY);
    put('plain', a - 0.08, a + 0.08, height(a) + 1.9, height(a) + 2.25, c1, lamp, '#ffe3a8', { glow: true });
  }

  // The seats: a person goes in from the nearer aisle, along the lane in front of the row
  const aisle = (wide - blocks.reduce((sum, n) => sum + n * 0.56 + 0.1, 0)) / (blocks.length + 1);
  for (let r = 0; r < rows; r++) {
    const a = first + r * 0.9, base = height(a), row = kit.placer(map, base);
    let from = aisle + 0.05;
    for (const n of blocks) {
      const to = from + n * 0.56;
      for (const c of lectureRow(row, a, from, n)) kit.seat(...map(a, c), dx, dz, { y: base, room: name, via: [map(a + 0.42, c < (from + to) / 2 ? from - 0.45 : to + 0.45), map(a + 0.42, c)] });
      from = to + aisle + 0.1;
    }
  }
}

function furnishOffice(kit, { name, map, deep, wide, at, meeting }) {
  const [ox, oz] = map(0, 0), [ix, iz] = map(1, 0), dx = ix - ox, dz = iz - oz;
  kit.light(...map(deep / 2, wide / 2), ROOM);
  if (meeting) {
    const put = kit.placer(map), mid = 2.8, c = wide / 2;
    put('wood', mid - 0.55, mid + 0.55, 0.7, 0.75, c - 1.8, c + 1.8, CHERRY);
    for (const side of [-1, 1]) put('plain', mid - 0.3, mid + 0.3, 0, 0.7, c + side * 1.3 - 0.05, c + side * 1.3 + 0.05, DARK);
    put.block(mid - 0.55, mid + 0.55, 0, 0.75, c - 1.8, c + 1.8);
    for (const f of [1, -1]) for (const s of [-1.35, -0.45, 0.45, 1.35]) {
      const a = mid - f * 0.82;
      officeChair(put, a, c + s, { facing: f });
      kit.seat(...map(a, c + s), f * dx, f * dz, { height: 0.48, room: name, via: [map(a - f * 0.55, c + s)] });
    }
    return;
  }
  // The desk stands on the side away from the door, its chair behind it, looking at whoever comes in
  const local = at > wide / 2 ? map : (a, b) => map(a, wide - b), put = kit.placer(local), a = deep - 0.06;
  put('wood', a - 1.45, a - 0.8, 0.71, 0.75, 0.1, 1.5, '#b98a55');
  for (const c of [0.1, 1.46]) put('wood', a - 1.42, a - 0.83, 0, 0.71, c, c + 0.04, '#a07343');
  put('wood', a - 1.42, a - 1.39, 0.2, 0.71, 0.14, 1.46, '#a07343');
  put('plain', a - 1.24, a - 1.21, 0.85, 1.17, 0.55, 1.05, '#1f2226'); put('plain', a - 1.25, a - 1.2, 0.75, 0.86, 0.76, 0.84, DARK);
  put.block(a - 1.45, a - 0.8, 0, 0.75, 0.06, 1.5);
  officeChair(put, a - 0.42, 0.8, { facing: -1 });
  kit.seat(...local(a - 0.42, 0.8), -dx, -dz, { height: 0.48, room: name, via: [local(a - 0.42, 1.95)] });
  if (deep * wide < 14) return;
  put('wood', 0.2, 1.3, 0, 1.8, 0.06, 0.1, '#a07343'); // a bookcase
  for (const y of [0, 0.45, 0.9, 1.35, 1.77]) put('wood', 0.2, 1.3, y, y + 0.03, 0.1, 0.36, '#b98a55');
  for (const y of [0.03, 0.48, 0.93, 1.38]) put('plain', 0.28, 1.05, y, y + 0.27, 0.12, 0.3, ['#7b2d2a', '#39536b', '#59683f', '#8c6d3b'][Math.round(y / 0.45) % 4]);
  put.block(0.2, 1.3, 0, 1.8, 0.06, 0.36);
}

export function buildTaper() {
  const kit = createKit({ levels: [[0, ROOM]] }), { b, wall, wallRun, room, light, shutDoor } = kit;
  const exit = (x, z, nx, nz, y = 2.72) => b.picture(PICTURES.exit, x + nx * 0.03, y, z + nz * 0.03, nx, nz, 0.5, 0.25);

  // ---------- floors and ceilings of the open parts ----------
  const tiled = (x0, x1, z0, z1, ceiling) => room(x0, x1, z0, z1, { ceiling, floor: 'tile', color: TILE });
  tiled(163.55, 232.75, -22.61, -19.65, ROOM); // the hallway
  tiled(163.1, 169.53, -19.65, -14.82, ROOM); // the elevator lobby by the offices
  tiled(232.04, 232.75, -27.55, -22.61, LOBBY); tiled(232.75, 237.3, -27.55, MID, LOBBY); tiled(230.5, 237.3, MID, 4.4, LOBBY); // the main lobby
  tiled(239.4, 257.45, -10.94, -9.6, ROOM); tiled(246, 248.1, -12.9, -10.94, ROOM); // behind the lecture halls
  for (const [x0, x1, z0] of [[W, 163.1, N], [163.1, E, MID]]) room(x0, x1, z0, S, { ceiling: ROOM, color: CARPET });

  // ---------- outside walls ----------
  wall(163.55, 163.75, 0, ROOM, -22.67, N); wall(169.4, 229.9, 0, ROOM, -27.55, ODD.z0);
  wall(163.04, 230.3, 0, ROOM, EVEN.z1, MID); wall(230.3, 232.81, 0, LOBBY, EVEN.z1, MID);
  wall(144.6, 163.75, 0, ROOM, -19.9, N); wall(144.6, W, 0, ROOM, N, S); wall(144.6, 182.2, 0, ROOM, S, 5.8); wall(E, 182.2, 0, ROOM, MID, S);
  wall(230.3, 230.5, 0, LOBBY, MID, 4.6); wall(230.5, 237.3, 0, LOBBY, 4.4, 4.6); wall(231.98, 237.3, 0, LOBBY, -27.75, -27.55);
  wall(248.1, 257.7, 0, ROOM, -11.14, -10.94);
  // Around the lecture halls the walls go down past the sunken floors
  for (const [x0, x1, z0, z1, top = LOBBY] of [[257.45, 257.7, -11.14, 5.62], [237.3, 257.7, 5.4, 5.62], [237.3, 257.7, -9.6, -9.48], [248.1, 248.35, -27.75, -10.94], [237.3, 248.35, -27.75, -27.55], [237.3, 237.5, -27.55, -13, 0]]) b.box('plain', x0, x1, -1.5, top, z0, z1, PLASTER, { solid: true });

  // ---------- inside walls ----------
  const classDoors = ({ rooms }) => rooms.map(([, , , at]) => ({ at, w: 1, h: 2.1 }));
  wallRun('x', ODD.z1 - T, ODD.z1 + T, 0, ROOM, 163.6, 232.1, classDoors(ODD));
  wallRun('x', EVEN.z0 - T, EVEN.z0 + T, 0, ROOM, 169.47, 232.81, classDoors(EVEN));
  for (const x of [169.53, ...ODD.rooms.map((r) => r[2])]) wall(x - T, x + T, 0, ROOM, ODD.z0, ODD.z1 - T);
  for (const x of [169.53, 173.27, ...EVEN.rooms.map((r) => r[2])]) wall(x - T, x + T, 0, ROOM, EVEN.z0 + T, EVEN.z1);
  wall(231.98, 232.1, 0, LOBBY, -27.55, ODD.z1 + T); wall(232.69, 232.81, 0, LOBBY, EVEN.z0 - T, EVEN.z1);
  wall(232.69, 232.81, ROOM, LOBBY, ODD.z1 - T, EVEN.z0 - T); wall(232.1, 232.69, ROOM, LOBBY, ODD.z1 - T, ODD.z1 + T); // over the hallway's mouth
  wallRun('z', 237.3, 237.5, 0, LOBBY, -27.55, 5.4, HALL_DOORS.map(({ at }) => ({ at, w: 1.7, h: 2.2, frame: CHERRY })));
  wallRun('x', -13, -12.88, 0, LOBBY, 237.5, 248.1, [{ at: 247, w: 1, h: 2.1 }]);
  wall(239.28, 239.4, 0, ROOM, -10.94, -9.6); wall(239.28, 246, 0, ROOM, -11.06, -10.94); wall(245.88, 246, 0, ROOM, -12.88, -11.06);
  wall(237.5, 239.3, 0, AUDITORIUM, -4.8, 0.8); // the projection room at the back of 101
  wall(163.04, 169.47, 0, ROOM, -14.88, -14.76); wall(163.04, 163.16, 0, ROOM, -14.76, EVEN.z1); // restrooms by the offices
  wallRun('z', 163.04, 163.16, 0, ROOM, -16.14, -14.88, [{ at: -15.5, w: 1, h: 2.1 }]); // the way into the offices
  const closed = [[161.07, 163.1, N, -16.2], [161.72, 163.92, 2.28, S]]; // an elevator and a closet
  kit.partitions([...OFFICES.map((o) => [o.x0, o.x1, o.z0, o.z1]), ...closed], OFFICES.map((o) => o.door), { y1: ROOM, skip: (axis, t) => (axis === 'z' ? [W, E] : [N, MID, S]).includes(t) });

  // ---------- doors ----------
  for (const { x, z, in: [nx, nz], face, w } of DOORS) {
    const fx = nx ? face : x, fz = nx ? z : face, bar = (c, half, y0, y1, out) => (nx ? b.box('plain', fx, fx + nx * out, y0, y1, fz + c - half, fz + c + half, STEEL) : b.box('plain', fx + c - half, fx + c + half, y0, y1, fz, fz + nz * out, STEEL));
    kit.windowOn(fx, fz, nx, nz, w, 0.06, 2.4, { across: 2, color: DARK });
    for (const side of [-1, 1]) bar((side * w) / 4, w / 5, 1, 1.06, 0.12);
    exit(fx, fz, nx, nz);
  }
  const { restroom, elevator, stairs } = PICTURES;
  for (const [x, z, nx, nz, sign = null, w = 0.95, y = 0] of [
    [172.4, EVEN.z0 - T, 0, -1], [226.26, EVEN.z0 - T, 0, -1, restroom], [166.5, ODD.z1 + T, 0, 1, stairs], [230.9, ODD.z1 + T, 0, 1],
    [232.81, -18.21, 1, 0, elevator, 1.1], [232.81, -15.2, 1, 0, restroom], [163.16, -18.1, 1, 0, elevator, 1.1], [165.1, -14.88, 0, -1, restroom], [168.15, -14.88, 0, -1, restroom],
    [162.82, 2.22, 0, -1], [239.4, -10.27, 1, 0], [243, -10.94, 0, 1], [254.9, -9.6, 0, -1], [254.9, -9.48, 0, 1, null, 0.95, -1.3], [238.4, -4.8, 0, -1],
  ]) shutDoor(x, z, nx, nz, { sign, w, y, color: sign === elevator ? '#a9adb1' : undefined });
  const sign = (name, ...at) => kit.roomSign(NAMES.indexOf(name), ...at);
  for (const [name, , , at] of ODD.rooms) sign(name, at + 0.85, ODD.z1 + T, 0, 1);
  for (const [name, , , at] of EVEN.rooms) sign(name, at - 0.85, EVEN.z0 - T, 0, -1);
  for (const d of HALL_DOORS) { sign(d.sign, 237.3, d.signAt, -1, 0); exit(237.5, d.at, 1, 0, 2.5); }
  exit(247, -13, 0, -1, 2.4);

  // ---------- the lobby and the hallway ----------
  // Stairs going up, closed at the foot: [x0, x1, z of the foot, z of the top]
  for (const [x0, x1, foot, top] of [[230.5, 232.4, 0.1, -6.8], [232.1, 234, -23, -27.5]]) {
    const n = 18, run = (top - foot) / n;
    for (let i = 0; i < n; i++) b.box('plain', x0, x1, 0, ((i + 1) * (LOBBY - 0.05)) / n, foot + i * run, foot + (i + 1) * run, i % 2 ? '#a7a198' : '#9b958c', { under: false });
    for (const x of [x0 + 0.1, x1 - 0.1]) b.box('plain', x - 0.03, x + 0.03, 0, 1, foot + 0.15, foot + 0.21, STEEL);
    b.box('plain', x0 + 0.1, x1 - 0.1, 0.85, 0.92, foot + 0.16, foot + 0.2, '#990000');
    b.picture(stairs, (x0 + x1) / 2, 0.68, foot + 0.21, 0, 1, 0.7, 0.35);
    b.blockBox(x0, x1, 0, LOBBY, top, foot + 0.22);
  }
  // Display cases along the wall of 102
  for (let i = 0; i < 4; i++) {
    const z0 = -27.4 + i * 2.65, z1 = z0 + 2.55;
    b.box('wood', 236.9, 237.3, 0, 0.8, z0, z1, CHERRY).box('wood', 236.9, 237.3, 2.2, 2.35, z0, z1, CHERRY).box('plain', 237.24, 237.3, 0.8, 2.2, z0, z1, '#e7dfcd');
    for (const z of [z0, z1 - 0.05]) b.box('wood', 236.9, 237.3, 0.8, 2.2, z, z + 0.05, CHERRY);
    b.picture([PICTURES.photos, PICTURES.fightOn, PICTURES.city, PICTURES.wave][i], 237.23, 1.5, (z0 + z1) / 2, -1, 0, 1.9, 0.95);
    b.blockBox(236.9, 237.3, 0, 2.35, z0, z1);
  }
  for (const [x, z] of [[230.75, -9], [237.05, -10], [237.05, -2.1]]) { // benches
    b.box('wood', x - 0.22, x + 0.22, 0.4, 0.46, z - 1.2, z + 1.2, '#b98a55');
    for (const side of [-1, 1]) b.box('plain', x - 0.18, x + 0.18, 0, 0.4, z + side - 0.04, z + side + 0.04, DARK);
    b.blockBox(x - 0.22, x + 0.22, 0, 0.46, z - 1.2, z + 1.2);
  }
  b.picture(PICTURES.notices, 237.28, 1.6, -10, -1, 0, 2, 1).picture(PICTURES.welcome, 232.83, 2.5, -13, 1, 0, 2.4, 0.6);
  for (let z = -25.5; z < 4; z += 3) { light(235, z, LOBBY, 1.2, 0.6); if (z > MID) light(232.2, z, LOBBY, 0.6, 0.6); }
  for (let x = 166; x < 232; x += 3.6) light(x, -21.1, ROOM, 1.2, 0.6);
  for (const [x, z] of [[166.3, -17], [242, -10.3], [247, -11.6], [253, -10.3], ...[-15.2, -10, -5, 0].map((c) => [149.7, c]), ...[-12, -4].map((c) => [158.3, c]), [154, -15.2], [161, -15.2], [165, -7.4], [171, -7.4], [177.9, -7.4], [177.9, -1], [152, 1.5], [158.3, -0.1], [166, 1.5], [173, 1.5]]) light(x, z, ROOM);

  // ---------- the rooms ----------
  const classRect = (row, x0, x1) => [x0 + T, x1 - T, row === ODD ? row.z0 : row.z0 + T, row === ODD ? row.z1 - T : row.z1];
  for (const row of [ODD, EVEN]) for (const [name, x0, x1] of row.rooms) // 118 has the offices behind it, so no windows
    classroom(kit, { name, rect: classRect(row, x0, x1), board: 'x1', ceiling: ROOM, most: MOST[name], tables: TABLES.includes(name), windows: name === '118' ? [] : [row === ODD ? 'z0' : 'z1'] });
  for (let i = 0; i < 4; i++) { // 111 is too short for classroom()'s rows: one row of its own
    const x = 207.39, z = -25.01 + (i - 1.5) * 0.62;
    tabletChair(kit.facingX(0), x, z);
    kit.seat(x, z, 1, 0, { height: 0.47, room: '111', via: [[x, i < 2 ? -26.65 : -23.37]] });
  }
  for (const hall of HALLS) lectureHall(kit, hall);
  for (const o of OFFICES) {
    furnishOffice(kit, o);
    const x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2;
    if (o.x0 === W && o.z0 !== -3.2) kit.windowOn(W, z, 1, 0, 1.8, 0.95, 2.5, { color: '#3b3d40' }); // (the outside stairs stand against the ninth office)
    if (o.x1 === E) kit.windowOn(E, z, -1, 0, 1.8, 0.95, 2.5, { color: '#3b3d40' });
    if (o.z1 === S && o.x0 !== W && o.x1 !== E) kit.windowOn(x, S, 0, -1, 1.8, 0.95, 2.5, { color: '#3b3d40' });
  }

  // ---------- what the game and the checks need ----------
  const classRoute = (row) => ([name, x0, x1, at]) => { // in at the door, along the hallway side, round the back row
    const [r0, , z0, z1] = classRect(row, x0, x1), near = row === ODD ? z1 - 0.5 : z0 + 0.5, far = row === ODD ? z0 + 0.5 : z1 - 0.5;
    return { name: `classroom ${name}`, points: [[at, -21.1], [at, near], [r0 + 0.5, near], [r0 + 0.5, far]], from: 0, to: 0 };
  };
  const level = (name, points) => ({ name, points, from: 0, to: 0 });
  return finishPlan({
    id: 'usc/THH', name: NAME, place: CAMPUS_GRID, kit, rooms: NAMES,
    zones: [[144.6, 163.6, -19.9, 5.8], [163.04, 182.2, -27.6, 5.8], [182.2, 230.5, -27.6, MID], [229.8, 248.4, -27.8, -10.9], [230.3, 257.75, -11.3, 5.65]],
    spots: insideDoors(CAMPUS_GRID, NAME, DOORS),
    layout: { rooms: [
      { name: 'Lobby', rect: [232.81, 237.3, -27.55, 4.4], y: 0 }, { name: 'Hallway', rect: [163.75, 232.75, -22.55, -19.71], y: 0 }, { name: 'Passage', rect: [239.4, 257.45, -10.94, -9.6], y: 0 },
      ...[ODD, EVEN].flatMap((row) => row.rooms.map(([name, x0, x1]) => ({ name, rect: classRect(row, x0, x1), y: 0 }))),
      { name: '101', rect: [237.5, 257.45, -9.48, 5.4], y: 0 }, { name: '102', rect: [237.5, 248.1, -27.55, -13], y: 0 },
      ...OFFICES.map((o) => ({ name: o.name, rect: [o.x0, o.x1, o.z0, o.z1], y: 0 })),
    ] },
    routes: [
      ...DOORS.slice(0, 3).map(({ x }) => level(`front door ${x} to the lobby`, [[x, 3.2], [235, 2.5], [235, -9]])),
      level('north door to the lobby', [[236, -26.4], [235.2, -21.1], [235, -9]]),
      level('the length of the hallway', [[235.2, -21.1], [164.9, -21.7]]),
      level('behind the lecture halls into 102', [[256, -10.27], [249.31, -10.27], [247, -10.27], [247, -13.6], [243, -14.2]]),
      level('to the closet end of the passage', [[249.31, -10.27], [240.2, -10.27]]),
      { name: '101 by its north door', points: [[235.5, -5.89], [239.85, -5.89], [239.85, -8.92], [254.4, -8.92], [254.4, -2]], from: 0, to: -1.3 },
      { name: '101 by its south door', points: [[235.5, 1.86], [239.85, 1.86], [239.85, 4.84], [254.4, 4.84], [254.4, -2]], from: 0, to: -1.3 },
      { name: '102 from the lobby', points: [[235.5, -13.99], [238.11, -13.99], [238.11, -25.5], [242.8, -25.5]], from: 0, to: -0.8 },
      ...ODD.rooms.map(classRoute(ODD)), ...EVEN.rooms.map(classRoute(EVEN)),
      level('round the offices', [[166, -21.1], [166, -15.5], [149.7, -15.3], [149.7, 1.55], [154.4, 1.55], [154.4, -0.1], [158.3, -0.1], [158.3, -7.4], [177.94, -7.4], [177.94, 1.5], [162.7, 1.5], [162.7, -0.1]]),
      ...OFFICES.map((o) => level(o.name, [o.map(-0.68, o.at), o.map(0.9, o.at)])),
    ],
  });
}

// The doors from outside: known without building anything indoors
export const TAPER_DOORS = outsideDoors(CAMPUS_GRID, NAME, DOORS);
