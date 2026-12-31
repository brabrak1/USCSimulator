// Furniture, as simple shapes. Every piece is drawn through `put`, a function
// (material, a0, a1, y0, y1, b0, b1, color, options) that places a box in the
// piece's own directions, so the same bed serves rooms on both sides of a hall.
const WOOD = '#d9a862', WOOD_EDGE = '#c08d49', METAL = '#8d9196', CHARCOAL = '#3a3a3c';

// A twin bed against a side wall: head at a1, one long side along b0 (the wall). lift: the mattress's underside
export function bed(put, a0, a1, b0, b1, { blanket, pillow, lift = 0.55 }) {
  const dir = Math.sign(a1 - a0), leg = (a, b) => put('wood', a, a + dir * 0.08, 0, lift + 0.25, b, b + Math.sign(b1 - b0) * 0.08, WOOD_EDGE);
  leg(a0, b0); leg(a0, b1 - Math.sign(b1 - b0) * 0.08); leg(a1 - dir * 0.08, b0); leg(a1 - dir * 0.08, b1 - Math.sign(b1 - b0) * 0.08);
  put('wood', a0, a0 + dir * 0.05, lift - 0.12, lift + 0.2, b0, b1, WOOD);
  put('wood', a1, a1 - dir * 0.05, lift - 0.12, lift + 0.45, b0, b1, WOOD);
  put('wood', a0, a1, lift - 0.12, lift, b0, b1, WOOD);
  put('wood', a0 + dir * 0.9, a1 - dir * 0.15, 0.04, lift - 0.14, b0, b1, WOOD); // drawers under it
  put('plain', a0 + dir * 0.06, a1 - dir * 0.06, lift, lift + 0.2, b0, b1, '#f4f2ee');
  const over = Math.sign(b1 - b0) * 0.02;
  put('carpet', a0 + dir * 0.06, a0 + dir * 1.3, lift + 0.03, lift + 0.24, b0, b1 + over, blanket);
  const mid = (b0 + b1) / 2;
  put('plain', a1 - dir * 0.45, a1 - dir * 0.08, lift + 0.2, lift + 0.33, mid - 0.32, mid + 0.32, '#ffffff');
  put('carpet', a1 - dir * 0.62, a1 - dir * 0.4, lift + 0.2, lift + 0.42, mid - 0.27, mid + 0.27, pillow);
}

// A desk with a shelf hutch along its a1 edge, facing a0
export function desk(put, a0, a1, b0, b1, { accent, screen = true }) {
  const dir = Math.sign(a1 - a0), low = Math.min(b0, b1), high = Math.max(b0, b1);
  put('wood', a0, a1, 0.72, 0.76, b0, b1, WOOD);
  put('wood', a0 + dir * 0.03, a1, 0, 0.72, low, low + 0.04, WOOD);
  put('wood', a0 + dir * 0.03, a1, 0, 0.72, high - 0.38, high, WOOD);
  put('wood', a1 - dir * 0.24, a1, 0.76, 1.16, low, low + 0.03, WOOD);
  put('wood', a1 - dir * 0.24, a1, 0.76, 1.16, high - 0.03, high, WOOD);
  put('wood', a1 - dir * 0.24, a1, 1.13, 1.16, b0, b1, WOOD);
  put('wood', a1 - dir * 0.02, a1, 0.76, 1.16, b0, b1, WOOD_EDGE);
  ['#b5423a', '#f0ede2', '#2f6f8f', accent, '#e0b04a'].forEach((c, i) => put('plain', a1 - dir * 0.2, a1 - dir * 0.04, 1.16, 1.36 - (i % 3) * 0.03, low + 0.08 + i * 0.05, low + 0.12 + i * 0.05, c));
  const mid = (low + high) / 2;
  if (screen) { // a laptop
    put('plain', a0 + dir * 0.14, a0 + dir * 0.36, 0.76, 0.775, mid - 0.16, mid + 0.16, '#b9bcc0');
    put('plain', a0 + dir * 0.36, a0 + dir * 0.375, 0.775, 0.99, mid - 0.16, mid + 0.16, '#26323d');
  }
  put('plain', a1 - dir * 0.14, a1 - dir * 0.06, 0.76, 0.86, high - 0.2, high - 0.12, accent);
}

