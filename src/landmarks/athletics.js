// The track and football practice area west of McClintock Avenue's east
// side: Allyson Felix Field at Katherine B. Loker Stadium (formerly
// Cromwell Field) and the football practice field beside the Bloom
// Football Performance Center. Sources: the photographs in "Additional
// Source Imagery/Bloom Football Images + track images", the 2024 aerial
// photo, USC's turf and stadium outlines, and USC's published figures
// (see LANDMARKS.md).
//   * Track: a red oval of eight lanes (USC: 8 lanes, 42 in wide) with the
//     west end of the infield paved red. The oval was re-measured from the
//     2024 aerial photo in the Track and Rawlinson data pack (red surface
//     edges): centre (31.65, -271.15), inner edge of lane 1 at 32.8 m,
//     straights 93.4 m. That makes the inside lane about 395 m round; the
//     0.6 m photo cannot settle whether it is a standard 400 m layout.
//     The steeplechase water jump inside the west curve and USC painted on
//     the track are from USC's photographs.
//   * Grandstand: stepped aluminium seating along the north side on USC's
//     four stand outlines, rising from 3 m to 8.7 m (LiDAR), a front wall
//     lettered TROJANS TRACK & FIELD, the white tower with the SC logo at its
//     west end (15.8 m, LiDAR); the curved block at the north-west corner is
//     plain concrete at its measured 7 m. Light poles where the LiDAR has them.
//   * Football: white yard lines, cardinal end zones lettered USC in gold,
//     and yellow goal posts on USC's artificial turf outline. The photographs
//     show that style on the older fields; the exact markings and position
//     of the 2024 field inside the outline are estimates.
// Everything on the ground is laid as separate strips side by side (never
// one surface on top of another), so nothing flickers. All of it is flat
// and can be walked across.
import { Builder, rectangle } from './kit.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { buildColich } from './colich.js';
import { buildRawlinson } from './rawlinson.js';

const Y = 0.035; // just above the ground layers
const TRACK = { x: 31.65, west: -317.85, east: -224.45, radius: 32.8, lanes: 8, lane: 1.067, line: 0.07, apron: 0.45 };
const FIELD = { x0: 58.1, x1: 167.9, z0: -496.4, z1: -447.6 }; // 120 x 53.3 yards, middle of the turf outline
const YARD = 0.9144;

// Points round the oval at a distance `out` beyond the inside edge
function oval(out, steps = 28) {
  const r = TRACK.radius + out, points = [];
  for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 + (i / steps) * Math.PI; points.push([TRACK.x - Math.sin(a) * r * -1, TRACK.east + Math.cos(a) * r]); }
  for (let i = 0; i <= steps; i++) { const a = Math.PI / 2 + (i / steps) * Math.PI; points.push([TRACK.x - Math.sin(a) * r * -1, TRACK.west + Math.cos(a) * r]); }
  return points;
}

function band(b, layer, inner, outer) {
  const a = oval(inner), c = oval(outer);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    b.quad(layer, [a[i][0], Y, a[i][1]], [a[j][0], Y, a[j][1]], [c[j][0], Y, c[j][1]], [c[i][0], Y, c[i][1]], [0, 1, 0]);
  }
}

