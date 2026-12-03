// Outdoor furniture: umbrella tables with chairs, benches, and bins.
// Positions follow reference photos (see LANDMARKS.md); nothing is scattered
// at random.
//   * USC Village plaza: rows of red umbrellas on both long sides of the
//     fountain, a few gold ones toward the clock tower, benches and bins
//     around the Hecuba statue.
//   * Tutor Campus Center plaza: tables in rows that follow the paving,
//     with a clear aisle down the middle and clear ground in front of the
//     fountain, the stair, and the doors; about half carry a red umbrella.
//   * Fertitta Hall: a few umbrella tables on the terrace by the north door.
// Each kind of object is one shared shape drawn many times (instancing), so
// all of it costs four draw calls.
//
// Seats (Phase 17): every chair and bench place is also handed out as data a
// campus student can use (furnitureSeats below): where the seat is, how high,
// which way a sitter faces, and where to stand before sitting down and after
// getting up. They come from the very placements and transforms the drawing
// uses (placement()), so a seat is always where its chair is drawn.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STATUE_SPOTS } from './landmarks/statue-spots.js';
import { TUTOR_PLACE } from './landmarks/tutor-plaza.js';
import { CAMPUS_GRID } from './landmarks/campus-grid.js';

// The plaza's own directions, taken from the fountain's long side (scene meters)
const FOUNTAIN = { x: 29.9, z: -521.2, halfLong: 8.6, halfShort: 3.1 };
const EAST = { x: 0.875, z: 0.485 }; // along the fountain
const NORTH = { x: 0.485, z: -0.875 }; // across it, toward Cowlings and Ilium
const at = (east, north) => ({ x: FOUNTAIN.x + EAST.x * east + NORTH.x * north, z: FOUNTAIN.z + EAST.z * east + NORTH.z * north });
const PLAZA_TURN = Math.atan2(-EAST.z, EAST.x); // turn that lines an object up with the plaza

const RED = '#B3202A', GOLD = '#F2B705', DARK = '#3B3A38', WOOD = '#7A5A3C', METAL = '#55585C';

// Every table: { x, z, turn, umbrella: color or null }
const TABLES = [];
const villageTable = (east, north, umbrella) => TABLES.push({ ...at(east, north), turn: PLAZA_TURN, umbrella });
for (const north of [8, 12.5]) for (let i = -2; i <= 2; i++) villageTable(i * 4.6, north, RED); // north of the fountain
for (const north of [-8, -12.5]) for (let i = -2; i <= 2; i++) villageTable(i * 4.6 + 2.3, north, RED); // south of it
for (const north of [-4.5, 0, 4.5]) villageTable(14.5, north, RED); // east end
for (const north of [-4, 2]) villageTable(-14.5, north, GOLD); // toward the tower

// A spot given in a landmark's own meters (see kit.js) -> scene meters
const placed = (place, x, z) => ({
  x: place.x + x * Math.cos(place.angle) + z * Math.sin(place.angle),
  z: place.z - x * Math.sin(place.angle) + z * Math.cos(place.angle),
  turn: place.angle,
});
// Tutor Campus Center plaza: x runs north along the building, z east toward
// the Student Union. Rows either side of the middle aisle; none in front of
// the fountain (x 14-24, z < 5) or the south doors.
for (const z of [3.2, 6.6, 12.4, 15.2]) {
  for (let i = 0; i < 10; i++) {
    const x = -7 + i * 4.1;
    if (z < 5 && x > 11 && x < 28) continue;
    TABLES.push({ ...placed(TUTOR_PLACE, x, z), umbrella: (i + (z > 10 ? 1 : 0)) % 2 === 0 ? RED : null });
  }
}
// Fertitta Hall: the terrace outside the north door (campus grid meters)
for (const [x, z] of [[-22.5, 336.2], [-22.5, 351.2], [-18.5, 337.4], [-18.5, 350]]) TABLES.push({ ...placed(CAMPUS_GRID, x, z), umbrella: RED });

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

// The shapes' own measurements, shared by the drawing and the seats
const CHAIR = { count: 4, radius: 0.85, seat: 0.45 + 0.025, size: 0.4 }; // seat top 0.475 m
const TABLE_TOP = 0.76;
// Seat top 0.48 m. Two places, one at each end: strangers leave the middle free (and the figures, arms
// and all, are too broad for three abreast). Hips sit forward of the bench's middle so a backpack clears the backrest.
const BENCH = { seat: 0.45 + 0.03, places: [-0.62, 0.62], length: 1.8, hips: 0.09 };
const chairAngle = (i) => (i / CHAIR.count) * Math.PI * 2 + Math.PI / 4;

// A round table, four chairs, and the umbrella pole
function tableSet() {
  const parts = [tube(0.06, 0.06, 0.72, 0, 0.36, 0, DARK, 6), tube(0.5, 0.5, 0.04, 0, 0.74, 0, DARK, 12), tube(0.03, 0.03, 1.8, 0, 1.65, 0, DARK, 5)];
  for (let i = 0; i < CHAIR.count; i++) {
    const a = chairAngle(i), x = Math.cos(a) * CHAIR.radius, z = Math.sin(a) * CHAIR.radius;
    parts.push(box(CHAIR.size, 0.05, CHAIR.size, x, 0.45, z, DARK), box(0.4, 0.4, 0.04, x + Math.cos(a) * 0.19, 0.67, z + Math.sin(a) * 0.19, DARK).rotateY(0));
  }
  return mergeGeometries(parts);
}

function bench() {
  return mergeGeometries([
    box(BENCH.length, 0.06, 0.5, 0, 0.45, 0, WOOD), box(BENCH.length, 0.45, 0.06, 0, 0.72, -0.24, WOOD),
    box(0.08, 0.45, 0.5, -0.8, 0.22, 0, METAL), box(0.08, 0.45, 0.5, 0.8, 0.22, 0, METAL),
  ]);
}

