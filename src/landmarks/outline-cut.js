// Cuts a box-shaped piece out of a building's walk-blocking outline, for
// places where the drawn building has somewhere to walk that USC's footprint
// counts as building: an open arcade, a courtyard with stairs.
// Works in the landmark's own meters (see kit.js); nothing is drawn here.

// Keeps the part of a ring on the allowed side of each line. planes: [{ axis: 0 | 1, max } | { axis, min }]
function clip(points, planes) {
  let ring = points;
  for (const plane of planes) {
    const inside = (p) => (plane.max !== undefined ? p[plane.axis] <= plane.max : p[plane.axis] >= plane.min);
    const limit = plane.max ?? plane.min, out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      if (inside(a)) out.push(a);
      if (inside(a) !== inside(b)) {
        const t = (limit - a[plane.axis]) / (b[plane.axis] - a[plane.axis]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    ring = out;
    if (ring.length < 3) return null;
  }
  return ring;
}

// rings: scene outlines [[{x, z}, ...], ...]; builder: the landmark's Builder;
// box: { x0, x1, z0, z1 } in the landmark's meters (leave a side out for "no limit").
// Returns the outlines with the box removed, as scene rings.
export function withoutBox(rings, builder, { x0 = -Infinity, x1 = Infinity, z0 = -Infinity, z1 = Infinity }) {
  const { place, cos, sin } = builder;
  const local = (p) => [(p.x - place.x) * cos - (p.z - place.z) * sin, (p.x - place.x) * sin + (p.z - place.z) * cos];
  // What is left is everything south of the box, north of it, and beside it
  const keep = [];
  if (x0 > -Infinity) keep.push([{ axis: 0, max: x0 }]);
  if (x1 < Infinity) keep.push([{ axis: 0, min: x1 }]);
  const between = [...(x0 > -Infinity ? [{ axis: 0, min: x0 }] : []), ...(x1 < Infinity ? [{ axis: 0, max: x1 }] : [])];
  if (z0 > -Infinity) keep.push([...between, { axis: 1, max: z0 }]);
  if (z1 < Infinity) keep.push([...between, { axis: 1, min: z1 }]);
  const out = [];
  for (const ring of rings) {
    const points = ring.map(local);
    for (const planes of keep) {
      const piece = clip(points, planes);
      if (piece) out.push(piece.map(([x, z]) => builder.toScene(x, z)));
    }
  }
  return out;
}
