// The Colich Track & Field Center (USC code CTF, opened 2022) at the
// south-west corner of Allyson Felix Field. Built from USC's photographs (see
// LANDMARKS.md), USC's footprint, and the 2023-24 LiDAR (12.8 m roof, 13.6 m
// at the highest; USC's record gives 4.5 m from its floor count):
//   * red-brown brick walls on a cast-stone base, cast-stone bands and a
//     coping with a red tile edge, tall windows in stone surrounds;
//   * the entrance: a cast-stone pavilion with a tall pointed arch, glazed,
//     on the corner where USC's survey has the main door (BuildingEntrance
//     1334), with steps.
// Campus-grid meters (x north, z east).
import { Builder } from './kit.js';
import { wall, row } from './kit-walls.js';
import { wallsAround, signedArea } from './village.js';
import { CAMPUS_GRID } from './campus-grid.js';

const TOP = 12.8, BASE = 1.0, BAND = [4.4, 8.6];
const DOOR = [[-7.6, -355.7], [-5.2, -358.2]]; // the corner face with the main door

export function buildColich({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const g = new Builder(layers, CAMPUS_GRID, index);
  const zones = [[0, BASE, 'castStone'], [BASE, BAND[0], 'brick'], [BAND[0], BAND[0] + 0.35, 'castStone'], [BAND[0] + 0.35, BAND[1], 'brick'], [BAND[1], BAND[1] + 0.35, 'castStone'], [BAND[1] + 0.35, TOP - 0.5, 'brick'], [TOP - 0.5, TOP, 'castStone']];
  const door = DOOR.map(([x, z]) => g.toScene(x, z));
  const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.4;
  const isDoor = (p, q) => (near(p, door[0]) && near(q, door[1])) || (near(p, door[1]) && near(q, door[0]));
  const windows = (length) => {
    const n = Math.floor((length - 1) / 3.2);
    if (n < 1) return [];
    const w = (y, h) => row(n, 0.5, length - 0.5, { y, w: 1.3, h, depth: 0.25, frame: 0.18, frameLayer: 'castStone', reveal: 'castStone', bars: { across: 2, up: 3 }, barLayer: 'darkFrame' });
    return [...w(1.4, 2.6), ...w(BAND[0] + 0.8, 3.0), ...w(BAND[1] + 0.8, 2.8)];
  };
  for (const [outer] of record.polygons) {
    wallsAround(b, zones, outer, false, windows, isDoor);
    b.flat('gravel', outer.map((p) => [p.x, p.z]), TOP - 0.3);
    // the red tile edge along the coping, all round
    const ordered = signedArea(outer) > 0 ? [...outer].reverse() : outer;
    for (let i = 0; i < ordered.length; i++) {
      const p = ordered[i], q = ordered[(i + 1) % ordered.length], len = Math.hypot(q.x - p.x, q.z - p.z);
      if (len < 0.3) continue;
      const ox = -(q.z - p.z) / len * 0.35, oz = (q.x - p.x) / len * 0.35;
      b.quad('tile', [p.x, TOP, p.z], [q.x, TOP, q.z], [q.x + ox, TOP - 0.35, q.z + oz], [p.x + ox, TOP - 0.35, p.z + oz], [ox, 0.6, oz]);
    }
  }
  // The entrance pavilion: cast stone, standing out from the corner, a tall pointed arch
  const [p0, p1] = DOOR, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const ux = (p1[0] - p0[0]) / len, uz = (p1[1] - p0[1]) / len, ox = uz, oz = -ux; // outward: away from the building (it lies to the north-east)
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], half = 3.6, out = 1.4;
  const at = (s, t) => [mid[0] + ux * s + ox * t, mid[1] + uz * s + oz * t];
  const fa = at(-half, out), fb = at(half, out), ba = at(-half, -0.2), bb = at(half, -0.2);
  const zonesP = [[0, BASE, 'castStone'], [BASE, TOP + 0.9, 'limestone']];
  for (const [y0, y1, layer] of zonesP) {
    // the kit puts the outside on the right of from -> to
    wall(g, layer, fb, fa, y0, y1, y0 === 0 ? [] : [{ at: half, y: 0, w: 3.4, h: 7.6, arch: 'pointed', depth: 0.7, fill: 'glassLight', reveal: 'limestone', frame: 0.4, frameLayer: 'castStone', bars: { across: 3, up: 4 }, barLayer: 'darkFrame' }]);
    wall(g, layer, fa, ba, y0, y1, []);
    wall(g, layer, bb, fb, y0, y1, []);
  }
  g.flat('gravel', [fa, fb, bb, ba], TOP + 0.9);
  // steps up to the door
  for (let i = 0; i < 3; i++) { const t0 = out + 0.35 * i, t1 = t0 + 0.35; g.prism('castStone', [at(-1.8, t0), at(1.8, t0), at(1.8, t1), at(-1.8, t1)], 0, 0.45 - i * 0.15); }
  const scene = (p) => { const s = g.toScene(p[0], p[1]); return { x: s.x, z: s.z }; };
  // Only the pavilion's two sides block walking: the arched doorway between them stays open to the door
  const sideA = [at(-half, out), at(-1.75, out), at(-1.75, -0.2), at(-half, -0.2)], sideB = [at(1.75, out), at(half, out), at(half, -0.2), at(1.75, -0.2)];
  return { height: TOP + 0.9, collision: [...record.polygons.flat(), sideA.map(scene), sideB.map(scene)] };
}
