// Draws a top-down picture of one area: what is drawn at a standing
// person's height (grey), walkable surfaces (blue, darker = higher), and
// collision edges colored by what they do to a person on the ground:
//   red     blocks a standing person and is taller than a jump can clear
//   orange  low enough to jump over (top at most the jump height above the ground under it)
//   green   overhead only (its underside above a standing person's head)
// Run with: node scripts/collision-map.mjs x z size out.png [band0 band1]
// (band: the heights to show drawn surfaces for; default a standing person's).
import { writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { loadWorld } from './nav/world.mjs';

// Or: node scripts/collision-map.mjs usc/ADM out.png  (the area round one solid's outline)
let [cx, cz, size, out, b0 = 0.15, b1 = 1.6] = process.argv.slice(2);
const world = await loadWorld();
if (Number.isNaN(Number(cx))) {
  const boxes = world.collision.solids.filter((s) => s.id === cx).map((s) => s.box);
  out = cz; [b0 = 0.15, b1 = 1.6] = process.argv.slice(4);
  const x0 = Math.min(...boxes.map((b) => b[0])), z0 = Math.min(...boxes.map((b) => b[1])), x1 = Math.max(...boxes.map((b) => b[2])), z1 = Math.max(...boxes.map((b) => b[3]));
  cx = (x0 + x1) / 2; cz = (z0 + z1) / 2; size = Math.max(x1 - x0, z1 - z0) + 8;
}
const X = Number(cx), Z = Number(cz), S = Number(size), PX = 900, scale = PX / S;
const { PLAYER } = await import('../src/config.js');
const img = Buffer.alloc(PX * PX * 3, 255);
const put = (px, py, [r, g, b]) => { if (px < 0 || py < 0 || px >= PX || py >= PX) return; const i = (py * PX + px) * 3; img[i] = r; img[i + 1] = g; img[i + 2] = b; };
const toPx = (x, z) => [Math.round((x - X + S / 2) * scale), Math.round((z - Z + S / 2) * scale)];
const line = (a, b, color, w = 1) => { const [x0, y0] = toPx(a.x, a.z), [x1, y1] = toPx(b.x, b.z); const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); for (let s = 0; s <= n; s++) { const x = Math.round(x0 + ((x1 - x0) * s) / n), y = Math.round(y0 + ((y1 - y0) * s) / n); for (let i = -w; i <= w; i++) for (let j = -w; j <= w; j++) put(x + i, y + j, color); } };

// walkable levels and drawn geometry, per pixel
for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) {
  const x = X - S / 2 + (px + 0.5) / scale, z = Z - S / 2 + (py + 0.5) / scale;
  const levels = world.surfaces.levelsAt(x, z);
  const top = levels[levels.length - 1]?.top ?? 0;
  if (levels.length > 1 || top !== 0) {
    const shade = Math.max(60, 235 - Math.abs(top) * 12);
    put(px, py, top < 0 ? [shade, 235, shade] : [shade, shade, 255]);
    if (levels.some((l) => Number.isFinite(l.bottom))) if ((px + py) % 6 === 0) put(px, py, [40, 40, 160]); // a deck: open underneath
  }
}
world.mesh.traverse((child) => {
  if (!child.isMesh) return;
  const p = child.geometry.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const ys = [p.getY(i), p.getY(i + 1), p.getY(i + 2)];
    if (Math.max(...ys) < Number(b0) || Math.min(...ys) > Number(b1)) continue;
    const xs = [p.getX(i), p.getX(i + 1), p.getX(i + 2)], zs = [p.getZ(i), p.getZ(i + 1), p.getZ(i + 2)];
    if (Math.max(...xs) < X - S / 2 || Math.min(...xs) > X + S / 2 || Math.max(...zs) < Z - S / 2 || Math.min(...zs) > Z + S / 2) continue;
    for (let k = 0; k < 3; k++) line({ x: xs[k], z: zs[k] }, { x: xs[(k + 1) % 3], z: zs[(k + 1) % 3] }, [150, 150, 150], 0);
  }
});
for (const solid of world.collision.solidsIn(X - S / 2, Z - S / 2, X + S / 2, Z + S / 2)) {
  const color = solid.y0 > PLAYER.height ? [20, 170, 60] : solid.y1 <= PLAYER.jumpHeight + 0.01 ? [255, 140, 0] : [220, 20, 20];
  for (const ring of solid.rings) for (let i = 0; i < ring.length; i++) line(ring[i], ring[(i + 1) % ring.length], color, 1);
}
// grid every 10 m
for (let g = Math.ceil((X - S / 2) / 10) * 10; g < X + S / 2; g += 10) line({ x: g, z: Z - S / 2 }, { x: g, z: Z + S / 2 }, [225, 225, 225], 0);
for (let g = Math.ceil((Z - S / 2) / 10) * 10; g < Z + S / 2; g += 10) line({ x: X - S / 2, z: g }, { x: X + S / 2, z: g }, [225, 225, 225], 0);

// PNG
const raw = Buffer.alloc((PX * 3 + 1) * PX);
for (let y = 0; y < PX; y++) { raw[y * (PX * 3 + 1)] = 0; img.copy(raw, y * (PX * 3 + 1) + 1, y * PX * 3, (y + 1) * PX * 3); }
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(PX, 0); ihdr.writeUInt32BE(PX, 4); ihdr[8] = 8; ihdr[9] = 2;
await writeFile(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`wrote ${out}: ${S} m across, centered on (${X}, ${Z}); north is up`);
