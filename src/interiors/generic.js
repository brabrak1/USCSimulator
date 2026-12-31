// The two generic interiors, for buildings with no floor plan of their own to
// build from: a classroom building (a lobby at its door, one straight hallway,
// classrooms on both sides) and a residence hall (a furnished lobby, an
// elevator, one floor of bedrooms along a hall). The layouts are made up. What
// is real: where they stand and their doors (sites.js), and for some the room
// numbers and colors (looks.js says which).
//
// All numbers are the interior's own meters: x across (0 to width), z along
// the hallway (0 to length). See sites.js for where that is.
import { createKit, createFrame, finishPlan, rect, HONEY, DARK, STEEL, LAMP, WHITE, CEILING } from './kit.js';
import { PICTURES } from './textures.js';
import { classroom } from './classroom.js';
import { WORK_ROOMS } from './work-rooms.js';
import { dormRoom } from './dorm-room.js';
import { chair, sofa } from './furniture.js';

const WALL = 0.12, OUTER = 0.2; // thickness of inside and outside walls
const CLASS_HEIGHT = 3, LOBBY_HEIGHT = 3.2, FLOOR2 = 3.6, TOP = 6.4;

// A residence hall's lobby: the part of the ground floor round the front door, from l0 to l1 along the building
function lobbyOf(site) { const long = Math.min(site.length, 17), l0 = clamp(doorway(site, site.doors[0])[1] - long / 2, 0, site.length - long); return [l0, l0 + long]; }
// The doors in use: all of a classroom building's, and those of a residence hall that open into its lobby
function doorsOf(site) {
  if (site.kind !== 'hall') return site.doors;
  const [l0, l1] = lobbyOf(site);
  return site.doors.filter((d, i) => { const z = doorway(site, d)[1]; return !i || (z >= l0 && z <= l1 && (d.side[0] === 'z' || (z > l0 + 1 && z < l1 - 1))); });
}
// A door of the building, from sites.js, as a point on the inside face of the outside wall and the way in
function doorway(site, { side, at }) {
  return { x0: [0, at, 1, 0], x1: [site.width, at, -1, 0], z0: [at, 0, 0, 1], z1: [at, site.length, 0, -1] }[side];
}
export function siteDoors(site, name) {
  const frame = createFrame(site);
  return doorsOf(site).map((d) => {
    const [x, z, dx, dz] = doorway(site, d), out = { x: d.out[0], z: d.out[1], y: d.y }, wall = frame.toScene({ x, z });
    return { enter: { at: out, radius: 1.7, say: `Enter ${name}`, to: frame.spot(x + dx * 1.4, z + dz * 1.4, 0, dx, dz) },
      leave: { at: frame.spot(x + dx * 0.7, z + dz * 0.7, 0, dx, dz), radius: 1.2, say: `Leave ${name}`, out: { ...out, yaw: Math.atan2(-(out.x - wall.x), -(out.z - wall.z)) } } };
  });
}

