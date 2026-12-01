// Short three-dimensional grass on the lawns near the camera, so turf reads
// as blades with height at walking distance instead of flat paint.
//   * Where: a coarse map of "real lawn" is filled in once from the finished ground
//     layers, in the same order the ground itself is painted (grass, then
//     plazas, USC lawns, planting beds, roads, paths, water), then building,
//     fountain, and furniture outlines. Whatever is on top wins, so a path
//     or plaza crossing a lawn has no blades, with a small clear margin.
//   * What: one shared shape (a tuft of six pointed blades) drawn many
//     times in a single draw call. Each tuft has its own place, height,
//     turn, and tint, all derived from its position, so it is the same on
//     every visit.
//   * Cost: only tufts within GRASS.far of the camera are drawn, thinning
//     with distance, and each blade shrinks smoothly to nothing before it is
//     dropped, so nothing pops. Blades cast no shadows.
// Settings are in config.js (GRASS).
import * as THREE from 'three';
import { BOUNDS } from './projection.js';
import { GRASS } from './config.js';
import { patchShader } from './shader-patch.js';

const CELL = 8; // meters: tufts are generated and kept per square of this size
const PIXEL = 1; // meters per pixel of the lawn map
const LAWN_LAYERS = ['grass', 'lawns (USC)'];
const COVER_LAYERS = ['plazas', 'village plaza', 'planting beds (USC)', 'roads', 'paths', 'water'];

// Paints the lawn map and returns a function (x, z) => true on real lawn.
// The map is a grid of PIXEL-sized squares; each layer's triangles are
// filled in turn, later layers painting over earlier ones.
function lawnMap(ground, outlines) {
  const width = Math.ceil((BOUNDS.maxX - BOUNDS.minX) / PIXEL), height = Math.ceil((BOUNDS.maxZ - BOUNDS.minZ) / PIXEL);
  const painted = new Uint8Array(width * height);
  const px = (x) => (x - BOUNDS.minX) / PIXEL, pz = (z) => (z - BOUNDS.minZ) / PIXEL;

  // Fills every square whose middle lies inside the triangle
  const fillTriangle = (ax, az, bx, bz, cx, cz, value) => {
    const c0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), c1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const r0 = Math.max(0, Math.floor(Math.min(az, bz, cz))), r1 = Math.min(height - 1, Math.ceil(Math.max(az, bz, cz)));
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (!area) return;
    for (let row = r0; row <= r1; row++) {
      const z = row + 0.5;
      for (let col = c0; col <= c1; col++) {
        const x = col + 0.5;
        const w0 = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / area;
        const w1 = ((cx - bx) * (z - bz) - (cz - bz) * (x - bx)) / area;
        const w2 = ((ax - cx) * (z - cz) - (az - cz) * (x - cx)) / area;
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) painted[row * width + col] = value;
      }
    }
  };
  // valueOf(i): what to paint for the triangle whose first corner is point i
  const fillLayer = (mesh, valueOf) => {
    const position = mesh.geometry.attributes.position, index = mesh.geometry.index;
    if (!position) return;
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i, b = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2;
      fillTriangle(px(position.getX(a)), pz(position.getZ(a)), px(position.getX(b)), pz(position.getZ(b)), px(position.getX(c)), pz(position.getZ(c)), valueOf(a));
    }
  };
  for (const name of [LAWN_LAYERS[0], COVER_LAYERS[0], COVER_LAYERS[1], LAWN_LAYERS[1], ...COVER_LAYERS.slice(2)]) {
    const mesh = ground.getObjectByName(name);
    if (!mesh) continue;
    // In USC's layer only real turf counts: it is the untinted part (artificial turf is tinted)
    const color = mesh.geometry.attributes.color;
    if (LAWN_LAYERS.includes(name)) fillLayer(mesh, color ? (i) => (color.getX(i) > 0.97 && color.getZ(i) > 0.97 ? 1 : 0) : () => 1);
    else fillLayer(mesh, () => 0);
  }
  // Buildings, fountains, furniture: clear every square inside each outline (row by row)
  for (const { rings } of outlines) {
    for (const ring of rings) {
      const zs = ring.map((p) => pz(p.z));
      const r0 = Math.max(0, Math.floor(Math.min(...zs))), r1 = Math.min(height - 1, Math.ceil(Math.max(...zs)));
      for (let row = r0; row <= r1; row++) {
        const z = row + 0.5, crossings = [];
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const az = zs[i], bz = zs[j];
          if (az > z !== bz > z) crossings.push(px(ring[i].x) + ((z - az) / (bz - az)) * (px(ring[j].x) - px(ring[i].x)));
        }
        crossings.sort((a, b) => a - b);
        for (let k = 0; k + 1 < crossings.length; k += 2) {
          for (let col = Math.max(0, Math.floor(crossings[k])); col <= Math.min(width - 1, Math.ceil(crossings[k + 1])); col++) painted[row * width + col] = 0;
        }
      }
    }
  }
  // Keep a clear margin: a square counts as lawn only if everything within the margin is lawn too
  const reach = Math.max(1, Math.round(GRASS.margin / PIXEL));
  const map = new Uint8Array(width * height);
  for (let row = reach; row < height - reach; row++) {
    for (let col = reach; col < width - reach; col++) {
      const i = row * width + col;
      if (!painted[i]) continue;
      let clear = 1;
      for (let dr = -reach; dr <= reach && clear; dr++) for (let dc = -reach; dc <= reach; dc++) if (!painted[i + dr * width + dc]) { clear = 0; break; }
      map[i] = clear;
    }
  }
  return (x, z) => {
    const col = Math.floor(px(x)), row = Math.floor(pz(z));
    return col >= 0 && row >= 0 && col < width && row < height && map[row * width + col] === 1;
  };
}

