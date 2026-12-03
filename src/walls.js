// Walls around one outline: brick with rows of windows, a stone band at the
// base and the top. Shared by automatic buildings and survey-measured ones.
import { TILE, TRIM } from './config.js';
import { facadeProfileAt } from './facades.js';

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

// Walls painted by the facade shader (facades.js) from a building's photo
// profile: one strip per edge, with the wall's own span and length attached,
// and texture coordinates measured from the middle of each wall so the
// windows sit evenly on it. row: the profile's row (facadeRow).
export function addFacadeWalls(layer, ring, isHole, wallTop, row, index, bottom = 0, only = null, rowFacing = null) {
  const outward = (ringArea(ring) > 0 ? 1 : -1) * (isHole ? -1 : 1);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (only && only[i] === '0') continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.01 || wallTop - bottom < 0.01) continue;
    const nx = ((b.z - a.z) / length) * outward;
    const nz = (-(b.x - a.x) / length) * outward;
    const facing = ((Math.atan2(nx, -nz) * 180) / Math.PI + 360) % 360; // compass direction the wall looks toward
    layer.facade = [rowFacing ? rowFacing(facing, (a.x + b.x) / 2, (a.z + b.z) / 2) : row, bottom, wallTop, length];
    const u0 = -length / 2, u1 = length / 2;
    layer.quad(
      [a.x, bottom, a.z, u0, bottom], [b.x, bottom, b.z, u1, bottom],
      [b.x, wallTop, b.z, u1, wallTop], [a.x, wallTop, a.z, u0, wallTop],
      nx, 0, nz, index
    );
    layer.facade = null;
  }
}

// Deep horizontal sunshades in front of the window rows of a facade profile
// that asks for them (profile.shades): a slab over the window heads of every
// upper floor, and optionally a ledge at every sill, on each wall long enough
// to hold a window whose own row has windows. Drawn as plain colored boxes.
export function addSunshades(layer, ring, isHole, wallTop, rowFor, index, color) {
  const outward = (ringArea(ring) > 0 ? 1 : -1) * (isHole ? -1 : 1);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 2.5) continue;
    const nx = ((b.z - a.z) / length) * outward, nz = (-(b.x - a.x) / length) * outward;
    const facing = ((Math.atan2(nx, -nz) * 180) / Math.PI + 360) % 360;
    const p = facadeProfileAt(rowFor(facing, (a.x + b.x) / 2, (a.z + b.z) / 2));
    if (!p?.shades || p.style === 'none') continue;
    const { depth, thick = 0.35, ledge = false } = p.shades;
    const ground = p.groundHeight > 0 ? p.groundHeight : p.floor;
    const levels = [];
    for (let y0 = ground; y0 + p.sill + p.win[1] <= wallTop - p.cornice + 0.05; y0 += p.floor) {
      levels.push(y0 + p.sill + p.win[1]);
      if (ledge) levels.push(y0 + p.sill - thick);
    }
    const tx = (b.x - a.x) / length, tz = (b.z - a.z) / length;
    for (const y of levels) {
      // a slab standing out from the wall: corners along the wall, then out
      const c = [[a.x, a.z], [b.x, b.z], [b.x + nx * depth, b.z + nz * depth], [a.x + nx * depth, a.z + nz * depth]];
      const at = (k, h) => [c[k][0], h, c[k][1]];
      layer.color = color;
      const quad = (p0, p1, p2, p3, n) => layer.quad([...p0, 0, 0], [...p1, 1, 0], [...p2, 1, 1], [...p3, 0, 1], n[0], n[1], n[2], index);
      quad(at(3, y + thick), at(2, y + thick), at(1, y + thick), at(0, y + thick), [0, 1, 0]); // top
      quad(at(0, y), at(1, y), at(2, y), at(3, y), [0, -1, 0]); // underside
      quad(at(3, y), at(2, y), at(2, y + thick), at(3, y + thick), [nx, 0, nz]); // front edge
      quad(at(0, y), at(3, y), at(3, y + thick), at(0, y + thick), [-tx, 0, -tz]); // ends
      quad(at(2, y), at(1, y), at(1, y + thick), at(2, y + thick), [tx, 0, tz]);
    }
  }
}
