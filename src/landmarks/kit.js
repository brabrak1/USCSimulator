// Kit of parts for hand-built landmarks. A Builder works in the landmark's
// own "local" meters: x runs to the right along the front (as seen by someone
// facing the building), y is up, and z points out of the front toward that
// viewer. The Builder turns local positions into scene positions.
//
// Every shape goes into one of the shared building layers, so a landmark adds
// no draw calls of its own. A layer name is either a textured surface
// ('brick', 'stone', 'roof', 'concrete'), a brick pattern in a color of its own
// from BRICKS, or a flat color from PALETTE.
import * as THREE from 'three';
import { facadeRowFor } from '../facades.js';
import { BRICKS, PALETTE } from './palette.js';

// A wall of nothing but bricks, drawn by the facade shader
const PLAIN = { material: 'brickwork', style: 'none', base: 0, band: 0, cornice: 0, lintel: 0, groundHeight: 0 };

export class Builder {
  // place: { x, z, angle }. (x, z) is where local (0, 0) sits in the scene;
  // angle turns the local axes (0 = front faces south).
  constructor(layers, place, index) {
    this.layers = layers;
    this.place = place;
    this.cos = Math.cos(place.angle);
    this.sin = Math.sin(place.angle);
    this.index = index;
  }

  // Local ground position -> scene ground position
  toScene(x, z) {
    return { x: this.place.x + x * this.cos + z * this.sin, z: this.place.z - x * this.sin + z * this.cos };
  }

  target(layer) {
    if (BRICKS[layer]) {
      this.layers.facade.facade = [facadeRowFor(`brick ${layer}`, { ...PLAIN, wall: BRICKS[layer] }), 0, 1000, 1000];
      return this.layers.facade;
    }
    if (PALETTE[layer]) {
      this.layers.detail.color = PALETTE[layer];
      return this.layers.detail;
    }
    return this.layers[layer];
  }

  // Corners are [x, y, z, u, v] in local meters; n is the local direction the face looks toward.
  corner(p) {
    return [this.place.x + p[0] * this.cos + p[2] * this.sin, p[1], this.place.z - p[0] * this.sin + p[2] * this.cos, p[3] ?? 0, p[4] ?? 0];
  }

  tri(layer, a, b, c, n) {
    if (BRICKS[layer]) { // courses follow the wall: along it and up, wherever a corner has no u, v
      const l = Math.hypot(n[0], n[2]), level = l < 1e-6;
      const lay = (p) => (p.length > 3 ? p : level ? [p[0], p[1], p[2], p[0], p[2]] : [p[0], p[1], p[2], (p[0] * n[2] - p[2] * n[0]) / l, p[1]]);
      if ([a, b, c].some((p) => p.length < 5)) [a, b, c] = [a, b, c].map((p) => lay(p.slice(0, 3)));
    }
    const nx = n[0] * this.cos + n[2] * this.sin;
    const nz = -n[0] * this.sin + n[2] * this.cos;
    this.target(layer).triangle(this.corner(a), this.corner(b), this.corner(c), nx, n[1], nz, this.index);
  }

  quad(layer, a, b, c, d, n) {
    this.tri(layer, a, b, c, n);
    this.tri(layer, a, c, d, n);
  }

  // A box. `skip` lists faces to leave out: any of 'top bottom front back left right'.
  // The bottom is left out unless asked for with { bottom: true }.
  box(layer, x0, x1, y0, y1, z0, z1, { skip = '', bottom = false, topLayer = layer } = {}) {
    const no = (face) => skip.includes(face);
    if (!no('front')) this.quad(layer, [x0, y0, z1, x0, y0], [x1, y0, z1, x1, y0], [x1, y1, z1, x1, y1], [x0, y1, z1, x0, y1], [0, 0, 1]);
    if (!no('back')) this.quad(layer, [x0, y0, z0, x0, y0], [x1, y0, z0, x1, y0], [x1, y1, z0, x1, y1], [x0, y1, z0, x0, y1], [0, 0, -1]);
    if (!no('right')) this.quad(layer, [x1, y0, z0, z0, y0], [x1, y0, z1, z1, y0], [x1, y1, z1, z1, y1], [x1, y1, z0, z0, y1], [1, 0, 0]);
    if (!no('left')) this.quad(layer, [x0, y0, z0, z0, y0], [x0, y0, z1, z1, y0], [x0, y1, z1, z1, y1], [x0, y1, z0, z0, y1], [-1, 0, 0]);
    if (!no('top')) this.quad(topLayer, [x0, y1, z0, x0, z0], [x1, y1, z0, x1, z0], [x1, y1, z1, x1, z1], [x0, y1, z1, x0, z1], [0, 1, 0]);
    if (bottom) this.quad(layer, [x0, y0, z0, x0, z0], [x1, y0, z0, x1, z0], [x1, y0, z1, x1, z1], [x0, y0, z1, x0, z1], [0, -1, 0]);
  }