// A chair facing +a (turn: -1 to face the other way) or, with along: 'b', facing along b
export function chair(put, a, b, { color = '#5b6b80', facing = 1, along = 'a', seat = 0.45 } = {}) {
  const p = along === 'a' ? put : (m, a0, a1, y0, y1, b0, b1, c, o) => put(m, a + (b0 - b), a + (b1 - b), y0, y1, b + (a0 - a), b + (a1 - a), c, o);
  p('carpet', a - 0.21, a + 0.21, seat, seat + 0.06, b - 0.21, b + 0.21, color);
  p('carpet', a - facing * 0.21, a - facing * 0.17, seat + 0.14, seat + 0.45, b - 0.2, b + 0.2, color);
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) p('wood', a + i * 0.19 - 0.02, a + i * 0.19 + 0.02, 0, seat, b + j * 0.19 - 0.02, b + j * 0.19 + 0.02, WOOD_EDGE);
}

// A lounge chair or sofa: `length` along b, facing +a times `facing`
export function sofa(put, a, b, { length = 0.8, depth = 0.8, color, facing = 1, base = CHARCOAL, block = true, seats = 1 }) {
  const back = a - (facing * depth) / 2, front = a + (facing * depth) / 2;
  put('plain', back, front, 0.12, 0.26, b - length / 2, b + length / 2, base);
  for (let i = 0; i < seats; i++) {
    const w = (length - 0.24) / seats, at = b - length / 2 + 0.12 + i * w;
    put('carpet', back + facing * 0.16, front, 0.26, 0.45, at + 0.01, at + w - 0.01, color);
    put('carpet', back + facing * 0.08, back + facing * 0.26, 0.45, 0.82, at + 0.01, at + w - 0.01, color);
  }
  put('carpet', back, back + facing * 0.12, 0.2, 0.8, b - length / 2, b + length / 2, color);
  for (const side of [-1, 1]) put('carpet', back, front, 0.2, 0.62, b + (side * length) / 2, b + side * (length / 2 - 0.12), color);
  for (const i of [-1, 1]) for (const j of [-1, 1]) put('plain', a + i * (depth / 2 - 0.05), a + i * (depth / 2 - 0.09), 0, 0.12, b + j * (length / 2 - 0.05), b + j * (length / 2 - 0.09), METAL);
  if (block) put.block(Math.min(back, front), Math.max(back, front), 0, 0.8, b - length / 2, b + length / 2);
}

// ---------- classrooms (after USC's photographs of Taper Hall's rooms) ----------
const SEAT_BLACK = '#26272a', TABLET = '#e9e7e0', CHERRY = '#8f4526';

// A rolling chair with its own small table in front, facing +a times `facing`. About 0.65 by 0.95 m
export function tabletChair(put, a, b, { facing = 1, block = true } = {}) {
  const f = facing;
  put('plain', a - 0.2, a + 0.2, 0.41, 0.47, b - 0.22, b + 0.22, SEAT_BLACK);
  put('plain', a - f * 0.24, a - f * 0.19, 0.5, 0.86, b - 0.22, b + 0.22, SEAT_BLACK);
  put('plain', a - 0.03, a + 0.03, 0.1, 0.41, b - 0.03, b + 0.03, METAL);
  put('plain', a - 0.24, a + 0.24, 0.05, 0.1, b - 0.24, b + 0.24, '#4a4c50');
  put('plain', a + f * 0.2, a + f * 0.62, 0.69, 0.715, b - 0.27, b + 0.27, TABLET);
  put('plain', a + f * 0.1, a + f * 0.3, 0.6, 0.69, b + 0.22, b + 0.26, METAL);
  if (block) put.block(Math.min(a - f * 0.24, a + f * 0.62), Math.max(a - f * 0.24, a + f * 0.62), 0, 0.85, b - 0.27, b + 0.27);
}

