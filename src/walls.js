// Walls around one outline: brick with rows of windows, a stone band at the
// base and the top. Shared by automatic buildings and survey-measured ones.
import { TILE, TRIM } from './config.js';

export function ringArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return sum / 2;
}

// Adds the walls around one ring (outer wall or courtyard).
// Texture coordinates are in meters: across = distance along the wall,
// up = height above the ground. The textures repeat by their own real size.
// bottom: where the walls start (0 = the ground; higher for raised parts).
// only: optional string of '1'/'0', one per edge; edges marked '0' are skipped.
export function addWalls(layers, ring, isHole, wallTop, plain, index, bottom = 0, only = null) {
  // Which side of the ring is "outside the building"
  const outward = (ringArea(ring) > 0 ? 1 : -1) * (isHole ? -1 : 1);
  const tall = wallTop - bottom > TRIM.base + TRIM.top + 1;
  const base = bottom + (tall && bottom === 0 ? TRIM.base : 0); // stone base band only at ground level
  const top = tall ? wallTop - TRIM.top : wallTop;
  // Rows of windows fill whole floors; any leftover height is plain brick
  const floors = Math.floor((top - base) / TILE.wall.height);
  const windowTop = base + floors * TILE.wall.height;

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (only && only[i] === '0') continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.01) continue;
    const nx = ((b.z - a.z) / length) * outward;
    const nz = (-(b.x - a.x) / length) * outward;

    // One strip of wall between two heights. u0/u1: distance along the wall.
    const strip = (layer, y0, y1, u0, u1, vOffset = 0) => {
      if (y1 - y0 < 0.01) return;
      layer.quad(
        [a.x, y0, a.z, u0, y0 - vOffset], [b.x, y0, b.z, u1, y0 - vOffset],
        [b.x, y1, b.z, u1, y1 - vOffset], [a.x, y1, a.z, u0, y1 - vOffset],
        nx, 0, nz, index
      );
    };

    // Center the pattern on each wall so windows sit evenly, not cut at one end
    const u0 = TILE.wall.width / 2 - length / 2;
    const u1 = u0 + length;

    if (plain) {
      strip(layers.concrete, bottom, wallTop, u0, u1);
      continue;
    }
    strip(layers.stone, bottom, base, 0, length);
    const windows = floors > 0 && length >= TILE.minWindowWall;
    if (windows) {
      strip(layers.brickWindows, base, windowTop, u0, u1, base); // window rows start right above the base band
      strip(layers.brick, windowTop, top, u0, u1, base);
    } else {
      strip(layers.brick, base, top, u0, u1, base);
    }
    strip(layers.stone, top, wallTop, 0, length);
  }
}
