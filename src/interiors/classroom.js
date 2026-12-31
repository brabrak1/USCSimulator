// The classroom every classroom building uses: gray carpet, light walls, a
// slate-blue wall with a chalkboard and a lit screen, a teacher's desk, and
// rows of black chairs with white tablets or tables. After USC's photographs
// of Taper Hall 108 and 215; how the seats are laid out is made up.
//
// The seats keep about a meter clear all the way round the room, so a door may
// be anywhere in any wall, and every row is reached from both of its ends.
import { tabletChair, classTable, lectern } from './furniture.js';

const LIGHT_WALL = '#cfd0cf', BOARD_WALL = '#6d8290', CARPET = '#6f7072';
const CLEAR = 0.95; // meters kept free beside every wall

// room: { name, rect: [x0, x1, z0, z1] inside its walls, board: the wall it is on ('x0', 'x1', 'z0', 'z1'), y, ceiling, most: seats
//   at most, tables: white tables instead of tablet chairs, windows: walls with windows, boardWall, floor: colors }
// The walls themselves are the building's (kit.wallRun or kit.partitions). -> how many seats it has
export function classroom(kit, { name, rect, board, y = 0, ceiling = 3, most = 60, tables = false, windows = [], boardWall = BOARD_WALL, floor = CARPET }) {
  const [x0, x1, z0, z1] = rect, alongX = board[0] === 'x', f = board[1] === '1' ? 1 : -1;
  const L = alongX ? x1 - x0 : z1 - z0, W = alongX ? z1 - z0 : x1 - x0;
  // a runs from the back of the room (0) to the board (L), b across it
  const back = alongX ? (f > 0 ? x0 : x1) : f > 0 ? z0 : z1, side = alongX ? z0 : x0;
  const map = (a, b) => (alongX ? [back + f * a, side + b] : [side + b, back + f * a]);
  const put = kit.placer(map, y), [dx, dz] = alongX ? [f, 0] : [0, f];
  kit.room(x0, x1, z0, z1, { y, ceiling, color: floor, ceilingColor: '#e4e2dc' });
  put('plain', L - 0.012, L, 0.1, ceiling - 0.05, 0.02, W - 0.02, boardWall);
  put('plain', 0, 0.012, 0.1, ceiling - 0.05, 0.02, W - 0.02, LIGHT_WALL);
  const [bx, bz] = map(L - 0.012, W / 2);
  kit.board(bx, bz, -dx, -dz, Math.min(4.2, W - 1.2), { y, screens: W > 9 ? 2 : 1, screenWidth: Math.min(2.2, W * 0.42) });
  lectern(put, L - 0.95, Math.min(W - 1.1, W * 0.5 + 1.9), { facing: -1, length: 1.1 });
  for (let a = 1.6; a < L - 0.8; a += 2.4) for (const b of W > 5.5 ? [W * 0.28, W * 0.72] : [W / 2]) { const [x, z] = map(a, b); kit.light(x, z, y + ceiling, alongX ? 0.6 : 1.2, alongX ? 1.2 : 0.6); }
  for (const w of windows) {
    const onX = w[0] === 'x', at = onX ? (w[1] === '1' ? x1 : x0) : w[1] === '1' ? z1 : z0, inward = w[1] === '1' ? -1 : 1, from = onX ? z0 : x0, length = onX ? z1 - z0 : x1 - x0;
    if (w === board) continue;
    const n = Math.max(1, Math.floor(length / 2.9));
    for (let i = 0; i < n; i++) { const c = from + ((i + 0.5) * length) / n; kit.windowOn(onX ? at : c, onX ? c : at, onX ? inward : 0, onX ? 0 : inward, Math.min(2.4, length / n - 0.4), y + 0.95, y + 2.5, { across: 2, color: '#3b3d40' }); }
  }

  // The seats: blocks of columns with an aisle between, in rows from the front
  const wide = tables ? 1.5 : 0.62, pitch = tables ? 1.5 : 1.2, depth = tables ? 1.05 : 0.86, room = W - 2 * CLEAR;
  const perRow = Math.floor(room / wide), blocks = room > 8 ? 2 : 1, columns = blocks === 2 ? Math.floor((room - CLEAR) / 2 / wide) : perRow;
  if (columns < 1) return 0;
  const rows = Math.max(0, Math.floor((L - 2.45 - CLEAR - depth) / pitch) + 1), perSeatRow = columns * blocks * (tables ? 2 : 1);
  let seats = 0;
  for (let r = 0; r < Math.min(rows, Math.ceil(most / perSeatRow)); r++) {
    const front = L - 2.45 - r * pitch; // the front edge of this row's tables or tablets
    for (let k = 0; k < blocks; k++) {
      const width = columns * wide, start = blocks === 1 ? (W - width) / 2 : k ? W - CLEAR - width : CLEAR;
      for (let c = 0; c < columns; c++) {
        const b = start + (c + 0.5) * wide;
        const at = tables ? classTable(put, front - 0.28, b) : (tabletChair(put, front - 0.62, b), [[front - 0.62, b]]);
        for (const [a, s] of at) { // in from the nearer end of the row, just behind the seats
          const end = s < start + width / 2 ? start - 0.4 : start + width + 0.4;
          kit.seat(...map(a, s), dx, dz, { y, height: tables ? 0.48 : 0.47, room: name, via: [map(a, end)] });
          seats++;
        }
      }
    }
  }
  return seats;
}