function buildTrack({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const t = TRACK;
  band(b, 'trackRed', -t.apron, 0);
  for (let lane = 0; lane < t.lanes; lane++) {
    band(b, 'white', lane * t.lane, lane * t.lane + t.line);
    band(b, 'trackRed', lane * t.lane + t.line, (lane + 1) * t.lane);
  }
  band(b, 'white', t.lanes * t.lane, t.lanes * t.lane + t.line);
  band(b, 'trackRed', t.lanes * t.lane + t.line, t.lanes * t.lane + t.line + t.apron);
  // The west end of the infield (jumps area) is the same red surface
  const r = t.radius - t.apron, half = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 + (i / 20) * Math.PI; half.push([t.x + Math.sin(a) * r, t.west + Math.cos(a) * r]); }
  b.flat('trackRed', half.reverse(), Y);
  // The steeplechase water jump inside the west curve, toward the stands, and its barrier
  const wa = Math.PI * 0.62, wr = t.radius - t.apron - 2.4, wx = t.x + Math.sin(wa) * wr, wz = t.west + Math.cos(wa) * wr;
  b.flat('water', rectangle(wx - 1.83, wx + 1.83, wz - 1.83, wz + 1.83), Y + 0.02);
  b.box('aisleGrey', wx - 1.95, wx + 1.95, 0, 0.12, wz + 1.83, wz + 2.0); // the curb
  b.box('white', wx - 1.83, wx + 1.83, 0.76, 0.91, wz + 2.15, wz + 2.3, { bottom: true });
  for (const x of [wx - 1.7, wx + 1.7]) b.box('black', x - 0.06, x + 0.06, 0, 0.76, wz + 2.15, wz + 2.3);
  // USC painted on the lanes at the start of the west curve, read from the stands
  const xs = t.x + t.radius + 1.0, xe = t.x + t.radius + t.lanes * t.lane - 1.0, z0 = t.west + 4, z1 = t.west + 11;
  layers.signs.push({ text: 'USC', color: '#FFFFFF', fill: true, corners: [[xs, Y + 0.02, z1], [xs, Y + 0.02, z0], [xe, Y + 0.02, z0], [xe, Y + 0.02, z1]].map(([x, y, z]) => b.corner([x, y, z]).slice(0, 3)) });
  return { height: 0.1 };
}