// The shared tuft: six pointed blades leaning slightly outward. y runs 0
// (ground) to 1 (tip); the shader stretches it to each tuft's height.
function tuftGeometry() {
  const positions = [], colors = [], normals = [];
  const base = new THREE.Color('#6C9E50'), tip = new THREE.Color('#A6D478');
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2 + i * 0.5, reach = 0.05 + (i % 3) * 0.035, cx = Math.cos(turn) * reach, cz = Math.sin(turn) * reach;
    const wx = -Math.sin(turn) * GRASS.bladeWidth * 0.5, wz = Math.cos(turn) * GRASS.bladeWidth * 0.5;
    positions.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, cx * 1.5, 0.75 + (i % 2) * 0.25, cz * 1.5);
    for (const color of [base, base, tip]) colors.push(color.r, color.g, color.b);
    for (let k = 0; k < 3; k++) normals.push(0, 1, 0); // lit like the flat lawn beneath
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geometry;
}

// A repeatable random number from a cell and a counter
function seeded(ix, iz) {
  let state = (Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663) ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

// ground: the group from ground.js. outlines: everything solid (buildings, fountains, furniture).
export function createGrass({ ground, outlines }) {
  const started = performance.now();
  const onLawn = lawnMap(ground, outlines);
  console.log(`Grass: lawn map painted in ${Math.round(performance.now() - started)} ms`);
  const geometry = tuftGeometry();
  const tufts = new THREE.InstancedBufferAttribute(new Float32Array(GRASS.maxTufts * 4), 4);
  tufts.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aTuft', tufts); // x, z, height in meters, turn
  geometry.instanceCount = 0;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'grass blades';
  mesh.frustumCulled = false; // its tufts are placed in the shader, around the camera
  const time = { value: 0 };

  // Call after lighting.addShadows(mesh): places, sizes, sways, and tints each tuft
  function finish() {
    patchShader(material, 'grass-blades', (shader) => {
      shader.uniforms.uGrassTime = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aTuft;\nuniform float uGrassTime;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= 0.86 + 0.28 * fract( aTuft.w * 7.31 );')
        .replace('#include <begin_vertex>', `
          float turnC = cos( aTuft.w ), turnS = sin( aTuft.w );
          float away = distance( vec3( aTuft.x, 0.0, aTuft.y ), cameraPosition );
          float tall = aTuft.z * ( 1.0 - smoothstep( ${(GRASS.far * 0.55).toFixed(1)}, ${GRASS.far.toFixed(1)}, away ) );
          vec3 transformed = vec3( position.x * turnC - position.z * turnS, position.y * tall, position.x * turnS + position.z * turnC );
          transformed.xz += position.y * ${GRASS.wind.toFixed(4)} * vec2( sin( uGrassTime * 1.7 + aTuft.x * 0.35 ), cos( uGrassTime * 1.3 + aTuft.y * 0.31 ) );
          transformed.xz += aTuft.xy;`);
    });
  }

  // Tufts of one square of ground, in random order (so drawing only the first part thins it evenly)
  const cells = new Map();
  function cellTufts(ix, iz) {
    const key = ix * 100003 + iz;
    let list = cells.get(key);
    if (list) return list;
    const random = seeded(ix, iz);
    const count = Math.round(GRASS.tuftsPerSquareMeter * CELL * CELL);
    const found = [];
    for (let i = 0; i < count; i++) {
      const x = (ix + random()) * CELL, z = (iz + random()) * CELL;
      const tall = GRASS.height * (1 + (random() * 2 - 1) * GRASS.heightVariation), turn = random() * Math.PI * 2;
      if (onLawn(x, z)) found.push(x, z, tall, turn);
    }
    list = new Float32Array(found);
    if (cells.size > 600) cells.clear(); // far more than is ever near the camera at once
    cells.set(key, list);
    return list;
  }

  const filledAt = new THREE.Vector3(Infinity, 0, 0);
  function refill(eye) {
    const reach = GRASS.far + CELL;
    let used = 0;
    if (eye.y < reach) {
      const range = Math.ceil(reach / CELL);
      const cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL);
      for (let ix = cx - range; ix <= cx + range && used < GRASS.maxTufts; ix++) {
        for (let iz = cz - range; iz <= cz + range && used < GRASS.maxTufts; iz++) {
          const distance = Math.hypot((ix + 0.5) * CELL - eye.x, eye.y, (iz + 0.5) * CELL - eye.z);
          if (distance > reach) continue;
          const list = cellTufts(ix, iz);
          if (!list.length) continue;
          // Everything close by; a shrinking share of each square farther out
          const share = Math.min(1, (reach - distance) / (reach - GRASS.near));
          const take = Math.min(Math.ceil((list.length / 4) * share), GRASS.maxTufts - used);
          tufts.array.set(list.subarray(0, take * 4), used * 4);
          used += take;
        }
      }
    }
    geometry.instanceCount = used;
    tufts.clearUpdateRanges?.();
    tufts.addUpdateRange?.(0, used * 4);
    tufts.needsUpdate = true;
    mesh.visible = used > 0;
    filledAt.copy(eye);
  }

  // Every frame: sways the blades; re-picks the tufts once the camera has moved a few meters
  function update(eye, seconds) {
    time.value = seconds;
    if (eye.distanceToSquared(filledAt) > 9) refill(eye);
  }
  return { mesh, finish, update, onLawn, get count() { return geometry.instanceCount; } };
}
