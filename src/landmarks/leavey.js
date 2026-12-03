// Leavey Library (USC code LVL). Built from the four photographs listed in
// LANDMARKS.md, USC's footprint, and LiDAR heights. USC's footprint covers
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
// The north and west walls are not in any photograph: they repeat the
// south wall's windows, which is a guess.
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

// Brick wall with pale stone stripes: a broad band at each floor and thin courses between
function striped(b, from, to, y0, y1, openings = []) {
  wall(b, 'brick', from, to, y0, y1, openings);
  const thin = [], broad = [];
  for (let y = y0 + 0.6; y < y1 - 0.3; y += 1.05) thin.push(y);
  for (let y = BASE; y < y1 - 0.5; y += FLOOR) if (y >= y0) broad.push(y - 0.45);
  stripes(b, 'stone', from, to, thin, 0.3, openings);
  stripes(b, 'stone', from, to, broad, 0.9, openings);
  if (y1 >= EAVE) stripes(b, 'stone', from, to, [EAVE - 1.3], 1.3, openings);
}

// Windows of one long wall: pairs on the two middle floors, a strip of small
// lights under the eaves. skip: [s0, s1] stretch to leave clear.
function libraryWindows(length, skip = [0, 0]) {
  const bays = Math.floor(length / 7.4);
  const pane = { depth: 0.3, reveal: 'stone', barLayer: 'limestone', barWidth: 0.09 };
  const all = [
    ...row(bays * 2, 0.8, length - 0.8, { ...pane, y: BASE + 1.3, w: 2.1, h: 2.5, bars: { across: 2, up: 1 } }),
    ...row(bays * 2, 0.8, length - 0.8, { ...pane, y: BASE + FLOOR + 1.3, w: 2.1, h: 2.5, bars: { across: 2, up: 1 } }),
    ...row(bays, 0.8, length - 0.8, { ...pane, y: BASE + FLOOR * 2 + 1.5, w: 5.2, h: 1.6, bars: { across: 5, up: 1 } }),
  ];
  return all.filter((o) => o.at + o.w / 2 < skip[0] || o.at - o.w / 2 > skip[1]);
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
  striped(b, [m.x0, m.z0], [m.x0, m.z1], 0, EAVE, libraryWindows(length, bayStretch)); // south
  striped(b, [m.x1, m.z1], [m.x1, m.z0], 0, EAVE, libraryWindows(length, [length - bayStretch[1] - 1, length - bayStretch[0] + 1])); // north
  const end = row(2, 2, m.x1 - m.x0 - 2, { y: BASE + 1.3, w: 2.1, h: 2.5, depth: 0.3, reveal: 'stone', bars: { across: 2, up: 1 }, barLayer: 'limestone' });
  const ends = [...end, ...end.map((o) => ({ ...o, y: o.y + FLOOR })), ...end.map((o) => ({ ...o, y: o.y + FLOOR * 2 + 0.3, h: 1.6 }))];
  striped(b, [m.x0, m.z1], [m.x1, m.z1], 0, EAVE, ends); // east gable end
  striped(b, [m.x1, m.z0], [m.x0, m.z0], 0, EAVE, ends); // west gable end
  b.gableRoof(m.x0, m.x1, m.z0, m.z1, EAVE, RIDGE - EAVE, { ridge: 'z', overhang: 0.9, gable: 'brick' });
  b.box('tile', 231.0, 235.2, RIDGE - 2.6, 25.2, 131.0, 150.0); // the red plant room on the ridge

  // The gabled stone bay over the entrance, with LEAVEY LIBRARY under its gable
  const big = (y, h) => ({ at: (BAY.z1 - BAY.z0) / 2, y, w: 4.6, h, depth: 0.35, reveal: 'limestone', bars: { across: 3, up: 2 }, barLayer: 'limestone', barWidth: 0.12 });
  wall(b, 'stone', [BAY.x0, BAY.z0], [BAY.x0, BAY.z1], 0, EAVE, [big(BASE + 1.2, 3.1), big(BASE + FLOOR + 1.2, 3.1)]);
  wall(b, 'stone', [m.x0, BAY.z0], [BAY.x0, BAY.z0], 0, EAVE);
  wall(b, 'stone', [BAY.x0, BAY.z1], [m.x0, BAY.z1], 0, EAVE);
  b.gableRoof(BAY.x0, (m.x0 + m.x1) / 2, BAY.z0, BAY.z1, EAVE, 3.4, { ridge: 'x', overhang: 0.7, gable: 'stone' });
  b.sign('LEAVEY', [BAY.x0, DOOR - 1.5], [BAY.x0, DOOR + 1.5], 17.6, 18.4, '#5A5248');
  b.sign('LIBRARY', [BAY.x0, DOOR - 1.7], [BAY.x0, DOOR + 1.7], 16.6, 17.4, '#5A5248');

  // The half-round stair bay on the north side (footprint outline; survey: 18.1 m)
  b.prism('stone', [[241, 137.7], [242.6, 136.7], [244.6, 136.7], [246.3, 137.7], [247.3, 139.4], [247.3, 141.3], [246.3, 143], [244.6, 144], [242.7, 144], [241, 143.1]], 0, 18.1, { capLayer: 'gravel' });

  // ----- One-story base in front, with the entrance doors -----
  const doors = [{ at: DOOR - 130.1, y: 0, w: 3.4, h: 3.0, depth: 0.4, reveal: 'limestone', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' }];
  striped(b, [217.5, 130.1], [217.5, m.z1], 0, BASE, doors);
  striped(b, [217.5, m.z1], [m.x0, m.z1], 0, BASE);
  striped(b, [217.4, m.z0], [217.4, 130.1], 0, BASE);
  striped(b, [m.x0, m.z0], [217.4, m.z0], 0, BASE);
  b.flat('gravel', rectangle(217.4, m.x0, m.z0, m.z1), BASE);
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
  // Broad striped piers carry a level grid of dark beams with open sky
  // between them (it is not a roof). Stone planters with hedges fill the
  // gaps between the piers.
  const g = PERGOLA, back = 217.5, front = g.x - 1.5;
  const z0 = g.zs[1], z1 = g.zs[g.zs.length - 1];
  for (const z of g.zs) collision.push(pier(b, g.x, z, g.top, g.pier));
  for (const x of [front, g.x, back - 0.3]) b.box('darkStone', x - 0.14, x + 0.14, g.top, g.top + 0.32, z0 - 1, z1 + 0.6, { bottom: true });
  for (let z = z0 - 0.75; z <= z1 + 0.4; z += 1.5) b.box('darkStone', front - 0.3, back, g.top + 0.32, g.top + 0.5, z - 0.07, z + 0.07, { bottom: true });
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
