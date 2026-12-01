// Flat ground layers: grass, plazas, roads, paths, and water.
// Each layer is merged into a single mesh (one draw call per layer).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { project, projectRing, BOUNDS } from './projection.js';
import { LAYER_HEIGHT, WAY_WIDTH, COLORS, LANDSCAPE_COLORS } from './config.js';
import { loadLandscape } from './vegetation/landscape.js';
import { MODELED_FOUNTAINS } from './fountains.js';
import { patchShader, NOISE_GLSL } from './shader-patch.js';

const EDGE_MARGIN = 60; // keep roads this far past the bounding box, drop the rest
const JOINT_SIDES = 8; // roundness of strip corners and ends
const FOUNTAIN_RADIUS = 1.5; // for fountains mapped as a single point
const VILLAGE_PLAZA = 'way/727175816'; // OpenStreetMap id of the USC Village plaza
const GRASS_BUMP = 0.6; // strength of the fine relief on grass (kept low: it only shows close up)

const loadFeatures = (file) => fetch(`/data/${file}`).then((r) => r.json()).then((d) => d.features);

const polygonsOf = (geometry) =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];

const linesOf = (geometry) =>
  geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : [];

const inArea = (p) =>
  p.x > BOUNDS.minX - EDGE_MARGIN && p.x < BOUNDS.maxX + EDGE_MARGIN &&
  p.z > BOUNDS.minZ - EDGE_MARGIN && p.z < BOUNDS.maxZ + EDGE_MARGIN;

// Filled areas -> flat triangles (courtyard-style holes are cut out)
function areaGeometries(features) {
  const geometries = [];
  for (const feature of features) {
    for (const polygon of polygonsOf(feature.geometry)) {
      const outer = projectRing(polygon[0]);
      if (!outer) continue;
      const toVec2 = (points) => points.map((p) => new THREE.Vector2(p.x, -p.z));
      const shape = new THREE.Shape(toVec2(outer));
      for (const ring of polygon.slice(1)) {
        const hole = projectRing(ring);
        if (hole) shape.holes.push(new THREE.Path(toVec2(hole)));
      }
      const geometry = new THREE.ShapeGeometry(shape);
      geometry.rotateX(-Math.PI / 2); // lay flat, facing up
      geometries.push(geometry);
    }
  }
  return geometries;
}

