// The rooms of the generic work buildings that do not teach in classrooms:
// research labs, shared offices, clinic rooms and music rooms. Which building
// has which is in looks.js (use); how they are laid out is made up.
//
// Each is given its rectangle inside its walls and the wall with the windows
// ('x0' or 'x1'); its door may be anywhere in the opposite wall, along which
// about a meter is kept clear. a runs from that wall (0) to the windows (D), b along the hallway (0 to W).
import { officeChair } from './furniture.js';

const STEEL = '#aeb3b8', BLACK = '#232427', WHITE = '#eceae4', CLEAR = 1.05;
const BOOKS = ['#8c2f2a', '#d8c79a', '#2f5d7c', '#5d7a48', '#c98b2f', '#efe9da'];

function start(kit, { rect, windows, y = 0, ceiling = 3 }, { floor, color }) {
  const [x0, x1, z0, z1] = rect, f = windows[0] === 'x1' ? 1 : -1, D = x1 - x0, W = z1 - z0;
  const map = (a, b) => [f > 0 ? x0 + a : x1 - a, z0 + b], put = kit.placer(map, y);
  kit.room(x0, x1, z0, z1, { y, ceiling, floor, color, ceilingColor: '#e4e2dc' });
  for (let b = 1.4; b < W - 0.6; b += 2.6) for (const a of D > 5 ? [D * 0.3, D * 0.72] : [D / 2]) kit.light(...map(a, b), y + ceiling, 1.1, 0.5);
  const n = Math.max(1, Math.floor(W / 2.9));
  for (let i = 0; i < n; i++) kit.windowOn(f > 0 ? x1 : x0, z0 + ((i + 0.5) * W) / n, -f, 0, Math.min(2.2, W / n - 0.5), y + 1.0, y + 2.5, { across: 2, color: '#3b3d40' });
  return { D, W, f, map, put, y };
}
// Rows of double benches or desks running toward the windows, a seat on both sides every `pitch`. top(a0, a1, b): draws one; -> its length
function rows(kit, s, name, { half, pitch, height, end, draw, chair }) {
  const { D, W, map, put, y } = s, reach = half + 0.5, a0 = CLEAR + 0.35, a1 = D - 0.95;
  if (a1 - a0 < pitch * 0.9) return 0;
  const first = CLEAR + reach - 0.1, last = W - end - 0.95 - reach, count = last < first ? (W - end > 2 * reach + 1.1 ? 1 : 0) : Math.floor((last - first) / (2 * reach + 1.1)) + 1, each = Math.floor((a1 - a0) / pitch), long = each * pitch;
  let seats = 0;
  for (let i = 0; i < count; i++) {
    const b = count === 1 ? (W - end) / 2 : first + ((last - first) * i) / (count - 1);
    draw(a0, a0 + long, b);
    for (const side of [-1, 1]) for (let k = 0; k < each; k++) {
      const a = a0 + (k + 0.5) * pitch, c = b + side * (half + 0.22);
      chair(a, c, side);
      kit.seat(...map(a, c), 0, -side, { y, height, room: name, via: [map(a, b + side * (reach + 0.4))] }); seats++;
    }
    put.block(a0 - 0.02, a0 + long + 0.02, 0, 0.95, b - reach, b + reach);
  }
  return seats;
}

export function labRoom(kit, room) {
  const s = start(kit, room, { floor: 'tile', color: '#b9b7b0' }), { D, W, put } = s;
  const seats = rows(kit, s, room.name, { half: 0.72, pitch: 0.95, height: 0.66, end: 0.8,
    draw: (a0, a1, b) => {
      put('plain', a0, a1, 0.08, 0.86, b - 0.42, b + 0.42, '#d9d6cc', { top: false }); put('plain', a0 - 0.02, a1 + 0.02, 0.86, 0.9, b - 0.72, b + 0.72, BLACK);
      for (const a of [a0 + 0.04, a1 - 0.04]) put('plain', a - 0.025, a + 0.025, 0.9, 1.75, b - 0.025, b + 0.025, STEEL);
      for (const h of [1.3, 1.65]) put('plain', a0, a1, h, h + 0.03, b - 0.16, b + 0.16, STEEL);
      for (let a = a0 + 0.2, i = 0; a < a1 - 0.2; a += 0.33, i++) { put('plain', a, a + 0.12, 1.33, 1.5 + (i % 3) * 0.04, b - 0.07, b + 0.07, ['#7a4b22', '#dfe9ec', '#3c7a8c', '#e8e3d2'][i % 4]); if (i % 3 === 1) put('plain', a - 0.05, a + 0.22, 0.9, 1.18, b + (i % 2 ? 0.28 : -0.52), b + (i % 2 ? 0.52 : -0.28), i % 2 ? WHITE : '#5c6167'); }
    },
    chair: (a, b) => { put('plain', a - 0.17, a + 0.17, 0.6, 0.66, b - 0.17, b + 0.17, BLACK); put('plain', a - 0.03, a + 0.03, 0.05, 0.6, b - 0.03, b + 0.03, STEEL); put('plain', a - 0.2, a + 0.2, 0.02, 0.05, b - 0.2, b + 0.2, STEEL); } });
  // Along the end wall: fume hoods between cupboards
  const from = CLEAR + 0.2, to = D - 0.1;
  put('plain', from, to, 0, 0.88, W - 0.7, W, '#d9d6cc'); put('plain', from, to, 0.88, 0.92, W - 0.72, W, BLACK); put.block(from, to, 0, 2.3, W - 0.72, W);
  for (let a = from, i = 0; a + 1.5 <= to + 0.01; a += 1.5, i++) {
    if (i % 2) { put('plain', a + 0.05, a + 1.45, 1.5, 2.3, W - 0.36, W, WHITE); put('plain', a + 0.74, a + 0.76, 1.5, 2.3, W - 0.37, W - 0.36, STEEL); } else { put('plain', a + 0.03, a + 1.47, 1.9, 2.6, W - 0.7, W, '#c9ccce'); for (const e of [a + 0.03, a + 1.4]) put('plain', e, e + 0.07, 0.92, 1.9, W - 0.7, W, '#c9ccce'); put('plain', a + 0.1, a + 1.4, 1.35, 1.9, W - 0.68, W - 0.66, '#9fb7bd'); }
  }
  return seats;
}

