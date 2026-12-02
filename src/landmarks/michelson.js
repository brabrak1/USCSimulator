// Michelson Hall, the USC Michelson Center for Convergent Bioscience (USC
// code MCB; HOK, opened 2017). Built from the architects' photographs (see
// LANDMARKS.md): a four-story brick block in a Collegiate Gothic dress with
//   * a pale stone base course and a stone band under the top floor;
//   * tall rectangular windows in stone surrounds on the lower floors, the
//     ground floor's slightly larger;
//   * a close row of small round-arched windows across the top floor, under
//     a brick corbel band and a dark overhanging eave;
//   * at the entrance court (the notch in USC's footprint on the campus-east
//     side) a screen of three tall pointed arches with lettering above, the
//     porch open behind them.
// The footprint and height come from USC's records; floor heights, window
// counts, and the arches' size are read off the photographs.
import { Builder, rectangle } from './kit.js';
import { wall, row, stripes } from './kit-walls.js';
import { wallsAround, signedArea } from './village.js';
import { withChain } from './outline-cut.js';
import { CAMPUS_GRID } from './campus-grid.js';

// The entrance court, campus-grid meters: the arcade's front runs from x0 to x1
// along z; behind it USC's footprint has a deep notch, the porch. Above the
// porch the building is whole: the court is roofed over at the top.
const COURT = { x0: -77.6, x1: -56.6, z: -378.4, depth: 1.3, back: -381.1 };
const BASE = 1.3, BAND = 10.6, TOP = 14.0;
const PORCH = 9.9; // the porch ceiling, just over the arches' points (9.6 m)
const EAVE = { out: 0.7, below: 0.05, above: 0.35 }; // the dark eave slab: overhang, and how far below/above the wall top
const WINDOW = (y, h) => ({ y, w: 1.5, h, depth: 0.3, frame: 0.22, frameLayer: 'limestone', reveal: 'limestone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' });
const SMALL_ARCHED = { y: 11.2, w: 0.85, h: 1.9, arch: 'round', depth: 0.25, frame: 0.12, frameLayer: 'limestone', reveal: 'limestone' };

