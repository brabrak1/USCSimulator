// Checks the vegetation data rules against the saved files.
// Run with:  npm run check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRange, nonTreeReason, estimateHeight, estimateTrunk, seededRandom, buildTrees } from '../src/vegetation/tree-data.js';
import { classify, FAMILIES } from '../src/vegetation/tree-species.js';
import { scatterInPolygon, insideWithMargin } from '../src/vegetation/planting-points.js';
import { projectRing } from '../src/projection.js';
import { VEGETATION } from '../src/config.js';
import { clearTreesFromBuildings } from '../src/vegetation/tree-clearance.js';

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const load = (file) => JSON.parse(readFileSync(path.join(dataDir, file), 'utf8')).features;
let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const usc = load('usc-trees.geojson');
const osm = load('trees.geojson');
const landscape = load('usc-landscape.geojson');

check('size classes parse; odd values give null', () => {
  assert.deepEqual(parseRange('15-30'), { min: 15, max: 30, openEnded: false });
  assert.deepEqual(parseRange(' 01-15 '), { min: 1, max: 15, openEnded: false });
  assert.deepEqual(parseRange('60+'), { min: 60, max: null, openEnded: true });
  assert.deepEqual(parseRange('0-6'), { min: 0, max: 6, openEnded: false });
  for (const bad of ['---', '', null, undefined, 'tall', '30-15', '-5']) assert.equal(parseRange(bad), null);
});

check('every height and trunk value in the inventory is understood', () => {
  for (const f of usc) {
    if (nonTreeReason(f.properties.name, f.properties.species)) continue;
    assert.ok(parseRange(f.properties.height), `height "${f.properties.height}" on ${f.id}`);
    assert.ok(parseRange(f.properties.trunk), `trunk "${f.properties.trunk}" on ${f.id}`);
  }
});

check('heights are feet converted to meters, inside the recorded class', () => {
  for (const [text, minFt, maxFt] of [['15-30', 15, 30], ['30-45', 30, 45], ['45-60', 45, 60]]) {
    for (let i = 0; i < 200; i++) {
      const meters = estimateHeight(text, 'broadUpright', seededRandom(`t${i}`));
      assert.ok(meters >= minFt * 0.3048 - 1e-9 && meters <= maxFt * 0.3048 + 1e-9, `${text} -> ${meters}`);
    }
  }
  for (let i = 0; i < 200; i++) {
    const open = estimateHeight('60+', 'fanPalm', seededRandom(`p${i}`));
    assert.ok(open >= 60 * 0.3048 && open <= 95 * 0.3048, `60+ palm -> ${open}`);
    const low = estimateHeight('01-15', 'broadUpright', seededRandom(`l${i}`));
    assert.ok(low >= FAMILIES.broadUpright.minFt * 0.3048 && low <= 15 * 0.3048, `01-15 -> ${low}`);
  }
});

check('trunk classes are inches of diameter converted to meters', () => {
  for (let i = 0; i < 100; i++) {
    const trunk = estimateTrunk('13-18', seededRandom(`k${i}`));
    assert.ok(trunk.meters >= 13 * 0.0254 && trunk.meters <= 18 * 0.0254);
  }
  assert.equal(estimateTrunk('---', seededRandom('x')), null);
});

check('non-tree rows are recognized whatever the capitalization or spacing', () => {
  assert.equal(nonTreeReason('VACANT SITE', 'Vacant site'), 'vacant site');
  assert.equal(nonTreeReason('  vacant   site ', ''), 'vacant site');
  assert.equal(nonTreeReason('', 'UNSUITABLE SITE'), 'unsuitable site');
  assert.equal(nonTreeReason('Stump', null), 'stump');
  assert.equal(nonTreeReason('CANARY ISLAND PINE', 'Pinus canariensis'), null);
});

const outlines = []; // building outlines only exist in the browser; that rule is checked there
const first = buildTrees({ uscFeatures: usc, osmFeatures: osm, outlines });

check('non-tree rows never become trees', () => {
  for (const tree of first.trees) assert.equal(nonTreeReason(tree.commonName, tree.species), null, tree.id);
  const expected = usc.filter((f) => nonTreeReason(f.properties.name, f.properties.species)).length;
  const { excluded } = first.report;
  assert.equal(excluded['vacant site'] + excluded['unsuitable site'] + excluded.stump, expected);
});