export function officeRoom(kit, room) {
  const s = start(kit, room, { floor: 'carpet', color: '#7b766e' }), { D, W, put } = s;
  const seats = rows(kit, s, room.name, { half: 0.74, pitch: 1.6, height: 0.48, end: 0.4,
    draw: (a0, a1, b) => {
      put('wood', a0, a1, 0.71, 0.75, b - 0.74, b + 0.74, '#c69a63'); put('carpet', a0, a1, 0.1, 1.2, b - 0.03, b + 0.03, '#9aa3a4');
      for (let a = a0; a <= a1 + 0.01; a += 1.6) put('plain', Math.min(a, a1 - 0.04), Math.min(a, a1 - 0.04) + 0.04, 0, 0.71, b - 0.7, b + 0.7, STEEL);
      for (let a = a0 + 0.8, i = 0; a < a1; a += 1.6, i++) for (const side of [-1, 1]) { put('plain', a - 0.27, a + 0.27, 0.86, 1.18, b + side * 0.3 - 0.015, b + side * 0.3 + 0.015, BLACK); put('plain', a - 0.24, a + 0.24, 0.89, 1.15, b + side * 0.32 - 0.003, b + side * 0.32 + 0.003, '#7fa6bf', { glow: true }); put('plain', a - 0.03, a + 0.03, 0.75, 0.88, b + side * 0.27 - 0.02, b + side * 0.27 + 0.02, BLACK); put('plain', a + 0.45, a + 0.68, 0.75, 0.79 + (i % 3) * 0.03, b + side * 0.45 - 0.14, b + side * 0.45 + 0.14, WHITE); }
    },
    chair: (a, b, side) => { const turned = (m, p0, p1, y0, y1, q0, q1, c, o) => put(m, a + q0 - b, a + q1 - b, y0, y1, b + p0 - a, b + p1 - a, c, o); officeChair(turned, a, b, { facing: -side, block: false }); } });
  // Bookcases along the end wall
  const from = CLEAR + 0.2, to = D - 0.1;
  for (let a = from; a + 1.2 <= to + 0.01; a += 1.25) {
    put('wood', a, a + 1.2, 0, 2.0, W - 0.04, W, '#8d6a45'); for (const h of [0, 0.5, 1.0, 1.5, 1.97]) put('wood', a, a + 1.2, h, h + 0.03, W - 0.34, W, '#a37c52'); for (const e of [a, a + 1.17]) put('wood', e, e + 0.03, 0, 2, W - 0.34, W, '#a37c52');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) put('plain', a + 0.06 + i * 0.21, a + 0.22 + i * 0.21, r * 0.5 + 0.03, r * 0.5 + 0.32 + ((i * 3 + r) % 4) * 0.03, W - 0.27, W - 0.05, BOOKS[(i + r * 2) % 6]);
  }
  put.block(from, to, 0, 2, W - 0.34, W);
  return seats;
}

