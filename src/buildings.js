// Turns building records into textured 3D shapes: brick walls with windows,
// stone trim bands at the base and top, and roofs. Everything is merged into
// one mesh per material. Also returns each building's outline for collision.
import * as THREE from 'three';
import { loadBuildingRecords } from './building-sources.js';
import { MeshData } from './mesh-data.js';
import { addRoof, roofRise } from './roofs.js';
import { PLAIN_BUILDING_TYPES, SURVEY_HEIGHTS, SURVEY_ROOFS } from './config.js';
import { addWalls, addFacadeWalls, addSunshades } from './walls.js';
import { PALETTE } from './landmarks/palette.js';
import { facadeRow, facadeRowFor, facadeRowFacing, facadeProfileAt, createFacadeMaterial, finishFacadeMaterial } from './facades.js';
import { streetFacade } from './facade-profiles.js';
import { loadSurvey, addSurveyBuilding } from './survey-buildings.js';
import { LANDMARK_BUILDINGS, LANDMARK_SITES, LANDMARK_KEEPS_TOWERS, LANDMARK_ABSORBED } from './landmarks/index.js';
import { createSignMesh, createPaintedSignMesh } from './landmarks/signs.js';
import { createFenceMesh } from './landmarks/campus-fence.js';
import { isCanopy, addCanopy } from './canopies.js';
import { markHoles } from './controls/collision.js';
import { patchShader } from './shader-patch.js';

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
  for (const record of records) markHoles(record.polygons); // courtyards are holes in their building's collision
  const layers = {
    brickWindows: new MeshData(),
    brick: new MeshData(),
    stone: new MeshData(),
    concrete: new MeshData(),
    roof: new MeshData(),
    shingle: new MeshData(), // grey asphalt shingle on the old clapboard houses off campus
    detail: new MeshData(), // flat-colored landmark details: glass, doors, bronze
    facade: new MeshData(), // walls painted from each building's photo profile (facades.js)
    signs: [], // lettering on landmarks
    inside: new MeshData(), // rooms seen through shop windows, with their own steady light
    fence: [], // iron pickets (landmarks/campus-fence.js)
  };
  const outlines = []; // { id, height, rings: [[{x, z}, ...], ...] }
  const roofs = []; // { id, height, ring }
  const walk = []; // places to stand above the ground: terraces, stairs (see player/walk-surfaces.js)
  const ceilings = []; // covered walks: something overhead to bump into
  const paved = []; // walkable paved areas inside landmarks: no grass grows there
  const cuts = []; // sunken places below the street: { ring, y | ramp, cut: true } (see player/walk-surfaces.js)
  let pitchedRoofs = 0;

  records.forEach((record, index) => {
    // Towers and parts that belong to a hand-built landmark are not drawn:
    // the landmark builds its own (unless it asks to keep them as they are).
    if (record.partOf && LANDMARK_BUILDINGS[record.partOf] && !LANDMARK_KEEPS_TOWERS.has(record.partOf)) return;
    if (LANDMARK_ABSORBED.has(record.id)) return; // drawn by another landmark, inside its outline
    // ...and the same for a building explicitly opted in to survey roof levels
    if (record.partOf && byId.has(record.partOf) && surveyFor(byId.get(record.partOf)).roofs) return;
    // A hand-built landmark replaces the automatic walls and roof. The
    // footprint still blocks walking unless the landmark supplies its own outline.
    const landmark = LANDMARK_BUILDINGS[record.id];
    if (landmark) {
      const built = landmark({ layers, record, index }) ?? {};
      record.height = built.height ?? record.height;
      outlines.push({ id: record.id, height: record.height, rings: built.collision ?? record.polygons.flat(), ...(built.minimap ? { minimap: built.minimap } : {}), ...(built.passages ? { passages: built.passages } : {}) });
      for (const roof of built.roofs ?? []) roofs.push({ id: record.id, ...roof });
      walk.push(...(built.walk ?? []));
      for (const cut of built.cuts ?? []) { cuts.push({ ...cut, cut: true }); paved.push(cut.ring); roofs.push({ id: record.id, height: 0.1, ring: cut.ring }); } // no grass or trees over a sunken place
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
    // A building (or a tower or wing of one) with a photo profile gets its own
    // facade; a profile is a reading of the real walls, so it wins over "plain"
    const facadeId = facadeRow(record.id) >= 0 ? record.id : record.partOf && facadeRow(record.partOf) >= 0 ? record.partOf : null;
    // Off-campus houses, flats and shops with no profile get a street facade by kind
    const street = facadeId || plain || record.source !== 'osm' || record.renderOnly ? null : streetFacade(record.id, tags, footprintArea(record));
    // Old houses with no roof shape mapped have the pitched roofs the streets show
    const shape = tags['roof:shape'] ?? (street?.pitched ? 'hipped' : undefined);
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
    const row = facadeId ? facadeRow(facadeId) : street ? facadeRowFor(street.key, street.profile) : -1;
    const rowFacing = (facing, mx, mz) => facadeRowFacing(facadeId, row, facing, mx, mz);

    // In each polygon the first ring is the outer wall; the rest are courtyards
    for (const [outer, ...holes] of record.polygons) {
      outline.rings.push(outer, ...holes); // courtyard walls block walking too
      if (record.hidden) continue; // drawn as its parts instead
      // Plain concrete buildings (stadiums, parking) get a concrete top, not roof tiles
      const roofLayer = plain ? layers.concrete : street?.shingle ? layers.shingle : layers.roof;
      // The roof goes first: it decides how high the walls must be to meet it
      const roofed = addRoof(roofLayer, layers.brick, outer, holes, shape, wallTop, rise, index);
      if (roofed.pitched) pitchedRoofs++;
      if (row >= 0) {
        addFacadeWalls(layers.facade, outer, false, roofed.wallTop, row, index, bottom, null, rowFacing);
        for (const hole of holes) addFacadeWalls(layers.facade, hole, true, roofed.wallTop, row, index, bottom, null, rowFacing);
        if (facadeProfileAt(row)?.shades || facadeProfileAt(row)?.faces?.some((f) => f.shades)) addSunshades(layers.detail, outer, false, roofed.wallTop, rowFacing, index, PALETTE.white);
        continue;
      }
      addWalls(layers, outer, false, roofed.wallTop, plain, index, bottom);
      for (const hole of holes) addWalls(layers, hole, true, roofed.wallTop, plain, index, bottom);
    }
    // Towers and parts are drawn but don't block walking: the footprint under them does
    if (!record.renderOnly) outlines.push(outline);
  });

  // Landmarks that aren't buildings: statue pedestals, fountains, plaza features
  const sites = LANDMARK_SITES.map((site, i) => {
    const built = site.build({ layers, index: records.length + i, records }) ?? {};
    if (built.collision) outlines.push({ id: site.id, height: built.collisionHeight ?? built.height ?? 2, rings: built.collision, ...(built.passages ? { passages: built.passages } : {}) });
    // Covered areas (arcade roofs): walkable underneath, but trees must not poke through
    for (const roof of built.roofs ?? []) {
      roofs.push({ id: site.id, ...roof });
      if (roof.height >= 2) ceilings.push(roof);
    }
    walk.push(...(built.walk ?? []));
    for (const cut of built.cuts ?? []) { cuts.push({ ...cut, cut: true }); paved.push(cut.ring); roofs.push({ id: site.id, height: 0.1, ring: cut.ring }); }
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
    layers.shingle.toMesh('shingle roofs', new THREE.MeshStandardMaterial({ color: '#7A7672', roughness: 0.95 })),
    layers.detail.toMesh('landmark details', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })),
    layers.facade.toMesh('photo facades', createFacadeMaterial())
  );
  const signs = createSignMesh(layers.signs);
  if (signs) group.add(signs);
  const painted = createPaintedSignMesh(layers.signs);
  if (painted) group.add(painted);
  if (layers.inside.positions.length) group.add(layers.inside.toMesh('shop insides', new THREE.MeshBasicMaterial({ vertexColors: true })));
  const fence = createFenceMesh(layers.fence);
  if (fence) group.add(fence);
  // Look up a building from a vertex's buildingIndex: id, source, code, name, height
  group.userData.buildings = records.map(({ id, source, code, name, shortName, height, partOf, survey: measured }) => ({
    id, source, code, name, shortName, height, partOf, survey: measured,
  })).concat(sites);
  if (survey) console.log(`Survey (opt-in): ${surveyed.roofs} buildings drawn with measured roof levels, ${surveyed.heights} with a measured height only`);
  console.log(`Roofs: ${pitchedRoofs} pitched (from roof:shape tags), the rest flat`);
  // The facade shader is added once the shadow system has prepared the material (loading.js)
  const finish = () => {
    finishFacadeMaterial(group.getObjectByName('photo facades').material);
    lightLandmarkWindows(group.getObjectByName('landmark details').material);
  };
  return { mesh: group, outlines, roofs, walk, ceilings, paved, cuts, count: outlines.length, finish };
}

