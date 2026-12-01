// Turns the saved tree records into a clean list of trees to draw.
// No drawing happens here, so these rules can be checked on their own
// (see scripts/check-vegetation.js).
import { project, BOUNDS } from '../projection.js';
import { VEGETATION, SEASON_BLOOM } from '../config.js';
import { FAMILIES, classify, setBloomGenera } from './tree-species.js';
import { createBuildingTest } from './polygon-math.js';

setBloomGenera(Object.keys(SEASON_BLOOM));

const FEET_TO_METERS = 0.3048;
const INCHES_TO_METERS = 0.0254;

const tidy = (text) => String(text ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// Inventory rows that are not trees. Matched in either name field, ignoring
// capitalization and stray spaces. Returns the reason, or null for a real tree.
const NON_TREE = [
  ['vacant site', /\bvacant\b/],
  ['unsuitable site', /\bunsuitable\b/],
  ['stump', /\bstump\b/],
];
export function nonTreeReason(commonName, species) {
  const text = `${tidy(commonName)} | ${tidy(species)}`;
  for (const [reason, pattern] of NON_TREE) if (pattern.test(text)) return reason;
  return null;
}

// USC size classes look like "15-30", "60+", or "---" (unknown).
// Returns { min, max, openEnded } in the file's own units, or null.
export function parseRange(text) {
  const value = String(text ?? '').trim();
  let match = value.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
  if (match) {
    const min = Number(match[1]);
    const max = Number(match[2]);
    return max >= min ? { min, max, openEnded: false } : null;
  }
  match = value.match(/^(\d+(?:\.\d+)?)\s*\+$/);
  if (match) return { min: Number(match[1]), max: null, openEnded: true };
  return null; // "---", empty, or anything unexpected
}

// A repeatable number generator seeded from text (the tree's source ID), so a
// tree looks the same on every load and regardless of the order of the file.
export function seededRandom(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Height in meters from USC's height class (feet), estimated inside the class.
export function estimateHeight(heightText, family, random) {
  const rules = FAMILIES[family];
  const range = parseRange(heightText);
  let [minFt, maxFt] = rules.defaultFt; // no recorded height: a typical size for the family
  if (range) {
    minFt = range.min;
    maxFt = range.openEnded ? Math.max(range.min, rules.openEndedFt[1]) : range.max;
    if (range.openEnded) minFt = Math.max(minFt, rules.openEndedFt[0]);
    minFt = Math.min(Math.max(minFt, rules.minFt), maxFt); // nothing shorter than the family's floor
  }
  // Two rolls averaged: usually near the middle of the class, sometimes near an end
  const share = (random() + random()) / 2;
  const meters = lerp(minFt, maxFt, share) * FEET_TO_METERS;
  return rules.maxHeight ? Math.min(meters, rules.maxHeight) : meters;
}

// USC trunk classes ("07-12", "31+") are trunk DIAMETER in INCHES at chest
// height: the classes are the standard 6-inch tree-inventory steps, and no
// other unit gives believable trunks. Returns { meters, sizeIndex 0..1 } or null.
const TRUNK_OPEN_ENDED_IN = 42;
export function estimateTrunk(trunkText, random) {
  const range = parseRange(trunkText);
  if (!range) return null;
  const max = range.openEnded ? TRUNK_OPEN_ENDED_IN : range.max;
  const inches = lerp(range.min, max, random());
  return { meters: Math.max(0.05, inches * INCHES_TO_METERS), sizeIndex: clamp(inches / 36, 0, 1) };
}

// Works out everything about one tree's look from its record and its seed.
function describeTree(base, heightText, trunkText, leafType) {
  const random = seededRandom(base.id);
  const kind = classify(base.species, base.commonName, leafType);
  const rules = FAMILIES[kind.family];
  const height = estimateHeight(heightText, kind.family, random);
  const trunk = estimateTrunk(trunkText, random);
  const sizeIndex = trunk ? trunk.sizeIndex : 0.5;

  let crownWidth;
  let trunkDiameter;
  if (rules.crownRadius) {
    // Palms: the crown hardly changes with height; the trunk uses the recorded diameter
    crownWidth = lerp(rules.crownRadius[0], rules.crownRadius[1], random()) * 2;
    trunkDiameter = clamp(trunk ? trunk.meters : lerp(rules.trunk[0], rules.trunk[1], 0.5), rules.trunk[0], rules.trunk[1]);
  } else {
    // Others: crown width follows height, nudged wider for thicker recorded trunks
    const ratio = lerp(rules.crown[0], rules.crown[1], random());
    crownWidth = Math.min(height * ratio * lerp(0.88, 1.15, sizeIndex), rules.maxCrown);
    trunkDiameter = trunk ? trunk.meters : crownWidth * 0.05;
  }

  return {
    ...base,
    family: kind.family,
    matchedBy: kind.matchedBy,
    form: rules.forms[Math.floor(random() * rules.forms.length)],
    color: kind.bloom ? SEASON_BLOOM[kind.bloom] : kind.color,
    inBloom: Boolean(kind.bloom),
    height: Math.round(height * 100) / 100,
    crownWidth: Math.round(crownWidth * 100) / 100,
    trunkDiameter: Math.round(trunkDiameter * 100) / 100,
    rotation: random() * Math.PI * 2,
    shade: lerp(0.9, 1.1, random()), // modest lighter/darker variation
    warmth: lerp(-1, 1, random()), // modest yellower/bluer variation
  };
}

// The main job. uscFeatures / osmFeatures: GeoJSON features from the saved
// files. outlines: building outlines (optional). Returns { trees, report }.
export function buildTrees({ uscFeatures = [], osmFeatures = [], outlines = [], options = VEGETATION }) {
  const report = {
    uscRecords: uscFeatures.length,
    osmRecords: osmFeatures.length,
    excluded: { 'vacant site': 0, 'unsuitable site': 0, stump: 0, malformed: 0, 'repeated id': 0, 'entered twice at one spot': 0, 'outside the map area': 0, 'inside a building': 0 },
    insideBuilding: [], // left out: clearly inside a building
    insideBuildingByBuilding: {},
    nearBuildingEdge: [], // kept: just inside an outline edge
    osmDuplicates: 0,
    osmAdded: 0,
    fallbackSpecies: {},
    matchedBy: { species: 0, genus: 0, common: 0, fallback: 0 },
    families: {},
  };
  const insideBuilding = createBuildingTest(outlines);
  const inArea = (p) => p.x >= BOUNDS.minX && p.x <= BOUNDS.maxX && p.z >= BOUNDS.minZ && p.z <= BOUNDS.maxZ;

  // Reads one feature's position; a bad record is skipped, never fatal
  const locate = (feature) => {
    const coordinates = feature?.geometry?.type === 'Point' ? feature.geometry.coordinates : null;
    if (!coordinates || !Number.isFinite(coordinates[0]) || !Number.isFinite(coordinates[1]) || feature.id == null) return null;
    return project(coordinates[0], coordinates[1]);
  };

  // Rejects clearly wrong spots. Returns true if the tree should be left out.
  const badPlacement = (tree) => {
    if (!inArea(tree)) {
      report.excluded['outside the map area']++;
      return true;
    }
    const hit = insideBuilding(tree.x, tree.z);
    if (hit && hit.depth >= options.insideBuildingMargin) {
      report.excluded['inside a building']++;
      report.insideBuildingByBuilding[hit.id] = (report.insideBuildingByBuilding[hit.id] || 0) + 1;
      report.insideBuilding.push(`${tree.id} ${tree.commonName || tree.species || ''} is ${hit.depth.toFixed(1)} m inside ${hit.id}`);
      return true;
    }
    if (hit) report.nearBuildingEdge.push(`${tree.id} is ${hit.depth.toFixed(1)} m inside the edge of ${hit.id}`);
    return false;
  };

  // ---------- USC inventory: the main source ----------
  const seenIds = new Set();
  const candidates = [];
  for (const feature of uscFeatures) {
    try {
      const properties = feature?.properties ?? {};
      const reason = nonTreeReason(properties.name, properties.species);
      if (reason) {
        report.excluded[reason]++;
        continue;
      }
      const point = locate(feature);
      if (!point) {
        report.excluded.malformed++;
        continue;
      }
      if (seenIds.has(feature.id)) {
        report.excluded['repeated id']++;
        continue;
      }
      seenIds.add(feature.id);
      candidates.push({
        id: String(feature.id),
        source: 'usc',
        x: point.x,
        z: point.z,
        species: String(properties.species ?? '').trim(),
        commonName: String(properties.name ?? '').trim(),
        recordedHeight: String(properties.height ?? '').trim(), // USC class, feet
        recordedTrunk: String(properties.trunk ?? '').trim(), // USC class, inches of diameter
      });
    } catch {
      report.excluded.malformed++;
    }
  }

  // The same species recorded twice at one spot is one tree entered twice.
  // Keep the taller class; on a tie, the lower ID. Sorting first makes the
  // result independent of the order of the file.
  candidates.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const cellSize = Math.max(options.osmDedupeDistance, 1);
  const grid = new Map();
  const cellOf = (p) => `${Math.floor(p.x / cellSize)},${Math.floor(p.z / cellSize)}`;
  const neighbours = (p) => {
    const cx = Math.floor(p.x / cellSize);
    const cz = Math.floor(p.z / cellSize);
    const found = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) found.push(...(grid.get(`${cx + i},${cz + j}`) ?? []));
    return found;
  };
  const classTop = (tree) => parseRange(tree.recordedHeight)?.min ?? -1;
  const kept = [];
  for (const tree of candidates) {
    const twin = neighbours(tree).find(
      (other) => tidy(other.species) === tidy(tree.species) && Math.hypot(other.x - tree.x, other.z - tree.z) <= options.stackedDistance
    );
    if (twin) {
      report.excluded['entered twice at one spot']++;
      if (classTop(tree) > classTop(twin)) {
        twin.recordedHeight = tree.recordedHeight; // keep the taller class on the surviving record
        twin.recordedTrunk = tree.recordedTrunk;
      }
      continue;
    }
    if (badPlacement(tree)) continue;
    kept.push(tree);
    const key = cellOf(tree);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(tree);
  }

  const trees = kept.map((tree) => describeTree(tree, tree.recordedHeight, tree.recordedTrunk));

  // ---------- OSM trees: only where USC has none ----------
  // Each OSM tree is matched to the nearest unmatched USC tree within the
  // threshold. One USC tree can absorb only one OSM tree, so two distinct
  // OSM neighbours are never merged into one.
  const byId = new Map(trees.map((tree) => [tree.id, tree]));
  const osm = [];
  for (const feature of osmFeatures) {
    try {
      const point = locate(feature);
      if (!point) {
        report.excluded.malformed++;
        continue;
      }
      osm.push({ feature, point, id: String(feature.id) });
    } catch {
      report.excluded.malformed++;
    }
  }
  osm.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const pairs = [];
  for (const entry of osm) {
    for (const other of neighbours(entry.point)) {
      const distance = Math.hypot(other.x - entry.point.x, other.z - entry.point.z);
      if (distance <= options.osmDedupeDistance) pairs.push({ entry, usc: other, distance });
    }
  }
  pairs.sort((a, b) => a.distance - b.distance || (a.entry.id < b.entry.id ? -1 : 1));
  const matchedOsm = new Set();
  const matchedUsc = new Set();
  for (const { entry, usc } of pairs) {
    if (matchedOsm.has(entry.id) || matchedUsc.has(usc.id)) continue;
    matchedOsm.add(entry.id);
    matchedUsc.add(usc.id);
    report.osmDuplicates++;
    // Keep OSM's extra details on the USC tree (names, wiki links)
    const { natural, id, ...tags } = entry.feature.properties ?? {};
    byId.get(usc.id).osm = { id: entry.id, tags };
  }
  for (const entry of osm) {
    if (matchedOsm.has(entry.id)) continue;
    const tags = entry.feature.properties ?? {};
    const base = {
      id: entry.id,
      source: 'osm',
      x: entry.point.x,
      z: entry.point.z,
      species: String(tags.species ?? tags.genus ?? '').trim(),
      commonName: String(tags['taxon:en'] ?? tags['species:en'] ?? tags.name ?? '').trim(),
      recordedHeight: tags.height ? `${tags.height} m (OSM)` : '',
      recordedTrunk: '',
    };
    if (badPlacement(base)) continue;
    const tree = describeTree(base, null, null, tags.leaf_type);
    const osmHeight = parseFloat(tags.height); // OSM heights are meters
    if (osmHeight > 0) tree.height = osmHeight;
    trees.push(tree);
    report.osmAdded++;
  }

  // A stable order, so the lookup table doesn't depend on the order of the files
  trees.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const tree of trees) {
    report.matchedBy[tree.matchedBy]++;
    report.families[tree.family] = (report.families[tree.family] || 0) + 1;
    if (tree.matchedBy === 'fallback') {
      const name = tree.species || tree.commonName || '(no species recorded)';
      report.fallbackSpecies[name] = (report.fallbackSpecies[name] || 0) + 1;
    }
  }
  report.rendered = trees.length;
  return { trees, report };
}
