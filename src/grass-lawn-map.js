// Where real lawn is: a fine map of the campus filled in once from the
// finished ground layers, in the same order the ground itself is painted
// (grass, then plazas, USC lawns, planting beds, roads, paths, water), then
// building, fountain, and furniture outlines. Whatever is on top wins, so a
// path or plaza crossing a lawn is not lawn. No drawing happens here.
// The same map says what the ground is made of anywhere, which is how footsteps sound (audio/sound.js).
import { Color } from 'three';
import { LANDSCAPE_COLORS } from './config.js';
import { BOUNDS } from './projection.js';

const PIXEL = 0.5; // meters per square of the map
const LAWN_LAYERS = ['grass', 'lawns (USC)'];
// What a square holds: a place in this list. LAWN is real lawn, where grass blades grow; the other 'grass' is artificial turf
const GROUND = ['concrete', 'grass', 'grass', 'leaves', 'dirt', 'brick', 'asphalt'];
const LAWN = 1, TURF = 2, LEAVES = 3, DIRT = 4;
const COVERED = { 'village plaza': 5, roads: 6 }; // the other layers count as concrete
const BEDS = { 'Ground Cover': LEAVES, Shrubs: LEAVES, Flowers: DIRT, Mulch: DIRT, Dirt: DIRT };
const COVER_LAYERS = ['plazas', 'village plaza', 'planting beds (USC)', 'roads', 'paths', 'water'];

// Paints the lawn map and returns a function (x, z) => true on real lawn, with
// madeOf(x, z) => what the ground there is made of (a name from GROUND).
// The map is a grid of PIXEL-sized squares; each layer's triangles are
// filled in turn, later layers painting over earlier ones.
export function lawnMap(ground, outlines) {
  const width = Math.ceil((BOUNDS.maxX - BOUNDS.minX) / PIXEL), height = Math.ceil((BOUNDS.maxZ - BOUNDS.minZ) / PIXEL);
  const painted = new Uint8Array(width * height);
  const px = (x) => (x - BOUNDS.minX) / PIXEL, pz = (z) => (z - BOUNDS.minZ) / PIXEL;

  // Fills every square whose middle lies inside the triangle
  const fillTriangle = (ax, az, bx, bz, cx, cz, value) => {
    const c0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), c1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const r0 = Math.max(0, Math.floor(Math.min(az, bz, cz))), r1 = Math.min(height - 1, Math.ceil(Math.max(az, bz, cz)));
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (!area) return;
    for (let row = r0; row <= r1; row++) {
      const z = row + 0.5;
      for (let col = c0; col <= c1; col++) {
        const x = col + 0.5;
        const w0 = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / area;
        const w1 = ((cx - bx) * (z - bz) - (cz - bz) * (x - bx)) / area;
        const w2 = ((ax - cx) * (z - cz) - (az - cz) * (x - cx)) / area;
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) painted[row * width + col] = value;
      }
    }
  };
  // valueOf(i): what to paint for the triangle whose first corner is point i
  const fillLayer = (mesh, valueOf) => {
    const position = mesh.geometry.attributes.position, index = mesh.geometry.index;
    if (!position) return;
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i, b = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2;
      fillTriangle(px(position.getX(a)), pz(position.getZ(a)), px(position.getX(b)), pz(position.getZ(b)), px(position.getX(c)), pz(position.getZ(c)), valueOf(a));
    }
  };
  // A planting bed's kind, from the color it was given (ground.js)
  const beds = Object.entries(BEDS).map(([type, value]) => ({ value, color: new Color(LANDSCAPE_COLORS[type]) }));
  const bedAt = (color, i) => {
    const off = (bed) => Math.abs(bed.color.r - color.getX(i)) + Math.abs(bed.color.g - color.getY(i)) + Math.abs(bed.color.b - color.getZ(i));
    return beds.reduce((best, bed) => (off(bed) < off(best) ? bed : best)).value;
  };
  for (const name of [LAWN_LAYERS[0], COVER_LAYERS[0], COVER_LAYERS[1], LAWN_LAYERS[1], ...COVER_LAYERS.slice(2)]) {
    const mesh = ground.getObjectByName(name);
    if (!mesh) continue;
    // In USC's layer only real turf counts: it is the untinted part (artificial turf is tinted)
    const color = mesh.geometry.attributes.color;
    if (LAWN_LAYERS.includes(name)) fillLayer(mesh, color ? (i) => (color.getX(i) > 0.97 && color.getZ(i) > 0.97 ? LAWN : TURF) : () => LAWN);
    else fillLayer(mesh, name === 'planting beds (USC)' && color ? (i) => bedAt(color, i) : () => COVERED[name] ?? 0);
  }
  // Buildings, fountains, furniture: clear every square inside each outline (row by row)
  for (const { rings } of outlines) {
    for (const ring of rings) {
      const zs = ring.map((p) => pz(p.z));
      const r0 = Math.max(0, Math.floor(Math.min(...zs))), r1 = Math.min(height - 1, Math.ceil(Math.max(...zs)));
      for (let row = r0; row <= r1; row++) {
        const z = row + 0.5, crossings = [];
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const az = zs[i], bz = zs[j];
          if (az > z !== bz > z) crossings.push(px(ring[i].x) + ((z - az) / (bz - az)) * (px(ring[j].x) - px(ring[i].x)));
        }
        crossings.sort((a, b) => a - b);
        for (let k = 0; k + 1 < crossings.length; k += 2) {
          for (let col = Math.max(0, Math.floor(crossings[k])); col <= Math.min(width - 1, Math.ceil(crossings[k + 1])); col++) painted[row * width + col] = 0;
        }
      }
    }
  }
  const at = (x, z) => {
    const col = Math.floor(px(x)), row = Math.floor(pz(z));
    return col >= 0 && row >= 0 && col < width && row < height ? painted[row * width + col] : 0;
  };
  return Object.assign((x, z) => at(x, z) === LAWN, { madeOf: (x, z) => GROUND[at(x, z)] });
}
