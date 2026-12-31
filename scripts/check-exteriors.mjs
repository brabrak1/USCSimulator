// Checks that the hand-built exteriors are solid and that open-sided roofs
// are open, without a browser. Run with: node scripts/check-exteriors.mjs
// (part of npm run check).
//   * Rays aimed at Annenberg School (ASC), Wallis Annenberg Hall (ANN), and
//     Michelson Hall (MCB) from all round, at walking height and higher up,
//     seeing only what the screen shows (the backs of surfaces are not drawn):
//     each must meet the building's surface within a recess's depth of its
//     outline. Meeting nothing, or only something far inside, is a hole.
//   * Canopies (OSM building=roof) block walking only at their posts.
//   * The Village garage kiosk is one story, Michelson's arcade piers block
//     walking where they are drawn, and walls round an L-shaped outline face out.
import * as THREE from 'three';
import { loadWorld } from './nav/world.mjs';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

const world = await loadWorld();
const outline = (id) => world.outlines.find((o) => o.id === id);
const inside = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };
const area = (ring) => Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p.x * q.z - q.x * p.z; }, 0) / 2);

// ---------- solid from outside ----------
// One building's triangles, from every layer of the merged building mesh
function trianglesOf(index) {
  const positions = [];
  world.mesh.traverse((child) => {
    if (!child.isMesh) return;
    const p = child.geometry.attributes.position, b = child.geometry.attributes.buildingIndex;
    if (!b) return;
    for (let i = 0; i < p.count; i += 3) if (b.getX(i) === index) for (let k = 0; k < 3; k++) positions.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()); // front faces only, as drawn
}
const raycaster = new THREE.Raycaster();
const meshes = new Map();
// Places where the building stands over open ground: a viewpoint there above the ceiling is inside it
const toGrid = (x, z) => [x * Math.cos(1.0814) - z * Math.sin(1.0814), x * Math.sin(1.0814) + z * Math.cos(1.0814)];
const covered = (id, x, z, y) => {
  const [gx, gz] = toGrid(x, z);
  if (id === 'usc/MCB') return y > 9.9 && gx > -78 && gx < -56 && gz > -391 && gz < -383.0; // over the porch
  if (id === 'usc/ASC') {
    if (y > 7.9 && y < 13.4 && gx > 92.6 && gx < 94.2 && gz > -171.8 && gz < -137.7) return true; // inside the upper floor where it stands out over the south walls
    return y > 3.2 && y < 9.2 && gx > 100.5 && gx < 117.6 && gz > -178.3 && gz < -169.9; // inside the box over the entrance
  }
  return false;
};
// How far behind the outline the first surface may be: window recesses; at Michelson, the open porch
const DEPTH = { 'usc/ASC': 1.0, 'usc/ANN': 1.2, 'usc/MCB': 12, 'way/426628802': 4.7 }; // the row houses: 1.0; the Moon's west building: its carport
const { ROW_HOUSES } = await import('../src/landmarks/row-houses.js');
const targets = [['usc/ASC', [1.6, 7, 12, 17]], ['usc/ANN', [1.6, 7, 12, 17]], ['usc/MCB', [1.6, 7, 12, 18]]];
// The 28th Street houses and the Moon apartments: every box of each, from all round
for (const id of Object.keys(ROW_HOUSES)) for (const [k, ring] of outline(id).rings.entries()) if (area(ring) > 8) targets.push([id, [1.6, 4.4], k]);
for (const [id, heights, ringIndex = 0] of targets) {
  const index = world.buildings.findIndex((b) => b.id === id);
  const mesh = meshes.get(id) ?? meshes.set(id, trianglesOf(index)).get(id);
  const ring = outline(id).rings[ringIndex];
  const lengths = ring.map((p, i) => Math.hypot(ring[(i + 1) % ring.length].x - p.x, ring[(i + 1) % ring.length].z - p.z));
  const total = lengths.reduce((a, b) => a + b, 0);
  let rays = 0, backs = [], misses = [];
  for (let k = 0; k < 60; k++) {
    let d = ((k + 0.5) * total) / 60, i = 0;
    while (d > lengths[i]) d -= lengths[i++];
    if (lengths[i] < 2.5) continue; // a small jog (or an entrance pier): no straight-on view of a whole wall
    const a = ring[i], b = ring[(i + 1) % ring.length], t = d / lengths[i];
    const px = a.x + (b.x - a.x) * t, pz = a.z + (b.z - a.z) * t;
    let nx = -(b.z - a.z) / lengths[i], nz = (b.x - a.x) / lengths[i];
    if (inside(ring, px + nx * 0.3, pz + nz * 0.3)) { nx = -nx; nz = -nz; }
    const sx = px + nx * 6, sz = pz + nz * 6;
    if (world.collision.buildingAt(sx, sz) !== null) continue; // standing inside something: not a place anyone sees it from
    // How high the building is just inside this wall: only aim below that
    raycaster.set(new THREE.Vector3(px - nx * 1.2, 60, pz - nz * 1.2), new THREE.Vector3(0, -1, 0));
    raycaster.far = 70;
    // the lowest upward-facing surface above head height there: this wall's own roof, not a higher one overhanging it
    const roofs = raycaster.intersectObject(mesh).filter((h) => h.point.y > 1);
    const top = roofs.length ? roofs[roofs.length - 1].point.y : 0;
    for (const y of heights) {
      if (y > top - 0.4) continue;
      if (covered(id, sx, sz, y)) continue; // inside the building there (over Michelson's porch)
      rays++;
      const direction = new THREE.Vector3(-nx, 0, -nz);
      raycaster.set(new THREE.Vector3(sx, y, sz), direction);
      raycaster.far = 30;
      const hit = raycaster.intersectObject(mesh)[0];
      const where = `${px.toFixed(1)},${pz.toFixed(1)} at ${y} m`;
      if (!hit) misses.push(where);
      else if (hit.distance > 6 + (DEPTH[id] ?? 1.0)) backs.push(`${where} (${(hit.distance - 6).toFixed(1)} m in)`);
    }
  }
  const what = ringIndex ? `${id} (part ${ringIndex + 1})` : id;
  check(`${what}: seen from all round, every ray meets a surface`, misses.length === 0, `${misses.length} of ${rays}: ${misses.slice(0, 4).join('; ')}`);
  check(`${what}: seen from all round, nothing is seen deep inside`, backs.length === 0, `${backs.length} of ${rays}: ${(process.env.ALL ? backs : backs.slice(0, 4)).join('; ')}`);
  if (!ringIndex && targets.findIndex((t) => t[0] === id) === targets.indexOf(targets.find((t) => t[0] === id))) check(`${what}: enough views tested`, rays >= (heights.length > 2 ? 60 : 8), `${rays}`);
}

// ---------- open-sided roofs ----------
const { LANDMARK_BUILDINGS } = await import('../src/landmarks/index.js');
const canopies = world.records.filter((r) => (r.osmTags ?? r.tags)?.building === 'roof' && !r.renderOnly && !LANDMARK_BUILDINGS[r.id]); // hand-built ones draw themselves
check('there are open-sided roofs to test', canopies.length >= 5, `${canopies.length}`);
for (const r of canopies) {
  const o = outline(r.id);
  check(`canopy ${r.id} blocks walking only at its posts`, o && o.rings.every((ring) => area(ring) < 0.2), o ? `${o.rings.length} rings` : 'no outline');
  check(`canopy ${r.id} is a roof, not a tower`, r.height <= 17, `${r.height} m`);
}
const village = world.records.find((r) => r.id === 'way/1041867901');
check('the Village garage canopy stands at its measured height', village?.height === 6.9, `${village?.height}`);
check('walking under the Village garage canopy', world.collision.buildingAt(80, -538) === null && world.collision.buildingAt(65, -556) === null);

// ---------- the Village garage kiosk ----------
const { VILLAGE_COURTYARDS } = await import('../src/landmarks/village-courtyards.js');
const upper = VILLAGE_COURTYARDS['usc/CRC'].upper.map((polygon) => polygon[0].map(([x, z]) => ({ x, z })));
check('the Village garage kiosk has no upper floors', !upper.some((ring) => inside(ring, 65.4, -551.9)));
check('Cowlings and Ilium keeps its upper floors', upper.some((ring) => inside(ring, 80, -610)));

// ---------- Michelson's arcade ----------
const c = Math.cos(1.0814), s = Math.sin(1.0814), scene = (x, z) => [x * c + z * s, -x * s + z * c];
const pier = scene(-76.7, -384.3), front = scene(-76.7, -382.5), arch = scene(-67.1, -384.3);
check('an arcade pier blocks walking where it is drawn', world.collision.buildingAt(...pier) !== null);
check('the forecourt in front of the arcade is open', world.collision.buildingAt(...front) === null);
check('the middle arch is open to walk through', world.collision.buildingAt(...arch) === null);

// ---------- walls round an L-shaped outline face out ----------
const { MeshData } = await import('../src/mesh-data.js');
const { Builder } = await import('../src/landmarks/kit.js');
const layers = { detail: new MeshData() };
const L = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]];
for (const ring of [L, [...L].reverse()]) {
  layers.detail = new MeshData();
  new Builder(layers, { x: 0, z: 0, angle: 0 }, 0).prism('castStone', ring, 0, 3, { cap: false });
  const p = layers.detail.positions, n = layers.detail.normals, ringXZ = ring.map(([x, z]) => ({ x, z }));
  let inward = 0;
  for (let i = 0; i < p.length; i += 9) {
    const cx = (p[i] + p[i + 3] + p[i + 6]) / 3, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
    if (inside(ringXZ, cx + n[i] * 0.2, cz + n[i + 2] * 0.2)) inward++;
  }
  check(`walls round an L-shaped outline face out (${ring === L ? 'one' : 'the other'} way round)`, inward === 0, `${inward} faces point inward`);
}

console.log(failed ? `${failed} of ${count} exterior checks FAILED` : `${count} exterior checks passed.`);
process.exit(failed ? 1 : 0);
