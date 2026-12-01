// Step 0: writes the app's current building records (the result of its
// USC > OpenStreetMap source selection) to source-data/cache/records.json,
// so the survey pipeline measures exactly the buildings the app draws.
// Run with: node survey/export-records.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
// The app loads its data with fetch('/data/...'); here that reads the files directly
globalThis.fetch = async (url) => ({ json: async () => JSON.parse(readFileSync(root + 'public' + url, 'utf8')) });
const log = console.log; console.log = () => {};
const { loadBuildingRecords } = await import('../src/building-sources.js');
const records = await loadBuildingRecords();
console.log = log;
const round = (v) => Math.round(v * 100) / 100;
const out = records.map((r) => ({
  id: r.id, source: r.source, code: r.code, name: r.name ?? r.shortName, height: r.height, minHeight: r.minHeight ?? 0,
  renderOnly: !!r.renderOnly, hidden: !!r.hidden, partOf: r.partOf, kind: r.kind,
  building: (r.osmTags ?? r.tags ?? {}).building, roofShape: (r.osmTags ?? r.tags ?? {})['roof:shape'],
  polygons: r.polygons.map((rings) => rings.map((ring) => ring.map((p) => [round(p.x), round(p.z)]))),
}));
mkdirSync(root + 'source-data/cache', { recursive: true });
writeFileSync(root + 'source-data/cache/records.json', JSON.stringify(out));
console.log(`${out.length} records: ${out.filter((r) => r.source === 'usc').length} USC, ${out.filter((r) => r.source === 'osm').length} OSM, ${out.filter((r) => r.renderOnly).length} towers/parts, ${out.filter((r) => r.hidden).length} hidden`);
