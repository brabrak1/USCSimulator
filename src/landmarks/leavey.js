// Leavey Library (USC code LVL). Built from the photographs listed in
// LANDMARKS.md and in reference/building-specs/usc-LVL.json, USC's footprint,
// and LiDAR heights. USC's footprint covers
// more than the library block, and the survey shows what each part is:
//   * the four-story main block along the north side, under a low tiled
//     gable roof (eaves 19.6 m, ridge 24.5 m) with a red plant room on the
//     ridge, a gabled stone bay in the middle of the south front, and a
//     half-round stair bay on the north side;
//   * a one-story base in front of it (4.3 m, flat gravel roof);
//   * a low tile-roofed wing at the south-west corner (ridge 8.3 m).
// The gabled entrance porch and an open frame of beams on striped piers,
// with planters between the piers, stand in front of the base.
// The porch, the frame and the café tables stand on a paved terrace 0.8 m
// above the walk (LiDAR surface), edged in pale stone, with a flight of steps
// at the porch and another at the terrace's east end (photographs: stone
// cheek walls beside short flights; the panoramas of 2 December 2026).
// The walls are brick striped with pale stone, as in the photographs.
// The exit and service doors stand at USC's entrance points and are drawn only.
// Guesses:
//   * end walls: the strips' widths, the slots and the diamonds are scaled by
//     eye, the diamonds' spacing is an estimate;
//   * north wall: the ground windows' sill height, and everything on its
//     eastern third, which no photograph shows and which repeats the rest;
//   * the inside of the east alcove (footprint and entrance point only);
//   * the size and pale frames of the two alcove doors.
import { Builder, rectangle } from './kit.js';
import { wall, row, stripes } from './kit-walls.js';
import { boxSolid, solid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const MAIN = { x0: 225.3, x1: 241.0, z0: 110.6, z1: 184.8 };
const BASE = 4.3, EAVE = 19.6, RIDGE = 24.5;
const FLOOR = (EAVE - BASE) / 3; // three tall library floors above the base
const BAY = { x0: 223.0, z0: 136.2, z1: 145.2 }; // the gabled bay on the south front
const DOOR = (BAY.z0 + BAY.z1) / 2;
const PORCH = { x0: 211.2, x1: 217.5, z0: 137.2, z1: 144.2, top: 4.5 };
const PERGOLA = { x: 213.9, zs: [131.5, 148.5, 154.5, 160.5, 166.5, 172.5, 178.5, 184.2], top: 4.3, pier: 1.25 };
const PIER = 0.9;
// The front terrace (campus grid meters; LiDAR surface 2023-24)
const TERRACE = { top: 0.8, x0: 204.0, x1: 218.2, z0: 130.5, z1: 184.5, notch: { x: 206.5, z: 148.0 } };
const FLIGHT = { steps: 5, run: 0.5, cheek: 0.3 };
const GROUND = -0.02; // walls start 2 cm down, so no sliver of wall shows under a door
// The half-round stair bay on the north side (footprint outline; survey: 18.1 m).
// Its last side, along x = 241, lies against the main wall.
const STAIR = {
  ring: [[241, 137.7], [242.6, 136.7], [244.6, 136.7], [246.3, 137.7], [247.3, 139.4], [247.3, 141.3], [246.3, 143], [244.6, 144], [242.7, 144], [241, 143.1]],
  top: 18.1, pale: 15.8, slots: [5.1, 10.2, 15.3], slot: 2.4,
};
// The two end walls, in meters from their left corner: striped brick, a pale
// strip of slot windows, the patterned center, another strip, striped brick
const END = { strips: [[3.6, 4.8], [10.9, 12.1]], slots: [[1.2, 1.7], [5.6, 2.5], [10.7, 2.5], [15.8, 2.5]] };
const DIAMOND = { size: 0.26, across: 0.85, up: 0.7, y0: 5.2, y1: 18.8, proud: 0.04 };
const GABLE_DIAMOND = { y: 21.2, w: 2.9, h: 2.0, border: 0.25 };
const EXIT = { y: 0, depth: 0.3, reveal: 'white', barLayer: 'white', frame: 0.1, frameLayer: 'white' }; // pale-framed glass doors

// Brick wall with pale stone stripes: a broad band at each floor and thin courses between
function striped(b, from, to, y0, y1, openings = []) {
  wall(b, 'brick', from, to, y0 === 0 ? GROUND : y0, y1, openings);
  const thin = [], broad = [];
  for (let y = y0 + 0.6; y < y1 - 0.3; y += 1.05) thin.push(y);
  for (let y = BASE; y < y1 - 0.5; y += FLOOR) if (y >= y0) broad.push(y - 0.45);
  stripes(b, 'stone', from, to, thin, 0.3, openings);
  stripes(b, 'stone', from, to, broad, 0.9, openings);
  if (y1 >= EAVE) stripes(b, 'stone', from, to, [EAVE - 1.3], 1.3, openings);
}

// Windows of one long wall: pairs on the two middle floors, a strip of small
// lights under the eaves. skip: [s0, s1] stretch to leave clear, except for
// narrow single windows on all three floors at the places in `singles`.
function libraryWindows(length, skip = [0, 0], singles = []) {
  const bays = Math.floor(length / 7.4);
  const pane = { depth: 0.3, reveal: 'stone', barLayer: 'limestone', barWidth: 0.09 };
  const all = [
    ...row(bays * 2, 0.8, length - 0.8, { ...pane, y: BASE + 1.3, w: 2.1, h: 2.5, bars: { across: 2, up: 1 } }),
    ...row(bays * 2, 0.8, length - 0.8, { ...pane, y: BASE + FLOOR + 1.3, w: 2.1, h: 2.5, bars: { across: 2, up: 1 } }),
    ...row(bays, 0.8, length - 0.8, { ...pane, y: BASE + FLOOR * 2 + 1.5, w: 5.2, h: 1.6, bars: { across: 5, up: 1 } }),
  ];
  const narrow = [[BASE + 1.3, 2.5], [BASE + FLOOR + 1.3, 2.5], [BASE + FLOOR * 2 + 1.5, 1.6]]
    .flatMap(([y, h]) => singles.map((at) => ({ depth: pane.depth, reveal: pane.reveal, at, y, w: 1.0, h })));
  return [...all.filter((o) => o.at + o.w / 2 < skip[0] || o.at - o.w / 2 > skip[1]), ...narrow];
}

// An upright diamond on a wall that faces along z. out: 1 or -1, the way it faces
function diamond(b, layer, x, y, z, w, h, out) {
  b.quad(layer, [x, y - h / 2, z], [x + w / 2, y, z], [x, y + h / 2, z], [x - w / 2, y, z], [0, 0, out]);
}

// One end of the main block, up to the tip of its gable. from/to: its corners,
// left to right from outside; exit: the middle of its door, meters from `from`.
function endWall(b, from, to, exit) {
  const out = Math.sign(to[0] - from[0]), length = Math.abs(to[0] - from[0]), z = from[1];
  const p = (s) => [from[0] + out * s, z];
  const [[a0, a1], [c0, c1]] = END.strips, middle = (a1 + c0) / 2;
  striped(b, from, p(a0), 0, EAVE);
  striped(b, p(c1), to, 0, EAVE);
  for (const [s0, s1] of END.strips) {
    wall(b, 'stone', p(s0), p(s1), GROUND, EAVE, END.slots.map(([y, h]) => ({ at: (s1 - s0) / 2, y, w: 0.8, h, depth: 0.3 })));
  }
  // The center: plain brick with only the broad bands, set with small pale diamonds
  const door = { ...EXIT, at: exit - a1, w: 1.5, h: 2.4, bars: { across: 2 } };
  const bands = [0, 1, 2].map((i) => BASE + FLOOR * i - 0.45);
  wall(b, 'brick', p(a1), p(c0), GROUND, EAVE, [door]);
  stripes(b, 'stone', p(a1), p(c0), bands, 0.9, [door]);
  const D = DIAMOND, r = D.size / 2, half = (c0 - a1) / 2 - r;
  for (let i = 0; D.y0 + i * D.up <= D.y1; i++) {
    const y = D.y0 + i * D.up;
    if (bands.some((low) => y + r > low && y - r < low + 0.9)) continue;
    for (let k = -4; k <= 4; k++) {
      const off = (k + (i % 2) / 2) * D.across;
      if (Math.abs(off) < half) diamond(b, 'limestone', p(middle + off)[0], y, z + out * D.proud, D.size, D.size, out);
    }
  }
  // The diamond window in the gable, its border the same width on every side
  const g = GABLE_DIAMOND, x = p(length / 2)[0];
  const inner = 1 - (g.border * Math.hypot(g.w, g.h) * 2) / (g.w * g.h);
  diamond(b, 'limestone', x, g.y, z + out * 0.04, g.w, g.h, out);
  diamond(b, 'glass', x, g.y, z + out * 0.06, g.w * inner, g.h * inner, out);
}

// The stair bay: striped brick with a pale top, and slot windows on the two
// sides that meet the main wall
function stairBay(b) {
  const { ring, top, pale, slots, slot } = STAIR, above = slots.at(-1) + slot + 0.02;
  for (let i = 0; i < ring.length - 1; i++) {
    const to = ring[i], from = ring[i + 1]; // the ring runs the other way round from wall()
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const openings = i === 0 || i === ring.length - 2 ? slots.map((y) => ({ at: length / 2, y, w: 0.6, h: slot, depth: 0.2 })) : [];
    striped(b, from, to, 0, top, openings);
    // In two parts, so that the pale top carries on over the highest slot
    stripes(b, 'stone', from, to, [pale], above - pale, openings);
    stripes(b, 'stone', from, to, [above], top - above, openings);
  }
  b.flat('gravel', ring, top);
}

function pier(b, x, z, top, size = PIER) {
  b.box('brick', x - size / 2, x + size / 2, 0, top, z - size / 2, z + size / 2, { topLayer: 'limestone' });
  for (const y of [0, top * 0.45, top - 0.5]) b.box('limestone', x - size / 2 - 0.04, x + size / 2 + 0.04, y, y + 0.5, z - size / 2 - 0.04, z + size / 2 + 0.04);
  return solid(rectangle(x - size / 2, x + size / 2, z - size / 2, z + size / 2).map(([px, pz]) => b.toScene(px, pz)), -Infinity, top);
}

export function buildLeavey({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const m = MAIN, length = m.z1 - m.z0;

  // ----- Main block -----
  const bayStretch = [BAY.z0 - m.z0 - 0.6, BAY.z1 - m.z0 + 0.6];
  striped(b, [m.x0, m.z0], [m.x0, m.z1], 0, EAVE, libraryWindows(length, bayStretch, [23.6, 36.6])); // south
  // The north wall also has ground-floor windows, either side of the stair bay and a service door
  const ground = [...Array.from({ length: 11 }, (_, k) => 38.6 - 3.45 * k), ...Array.from({ length: 6 }, (_, k) => 54.9 + 3.45 * k)]
    .map((at) => ({ at, y: 1.3, w: 2.0, h: 2.2, depth: 0.3, reveal: 'stone', barLayer: 'white', bars: { across: 2, up: 2 } }));
  const service = { ...EXIT, at: 51.4, w: 1.7, h: 2.6, bars: { across: 2, up: 1 } };
  striped(b, [m.x1, m.z1], [m.x1, m.z0], 0, EAVE, [...libraryWindows(length, [length - bayStretch[1] - 1, length - bayStretch[0] + 1], [39.3, 49.8]), ...ground, service]); // north
  endWall(b, [m.x0, m.z1], [m.x1, m.z1], 9.9); // east
  endWall(b, [m.x1, m.z0], [m.x0, m.z0], 8.0); // west
  b.gableRoof(m.x0, m.x1, m.z0, m.z1, EAVE, RIDGE - EAVE, { ridge: 'z', overhang: 0.9, gable: 'brick' });
  b.box('tile', 231.0, 235.2, RIDGE - 2.6, 25.2, 131.0, 150.0); // the red plant room on the ridge

  // The gabled stone bay over the entrance, with LEAVEY LIBRARY under its gable
  const big = (y, h) => ({ at: (BAY.z1 - BAY.z0) / 2, y, w: 4.6, h, depth: 0.35, reveal: 'limestone', bars: { across: 3, up: 2 }, barLayer: 'limestone', barWidth: 0.12 });
  wall(b, 'stone', [BAY.x0, BAY.z0], [BAY.x0, BAY.z1], 0, EAVE, [big(BASE + 1.2, 3.1), big(BASE + FLOOR + 1.2, 3.1), big(15.1, 2.7)]);
  wall(b, 'stone', [m.x0, BAY.z0], [BAY.x0, BAY.z0], 0, EAVE);
  wall(b, 'stone', [BAY.x0, BAY.z1], [m.x0, BAY.z1], 0, EAVE);
  b.gableRoof(BAY.x0, (m.x0 + m.x1) / 2, BAY.z0, BAY.z1, EAVE, 3.4, { ridge: 'x', overhang: 0.7, gable: 'stone' });
  b.sign('LEAVEY', [BAY.x0, DOOR - 1.3], [BAY.x0, DOOR + 1.3], 19.2, 19.8, '#5A5248');
  b.sign('LIBRARY', [BAY.x0, DOOR - 1.5], [BAY.x0, DOOR + 1.5], 18.4, 19.0, '#5A5248');

  stairBay(b);

  // ----- One-story base in front, with the entrance doors -----
  const doors = [{ at: DOOR - 130.1, y: 0, w: 3.4, h: 3.0, depth: 0.4, reveal: 'limestone', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' }];
  striped(b, [217.5, 130.1], [217.5, m.z1], 0, BASE, doors);
  striped(b, [217.4, m.z0], [217.4, 130.1], 0, BASE);
  // At each end a small alcove, open to the sky, lies between the base and the
  // main block, with an exit door in its back wall (footprint; entrances 128 and 255)
  const west = { x: 222.0, z: 112.4 }, east = { x: 222.4, z: 183.0 };
  const exit = (at) => [{ ...EXIT, at, w: 1.1, h: 2.3 }];
  striped(b, [west.x, m.z0], [217.4, m.z0], 0, BASE);
  striped(b, [west.x, west.z], [west.x, m.z0], 0, BASE);
  striped(b, [m.x0, west.z], [west.x, west.z], 0, BASE, exit(1.7));
  striped(b, [217.5, m.z1], [east.x, m.z1], 0, BASE);
  striped(b, [east.x, m.z1], [east.x, east.z], 0, BASE);
  striped(b, [east.x, east.z], [m.x0, east.z], 0, BASE, exit(1.0));
  b.flat('gravel', [[217.4, m.z0], [west.x, m.z0], [west.x, west.z], [m.x0, west.z], [m.x0, east.z], [east.x, east.z], [east.x, m.z1], [217.4, m.z1]], BASE);
  for (const z0 of [150.8, 161.7, 172.7]) b.box('stone', 215.6, 217.5, 0, BASE, z0, z0 + 8.5, { skip: 'right', topLayer: 'gravel' });

  // ----- The low tile-roofed wing at the south-west corner -----
  const w = { x0: 202.6, x1: 217.4, z0: 114.3, z1: 130.1 };
  const small = (n, len) => row(n, 1, len - 1, { y: 1.2, w: 1.6, h: 1.9, depth: 0.25, reveal: 'stone', bars: { across: 2, up: 1 } });
  striped(b, [w.x0, w.z0], [w.x0, w.z1], 0, 4.8, small(3, w.z1 - w.z0));
  striped(b, [w.x0, w.z1], [w.x1, w.z1], 0, 4.8, small(3, w.x1 - w.x0));
  striped(b, [w.x1, w.z0], [w.x0, w.z0], 0, 4.8, small(3, w.x1 - w.x0));
  b.gableRoof(w.x0, w.x1, w.z0, w.z1, 4.8, 3.5, { ridge: 'x', overhang: 0.5, gable: 'stone' });

  // ----- Entrance porch: a tiled gable on four striped piers -----
  const p = PORCH, collision = [...record.polygons.flat()];
  for (const x of [p.x0 + PIER / 2, p.x1 - PIER / 2 - 0.3]) for (const z of [p.z0 + PIER / 2, p.z1 - PIER / 2]) collision.push(pier(b, x, z, p.top - 0.7));
  b.box('limestone', p.x0, p.x1, p.top - 0.7, p.top, p.z0, p.z1, { bottom: true });
  collision.push(boxSolid(b, p.x0, p.x1, p.z0, p.z1, p.top - 0.7, p.top + 2.0)); // the lintel and gable over the porch
  b.gableRoof(p.x0, p.x1, p.z0, p.z1, p.top, 2.0, { ridge: 'x', overhang: 0.6, gable: 'white' });
  b.sign('LEAVEY LIBRARY', [p.x0, DOOR - 2.2], [p.x0, DOOR + 2.2], p.top - 0.58, p.top - 0.14, '#5A5248');

  // ----- The open frame along the front of the base -----
  // Broad striped piers carry a level grid of pale beams with open sky
  // between them (it is not a roof). Stone planters with hedges fill the
  // gaps between the piers.
  const g = PERGOLA, back = 217.5, front = g.x - 1.5;
  const z0 = g.zs[1], z1 = g.zs[g.zs.length - 1];
  for (const z of g.zs) collision.push(pier(b, g.x, z, g.top, g.pier));
  for (const x of [front, g.x, back - 0.3]) b.box('castStone', x - 0.14, x + 0.14, g.top, g.top + 0.32, z0 - 1, z1 + 0.6, { bottom: true });
  for (let z = z0 - 0.75; z <= z1 + 0.4; z += 1.5) b.box('castStone', front - 0.3, back, g.top + 0.32, g.top + 0.5, z - 0.07, z + 0.07, { bottom: true });
  for (let i = 1; i < g.zs.length - 1; i++) {
    const a = g.zs[i] + g.pier / 2 + 0.15, c = g.zs[i + 1] - g.pier / 2 - 0.15;
    b.box('castStone', g.x - 0.55, g.x + 0.55, 0, 0.45, a + 0.5, c - 0.5); // foot
    b.box('castStone', g.x - 0.8, g.x + 0.8, 0.45, 1.3, a, c, { bottom: true }); // trough
    b.box('hedge', g.x - 0.65, g.x + 0.65, 1.3, 1.65, a + 0.15, c - 0.15);
    collision.push(boxSolid(b, g.x - 0.8, g.x + 0.8, a, c, -Infinity, 1.65)); // trough and hedge: 0.85 m above the terrace
  }
  const t = terrace(b);
  collision.push(...t.collision);
  return { height: 25.2, collision, walk: t.walk };
}

// The paved terrace in front of the base, its stone edge and its two flights
function terrace(b) {
  const T = TERRACE, top = T.top, n = T.notch;
  const scene = (x0, x1, z0, z1) => rectangle(x0, x1, z0, z1).map(([x, z]) => b.toScene(x, z));
  const parts = [[T.x0, T.x1, n.z, T.z1], [n.x, T.x1, T.z0, n.z]];
  for (const [x0, x1, z0, z1] of parts) b.box('limestone', x0, x1, 0, top, z0, z1, { topLayer: 'paving' });
  const walk = parts.map(([x0, x1, z0, z1]) => ({ ring: scene(x0, x1, z0, z1), y: top }));
  const collision = [];
  // Flights: down from the terrace toward -x at the porch, and toward +z at the east end
  const F = FLIGHT, rise = top / F.steps, reach = F.steps * F.run;
  const porch = [PORCH.z0, PORCH.z1];
  for (let i = 0; i < F.steps - 1; i++) b.box('limestone', n.x - (i + 1) * F.run, n.x - i * F.run, 0, top - (i + 1) * rise, porch[0], porch[1], { skip: 'right', topLayer: 'paving' });
  const east = [T.x0 + 1.0, T.x1 - 1.0];
  for (let i = 0; i < F.steps - 1; i++) b.box('limestone', east[0], east[1], 0, top - (i + 1) * rise, T.z1 + i * F.run, T.z1 + (i + 1) * F.run, { skip: 'back', topLayer: 'paving' });
  walk.push(
    { ring: scene(n.x - reach, n.x, porch[0], porch[1]), ramp: { from: b.toScene(n.x - reach, DOOR), to: b.toScene(n.x, DOOR), y0: 0, y1: top } },
    { ring: scene(east[0], east[1], T.z1, T.z1 + reach), ramp: { from: b.toScene((east[0] + east[1]) / 2, T.z1 + reach), to: b.toScene((east[0] + east[1]) / 2, T.z1), y0: 0, y1: top } },
  );
  // Stone cheek walls beside each flight
  for (const z of [porch[0] - F.cheek, porch[1]]) {
    b.box('limestone', n.x - reach, n.x, 0, top + 0.35, z, z + F.cheek);
    collision.push(solid(scene(n.x - reach, n.x, z, z + F.cheek), -Infinity, top + 0.35));
  }
  for (const x of [east[0] - F.cheek, east[1]]) {
    b.box('limestone', x, x + F.cheek, 0, top + 0.35, T.z1, T.z1 + reach);
    collision.push(solid(scene(x, x + F.cheek, T.z1, T.z1 + reach), -Infinity, top + 0.35));
  }
  // A low stone parapet along the open edges, broken at the flights
  const P = 0.3, H = top + 0.45;
  const edges = [
    [T.x0, T.x0 + P, n.z, T.z1], // the long front
    [n.x, n.x + P, T.z0, porch[0]], [n.x, n.x + P, porch[1], n.z], // beside the porch flight
    [T.x0, n.x + P, n.z - P, n.z], // the step in the edge
    [n.x, T.x1, T.z0, T.z0 + P], // the west end
    [T.x0, east[0], T.z1 - P, T.z1], [east[1], T.x1, T.z1 - P, T.z1], // the east end, beside its flight
  ];
  for (const [x0, x1, z0, z1] of edges) {
    b.box('limestone', x0, x1, top, H, z0, z1);
    collision.push(solid(scene(x0, x1, z0, z1), -Infinity, H)); // 0.45 m above the terrace: jumpable
  }
  return { walk, collision };
}