// Stepped seating on the stand outlines along the north straight
function buildStands({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const toGrid = (p) => [p.x * b.cos - p.z * b.sin, p.x * b.sin + p.z * b.cos];
  for (const [outer] of record.polygons) {
    const points = outer.map(toGrid);
    const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    if (z1 - z0 > 25 || x1 - x0 > 12) { // the curved block at the corner: plain concrete at its measured height
      b.prism('concrete', points, 0, 7.0, { capLayer: 'gravel' });
      continue;
    }
    // Front wall with the lettering, then rows rising to the measured 8.4 m, a back wall and rail
    const front = 2.4, rows = 11, depth = (x1 - x0) / rows;
    b.box('white', x0 - 0.25, x0, 0, front, z0, z1);
    if (z1 - z0 > 18) b.sign('TROJANS TRACK & FIELD', [x0 - 0.27, z0 + 2], [x0 - 0.27, z1 - 2], 0.8, 1.7, '#9E1B22', true, 'sans');
    for (let i = 0; i < rows; i++) {
      const top = 3.0 + i * 0.54;
      b.box('concrete', x0 + i * depth, x0 + (i + 1) * depth, 0, top, z0, z1, { skip: 'right', topLayer: 'concrete' });
      b.box('bleacher', x0 + i * depth + 0.1, x0 + i * depth + 0.42, top, top + 0.42, z0 + 0.3, z1 - 0.3); // the bench
    }
    b.box('concrete', x1 - 0.2, x1, 0, 8.7, z0, z1);
    b.box('steel', x1 - 0.2, x1, 9.6, 9.68, z0, z1, { bottom: true });
  }
  // The white tower with the SC logo at the stands' west end (LiDAR: 15.8 m)
  b.box('white', 81.2, 86.2, 0, 15.8, -319.2, -314.8, { topLayer: 'gravel' });
  b.box('cardinal', 81.1, 81.2, 11.2, 14.6, -318.7, -315.3);
  b.sign('SC', [81.08, -318.4], [81.08, -315.6], 11.6, 14.2, '#FFCC00', true, 'sans');
  // Light poles where the LiDAR sees them (about 20.6 m)
  for (const [x, z] of [[81.8, -295.5], [81.8, -244.4], [-10.2, -294.5], [-10.2, -244.5], [49.2, -378.0], [86.3, -378.2]]) {
    b.cylinder('steel', x, z, 0.25, 0, 19.4, { sides: 8 });
    b.box('steel', x - 1.4, x + 1.4, 19.2, 20.8, z - 0.35, z + 0.35, { bottom: true });
  }
  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  return { height: 15.8, collision: [...record.polygons.flat(), scene(rectangle(81.2, 86.2, -319.2, -314.8)), ...[[-10.2, -294.5], [-10.2, -244.5], [49.2, -378.0], [86.3, -378.2]].map(([x, z]) => scene(rectangle(x - 0.25, x + 0.25, z - 0.25, z + 0.25)))] };
}

function buildFootball({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const f = FIELD, line = 0.12, end = 10 * YARD;
  const strip = (layer, x0, x1, z0, z1) => b.flat(layer, rectangle(x0, x1, z0, z1), Y);
  // Sidelines and end lines
  strip('white', f.x0 - line, f.x1 + line, f.z0 - line, f.z0);
  strip('white', f.x0 - line, f.x1 + line, f.z1, f.z1 + line);
  strip('white', f.x0 - line, f.x0, f.z0, f.z1);
  strip('white', f.x1, f.x1 + line, f.z0, f.z1);
  // End zones (cardinal), goal lines, and a line every five yards
  strip('cardinal', f.x0, f.x0 + end - line / 2, f.z0, f.z1);
  strip('cardinal', f.x1 - end + line / 2, f.x1, f.z0, f.z1);
  for (let yard = 0; yard <= 100; yard += 5) {
    const x = f.x0 + end + yard * YARD;
    strip('white', x - line / 2, x + line / 2, f.z0, f.z1);
  }
  // USC in gold across each end zone, lying flat, read from midfield
  const letters = (xNear, xFar) => {
    const corner = (x, z) => b.corner([x, Y + 0.02, z]).slice(0, 3);
    const zA = f.z0 + 10, zB = f.z1 - 10;
    const flip = xFar > xNear;
    layers.signs.push({ text: 'USC', color: '#FFCC00', corners: flip ? [corner(xNear, zB), corner(xNear, zA), corner(xFar, zA), corner(xFar, zB)] : [corner(xNear, zA), corner(xNear, zB), corner(xFar, zB), corner(xFar, zA)] });
  };
  letters(f.x0 + end - 1.6, f.x0 + 1.6);
  letters(f.x1 - end + 1.6, f.x1 - 1.6);
  // Yellow goal posts on the end lines
  const middle = (f.z0 + f.z1) / 2, blocks = [];
  for (const [x, away] of [[f.x0 - 0.4, -1], [f.x1 + 0.4, 1]]) {
    b.cylinder('gold', x + away * 1.6, middle, 0.09, 0, 3.05, { sides: 6 });
    b.box('gold', Math.min(x, x + away * 1.6), Math.max(x, x + away * 1.6), 2.97, 3.13, middle - 0.08, middle + 0.08, { bottom: true });
    b.box('gold', x - 0.07, x + 0.07, 2.97, 3.13, middle - 2.82, middle + 2.82, { bottom: true });
    for (const z of [middle - 2.82, middle + 2.82]) b.box('gold', x - 0.06, x + 0.06, 3.05, 9.1, z - 0.06, z + 0.06);
    blocks.push(rectangle(x + away * 1.6 - 0.2, x + away * 1.6 + 0.2, middle - 0.2, middle + 0.2).map(([px, pz]) => b.toScene(px, pz)));
  }
  // USC's tree list predates the 2024 field: any tree it still shows on the playing surface is left out
  const surface = rectangle(f.x0 - 3, f.x1 + 3, f.z0 - 3, f.z1 + 3).map(([px, pz]) => b.toScene(px, pz));
  return { height: 9.1, collision: blocks, collisionHeight: 3, roofs: [{ height: 0.1, ring: surface }] };
}

export const ATHLETICS_BUILDINGS = { 'usc/LTS': buildStands, 'usc/CTF': buildColich, 'usc/RWS': buildRawlinson };
export const ATHLETICS_SITES = [
  { id: 'landmark/loker-track', name: 'Allyson Felix Field track', build: buildTrack },
  { id: 'landmark/football-practice-field', name: 'Football practice field markings', build: buildFootball },
];