// A white table on two legs with a chair at each seat along b, all facing +a times `facing`. (a, b): the middle of the table
export function classTable(put, a, b, { seats = 2, facing = 1, block = true } = {}) {
  const f = facing, w = seats * 0.72;
  put('plain', a - 0.28, a + 0.28, 0.71, 0.74, b - w / 2, b + w / 2, TABLET);
  for (const side of [-1, 1]) { put('plain', a - 0.03, a + 0.03, 0.05, 0.71, b + side * (w / 2 - 0.12) - 0.03, b + side * (w / 2 - 0.12) + 0.03, METAL); put('plain', a - 0.25, a + 0.25, 0, 0.05, b + side * (w / 2 - 0.12) - 0.03, b + side * (w / 2 - 0.12) + 0.03, METAL); }
  if (block) put.block(a - 0.28, a + 0.28, 0, 0.74, b - w / 2, b + w / 2);
  const at = [];
  for (let i = 0; i < seats; i++) { const c = b - w / 2 + (i + 0.5) * 0.72, s = a - f * 0.52; officeChair(put, s, c, { facing: f, block }); at.push([s, c]); }
  return at; // the middle of each chair
}

// A black chair on wheels, facing +a times `facing`
export function officeChair(put, a, b, { facing = 1, block = true } = {}) {
  put('plain', a - 0.21, a + 0.21, 0.42, 0.48, b - 0.22, b + 0.22, SEAT_BLACK);
  put('plain', a - facing * 0.25, a - facing * 0.2, 0.52, 0.9, b - 0.21, b + 0.21, SEAT_BLACK);
  put('plain', a - 0.03, a + 0.03, 0.08, 0.42, b - 0.03, b + 0.03, METAL);
  put('plain', a - 0.24, a + 0.24, 0.04, 0.08, b - 0.04, b + 0.04, '#4a4c50'); put('plain', a - 0.04, a + 0.04, 0.04, 0.08, b - 0.24, b + 0.24, '#4a4c50');
  if (block) put.block(a - 0.24, a + 0.24, 0, 0.88, b - 0.22, b + 0.22);
}

// One row of lecture hall seats, side by side along b from b0, facing +a times `facing`, wooden panels at its two ends.
// The row blocks as one piece. (a: the middle of the seats.) -> the b of each seat
export function lectureRow(put, a, b0, count, { facing = 1, pitch = 0.56, block = true } = {}) {
  const f = facing, b1 = b0 + count * pitch, at = [];
  for (let i = 0; i < count; i++) {
    const c = b0 + (i + 0.5) * pitch;
    put('carpet', a - 0.2, a + 0.2, 0.36, 0.45, c - 0.23, c + 0.23, '#2c2b2f', { under: false });
    put('carpet', a - f * 0.29, a - f * 0.2, 0.36, 0.9, c - 0.24, c + 0.24, '#2c2b2f', { under: false });
    at.push(c);
  }
  put('plain', a - f * 0.25, a - f * 0.2, 0.1, 0.36, b0, b1, '#17181a', { under: false });
  for (const [c0, c1] of [[b0 - 0.05, b0], [b1, b1 + 0.05]]) put('wood', a - 0.28, a + 0.22, 0, 0.66, c0, c1, CHERRY);
  if (block) put.block(a - 0.29, a + 0.22, 0, 0.88, b0 - 0.05, b1 + 0.05);
  return at;
}

// The teacher's desk with its screen, facing +a times `facing` (toward the class); wood: a cherry front, as in the lecture halls
export function lectern(put, a, b, { facing = 1, length = 1.2, wood = false } = {}) {
  const f = facing, l = length / 2;
  put(wood ? 'wood' : 'plain', a - 0.3, a + 0.3, 0.9, 0.95, b - l, b + l, wood ? CHERRY : TABLET);
  if (wood) put('wood', a + f * 0.24, a + f * 0.28, 0.05, 0.9, b - l + 0.03, b + l - 0.03, CHERRY);
  for (const side of [-1, 1]) put(wood ? 'wood' : 'plain', a - 0.26, a + 0.26, 0, 0.9, b + side * (l - 0.03) - 0.025, b + side * (l - 0.03) + 0.025, wood ? CHERRY : '#5b5e63');
  put('plain', a + f * 0.05, a + f * 0.08, 1.02, 1.3, b - 0.24, b + 0.24, '#1c1d20'); put('plain', a, a + f * 0.1, 0.95, 1.02, b - 0.05, b + 0.05, '#1c1d20');
  put.block(a - 0.3, a + 0.3, 0, 1.0, b - l, b + l);
}
