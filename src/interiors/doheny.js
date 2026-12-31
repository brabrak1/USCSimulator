// Inside Doheny Memorial Library (usc/DML), the main floor: the entry stair,
// the lobby, the stone halls, the great reading room, the Treasure Room and
// the Hall of Honor.
//
// What it is based on:
//   * The walls, openings and stairs follow USC's floor plan of this floor.
//   * The look is from photographs: the reading room (coffered ceiling, drum
//     lamps, bookcases, checkerboard floor, tall windows), its great wooden
//     arch, the stone halls, the lobby's stained glass and lanterns, the
//     painted arch over the Treasure Room's door, the mural and the bust.
// What is made up: how high the lobby is, which of its walls hold the stained
// glass, how many lanterns hang there; the circulation desk and what is behind
// it; how far the entry stair climbs (worked out from the windows outside);
// the number of reading tables (fitted to the room) and the spacing of its
// bays (from the outside); which end of the Treasure Room has the bust, and
// its cases; all that is in the Hall of Honor but its walls; the hall
// lanterns, most benches and the stair rails. The people in the paintings are
// plain shapes. The stairs down are roped off: the floor below is not built.
//
// All numbers are the building's own meters: x from the front doors (-) to the
// back (+), z from north (-) to south (+), y = 0 the main floor. The front
// doors open onto a landing below it.
import { createKit, finishPlan, insideDoors, outsideDoors, rect, DARK, LIGHT } from './kit.js';
import { createDining } from './dining.js';
import { PICTURES } from './textures.js';

const PLACE = { x: 157, z: 45, angle: -0.4849 }, NAME = 'Doheny Library';

const RISE = 1.55, STEPS = 11; // the entry stair, from the landing up to the main floor
const TERRACE = 1.8; // the ground outside the front doors, as landmarks/doheny.js has it
const HALL = 4.4, LOBBY = 10, READING = 9; // ceilings
const STAIR = { foot: -18.35, top: -14.1, z0: -3.2, z1: 1.0 }; // the middle flight, going up
const NORTH = -6.6, SOUTH = 4.4; // the lobby's and the entry's side walls
const ROOM = { x0: -0.95, x1: 39, z0: 9.85, z1: 24.95, axis: 17.4 }; // the reading room
const ARCH = { z0: 14.65, z1: 19.25, foot: 3.2, crown: 3.75 }; // the wooden arch into it
const BAYS = [2.9, 7.9, 12.9, 17.9, 22.9, 27.9, 32.9]; // middles of its window bays
const TREASURE = { x0: -16, x1: -1.25, z0: 19.65, z1: 24.6, door: -8.6, panel: 2.9, low: 3.4 };
const HONOR = { x0: -11.3, x1: 0.4, z0: -16.2, z1: -6.75 };
const CASE = 0.4; // depth of a bookcase

// Walls are drawn a little darker than their color (builder.js), so these are a little lighter than the photographs
const STONE = '#d2c3a8', TRAVERTINE = '#d8c7a8', BLACK = '#1e1b19', CREAM = '#e6d7b4', PALE_BLUE = '#b4c4cc';
const PLASTER = '#f6ecc9', RECESS = '#cdbe9a', OAK = '#b26d34', TABLE = '#b97a45', CHAIR = '#9a5a2c', ARCH_WOOD = '#6b3a20';
const SQUARE_PALE = '#d8c7a8', SQUARE_DARK = '#7a3328', FRIEZE = '#6e5138', BEAM = '#d4bd93', COFFER = '#7a5230', BLUE = '#2c4668', GOLD = '#b08a45';
const BRONZE = '#3a2c20', DRUM = '#fff6e0', AMBER = '#ffd98a', TIMBER = '#2e2018', BENCH = '#2a1a12', PANELING = '#4a2a1c', BROWN = '#7a5a3e', ROPE = '#8a1f24';
const BOOKS = ['#7b2d2a', '#39536b', '#59683f', '#8c6d3b', '#a33b30', '#2f3f59', '#c9b48a', '#5a3a2a', '#3d5a52', '#b0762f'];

const FRONT = [-2.0, -0.2].map((z) => ({ x: -23.2, z, in: [1, 0], out: 1, inside: 1.3 })); // two leaves of one pair
// The terrace is higher than the landing inside, so each door has two heights
export const DOHENY_DOORS = outsideDoors(PLACE, NAME, FRONT.map((d) => ({ ...d, y: TERRACE }))).map((d) => ({ ...d, to: { ...d.to, y: -RISE } }));

const WORDS = ['BOOKSTACKS', 'FACULTY', 'EAST ASIAN', 'TREASURES', 'HONOR'];

