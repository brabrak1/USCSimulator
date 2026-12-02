// Draws the campus trees: USC's tree inventory first, OSM trees where USC
// has none. Thousands of trees are drawn with a handful of shared shapes
// (instancing), so the cost depends on the number of shapes, not trees.
import * as THREE from 'three';
import { VEGETATION, SUN } from './config.js';
import { buildTrees } from './vegetation/tree-data.js';
import { clearTreesFromBuildings } from './vegetation/tree-clearance.js';
import { createTreeForms } from './vegetation/tree-forms.js';
import { createTreeMaterial, tintLeavesOnly } from './vegetation/tree-material.js';

async function loadFeatures(file, problems) {
  try {
    const response = await fetch(`/data/${file}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.features)) throw new Error('not a GeoJSON feature list');
    return data.features;
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
    return [];
  }
}

// One shared shape drawn many times. `capacity` is the most it will ever hold.
function makeBatch(name, geometry, material, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(capacity, 1));
  mesh.name = name;
  mesh.count = 0;
  mesh.frustumCulled = false; // the trees in a batch are spread over the whole campus
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // creates the per-tree color storage
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.treeIndex = new Int32Array(Math.max(capacity, 1)); // instance -> position in the tree list
  return mesh;
}

export async function loadTrees({ outlines = [], roofs = [], lighting }) {
  const problems = [];
  const [uscFeatures, osmFeatures] = await Promise.all([
    loadFeatures('usc-trees.geojson', problems),
    loadFeatures('trees.geojson', problems),
  ]);
  if (problems.length) console.warn('Some tree data could not be loaded:\n  ' + problems.join('\n  '));
  if (!uscFeatures.length && !osmFeatures.length) throw new Error('No tree data could be loaded');

  const built = buildTrees({ uscFeatures, osmFeatures, outlines });
  // Narrow any crown that would push through a wall or roof
  const cleared = clearTreesFromBuildings(built.trees, outlines, roofs);
  const trees = cleared.trees;
  const report = { ...built.report, rendered: trees.length, clearance: cleared.report };
  const forms = createTreeForms();
  const material = createTreeMaterial();

  // ---------- work out each tree's placement once ----------
  const count = trees.length;
  const isPalm = (tree) => tree.form === 'fanPalm' || tree.form === 'featherPalm';
  const mainMatrix = new Float32Array(count * 16); // detailed shape (palms: the crown)
  const trunkMatrix = new Float32Array(count * 16); // palms only
  const farMatrix = new Float32Array(count * 16);
  const blobMatrix = new Float32Array(count * 16);
  const colors = new Float32Array(count * 3);
  const isNear = new Uint8Array(count);

  // Where a shadow falls on flat ground: away from the sun
  let shadowX = 0, shadowZ = 0, shadowReach = 0; // meters of shadow per meter of height
  const shadowTurn = new THREE.Quaternion();
  function aimShadows(azimuthDegrees, elevationDegrees) {
    const azimuth = THREE.MathUtils.degToRad(azimuthDegrees);
    shadowX = -Math.sin(azimuth);
    shadowZ = Math.cos(azimuth);
    shadowReach = 1 / Math.tan(THREE.MathUtils.degToRad(Math.max(10, elevationDegrees))); // a low sun's painted shadows stop growing
    shadowTurn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-shadowZ, shadowX));
  }
  aimShadows(SUN.azimuth, SUN.elevation);
  // A soft painted shadow for a far-away tree, where the crown's shadow would land
  const placeBlob = (tree, i) => {
    const offset = tree.height * (isPalm(tree) ? 0.95 : 0.7) * shadowReach, radius = tree.crownWidth / 2;
    place(blobMatrix, i, tree.x + shadowX * offset, 0.09, tree.z + shadowZ * offset, shadowTurn, radius * 1.25, 1, radius);
  };

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();
  const place = (target, i, x, y, z, rotation, sx, sy, sz) => {
    matrix.compose(position.set(x, y, z), rotation, scale.set(sx, sy, sz));
    matrix.toArray(target, i * 16);
  };

  trees.forEach((tree, i) => {
    turn.setFromAxisAngle(up, tree.rotation);
    const radius = tree.crownWidth / 2;
    if (isPalm(tree)) {
      const crownY = tree.height - radius * 0.55; // fronds rise above this, to about the full height
      place(trunkMatrix, i, tree.x, 0, tree.z, turn, tree.trunkDiameter, crownY, tree.trunkDiameter);
      place(mainMatrix, i, tree.x, crownY, tree.z, turn, radius, radius, radius);
    } else {
      place(mainMatrix, i, tree.x, 0, tree.z, turn, tree.crownWidth, tree.height, tree.crownWidth);
    }
    place(farMatrix, i, tree.x, 0, tree.z, turn, tree.crownWidth, tree.height, tree.crownWidth);

    placeBlob(tree, i);

    // Leaf color: the species color, a touch lighter/darker and warmer/cooler per tree
    color.set(tree.color).multiplyScalar(tree.shade);
    color.r *= 1 + 0.06 * tree.warmth;
    color.b *= 1 - 0.08 * tree.warmth;
    color.toArray(colors, i * 3);
  });

  // ---------- batches ----------
  const tally = (key) => trees.reduce((map, tree) => map.set(key(tree), (map.get(key(tree)) || 0) + 1), new Map());
  const perForm = tally((tree) => tree.form);
  const perFarForm = tally((tree) => forms.farFor[tree.form]);
  const palmCount = trees.filter(isPalm).length;

  const nearGroup = new THREE.Group();
  nearGroup.name = 'trees (detailed)';
  const farGroup = new THREE.Group();
  farGroup.name = 'trees (simple)';
  const nearBatch = {};
  for (const [form, total] of perForm) nearBatch[form] = makeBatch(form, forms.near[form], material, total);
  if (palmCount) nearBatch.palmTrunk = makeBatch('palmTrunk', forms.near.palmTrunk, material, palmCount);
  const farBatch = {};
  for (const [form, total] of perFarForm) farBatch[form] = makeBatch(`far ${form}`, forms.far[form], material, total);
  nearGroup.add(...Object.values(nearBatch));
  farGroup.add(...Object.values(farBatch));

  // Shadow stand-ins: nearby trees cast their shadows from the simple shapes,
  // not the detailed ones. Every shadow-casting triangle is drawn again for
  // each of the four shadow maps, so this cuts the shadow cost to about a
  // quarter while the shadows on the ground look almost the same. The
  // stand-ins themselves are invisible.
  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'tree shadow stand-ins';
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const shadowBatch = {};
  for (const [form, total] of perFarForm) {
    const batch = makeBatch(`shadow ${form}`, forms.far[form], unseen, total);
    batch.castShadow = true;
    batch.instanceColor = null; // no color needed
    shadowBatch[form] = batch;
  }
  shadowGroup.add(...Object.values(shadowBatch));

  const blobGeometry = new THREE.CircleGeometry(1, 10);
  blobGeometry.rotateX(-Math.PI / 2);
  const blobs = new THREE.InstancedMesh(
    blobGeometry,
    new THREE.MeshBasicMaterial({ color: '#1F2A1C', transparent: true, opacity: 0.24, depthWrite: false }),
    Math.max(count, 1)
  );
  blobs.name = 'tree shadows (painted)';
  blobs.count = 0;
  blobs.frustumCulled = false;
  blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const group = new THREE.Group();
  group.name = 'trees';
  group.add(nearGroup, farGroup, shadowGroup, blobs);
  group.userData.trees = trees; // the lookup table: id, source, species, sizes, family...
  group.userData.report = report;

  // Real shadows come only from trees near the camera, through the stand-ins above
  lighting.addShadows(nearGroup, { cast: false });
  lighting.addShadows(farGroup, { cast: false });
  tintLeavesOnly(material);

  // ---------- near / far split ----------
  const copy = (batch, source, i) => {
    const slot = batch.count++;
    batch.instanceMatrix.array.set(source.subarray(i * 16, i * 16 + 16), slot * 16);
    if (batch.instanceColor) batch.instanceColor.array.set(colors.subarray(i * 3, i * 3 + 3), slot * 3);
    if (batch.userData.treeIndex) batch.userData.treeIndex[slot] = i;
  };
  const allBatches = [...Object.values(nearBatch), ...Object.values(farBatch), ...Object.values(shadowBatch), blobs];
  const lastSplit = new THREE.Vector3(Infinity, Infinity, Infinity);
  const comeNear = VEGETATION.detailDistance;
  const goFar = VEGETATION.detailDistance + VEGETATION.detailHysteresis;

  function split(camera) {
    for (const batch of allBatches) batch.count = 0;
    for (let i = 0; i < count; i++) {
      const tree = trees[i];
      const distance = Math.hypot(tree.x - camera.x, camera.y - tree.height * 0.5, tree.z - camera.z);
      // A tree switches to detailed inside comeNear and back to simple only
      // beyond goFar, so trees near the boundary don't flicker between the two
      isNear[i] = distance < comeNear || (isNear[i] && distance < goFar) ? 1 : 0;
      if (isNear[i]) {
        copy(nearBatch[tree.form], mainMatrix, i);
        if (isPalm(tree)) copy(nearBatch.palmTrunk, trunkMatrix, i);
        copy(shadowBatch[forms.farFor[tree.form]], farMatrix, i);
      } else {
        copy(farBatch[forms.farFor[tree.form]], farMatrix, i);
        copy(blobs, blobMatrix, i);
      }
    }
    for (const batch of allBatches) {
      batch.visible = batch.count > 0 && (batch !== blobs || shadowStrength > 0.02); // an empty batch costs nothing
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
  }

  // Call every frame; it only does real work after the camera has moved a fair way
  function update(camera) {
    if (camera.distanceTo(lastSplit) < VEGETATION.regroupDistance) return;
    lastSplit.copy(camera);
    split(camera);
  }

  const list = (map) => Object.entries(map).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ');
  console.log(
    `Trees: ${report.rendered} drawn from ${report.uscRecords} USC + ${report.osmRecords} OSM records.\n` +
      `  Left out: ${list(report.excluded) || 'none'}\n` +
      `  OSM: ${report.osmDuplicates} already in USC's inventory, ${report.osmAdded} added\n` +
      `  Shapes: ${list(report.families)}\n` +
      `  Species matched by: ${list(report.matchedBy)}` +
      (Object.keys(report.fallbackSpecies).length ? `\n  Generic shape used for: ${list(report.fallbackSpecies)}` : '') +
      (report.insideBuilding.length
        ? `\n  Inside a building (left out), by building: ${list(report.insideBuildingByBuilding)}` +
          '\n    (full list: __debug.trees.report.insideBuilding)'
        : '') +
      (report.nearBuildingEdge.length ? `\n  Just inside a building edge (kept): ${report.nearBuildingEdge.length}` : '') +
      `\n  Crowns narrowed to clear a building: ${report.clearance.narrowed.length} (plus ${report.clearance.stillTouching.length} narrowed as far as allowed); under a low roof (left out): ${report.clearance.underRoof.length}` +
      '\n    (full lists: __debug.trees.report.clearance)'
  );

  // Chooses detailed and simple shapes around a given point right now. Used
  // by the intro tour, which picks the detail once per shot.
  function regroup(point) {
    lastSplit.copy(point);
    split(point);
  }

  // The painted shadows follow the sun through the day (SPEC Phase 12) and
  // fade out with it. Called only when the sun has moved noticeably.
  const blobOpacity = blobs.material.opacity;
  let shadowStrength = 1;
  function setSun(azimuthDegrees, elevationDegrees, strength) {
    aimShadows(azimuthDegrees, elevationDegrees);
    trees.forEach(placeBlob);
    shadowStrength = strength;
    blobs.material.opacity = blobOpacity * strength;
    if (lastSplit.x !== Infinity) split(lastSplit);
    blobs.visible = blobs.count > 0 && strength > 0.02;
  }

  return { group, update, regroup, setSun, trees, report };
}