export function buildMichelson({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // scene meters for the footprint walls
  const g = new Builder(layers, CAMPUS_GRID, index); // campus-grid meters for the entrance
  const top = record.height; // 14.6 m
  const zones = [[0, BASE, 'stone'], [BASE, TOP, 'brick'], [TOP, top, 'darkStone']];
  const porchZones = [[0, BASE, 'stone'], [BASE, PORCH, 'brick']];
  const { x0, x1, z, depth, back } = COURT;
  const at = (x, zz) => g.toScene(x, zz);
  const near = (p, r) => Math.hypot(p.x - r.x, p.z - r.z) < 0.05;
  const mouth = [at(x0, z), at(x1, z)];
  const isMouth = (p, q) => (near(p, mouth[0]) && near(q, mouth[1])) || (near(p, mouth[1]) && near(q, mouth[0]));
  const screenBack = [at(x0, z - depth), at(x1, z - depth)];
  const isScreenBack = (p, q) => (near(p, screenBack[0]) && near(q, screenBack[1])) || (near(p, screenBack[1]) && near(q, screenBack[0]));

  const windows = (length) => {
    const bays = Math.floor((length - 1.2) / 4.2);
    const small = Math.floor((length - 0.8) / 1.65);
    const lower = bays < 1 ? [] : [WINDOW(1.8, 2.9), WINDOW(5.1, 2.6), WINDOW(8.0, 2.4)].flatMap((o) => row(bays, 0.6, length - 0.6, o));
    return [...lower, ...(small < 1 ? [] : row(small, 0.4, length - 0.4, SMALL_ARCHED))];
  };

  const [outer, ...pieces] = record.polygons.map((polygon) => polygon[0]); // the block, then two small pieces in the porch
  // The block above the porch: the footprint with the notch closed off along the arcade's front
  const whole = withChain(outer, [at(x1, back), at(x1, z), at(x0, z), at(x0, back)], at((x0 + x1) / 2, back - 4));
  // The porch: from the back of the arcade's piers to the notch's walls
  const notch = withChain(outer, [at(x1, back), at(x0, back)], at((x0 + x1) / 2, back - 4)); // the footprint without the notch...
  const porch = porchOutline(outer, notch, [at(x0, z - depth), at(x1, z - depth)]); // ...tells which corners are the notch's

  // Outside walls of the whole block; the arcade's front is drawn below
  wallsAround(b, zones, whole, false, windows, isMouth);
  // Stone band under the top floor and the brick corbel course under the eave, all round
  const outside = outsideRight(whole);
  for (const [p, q] of outside) {
    if (isMouth(p, q)) continue;
    stripes(b, 'limestone', [p.x, p.z], [q.x, q.z], [BAND], 0.35, []);
    stripes(b, 'brickPlain', [p.x, p.z], [q.x, q.z], [TOP - 0.55], 0.3, []);
  }
  // The roof over everything, including the porch: the dark eave slab, standing proud of the walls
  const eave = grow(whole, EAVE.out);
  b.prism('darkStone', eave, top - EAVE.below, top + EAVE.above, { cap: true });
  b.flat('darkStone', eave, top - EAVE.below, -1); // its underside, seen from the street

  // The arcade: three tall pointed arches, lettered above, open into the porch
  const width = x1 - x0, arch = 5.6, pier = 1.2, end = (width - 3 * arch - 2 * pier) / 2;
  const centers = [0, 1, 2].map((i) => end + arch / 2 + i * (arch + pier));
  const arches = centers.map((c) => ({ at: c, y: 0, w: arch, h: 9.6, arch: 'pointed', depth, fill: null, reveal: 'brick', frame: 0.35, frameLayer: 'limestone' }));
  // One brick wall with the arches cut right down to the ground (outside is
  // campus east, +z); the stone base is laid over it and stops at each arch
  wall(g, 'brick', [x0, z], [x1, z], 0, TOP, [...arches, ...row(Math.floor(width / 1.65), 0.5, width - 0.5, SMALL_ARCHED)]);
  wall(g, 'darkStone', [x0, z], [x1, z], TOP, top, []);
  stripes(g, 'stone', [x0, z], [x1, z], [0], BASE, arches);
  stripes(g, 'limestone', [x0, z], [x1, z], [4.2, BAND], 0.35, arches);
  g.sign('MICHELSON HALL', [x0 + width / 2 - 5.2, z], [x0 + width / 2 + 5.2, z], 10.0, 10.55, '#8C7E68');
  // ...and the same arches seen from inside the porch, where the piers end
  wall(g, 'brick', [x1, z - depth], [x0, z - depth], 0, PORCH, arches.map((o) => ({ ...o, at: width - o.at, depth: 0.01, frame: 0 })));

  // The porch: walls with tall glazed windows and doors behind the arches, a
  // ceiling under the floors above, and two piers standing in it
  wallsAround(b, porchZones, porch, true, (length) => (length > 4.5 ? row(Math.floor(length / 4.5), 0.4, length - 0.4, { y: 0, w: 2.6, h: 8.2, arch: 'pointed', depth: 0.3, fill: 'glass', reveal: 'limestone', bars: { across: 2, up: 4 }, barLayer: 'darkFrame' }) : []), isScreenBack);
  b.flat('brickPlain', porch.map((p) => [p.x, p.z]), PORCH, -1);
  for (const piece of pieces) wallsAround(b, porchZones, piece, false, () => []);

  // Walking: the footprint (the porch is open), plus the arcade's piers
  const pierRings = [[x0, x0 + end], [x1 - end, x1], ...[0, 1].map((i) => [x0 + end + arch * (i + 1) + pier * i, x0 + end + arch * (i + 1) + pier * (i + 1)])]
    .map(([a, c]) => rectangle(a, c, z - depth, z).map(([x, zz]) => at(x, zz)));
  return { height: top, collision: [...record.polygons.flat(), ...pierRings], ceilings: [{ height: PORCH, ring: porch }] };
}

// The porch's outline: the arcade's back line, then the notch's corners (the
// footprint corners that are not on the closed-off outline)
function porchOutline(outer, closed, [left, right]) {
  const on = new Set(closed);
  const n = outer.length;
  const notch = outer.filter((p) => !on.has(p));
  // The corners where the notch meets the rest of the outline, in the footprint's order
  const first = outer.findIndex((p, k) => !on.has(p) && on.has(outer[(k + n - 1) % n]));
  const ordered = [];
  for (let k = 0; k < notch.length; k++) ordered.push(outer[(first + k) % n]);
  const start = outer[(first + n - 1) % n], stop = outer[(first + notch.length) % n];
  const chain = [start, ...ordered, stop];
  // Close it along the arcade's back, joining whichever end is nearer
  const d = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  return d(stop, right) < d(stop, left) ? [...chain, right, left] : [...chain, left, right];
}

// The edges of a ring as [from, to] pairs with the outside on the right (as the kit wants)
function outsideRight(ring) {
  const ordered = signedArea(ring) > 0 ? [...ring].reverse() : ring;
  return ordered.map((p, i) => [p, ordered[(i + 1) % ordered.length]]);
}

const ringClockwise = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + (q.x - p.x) * (q.z + p.z); }, 0) > 0;
// The outline pushed outward by `d` meters (for an eave that overhangs)
function grow(ring, d) {
  const n = ring.length, sign = ringClockwise(ring) ? -1 : 1;
  return ring.map((p, i) => {
    const a = ring[(i - 1 + n) % n], c = ring[(i + 1) % n];
    const n1 = norm(a, p), n2 = norm(p, c), nx = (n1[0] + n2[0]) / 2, nz = (n1[1] + n2[1]) / 2, len = Math.hypot(nx, nz) || 1;
    return [p.x + (nx / len) * d * sign, p.z + (nz / len) * d * sign];
  });
}
const norm = (p, q) => { const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz) || 1; return [dz / len, -dx / len]; };
