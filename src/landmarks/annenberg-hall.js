// Wallis Annenberg Hall (USC code ANN; Harley Ellis Devereaux, opened 2014),
// the Collegiate Gothic home of USC Annenberg beside the bookstore. Built
// from the photograph on Wikimedia Commons (see LANDMARKS.md): five floors
// of brick with pale limestone trim,
//   * pointed-arch windows in stone surrounds on the ground floor and again
//     across the top floor, grouped rectangular windows with stone mullions
//     on the three floors between, stone string courses between floors;
//   * a stone parapet with gabled peaks over the bays;
//   * at the plaza corner (the jog in USC's footprint, where its surveyed
//     doors are) a limestone entrance bay: two tall pointed arches, glazed,
//     with the hall's name above, and a taller stone tower bay on the corner.
// The footprint and the 24 m height come from USC's records.
import { Builder } from './kit.js';
import { row, stripes } from './kit-walls.js';
import { wallsAround } from './village.js';
import { withChain } from './outline-cut.js';
import { CAMPUS_GRID } from './campus-grid.js';

const FLOOR = [0, 5.4, 10.0, 14.6, 19.0]; // where each floor starts
const BASE = 1.0, PARAPET = 23.0, ROOF_DROP = 0.6; // the flat roof sits this far below the parapet's top
// The limestone entrance bay at the plaza corner, campus-grid meters, in order
// along the building's edge. USC's footprint zigzags here in half-meter jogs;
// the bay's straight faces replace that stretch of it for the walls, the roof,
// and walking alike.
const BAY = [[-38.0, -163.2], [-35.8, -160.8], [-28.1, -161.8], [-28.4, -159.8], [-29.1, -154.1]];