// Benches facing the Hecuba statue from four sides
const BENCHES = [0, 1, 2, 3].map((i) => {
  const a = PLAZA_TURN + Math.PI / 4 + (i * Math.PI) / 2;
  const statue = STATUE_SPOTS.hecuba;
  return { x: statue.x + Math.sin(a) * 6.5, z: statue.z + Math.cos(a) * 6.5, turn: a + Math.PI };
});

// Where one drawn copy stands: the transform its instance is drawn with
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const placement = (spot) => new THREE.Matrix4().compose(new THREE.Vector3(spot.x, 0, spot.z), new THREE.Quaternion().setFromAxisAngle(UP, spot.turn ?? PLAZA_TURN), ONE);
// A point given in a piece's own meters, through its placement -> { x, z }
const through = (matrix, lx, lz) => { const v = new THREE.Vector3(lx, 0, lz).applyMatrix4(matrix); return { x: v.x, z: v.z }; };
// The heading (as characters use it: atan2 of the direction's x and z) of a direction given in a piece's own meters
const headingThrough = (matrix, lx, lz) => { const o = through(matrix, 0, 0), p = through(matrix, lx, lz); return Math.atan2(p.x - o.x, p.z - o.z); };

// Every seat a campus student can use:
//   { id, furniture, kind: 'chair' | 'bench', group, x, z, y (seat top), facing,
//     approach: { x, z } (where to stand before sitting and after getting up),
//     table: { x, z, top } | null, activities: [...] }
// x, z is where a sitter's hips are; facing is the way they face (atan2(dx, dz)).
// Approach points are a body's width clear of the seat's own table or bench;
// whether they can actually be walked to is decided by the students' seat code
// (src/npc/seats.js), which plans and checks every approach.
export function furnitureSeats() {
  const seats = [];
  TABLES.forEach((spot, t) => {
    const m = placement(spot), group = tableGroup(spot);
    for (let i = 0; i < CHAIR.count; i++) {
      const a = chairAngle(i), cx = Math.cos(a), cz = Math.sin(a);
      const at = through(m, cx * (CHAIR.radius - 0.12), cz * (CHAIR.radius - 0.12)); // hips forward of the chair's middle, so a backpack clears the back
      seats.push({
        id: `furniture/table-${t}/chair-${i}`, furniture: `furniture/table-${t}`, kind: 'chair', group,
        ...at, y: CHAIR.seat, facing: headingThrough(m, -cx, -cz),
        approach: through(m, cx * 1.55, cz * 1.55),
        table: { ...through(m, 0, 0), top: TABLE_TOP },
        activities: ['study', 'eat', 'sit-phone', 'sit'],
      });
    }
  });
  BENCHES.forEach((spot, b) => {
    const m = placement(spot);
    BENCH.places.forEach((lx, i) => {
      seats.push({
        id: `village/bench-${b}/place-${i}`, furniture: `village/bench-${b}`, kind: 'bench', group: 'hecuba-benches',
        ...through(m, lx, BENCH.hips), y: BENCH.seat, facing: headingThrough(m, 0, 1),
        approach: through(m, lx * 1.25, 1.1),
        table: null,
        activities: ['sit', 'sit-phone'],
      });
    });
  });
  return seats;
}
// Which plaza a table belongs to (used to name places students choose between)
function tableGroup(spot) {
  if (Math.hypot(spot.x - FOUNTAIN.x, spot.z - FOUNTAIN.z) < 60) return 'village-plaza';
  if (Math.hypot(spot.x - TUTOR_PLACE.x, spot.z - TUTOR_PLACE.z) < 80) return 'tutor-plaza';
  return 'fertitta-terrace';
}

export function createFurniture() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const group = new THREE.Group();
  group.name = 'furniture';
  const outlines = [];
  const instanced = (name, geometry, spots, mat = material) => {
    const mesh = new THREE.InstancedMesh(geometry, mat, spots.length);
    mesh.name = name;
    spots.forEach((spot, i) => mesh.setMatrixAt(i, placement(spot)));
    mesh.computeBoundingSphere(); // covers every copy, so the whole set is skipped when off screen
    group.add(mesh);
    return mesh;
  };
  const square = (p, half) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([dx, dz]) => ({ x: p.x + dx, z: p.z + dz }));

  instanced('tables and chairs', tableSet(), TABLES);
  // Umbrella canopies: a shallow cone each, colored per table
  const shaded = TABLES.filter((table) => table.umbrella);
  const canopies = instanced('umbrellas', new THREE.ConeGeometry(1.55, 0.55, 8).translate(0, 2.55, 0),
    shaded, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }));
  shaded.forEach((table, i) => canopies.setColorAt(i, new THREE.Color(table.umbrella)));
  TABLES.forEach((p, i) => outlines.push({ id: `furniture/table-${i}`, height: 0.8, rings: [square(p, 0.6)] }));

  // Benches facing the Hecuba statue from four sides, and bins beside two of them
  const benches = BENCHES;
  instanced('benches', bench(), benches);
  benches.forEach((p, i) => outlines.push({ id: `village/bench-${i}`, height: 0.9, rings: [square(p, 0.7)] }));
  const bins = [at(-11, 10.5), at(11.5, 10.5), at(-9, -10.5), at(13.5, -10.5), { x: benches[0].x + 1.6, z: benches[0].z }, { x: benches[2].x - 1.6, z: benches[2].z }];
  instanced('bins', tube(0.28, 0.3, 0.95, 0, 0.475, 0, '#2F4A3A', 10), bins);
  return { group, outlines, castsShadow: [canopies], seats: furnitureSeats() };
}