// The outside walls, and each door: glass in a dark frame, with a sign and a mat
function shell(kit, site, y1, color) {
  const { width: W, length: L } = site, { b, wall } = kit;
  wall(-OUTER, 0, 0, y1, -OUTER, L + OUTER, color); wall(W, W + OUTER, 0, y1, -OUTER, L + OUTER, color);
  wall(0, W, 0, y1, -OUTER, 0, color); wall(0, W, 0, y1, L, L + OUTER, color);
  for (const door of site.doors) {
    const [x, z, dx, dz] = doorway(site, door);
    kit.windowOn(x, z, dx, dz, 1.9, 0.06, 2.3, { across: 2, color: DARK });
    b.picture(PICTURES.exit, x + dx * 0.05, 2.62, z + dz * 0.05, dx, dz, 0.5, 0.25);
    const [cx, cz] = [x + dx * 0.95, z + dz * 0.95], [w, d] = dx ? [0.85, 1.05] : [1.05, 0.85];
    b.box('carpet', cx - w, cx + w, 0, 0.012, cz - d, cz + d, '#4d4e52');
  }
}
// Splits what is left of [0, length] once `taken` ([from, to] pairs) is removed
function gaps(length, taken) {
  const out = []; let at = 0;
  for (const [from, to] of [...taken].sort((p, q) => p[0] - q[0])) { if (from - at > 0.3) out.push([at, from]); at = Math.max(at, to); }
  if (length - at > 0.3) out.push([at, length]);
  return out;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const between = ([p, q], z) => z > p && z < q;

// ---------- a classroom building ----------
export function buildClassrooms(site, look) {
  const { width: W, length: L } = site, kit = createKit({ levels: [[0, CLASS_HEIGHT]] }), { b } = kit, main = doorway(site, site.doors[0]);
  const both = W >= 13.5, hw = both ? 2.4 : 2.2;
  // The hallway: down the middle, or in a narrow building along the side its front door is on
  const h0 = both ? W / 2 - hw / 2 : site.doors[0].side === 'x1' ? W - hw : 0, h1 = h0 + hw, mid = (h0 + h1) / 2;
  shell(kit, site, CLASS_HEIGHT, look.walls);
  // A bay from each door to the hallway: the first is the lobby
  const bays = []; // { side: -1 (x below the hallway) or 1, z0, z1, lobby }
  site.doors.forEach((door, i) => {
    const [x, z] = doorway(site, door), half = i ? 1.4 : 3.6;
    if (door.side[0] === 'x') {
      if (x < h0 !== x < h1) return; // the hallway runs along this wall already
      const z0 = clamp(z - half, 0, L - 2 * half), z1 = z0 + 2 * half;
      if (!(x < h0 ? h0 > 0.5 : h1 < W - 0.5)) return;
      bays.push({ side: x < h0 ? -1 : 1, z0, z1, lobby: !i });
    } else for (const side of [-1, 1]) if (side < 0 ? h0 > 0.5 : h1 < W - 0.5) bays.push({ side, z0: door.side === 'z0' ? 0 : L - (i ? 2.6 : 6), z1: door.side === 'z0' ? (i ? 2.6 : 6) : L, lobby: !i });
  });
  for (const q of bays.slice(1)) for (const lobby of bays.filter((o) => o.lobby && o.side === q.side && o !== q)) if (q.z0 < lobby.z1 + 1.5 && q.z1 > lobby.z0 - 1.5) { lobby.z0 = Math.min(lobby.z0, q.z0); lobby.z1 = Math.max(lobby.z1, q.z1); q.gone = true; } // beside the lobby: part of it
  for (let i = bays.length - 1; i >= 0; i--) if (bays[i].gone) bays.splice(i, 1);
  const cells = [], doors = [], rooms = [], names = [...look.rooms]; // cells: rectangles between wall middles
  let service = false, big = !!look.big;
  const next = () => names.shift() ?? String(100 + (rooms.length + 1) * 2);
  for (const side of both ? [-1, 1] : [h0 > 0.5 ? -1 : 1]) {
    const x0 = side < 0 ? 0 : h1, x1 = side < 0 ? h0 : W, wallX = side < 0 ? h0 : h1;
    for (let [from, to] of gaps(L, bays.filter((q) => q.side === side).map((q) => [q.z0, q.z1]))) {
      if (!service && to - from > 9 || to - from < 4.2) { // restroom, elevator and stairs, all behind shut doors
        const z0 = to - from < 4.2 ? from : to - 4; cells.push([x0, x1, z0, to]);
        if (!service) [['restroom', 0.75], ['elevator', 2], ['stairs', 3.25]].forEach(([sign, at]) => { if (z0 + at + 0.5 < to) kit.shutDoor(wallX - side * (WALL / 2), z0 + at, -side, 0, { sign: PICTURES[sign], color: sign === 'elevator' ? STEEL : '#8d6a45' }); });
        service = true; to = z0;
        if (to - from < 0.3) continue;
      }
      const wide = big && to - from > 13; if (wide) big = false;
      const n = Math.max(1, Math.round((to - from) / (wide ? 14 : 8.4)));
      for (let i = 0; i < n; i++) {
        const z0 = from + ((to - from) * i) / n, z1 = from + ((to - from) * (i + 1)) / n, name = next(), at = z0 + 1, index = rooms.length;
        cells.push([x0, x1, z0, z1]); doors.push({ axis: 'z', t: wallX, at, w: 1 });
        const inner = [x0 + (x0 ? WALL / 2 : 0), x1 - (x1 < W ? WALL / 2 : 0), z0 + (z0 ? WALL / 2 : 0), z1 - (z1 < L ? WALL / 2 : 0)];
        rooms.push({ name, rect: inner, y: 0, side, wallX, at });
        // The first two rooms still teach; the rest are what the building is for (looks.js: use)
        if (WORK_ROOMS[look.use] && index > 1) WORK_ROOMS[look.use](kit, { name, rect: inner, windows: [side < 0 ? 'x0' : 'x1'], ceiling: CLASS_HEIGHT });
        else classroom(kit, { name, rect: inner, board: 'z1', ceiling: CLASS_HEIGHT, most: wide ? 120 : 48, tables: index % 3 === 1, windows: [side < 0 ? 'x0' : 'x1'], boardWall: look.boardWall });
        kit.roomSign(index, wallX - side * (WALL / 2), at + 0.85, -side, 0);
      }
    }
  }
  kit.partitions(cells, doors, { y1: CLASS_HEIGHT, thick: WALL, skip: (axis, t) => t < 0.05 || (axis === 'z' ? t > W - 0.05 : t > L - 0.05) });
  // The hallway and the bays: floor, lights, what stands in the lobby
  const ground = (x0, x1, z0, z1) => kit.room(x0, x1, z0, z1, { ceiling: CLASS_HEIGHT, floor: look.floor, color: look.floorColor });
  ground(h0, h1, 0, L);
  for (let z = 1.5; z < L; z += 3) kit.light(mid, z, CLASS_HEIGHT, 0.5, 1.2);
  for (const end of [0, L]) if (!site.doors.some((d) => d.side === (end ? 'z1' : 'z0'))) kit.windowOn(mid, end, 0, end ? -1 : 1, 1.4, 0.8, 2.4, { color: DARK });
  for (const q of bays) {
    const x0 = q.side < 0 ? 0 : h1, x1 = q.side < 0 ? h0 : W, c = (x0 + x1) / 2, out = q.side < 0 ? 0 : W;
    ground(x0, x1, q.z0, q.z1); kit.light(c, (q.z0 + q.z1) / 2, CLASS_HEIGHT, 1.2, 1.2);
    if (!q.lobby || q.z1 - q.z0 < 5 || x1 - x0 < 3) continue;
    // Along the two walls of the lobby: a bench under a notice board, and one under the building's name
    for (const [z, dz, sign, w] of [[q.z0, 1, 'notices', 1.8], [q.z1, -1, 'welcome', 2.8]]) {
      const face = z + dz * (z > 0.05 && z < L - 0.05 ? WALL / 2 : 0);
      if (site.doors.some((d) => { const [dx, dz2] = doorway(site, d); return Math.abs(dz2 - z) < 0.1 && Math.abs(dx - c) < 2.6; })) continue; // a door is there
      b.box('plain', x0 + 0.02, x1 - 0.02, 0.1, CLASS_HEIGHT - 0.05, face, face + dz * 0.012, look.accent);
      b.picture(PICTURES[sign], c, 1.75, face + dz * 0.04, 0, dz, w, w * (sign === 'welcome' ? 0.25 : 0.5));
      b.box('wood', c - 1, c + 1, 0.4, 0.46, face + dz * 0.08, face + dz * 0.52, HONEY); for (const s of [-0.8, 0.8]) b.box('plain', c + s - 0.04, c + s + 0.04, 0, 0.4, face + dz * 0.12, face + dz * 0.48, DARK);
      b.blockBox(c - 1, c + 1, 0, 0.46, Math.min(face, face + dz * 0.52), Math.max(face, face + dz * 0.52));
      for (const s of [-0.6, 0, 0.6]) kit.seat(c + s, face + dz * 0.32, 0, dz, { height: 0.46, room: 'Lobby' });
    }
    b.cylinder('plain', out - (q.side < 0 ? -0.4 : 0.4), q.z0 + 0.5, 0.22, 0, 0.5, DARK).cylinder('carpet', out - (q.side < 0 ? -0.4 : 0.4), q.z0 + 0.5, 0.34, 0.5, 1.5, '#4f7a42', { segments: 7 });
    b.blockBox(out - (q.side < 0 ? 0 : 0.7), out + (q.side < 0 ? 0.7 : 0), 0, 1.5, q.z0 + 0.15, q.z0 + 0.8);
  }
  const start = [main[0] + main[2] * 1.4, main[1] + main[3] * 1.4], lobby = bays.find((q) => q.lobby);
  const turn = [mid, clamp(start[1], 0.8, L - 0.8)];
  return finishPlan({
    id: site.id, name: look.name, place: site, kit, zones: [[0, W, 0, L]], rooms: rooms.map((r) => r.name), spots: siteDoors(site, look.name).map((d) => d.leave),
    layout: { rooms: [{ name: 'Lobby', rect: lobby ? (site.doors[0].side[0] === 'z' ? [0, W, lobby.z0, lobby.z1] : [lobby.side < 0 ? 0 : h1, lobby.side < 0 ? h0 : W, lobby.z0, lobby.z1]) : [h0, h1, 0, L], y: 0 }, ...rooms.map(({ name, rect: r, y }) => ({ name, rect: r, y }))], HALL: [h0, h1, 0, L] },
    routes: [
      ...site.doors.slice(1).map((d, i) => { const [x, z, dx, dz] = doorway(site, d); return { name: `door ${i + 2}`, points: [[x + dx * 1.4, z + dz * 1.4], [mid, clamp(z + dz * 1.4, 0.8, L - 0.8)]], from: 0, to: 0 }; }),
      ...rooms.map((r) => ({ name: `room ${r.name}`, points: [start, turn, [mid, r.at], [r.wallX + r.side * 0.55, r.at], [r.wallX + r.side * 0.55, r.rect[3] - 1.6]], from: 0, to: 0 })),
    ],
  });
}

// ---------- a residence hall ----------
export function buildHall(site, look) {
  const { width: W, length: L } = site, kit = createKit({ levels: [[0, LOBBY_HEIGHT], [FLOOR2, TOP]] }), { b, walk } = kit;
  const [mx, mz, mdx, mdz] = doorway(site, site.doors[0]);
  // The lobby takes the part of the ground floor round the front door; the rest is behind its end walls
  const [l0, l1] = lobbyOf(site), long = l1 - l0, ground = { ...site, doors: doorsOf(site) };
  shell(kit, ground, TOP, look.walls);
  if (l0 > 0) kit.wall(0, W, 0, LOBBY_HEIGHT, l0 - WALL, l0, look.walls); if (l1 < L) kit.wall(0, W, 0, LOBBY_HEIGHT, l1, l1 + WALL, look.walls);
  kit.room(0, W, l0, l1, { ceiling: LOBBY_HEIGHT, floor: look.floor, color: look.floorColor });
  for (let z = l0 + 2; z < l1; z += 3.2) for (let x = 2; x < W; x += 3.4) kit.light(x, z, LOBBY_HEIGHT);
  // Things along the walls. A slot: the middle of 3 m of wall, and the way it faces
  const lift = { x: clamp(W / 2, 2, W - 2), z: mz > (l0 + l1) / 2 && !(l0 === 0 && site.doors[0].side === 'z0') ? l0 : l1 };
  if (site.doors[0].side[0] === 'z') lift.z = site.doors[0].side === 'z0' ? l1 : l0;
  const lz = lift.z === l0 ? 1 : -1, slots = [];
  const clear = (x, z, d) => Math.hypot(x - lift.x, z - lift.z) > d && ground.doors.every((q) => { const [u, w] = doorway(site, q); return Math.hypot(x - u, z - w) > d + 0.4; });
  for (const x of [0, W]) for (let z = l0 + 2; z <= l1 - 2; z += 3.3) if (clear(x, z, 2.7)) slots.push([x, z, x ? -1 : 1, 0]);
  for (const z of [l0, l1]) for (const x of W > 12 ? [2.2, W - 2.2] : [W / 2]) if (clear(x, z, 3.1)) slots.push([x, z, 0, z === l0 ? 1 : -1]);
  // Sofas round a rug, clear of the straight way from the door to the elevator
  const from = [mx + mdx * 1.4, mz + mdz * 1.4], to = [lift.x, lift.z + lz * 0.9], ways = ground.doors.map((q) => { const [x, z, dx, dz] = doorway(site, q); return [x + dx * 1.4, z + dz * 1.4]; });
  for (const cz of long > 14 ? [l0 + 4.2, l1 - 4.2] : [(l0 + l1) / 2]) {
    const apart = (x, z, c) => Math.max(Math.abs(x - c) - 1.7, Math.abs(z - cz) - 1.35), near = (c) => { // how close that way comes to sofas at c
      let d = Infinity; for (let i = 0; i <= 20; i++) { const x = from[0] + ((to[0] - from[0]) * i) / 20, z = from[1] + ((to[1] - from[1]) * i) / 20; d = Math.min(d, apart(x, z, c)); } for (const [x, z] of ways) d = Math.min(d, apart(x, z, c)); return d; };
    const c = [W / 2, 3.1, W - 3.1, 1.75, W - 1.75].find((x) => near(x) > 0.45);
    if (c === undefined) continue;
    if (c < 3 || c > W - 3) for (let i = slots.length - 1; i >= 0; i--) if (Math.hypot(slots[i][0] - c, slots[i][1] - cz) < 3.4) slots.splice(i, 1);
    const put = kit.placer((a, d) => [c + a, cz + d]);
    if (look.rug) put('carpet', -1.7, 1.7, 0, 0.015, -1.3, 1.3, look.rug);
    sofa(put, -1.25, 0, { length: 2, seats: 3, color: look.sofa, facing: 1 }); sofa(put, 1.25, -0.6, { color: look.chair, facing: -1 }); sofa(put, 1.25, 0.6, { color: look.chair, facing: -1 });
    put('wood', -0.35, 0.35, 0.36, 0.42, -0.5, 0.5, look.wood); put('plain', -0.3, 0.3, 0, 0.36, -0.05, 0.05, DARK); put.block(-0.35, 0.35, 0, 0.42, -0.5, 0.5);
    for (const [a, d, f] of [[-1.15, -0.58, 1], [-1.15, 0.58, 1], [1.2, -0.6, -1], [1.2, 0.6, -1]]) kit.seat(c + a, cz + d, f, 0, { room: 'Lobby', via: [[c + f * -0.62, cz + 1.55]] });
  }
  const at = ([x, z, dx, dz]) => kit.placer((a, c) => [x + dx * a - dz * c, z + dz * a + dx * c]); // a: out from the wall, c: along it
  const things = {
    mailboxes: (put) => { put('mail', 0, 0.3, 0.4, 1.9, -1.35, 1.35, '#c9ccd0'); put('plain', 0, 0.32, 0, 0.4, -1.4, 1.4, DARK); put.block(0, 0.32, 0, 1.9, -1.4, 1.4); },
    fireplace: (put) => { put('stone', 0, 0.55, 0, LOBBY_HEIGHT, -1.3, 1.3, '#ffffff'); put('plain', 0.55, 0.57, 0.3, 0.95, -0.7, 0.7, '#19181a'); put('plain', 0.57, 0.6, 0.32, 0.55, -0.5, 0.5, '#ff9a3c', { glow: true }); put('wood', 0.5, 0.75, 1.15, 1.25, -1.2, 1.2, look.wood); put.block(0, 0.75, 0, LOBBY_HEIGHT, -1.3, 1.3); },
    booths: (put) => { for (const s of [-1, 1]) { put('carpet', 0, 1.2, 0, 0.45, s * 1.25 - 0.28, s * 1.25 + 0.28, look.chair); put('carpet', 0, 1.2, 0.45, 1.15, s * 1.5 - 0.06, s * 1.5 + 0.06, look.chair); } put('wood', 0, 1.15, 0.7, 0.75, -0.42, 0.42, look.wood); put('plain', 0.5, 0.6, 0, 0.7, -0.05, 0.05, DARK); put.block(0, 1.2, 0, 1.0, -1.56, 1.56); },
    bookcases: (put) => { put('wood', 0, 0.36, 0, 2.1, -1.4, 1.4, look.wood); for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) put('plain', 0.36, 0.37, 0.15 + r * 0.48, 0.45 + r * 0.48 + (i % 3) * 0.04, -1.3 + i * 0.38, -1.0 + i * 0.38, ['#7c2f2b', '#2f4a63', '#b08a3e', '#3f5a40', '#5c5148'][(i + r * 2) % 5]); put.block(0, 0.37, 0, 2.1, -1.4, 1.4); },
    tv: (put) => { put('plain', 0, 0.08, 1.05, 2.05, -0.9, 0.9, '#121315'); put('wood', 0, 0.45, 0, 0.55, -1.1, 1.1, look.wood); put.block(0, 0.45, 0, 0.55, -1.1, 1.1); },
    'front desk': (put) => { put('wood', 0.9, 1.4, 0, 1.05, -1.4, 1.4, look.wood); put('plain', 0.85, 1.45, 1.05, 1.1, -1.45, 1.45, '#e9e7e0'); put.block(0, 1.45, 0, 1.1, -1.45, 1.45); },
    'bar tables': (put) => { for (const s of [-0.8, 0.8]) { put('plain', 0.35, 0.95, 1.0, 1.05, s - 0.32, s + 0.32, '#eceae4'); put('plain', 0.61, 0.69, 0, 1.0, s - 0.04, s + 0.04, STEEL); } put.block(0.1, 0.95, 0, 1.05, -1.12, 1.12); },
    'pool table': (put) => { put('wood', 0.15, 1.35, 0.5, 0.85, -1.2, 1.2, look.wood); put('carpet', 0.27, 1.23, 0.85, 0.86, -1.08, 1.08, '#2f7a55'); for (const i of [0.3, 1.2]) for (const j of [-1, 1]) put('wood', i - 0.07, i + 0.07, 0, 0.5, j - 0.07, j + 0.07, look.wood); put.block(0, 1.35, 0, 0.86, -1.2, 1.2); },
  };
  look.features.forEach((name) => {
    const slot = slots.shift(); if (!slot || !things[name]) return;
    const put = at(slot); put('plain', 0, 0.012, 0.1, LOBBY_HEIGHT - 0.05, -1.6, 1.6, look.accent); things[name](put);
    const picture = { mailboxes: null, 'front desk': PICTURES.desk, 'bar tables': PICTURES.notices, 'pool table': PICTURES.fightOn }[name];
    if (picture) { const [x, z, dx, dz] = slot; b.picture(picture, x + dx * 0.03, 1.9, z + dz * 0.03, dx, dz, name === 'front desk' ? 2.4 : 1.6, name === 'front desk' ? 0.6 : 0.8); }
  });
  for (const [x, z, dx, dz] of slots) if (dx || (z === 0 || z === L)) kit.windowOn(x, z, dx, dz, 2.4, 0.5, 2.7, { across: 2, up: 1, color: DARK });
  const liftDoor = (x, z, dx, dz, y) => { const put = kit.placer((a, c) => [x + dx * a - dz * c, z + dz * a + dx * c], y); put('plain', 0, 0.03, 0, 2.3, -0.75, 0.75, '#5c5f63'); for (const s of [-1, 1]) put('plain', 0.03, 0.05, 0, 2.15, s * 0.31 - 0.3, s * 0.31 + 0.3, STEEL); put('plain', 0.02, 0.04, 1.05, 1.2, 0.95, 1.05, LAMP, { glow: true }); b.picture(PICTURES.elevator, x + dx * 0.03, y + 2.5, z + dz * 0.03, dx, dz, 0.7, 0.35); };
  liftDoor(lift.x, lift.z, 0, lz, 0);
  b.picture(PICTURES.welcome, lift.x + (lift.x > W / 2 ? -2.4 : 2.4), 2.3, lift.z + lz * 0.03, 0, lz, 2.4, 0.6);

  // ---------- the floor of bedrooms ----------
  const both = W >= 11, hw = 1.8, depth = Math.min(5.2, both ? (W - hw) / 2 - WALL : W - hw - WALL), h0 = both ? W / 2 - hw / 2 : 0.05, h1 = h0 + hw;
  const f0 = both ? h0 - WALL - depth : h0, f1 = h1 + WALL + depth, mid = (h0 + h1) / 2, each = 3.9;
  const count = Math.min(10, Math.floor((L - 3.4) / each)), span = count * each + 3.4, s0 = clamp(lift.z - span / 2, 0, L - span), s1 = s0 + span;
  const before = clamp(Math.round((lift.z - s0 - 1.7) / each), 0, count), c0 = s0 + before * each, c1 = c0 + 3.4; // the elevator's bay, between the rooms
  walk.push({ ring: rect(f0, f1, s0, s1), y: FLOOR2, deck: FLOOR2 - LOBBY_HEIGHT - 0.03 });
  b.box('carpet', f0, f1, FLOOR2 - 0.02, FLOOR2, s0, s1, look.hallCarpet, { sides: false, under: false });
  b.box('plain', f0, f1, TOP, TOP + 0.02, s0, s1, CEILING, { sides: false, top: false, glow: true }); kit.ceilings.push({ ring: rect(f0, f1, s0, s1), height: TOP });
  kit.wall(f0 - WALL, f0, FLOOR2, TOP, s0 - WALL, s1 + WALL, look.walls); kit.wall(f1, f1 + WALL, FLOOR2, TOP, s0 - WALL, s1 + WALL, look.walls);
  kit.wall(f0, f1, FLOOR2, TOP, s0 - WALL, s0, look.walls); kit.wall(f0, f1, FLOOR2, TOP, s1, s1 + WALL, look.walls);
  const rooms = [], sides = both ? [-1, 1] : [1];
  for (const side of sides) for (let i = 0; i < count; i++) {
    const z0 = s0 + i * each + (i >= before ? 3.4 : 0), hall = side < 0 ? h0 - WALL : h1 + WALL;
    rooms.push({ side, z0: z0 + WALL / 2, z1: z0 + each - WALL / 2, hall, door: z0 + WALL / 2 + 0.8, name: String(look.firstRoom + rooms.length), window: side < 0 ? f0 : f1 });
  }
  for (const side of sides) {
    const t = side < 0 ? h0 - WALL : h1;
    kit.wallRun('z', t, t + WALL, FLOOR2, TOP, s0, s1, rooms.filter((r) => r.side === side).map((r) => ({ at: r.door, w: 1, h: 2.1 })), look.walls);
    for (let i = 1; i < count + 1; i++) { const z = s0 + i * each + (i > before ? 3.4 : 0); if (z < s1 - 0.1) kit.wall(side < 0 ? f0 : h1 + WALL, side < 0 ? h0 - WALL : f1, FLOOR2, TOP, z - WALL / 2, z + WALL / 2); }
    if (before) { /* the wall before the elevator's bay is the last room's */ } if (before === 0 || before === count) continue;
    const z = c0; kit.wall(side < 0 ? f0 : h1 + WALL, side < 0 ? h0 - WALL : f1, FLOOR2, TOP, z - WALL / 2, z + WALL / 2); kit.wall(side < 0 ? f0 : h1 + WALL, side < 0 ? h0 - WALL : f1, FLOOR2, TOP, c1 - WALL / 2, c1 + WALL / 2);
  }
  rooms.forEach((r, index) => dormRoom(kit, { ...r, wall: WALL, y: FLOOR2, height: TOP - FLOOR2, index, single: look.singles === 'single' || (look.singles !== 'double' && index % 5 === 3) }));
  const lift2 = (c0 + c1) / 2; liftDoor(h1, lift2, -1, 0, FLOOR2);
  if (both) { kit.shutDoor(h0, lift2 - 0.7, 1, 0, { y: FLOOR2, sign: PICTURES.restroom }); kit.shutDoor(h0, lift2 + 0.7, 1, 0, { y: FLOOR2, sign: PICTURES.stairs }); }
  for (let z = s0 + 1.5; z < s1; z += 3) kit.light(mid, z, TOP, 0.4, 1);
  for (const [z, d] of [[s0, 1], [s1, -1]]) kit.windowOn(mid, z, 0, d, 1.2, FLOOR2 + 0.8, FLOOR2 + 2.3, { color: DARK });

  const frame = createFrame(site), leave = siteDoors(ground, look.name).map((d) => d.leave), below = frame.spot(lift.x, lift.z + lz * 0.9, 0, 0, lz), above = frame.spot(mid, lift2, FLOOR2, 0, 1);
  const start = [mx + mdx * 1.4, mz + mdz * 1.4];
  return finishPlan({
    id: site.id, name: look.name, place: site, kit, zones: [[0, W, 0, L]], rooms: rooms.map((r) => r.name),
    spots: [...leave, { at: below, radius: 1.3, say: 'Take the elevator to floor 2', to: above }, { at: above, radius: 1.1, say: 'Take the elevator to the lobby', to: below }],
    layout: { rooms: [{ name: 'Lobby', rect: [0, W, l0, l1], y: 0 }, ...rooms.map((r) => ({ name: r.name, rect: [Math.min(r.hall, r.window), Math.max(r.hall, r.window), r.z0, r.z1], y: FLOOR2 }))], HALL: [h0, h1, s0, s1] },
    routes: [
      { name: 'front door to the elevator', points: [start, [lift.x, lift.z + lz * 0.9]], from: 0, to: 0, around: true },
      { name: 'the length of the hall', points: [[mid, s0 + 0.6], [mid, s1 - 0.6]], from: FLOOR2, to: FLOOR2 },
      ...rooms.map((r) => { const c = (r.z0 + r.z1) / 2, x = (a) => r.hall + r.side * a; return { name: `room ${r.name}`, points: [[mid, r.door], [x(1.05), r.door], [x(1.15), c], [x(Math.min(2, depth - 3)), c]], from: FLOOR2, to: FLOOR2 }; }),
    ],
  });
}
