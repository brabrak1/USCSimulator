// Street furniture in the USC Village plaza: umbrella tables with chairs,
// benches, and bins. Positions follow reference photos (reference/village):
// rows of red umbrellas on both long sides of the fountain, a few gold ones
// toward the clock tower, and benches and bins around the Hecuba statue.
// Nothing is scattered at random. Each kind of object is one shared shape
// drawn many times (instancing), so the whole plaza costs four draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STATUE_SPOTS } from './statue-spots.js';

// The plaza's own directions, taken from the fountain's long side (scene meters)
const FOUNTAIN = { x: 29.9, z: -521.2, halfLong: 8.6, halfShort: 3.1 };
const EAST = { x: 0.875, z: 0.485 }; // along the fountain
const NORTH = { x: 0.485, z: -0.875 }; // across it, toward Cowlings and Ilium
const at = (east, north) => ({ x: FOUNTAIN.x + EAST.x * east + NORTH.x * north, z: FOUNTAIN.z + EAST.z * east + NORTH.z * north });
const PLAZA_TURN = Math.atan2(-EAST.z, EAST.x); // turn that lines an object up with the plaza

const RED = '#B3202A', GOLD = '#F2B705', DARK = '#3B3A38', WOOD = '#7A5A3C', METAL = '#55585C';

// Tables: [east, north] of the fountain's center, and the umbrella color
const TABLES = [];
for (const north of [8, 12.5]) for (let i = -2; i <= 2; i++) TABLES.push([i * 4.6, north, RED]); // north of the fountain
for (const north of [-8, -12.5]) for (let i = -2; i <= 2; i++) TABLES.push([i * 4.6 + 2.3, north, RED]); // south of it
for (const north of [-4.5, 0, 4.5]) TABLES.push([14.5, north, RED]); // east end
for (const north of [-4, 2]) TABLES.push([-14.5, north, GOLD]); // toward the tower

function colored(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const color = new THREE.Color(hex);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  return g;
}
const box = (w, h, d, x, y, z, hex) => colored(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const tube = (r0, r1, h, x, y, z, hex, sides = 10) => colored(new THREE.CylinderGeometry(r1, r0, h, sides).translate(x, y, z), hex);

// A round table, four chairs, and the umbrella pole
function tableSet() {
  const parts = [tube(0.06, 0.06, 0.72, 0, 0.36, 0, DARK, 6), tube(0.5, 0.5, 0.04, 0, 0.74, 0, DARK, 12), tube(0.03, 0.03, 1.8, 0, 1.65, 0, DARK, 5)];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 0.85, z = Math.sin(a) * 0.85;
    parts.push(box(0.4, 0.05, 0.4, x, 0.45, z, DARK), box(0.4, 0.4, 0.04, x + Math.cos(a) * 0.19, 0.67, z + Math.sin(a) * 0.19, DARK).rotateY(0));
  }
  return mergeGeometries(parts);
}

function bench() {
  return mergeGeometries([
    box(1.8, 0.06, 0.5, 0, 0.45, 0, WOOD), box(1.8, 0.45, 0.06, 0, 0.72, -0.24, WOOD),
    box(0.08, 0.45, 0.5, -0.8, 0.22, 0, METAL), box(0.08, 0.45, 0.5, 0.8, 0.22, 0, METAL),
  ]);
}

export function createVillageFurniture() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const group = new THREE.Group();
  group.name = 'village furniture';
  const outlines = [];
  const instanced = (name, geometry, spots, mat = material) => {
    const mesh = new THREE.InstancedMesh(geometry, mat, spots.length);
    mesh.name = name;
    spots.forEach((spot, i) => {
      matrix.compose(new THREE.Vector3(spot.x, 0, spot.z), turn.setFromAxisAngle(up, spot.turn ?? PLAZA_TURN), one);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.computeBoundingSphere(); // covers every copy, so the whole set is skipped when off screen
    group.add(mesh);
    return mesh;
  };
  const square = (p, half) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([dx, dz]) => ({ x: p.x + dx, z: p.z + dz }));

  const tables = TABLES.map(([east, north]) => at(east, north));
  instanced('tables and chairs', tableSet(), tables);
  // Umbrella canopies: a shallow cone each, colored per table
  const canopies = instanced('umbrellas', new THREE.ConeGeometry(1.55, 0.55, 8).translate(0, 2.55, 0),
    tables, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }));
  TABLES.forEach(([, , hex], i) => canopies.setColorAt(i, new THREE.Color(hex)));
  tables.forEach((p, i) => outlines.push({ id: `village/table-${i}`, height: 0.8, rings: [square(p, 0.6)] }));

  // Benches facing the Hecuba statue from four sides, and bins beside two of them
  const statue = STATUE_SPOTS.hecuba;
  const benches = [0, 1, 2, 3].map((i) => {
    const a = PLAZA_TURN + Math.PI / 4 + (i * Math.PI) / 2;
    return { x: statue.x + Math.sin(a) * 6.5, z: statue.z + Math.cos(a) * 6.5, turn: a + Math.PI };
  });
  instanced('benches', bench(), benches);
  benches.forEach((p, i) => outlines.push({ id: `village/bench-${i}`, height: 0.9, rings: [square(p, 0.7)] }));
  const bins = [at(-11, 10.5), at(11.5, 10.5), at(-9, -10.5), at(13.5, -10.5), { x: benches[0].x + 1.6, z: benches[0].z }, { x: benches[2].x - 1.6, z: benches[2].z }];
  instanced('bins', tube(0.28, 0.3, 0.95, 0, 0.475, 0, '#2F4A3A', 10), bins);
  return { group, outlines, castsShadow: [canopies] };
}
