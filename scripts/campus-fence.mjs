// Works out where the fence round the campus stands (src/landmarks/campus-fence.js
// draws it) and writes src/landmarks/campus-fence-runs.js.
//   node scripts/campus-fence.mjs
// The line is OpenStreetMap's where it maps the fence (Exposition Boulevard and
// Vermont Avenue), and the edge of the campus where it does not (Figueroa Street
// and Jefferson Boulevard, where street photographs show the same fence in the
// places they reach). It is left open at every mapped gate and wherever a road, a
// path or a student's route crosses it, and it keeps clear of buildings.
// Run it again after changing buildings, paths or the walking network.
import { writeFile } from 'node:fs/promises';
import { loadWorld, readData } from './nav/world.mjs';
import { project } from '../src/projection.js';
import { CAMPUS_GRID } from '../src/landmarks/campus-grid.js';

// Campus-grid meters [north, east]
const LINES = [
  [[-116.0, 247.2], [-139.7, 247.3], [-205.9, 122.7], [-239.7, 58.8], [-237.1, 57.3], [-252.4, 28.9]], // mapped fence
  [[-257.8, 18.5], [-260.6, 19.7], [-297.8, -51.2], [-311.4, -77.0], [-351.9, -153.9], [-351.9, -163.3]], // mapped fence
  [[-351.9, -190.0], [-371.3, -189.8], [-411.9, -267.1]], // mapped fence
  [[-416.9, -276.7], [-436.4, -313.5], [-441.7, -326.8], [-455.2, -352.9], [-453.7, -353.6], [-455.5, -359.0], [-455.7, -367.5], [-453.9, -375.3], [-454.8, -376.9], [-446.0, -381.6], [-447.0, -383.6], [-318.2, -452.5]], // mapped fence
  [[-312.2, -455.8], [-235.7, -496.7], [-233.8, -493.7], [-220.1, -501.2], [-211.3, -505.8], [-212.9, -509.0], [-150.7, -542.4], [-149.0, -539.7], [-139.8, -544.6], [-135.2, -542.4], [-131.6, -535.8], [-124.9, -535.8], [-120.4, -535.8], [-111.5, -535.8], [-106.1, -535.4], [-104.1, -535.5], [-103.9, -553.3], [-99.7, -555.2], [-92.3, -564.5], [-90.6, -570.2], [-92.0, -573.1], [-21.2, -610.7], [-18.6, -612.1], [-7.9, -617.8], [61.4, -654.2], [63.3, -650.4], [73.3, -655.4], [80.3, -657.8], [94.7, -665.8], [92.1, -670.6], [144.3, -698.4], [188.6, -722.1], [190.4, -718.6], [217.0, -710.8], [220.2, -712.6], [260.9, -636.8]], // mapped fence
  [[-107.8, 284.9], [-111.6, 284.4], [-111.4, 301.7], [-110.0, 304.3], [-75.6, 353.7], [-71.4, 356.1], [-29.6, 355.7]], // mapped fence
  [[-29.6, 355.7], [77, 356.0], [345, 356.6], [348, 353]], // campus edge
  [[348, 353], [347, 138], [351, -183], [353, -366], [356, -384], [350, -462], [334, -500], [260.9, -636.8]], // campus edge
];
const GATES = [[-120.4, -535.8], [-254.7, 24.4], [271.8, 355.9], [-205.9, 122.7], [265.6, -613.9], [144.3, -698.4], [80.3, -657.8], [285.4, -673.3], [346.4, 121.7], [346.5, 129.6], [349.3, -241.9], [349.5, -235.2], [-185.2, -686.9], [-158.6, -679.9], [-409.2, -457.7], [338.2, -493.4], [293.6, -367.8], [-314.8, -454.4], [-220.1, -501.2], [-290.7, -616.7], [-457.8, -517.7], [313.3, 24.9], [-113.1, 247.1], [-107.5, 265.9], [178.7, 343.7], [-412.5, -272.1], [-18.6, -612.1], [350.1, -113.1], [350.2, -107.5], [-45.2, -665.8], [-351.6, -172.6], [-351.7, -181.8], [188.5, -303.3], [241.7, -331.4], [346.2, -378.5], [257.4, 30.8], [256.6, 19.9], [77.5, 356.2], [257.6, 101.1], [312.2, -488.6], [-351.6, -165.6], [-352.0, -187.5], [-108.0, 250.3], [-107.7, 281.1], [-6.3, 355.7], [346.4, 117.0], [346.5, -107.2], [347.0, -113.1], [-111.5, -535.8], [177.1, -339.4], [344.2, -57.5], [318.2, 132.6], [-16.5, 138.2], [-254.9, 219.1], [346.1, -362.3], [37.3, -622.6], [-398.2, -141.4], [-428.6, 1.9], [346.2, -370.3], [-253.0, 27.6], [-256.2, 21.5], [-297.8, -51.2], [-311.4, -77.0], [-124.9, -535.8], [-106.1, -535.4], [-7.9, -617.8], [-26.0, 355.7], [61.1, -694.4], [-49.8, -711.6], [-27.2, -723.0], [-26.4, -668.0]];
const GATE = 3, ROAD = 4.5, PATH = 1.8, CLEAR = 0.6; // half an opening's width, and the distance kept from buildings (meters)
const STEP = 0.25, SHORTEST = 2; // how finely the line is walked, and the shortest piece worth drawing