export function clinicRoom(kit, room) {
  const s = start(kit, room, { floor: 'tile', color: '#c9cdc8' }), { D, W, put, map, y } = s, n = Math.max(1, Math.floor((W - 0.6) / 2.6)), long = Math.min(1.9, D - CLEAR - 0.9);
  if (long < 1.5) return 0;
  let seats = 0;
  for (let i = 0; i < n; i++) {
    const b = 0.3 + ((i + 0.5) * (W - 0.6)) / n - 0.35, a1 = D - 0.12, a0 = a1 - long;
    put('plain', a0, a1, 0.1, 0.6, b - 0.32, b + 0.32, '#cfd3d2'); put('carpet', a0, a1, 0.6, 0.72, b - 0.34, b + 0.34, '#4f7f86'); put('plain', a0, a1 - 0.5, 0.72, 0.725, b - 0.25, b + 0.25, '#ffffff'); put('carpet', a1 - 0.5, a1, 0.72, 0.84, b - 0.3, b + 0.3, '#4f7f86');
    put.block(a0, a1, 0, 0.8, b - 0.34, b + 0.34);
    put('plain', a1 - 0.45, a1, 0, 0.85, b + 0.45, b + 0.9, WHITE); put.block(a1 - 0.45, a1, 0, 0.85, b + 0.45, b + 0.9);
    if (i) { const c = 0.3 + (i * (W - 0.6)) / n; put('carpet', D - long - 0.3, D - 0.05, 0.3, 2.3, c - 0.02, c + 0.02, '#a9c4bf'); put('plain', D - long - 0.3, D, 2.3, 2.34, c - 0.02, c + 0.02, STEEL); put.block(D - long - 0.3, D, 0, 2.3, c - 0.04, c + 0.04); }
    const seatA = a0 + 0.3, seatB = b + 0.72, turned = (m, p0, p1, y0, y1, q0, q1, c, o) => put(m, seatA + q0 - seatB, seatA + q1 - seatB, y0, y1, seatB + p0 - seatA, seatB + p1 - seatA, c, o);
    officeChair(turned, seatA, seatB, { facing: -1, block: false }); put.block(seatA - 0.24, seatA + 0.24, 0, 0.88, seatB - 0.24, seatB + 0.24);
    kit.seat(...map(seatA, seatB), 0, -1, { y, height: 0.48, room: room.name, via: [map(a0 - 0.45, seatB)] }); seats++;
  }
  return seats;
}

export function musicRoom(kit, room) {
  const s = start(kit, room, { floor: 'wood', color: '#b98a5c' }), { D, W, put, map, y } = s;
  for (let b = 0.6; b + 1 < W; b += 1.5) put('carpet', 0.0, 0.05, 1.0, 2.3, Math.max(2, b), Math.max(2, b) + 0.9, '#7a5a4a'); // sound panels
  for (let a = 0.4; a + 1 < D; a += 1.5) put('carpet', a, a + 1, 1.0, 2.3, W - 0.06, W, '#93705a');
  // A grand piano by the end wall, chairs with music stands in rows before it
  const c = Math.max(CLEAR + 1.0, D * 0.55), p = W - 1.9;
  if (W < 5 || D < 3.6) return 0;
  put('plain', c - 0.72, c + 0.72, 0.68, 0.98, p + 0.1, p + 1.6, '#151517'); put('plain', c - 0.68, c + 0.68, 0.66, 0.74, p - 0.15, p + 0.1, '#f2f0ea'); for (const [i, j] of [[-0.6, 0.2], [0.6, 0.2], [0, 1.45]]) put('plain', c + i - 0.05, c + i + 0.05, 0, 0.68, p + j - 0.05, p + j + 0.05, '#151517');
  put('plain', c - 0.35, c + 0.35, 0.42, 0.5, p - 0.75, p - 0.4, '#151517'); put.block(c - 0.75, c + 0.75, 0, 1, p - 0.78, p + 1.62);
  const across = Math.floor((D - 2 * CLEAR) / 0.95), deep = Math.floor((p - 0.78 - CLEAR - 1.0) / 1.75); let seats = 0;
  for (let r = 0; r < deep; r++) {
    const b = p - 0.78 - 1.9 - r * 1.75; if (b < CLEAR + 0.25) break;
    for (let i = 0; i < across; i++) {
      const a = (D - across * 0.95) / 2 + (i + 0.5) * 0.95, turned = (m, p0, p1, y0, y1, q0, q1, k, o) => put(m, a + q0 - b, a + q1 - b, y0, y1, b + p0 - a, b + p1 - a, k, o);
      officeChair(turned, a, b, { facing: 1, block: false });
      put('plain', a - 0.24, a + 0.24, 1.0, 1.28, b + 0.62, b + 0.66, BLACK); put('plain', a - 0.015, a + 0.015, 0.03, 1.0, b + 0.63, b + 0.66, BLACK); put('plain', a - 0.18, a + 0.18, 0, 0.03, b + 0.5, b + 0.76, BLACK);
      const left = i < across / 2 ? (D - across * 0.95) / 2 - 0.4 : (D + across * 0.95) / 2 + 0.4;
      kit.seat(...map(a, b), 0, 1, { y, height: 0.48, room: room.name, via: [map(left, b)] }); seats++;
    }
    put.block((D - across * 0.95) / 2, (D + across * 0.95) / 2, 0, 1.2, b - 0.27, b + 0.78);
  }
  return seats;
}
export const WORK_ROOMS = { lab: labRoom, office: officeRoom, clinic: clinicRoom, practice: musicRoom };
