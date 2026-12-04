// Writes a .gz copy beside every text file of the built site (default dist),
// which the multiplayer server sends to browsers that accept gzip
// (MP_STATIC_DIR). Part of the Docker image build; run after vite build.
//   node scripts/precompress.mjs [folder]
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'dist');
const TEXT = new Set(['.html', '.js', '.css', '.json', '.geojson', '.svg', '.txt', '.glb']);
let files = 0, before = 0, after = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) { walk(file); continue; }
    if (!TEXT.has(path.extname(name)) || statSync(file).size < 1024) continue;
    const data = readFileSync(file), zipped = gzipSync(data, { level: 9 });
    if (zipped.length > data.length * 0.9) continue; // not worth it
    writeFileSync(`${file}.gz`, zipped);
    files++; before += data.length; after += zipped.length;
  }
}
walk(root);
console.log(`precompressed ${files} files in ${path.relative(process.cwd(), root) || '.'}: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