const cos = Math.cos(CAMPUS_GRID.angle), sin = Math.sin(CAMPUS_GRID.angle);
const toGrid = (x, z) => { const a = x - CAMPUS_GRID.x, b = z - CAMPUS_GRID.z; return [a * cos - b * sin, a * sin + b * cos]; };
const world = await loadWorld();
const crossings = []; // [a, b, half width]
for (const [file, half] of [['roads.geojson', ROAD], ['paths.geojson', PATH]]) for (const f of (await readData(file)).features) {
  for (const line of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : []) {
    const pts = line.map(([lon, lat]) => { const p = project(lon, lat); return toGrid(p.x, p.z); });
    for (let i = 1; i < pts.length; i++) crossings.push([pts[i - 1], pts[i], half]);
  }
}
for (const e of (await readData('nav.json')).edges) { const pts = e.points.map(([x, z]) => toGrid(x, z)); for (let i = 1; i < pts.length; i++) crossings.push([pts[i - 1], pts[i], PATH]); }
const rings = world.outlines.flatMap((o) => (o.rings ?? []).map((ring) => ring.map((p) => toGrid(p.x, p.z)))).map((ring) => ({ ring, box: [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))] }));

const toSegment = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
const inside = (p, ring) => { let hit = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
const inBuilding = (p) => rings.some(({ ring, box }) => p[0] > box[0] - CLEAR && p[0] < box[1] + CLEAR && p[1] > box[2] - CLEAR && p[1] < box[3] + CLEAR && (inside(p, ring) || ring.some((q, i) => toSegment(p, q, ring[(i + 1) % ring.length]) < CLEAR)));
// Where two segments cross, as a distance along the first, or null
function meet(a, b, c, d) {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], k = rx * sz - rz * sx;
  if (Math.abs(k) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / k;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t * Math.hypot(rx, rz) : null;
}

const runs = [];
let whole = 0, kept = 0;
for (const line of LINES) for (let i = 1; i < line.length; i++) {
  const a = line[i - 1], b = line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (d) => [a[0] + ((b[0] - a[0]) * d) / long, a[1] + ((b[1] - a[1]) * d) / long];
  const gaps = [];
  for (const [c, d, half] of crossings) {
    const hit = meet(a, b, c, d);
    if (hit === null) continue;
    const across = Math.abs((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])) / (long * (Math.hypot(d[0] - c[0], d[1] - c[1]) || 1));
    const wide = half / Math.max(0.35, across); // one that crosses at a slant needs a wider opening
    gaps.push([hit - wide, hit + wide]);
  }
  for (const g of GATES) if (toSegment(g, a, b) < 6) { const d = ((g[0] - a[0]) * (b[0] - a[0]) + (g[1] - a[1]) * (b[1] - a[1])) / long; gaps.push([d - GATE, d + GATE]); }
  whole += long;
  let from = null;
  const n = Math.max(1, Math.round(long / STEP));
  for (let k = 0; k <= n + 1; k++) {
    const d = (long * k) / n, free = k <= n && !gaps.some(([p, q]) => d > p && d < q) && !inBuilding(at(d));
    if (free && from === null) from = d;
    if (!free && from !== null) {
      const to = (long * (k - 1)) / n;
      if (to - from >= SHORTEST || to - from > long - 0.01) { runs.push([...at(from), ...at(to)].map((v) => Math.round(v * 100) / 100)); kept += to - from; }
      from = null;
    }
  }
}
await writeFile(new URL('../src/landmarks/campus-fence-runs.js', import.meta.url), `// Written by scripts/campus-fence.mjs: do not edit by hand.
// Straight pieces of the fence round the campus, campus-grid meters: [north, east, north, east]
// The line partly comes from OpenStreetMap (c) OpenStreetMap contributors, ODbL.
export const FENCE_RUNS = [
${runs.map((r) => `  [${r.join(', ')}],`).join('\n')}
];
`);
console.log(`${runs.length} pieces, ${Math.round(kept)} m of fence on ${Math.round(whole)} m of line`);
