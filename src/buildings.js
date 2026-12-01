// Turns building records into textured 3D shapes: brick walls with windows,
// stone trim bands at the base and top, and roofs. Everything is merged into
// one mesh per material. Also returns each building's outline for collision.
import * as THREE from 'three';
import { loadBuildingRecords } from './building-sources.js';
import { MeshData } from './mesh-data.js';
import { addRoof, roofRise } from './roofs.js';
import { TILE, TRIM, PLAIN_BUILDING_TYPES } from './config.js';
import { LANDMARK_BUILDINGS, LANDMARK_SITES } from './landmarks/index.js';
import { createSignMesh } from './landmarks/signs.js';

function ringArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return sum / 2;
}

// Adds the walls around one ring (outer wall or courtyard).
// Texture coordinates are in meters: across = distance along the wall,
// up = height above the ground. The textures repeat by their own real size.
// bottom: where the walls start (0 = the ground; higher for raised parts).
function addWalls(layers, ring, isHole, wallTop, plain, index, bottom = 0) {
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

export async function loadBuildings(textures) {
  const records = await loadBuildingRecords();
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
  let pitchedRoofs = 0;

  records.forEach((record, index) => {
    // Towers and parts that belong to a hand-built landmark are not drawn:
    // the landmark builds its own.
    if (record.partOf && LANDMARK_BUILDINGS[record.partOf]) return;
    // A hand-built landmark replaces the automatic walls and roof. The
    // footprint still blocks walking unless the landmark supplies its own outline.
    const landmark = LANDMARK_BUILDINGS[record.id];
    if (landmark) {
      const built = landmark({ layers, record, index }) ?? {};
      record.height = built.height ?? record.height;
      outlines.push({ id: record.id, height: record.height, rings: built.collision ?? record.polygons.flat() });
      return;
    }

    const tags = record.osmTags ?? record.tags ?? {};
    // Stadiums, parking structures, sheds and the like: plain concrete, no windows
    const plain = PLAIN_BUILDING_TYPES.includes(tags.building) || tags.category === 'Parking';
    const shape = tags['roof:shape'];
    const rise = roofRise(record, shape);
    const wallTop = record.height - rise;
    const outline = { id: record.id, height: record.height, rings: [] };
    const bottom = Math.min(record.minHeight ?? 0, wallTop - 0.5);

    // In each polygon the first ring is the outer wall; the rest are courtyards
    for (const [outer, ...holes] of record.polygons) {
      outline.rings.push(outer, ...holes); // courtyard walls block walking too
      if (record.hidden) continue; // drawn as its parts instead
      addWalls(layers, outer, false, wallTop, plain, index, bottom);
      for (const hole of holes) addWalls(layers, hole, true, wallTop, plain, index, bottom);
      // Plain concrete buildings (stadiums, parking) get a concrete top, not roof tiles
      const roofLayer = plain ? layers.concrete : layers.roof;
      if (addRoof(roofLayer, layers.brick, outer, holes, shape, wallTop, rise, index)) pitchedRoofs++;
    }
    // Towers and parts are drawn but don't block walking: the footprint under them does
    if (!record.renderOnly) outlines.push(outline);
  });

  // Landmarks that aren't buildings: statue pedestals, fountains, plaza features
  const sites = LANDMARK_SITES.map((site, i) => {
    const built = site.build({ layers, index: records.length + i, records }) ?? {};
    if (built.collision) outlines.push({ id: site.id, height: built.height ?? 2, rings: built.collision });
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
  group.userData.buildings = records.map(({ id, source, code, name, shortName, height, partOf }) => ({
    id, source, code, name, shortName, height, partOf,
  })).concat(sites);
  console.log(`Roofs: ${pitchedRoofs} pitched (from roof:shape tags), the rest flat`);
  return { mesh: group, outlines, count: outlines.length };
}
