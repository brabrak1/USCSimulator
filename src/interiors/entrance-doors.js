// The doors drawn at entrances whose building shows none there (door-spots.js:
// where; scripts/build-entrance-doors.mjs decides). One plain kind for the whole
// campus, with one leaf or two: a stone surround, a bronze frame, glass and a
// small canopy. Their looks are a guess; that there is an entrance is not. Two
// draw calls for all of them.
import * as THREE from 'three';
import { DOOR_SPOTS } from './door-spots.js';

const STONE = '#d8ccb4', FRAME = '#2f2a26', GLASS = '#5f7f90', BAR = '#c9ccd0';
const TALL = 2.15;

// Boxes [x0, x1, y0, y1, z0, z1, color] in one geometry, without the sides against the wall
function boxes(list) {
  const position = [], normal = [], color = [], c = new THREE.Color();
  for (const [x0, x1, y0, y1, z0, z1, hex] of list) {
    c.set(hex);
    for (const [n, corners] of [
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
      [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]],
      [[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]],
      [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
    ]) for (const k of [0, 1, 2, 0, 2, 3]) { position.push(...corners[k]); normal.push(...n); color.push(c.r, c.g, c.b); }
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries({ position, normal, color })) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  return geometry;
}
function door(leaves) {
  const half = leaves * 0.46, edge = half + 0.05, list = [
    [-edge - 0.12, -edge, -0.3, TALL + 0.17, -0.3, 0.1, STONE], [edge, edge + 0.12, -0.3, TALL + 0.17, -0.3, 0.1, STONE], [-edge, edge, TALL + 0.05, TALL + 0.17, -0.3, 0.1, STONE],
    [-edge, edge, -0.3, TALL + 0.05, -0.3, 0.03, FRAME], [-edge - 0.2, edge + 0.2, TALL + 0.2, TALL + 0.28, -0.3, 0.75, FRAME],
  ];
  for (let i = 0; i < leaves; i++) {
    const x0 = -half + i * 0.92, x1 = x0 + 0.92, pull = leaves === 2 && i === 0 ? x1 - 0.13 : x0 + 0.1;
    list.push([x0 + 0.07, x1 - 0.07, 0.22, TALL - 0.07, 0.02, 0.045, GLASS], [pull, pull + 0.03, 0.85, 1.35, 0.045, 0.09, BAR]);
  }
  return boxes(list);
}

export function createEntranceDoors() {
  const group = new THREE.Group(), material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  group.name = 'entrance doors';
  for (const leaves of [1, 2]) {
    const spots = DOOR_SPOTS.filter((d) => d[4] === leaves), mesh = new THREE.InstancedMesh(door(leaves), material, spots.length);
    spots.forEach(([x, y, z, yaw], i) => mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), one)));
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
