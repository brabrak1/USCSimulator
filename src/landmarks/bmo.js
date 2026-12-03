// BMO Stadium (2018), Exposition Park, from Look Around photographs (stops
// 62, 271 and 328) and the 2023-24 LiDAR.
// Outside: a grey board-formed concrete podium about 7.5 m high, braced by
// big pale concrete buttresses, with a dark band and a dark upper concourse
// level above it. Over everything, a white steel canopy (a deep truss under a
// pale translucent skin) that rises from about 19 m at the outer edge to
// about 28 m over the front of the stands (LiDAR: 14-23 m at the outside,
// 26-30 m at the inner edge). Inside: dark seats sloping down to the pitch.
// The outline is OpenStreetMap's: the outer ring is the stadium's edge, the
// inner ring the pitch and its margins.
import { Builder } from './kit.js';
import { row } from './kit-walls.js';
import { solid } from './kit-solids.js';
import { wallsAround, offsetRing } from './village.js';

const PODIUM = 7.5; // board-formed concrete
const BAND = 9.2; // the dark band over it
const CONCOURSE = 14.0; // top of the dark upper concourse level
const CANOPY = { outer: 19.0, inner: 28.0, reach: 0.88, overhang: 3.0, thick: 0.8 }; // reach: how far toward the pitch it covers
const SEATS = { front: 1.5, back: 15.5, setback: 3.0 };
const BUTTRESS = { every: 16, width: 1.6, depth: 1.4 };

function nearestOn(ring, p) {
  let best = null, bestD = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c.x - a.x, dz = c.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const q = { x: a.x + dx * t, z: a.z + dz * t };
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

// Points every `step` meters along a closed ring
function resample(ring, step) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const n = Math.max(1, Math.round(Math.hypot(c.x - a.x, c.z - a.z) / step));
    for (let k = 0; k < n; k++) out.push({ x: a.x + ((c.x - a.x) * k) / n, z: a.z + ((c.z - a.z) * k) / n });
  }
  return out;
}

export function buildBmo({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const [outer, pitch] = record.polygons[0];
  // The podium and the dark levels over it, all round the outside
  const zones = [[0, PODIUM, 'bmoConcrete'], [PODIUM, BAND, 'navyGrey'], [BAND, CONCOURSE, 'charcoal']];
  // Gates (dark steel grilles) open onto the north plaza; the other sides are solid concrete
  const cx = outer.reduce((sum, p) => sum + p.x, 0) / outer.length, cz = outer.reduce((sum, p) => sum + p.z, 0) / outer.length;
  wallsAround(b, zones, outer, false, (length, mx, mz) => {
    if (mz - cz > -0.6 * Math.hypot(mx - cx, mz - cz)) return [];
    const gates = Math.floor(length / 9);
    return gates < 1 ? [] : row(gates, 1, length - 1, { y: 0, w: 5.2, h: 4.2, depth: 0.4, fill: 'black', reveal: 'bmoConcrete', bars: { across: 6, up: 1 }, barLayer: 'darkFrame' });
  });

  // Buttresses and the canopy's struts, every so often along the outside
  const along = resample(outer, BUTTRESS.every);
  along.forEach((p, i) => {
    const q = along[(i + 1) % along.length];
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
    const tx = dx / l, tz = dz / l;
    const into = nearestOn(pitch, p);
    const ix = into.x - p.x, iz = into.z - p.z, il = Math.hypot(ix, iz) || 1;
    const nx = ix / il, nz = iz / il; // toward the pitch
    // a pale concrete buttress standing out from the podium
    const w = BUTTRESS.width / 2, d = BUTTRESS.depth;
    const foot = [[p.x - tx * w - nx * d, p.z - tz * w - nz * d], [p.x + tx * w - nx * d, p.z + tz * w - nz * d], [p.x + tx * w + nx * 0.3, p.z + tz * w + nz * 0.3], [p.x - tx * w + nx * 0.3, p.z - tz * w + nz * 0.3]];
    const head = foot.map(([x, z], k) => (k < 2 ? [x + nx * d * 0.7, z + nz * d * 0.7] : [x, z]));
    b.loft('castStone', foot.map(([x, z]) => [x, 0, z]), head.map(([x, z]) => [x, BAND + 1.5, z]));
    // a white steel strut from the concourse up to the canopy's edge
    const s = 0.25;
    b.loft('white', [[p.x - s, CONCOURSE, p.z - s], [p.x + s, CONCOURSE, p.z - s], [p.x + s, CONCOURSE, p.z + s], [p.x - s, CONCOURSE, p.z + s]],
      [[p.x - s, CANOPY.outer, p.z - s], [p.x + s, CANOPY.outer, p.z - s], [p.x + s, CANOPY.outer, p.z + s], [p.x - s, CANOPY.outer, p.z + s]]);
  });

  // Seats: from the edge of the pitch up to the back of the stands
  const back = offsetRing(outer, SEATS.setback, false) ?? outer;
  const ring = resample(back, 6);
  const front = ring.map((p) => nearestOn(pitch, p));
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    b.quad('charcoal', [front[i].x, SEATS.front, front[i].z], [front[j].x, SEATS.front, front[j].z], [ring[j].x, SEATS.back, ring[j].z], [ring[i].x, SEATS.back, ring[i].z], [0, 1, 0]);
  }
  // The back of the stands closes the top of the concourse walls
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    const o1 = nearestOn(outer, ring[i]), o2 = nearestOn(outer, ring[j]);
    b.quad('charcoal', [o1.x, CONCOURSE, o1.z], [o2.x, CONCOURSE, o2.z], [ring[j].x, SEATS.back, ring[j].z], [ring[i].x, SEATS.back, ring[i].z], [0, 1, 0]);
  }

  // The canopy: a sloping ring of white over the stands, top and underside
  const edge = resample(offsetRing(outer, -CANOPY.overhang, false) ?? outer, 6);
  const tip = edge.map((p) => { const q = nearestOn(pitch, p); return { x: p.x + (q.x - p.x) * CANOPY.reach, z: p.z + (q.z - p.z) * CANOPY.reach }; });
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length;
    const a = [edge[i].x, CANOPY.outer, edge[i].z], c = [edge[j].x, CANOPY.outer, edge[j].z];
    const d = [tip[i].x, CANOPY.inner, tip[i].z], e = [tip[j].x, CANOPY.inner, tip[j].z];
    b.quad('canopy', a, c, e, d, [0, 1, 0]);
    const down = (p) => [p[0], p[1] - CANOPY.thick, p[2]];
    b.quad('canopy', down(a), down(c), down(e), down(d), [0, -1, 0]); // the pale skin and truss seen from below
    b.quad('white', a, c, down(c), down(a), [edge[i].x - tip[i].x, 0, edge[i].z - tip[i].z]); // outer fascia
    b.quad('white', d, e, down(e), down(d), [tip[i].x - edge[i].x, 0, tip[i].z - edge[i].z]); // inner edge
  }
  // Walking: the podium all round blocks; the gates are shut. The stands and
  // the pitch inside are not reachable, so the whole outline is solid (the
  // pitch is not a courtyard open to the street), up to the canopy's edge.
  return { height: CANOPY.inner, collision: [solid([...outer], -Infinity, CANOPY.outer)] };
}