check('every record is accounted for', () => {
  const excluded = Object.values(first.report.excluded).reduce((a, b) => a + b, 0);
  assert.equal(first.report.rendered, usc.length + osm.length - excluded - first.report.osmDuplicates);
  assert.equal(new Set(first.trees.map((t) => t.id)).size, first.trees.length, 'ids are unique');
});

check('species mapping is repeatable, and the fallback is flagged', () => {
  assert.equal(classify('Pinus canariensis', 'CANARY ISLAND PINE').family, 'pine');
  assert.equal(classify('Washingtonia robusta', '').family, 'fanPalm');
  assert.equal(classify('Phoenix canariensis', '').family, 'featherPalm');
  assert.equal(classify('Cupressus sempervirens', '').family, 'cypress');
  assert.equal(classify('x Chitalpa tashkentensis', '').family, 'ornamental');
  assert.equal(classify('Platanus X hispanica', '').matchedBy, 'genus');
  assert.equal(classify('', 'Moreton Bay Fig').matchedBy, 'common');
  assert.equal(classify('Nonesuch imaginaria', 'MYSTERY TREE').matchedBy, 'fallback');
  for (const f of usc.slice(0, 500)) {
    assert.deepEqual(classify(f.properties.species, f.properties.name), classify(f.properties.species, f.properties.name));
  }
});

check('shuffling the input files changes nothing about any tree', () => {
  const shuffle = (list, seed) => {
    const random = seededRandom(seed);
    return list.map((item) => [random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);
  };
  const second = buildTrees({ uscFeatures: shuffle(usc, 'a'), osmFeatures: shuffle(osm, 'b'), outlines });
  assert.deepEqual(second.trees, first.trees);
  assert.deepEqual(second.report, first.report);
});

check('no OSM tree is drawn within the duplicate distance of a USC tree it could match', () => {
  const uscTrees = first.trees.filter((t) => t.source === 'usc');
  for (const added of first.trees.filter((t) => t.source === 'osm')) {
    for (const other of uscTrees) {
      const distance = Math.hypot(other.x - added.x, other.z - added.z);
      // An added OSM tree may sit near a USC tree only if that USC tree already absorbed a different OSM tree
      if (distance <= VEGETATION.osmDedupeDistance) assert.ok(other.osm, `${added.id} is ${distance.toFixed(1)} m from ${other.id}`);
    }
  }
});

check('sizes stay believable', () => {
  for (const tree of first.trees) {
    assert.ok(tree.height >= 0.9 && tree.height <= 30, `${tree.id} height ${tree.height}`);
    assert.ok(tree.crownWidth > 0.3 && tree.crownWidth <= 22, `${tree.id} crown ${tree.crownWidth}`);
    assert.ok(tree.trunkDiameter >= 0.05 && tree.trunkDiameter <= 1.1, `${tree.id} trunk ${tree.trunkDiameter}`);
  }
});

check('a malformed record is skipped without stopping the rest', () => {
  const broken = [{ id: 'bad/1', properties: { name: 'OAK' }, geometry: null }, { properties: null }, null, { id: 'bad/2', properties: { name: 'OAK' }, geometry: { type: 'Point', coordinates: ['x', 2] } }];
  const result = buildTrees({ uscFeatures: [...broken, ...usc.slice(0, 50)], osmFeatures: [], outlines });
  assert.equal(result.report.excluded.malformed, 4);
  assert.ok(result.trees.length > 0);
});

check('plants stay inside their beds, out of holes, and off the edges', () => {
  const beds = landscape.filter((f) => ['Shrubs', 'Flowers'].includes(f.properties.type));
  let withHoles = 0;
  let plants = 0;
  for (const bed of beds) {
    const raw = bed.geometry.type === 'Polygon' ? [bed.geometry.coordinates] : bed.geometry.coordinates;
    for (const rings of raw) {
      const polygon = rings.map(projectRing).filter(Boolean);
      if (polygon.length < 1) continue;
      if (polygon.length > 1) withHoles++;
      const margin = bed.properties.type === 'Shrubs' ? VEGETATION.shrubEdgeMargin : VEGETATION.flowerEdgeMargin;
      const spacing = bed.properties.type === 'Shrubs' ? VEGETATION.shrubSpacing : VEGETATION.flowerSpacing;
      const points = scatterInPolygon(bed.id, polygon, spacing, margin);
      const again = scatterInPolygon(bed.id, polygon, spacing, margin);
      assert.deepEqual(points.map((p) => [p.x, p.z]), again.map((p) => [p.x, p.z]), 'same every time');
      for (const p of points) assert.ok(insideWithMargin(p.x, p.z, polygon, margin - 1e-9), `${bed.id}`);
      plants += points.length;
    }
  }
  // A square bed with a square hole: nothing may land in the hole
  const square = (s) => [{ x: -s, z: -s }, { x: s, z: -s }, { x: s, z: s }, { x: -s, z: s }];
  const ringed = [square(10), square(5)];
  const points = scatterInPolygon('test', ringed, 1, 0.3);
  assert.ok(points.length > 100);
  for (const p of points) assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) >= 5.3 && Math.max(Math.abs(p.x), Math.abs(p.z)) <= 9.7);
  console.log(`      (${beds.length} beds, ${withHoles} with holes, ${plants} plants placed)`);
});

