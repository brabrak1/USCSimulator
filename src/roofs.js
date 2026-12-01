// Roof shapes. Flat by default; hipped or gabled when the building is tagged
// with roof:shape. Each function adds triangles to the given MeshData.
import * as THREE from 'three';
import { ROOF } from './config.js';

const toVec2 = (points) => points.map((p) => new THREE.Vector2(p.x, -p.z));

function ringArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return sum / 2;
}

export function addFlatRoof(roof, outer, holes, y, index) {
  const shape = new THREE.Shape(toVec2(outer));
  for (const hole of holes) shape.holes.push(new THREE.Path(toVec2(hole)));
  roof.flatShape(new THREE.ShapeGeometry(shape), y, index);
}

// The smallest rectangle (at any angle) that contains the outline
function boundingRectangle(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.01) continue;
    const ex = (b.x - a.x) / length, ez = (b.z - a.z) / length; // along this edge
    let minE = Infinity, maxE = -Infinity, minF = Infinity, maxF = -Infinity;
    for (const p of ring) {
      const e = p.x * ex + p.z * ez;
      const f = -p.x * ez + p.z * ex;
      minE = Math.min(minE, e); maxE = Math.max(maxE, e);
      minF = Math.min(minF, f); maxF = Math.max(maxF, f);
    }
    const area = (maxE - minE) * (maxF - minF);
    if (!best || area < best.area) best = { area, ex, ez, minE, maxE, minF, maxF };
  }
  if (!best) return null;
  let { ex, ez, minE, maxE, minF, maxF } = best;
  let fx = -ez, fz = ex;
  let halfLong = (maxE - minE) / 2, halfShort = (maxF - minF) / 2;
  const centerE = (minE + maxE) / 2, centerF = (minF + maxF) / 2;
  const cx = centerE * ex + centerF * fx, cz = centerE * ez + centerF * fz;
  if (halfShort > halfLong) {
    // Make "e" the long direction (the ridge runs along it)
    [ex, ez, fx, fz] = [fx, fz, -ex, -ez];
    [halfLong, halfShort] = [halfShort, halfLong];
  }
  return { area: best.area, cx, cz, ex, ez, fx, fz, halfLong, halfShort };
}

// Hipped or gabled roof over a roughly rectangular building.
// Returns false if the outline isn't close enough to a rectangle.
function addRectangleRoof(roof, gableWalls, ring, shape, wallTop, rise, index) {
  const r = boundingRectangle(ring);
  if (!r || Math.abs(ringArea(ring)) / r.area < ROOF.rectangleFill) return false;
  const top = wallTop + rise;
  const corner = (e, f) => [r.cx + r.ex * e * r.halfLong + r.fx * f * r.halfShort, r.cz + r.ez * e * r.halfLong + r.fz * f * r.halfShort];
  // Hipped roofs pull the ridge ends in; gabled roofs run it to the end walls
  const ridgeHalf = shape === 'gabled' ? r.halfLong : Math.max(0, r.halfLong - r.halfShort);
  const slope = Math.hypot(r.halfShort, rise); // distance up the sloping face

  for (const side of [1, -1]) {
    const [ax, az] = corner(-1, side);
    const [bx, bz] = corner(1, side);
    const r1 = [r.cx - r.ex * ridgeHalf, top, r.cz - r.ez * ridgeHalf, r.halfLong - ridgeHalf, slope];
    const r2 = [r.cx + r.ex * ridgeHalf, top, r.cz + r.ez * ridgeHalf, r.halfLong + ridgeHalf, slope];
    roof.quad([ax, wallTop, az, 0, 0], [bx, wallTop, bz, r.halfLong * 2, 0], r2, r1, r.fx * side, 1, r.fz * side, index);
  }
  for (const end of [1, -1]) {
    const [ax, az] = corner(end, -1);
    const [bx, bz] = corner(end, 1);
    const peak = [r.cx + r.ex * end * ridgeHalf, top, r.cz + r.ez * end * ridgeHalf];
    if (shape === 'gabled') {
      // The triangular end is a wall: brick, measured in meters like other walls
      gableWalls.triangle([ax, wallTop, az, 0, wallTop], [bx, wallTop, bz, r.halfShort * 2, wallTop], [...peak, r.halfShort, top], r.ex * end, 0, r.ez * end, index);
    } else {
      const endSlope = Math.hypot(r.halfLong - ridgeHalf, rise);
      roof.triangle([ax, wallTop, az, 0, 0], [bx, wallTop, bz, r.halfShort * 2, 0], [...peak, r.halfShort, endSlope], r.ex * end, 1, r.ez * end, index);
    }
  }
  return true;
}

