// Decides which building footprints to use and how tall each one is.
// Priority: building-overrides.geojson > USC Facilities data > OpenStreetMap.
// Returns plain "building records" that buildings.js turns into 3D shapes.
import { projectRing } from './projection.js';
import {
  USE_USC_BUILDINGS, METERS_PER_LEVEL, DEFAULT_BUILDING_HEIGHT, CANOPY,
  REPLACE_OVERLAP, SAME_BUILDING_OVERLAP, OUTLINE_TOLERANCE, USC_MIN_PART_AREA, USC_SKIP_CODES, TOWER_MIN_INSIDE,
} from './config.js';

const loadJson = (file) => fetch(`/data/${file}`).then((r) => r.json());

// ---------- shape helpers (all in scene meters) ----------

// Removes points that barely change the outline (Douglas-Peucker).
// USC's outlines are far more detailed than we can use.
function simplifyRing(points, tolerance) {
  if (points.length <= 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    const a = points[first];
    const b = points[last];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz) || 1;
    let worst = 0;
    let index = -1;
    for (let i = first + 1; i < last; i++) {
      const distance = Math.abs((points[i].x - a.x) * dz - (points[i].z - a.z) * dx) / length;
      if (distance > worst) {
        worst = distance;
        index = i;
      }
    }
    if (worst > tolerance) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  const result = points.filter((_, i) => keep[i]);
  return result.length >= 3 ? result : points;
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

// polygons: [[outerRing, ...holeRings], ...]
function pointInPolygons(x, z, polygons) {
  return polygons.some(
    (polygon) => pointInRing(x, z, polygon[0]) && !polygon.slice(1).some((hole) => pointInRing(x, z, hole))
  );
}

function boundsOf(polygons) {
  const box = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  for (const polygon of polygons) {
    for (const p of polygon[0]) {
      box.minX = Math.min(box.minX, p.x);
      box.maxX = Math.max(box.maxX, p.x);
      box.minZ = Math.min(box.minZ, p.z);
      box.maxZ = Math.max(box.maxZ, p.z);
    }
  }
  return box;
}

const boxesTouch = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

// A grid of test points inside a building, used to measure overlap
function samplePoints(record) {
  const { minX, minZ, maxX, maxZ } = record.box;
  const points = [];
  const N = 14;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = minX + ((i + 0.5) / N) * (maxX - minX);
      const z = minZ + ((j + 0.5) / N) * (maxZ - minZ);
      if (pointInPolygons(x, z, record.polygons)) points.push({ x, z });
    }
  }
  return points;
}

// For one building: how much of it is covered by each of `others` (0 to 1)
function coverage(record, others) {
  const points = (record.samples ??= samplePoints(record));
  const nearby = others.filter((other) => boxesTouch(record.box, other.box));
  const byOther = new Map();
  let covered = 0;
  if (points.length && nearby.length) {
    for (const p of points) {
      const hit = nearby.find((other) => pointInPolygons(p.x, p.z, other.polygons));
      if (!hit) continue;
      covered++;
      byOther.set(hit, (byOther.get(hit) || 0) + 1 / points.length);
    }
  }
  return { total: points.length ? covered / points.length : 0, byOther };
}

// ---------- turning GeoJSON into records ----------

function toPolygons(geometry, tolerance) {
  const raw = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const polygons = [];
  for (const rings of raw) {
    const outer = projectRing(rings[0]);
    if (!outer) continue;
    const holes = rings.slice(1).map(projectRing).filter(Boolean);
    polygons.push([outer, ...holes].map((ring) => simplifyRing(ring, tolerance)));
  }
  return polygons;
}

function ringArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return Math.abs(sum / 2);
}

// minPartArea: pieces smaller than this (square meters) are left out
function makeRecord(id, source, feature, extra, minPartArea = 0) {
  const polygons = toPolygons(feature.geometry, OUTLINE_TOLERANCE).filter(
    (polygon) => ringArea(polygon[0]) >= minPartArea
  );
  if (!polygons.length) return null;
  return { id, source, polygons, box: boundsOf(polygons), tags: feature.properties, ...extra };
}

// "MARK TAPER HALL OF HUMANITIES" -> "Mark Taper Hall of Humanities"
function titleCase(text) {
  const small = /^(of|and|the|for|in|at|to|a|an|by|on)$/;
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word, i) => (i > 0 && small.test(word) ? word : word.replace(/(^|[-.&/(])([a-z])/g, (m, pre, c) => pre + c.toUpperCase())))
    .join(' ')
    .replace(/\bMc([a-z])/g, (m, c) => 'Mc' + c.toUpperCase());
}