  // A flat shape lying level at height y. points: [[x, z], ...] around its edge.
  flat(layer, points, y, up = 1) {
    const contour = points.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const p = (m) => [points[m][0], y, points[m][1], points[m][0], points[m][1]];
      this.tri(layer, p(i), p(j), p(k), [0, up, 0]);
    }
  }

  // Skin between two rings of points with the same count: [[x, y, z], ...].
  // Faces look out of the ring. Used for towers, columns, domes, and walls
  // around any outline. "Out" comes from which way the ring runs, so walls on
  // the inner side of an L- or C-shaped outline face outward too (judging by
  // the ring's center would turn those walls inside out, and they would vanish).
  loft(layer, lower, upper) {
    const n = lower.length;
    let area = 0;
    for (let i = 0; i < n; i++) { const p = lower[i], q = lower[(i + 1) % n]; area += p[0] * q[2] - q[0] * p[2]; }
    const cx = lower.reduce((sum, p) => sum + p[0], 0) / n;
    const cz = lower.reduce((sum, p) => sum + p[2], 0) / n;
    const turn = area > 0 ? 1 : -1;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = lower[i], b = lower[j], c = upper[j], d = upper[i];
      const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
      // A ring of zero area (a single point, a flat sliver) has no "out": fall back to its center
      const out = Math.abs(area) > 1e-6 && length > 1e-6
        ? [((b[2] - a[2]) / length) * turn, 0.2, (-(b[0] - a[0]) / length) * turn]
        : [(a[0] + b[0] + c[0] + d[0]) / 4 - cx, 0.2, (a[2] + b[2] + c[2] + d[2]) / 4 - cz];
      this.quad(layer, [...a, u, a[1]], [...b, u + length, b[1]], [...c, u + length, c[1]], [...d, u, d[1]], out);
      u += length;
    }
  }

  // Upright walls around any outline: points [[x, z], ...]. cap: also close the top.
  prism(layer, points, y0, y1, { cap = true, capLayer = layer } = {}) {
    this.loft(layer, points.map(([x, z]) => [x, y0, z]), points.map(([x, z]) => [x, y1, z]));
    if (cap) this.flat(capLayer, points, y1);
  }

  // Sloping faces from an outline up to a single point: spires and pointed caps
  pyramid(layer, points, y0, apex) {
    const n = points.length;
    const cx = points.reduce((sum, p) => sum + p[0], 0) / n;
    const cz = points.reduce((sum, p) => sum + p[1], 0) / n;
    for (let i = 0; i < n; i++) {
      const a = points[i], b = points[(i + 1) % n];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const slope = Math.hypot(apex[1] - y0, (a[0] + b[0]) / 2 - apex[0], (a[1] + b[1]) / 2 - apex[2]);
      this.tri(layer, [a[0], y0, a[1], 0, 0], [b[0], y0, b[1], length, 0], [...apex, length / 2, slope], [(a[0] + b[0]) / 2 - cx, 0.5, (a[1] + b[1]) / 2 - cz]);
    }
  }

  // A round (many-sided) column or drum. r1: radius at the top, for tapering.
  cylinder(layer, cx, cz, r0, y0, y1, { sides = 10, r1 = r0, cap = true } = {}) {
    const ring = (r, y) => circle(cx, cz, r, sides).map(([x, z]) => [x, y, z]);
    this.loft(layer, ring(r0, y0), ring(r1, y1));
    if (cap) this.flat(layer, circle(cx, cz, r1, sides), y1);
  }

  // Half-ball dome sitting at height y. squash < 1 makes it flatter.
  dome(layer, cx, cz, r, y, { sides = 12, rings = 4, squash = 1 } = {}) {
    for (let i = 0; i < rings; i++) {
      const a0 = (i / rings) * (Math.PI / 2), a1 = ((i + 1) / rings) * (Math.PI / 2);
      const lower = circle(cx, cz, r * Math.cos(a0), sides).map(([x, z]) => [x, y + r * squash * Math.sin(a0), z]);
      if (i === rings - 1) {
        this.pyramid(layer, circle(cx, cz, r * Math.cos(a0), sides), y + r * squash * Math.sin(a0), [cx, y + r * squash, cz]);
      } else {
        this.loft(layer, lower, circle(cx, cz, r * Math.cos(a1), sides).map(([x, z]) => [x, y + r * squash * Math.sin(a1), z]));
      }
    }
  }

  // Tiled roof over a rectangle, sloping up from all four sides.
  // ridge: 'x' or 'z' = the direction the ridge line runs.
  // soffit: a layer name to close the eaves in: a level underside at height y
  // and an upright edge board `fascia` tall all round, with the tiles
  // starting above it. Use it wherever the roof can be seen from below;
  // without it a roof that overhangs its walls is open underneath and seems
  // to float above them.
  hipRoof(x0, x1, z0, z1, y, rise, { overhang = 0.5, layer = 'roof', ridge = x1 - x0 >= z1 - z0 ? 'x' : 'z', soffit = null, fascia = 0.25 } = {}) {
    x0 -= overhang; x1 += overhang; z0 -= overhang; z1 += overhang;
    if (soffit) {
      this.box(soffit, x0, x1, y, y + fascia, z0, z1, { skip: 'top', bottom: true });
      y += fascia;
    }
    const top = y + rise;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // The ridge is as long as the rectangle is longer than it is wide
    const half = Math.max(0, ridge === 'x' ? (x1 - x0) / 2 - (z1 - z0) / 2 : (z1 - z0) / 2 - (x1 - x0) / 2);
    const r0 = ridge === 'x' ? [cx - half, top, cz] : [cx, top, cz - half];
    const r1 = ridge === 'x' ? [cx + half, top, cz] : [cx, top, cz + half];
    const slopeLong = Math.hypot(rise, ridge === 'x' ? (z1 - z0) / 2 : (x1 - x0) / 2);
    const slopeEnd = Math.hypot(rise, ridge === 'x' ? (x1 - x0) / 2 - half : (z1 - z0) / 2 - half);
    if (ridge === 'x') {
      this.quad(layer, [x0, y, z1, x0, 0], [x1, y, z1, x1, 0], [...r1, r1[0], slopeLong], [...r0, r0[0], slopeLong], [0, 1, 1]);
      this.quad(layer, [x1, y, z0, x1, 0], [x0, y, z0, x0, 0], [...r0, r0[0], slopeLong], [...r1, r1[0], slopeLong], [0, 1, -1]);
      this.tri(layer, [x1, y, z1, z1, 0], [x1, y, z0, z0, 0], [...r1, cz, slopeEnd], [1, 1, 0]);
      this.tri(layer, [x0, y, z0, z0, 0], [x0, y, z1, z1, 0], [...r0, cz, slopeEnd], [-1, 1, 0]);
    } else {
      this.quad(layer, [x1, y, z1, z1, 0], [x1, y, z0, z0, 0], [...r0, r0[2], slopeLong], [...r1, r1[2], slopeLong], [1, 1, 0]);
      this.quad(layer, [x0, y, z0, z0, 0], [x0, y, z1, z1, 0], [...r1, r1[2], slopeLong], [...r0, r0[2], slopeLong], [-1, 1, 0]);
      this.tri(layer, [x0, y, z1, x0, 0], [x1, y, z1, x1, 0], [...r1, cx, slopeEnd], [0, 1, 1]);
      this.tri(layer, [x1, y, z0, x1, 0], [x0, y, z0, x0, 0], [...r0, cx, slopeEnd], [0, 1, -1]);
    }
  }

  // Tiled roof with two slopes and a triangular wall (gable) at each end.
  // ridge: 'x' or 'z'. gable: the layer for the two end walls (null = leave open).
  gableRoof(x0, x1, z0, z1, y, rise, { overhang = 0.4, layer = 'roof', ridge = 'x', gable = 'brick' } = {}) {
    const top = y + rise;
    if (ridge === 'x') {
      const cz = (z0 + z1) / 2, slope = Math.hypot(rise, (z1 - z0) / 2 + overhang);
      const drop = (rise * overhang) / ((z1 - z0) / 2); // the eave hangs a little below the wall top
      const a = x0 - overhang, b = x1 + overhang;
      this.quad(layer, [a, y - drop, z1 + overhang, a, 0], [b, y - drop, z1 + overhang, b, 0], [b, top, cz, b, slope], [a, top, cz, a, slope], [0, 1, 1]);
      this.quad(layer, [b, y - drop, z0 - overhang, b, 0], [a, y - drop, z0 - overhang, a, 0], [a, top, cz, a, slope], [b, top, cz, b, slope], [0, 1, -1]);
      if (gable) {
        this.tri(gable, [x1, y, z1, z1, y], [x1, y, z0, z0, y], [x1, top, cz, cz, top], [1, 0, 0]);
        this.tri(gable, [x0, y, z0, z0, y], [x0, y, z1, z1, y], [x0, top, cz, cz, top], [-1, 0, 0]);
      }
    } else {
      const cx = (x0 + x1) / 2, slope = Math.hypot(rise, (x1 - x0) / 2 + overhang);
      const drop = (rise * overhang) / ((x1 - x0) / 2);
      const a = z0 - overhang, b = z1 + overhang;
      this.quad(layer, [x1 + overhang, y - drop, b, b, 0], [x1 + overhang, y - drop, a, a, 0], [cx, top, a, a, slope], [cx, top, b, b, slope], [1, 1, 0]);
      this.quad(layer, [x0 - overhang, y - drop, a, a, 0], [x0 - overhang, y - drop, b, b, 0], [cx, top, b, b, slope], [cx, top, a, a, slope], [-1, 1, 0]);
      if (gable) {
        this.tri(gable, [x0, y, z1, x0, y], [x1, y, z1, x1, y], [cx, top, z1, cx, top], [0, 0, 1]);
        this.tri(gable, [x1, y, z0, x1, y], [x0, y, z0, x0, y], [cx, top, z0, cx, top], [0, 0, -1]);
      }
    }
  }

  // Lettering on a wall. from/to: [x, z] ends of the lettering, left to right
  // as seen from outside; y0/y1: bottom and top of the letters.
  // font: 'serif' (carved inscriptions, the default) or 'sans' (modern lettering)
  sign(text, from, to, y0, y1, color, fill = false, font = 'serif') {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const out = [-(to[1] - from[1]) / length * 0.05, (to[0] - from[0]) / length * 0.05];
    const corner = (p, y) => this.corner([p[0] + out[0], y, p[1] + out[1]]).slice(0, 3);
    this.layers.signs.push({ text, color, fill, font, corners: [corner(from, y0), corner(to, y0), corner(to, y1), corner(from, y1)] });
  }

  // Steps coming down toward the viewer from height `top` at z = zTop.
  stairs(layer, x0, x1, zTop, top, { steps = Math.max(1, Math.round(top / 0.16)), run = 0.32 } = {}) {
    const rise = top / steps;
    for (let i = 0; i < steps; i++) {
      this.box(layer, x0, x1, 0, top - i * rise, zTop + i * run, zTop + (i + 1) * run, { skip: 'back' });
    }
    return zTop + steps * run; // where the steps reach the ground
  }
}

// Points around a circle, as [[x, z], ...]
export function circle(cx, cz, r, sides, turn = 0) {
  const points = [];
  for (let i = 0; i < sides; i++) {
    const a = turn + (i / sides) * Math.PI * 2;
    points.push([cx + Math.cos(a) * r, cz - Math.sin(a) * r]);
  }
  return points;
}

// A rectangle's corners as [[x, z], ...]
export const rectangle = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

// n evenly spaced positions centered between `from` and `to`
export function spread(n, from, to) {
  const step = (to - from) / n;
  return Array.from({ length: n }, (_, i) => from + step * (i + 0.5));
}