// Hipped roof for any outline: slopes rise inward from every wall to a
// smaller flat top. Returns false if the outline is too awkward.
// start: the first (largest) inset to try. pitch: rise per meter of inset.
// totalRise: if given, the roof's top is kept at wallTop + totalRise, and the
// walls are raised to meet a shallower roof. Returns the height the walls
// must reach (false if no roof could be built).
export function addInsetRoof(roof, ring, wallTop, index, start = ROOF.insetDistance, pitch = ROOF.pitch, totalRise = null) {
  const n = ring.length;
  const sign = ringArea(ring) > 0 ? 1 : -1;
  for (let inset = start; inset >= 0.75; inset /= 2) {
    const inner = [];
    for (let i = 0; i < n; i++) {
      const prev = ring[(i + n - 1) % n], here = ring[i], next = ring[(i + 1) % n];
      // Inward-pointing directions of the two walls meeting at this corner
      const l1 = Math.hypot(here.x - prev.x, here.z - prev.z) || 1;
      const l2 = Math.hypot(next.x - here.x, next.z - here.z) || 1;
      const n1x = (-(here.z - prev.z) / l1) * sign, n1z = ((here.x - prev.x) / l1) * sign;
      const n2x = (-(next.z - here.z) / l2) * sign, n2z = ((next.x - here.x) / l2) * sign;
      const scale = inset / Math.max(0.3, 1 + n1x * n2x + n1z * n2z);
      inner.push({ x: here.x + (n1x + n2x) * scale, z: here.z + (n1z + n2z) * scale });
    }
    // The inner outline must keep the same shape: every edge still runs the same way
    let valid = Math.sign(ringArea(inner)) === sign;
    for (let i = 0; valid && i < n; i++) {
      const j = (i + 1) % n;
      valid = (inner[j].x - inner[i].x) * (ring[j].x - ring[i].x) + (inner[j].z - inner[i].z) * (ring[j].z - ring[i].z) > 0;
    }
    if (!valid) continue;

    const rise = totalRise === null ? inset * pitch : Math.min(inset * pitch, totalRise);
    if (totalRise !== null) wallTop += totalRise - rise;
    const slope = Math.hypot(inset, rise);
    let distance = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const length = Math.hypot(ring[j].x - ring[i].x, ring[j].z - ring[i].z);
      const outX = (ring[i].x - inner[i].x), outZ = (ring[i].z - inner[i].z);
      roof.quad(
        [ring[i].x, wallTop, ring[i].z, distance, 0],
        [ring[j].x, wallTop, ring[j].z, distance + length, 0],
        [inner[j].x, wallTop + rise, inner[j].z, distance + length, slope],
        [inner[i].x, wallTop + rise, inner[i].z, distance, slope],
        outX, 1, outZ, index
      );
      distance += length;
    }
    addFlatRoof(roof, inner, [], wallTop + rise, index);
    return wallTop;
  }
  return false;
}

// How much of the building's height the roof takes up (0 for flat roofs)
export function roofRise(record, shape) {
  if (shape !== 'hipped' && shape !== 'gabled' && shape !== 'pyramidal') return 0;
  const tagged = parseFloat((record.osmTags ?? record.tags)?.['roof:height']);
  const rise = tagged > 0 ? tagged : ROOF.defaultRise;
  return Math.min(rise, record.height * 0.4); // always leave most of the height for walls
}

// Adds the roof for one polygon of a building. Returns { pitched, wallTop }:
// whether a pitched roof was built, and the height the walls must reach to
// meet the roof. (When a pitched roof cannot be fitted to an irregular
// outline, the roof is flat at the building's full height, and the walls
// must go all the way up to it; otherwise the roof floats above them.)
export function addRoof(roof, gableWalls, outer, holes, shape, wallTop, rise, index) {
  if (rise > 0 && holes.length === 0) {
    const kind = shape === 'pyramidal' ? 'hipped' : shape;
    if (addRectangleRoof(roof, gableWalls, outer, kind, wallTop, rise, index)) return { pitched: true, wallTop };
    if (kind === 'hipped') {
      const raised = addInsetRoof(roof, outer, wallTop, index, ROOF.insetDistance, ROOF.pitch, rise);
      if (raised !== false) return { pitched: true, wallTop: raised };
    }
  }
  addFlatRoof(roof, outer, holes, wallTop + rise, index);
  return { pitched: false, wallTop: wallTop + rise };
}