// A 20 m square building with a 6 m square courtyard in the middle
const box = (x0, x1, z0, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const obstacle = [{ id: 'test/building', height: 15, rings: [box(0, 20, 0, 20), box(7, 13, 7, 13)] }];
const sample = () => [
  { id: 'a-beside-wall', x: -2, z: 10, height: 12, crownWidth: 10 },
  { id: 'b-far-away', x: -30, z: 10, height: 12, crownWidth: 10 },
  { id: 'c-in-courtyard', x: 10, z: 10, height: 9, crownWidth: 8 },
  { id: 'd-short-wall', x: -2, z: 10, height: 60, crownWidth: 10 }, // its crown starts above the 15 m roof
  { id: 'e-under-arcade', x: 40, z: 40, height: 9, crownWidth: 4 },
];
const arcade = [{ id: 'test/arcade', height: 5, ring: box(35, 45, 35, 45) }];

check('crowns are narrowed to clear walls, never widened, and trees are not moved', () => {
  const { trees: kept } = clearTreesFromBuildings(sample(), obstacle, arcade);
  const byId = Object.fromEntries(kept.map((t) => [t.id, t]));
  assert.ok(byId['a-beside-wall'].crownWidth < 10 && byId['a-beside-wall'].crownWidth >= 5, 'beside a wall: narrowed, by at most half');
  assert.equal(byId['b-far-away'].crownWidth, 10, 'far from any wall: untouched');
  assert.equal(byId['d-short-wall'].crownWidth, 10, 'crown above the roof: untouched');
  for (const t of sample()) if (byId[t.id]) assert.deepEqual([byId[t.id].x, byId[t.id].z, byId[t.id].height], [t.x, t.z, t.height]);
});

check('a courtyard tree is kept (narrowed to its courtyard); a tree under a low roof is left out', () => {
  const { trees: kept, report } = clearTreesFromBuildings(sample(), obstacle, arcade);
  const courtyard = kept.find((t) => t.id === 'c-in-courtyard');
  assert.ok(courtyard && courtyard.crownWidth <= 7.3 && courtyard.crownWidth >= 4);
  assert.ok(!kept.some((t) => t.id === 'e-under-arcade') && report.underRoof.length === 1);
});

check('crown clearance does not depend on the order of trees or buildings', () => {
  const forward = clearTreesFromBuildings(sample(), obstacle, arcade).trees;
  const backward = clearTreesFromBuildings(sample().reverse(), [...obstacle].reverse(), arcade).trees;
  const key = (list) => JSON.stringify([...list].sort((p, q) => (p.id < q.id ? -1 : 1)));
  assert.equal(key(forward), key(backward));
});

console.log(`\n${passed} checks passed.\n`);
const r = first.report;
console.log('Tree report (without the building test, which runs in the browser):');
console.log(`  USC records ${r.uscRecords}, OSM records ${r.osmRecords}`);
console.log('  excluded:', JSON.stringify(r.excluded));
console.log(`  OSM: ${r.osmDuplicates} matched an existing USC tree, ${r.osmAdded} added`);
console.log(`  rendered ${r.rendered}; matched by`, JSON.stringify(r.matchedBy));
console.log('  families:', JSON.stringify(r.families));
console.log('  fallback species:', JSON.stringify(r.fallbackSpecies));
