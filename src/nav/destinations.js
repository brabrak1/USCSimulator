// The places people go, and how each connects to the walking network.
//   building      what it is (categories, each with its source)
//   access point  one door, with where it came from and how sure it is
//   place         an outdoor gathering spot with its arrival junctions
// A building is kept apart from its doors: a building can have many doors,
// and many future destinations (classrooms, dorm rooms) share one door.
// Interiors are not modeled, so every destination ends at a door or an
// outdoor arrival point; what happens after arrival is a later feature.
import { pointInRing, distanceToRing } from '../vegetation/polygon-math.js';
import { doorFront } from './approach.js';
import { DOOR_OWNERS } from '../door-owners.js';

// Doors USC's survey marks as not meant for arriving
const NOT_FOR_ARRIVAL = new Set(['Emergency Exit', 'Exit Only', 'Authorized Personnel Only', 'Storage', 'Utility']);

const RESIDENTIAL_NAME = /residence hall|residential college|residential building|apartments|townhomes|honors college|house residence|street residence/i;
const RESIDENTIAL_TAG = new Set(['dormitory', 'apartments', 'residential']);
const NOT_ACADEMIC_NAME = /structure|stadium|bookstore|campus center|student union|health|club|theatre|theater|aquatics|track|pavilion|religious|hotel|restaurant|credit union|station|child care|parish|auditorium|village|alumni house|event center|tower/i;

// What a building is for, from the saved map data. Each answer names its source.
export function categorize(record, curated = []) {
  const osm = record.osmTags ?? {}, name = record.name ?? '', found = [];
  const add = (category, source, confidence) => { if (!found.some((c) => c.category === category)) found.push({ category, source, confidence }); };
  for (const entry of curated) add(entry.category, entry.source, entry.confidence);
  if (osm.amenity === 'library') { add('library', 'OpenStreetMap amenity=library', 'high'); add('study', 'a library', 'medium'); }
  else if (/\blibrary\b/i.test(name)) { add('library', 'USC building name', 'high'); add('study', 'a library', 'medium'); }
  if (RESIDENTIAL_TAG.has(osm.building)) add('residential', `OpenStreetMap building=${osm.building}`, 'high');
  else if (RESIDENTIAL_NAME.test(name)) add('residential', 'USC building name', 'high');
  if (/restaurant|dining|kitchen|caf[eé]/i.test(name)) add('dining', 'USC building name', 'medium');
  const isAcademicTag = ['university', 'college', 'school'].includes(osm.building);
  if (isAcademicTag && !osm.amenity && !found.length && !NOT_ACADEMIC_NAME.test(name)) add('academic', 'OpenStreetMap building=university and a USC name that is not a service building; whether it holds classrooms is not in the data', 'medium');
  return found;
}