// Lines -> strips: a rectangle per segment plus a round joint at every point
function stripGeometry(features) {
  const positions = [];
  // Adds one triangle, ordering its corners so that it always faces up
  const triangle = (ax, az, bx, bz, cx, cz) => {
    const facesUp = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0;
    if (facesUp) positions.push(ax, 0, az, bx, 0, bz, cx, 0, cz);
    else positions.push(ax, 0, az, cx, 0, cz, bx, 0, bz);
  };
  // (texture coordinates are added below: simply each point's position in meters)

  for (const feature of features) {
    const half = (WAY_WIDTH[feature.properties.highway] ?? 3) / 2;
    for (const line of linesOf(feature.geometry)) {
      const points = line.map(([lon, lat]) => project(lon, lat));
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        if (!inArea(a)) continue;

        // Round joint (also rounds off the ends)
        for (let s = 0; s < JOINT_SIDES; s++) {
          const t0 = (s / JOINT_SIDES) * Math.PI * 2;
          const t1 = ((s + 1) / JOINT_SIDES) * Math.PI * 2;
          triangle(
            a.x, a.z,
            a.x + Math.sin(t0) * half, a.z + Math.cos(t0) * half,
            a.x + Math.sin(t1) * half, a.z + Math.cos(t1) * half
          );
        }

        const b = points[i + 1];
        if (!b || !inArea(b)) continue;
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length === 0) continue;
        // Sideways offset, at right angles to the segment
        const ox = ((b.z - a.z) / length) * half;
        const oz = (-(b.x - a.x) / length) * half;
        triangle(a.x + ox, a.z + oz, b.x + ox, b.z + oz, b.x - ox, b.z - oz);
        triangle(a.x + ox, a.z + oz, b.x - ox, b.z - oz, a.x - ox, a.z - oz);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  // Everything is flat, so every normal simply points up
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', metersUv(geometry));
  return geometry;
}

// USC landscape beds -> flat triangles, each colored by its category.
// tintOf(type) gives the color multiplied into the layer's texture.
function landscapeGeometry(beds, tintOf) {
  const geometries = [];
  for (const bed of beds) {
    const tint = tintOf(bed.type);
    for (const [outer, ...holes] of bed.polygons) {
      const toVec2 = (points) => points.map((p) => new THREE.Vector2(p.x, -p.z));
      const shape = new THREE.Shape(toVec2(outer));
      for (const hole of holes) shape.holes.push(new THREE.Path(toVec2(hole))); // holes stay open
      const geometry = new THREE.ShapeGeometry(shape);
      geometry.rotateX(-Math.PI / 2);
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometries.push(geometry);
    }
  }
  return mergeFlat(geometries);
}

// Fountains mapped as a single point become a small disc
function fountainDiscs(features) {
  return features
    .filter((f) => f.geometry.type === 'Point')
    .map((f) => {
      const { x, z } = project(...f.geometry.coordinates);
      const disc = new THREE.CircleGeometry(FOUNTAIN_RADIUS, 16);
      disc.rotateX(-Math.PI / 2);
      disc.translate(x, 0, z);
      return disc;
    });
}

// The ground layers are flat and nearly touching, so the graphics card can't
// reliably tell which is on top from far away. Instead of relying on depth,
// they are simply painted in a fixed order, each over the one before:
// base, grass, plazas, roads, paths, water. Everything else (buildings, the
// character) is drawn afterwards, on top of the finished ground.
function paintInOrder(mesh, order) {
  mesh.material.depthTest = false;
  mesh.material.depthWrite = false;
  mesh.renderOrder = -100 + order; // negative: before all normal objects
  return mesh;
}

function makeLayer(name, geometry, look, y, order) {
  const material = new THREE.MeshStandardMaterial({
    ...look, // a texture ({ map }) or a plain color ({ color })
    roughness: 0.95,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.y = y;
  return paintInOrder(mesh, order);
}

// Texture coordinates in real meters: each point's own ground position.
// The textures then repeat by their real size (set in textures.js).
function metersUv(geometry) {
  const position = geometry.attributes.position;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i);
    uv[i * 2 + 1] = position.getZ(i);
  }
  return new THREE.BufferAttribute(uv, 2);
}

function mergeFlat(geometries) {
  const cleaned = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  if (!cleaned.length) return new THREE.BufferGeometry();
  const merged = mergeGeometries(cleaned);
  merged.setAttribute('uv', metersUv(merged));
  return merged;
}

export async function loadGround(textures) {
  const [green, plazas, roads, paths, allWater] = await Promise.all(
    ['green.geojson', 'plazas.geojson', 'roads.geojson', 'paths.geojson', 'water.geojson'].map(loadFeatures)
  );
  // Fountains that are modeled in 3D (fountains.js) are not also painted flat
  const water = allWater.filter((feature) => !MODELED_FOUNTAINS.includes(feature.id));

  const group = new THREE.Group();
  group.name = 'ground';

  // Plain base under everything
  const baseGeometry = new THREE.PlaneGeometry(20000, 20000);
  baseGeometry.rotateX(-Math.PI / 2);
  baseGeometry.setAttribute('uv', metersUv(baseGeometry));
  const base = new THREE.Mesh(baseGeometry, new THREE.MeshStandardMaterial({ map: textures.baseGround, roughness: 0.95 }));
  base.position.y = -0.02;
  base.name = 'base';
  paintInOrder(base, 0);

  // USC's surveyed lawns and planting beds. They sit above OSM's rougher
  // green areas and plazas (planters inside plazas show), and below roads and
  // paths (which stay readable). Real lawn reuses the grass texture; beds use
  // a neutral leafy speckle tinted per category.
  const { beds } = await loadLandscape();
  const lawnTypes = ['Turf', 'Artificial Turf'];
  const grassColor = new THREE.Color(COLORS.grass);
  const lawns = landscapeGeometry(
    beds.filter((bed) => lawnTypes.includes(bed.type)),
    // The grass texture is already grass-colored, so tint relative to it
    (type) => new THREE.Color(LANDSCAPE_COLORS[type]).multiply(new THREE.Color(1 / grassColor.r, 1 / grassColor.g, 1 / grassColor.b))
  );
  const planted = landscapeGeometry(
    beds.filter((bed) => !lawnTypes.includes(bed.type)),
    (type) => new THREE.Color(LANDSCAPE_COLORS[type])
  );

  group.add(
    base,
    makeLayer('grass', mergeFlat(areaGeometries(green)), { map: textures.grass, bumpMap: textures.grassBump, bumpScale: GRASS_BUMP }, LAYER_HEIGHT.grass, 1),
    makeLayer('plazas', mergeFlat(areaGeometries(plazas.filter((f) => f.id !== VILLAGE_PLAZA))), { map: textures.paving }, LAYER_HEIGHT.plazas, 2),
    // The Village plaza is red brick divided into big squares by pale bands (seen in photos)
    makeLayer('village plaza', mergeFlat(areaGeometries(plazas.filter((f) => f.id === VILLAGE_PLAZA))), { map: textures.villagePaving }, LAYER_HEIGHT.plazas, 2),
    makeLayer('lawns (USC)', lawns, { map: textures.grass, bumpMap: textures.grassBump, bumpScale: GRASS_BUMP, vertexColors: true }, LAYER_HEIGHT.landscape, 3),
    makeLayer('planting beds (USC)', planted, { map: textures.planting, vertexColors: true }, LAYER_HEIGHT.landscape, 4),
    makeLayer('roads', stripGeometry(roads), { map: textures.asphalt }, LAYER_HEIGHT.roads, 5),
    makeLayer('paths', stripGeometry(paths), { map: textures.paving }, LAYER_HEIGHT.paths, 6),
    makeLayer(
      'water',
      mergeFlat([...areaGeometries(water), ...fountainDiscs(water)]),
      { color: COLORS.water },
      LAYER_HEIGHT.water,
      7
    )
  );
  return group;
}

// Lawns are big and evenly lit, so one repeating texture reads as flat paint.
// This adds slow, broad changes of tone across each lawn (patches roughly 8
// and 30 m across, a few percent lighter or darker), the way real turf
// varies with watering and wear. Call after lighting.addShadows(ground).
export function addGrassVariation(ground) {
  for (const name of ['grass', 'lawns (USC)']) {
    const mesh = ground.getObjectByName(name);
    if (!mesh) continue;
    patchShader(mesh.material, 'grass-variation', (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGroundMeters;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroundMeters = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vGroundMeters;${NOISE_GLSL}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float broad = smoothNoise( vGroundMeters / 30.0 ) * 0.6 + smoothNoise( vGroundMeters / 8.0 + 17.0 ) * 0.4;
          diffuseColor.rgb *= mix( vec3( 0.90, 0.92, 0.86 ), vec3( 1.08, 1.07, 1.02 ), broad );`);
    });
  }
}