export function buildDoheny() {
  const kit = createKit({ levels: [] }), d = createDining(kit), { b, shutDoor } = kit;

  // ---------- drawing ----------
  // A flat face, turned to look toward `toward`; tile is laid at twice its size, for big blocks of stone
  function skin(material, points, toward, color, shade = 1) {
    const s = { tile: 4.8, wood: 1.6 }[material] ?? 1, [ax, ay] = toward.map(Math.abs), n = [0, 0, 0];
    points.forEach((p, i) => { const q = points[(i + 1) % points.length]; for (let k = 0; k < 3; k++) n[k] += p[(k + 1) % 3] * q[(k + 2) % 3] - p[(k + 2) % 3] * q[(k + 1) % 3]; });
    const list = n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] < 0 ? [...points].reverse() : points;
    b.quad(material, list, list.map(([x, y, z]) => (ay > 0.5 ? [x / s, z / s] : ax > 0.5 ? [z / s, y / s] : [x / s, y / s])), color, shade);
  }
  // A piece of stone wall
  function stone(x0, x1, y0, y1, z0, z1, { color = STONE, solid = true } = {}) {
    for (const [x, n] of [[x0, -1], [x1, 1]]) skin('tile', [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [n, 0, 0], color, 0.92);
    for (const [z, n] of [[z0, -1], [z1, 1]]) skin('tile', [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, n], color, 0.85);
    for (const [y, n] of [[y0, -1], [y1, 1]]) skin('tile', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, n, 0], color, n < 0 ? 0.72 : 1);
    if (solid) b.blockBox(x0, x1, y0, y1, z0, z1);
  }
  const floor = (x0, x1, z0, z1, y = 0, color = TRAVERTINE) => skin('tile', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], color);
  const flat = (x0, x1, z0, z1, y, color) => b.box('plain', x0, x1, y - 0.01, y, z0, z1, color, { sides: false, under: false }); // laid on a floor
  function ceiling(x0, x1, z0, z1, y, color) { b.box('plain', x0, x1, y, y + 0.02, z0, z1, color, { sides: false, top: false, glow: true }); kit.ceilings.push({ ring: rect(x0, x1, z0, z1), height: y }); }
  // Shapes on a wall. w: its face, { nx, nz, t }: the way it looks, and its x (or z); points: [[along, y], ...]
  const face = (nx, nz, t) => ({ nx, nz, t });
  const shape = (w, points, out, color, { material = 'plain', shade = 1 } = {}) => skin(material, points.map(([a, y]) => (w.nx ? [w.t + w.nx * out, y, a] : [a, y, w.t + w.nz * out])), [w.nx, 0, w.nz], color, shade);
  const panel = (w, a0, a1, y0, y1, out, color, options) => shape(w, [[a0, y0], [a1, y0], [a1, y1], [a0, y1]], out, color, options);
  const disc = (w, a, y, r, out, color, n = 12) => shape(w, Array.from({ length: n }, (_, i) => [a + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)]), out, color);
  const low = (a, half, y, rise, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - (2 * i) / n; return [a + u * half, y + rise * (1 - u * u)]; }); // a flat arch
  const round = (a, wide, y0, y1) => [[a - wide / 2, y0], [a + wide / 2, y0], ...Array.from({ length: 11 }, (_, i) => [a + (wide / 2) * Math.cos((i * Math.PI) / 10), y1 - wide / 2 + (wide / 2) * Math.sin((i * Math.PI) / 10)])];
  // A box standing out from a wall face, from out0 to out1
  const slab = (w, material, a0, a1, y0, y1, out0, out1, color, options) => (w.nx ? b.box(material, w.t + w.nx * out0, w.t + w.nx * out1, y0, y1, a0, a1, color, options) : b.box(material, a0, a1, y0, y1, w.t + w.nz * out0, w.t + w.nz * out1, color, options));

  // The wall over a flat-arched opening. axis: the way the wall runs; t0, t1: its faces
  const bow = (from, to, foot, crown) => (a) => foot + (crown - foot) * (1 - ((2 * a - from - to) / (to - from)) ** 2);
  function archHead(axis, t0, t1, from, to, foot, crown, top, { material = 'tile', color = STONE } = {}) {
    const n = 12, h = bow(from, to, foot, crown), p = (t, y, a) => (axis === 'x' ? [a, y, t] : [t, y, a]);
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n, c = from + ((to - from) * (i + 1)) / n;
      for (const [t, s] of [[t0, -1], [t1, 1]]) skin(material, [p(t, h(a), a), p(t, h(c), c), p(t, top, c), p(t, top, a)], axis === 'x' ? [0, 0, s] : [s, 0, 0], color, axis === 'x' ? 0.85 : 0.92);
      skin(material, [p(t0, h(a), a), p(t1, h(a), a), p(t1, h(c), c), p(t0, h(c), c)], [0, -1, 0], color, 0.74);
    }
    if (axis === 'x') b.blockBox(from, to, foot, top, t0, t1); else b.blockBox(t0, t1, foot, top, from, to);
  }

  // ---------- things that come more than once ----------
  // A lantern of three lit tiers, its point at y, hung from `top`. As drawn: 1.1 m across, 2.3 m tall
  function lantern(x, z, y, top, wide = 1, tall = 1) {
    const at = (h) => y + h * tall;
    for (const [r, h0, h1, glass] of [[0.12, 0, 0.15], [0.27, 0.15, 0.36, 1], [0.38, 0.36, 0.44], [0.36, 0.44, 0.8, 1], [0.55, 0.8, 0.93], [0.52, 0.93, 1.74, 1], [0.55, 1.74, 1.86], [0.33, 1.86, 2.1, 1], [0.36, 2.1, 2.3]])
      b.cylinder('plain', x, z, r * wide, at(h0), at(h1), glass ? AMBER : BRONZE, { segments: 8, glow: !!glass });
    for (let i = 0; i < 8; i++) { const u = x + 0.53 * wide * Math.cos((i * Math.PI) / 4), v = z + 0.53 * wide * Math.sin((i * Math.PI) / 4); b.box('plain', u - 0.02, u + 0.02, at(0.93), at(1.74), v - 0.02, v + 0.02, BRONZE, { top: false, under: false }); }
    b.box('plain', x - 0.015, x + 0.015, at(2.3), top, z - 0.015, z + 0.015, BRONZE, { top: false, under: false });
  }
  const smallLantern = (x, z, y = 3) => lantern(x, z, y, HALL, 0.55, 0.44);
  // A dark wood bench
  function bench(x0, x1, z0, z1) {
    b.box('wood', x0, x1, 0.38, 0.46, z0, z1, BENCH);
    const long = x1 - x0 > z1 - z0;
    for (const s of [0.1, 0.5, 0.9]) { const x = long ? x0 + (x1 - x0) * s : (x0 + x1) / 2, z = long ? (z0 + z1) / 2 : z0 + (z1 - z0) * s, [w, l] = long ? [0.05, 0.19] : [0.19, 0.05]; b.box('wood', x - w, x + w, 0, 0.38, z - l, z + l, BENCH, { top: false, under: false }); }
    b.blockBox(x0, x1, 0, 0.46, z0, z1);
  }
  // A bookcase along a wall face, from one place to another: posts every meter or so, five shelves of books (seen from the front only)
  let turn = 7; const chance = () => ((turn = (turn * 16807) % 2147483647) / 2147483647);
  function bookcase(w, from, to) {
    panel(w, from, to, 0, 2.3, 0.1, '#3a2415');
    slab(w, 'wood', from, to, 0, 0.15, 0, CASE - 0.01, OAK, { under: false });
    slab(w, 'wood', from, to, 2.27, 2.4, 0, CASE + 0.03, OAK);
    for (let i = 1; i < 5; i++) slab(w, 'wood', from, to, 0.12 + i * 0.43, 0.15 + i * 0.43, 0.1, CASE - 0.03, OAK);
    const n = Math.max(1, Math.round(to - from)), wide = (to - from) / n;
    for (let i = 0; i <= n; i++) { const a = Math.min(to - 0.1, Math.max(from, from + i * wide - 0.05)); slab(w, 'wood', a, a + 0.1, 0.15, 2.27, 0.1, CASE, OAK, { top: false, under: false }); }
    for (let i = 0; i < n; i++) for (let shelf = 0; shelf < 5; shelf++) {
      const y = 0.15 + shelf * 0.43;
      let a = from + i * wide + 0.07; const end = from + (i + 1) * wide - 0.07, tint = Math.floor(chance() * BOOKS.length);
      while (a < end - 0.05) {
        const to = Math.min(end, a + 0.08 + chance() * 0.2);
        if (chance() > 0.12) panel(w, a, to, y, y + 0.24 + chance() * 0.09, CASE - 0.1, BOOKS[chance() < 0.5 ? tint : Math.floor(chance() * BOOKS.length)], { shade: 0.92 });
        a = to + 0.006;
      }
    }
    if (w.nx) b.blockBox(w.t, w.t + w.nx * CASE, 0, 2.8, from, to); else b.blockBox(from, to, 0, 2.8, w.t, w.t + w.nz * CASE);
  }
  // Double doors that stay shut
  function shutPair(x, z, nx, nz, h, word) {
    shutDoor(x, z, nx, nz, { w: 1.6, h, color: '#6b4326' });
    slab(face(nx, nz, nx ? x : z), 'plain', (nx ? z : x) - 0.01, (nx ? z : x) + 0.01, 0, h, 0.03, 0.045, BLACK);
    d.sign(x, h + 0.35, z, nx, nz, word, 0.9);
  }
  const monitor = (x, z, y, alongX) => { const [u, v] = alongX ? [0.25, 0.02] : [0.02, 0.25]; b.box('plain', x - u, x + u, y + 0.12, y + 0.45, z - v, z + v, '#1f2226').box('plain', x - 0.05, x + 0.05, y, y + 0.12, z - 0.05, z + 0.05, DARK); };

  // ---------- the front doors and the stair ----------
  const cutRing = rect(-23.5, STAIR.top, NORTH, SOUTH);
  kit.walk.push({ ring: cutRing, ramp: { from: { x: STAIR.top, z: 0 }, to: { x: STAIR.foot, z: 0 }, y0: 0, y1: -RISE }, cut: true });
  floor(-23.2, -21.2, -2.9, 0.65, -RISE); floor(-21.2, STAIR.foot, NORTH, SOUTH, -RISE);
  ceiling(-23.2, -21.45, -2.9, 0.65, 3.2 - RISE, CREAM); ceiling(-21.2, STAIR.top - 0.15, NORTH, SOUTH, HALL, CREAM);
  stone(-23.4, -23.2, -RISE, 3.2 - RISE, -3.1, 0.85); stone(-23.2, -21.45, -RISE, 3.2 - RISE, -3.1, -2.9); stone(-23.2, -21.45, -RISE, 3.2 - RISE, 0.65, 0.85);
  stone(-21.45, -21.2, -RISE, HALL, -6.8, -2.5); stone(-21.45, -21.2, -RISE, HALL, 0.3, 4.6); stone(-21.45, -21.2, 2.7 - RISE, HALL, -2.5, 0.3);
  stone(-21.45, STAIR.top, -3.6, HALL, -6.8, NORTH); stone(-21.45, STAIR.top, -3.6, HALL, SOUTH, 4.6);
  { // the bronze doors
    const w = face(1, 0, -23.2);
    panel(w, -2.74, 0.56, -RISE, 2.6 - RISE, 0.02, '#4a3a28');
    for (const at of [-1.92, -0.26]) for (let i = -1; i <= 1; i++) for (let j = 0; j < 6; j++) { const a = at + i * 0.52, y = 0.24 - RISE + j * 0.425; panel(w, a - 0.21, a + 0.21, y - 0.17, y + 0.17, 0.03, '#33271a'); panel(w, a - 0.14, a + 0.14, y - 0.11, y + 0.11, 0.04, '#6a5438'); }
    slab(w, 'plain', -1.1, -1.08, -RISE, 2.6 - RISE, 0.02, 0.045, BLACK);
    for (const a of [-1.24, -0.94]) slab(w, 'plain', a - 0.02, a + 0.02, 0.9 - RISE, 1.3 - RISE, 0.04, 0.1, GOLD);
    b.picture(PICTURES.exit, -23.17, 2.85 - RISE, -1.09, 1, 0, 0.5, 0.25);
  }
  const run = (STAIR.top - STAIR.foot) / STEPS;
  for (let i = 0; i < STEPS; i++) b.box('plain', STAIR.foot + i * run, STAIR.foot + (i + 1) * run, -RISE - 0.05, -RISE + ((i + 1) * RISE) / STEPS, STAIR.z0, STAIR.z1, i % 2 ? '#cdbc9e' : '#d6c6a9', { under: false });
  for (const s of [-1, 1]) {
    // The flight's side wall, 1 m above its steps, and the way down beyond it: dark, roped off, blocked
    const inner = s < 0 ? STAIR.z0 : STAIR.z1, outer = inner + s * 0.15, wall = s < 0 ? NORTH : SOUTH, [z0, z1] = [Math.min(outer, wall), Math.max(outer, wall)];
    const top = (x) => 1 - RISE + (RISE * (x - STAIR.foot)) / (STAIR.top - STAIR.foot), { foot: x0, top: x1 } = STAIR;
    for (const [z, n] of [[inner, -s], [outer, s]]) skin('tile', [[x0, -3.6, z], [x1, -3.6, z], [x1, top(x1), z], [x0, top(x0), z]], [0, 0, n], STONE, 0.85);
    skin('tile', [[x0, top(x0), inner], [x1, top(x1), inner], [x1, top(x1), outer], [x0, top(x0), outer]], [0, 1, 0], STONE);
    skin('tile', [[x0, -RISE, inner], [x0, -RISE, outer], [x0, top(x0), outer], [x0, top(x0), inner]], [-1, 0, 0], STONE, 0.92);
    d.beam([x0, top(x0) - 0.1, inner - s * 0.07], [x1, top(x1) - 0.1, inner - s * 0.07], 0.05, 0.05, '#7a5c30');
    skin('tile', [[x0, -RISE - 0.16, z0], [x0, -RISE - 0.16, z1], [x0, -RISE, z1], [x0, -RISE, z0]], [1, 0, 0], STONE, 0.8); // under the landing's edge
    for (let i = 0; i < 12; i++) b.box('plain', x0 + (i * (x1 - x0)) / 12, x0 + ((i + 1) * (x1 - x0)) / 12, -3.6, -RISE - (i + 1) * 0.15, z0, z1, i % 2 ? '#8f826c' : '#998b74', { under: false });
    stone(x1, x1 + 0.15, -3.6, 0, z0, z1, { color: '#8d806a', solid: false });
    shape(face(-1, 0, x1), low((z0 + z1) / 2, 1.2, -1.2, 0.5).concat([[(z0 + z1) / 2 - 1.2, -3.35], [(z0 + z1) / 2 + 1.2, -3.35]]), 0.02, '#17120e');
    stone(x1, x1 + 0.15, 0, 0.95, Math.min(inner, wall), Math.max(inner, wall), { solid: false }); b.box('plain', x1 - 0.04, x1 + 0.19, 0.95, 1.05, Math.min(inner, wall), Math.max(inner, wall), CREAM); // the balustrade
    b.blockBox(x0 - 0.25, x1 + 0.15, -3.6, 2.8, Math.min(inner, wall), Math.max(inner, wall));
    const rope = [z0 + 0.15, z1 - 0.15];
    for (const z of rope) b.cylinder('plain', x0 - 0.12, z, 0.13, -RISE, -RISE + 0.03, GOLD, { segments: 10, under: false }).cylinder('plain', x0 - 0.12, z, 0.03, -RISE + 0.03, -RISE + 0.98, GOLD, { segments: 8 });
    const line = Array.from({ length: 7 }, (_, i) => { const u = i / 3 - 1; return [x0 - 0.12, -RISE + 0.72 + 0.18 * u * u, rope[0] + ((rope[1] - rope[0]) * i) / 6]; });
    line.slice(1).forEach((p, i) => d.beam(line[i], p, 0.045, 0.045, ROPE));
  }
  for (const z of [-4.6, 2.4]) smallLantern(-19.8, z, 1.6);

  // ---------- the lobby ----------
  floor(STAIR.top, -2.9, NORTH - 0.15, SOUTH + 0.15);
  const line = (x0, x1, z0, z1) => flat(x0, x1, z0, z1, 0.005, BLACK);
  const border = (x0, x1, z0, z1) => { line(x0, x1, z0, z0 + 0.12); line(x0, x1, z1 - 0.12, z1); line(x0, x0 + 0.12, z0 + 0.12, z1 - 0.12); line(x1 - 0.12, x1, z0 + 0.12, z1 - 0.12); };
  border(-13.3, -4.05, NORTH + 0.45, SOUTH - 0.45);
  stone(STAIR.top - 0.15, STAIR.top, HALL, LOBBY, NORTH, SOUTH, { solid: false });
  for (const [z0, z1, x0, x1] of [[NORTH - 0.15, NORTH, -10.8, -6], [SOUTH, SOUTH + 0.15, -11.7, -6]]) {
    stone(STAIR.top, x0, 0, LOBBY, z0, z1); stone(x1, -2.9, 0, LOBBY, z0, z1);
    archHead('x', z0, z1, x0, x1, 3.3, 3.9, LOBBY);
  }
  stone(-3.05, -2.9, 0, LOBBY, NORTH, -3.7); stone(-3.05, -2.9, 0, LOBBY, 1.5, SOUTH); stone(-3.05, -2.9, 3.2, LOBBY, -3.7, 1.5);
  // Stained glass: medallions of red, blue and gold laid on leaded panes
  for (const w of [face(0, 1, NORTH), face(0, -1, SOUTH)]) {
    slab(w, 'plain', -11.3, -6.3, 5, 5.2, 0, 0.16, STONE);
    [-10.5, -8.8, -7.1].forEach((x, i) => {
      d.archWindow(x, w.t, 0, w.nz, 1.15, 5.2, 8.8, { material: 'glass', across: 1, up: 0, frame: '#5d5547' });
      const [one, two] = i % 2 ? ['#24407c', '#a3232b'] : ['#a3232b', '#24407c'];
      for (const [y, r, c, e] of [[7.9, 0.36, one, two], [6, 0.42, two, one]]) { disc(w, x, y, r, 0.05, '#1d2a4a'); disc(w, x, y, r - 0.04, 0.056, '#d9a23a'); disc(w, x, y, r - 0.1, 0.062, c); disc(w, x, y, r * 0.4, 0.068, e, 6); }
      for (const [r, c, out] of [[0.42, '#1f3550', 0.05], [0.34, '#d9a23a', 0.056], [0.28, two, 0.062]]) shape(w, [[x, 7 - r], [x + r, 7], [x, 7 + r], [x - r, 7]], out, c);
      disc(w, x, 7, 0.12, 0.068, '#efe3bd', 6);
    });
    for (const x of [-9.65, -7.95]) b.cylinder('plain', x, w.t + w.nz * 0.05, 0.12, 5.2, 8.35, '#6e5a4a', { segments: 8 }).box('plain', x - 0.18, x + 0.18, 8.2, 8.4, w.t, w.t + w.nz * 0.2, STONE);
  }
  ceiling(STAIR.top, -2.9, NORTH, SOUTH, LOBBY, TIMBER);
  for (const x of [-12.3, -10.5, -8.6, -6.7, -4.9]) { b.box('wood', x - 0.175, x + 0.175, LOBBY - 0.4, LOBBY, NORTH, SOUTH, '#4a3324'); b.box('plain', x - 0.08, x + 0.08, LOBBY - 0.41, LOBBY - 0.4, NORTH, SOUTH, '#8a2a22', { sides: false, top: false, glow: true }); b.box('plain', x - 0.03, x + 0.03, LOBBY - 0.42, LOBBY - 0.41, NORTH, SOUTH, GOLD, { sides: false, top: false, glow: true }); }
  for (const x of [-11.6, -6]) for (const z of [-3.9, 1.7]) lantern(x, z, 4.2, LOBBY);
  for (const z of [-5.2, 3]) {
    bench(-13.95, -13.4, z - 1.1, z + 1.1);
    for (const s of [-0.7, 0, 0.7]) kit.seat(-13.62, z + s, 1, 0, { height: 0.46, room: 'Lobby', via: [[-12.9, z + s]] });
  }
  // The circulation desk, and the lit shelves behind it
  b.box('wood', -3.55, -2.9, 0, 1.04, -3.7, 1.5, OAK, { top: false, under: false }).box('wood', -3.62, -2.85, 1.04, 1.1, -3.7, 1.5, '#7b4526').blockBox(-3.62, -2.85, 0, 3.2, -3.7, 1.5);
  for (let i = 0; i < 6; i++) panel(face(-1, 0, -3.55), -3.6 + i * 0.86, -2.9 + i * 0.86, 0.15, 0.92, 0.01, '#94562a', { material: 'wood' });
  for (const z of [-2.4, 0.2]) monitor(-3.15, z, 1.1, false);
  floor(-2.9, 0.4, -5.4, 2.3); ceiling(-2.9, 0.4, -5.4, 2.3, 3.4, CREAM);
  b.box('plain', 0.4, 0.55, 0, 3.4, -5.5, 2.4, CREAM, { solid: true }).box('plain', -2.9, 0.4, 0, 3.4, -5.5, -5.4, CREAM, { solid: true }).box('plain', -2.9, 0.4, 0, 3.4, 2.3, 2.4, CREAM, { solid: true });
  bookcase(face(-1, 0, 0.4), -5.4, 2.3);
  for (const z of [-3.2, 0.1]) kit.light(-1.4, z, 3.4, 0.4, 1.6);
  shutDoor(-3.05, 3.3, -1, 0, { w: 1.1, color: '#6b4326' }); d.sign(-3.05, 2.5, 3.3, -1, 0, 0, 0.9);

  // ---------- the stone halls ----------
  floor(-11.7, -6, SOUTH + 0.15, 19.5); floor(-6, -1.1, 14.4, 19.5); floor(-16, -11.7, 15.1, 19.5);
  for (const p of [[-11.25, -11.13, 5, 15.67], [-6.57, -6.45, 5, 14.97], [-6.57, -1.55, 14.85, 14.97], [-15.55, -1.55, 18.93, 19.05], [-15.55, -11.13, 15.55, 15.67], [-15.55, -15.43, 15.67, 18.93], [-1.67, -1.55, 14.97, 18.93], [-11.13, -6.57, 5, 5.12]]) line(...p);
  ceiling(-11.7, -6, SOUTH + 0.15, 19.5, HALL, CREAM); ceiling(-6, -1.1, 14.4, 19.5, HALL, CREAM); ceiling(-16, -11.7, 15.1, 19.5, HALL, CREAM);
  const inset = (x0, x1, z0, z1) => { b.box('plain', x0 - 0.08, x1 + 0.08, HALL - 0.012, HALL, z0 - 0.08, z1 + 0.08, GOLD, { sides: false, top: false, glow: true }).box('plain', x0, x1, HALL - 0.02, HALL, z0, z1, PALE_BLUE, { sides: false, top: false, glow: true }); };
  for (let i = 0; i < 6; i++) for (const x of [-11.1, -8.65]) inset(x, x + 2.05, 5.2 + i * 2.35, 7.1 + i * 2.35);
  for (const x of [-5.7, -3.6]) for (const z of [15, 17.15]) inset(x, x + 1.8, z, z + 1.8);
  for (const x of [-15.4, -13.5]) for (const z of [15.7, 17.45]) inset(x, x + 1.6, z, z + 1.5);
  stone(-11.9, -11.7, 0, HALL, SOUTH + 0.15, 15.1); stone(-6, -5.8, 0, HALL, SOUTH + 0.15, 14.4);
  stone(-6, -1.1, 0, HALL, 14.2, 14.4); stone(-16.2, -11.7, 0, HALL, 14.9, 15.1); stone(-16.2, -16, 0, HALL, 14.9, 19.5);
  stone(-16.2, TREASURE.door - 0.95, 0, HALL, 19.5, 19.65); stone(TREASURE.door + 0.95, -1.1, 0, HALL, 19.5, 19.65); stone(TREASURE.door - 0.95, TREASURE.door + 0.95, 2.4, HALL, 19.5, 19.65);
  // The carved cornice, in two steps
  const cornice = (w, a0, a1) => { slab(w, 'plain', a0, a1, HALL - 0.18, HALL, 0, 0.35, CREAM); slab(w, 'plain', a0, a1, HALL - 0.34, HALL - 0.18, 0, 0.18, '#d8c59c'); };
  for (const [w, a0, a1] of [[face(0, 1, SOUTH + 0.15), -11.7, -6], [face(1, 0, -11.7), SOUTH + 0.15, 15.1], [face(-1, 0, -6), SOUTH + 0.15, 14.4], [face(0, 1, 14.4), -6, -1.1], [face(0, 1, 15.1), -16, -11.7], [face(1, 0, -16), 15.1, 19.5], [face(0, -1, 19.5), -16, -1.1], [face(-1, 0, -1.1), 14.4, 19.5]]) cornice(w, a0, a1);
  bench(-6.45, -6, 6.2, 9.2); bench(-6.45, -6, 10.2, 13.2); bench(-11.7, -11.25, 8.2, 11.2); bench(-5.6, -2.6, 14.4, 14.85); bench(-5.6, -2.6, 19.05, 19.5);
  for (const [x, z] of [[-8.85, 7.5], [-8.85, 12.2], [-8.85, 17], [-3.2, 16.95]]) smallLantern(x, z);
  for (const w of [face(0, 1, 14.4), face(0, -1, 19.5)]) slab(w, 'plain', -2.08, -1.92, 2.8, 3.3, 0, 0.12, LIGHT, { glow: true });
  panel(face(0, 1, 14.4), -2.13, -1.67, 1.28, 1.92, 0.015, '#241c14'); panel(face(0, 1, 14.4), -2.1, -1.7, 1.32, 1.88, 0.025, '#6a5438');
  for (let i = 0; i < 5; i++) panel(face(0, 1, 14.4), -2.05, -1.75, 1.76 - i * 0.09, 1.78 - i * 0.09, 0.032, GOLD);
  shutPair(-16, 16.7, 1, 0, 2.4, 1);
  { // the painted arch over the Treasure Room's door
    const w = face(0, -1, 19.5), a = TREASURE.door;
    for (const s of [-1, 1]) slab(w, 'wood', a + s * 0.93, a + s * 1.07, 0, 2.4, -0.15, 0.03, ARCH_WOOD);
    shape(w, low(a, 1.5, 2.5, 1.2), 0.02, '#b8a88c'); shape(w, low(a, 1.2, 2.6, 0.8), 0.03, '#d9b25a');
    for (const s of [-1, 1]) { // someone crouching, looking in
      const at = (points, color, out) => shape(w, points.map(([u, y]) => [a + s * u, 2.6 + y]), out, color);
      at([[0.85, 0.02], [0.34, 0.02], [0.42, 0.2], [0.78, 0.24]], '#8a3f22', 0.036); at([[0.78, 0.18], [0.45, 0.16], [0.4, 0.42], [0.6, 0.46]], '#d9743a', 0.04);
      at([[0.45, 0.32], [0.2, 0.26], [0.2, 0.31], [0.44, 0.4]], '#d9743a', 0.044); disc(w, a + s * 0.45, 3.12, 0.075, 0.046, '#16303a', 8);
    }
    shape(w, [[a - 0.03, 2.62], [a + 0.03, 2.62], [a + 0.05, 3], [a - 0.05, 3]], 0.036, '#16303a'); shape(w, [[a - 0.08, 3], [a + 0.08, 3], [a, 3.3]], 0.04, '#e8602c');
    shape(w, [[a - 0.22, 2.8], [a, 2.75], [a + 0.22, 2.8], [a + 0.22, 2.93], [a, 2.88], [a - 0.22, 2.93]], 0.044, '#f4ead0');
    d.sign(a + 1.75, 1.75, 19.5, 0, -1, 3, 0.8);
  }

  // ---------- the wooden arch into the reading room ----------
  archHead('z', -1.1, -1.03, ARCH.z0, ARCH.z1, ARCH.foot, ARCH.crown, HALL);
  archHead('z', -1.03, ROOM.x0, ARCH.z0, ARCH.z1, ARCH.foot, ARCH.crown, READING, { material: 'plain', color: PLASTER });
  {
    const h = bow(ARCH.z0, ARCH.z1, ARCH.foot, ARCH.crown), n = 12, at = (i) => { const z = ARCH.z0 - 0.12 + ((ARCH.z1 - ARCH.z0 + 0.24) * i) / n; return [-1.02, h(Math.max(ARCH.z0, Math.min(ARCH.z1, z))) + 0.11, z]; };
    for (let i = 0; i < n; i++) d.beam(at(i), at(i + 1), 0.34, 0.25, ARCH_WOOD, 'wood');
    for (const [z0, z1, leaf, s] of [[14.4, ARCH.z0, 14.6, 1], [ARCH.z1, 19.5, 19.3, -1]]) {
      b.box('wood', -1.19, -0.85, 0, ARCH.foot + 0.1, z0, z1, ARCH_WOOD, { solid: true });
      b.box('wood', -0.85, 0, 0, 3.1, leaf - 0.035, leaf + 0.035, '#5a3320', { solid: true }); // a door leaf, folded back
      for (const [y0, y1] of [[0.15, 0.95], [1.1, 2.1], [2.25, 2.95]]) panel(face(0, s, leaf + s * 0.035), -0.72, -0.1, y0, y1, 0.012, '#7a4a2c', { material: 'wood' });
    }
  }

  // ---------- the reading room ----------
  const plaster = (x0, x1, z0, z1) => b.box('plain', x0, x1, 0, READING, z0, z1, PLASTER, { solid: true, top: false, under: false });
  plaster(-1.1, ROOM.x1 + 0.25, 9.65, ROOM.z0); plaster(-1.1, ROOM.x1 + 0.25, ROOM.z1, 25.15); plaster(ROOM.x1, ROOM.x1 + 0.25, ROOM.z0, ROOM.z1);
  plaster(-1.1, ROOM.x0, ROOM.z0, ARCH.z0); plaster(-1.1, ROOM.x0, ARCH.z1, ROOM.z1);
  b.box('plain', ROOM.x0 - 0.15, ROOM.x1, -0.05, 0, ROOM.z0, ROOM.z1, SQUARE_PALE, { sides: false, under: false });
  const SQUARE = 0.45;
  for (let i = 0; ROOM.x0 + i * SQUARE < ROOM.x1; i++) for (let j = 0; ROOM.z0 + j * SQUARE < ROOM.z1; j++) if ((i + j) % 2) { const x = ROOM.x0 + i * SQUARE, z = ROOM.z0 + j * SQUARE; flat(x, Math.min(ROOM.x1, x + SQUARE), z, Math.min(ROOM.z1, z + SQUARE), 0.006, SQUARE_DARK); }

  const faces = { north: face(0, 1, ROOM.z0), south: face(0, -1, ROOM.z1), west: face(1, 0, ROOM.x0), east: face(-1, 0, ROOM.x1) };
  bookcase(faces.north, ROOM.x0, 4.35); bookcase(faces.north, 5.55, ROOM.x1); bookcase(faces.south, ROOM.x0, ROOM.x1);
  bookcase(faces.west, ROOM.z0 + CASE, 14.2); bookcase(faces.west, 19.7, ROOM.z1 - CASE); bookcase(faces.east, ROOM.z0 + CASE, ROOM.z1 - CASE);
  shutDoor(4.95, ROOM.z0, 0, 1, { w: 1, color: '#7b4526' });

  // The painted band under the cornice, then windows (south, east) and blind arches (north) over it
  for (const [w, a0, a1] of [[faces.north, ROOM.x0, ROOM.x1], [faces.south, ROOM.x0, ROOM.x1], [faces.west, ROOM.z0, ROOM.z1], [faces.east, ROOM.z0, ROOM.z1]]) {
    panel(w, a0, a1, 6.8, 8.1, 0.01, FRIEZE); slab(w, 'plain', a0, a1, 8.1, 8.5, 0, 0.18, CREAM); slab(w, 'plain', a0, a1, 6.72, 6.82, 0, 0.05, GOLD);
  }
  const lead = { across: 3, up: 7, thick: 0.03, frame: CREAM };
  const shaft = (w, a, y1) => { const [x, z] = w.nx ? [w.t + w.nx * 0.06, a] : [a, w.t + w.nz * 0.06]; b.cylinder('plain', x, z, 0.09, 2.55, y1, '#d8c8a0', { segments: 8 }); slab(w, 'plain', a - 0.15, a + 0.15, y1, y1 + 0.16, 0, 0.2, CREAM); };
  for (const c of BAYS) {
    for (const x of [c - 0.7, c + 0.7]) {
      d.archWindow(x, ROOM.z1, 0, -1, 1, 2.55, 7.4, lead);
      shape(faces.north, round(x, 1.24, 2.5, 7.52), 0.02, CREAM, { shade: 0.95 }); shape(faces.north, round(x, 1, 2.55, 7.4), 0.03, RECESS, { shade: 0.9 });
    }
    shaft(faces.south, c, 6.75); shaft(faces.north, c, 6.75);
  }
  for (const z of [-1.57, 0, 1.57]) d.archWindow(ROOM.x1, ROOM.axis + z, -1, 0, 1.2, 2.55, 7.6, lead);
  for (const z of [-0.785, 0.785]) shaft(faces.east, ROOM.axis + z, 6.85);

  // The coffered ceiling
  ceiling(ROOM.x0, ROOM.x1, ROOM.z0, ROOM.z1, READING, BEAM);
  for (let i = 0; i < 8; i++) {
    const x = 0.4 + i * 5;
    b.box('plain', x - 0.25, x + 0.25, 8.5, READING, ROOM.z0, ROOM.z1, '#e2cca2', { top: false }).box('plain', x - 0.12, x + 0.12, 8.49, 8.5, ROOM.z0, ROOM.z1, '#a5582e', { sides: false, top: false });
    for (const w of [faces.north, faces.south]) slab(w, 'plain', x - 0.2, x + 0.2, 7.6, 8.5, 0, 0.34, CREAM);
  }
  for (const z of [14.7, 20.1]) b.box('plain', ROOM.x0, ROOM.x1, 8.55, READING, z - 0.225, z + 0.225, '#e2cca2', { top: false }).box('plain', ROOM.x0, ROOM.x1, 8.54, 8.55, z - 0.1, z + 0.1, '#a5582e', { sides: false, top: false });
  for (const z of [11.1, 23.7]) b.box('plain', ROOM.x0, ROOM.x1, 8.86, READING, z - 0.18, z + 0.18, GOLD, { top: false });
  const eight = (x, z, r, y) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) * Math.PI) / 4; return [x + r * Math.cos(t), y, z + r * Math.sin(t)]; });
  function coffer(x, z) { // a brown frame standing down from the ceiling, blue inside it, a gold rosette in the middle
    const y = 8.82, outer = eight(x, z, 1.08, y), inner = eight(x, z, 0.8, y), up = ([u, , v]) => [u, READING, v], mid = ([u, , v]) => [x + (u - x) * 0.8, READING - 0.03, z + (v - z) * 0.8];
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8, t = ((i + 1) * Math.PI) / 4, n = [Math.cos(t), 0, Math.sin(t)];
      skin('plain', [outer[i], outer[k], inner[k], inner[i]], [0, -1, 0], COFFER);
      skin('plain', [outer[i], outer[k], up(outer[k]), up(outer[i])], n, COFFER, 0.8);
      skin('plain', [inner[i], inner[k], mid(inner[k]), mid(inner[i])], [0, -1, 0], GOLD, 0.8);
    }
    skin('plain', eight(x, z, 0.8, READING - 0.02), [0, -1, 0], BLUE);
    b.cylinder('plain', x, z, 0.42, 8.88, READING - 0.02, GOLD, { segments: 10, top: false, glow: true }).cylinder('plain', x, z, 0.2, 8.8, 8.88, '#8c6a2f', { segments: 8, top: false, glow: true });
  }
  for (const c of BAYS) for (const s of [-1.2, 1.2]) for (const z of [13, 16.05, 18.75, 21.8]) coffer(c + s, z);

  // The drum lamps, two and two
  function drum(x, z) {
    const tier = (r, y0, y1, color, glow = false) => b.cylinder('plain', x, z, r, y0, y1, color, { segments: 8, glow });
    tier(0.54, 3.5, 3.85, DRUM, true); tier(0.56, 3.85, 4.2, BRONZE); tier(0.44, 4.2, 4.3, BRONZE); tier(0.56, 3.48, 3.52, BRONZE);
    for (let i = 0; i < 8; i++) { // light through the pierced band
      const t = ((i + 0.5) * Math.PI) / 4, c = Math.cos(t), s = Math.sin(t), r = 0.56 * Math.cos(Math.PI / 8) + 0.006, p = (u, y) => [x + r * c - u * s, y, z + r * s + u * c];
      for (const u of [-0.1, 0.1]) skin('plain', [p(u - 0.07, 3.94), p(u + 0.07, 3.94), p(u + 0.07, 4.09), p(u - 0.07, 4.09)], [c, 0, s], '#f3d28e');
    }
    b.box('plain', x - 0.02, x + 0.02, 4.3, READING, z - 0.02, z + 0.02, BRONZE, { top: false, under: false });
  }
  for (const c of BAYS) for (const z of [13, 21.8]) { drum(c - 1.1, z); drum(c + 1.1, z); b.box('plain', c - 0.6, c + 0.6, 3.98, 4.06, z - 0.03, z + 0.03, BRONZE); }

  // The tables, and the reference desk by the door
  const chairs = { style: 'bent', color: CHAIR, leg: '#6f3f1e' };
  const table = (x, z) => d.longTable(x, z, { length: 4.6, width: 0.95, seats: 6, top: TABLE, base: '#7b4a26', chairs, room: 'Reading room', napkins: false });
  for (let i = 0; i < 10; i++) { table(7.6 + 3.1 * i, 13.75); table(7.6 + 3.1 * i, 21.05); }
  table(4.5, 21.05);
  for (const [x0, x1, z0, z1] of [[1.6, 5.6, 14.3, 15], [4.9, 5.6, 11.9, 14.3]]) b.box('wood', x0, x1, 0, 1, z0, z1, OAK, { under: false }).box('wood', x0 - 0.04, x1 + 0.04, 1, 1.05, z0 - 0.04, z1 + 0.04, '#7b4526').blockBox(x0, x1, 0, 1.05, z0, z1);
  for (let i = 0; i < 5; i++) panel(face(0, 1, 15), 1.68 + i * 0.78, 2.38 + i * 0.78, 0.12, 0.9, 0.01, '#94562a', { material: 'wood' });
  for (let i = 0; i < 4; i++) panel(face(1, 0, 5.6), 12 + i * 0.75, 12.66 + i * 0.75, 0.12, 0.9, 0.01, '#94562a', { material: 'wood' });
  monitor(2.6, 14.6, 1.05, true); monitor(5.2, 13, 1.05, false);

  // ---------- the Treasure Room ----------
  {
    const { x0, x1, z0, z1, door, panel: top, low: eave } = TREASURE, mid = (z0 + z1) / 2, rail = '#2c170e';
    b.box('wood', x0, x1, -0.05, 0, 19.5, z1, '#5a3a26', { sides: false, under: false });
    const paneled = (xa, xb, za, zb, y0 = 0, solid = true) => { if (y0 < top) b.box('wood', xa, xb, y0, top, za, zb, PANELING, { solid }); b.box('plain', xa, xb, top, HALL, za, zb, BROWN, { solid }); };
    paneled(x0 - 0.2, x1 + 0.15, z1, z1 + 0.2); paneled(x0 - 0.2, x0, z0, z1); paneled(x1, x1 + 0.15, z0, z1);
    paneled(x0, door - 0.95, z0, z0 + 0.02, 0, false); paneled(door + 0.95, x1, z0, z0 + 0.02, 0, false); paneled(door - 0.95, door + 0.95, z0, z0 + 0.02, 2.4, false);
    // The ceiling: flat in the middle, coming down to both long walls
    b.box('plain', x0, x1, HALL, HALL + 0.02, 21.1, 23.15, '#8a684a', { sides: false, top: false, glow: true });
    for (const [za, zb] of [[z0, 21.1], [z1, 23.15]]) skin('plain', [[x0, eave, za], [x1, eave, za], [x1, HALL, zb], [x0, HALL, zb]], [0, -1, 0], BROWN);
    kit.ceilings.push({ ring: rect(x0, x1, 19.5, z1), height: eave });
    const walls = { north: face(0, 1, z0 + 0.02), south: face(0, -1, z1), west: face(1, 0, x0), east: face(-1, 0, x1) };
    for (const [w, a0, a1] of [[walls.north, x0, x1], [walls.south, x0, x1], [walls.west, z0, z1], [walls.east, z0, z1]]) { slab(w, 'wood', a0, a1, top - 0.12, top, 0, 0.1, rail); slab(w, 'wood', a0, a1, 2.62, 2.68, 0, 0.05, rail); }
    // Lit cases set in the paneling, a poster in each
    const posters = ['#a8322b', '#1f3a5f', '#d9a23a', '#2f6b5e', '#e9dfc4', '#5a2f5c'];
    let count = 0;
    const lit = (w, a) => {
      const i = count++, c = posters[i % 6], e = posters[(i + 2) % 6];
      slab(w, 'wood', a - 0.62, a + 0.62, 0.8, 2.5, 0, 0.04, '#5f3825'); panel(w, a - 0.55, a + 0.55, 0.9, 2.4, 0.05, '#a9c4e6');
      panel(w, a - 0.4, a + 0.4, 1.02, 2.22, 0.056, c); panel(w, a - 0.32, a + 0.32, 2, 2.12, 0.062, e); disc(w, a + (i % 2 ? 0.1 : -0.08), 1.6, 0.24, 0.062, e, 8); shape(w, [[a - 0.3, 1.1], [a + 0.3, 1.1], [a + (i % 3 - 1) * 0.15, 1.5]], 0.068, posters[(i + 4) % 6]);
    };
    for (const x of [-14.6, -12.6, -10.6, -8.6, -6.6, -4.6, -2.6]) lit(walls.south, x);
    for (const x of [-14.6, -12.6, -4.6, -2.6]) lit(walls.north, x);
    for (const z of [20.7, 23.5]) { lit(walls.east, z); lit(walls.west, z); }
    // The murals: people at work on printing, in plain shapes
    const COATS = [['#3d2030', '#8a3f2c'], ['#d9cba6', '#6b4a35'], ['#a8432f', '#8a3f2c'], ['#1f4a50', '#16303a'], ['#e9dfc4', '#a8432f'], ['#c9b0c0', '#d0604a'], ['#7a3a3a', '#5a4634'], ['#e0d2ae', '#8c7a62']];
    for (const w of [walls.east, walls.west]) {
      shape(w, low(mid, 2.12, top + 0.05, 1.38, 14), 0.02, '#c9a868'); shape(w, low(mid, 2, 3, 1.26, 14), 0.03, '#d8b878');
      panel(w, mid - 1.65, mid + 1.65, 3.02, 3.16, 0.034, '#a9705a'); panel(w, mid - 0.75, mid + 0.75, 3.62, 4, 0.034, '#a9764a'); panel(w, mid - 1.3, mid - 0.95, 3.2, 3.6, 0.034, '#5a3a28'); panel(w, mid + 1.0, mid + 1.4, 3.2, 3.62, 0.034, '#2f5a52');
      COATS.forEach(([coat, legs], i) => {
        const a = mid - 1.5 + i * 0.43, y = 3.08 + (i % 3) * 0.05, h = 0.4 + (Math.abs(i - 3.5) < 2 ? 0.22 : 0);
        panel(w, a - 0.06, a + 0.06, y, y + h * 0.45, 0.04, legs); shape(w, [[a - 0.1, y + h * 0.35], [a + 0.1, y + h * 0.35], [a + 0.08, y + h * 0.85], [a - 0.08, y + h * 0.85]], 0.045, coat); disc(w, a, y + h * 0.93, 0.055, 0.05, '#c98f68', 8);
      });
    }
    // The bust in its niche
    shape(walls.east, [[21.6, 0], [22.6, 0], [22.6, 2.35], [22.4, 2.58], [21.8, 2.58], [21.6, 2.35]], 0.02, '#1f100a', { material: 'wood' });
    b.box('wood', x1 - 0.55, x1, 0, 1.2, 21.83, 22.37, rail, { solid: true }).box('wood', x1 - 0.6, x1, 1.2, 1.26, 21.78, 22.42, '#3b2015');
    b.box('plain', x1 - 0.42, x1 - 0.18, 1.26, 1.52, 21.9, 22.3, '#f2eee4').box('plain', x1 - 0.4, x1 - 0.2, 1.52, 1.6, 21.94, 22.26, '#f2eee4').cylinder('plain', x1 - 0.3, 22.1, 0.06, 1.6, 1.7, '#e6e1d5', { segments: 8 }).cylinder('plain', x1 - 0.3, 22.1, 0.1, 1.68, 1.9, '#f2eee4', { segments: 10 }).cylinder('plain', x1 - 0.3, 22.1, 0.075, 1.9, 1.95, '#e6e1d5', { segments: 10 });
    for (const x of [-12.4, -5]) { // free-standing cases
      b.box('wood', x - 0.9, x + 0.9, 0, 0.75, 21.75, 22.45, PANELING, { under: false }).box('plain', x - 0.86, x + 0.86, 0.75, 0.97, 21.79, 22.41, '#c3d6e6', { glow: true }).box('wood', x - 0.9, x + 0.9, 0.97, 0.985, 21.75, 22.45, '#5f3825').box('plain', x - 0.84, x + 0.84, 0.985, 1, 21.81, 22.39, '#dbe7f0').blockBox(x - 0.9, x + 0.9, 0, 1, 21.75, 22.45);
      for (let i = 0; i < 4; i++) flat(x - 0.7 + i * 0.37, x - 0.42 + i * 0.37, 21.95, 22.27, 1.006, i % 2 ? '#e9dfc4' : '#c9b48a');
    }
  }

  // ---------- the Hall of Honor ----------
  {
    const { x0, x1, z0, z1 } = HONOR;
    floor(x0, x1, z0, z1); border(x0 + 0.45, x1 - 0.45, z0 + 0.45, z1 - 0.45); ceiling(x0, x1, z0, z1, HALL, CREAM);
    stone(x0 - 0.2, x0, 0, HALL, z0 - 0.2, z1); stone(x1, x1 + 0.2, 0, HALL, z0 - 0.2, NORTH); stone(x0, x1, 0, HALL, z0 - 0.2, z0); stone(-2.9, x1, 0, HALL, z1, NORTH);
    for (const [w, a0, a1] of [[face(0, 1, z0), x0, x1], [face(0, -1, z1), x0, x1], [face(1, 0, x0), z0, z1], [face(-1, 0, x1), z0, z1]]) cornice(w, a0, a1);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) inset(x0 + 0.8 + i * 2.65, x0 + 2.95 + i * 2.65, z0 + 0.75 + j * 2.75, z0 + 3.0 + j * 2.75);
    stone(-6, -5.8, 0, 3, -13.2, -9.8); b.box('plain', -6.05, -5.75, 3, 3.08, -13.25, -9.75, CREAM);
    for (const w of [face(-1, 0, -6), face(1, 0, -5.8)]) for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) panel(w, -13 + i * 0.45, -12.62 + i * 0.45, 0.95 + j * 0.24, 1.13 + j * 0.24, 0.012, (i + j) % 3 ? '#8a6a3c' : '#9c7a48');
    d.sign(-3.6, 2.5, z0, 0, 1, 4, 0.8);
    bench(-1.225, -0.775, -12.7, -10.3);
    smallLantern(-8.5, -11.5); smallLantern(-2.6, -11.5);
    shutPair(-2, z0, 0, 1, 2.3, 2);
    shutDoor(x0, -9, 1, 0, { w: 1.1, color: '#a9adb1' }); b.picture(PICTURES.elevator, x0 + 0.03, 2.45, -9, 1, 0, 0.8, 0.4);
  }

  // ---------- the plan ----------
  const middle = [-9, -1.1], hall = [-8.85, 17], aisle = [37.5, ROOM.axis];
  const route = (name, ...points) => ({ name, points, from: 0, to: 0 });
  return finishPlan({
    id: 'usc/DML', name: 'Doheny Memorial Library', place: PLACE, kit, rooms: WORDS,
    spots: insideDoors(PLACE, NAME, FRONT.map((door) => ({ ...door, y: -RISE }))).map((s) => ({ ...s, out: { ...s.out, y: TERRACE } })),
    zones: [[-23.4, -13.9, -6.8, 4.6], [-14.3, -2.9, -6.75, 4.55], [-11.9, -5.8, 4.4, 19.65], [-6.1, -0.9, 14.2, 19.65], [-16.2, -11.6, 14.9, 19.65], [-1.1, 39.2, 9.7, 25.1], [-16.2, -1.1, 19.4, 24.8], [-11.5, 0.6, -16.4, -6.6]],
    layout: { rooms: [
      { name: 'Vestibule', rect: [-23.2, -21.3, -2.9, 0.65], y: -RISE },
      { name: 'Entry stair', rect: [-21.2, STAIR.top, NORTH, SOUTH], y: -RISE },
      { name: 'Lobby', rect: [STAIR.top, -3.05, NORTH, SOUTH], y: 0 },
      { name: 'Hall', rect: [-11.7, -6, 4.55, 19.5], y: 0 },
      { name: 'Hall east', rect: [-6, -1.1, 14.4, 19.5], y: 0 },
      { name: 'Hall west', rect: [-16, -11.7, 15.1, 19.5], y: 0 },
      { name: 'Reading room', rect: [ROOM.x0, ROOM.x1, ROOM.z0, ROOM.z1], y: 0 },
      { name: 'Treasure Room', rect: [TREASURE.x0, TREASURE.x1, TREASURE.z0, TREASURE.z1], y: 0 },
      { name: 'Hall of Honor', rect: [HONOR.x0, HONOR.x1, HONOR.z0, HONOR.z1], y: 0 },
    ] },
    routes: [
      ...FRONT.map(({ z }) => ({ name: `front door ${z} up the stair to the lobby`, points: [[-22.2, z], [-20.2, -1.1], [-13, -1.1], middle], from: -RISE, to: 0 })),
      { name: 'about the landing', points: [[-22.2, -1.1], [-19.8, -1.1], [-19.8, 2.4]], from: -RISE, to: -RISE },
      route('to the circulation desk', middle, [-4.4, -1.1]),
      route('down the hall', middle, [-8.85, 3.5], hall),
      route('to the west end of the hall', hall, [-14.5, 17]),
      route('into the reading room and up its aisle', hall, [-3, 16.95], [0.6, ROOM.axis], aisle),
      route('along the south bookcases', aisle, [37.5, 23.95], [1.2, 23.95], [1.2, ROOM.axis]),
      route('along the north bookcases', aisle, [37.5, 10.85], [0.5, 10.85], [0.5, ROOM.axis]),
      route('to the west end of the Treasure Room', hall, [TREASURE.door, 18.6], [TREASURE.door, 20.7], [-14.5, 20.7], [-14.5, 23.2]),
      route('to the bust', hall, [TREASURE.door, 18.6], [TREASURE.door, 20.7], [-2.9, 20.7], [-2.9, 22.1]),
      route('round the Hall of Honor', middle, [-8.4, -5], [-8.4, -14.5], [-3.4, -14.5], [-3.4, -9]),
    ],
  });
}
