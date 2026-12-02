// The Annenberg School for Communication building (USC code ASC; A. Quincy
// Jones, 1976 and 1980): late-modern white concrete, nothing like the brick
// campus round it. Built from the two photographs of its main entrance on
// Wikimedia Commons (see LANDMARKS.md):
//   * floors read as deep white bands with dark strip windows set back
//     between them; the top band is the deepest, a ribbed overhanging roof;
//   * the main entrance (the notch on the campus-west side of USC's
//     footprint, where its surveyed door is) is a glazed wall under a white
//     box cantilevered out over the forecourt, lettered with the school's name.
// The footprint and the 18.7 m height come from USC's records; the band
// heights are read off the photographs. The sides and back repeat the front's
// bands: no photograph of them was found.
import { Builder } from './kit.js';
import { wall, row } from './kit-walls.js';
import { addFlatRoof } from '../roofs.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { PALETTE } from './palette.js';

// The glass bands, from the bottom up: [y0, y1]. Between and around them the
// wall is white concrete; each band is set back into it.
const GLASS = [[0.5, 3.3], [4.7, 7.7], [9.1, 12.1], [13.5, 16.1]];
const RECESS = 0.45; // how far the glass sits behind the white face
const END = 0.3; // white left at each end of a wall, so corners stay solid
const SHORT = 3; // walls shorter than this (the footprint's many small jogs) are plain white
const ENTRY = { x0: 103.8, x1: 114.3, z: -172.0, back: -169.9 }; // campus-grid meters: the two piers and the doors' wall between them
const BOX = { x0: 100.6, x1: 117.5, z0: -178.2, z1: -170.0, y0: 3.8, y1: 9.1 }; // the white box cantilevered over the forecourt
const RIBS = 0.5; // the ribbed underside hangs this far below the box

export function buildAnnenbergSchool({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const g = new Builder(layers, CAMPUS_GRID, index);
  const top = record.height; // 18.7 m
  const grid = (p) => toGrid(p);
  // The entrance: the two piers carrying the box, and the glazed wall between them
  const PIERS = [[ENTRY.x0, ENTRY.x0 + 0.4], [ENTRY.x1 - 0.4, ENTRY.x1]]; // each 0.4 m wide in USC's footprint
  const isPier = (p, q) => PIERS.some(([a, c]) => [p, q].every((r) => { const [x, z] = grid(r); return x >= a - 0.05 && x <= c + 0.05 && z >= ENTRY.z - 0.05 && z <= ENTRY.back + 0.15; }));
  const isBack = (p, q) => [p, q].every((r) => { const [x, z] = grid(r); return Math.abs(z - ENTRY.back) < 0.2 && x > ENTRY.x0 && x < ENTRY.x1; });

  for (const [outer, ...holes] of record.polygons) {
    for (const [ring, isHole] of [[outer, false], ...holes.map((h) => [h, true])]) {
      const clockwise = ringArea(ring) > 0;
      const ordered = clockwise !== isHole ? [...ring].reverse() : ring; // the kit wants the outside on the right
      for (let i = 0; i < ordered.length; i++) {
        const p = ordered[i], q = ordered[(i + 1) % ordered.length];
        const from = [p.x, p.z], to = [q.x, q.z];
        if (Math.hypot(q.x - p.x, q.z - p.z) < 0.05) continue;
        if (!isHole && isPier(p, q)) { wall(b, 'castStone', from, to, 0, BOX.y0 - RIBS, []); continue; }
        if (!isHole && isBack(p, q)) {
          entrance(b, from, to);
          facade(b, from, to, BOX.y0 - RIBS, top, BOX.y1); // hidden behind the box up to its top
          continue;
        }
        facade(b, from, to, 0, top, 0);
      }
    }
    layers.detail.color = PALETTE.gravel;
    addFlatRoof(layers.detail, outer, holes, top, index);
  }

  // The box over the forecourt, its ribbed underside, and the school's name
  g.box('white', BOX.x0, BOX.x1, BOX.y0, BOX.y1, BOX.z0, BOX.z1, { bottom: true });
  for (const x of row(9, 0.4, BOX.x1 - BOX.x0 - 0.4, {}).map((o) => BOX.x0 + o.at)) g.box('white', x - 0.18, x + 0.18, BOX.y0 - RIBS, BOX.y0, BOX.z0 + 0.3, BOX.z1, { bottom: true });
  g.sign('ANNENBERG SCHOOL FOR COMMUNICATION', [BOX.x0 + 1.4, BOX.z0], [BOX.x1 - 1.4, BOX.z0], 6.0, 6.55, '#5F6368');
  return { height: top };
}

// One white wall from y0 to y1 with the glass bands set into it (bands lower
// than `fromBand` are left solid). Each band is a real recess: the wall
// surface, the sill, the head, and the two ends of the recess, then the glass
// at the back, so there is no gap to see through from any angle.
function facade(b, from, to, y0, y1, fromBand) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (length < SHORT) { wall(b, 'white', from, to, y0, y1, []); return; }
  const bands = GLASS.filter(([g0, g1]) => g0 >= fromBand && g0 >= y0 && g1 <= y1);
  wall(b, 'white', from, to, y0, y1, bands.map(([g0, g1]) => ({ at: length / 2, y: g0, w: length - 2 * END, h: g1 - g0, depth: RECESS, fill: 'glass', reveal: 'white' })));
  // White fins dividing the glass every bay, standing in the recess
  const fins = Math.max(1, Math.round(length / 4.2)) - 1;
  for (const [g0, g1] of bands) for (const o of row(fins, 0, length, {})) fin(b, from, to, o.at, g0, g1, RECESS);
}

// The doors' wall between the piers: glass in dark frames up to the ribs
function entrance(b, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  wall(b, 'darkFrame', from, to, 0, BOX.y0 - RIBS, [{ at: length / 2, y: 0.1, w: length - 0.3, h: BOX.y0 - RIBS - 0.45, depth: 0.08, fill: 'glassLight', reveal: 'darkFrame', bars: { across: 8, up: 2 }, barLayer: 'darkFrame' }]);
}

// Scene meters -> campus-grid meters (the inverse of CAMPUS_GRID's turn)
function toGrid(p) {
  const c = Math.cos(CAMPUS_GRID.angle), s = Math.sin(CAMPUS_GRID.angle);
  const x = p.x - CAMPUS_GRID.x, z = p.z - CAMPUS_GRID.z;
  return [x * c - z * s, x * s + z * c];
}

// A thin white rib standing out from a glass band
function fin(b, from, to, at, y0, y1, inset) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const out = [-dz, 0, dx];
  const p = (s, y, t) => [from[0] + dx * s - out[0] * t, y, from[1] + dz * s - out[2] * t, s, y];
  const w = 0.15;
  b.quad('white', p(at - w, y0, 0), p(at + w, y0, 0), p(at + w, y1, 0), p(at - w, y1, 0), out);
  b.quad('white', p(at - w, y0, inset), p(at - w, y0, 0), p(at - w, y1, 0), p(at - w, y1, inset), [-dx, 0, -dz]);
  b.quad('white', p(at + w, y0, 0), p(at + w, y0, inset), p(at + w, y1, inset), p(at + w, y1, 0), [dx, 0, dz]);
}
const ringArea = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + (p.x * q.z - q.x * p.z); }, 0) / 2;
