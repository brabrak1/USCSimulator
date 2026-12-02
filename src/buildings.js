// Turns building records into textured 3D shapes: brick walls with windows,
// stone trim bands at the base and top, and roofs. Everything is merged into
// one mesh per material. Also returns each building's outline for collision.
import * as THREE from 'three';
import { loadBuildingRecords } from './building-sources.js';
import { MeshData } from './mesh-data.js';
import { addRoof, roofRise } from './roofs.js';
import { PLAIN_BUILDING_TYPES, SURVEY_HEIGHTS, SURVEY_ROOFS } from './config.js';
import { addWalls } from './walls.js';
import { loadSurvey, addSurveyBuilding } from './survey-buildings.js';
import { LANDMARK_BUILDINGS, LANDMARK_SITES, LANDMARK_KEEPS_TOWERS } from './landmarks/index.js';
import { createSignMesh } from './landmarks/signs.js';
import { isCanopy, addCanopy } from './canopies.js';

export async function loadBuildings(textures) {
  const records = await loadBuildingRecords();
  // The LiDAR survey is only loaded when some building has been opted in (see config.js)
  const survey = SURVEY_HEIGHTS.length || SURVEY_ROOFS.length ? await loadSurvey() : null;
  const surveyed = { roofs: 0, heights: 0 };
  // What the survey may do for one building. Hand-built landmarks and
  // deliberately set heights are never touched.
  const surveyFor = (record) => {
    const measured = survey?.[record.id];
    if (!measured || record.renderOnly || record.heightFixed || LANDMARK_BUILDINGS[record.id]) return {};
    const roofs = measured.parts && SURVEY_ROOFS.includes(record.id) ? measured : null;
    // For a height alone, use the main roof's height, not the tallest corner
    const height = roofs ? measured.h : SURVEY_HEIGHTS.includes(record.id) ? measured.mh ?? measured.h : null;
    return { roofs, height };
  };
  const byId = new Map(records.map((record) => [record.id, record]));
  const layers = {
    brickWindows: new MeshData(),
    brick: new MeshData(),
    stone: new MeshData(),
    concrete: new MeshData(),
    roof: new MeshData(),
    detail: new MeshData(), // flat-colored landmark details: glass, doors, bronze
    signs: [], // lettering on landmarks
  };
  const outlines = []; // { id, height, rings: [[{x, z}, ...], ...] }
  const roofs = []; // { id, height, ring }
  const walk = []; // places to stand above the ground: terraces, stairs (see player/walk-surfaces.js)
  const ceilings = []; // covered walks: something overhead to bump into
  const paved = []; // walkable paved areas inside landmarks: no grass grows there
  let pitchedRoofs = 0;

  records.forEach((record, index) => {
    // Towers and parts that belong to a hand-built landmark are not drawn:
    // the landmark builds its own (unless it asks to keep them as they are).
    if (record.partOf && LANDMARK_BUILDINGS[record.partOf] && !LANDMARK_KEEPS_TOWERS.has(record.partOf)) return;
    // ...and the same for a building explicitly opted in to survey roof levels
    if (record.partOf && byId.has(record.partOf) && surveyFor(byId.get(record.partOf)).roofs) return;
    // A hand-built landmark replaces the automatic walls and roof. The
    // footprint still blocks walking unless the landmark supplies its own outline.
    const landmark = LANDMARK_BUILDINGS[record.id];
    if (landmark) {
      const built = landmark({ layers, record, index }) ?? {};
      record.height = built.height ?? record.height;
      outlines.push({ id: record.id, height: record.height, rings: built.collision ?? record.polygons.flat() });
      for (const roof of built.roofs ?? []) roofs.push({ id: record.id, ...roof });
      walk.push(...(built.walk ?? []));
      ceilings.push(...(built.ceilings ?? [])); // covered walks inside the landmark: something overhead to bump into
      // Paved areas you can walk on inside a landmark (the Coliseum's peristyle deck): no grass blades, no trees
      for (const ring of built.paved ?? []) { paved.push(ring); roofs.push({ id: record.id, height: 0.1, ring }); }
      return;
    }

    const tags = record.osmTags ?? record.tags ?? {};
    // Open-sided roofs: a slab on posts. Only the posts block walking; the slab is overhead.
    if (isCanopy(tags)) {
      const canopy = addCanopy(layers, record, index);
      if (!record.renderOnly) {
        if (canopy.posts.length) outlines.push({ id: record.id, height: record.height, rings: canopy.posts });
        ceilings.push(...canopy.ceilings);
      }
      for (const ceiling of canopy.ceilings) roofs.push({ id: record.id, height: record.height, ring: ceiling.ring });
      return;
    }
    const measured = surveyFor(record);
    if (measured.height) {
      record.height = measured.height; // measured above the ground under the building
      record.survey = measured.roofs ? 'roof levels' : 'height';
    }
    // Stadiums, parking structures, sheds and the like: plain concrete, no windows
    const plain = PLAIN_BUILDING_TYPES.includes(tags.building) || tags.category === 'Parking' || record.tags?.category === 'Parking' || tags.amenity === 'parking';
    const shape = tags['roof:shape'];
    const rise = roofRise(record, shape);
    const wallTop = record.height - rise;
    const outline = { id: record.id, height: record.height, rings: [] };
    if (measured.roofs) {
      // Measured roof levels replace the single block. The footprint still blocks walking.
      for (const polygon of record.polygons) outline.rings.push(...polygon);
      addSurveyBuilding(layers, measured.roofs, index, plain);
      outlines.push(outline);
      surveyed.roofs++;
      return;
    }
    if (measured.height) surveyed.heights++;
    const bottom = Math.min(record.minHeight ?? 0, wallTop - 0.5);

    // In each polygon the first ring is the outer wall; the rest are courtyards
    for (const [outer, ...holes] of record.polygons) {
      outline.rings.push(outer, ...holes); // courtyard walls block walking too
      if (record.hidden) continue; // drawn as its parts instead
      // Plain concrete buildings (stadiums, parking) get a concrete top, not roof tiles
      const roofLayer = plain ? layers.concrete : layers.roof;
      // The roof goes first: it decides how high the walls must be to meet it
      const roofed = addRoof(roofLayer, layers.brick, outer, holes, shape, wallTop, rise, index);
      if (roofed.pitched) pitchedRoofs++;
      addWalls(layers, outer, false, roofed.wallTop, plain, index, bottom);
      for (const hole of holes) addWalls(layers, hole, true, roofed.wallTop, plain, index, bottom);
    }
    // Towers and parts are drawn but don't block walking: the footprint under them does
    if (!record.renderOnly) outlines.push(outline);
  });

  // Landmarks that aren't buildings: statue pedestals, fountains, plaza features
  const sites = LANDMARK_SITES.map((site, i) => {
    const built = site.build({ layers, index: records.length + i, records }) ?? {};
    if (built.collision) outlines.push({ id: site.id, height: built.collisionHeight ?? built.height ?? 2, rings: built.collision });
    // Covered areas (arcade roofs): walkable underneath, but trees must not poke through
    for (const roof of built.roofs ?? []) {
      roofs.push({ id: site.id, ...roof });
      if (roof.height >= 2) ceilings.push(roof);
    }
    walk.push(...(built.walk ?? []));
    return { id: site.id, source: 'landmark', name: site.name, height: built.height };
  });

  const material = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  const group = new THREE.Group();
  group.name = 'buildings';
  group.add(
    layers.brickWindows.toMesh('brick walls with windows', material(textures.brickWindows)),
    layers.brick.toMesh('brick walls', material(textures.brick)),
    layers.stone.toMesh('stone trim', material(textures.stone)),
    layers.concrete.toMesh('concrete walls', material(textures.concreteWall)),
    layers.roof.toMesh('roofs', material(textures.roof)),
    layers.detail.toMesh('landmark details', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }))
  );
  const signs = createSignMesh(layers.signs);
  if (signs) group.add(signs);
  // Look up a building from a vertex's buildingIndex: id, source, code, name, height
  group.userData.buildings = records.map(({ id, source, code, name, shortName, height, partOf, survey: measured }) => ({
    id, source, code, name, shortName, height, partOf, survey: measured,
  })).concat(sites);
  if (survey) console.log(`Survey (opt-in): ${surveyed.roofs} buildings drawn with measured roof levels, ${surveyed.heights} with a measured height only`);
  console.log(`Roofs: ${pitchedRoofs} pitched (from roof:shape tags), the rest flat`);
  return { mesh: group, outlines, roofs, walk, ceilings, paved, count: outlines.length };
}
