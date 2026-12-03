// Open-sided roofs: OpenStreetMap's building=roof (bus shelters, covered
// walks, the shade canopy over the USC Village garage entrance). OSM uses that
// tag for "a roof with no walls", so drawing it as a solid block would invent
// walls that are not there. Each is a thin roof slab at its height on slim
// posts, open underneath: only the posts block walking, and the slab is a
// ceiling overhead.
//
// The posts are not mapped anywhere. They stand at the outline's corners and
// along its long edges so the slab is not floating; where they really are is
// not known (see LANDMARKS.md).
import { Builder, rectangle } from './landmarks/kit.js';
import { offsetRing } from './landmarks/village.js';
import { CANOPY } from './config.js';

export const isCanopy = (tags) => tags?.building === 'roof';

// Draws one canopy. Returns { posts: [ring...], ceilings: [{ height, ring }] }.
export function addCanopy(layers, record, index) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const top = record.height, bottom = top - CANOPY.thickness;
  const posts = [], ceilings = [];
  for (const [outer] of record.polygons) {
    const points = outer.map((p) => [p.x, p.z]);
    b.prism(CANOPY.layer, points, bottom, top, { cap: true }); // edges and top
    b.flat(CANOPY.layer, points, bottom, -1); // the underside, seen from below
    ceilings.push({ height: bottom, ring: outer });
    const style = CANOPY.styles[record.id];
    for (const { x, z } of postSpots(outer)) {
      const h = (style?.post ?? CANOPY.post) / 2;
      if (style?.round) b.cylinder(style.postLayer, x, z, h, 0, bottom, { sides: 12 });
      else b.box(style?.postLayer ?? CANOPY.postLayer, x - h, x + h, 0, bottom, z - h, z + h);
      const c = style?.round ? h / Math.SQRT2 : h; // a round column blocks within the square inside it
      posts.push(rectangle(x - c, x + c, z - c, z + c).map(([px, pz]) => ({ x: px, z: pz })));
    }
  }
  return { posts, ceilings };
}

// Where posts stand: just inside each corner, and evenly along edges longer
// than CANOPY.spacing. Corners where the outline barely bends are skipped.
function postSpots(ring) {
  const inner = offsetRing(ring, CANOPY.inset, false) ?? ring;
  const spots = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const prev = ring[(i + n - 1) % n], here = ring[i], next = ring[(i + 1) % n];
    const a = Math.atan2(here.z - prev.z, here.x - prev.x), c = Math.atan2(next.z - here.z, next.x - here.x);
    const bend = Math.abs(Math.atan2(Math.sin(c - a), Math.cos(c - a)));
    if (bend > CANOPY.cornerBend) spots.push(inner[i]);
    const length = Math.hypot(next.x - here.x, next.z - here.z);
    const between = Math.floor(length / CANOPY.spacing);
    for (let k = 1; k <= between; k++) {
      const t = k / (between + 1), j = (i + 1) % n;
      spots.push({ x: inner[i].x + (inner[j].x - inner[i].x) * t, z: inner[i].z + (inner[j].z - inner[i].z) * t });
    }
  }
  // Two corners closer than a post's width make one post
  return spots.filter((s, k) => spots.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < CANOPY.post * 2) === k);
}
