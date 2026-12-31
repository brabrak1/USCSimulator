// The two markets under Cowlings and Ilium (usc/CRC), at the Village plaza's
// north side: Trader Joe's and Target, with fronts one can look into.
//
// From street photographs (Look Around, 2026): the stone front at the west end
// with three arches under the Live Lagree and TRADER JOE'S panels; the broad
// low arches (one for Trader Joe's, two for Target) and small ones between; the
// glass wall set back behind them, with piers and dark bars; the red bullseye on
// a stone panel over the east corner's arch; the hanging signs. Places along
// the wall are read off to about 1.5 m, and squeezed at the west end, where USC's
// footprint starts 4 m later than the photographed front.
// Guesses: the wall between x 66 and 74, the depth of the covered walk, and
// everything behind the glass, which the photographs show only as lights and
// shelves. The rooms are to look into, not to enter: the wall line blocks walking.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { banded, stripes, wall } from './kit-walls.js';
import { ART, INSIDE_ART } from './village-sign-art.js';
import { paintedSign, hangingSign } from './village-stores.js';

const WEST = 43.9, EAST = 109.8, CORNER = 118.1; // the south wall's ends
const FRONT = -566.6, FRONT_EAST = -568; // its line, and the east corner's, 1.4 m back
const GLASS = -569.4, BACK = -585; // the shop windows, and the rooms' back walls
const DECK = 6.2; // where the floors above start
const CEILING = 5.1;
const SPLIT = 79.6; // between the two shops
const LAGREE = 47.3; // Live Lagree's bit of the front

// Arches: small (gothic) and broad (low curve). x: center
const small = (x, w = 2.6) => ({ x, y: 0, w, h: 4.1, arch: 'pointed' });
const broad = (x, w = 7.2) => ({ x, y: 0, w, h: 4.85, arch: 'segment' });
const ARCHES = [small(45.7), small(49), small(52.2), broad(57.9), small(63.6), small(76.6), broad(84.9), small(91.2, 2.8), small(95.4, 2.8), broad(103.6)];
const CORNER_ARCH = { x: 113.9, y: 0, w: 4.8, h: 4.7, arch: 'pointed' };
const opening = (from) => (o) => ({ ...o, at: o.x - from, depth: 0.6, fill: null, reveal: 'castStone', frame: 0.3, frameLayer: 'castStone' });

// Is this piece of the ground floor drawn here instead of in village.js?
export const isMarketWall = (p, q) => Math.min(p.x, q.x) > WEST - 0.2 && Math.max(p.z, q.z) < -566 && Math.min(p.z, q.z) > -568.3 && Math.abs(p.x - q.x) > 8;