export function buildAnnenbergHall({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const g = new Builder(layers, CAMPUS_GRID, index);
  const top = record.height; // 24 m
  const zones = [[0, BASE, 'stone'], [BASE, PARAPET, 'brick'], [PARAPET, top, 'limestone']];
  const bay = BAY.map(([x, z]) => g.toScene(x, z));
  const near = (p, r) => Math.hypot(p.x - r.x, p.z - r.z) < 0.05;
  // A wall belongs to the bay when its two ends are neighbouring bay corners
  const isBay = (p, q) => bay.some((r, i) => i < bay.length - 1 && ((near(p, r) && near(q, bay[i + 1])) || (near(q, r) && near(p, bay[i + 1]))));

  const windows = (length) => {
    const bays = Math.floor((length - 1.0) / 4.4);
    if (bays < 1) return [];
    const pointed = (y, h) => row(bays, 0.5, length - 0.5, { y, w: 2.1, h, arch: 'pointed', depth: 0.35, frame: 0.28, frameLayer: 'limestone', reveal: 'limestone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' });
    const grouped = (y) => row(bays, 0.5, length - 0.5, { y, w: 2.9, h: 2.5, depth: 0.3, frame: 0.25, frameLayer: 'limestone', reveal: 'limestone', bars: { across: 3, up: 1 }, barLayer: 'limestone', barWidth: 0.09 });
    return [...pointed(1.2, 3.6), ...grouped(FLOOR[1] + 1.2), ...grouped(FLOOR[2] + 1.2), ...grouped(FLOOR[3] + 1.2), ...pointed(FLOOR[4] + 0.8, 3.3)];
  };
  // The bay: two tall glazed pointed arches on its long face, a door on the short ones
  const bayOpenings = (length) => length > 6
    ? [...row(2, 0.5, length - 0.5, { y: 0, w: 2.6, h: 8.4, arch: 'pointed', depth: 0.6, fill: 'glassLight', reveal: 'limestone', bars: { across: 2, up: 4 }, barLayer: 'darkFrame' }),
      ...row(2, 0.5, length - 0.5, { y: FLOOR[2] + 1.2, w: 2.6, h: 2.5, depth: 0.3, reveal: 'limestone', bars: { across: 3, up: 1 }, barLayer: 'limestone', barWidth: 0.09 }),
      ...row(2, 0.5, length - 0.5, { y: FLOOR[3] + 1.2, w: 2.6, h: 2.5, depth: 0.3, reveal: 'limestone', bars: { across: 3, up: 1 }, barLayer: 'limestone', barWidth: 0.09 }),
      ...row(2, 0.5, length - 0.5, { y: FLOOR[4] + 0.8, w: 2.1, h: 3.3, arch: 'pointed', depth: 0.35, reveal: 'limestone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' })]
    : length > 1.5
      ? [{ at: length / 2, y: 0, w: 1.6, h: 3.2, depth: 0.5, fill: 'glassLight', reveal: 'limestone', bars: { across: 1, up: 1 }, barLayer: 'darkFrame' }, ...[1, 2, 3, 4].map((f) => ({ at: length / 2, y: FLOOR[f] + 1.4, w: 1.0, h: 2.2, depth: 0.3, reveal: 'limestone' }))]
      : [];

  const outlines = [];
  for (const [outer, ...holes] of record.polygons) {
    const ring = withChain(outer, bay);
    outlines.push(ring, ...holes);
    wallsAround(b, zones, ring, false, windows, isBay); // brick, all but the bay
    wallsAround(b, [[0, top, 'limestone']], ring, false, bayOpenings, (p, q) => !isBay(p, q)); // the bay
    for (const hole of holes) wallsAround(b, zones, hole, true, windows);
    // The parapet's inner face, seen from above across the roof
    wallsAround(b, [[top - ROOF_DROP, top, 'limestone']], ring, true, () => []);
    // String courses between the floors, and gable peaks: near the ends of the
    // long brick walls, and over the bay's faces (as in the photograph)
    const cw = ringClockwise(ring);
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      const [from, to] = cw ? [p, q] : [q, p], length = Math.hypot(to.x - from.x, to.z - from.z);
      if (isBay(p, q)) {
        if (length > 5) gable(b, [from.x, from.z], [to.x, to.z], length / 2, Math.min(3, length / 2 - 0.4), top, 2.6);
        if (length > 6) b.sign('WALLIS ANNENBERG HALL', [from.x + (to.x - from.x) * 0.08, from.z + (to.z - from.z) * 0.08], [from.x + (to.x - from.x) * 0.8, from.z + (to.z - from.z) * 0.8], 9.3, 9.8, '#8C7E68');
        continue;
      }
      if (length < 3) continue;
      stripes(b, 'limestone', [from.x, from.z], [to.x, to.z], [FLOOR[1] - 0.4, FLOOR[2] - 0.4, FLOOR[3] - 0.4, FLOOR[4] - 0.4], 0.3, []);
      const bays = Math.floor((length - 1.0) / 4.4);
      for (const o of row(bays, 0.5, length - 0.5, {})) if (bays >= 2 && (o.at < 5 || o.at > length - 5)) gable(b, [from.x, from.z], [to.x, to.z], o.at, 2.2, top, 1.6);
    }
    b.flat('gravel', ring.map((p) => [p.x, p.z]), top - ROOF_DROP);
  }
  return { height: top, collision: outlines };
}

// A gabled peak of stone rising from the parapet at `at` meters along the wall
function gable(b, from, to, at, half, y, rise) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const out = [-dz, 0, dx];
  const p = (s, yy, t) => [from[0] + dx * s - out[0] * t, yy, from[1] + dz * s - out[2] * t, s, yy];
  for (const [t, n] of [[-0.08, out], [0.3, out.map((v) => -v)]]) {
    const a = p(at - half, y, t), c = p(at + half, y, t), apex = p(at, y + rise, t);
    if (t < 0) b.tri('limestone', a, c, apex, n); else b.tri('limestone', c, a, apex, n);
  }
  // the sloping tops
  for (const side of [-1, 1]) {
    const lo = p(at + side * half, y, -0.08), lo2 = p(at + side * half, y, 0.3), hi = p(at, y + rise, -0.08), hi2 = p(at, y + rise, 0.3);
    const n = [out[0] * 0 + dx * side * 0.6, 0.8, dz * side * 0.6];
    if (side < 0) b.quad('limestone', lo, hi, hi2, lo2, n); else b.quad('limestone', hi, lo, lo2, hi2, n);
  }
}
const ringClockwise = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + (q.x - p.x) * (q.z + p.z); }, 0) > 0;