const positive = (value) => (parseFloat(value) > 0 ? parseFloat(value) : null);

// OSM height rules: `height` tag, then levels x 3.5 m
const osmHeight = (tags) => positive(tags.height) ?? (positive(tags['building:levels']) ? positive(tags['building:levels']) * METERS_PER_LEVEL : null);

// ---------- the main job ----------

export async function loadBuildingRecords() {
  const [osmData, partData, heightOverrides, overrideData, uscData] = await Promise.all([
    loadJson('buildings.geojson'),
    loadJson('building-parts.geojson'),
    loadJson('heights.json'),
    loadJson('building-overrides.geojson'),
    USE_USC_BUILDINGS ? loadJson('usc-buildings.geojson') : { features: [] },
  ]);

  let osm = osmData.features
    .map((f) => makeRecord(f.id, 'osm', f, { name: f.properties.name, height: osmHeight(f.properties) }))
    .filter(Boolean);

  // USC outlines include every free-standing column as its own tiny piece;
  // USC_MIN_PART_AREA leaves those out.
  let usc = uscData.features
    .filter((f) => !USC_SKIP_CODES.includes(f.properties.code))
    .map((f) =>
      makeRecord(
        `usc/${f.properties.code}`,
        'usc',
        f,
        {
          code: f.properties.code,
          name: f.properties.name && titleCase(f.properties.name),
          height: positive(f.properties.height) ?? (positive(f.properties.floors) ? f.properties.floors * METERS_PER_LEVEL : null),
        },
        USC_MIN_PART_AREA
      )
    )
    .filter(Boolean);

  const overrides = overrideData.features
    .map((f, i) =>
      makeRecord(f.properties.id ?? `override/${f.properties.code ?? i}`, 'override', f, {
        code: f.properties.code,
        name: f.properties.name,
        height: positive(f.properties.height) ?? osmHeight(f.properties),
        remove: f.properties.remove === true, // an override can also just delete what's under it
        beside: f.properties.beside === true, // ...or stand as a building of its own, replacing nothing
      })
    )
    .filter(Boolean);

  // USC replaces any OSM building it overlaps
  const report = { osmReplaced: 0, partial: [], measuredHeights: 0 };
  const tallerCandidates = []; // replaced OSM buildings that might be towers: [osmBuilding, uscBuilding]
  if (usc.length) {
    const keptOsm = [];
    for (const building of osm) {
      const { total, byOther } = coverage(building, usc);
      if (total < REPLACE_OVERLAP) {
        if (total > 0.05) report.partial.push(`${building.id} ${building.name ?? ''} kept (only ${Math.round(total * 100)}% under USC)`);
        keptOsm.push(building);
        continue;
      }
      report.osmReplaced++;
      if (total < 0.6) report.partial.push(`${building.id} ${building.name ?? ''} replaced (but only ${Math.round(total * 100)}% under USC)`);

      // Same building in both sources? (The USC outline sits inside the OSM
      // one, and no other USC building shares it.) Then borrow OSM's measured
      // height and friendlier name: USC's height is only "floors x 12 ft".
      const [match, share] = [...byOther.entries()].sort((a, b) => b[1] - a[1])[0];
      const sameBuilding =
        share / total >= 0.9 && coverage(match, [building]).total >= SAME_BUILDING_OVERLAP;
      if (sameBuilding) {
        if (positive(building.tags.height)) {
          match.height = positive(building.tags.height);
          match.heightFrom = building.id;
          report.measuredHeights++;
        }
        match.shortName = building.name;
        match.osmTags = building.tags; // roof shape and similar details
      } else {
        // A different OSM building overlapping a USC footprint. If it turns
        // out taller than the USC building it may be a tower (decided below).
        tallerCandidates.push([building, match, share]);
      }
    }
    osm = keptOsm;
  }

  // Overrides replace anything they overlap, from either source
  const replacing = overrides.filter((o) => !o.beside);
  if (replacing.length) {
    const survives = (building) => coverage(building, replacing).total < REPLACE_OVERLAP;
    osm = osm.filter(survives);
    usc = usc.filter(survives);
  }

  const records = [...overrides.filter((o) => !o.remove), ...usc, ...osm];
  for (const record of records) {
    // heights.json always wins, keyed by id ("way/123", "usc/THH", ...)
    // A height typed into heights.json or an override outline is a deliberate
    // choice: nothing automatic may replace it later
    record.heightFixed = positive(heightOverrides[record.id]) !== null || record.source === 'override';
    // An open-sided roof (a canopy, a bus shelter) with no height given is low, not a 10 m block
    const fallback = (record.osmTags ?? record.tags)?.building === 'roof' ? CANOPY.defaultHeight : DEFAULT_BUILDING_HEIGHT;
    record.height = positive(heightOverrides[record.id]) ?? record.height ?? fallback;
  }

  // ---------- towers and other parts with their own height ----------
  // The footprints above stay the outline (for collision, code, and name).
  // On top of them we draw: (1) OSM building:part pieces, and (2) OSM
  // buildings inside a USC footprint that are taller than it.
  const extras = [];
  const tallerThanUsc = []; // for the console report
  const notApplied = [];

  const addExtra = (piece, host, kind) => {
    piece.renderOnly = true; // drawn, but not used for collision
    piece.partOf = host?.id;
    piece.kind = kind;
    piece.height = positive(heightOverrides[piece.id]) ?? piece.height;
    extras.push(piece);
    if (host?.source === 'usc' && piece.height > host.height + 5) {
      tallerThanUsc.push(
        `${host.code} ${host.name}: USC outline ${host.height} m, OSM ${kind} ${piece.id} ${piece.height} m`
      );
    }
  };

  // (1) building:part pieces
  const footprintIds = new Set(osmData.features.map((f) => f.id));
  const parts = partData.features
    .filter((f) => !footprintIds.has(f.id)) // some outlines are tagged as a part too; skip those
    .map((f) =>
      makeRecord(f.id, 'osm-part', f, {
        height: osmHeight(f.properties),
        minHeight: positive(f.properties.min_height) ?? (positive(f.properties['building:min_level']) ?? 0) * METERS_PER_LEVEL,
      })
    )
    .filter((part) => part && part.height); // a part with no height tells us nothing

  const partsByHost = new Map();
  for (const part of parts) {
    const { total, byOther } = coverage(part, records);
    const host = total >= REPLACE_OVERLAP ? [...byOther.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;
    // Skip parts that would be invisible: lower than the building and fully inside it
    if (host && part.height <= host.height + 0.5 && total >= 0.9) continue;
    addExtra(part, host, 'part');
    if (host) partsByHost.set(host, [...(partsByHost.get(host) ?? []), part]);
  }
  // An OSM building mostly made of parts is drawn as its parts only
  // (the usual OSM convention); its outline still blocks walking.
  for (const [host, hostParts] of partsByHost) {
    if (host.source === 'osm' && coverage(host, hostParts).total >= SAME_BUILDING_OVERLAP) host.hidden = true;
  }

  // (2) taller OSM buildings sitting inside one USC footprint (towers)
  for (const [building, host, share] of tallerCandidates) {
    if (!building.height || building.height <= host.height + 0.5) continue;
    if (share >= TOWER_MIN_INSIDE) {
      addExtra(building, host, 'building');
    } else if (building.height > host.height + 5) {
      // Taller, but it spreads across several USC buildings, so we can't tell
      // which one it describes. Left alone; listed for a manual check.
      notApplied.push(
        `${host.code} ${host.name}: USC outline ${host.height} m, OSM building ${building.id} ${building.name ?? ''} ${building.height} m (only ${Math.round(share * 100)}% of it is inside this USC footprint)`
      );
    }
  }

  records.push(...extras);
  for (const record of records) delete record.samples;

  console.log(
    `Buildings: ${records.length} total = ${usc.length} USC + ${osm.length} OSM + ${overrides.length} overrides. ` +
      `${report.osmReplaced} OSM buildings replaced by USC footprints; ${report.measuredHeights} USC buildings use OSM's measured height.`
  );
  if (report.partial.length) console.log('Partial overlaps worth a look:\n  ' + report.partial.join('\n  '));
  console.log(
    `Towers and parts drawn on top of footprints: ${extras.length}.` +
      (tallerThanUsc.length ? ` More than 5 m taller than the USC outline:\n  ${tallerThanUsc.join('\n  ')}` : '') +
      (notApplied.length ? `\nTaller in OSM but NOT applied (check by hand):\n  ${notApplied.join('\n  ')}` : '')
  );
  return records;
}