const shades = new Map();
const tint = (hex, shade) => { const key = hex + shade; if (!shades.has(key)) shades.set(key, new THREE.Color(hex).multiplyScalar(shade)); return shades.get(key); };
// A box lit the same day and night, seen from the front; faces nobody can see are left out
function put(inside, index, hex, x0, x1, y0, y1, z0, z1, { skip = '', under = false } = {}) {
  const face = (shade, a, b, c, d, nx, ny, nz) => { inside.color = tint(hex, shade); inside.quad([...a, 0, 0], [...b, 0, 0], [...c, 0, 0], [...d, 0, 0], nx, ny, nz, index); };
  if (!skip.includes('f')) face(0.92, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1);
  if (!skip.includes('r')) face(0.76, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], 1, 0, 0);
  if (!skip.includes('l')) face(0.76, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0);
  if (!skip.includes('t')) face(1, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], 0, 1, 0);
  if (under) face(0.62, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0);
}
function randomFrom(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export function buildMarkets({ layers, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // scene meters; the front faces +z
  const zones = [[0, 5.2, 'brick'], [5.2, 5.55, 'castStone'], [5.55, DECK, 'brick']];
  banded(b, zones, [WEST, FRONT], [EAST, FRONT], ARCHES.map(opening(WEST)));
  stripes(b, 'castStone', [WEST, FRONT], [EAST, FRONT], [0], 0.6, ARCHES.map(opening(WEST))); // the stone base, open at the doorways
  banded(b, [[0, DECK, 'castStone']], [EAST, FRONT_EAST], [CORNER, FRONT_EAST], [opening(EAST)(CORNER_ARCH)]);
  // The stone front at the west end, just proud of the brick, and its two sign panels
  const stoneEnd = 54;
  wall(b, 'castStone', [WEST, FRONT + 0.07], [stoneEnd, FRONT + 0.07], 0, DECK, ARCHES.filter((o) => o.x < stoneEnd).map(opening(WEST)).map((o) => ({ ...o, depth: 0.07 })));
  b.quad('castStone', [stoneEnd, 0, FRONT], [stoneEnd, 0, FRONT + 0.07], [stoneEnd, DECK, FRONT + 0.07], [stoneEnd, DECK, FRONT], [1, 0, 0]);
  const panel = (art, x0, x1, y0, y1) => {
    b.box('castStone', x0, x1, y0, y1, FRONT + 0.07, FRONT + 0.17, { skip: 'back', bottom: true });
    paintedSign(b, art, ART[art].front, [x0, FRONT + 0.19], [x1, FRONT + 0.19], y0, y1);
  };
  panel('lagree', 44.15, 47.1, 4.8, 6.0);
  panel('trader', 47.3, 53.8, 4.8, 6.0);
  // Target's bullseye over the corner arch
  paintedSign(b, 'target big', ART.target.big, [CORNER_ARCH.x - 0.95, FRONT_EAST + 0.1], [CORNER_ARCH.x + 0.95, FRONT_EAST + 0.1], 6.6, 8.5);
  b.box('castStone', CORNER_ARCH.x - 2.4, CORNER_ARCH.x + 2.4, 6.35, 8.75, FRONT_EAST, FRONT_EAST + 0.08, { skip: 'back', bottom: true });
  hangingSign(b, 'lagree', 47.35, 3.9, { square: true, wall: FRONT + 0.07 });
  hangingSign(b, 'trader', 62, 3.9, { square: true, wall: FRONT });
  hangingSign(b, 'trader', 74.7, 3.9, { square: true, wall: FRONT });
  hangingSign(b, 'target', 89.1, 3.9, { wall: FRONT });
  hangingSign(b, 'target', 99.5, 3.9, { wall: FRONT });

  // The covered walk between the arches and the glass
  b.flat('paving', rectangle(WEST, CORNER, GLASS, FRONT), 0.03);
  b.flat('limestone', rectangle(WEST, CORNER, GLASS, FRONT), CEILING, -1);
  b.quad('castStone', [WEST, 0, GLASS], [WEST, 0, FRONT], [WEST, CEILING, FRONT], [WEST, CEILING, GLASS], [1, 0, 0]);
  b.quad('castStone', [CORNER, 0, GLASS], [CORNER, 0, FRONT_EAST], [CORNER, CEILING, FRONT_EAST], [CORNER, CEILING, GLASS], [-1, 0, 0]);

  // The glass wall: stone piers, dark bars, and doors. The panes themselves are left clear
  const doors = [[55.9, 59.9], [83, 87], [101.2, 105.2]];
  const bar = (x0, x1, y0, y1) => b.box('darkFrame', x0, x1, y0, y1, GLASS - 0.05, GLASS + 0.05, { bottom: true });
  b.box('castStone', WEST, CORNER, 4.75, CEILING, GLASS - 0.15, GLASS + 0.15, { bottom: true, skip: 'top' });
  bar(LAGREE, CORNER, 0.03, 0.14);
  bar(LAGREE, CORNER, 2.75, 2.87);
  for (let x = LAGREE + 0.2, i = 0; x < CORNER - 0.3; x += 1.55, i++) {
    if (doors.some(([a, c]) => x > a + 0.1 && x < c - 0.1)) { bar(x - 0.03, x + 0.03, 2.8, 4.75); continue; }
    if (i % 4 === 0) b.box('castStone', x - 0.24, x + 0.24, 0, 4.75, GLASS - 0.18, GLASS + 0.18, { skip: 'top' });
    else bar(x - 0.035, x + 0.035, 0.1, 4.75);
  }
  for (const [a, c] of doors) {
    for (let i = 0; i <= 4; i++) { const x = a + ((c - a) * i) / 4; bar(x - 0.05, x + 0.05, 0.03, 2.8); }
    b.box('darkFrame', a, c, 2.6, 2.8, GLASS, GLASS + 0.3, { bottom: true });
  }
  for (const [a, c] of doors.slice(1)) paintedSign(b, 'target', ART.target.front, [(a + c) / 2 - 0.95, GLASS + 0.32], [(a + c) / 2 + 0.95, GLASS + 0.32], 2.84, 3.34);
  // Live Lagree's glass stays dark: its blinds are down in the photographs
  b.box('glass', WEST, LAGREE, 0, 4.75, GLASS - 0.1, GLASS, { skip: 'back top' });
  for (const x of [44.6, 45.7, 46.8]) bar(x - 0.03, x + 0.03, 0.03, 4.75);

  traderJoes(b, layers.inside, index);
  target(b, layers.inside, index);
}

function shell(inside, index, x0, x1, { floor, ceiling, walls, lights }) {
  const lit = (hex, shade, ...corners) => (n) => { inside.color = tint(hex, shade); inside.quad(...corners.map((c) => [...c, 0, 0]), ...n, index); };
  const z0 = BACK, z1 = GLASS - 0.06, top = CEILING - 0.05;
  lit(floor, 0.95, [x0, 0.03, z0], [x1, 0.03, z0], [x1, 0.03, z1], [x0, 0.03, z1])([0, 1, 0]);
  lit(ceiling, 0.9, [x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1])([0, -1, 0]);
  lit(walls, 0.9, [x0, 0, z0], [x1, 0, z0], [x1, top, z0], [x0, top, z0])([0, 0, 1]);
  lit(walls, 0.78, [x0, 0, z0], [x0, 0, z1], [x0, top, z1], [x0, top, z0])([1, 0, 0]);
  lit(walls, 0.78, [x1, 0, z0], [x1, 0, z1], [x1, top, z1], [x1, top, z0])([-1, 0, 0]);
  for (let x = x0 + 1.4; x < x1 - 1; x += lights) for (let z = z0 + 1.5; z < z1 - 1; z += 3.2) put(inside, index, '#ffffff', x - 0.09, x + 0.09, top - 0.12, top - 0.02, z, z + 2.3, { skip: 'tlr', under: true });
}

// A double-sided aisle of shelves running away from the window, with an end display
function aisle(inside, index, x, colors, random, { frame, tall = 1.9, step = 0.42 }) {
  const z0 = BACK + 1.6, z1 = GLASS - 4.2, half = 0.45;
  put(inside, index, frame, x - 0.04, x + 0.04, 0.03, tall, z0, z1);
  for (let y = 0.14; y < tall - 0.2; y += 0.44) {
    put(inside, index, frame, x - half, x + half, y - 0.05, y, z0, z1, { skip: 't' });
    for (const side of [-1, 1]) for (let z = z1 - 0.05; z > z0 + 0.4;) { // a run of one product
      const run = step * (1 + Math.floor(random() * 3)), h = 0.2 + random() * 0.17, c = colors[Math.floor(random() * colors.length)];
      const a = x + side * 0.05, e = x + side * (half - 0.04);
      put(inside, index, c, Math.min(a, e), Math.max(a, e), y, y + h, Math.max(z0, z - run + 0.03), z, { skip: side > 0 ? 'l' : 'r' });
      z -= run;
    }
  }
  // The end display, facing the window
  put(inside, index, frame, x - 0.55, x + 0.55, 0.03, tall + 0.1, z1 + 0.02, z1 + 0.08);
  for (let y = 0.14; y < tall - 0.1; y += 0.42) {
    put(inside, index, frame, x - 0.55, x + 0.55, y - 0.04, y, z1 + 0.08, z1 + 0.5);
    const c = colors[Math.floor(random() * colors.length)], h = 0.24 + random() * 0.08;
    for (let i = 0; i < 5; i++) put(inside, index, c, x - 0.52 + i * 0.21, x - 0.34 + i * 0.21, y, y + h, z1 + 0.1, z1 + 0.42);
  }
}

function traderJoes(b, inside, index) {
  const x0 = LAGREE, x1 = SPLIT - 0.15, random = randomFrom(1920);
  shell(inside, index, x0, x1, { floor: '#b8a183', ceiling: '#5b534a', walls: '#ead9b8', lights: 3.2 });
  // Cedar boards round the walls, and a mural over the back
  put(inside, index, '#9a6238', x0, x1, 0.03, 2.5, BACK, BACK + 0.08, { skip: 'lr' });
  for (let x = x0 + 0.6; x < x1; x += 0.6) put(inside, index, '#7d4c29', x - 0.015, x + 0.015, 0.03, 2.5, BACK + 0.08, BACK + 0.09, { skip: 'lrt' });
  for (const [a, c] of [[x0, x0 + 0.08], [x1 - 0.08, x1]]) put(inside, index, '#9a6238', a, c, 0.03, 2.5, BACK, GLASS - 0.3);
  paintedSign(b, 'market mural', INSIDE_ART.mural, [x0 + 9, BACK + 0.1], [x0 + 17, BACK + 0.1], 2.65, 4.85);
  const goods = ['#c8372f', '#e0a93a', '#5d8a4a', '#d9c8a0', '#8a4f7d', '#3f7f93', '#e2773a', '#f0ead8', '#7a3b24'];
  for (const x of [51.5, 54.6, 62.3, 65.4, 68.5, 71.6, 74.7]) aisle(inside, index, x, goods, random, { frame: '#a9763f', tall: 1.75 });
  // Fruit, vegetables and flowers on wooden stands inside the door
  const crops = ['#e8902c', '#c9302c', '#5f9e3f', '#f0cf3d', '#7fae4a', '#7b3f73', '#e9b7c0', '#a4c65a'];
  for (const [x, z] of [[56.2, -575], [58.9, -575], [56.2, -578.4], [58.9, -578.4]]) {
    put(inside, index, '#8f5c30', x - 0.95, x + 0.95, 0.03, 0.72, z - 0.7, z + 0.7);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const cx = x - 0.7 + i * 0.47, c = crops[Math.floor(random() * crops.length)], near = z + 0.32 - j * 0.66, y = 0.72 + j * 0.16;
      put(inside, index, '#c39257', cx - 0.21, cx + 0.21, 0.72, y + 0.12, near - 0.28, near + 0.28);
      put(inside, index, c, cx - 0.17, cx + 0.17, y + 0.12, y + 0.24, near - 0.23, near + 0.23);
    }
  }
  // Checkout counters by the window, each with its numbered flag
  for (const x of [64.6, 67.4, 70.2, 73, 75.8]) {
    put(inside, index, '#a86f3c', x - 0.4, x + 0.4, 0.03, 0.95, -573, -571.2);
    put(inside, index, '#3a3a3c', x - 0.36, x + 0.2, 0.95, 0.98, -572.9, -571.3);
    put(inside, index, '#6b4a2c', x + 0.3, x + 0.35, 0.95, 2.3, -573, -572.95);
    put(inside, index, '#c8262c', x + 0.08, x + 0.57, 2, 2.4, -572.95, -572.9, { under: true });
  }
}

function target(b, inside, index) {
  const x0 = SPLIT + 0.15, x1 = CORNER - 0.95, random = randomFrom(1910);
  shell(inside, index, x0, x1, { floor: '#e4e1db', ceiling: '#f1f0ed', walls: '#f3f1ed', lights: 2.6 });
  paintedSign(b, 'market red wall', INSIDE_ART.redWall, [x0 + 14.2, BACK + 0.1], [x0 + 23.2, BACK + 0.1], 2.9, 4.4);
  for (const [a, c] of [[x0, x0 + 14.2], [x0 + 23.2, x1]]) put(inside, index, '#c4161c', a, c, 2.9, 4.4, BACK, BACK + 0.09, { skip: 'lr' });
  for (const [a, c] of [[x0, x0 + 0.05], [x1 - 0.05, x1]]) put(inside, index, '#c4161c', a, c, 3.2, 4.0, BACK, GLASS - 0.3);
  const goods = ['#2f6fb0', '#f0b93a', '#e5533f', '#6fb7a2', '#f4f2ee', '#8c6bb0', '#f08fa5', '#39424e', '#9bc45a', '#d9d4c9'];
  for (const x of [81.6, 88.4, 91.4, 94.4, 97.4, 106.8, 109.8, 112.8, 115.4]) aisle(inside, index, x, goods, random, { frame: '#e9e8e4' });
  // Checkout lanes with red lights on poles, and a row of red carts
  for (const x of [89.6, 92, 94.4, 96.8, 107.4, 109.8]) {
    put(inside, index, '#d8d5cf', x - 0.35, x + 0.35, 0.03, 0.92, -573, -571);
    put(inside, index, '#2d2e31', x - 0.3, x + 0.12, 0.92, 0.95, -572.9, -571.1);
    put(inside, index, '#b9bbbd', x + 0.24, x + 0.28, 0.92, 2.2, -572.4, -572.36);
    put(inside, index, '#cc0000', x + 0.1, x + 0.42, 2.2, 2.52, -572.54, -572.22, { under: true });
  }
  for (let i = 0; i < 6; i++) { // carts nested by the door
    const z = -570.6 - i * 0.34;
    put(inside, index, '#cc1b1f', 81, 81.55, 0.5, 0.98, z - 0.28, z, { under: true });
    put(inside, index, '#7d0f12', 81.04, 81.51, 0.982, 0.985, z - 0.25, z - 0.03);
    for (const x of [81.03, 81.48]) put(inside, index, '#77797c', x, x + 0.04, 0.03, 0.5, z - 0.05, z - 0.01);
  }
}