// entrances: features of usc-entrances.geojson. Returns the registry plus the
// approach links to add to the network (as cuts into existing connections).
export function buildAccessPoints({ entrances, records, outlines, project, finder, tester, overrides }) {
  const recordOf = new Map(records.filter((r) => r.code && !r.partOf).map((r) => [r.code, r]));
  const recordById = new Map(records.map((r) => [r.id, r]));
  const ringsOf = new Map(outlines.map((o) => [o.id, o.rings]));
  const accessPoints = [], cuts = [];
  const sorted = [...entrances].sort((a, b) => Number(a.id.split('/').pop()) - Number(b.id.split('/').pop()));

  for (const feature of sorted) {
    const p = feature.properties, [lon, lat] = feature.geometry.coordinates, at = project(lon, lat);
    const record = recordById.get(DOOR_OWNERS[feature.id]) ?? recordOf.get(p.code), fix = overrides[feature.id] ?? {};
    const ap = {
      id: feature.id, building: record ? record.id : null, code: p.code ?? null,
      x: r3(at.x), z: r3(at.z), level: p.level ?? null, note: p.note ?? null, wheelchair: p.wheelchair ?? null,
      source: 'USC Facilities BuildingEntrance survey point', primary: fix.primary ? true : undefined,
    };
    accessPoints.push(ap);
    const set = (status, why, confidence) => { ap.status = status; if (why) ap.why = why; ap.confidence = confidence; };

    if (!record) { set('unresolved', p.code ? `no building with code ${p.code} is drawn` : 'the survey point names no building', 'none'); continue; }
    if (fix.disable) { set('excluded', `override: ${fix.why}`, 'none'); continue; }
    if (NOT_FOR_ARRIVAL.has(p.note)) { set('excluded', `USC marks this door "${p.note}"`, 'high'); continue; }
    if (p.level !== '1') { set('provisional', `USC records this door on level "${p.level}"; the game models only the ground level`, 'low'); continue; }
    const rings = ringsOf.get(record.id);
    if (!rings) { set('unresolved', 'the building has no walk-blocking outline in the game', 'none'); continue; }
    const front = fix.arrive ? { ok: true, x: fix.arrive[0], z: fix.arrive[1], nx: 0, nz: 0 } : doorFront(rings, at.x, at.z);
    if (!front.ok) { set('unresolved', front.why, 'none'); continue; }
    // A neighbor drawn proud of this building's footprint (Sample Hall's front, drawn with the Tutor
    // Campus Center) can cover the spot: step out past it, then stand the usual gap beyond
    if (!fix.arrive && tester.insideAt?.(front.x, front.z)) {
      let moved = 0;
      while (moved < 3 && tester.insideAt(front.x, front.z)) { front.x += front.nx * 0.25; front.z += front.nz * 0.25; moved += 0.25; }
      if (!tester.insideAt(front.x, front.z)) { front.x += front.nx * 0.75; front.z += front.nz * 0.75; }
    }
    // Someone has to be able to stand there: a spot squeezed between two walls is not an arrival point
    const squeezed = tester.pushedAt(front.x, front.z);
    if (squeezed > 0.15) { set('unresolved', `the spot outside the door is too tight to stand in (walls push a body ${squeezed.toFixed(2)} m aside)`, 'none'); continue; }
    ap.arrive = [r3(front.x), r3(front.z)];

    let found;
    if (fix.approach) {
      // A hand-drawn approach still has to be walked
      const points = [ap.arrive, ...fix.approach];
      const walked = tester.bothWays(points);
      const join = finder.find({ x: points.at(-1)[0], z: points.at(-1)[1], nx: 0, nz: 0 });
      found = walked.forward.ok && walked.back.ok && join.ok
        ? { ...join, ok: true, points: [...points, join.points[1]], crosses: [], byOverride: fix.why }
        : { ok: false, why: `the override approach fails: ${(walked.forward.ok ? walked.back : walked.forward).why ?? join.why}` };
    } else found = finder.find(front);

    if (found.ok || found.provisional) {
      ap.approach = { points: found.points, length: pathLength(found.points), crosses: found.crosses, onEdge: found.edge.id, byOverride: found.byOverride };
      if (found.ok) {
        set('verified', null, 'high');
        cuts.push({ ap: ap.id, edge: found.edge.id, segment: found.segment, t: found.t, x: found.points.at(-1)[0], z: found.points.at(-1)[1] });
      } else set('provisional', found.why, 'low');
    } else set('unresolved', found.why, 'none');
  }
  return { accessPoints, cuts };
}

// Buildings worth routing to: any with a category or a surveyed door
export function buildRegistry(records, accessPoints, curated) {
  const doors = new Map();
  for (const ap of accessPoints) if (ap.building) { if (!doors.has(ap.building)) doors.set(ap.building, []); doors.get(ap.building).push(ap); }
  const buildings = [];
  for (const record of records) {
    if (record.partOf || record.renderOnly) continue;
    const categories = categorize(record, curated[record.id]);
    const own = doors.get(record.id) ?? [];
    if (!categories.length && !own.length) continue;
    const count = (status) => own.filter((ap) => ap.status === status).length;
    buildings.push({
      id: record.id, code: record.code ?? null, name: record.shortName ?? record.name ?? null, categories,
      accessPoints: own.map((ap) => ap.id),
      doors: { verified: count('verified'), provisional: count('provisional'), unresolved: count('unresolved'), excluded: count('excluded') },
      // Rooms, floors, and corridors are not in any saved data. Nothing is invented.
      interior: { modeled: false, rooms: null },
    });
  }
  return buildings.sort((a, b) => (a.id < b.id ? -1 : 1));
}

// Outdoor places arrive at mapped junctions on or inside their outline
export function buildPlaces(places, outlineRings, nodes) {
  return places.map((place) => {
    const ring = outlineRings.get(place.outline);
    if (!ring) return { id: place.id, name: place.name, category: 'gathering', status: 'unresolved', why: `outline ${place.outline} was not found`, arrivals: [] };
    const reach = place.around ?? 2;
    const arrivals = nodes.filter((n) => pointInRing(n.x, n.z, ring) || distanceToRing(n.x, n.z, ring) <= reach).map((n) => n.id);
    const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length, cz = ring.reduce((s, p) => s + p.z, 0) / ring.length;
    return {
      id: place.id, name: place.name, category: 'gathering', x: r3(cx), z: r3(cz),
      source: `OpenStreetMap ${place.outline} outline; arrival at mapped path junctions ${place.around ? `within ${place.around} m of` : 'on or inside'} it`,
      status: arrivals.length ? 'verified' : 'unresolved', why: arrivals.length ? undefined : 'no usable path junction on or inside the outline', arrivals,
    };
  });
}

const r3 = (value) => Math.round(value * 1000) / 1000;
const pathLength = (points) => r3(points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0));