// Landmarks are plain colored shapes, so their windows are known by their glass colors. After dark they are lit
// in patches, some rooms bright and some dark, and iron lanterns glow (uWindowsLit: lighting.js).
function lightLandmarkWindows(material) {
  patchShader(material, 'landmark-windows', (shader) => {
    shader.uniforms.uGlassColors = { value: [PALETTE.glass, PALETTE.glassLight, PALETTE.lanternGlass].map((c) => new THREE.Vector3(...(c.isColor ? c.toArray() : c))) };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGlassColors[ 3 ];\nfloat isGlassColor( vec3 c, vec3 glass ) { return 1.0 - smoothstep( 0.004, 0.012, distance( c, glass ) ); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if ( uWindowsLit > 0.0 ) {
          vec3 at = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
          float room = 0.06 + 0.9 * smoothstep( 0.3, 0.6, 0.5 + 0.5 * sin( at.x * 0.53 + 1.7 * sin( at.z * 0.41 ) + floor( at.y / 4.2 ) * 2.6 ) );
          float glass = max( isGlassColor( vColor.rgb, uGlassColors[ 0 ] ), isGlassColor( vColor.rgb, uGlassColors[ 1 ] ) );
          totalEmissiveRadiance += uWindowsLit * vec3( 1.0, 0.5, 0.14 ) * max( glass * room, 1.6 * isGlassColor( vColor.rgb, uGlassColors[ 2 ] ) );
        }`);
  });
}

// Plan area of a record's outer walls, square meters
function footprintArea(record) {
  let total = 0;
  for (const [outer] of record.polygons ?? []) {
    let sum = 0;
    for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) sum += outer[j].x * outer[i].z - outer[i].x * outer[j].z;
    total += Math.abs(sum) / 2;
  }
  return total;
}
