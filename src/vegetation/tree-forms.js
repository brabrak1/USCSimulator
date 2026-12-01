// The small library of shared tree shapes. Every tree on campus is one of
// these, placed, turned, stretched, and tinted per tree.
//
// Each shape is built from a few simple pieces (lumpy balls for foliage,
// tapered tubes for trunks and limbs, flat blades for palm fronds).
// Most shapes are sized to exactly 1 tall and 1 wide, so a tree's real
// height and crown width are applied as a simple stretch.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BARK = '#6B5440';
const PALE_BARK = '#B5AA98'; // gums
const PALM_BARK = '#8C7B66';
const DEAD_FROND = '#9B8762';

// Marks every corner of a piece as leaf (tinted per tree) or wood (fixed
// color), and gives it a color: leaves get a light-to-dark shade that the
// tree's own leaf color is multiplied into.
function paint(geometry, { leaf, color, shade }) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  flat.computeVertexNormals();
  const position = flat.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const leaves = new Float32Array(position.count).fill(leaf ? 1 : 0);
  const fixed = color ? new THREE.Color(color) : null;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < position.count; i++) {
    minY = Math.min(minY, position.getY(i));
    maxY = Math.max(maxY, position.getY(i));
  }
  for (let i = 0; i < position.count; i++) {
    if (fixed) {
      fixed.toArray(colors, i * 3);
    } else {
      // Darker underneath, brighter on top: cheap, built-in shading
      const t = maxY > minY ? (position.getY(i) - minY) / (maxY - minY) : 1;
      const value = shade[0] + (shade[1] - shade[0]) * t;
      colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = value;
    }
  }
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  flat.setAttribute('leaf', new THREE.BufferAttribute(leaves, 1));
  return flat;
}

// A repeatable -1..1 number for a point in space, so lumps are the same every load
function lump(x, y, z, seed) {
  let h = (Math.round(x * 997) * 73856093) ^ (Math.round(y * 997) * 19349663) ^ (Math.round(z * 997) * 83492791) ^ (seed * 2654435761);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1;
}

// A lumpy ball of foliage. detail 0 = 20 triangles, detail 1 = 80.
function blob([cx, cy, cz], [rx, ry, rz], { detail = 0, bump = 0.14, seed = 1 } = {}) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const scale = 1 + lump(x, y, z, seed) * bump;
    const flatten = y < -0.2 ? 0.75 : 1; // flatter underneath, like a real canopy
    position.setXYZ(i, cx + x * rx * scale, cy + y * ry * scale * flatten, cz + z * rz * scale);
  }
  return paint(geometry, { leaf: true, shade: [0.66, 1.0] });
}

// A tapered tube from one point to another: trunks and limbs
function limb(from, to, radiusFrom, radiusTo, { sides = 5, color = BARK } = {}) {
  const start = new THREE.Vector3(...from);
  const direction = new THREE.Vector3(...to).sub(start);
  const length = direction.length();
  const geometry = new THREE.CylinderGeometry(radiusTo, radiusFrom, length, sides, 1, true);
  geometry.translate(0, length / 2, 0);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
  geometry.translate(start.x, start.y, start.z);
  return paint(geometry, { leaf: false, color });
}

// One drooping skirt of conifer branches
function skirt(baseY, radius, height, seed) {
  const geometry = new THREE.ConeGeometry(radius, height, 7, 1, true);
  geometry.translate(0, baseY + height / 2, 0);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > baseY + 0.01) continue; // leave the tip alone
    const x = position.getX(i), z = position.getZ(i);
    const scale = 1 + lump(x, 0, z, seed) * 0.2;
    position.setXYZ(i, x * scale, baseY + lump(z, 1, x, seed) * height * 0.12, z * scale);
  }
  return paint(geometry, { leaf: true, shade: [0.62, 1.0] });
}

// A narrow column (cypress): a turned profile, [height, radius] pairs
function column(profile, sides, seed) {
  const geometry = new THREE.LatheGeometry(profile.map(([y, r]) => new THREE.Vector2(r, y)), sides);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const scale = 1 + lump(x, y, z, seed) * 0.12;
    position.setXYZ(i, x * scale, y, z * scale);
  }
  return paint(geometry, { leaf: true, shade: [0.6, 1.0] });
}

// Flat triangles given as a list of corners; used for palm fronds and blades
function blades(triangles, shade) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles.flat(2), 3));
  return paint(geometry, { leaf: true, shade });
}

// Around the circle: a point at angle a, distance r, height y
const ring = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

// Stiff fan-shaped fronds radiating from the top of a fan palm
function fanFronds() {
  const triangles = [];
  const rows = [[4, 0.85, 0.15], [4, 0.25, 0.6], [3, -0.45, 1.1]]; // [how many, tilt up, turn offset]
  for (const [count, tilt, offset] of rows) {
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2;
      const reach = Math.cos(tilt), rise = Math.sin(tilt);
      const base = ring(a, 0.12, 0.05);
      const tip = ring(a, reach * 1.0, rise * 1.0 + 0.04); // slightly raised center rib
      const left = ring(a - 0.42, reach * 0.92, rise * 0.92);
      const right = ring(a + 0.42, reach * 0.92, rise * 0.92);
      triangles.push([base, left, tip], [base, tip, right]);
    }
  }
  return blades(triangles, [0.7, 1.0]);
}

// Long arching, drooping fronds of a date or queen palm
function featherFronds() {
  const triangles = [];
  const rows = [[4, 1.05, 0.2], [4, 0.55, 0.9], [3, 0.1, 0.4]];
  for (const [count, tilt, offset] of rows) {
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2;
      const sideways = [-Math.sin(a), 0, Math.cos(a)];
      // Points along the frond's arc: out and up, then drooping
      const spine = [0, 0.4, 0.75, 1].map((t) => ring(a, t * Math.cos(tilt * 0.6), t * Math.sin(tilt) * 0.95 - t * t * 0.7));
      const widths = [0.05, 0.2, 0.15, 0.02];
      for (let k = 0; k < 3; k++) {
        const edge = (index, sign) => spine[index].map((value, axis) => value + sideways[axis] * widths[index] * sign);
        triangles.push([edge(k, -1), edge(k + 1, -1), edge(k + 1, 1)], [edge(k, -1), edge(k + 1, 1), edge(k, 1)]);
      }
    }
  }
  return blades(triangles, [0.6, 1.0]);
}

// Spiky leaves from the ground: agave, yucca, sago palm
function rosetteBlades() {
  const triangles = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (i % 3) * 0.2;
    const tilt = [0.35, 0.8, 1.2][i % 3];
    const tip = ring(a, Math.cos(tilt), Math.sin(tilt));
    triangles.push([ring(a - 0.9, 0.12, 0), tip, ring(a + 0.9, 0.12, 0)]);
  }
  return blades(triangles, [0.7, 1.0]);
}

// Stretches a finished shape to exactly 1 tall and 1 wide
function unitSize(geometry) {
  const position = geometry.attributes.position;
  let top = 0, reach = 0;
  for (let i = 0; i < position.count; i++) {
    top = Math.max(top, position.getY(i));
    reach = Math.max(reach, Math.hypot(position.getX(i), position.getZ(i)));
  }
  geometry.scale(0.5 / reach, 1 / top, 0.5 / reach);
  return geometry;
}

const build = (pieces, unit = true) => {
  const merged = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return unit ? unitSize(merged) : merged;
};

export function createTreeForms() {
  // ---------- detailed shapes, used near the camera ----------
  const near = {
    // Broad and spreading: oak, sycamore, fig
    spreadingA: build([
      limb([0, 0, 0], [0, 4, 0], 0.34, 0.26),
      limb([0, 3.4, 0], [1.9, 5.6, 0.6], 0.17, 0.1, { sides: 4 }),
      limb([0, 3.4, 0], [-1.6, 5.6, -1.1], 0.17, 0.1, { sides: 4 }),
      blob([0, 7.1, 0], [3.6, 2.8, 3.4], { detail: 1, seed: 1 }),
      blob([2.9, 6.2, 0.8], [2.3, 1.9, 2.2], { seed: 2 }),
      blob([-2.6, 6.3, -1.5], [2.4, 1.8, 2.3], { seed: 3 }),
      blob([-0.5, 6.0, 2.6], [2.2, 1.6, 2.0], { seed: 4 }),
    ]),
    // Wide, flat umbrella: jacaranda, tipu, coral tree
    spreadingB: build([
      limb([0, 0, 0], [0.2, 3.4, 0], 0.3, 0.22),
      limb([0.2, 3.2, 0], [2.6, 6.0, 1.2], 0.15, 0.08, { sides: 4 }),
      limb([0.2, 3.2, 0], [-2.6, 6.1, -0.8], 0.15, 0.08, { sides: 4 }),
      limb([0.2, 3.2, 0], [0.4, 6.0, -2.6], 0.14, 0.08, { sides: 4 }),
      blob([0, 7.5, 0], [4.2, 1.9, 3.8], { detail: 1, seed: 5 }),
      blob([3.1, 6.9, 1.5], [2.6, 1.4, 2.4], { seed: 6 }),
      blob([-3.2, 7.0, -1.0], [2.6, 1.5, 2.5], { seed: 7 }),
      blob([0.5, 6.8, -3.1], [2.4, 1.3, 2.2], { seed: 8 }),
    ]),
    // Upright oval: sweetgum, pear, ash
    uprightA: build([
      limb([0, 0, 0], [0, 3.4, 0], 0.26, 0.2),
      blob([0, 6.4, 0], [2.7, 3.7, 2.7], { detail: 1, seed: 9 }),
      blob([0.9, 4.5, 0.6], [1.9, 1.6, 1.9], { seed: 10 }),
    ]),
    // Upright and layered, widest low down: magnolia
    uprightB: build([
      limb([0, 0, 0], [0, 3.0, 0], 0.28, 0.2),
      blob([0, 4.2, 0], [3.0, 2.0, 3.0], { detail: 1, seed: 11 }),
      blob([0.2, 6.3, -0.1], [2.3, 2.0, 2.3], { seed: 12 }),
      blob([0, 8.3, 0.1], [1.5, 1.7, 1.5], { seed: 13 }),
    ]),
    // Tall pale trunk with a high, open crown: lemon-scented gum, eucalyptus
    gum: build([
      limb([0, 0, 0], [0.3, 6.2, 0], 0.26, 0.17, { color: PALE_BARK }),
      limb([0.3, 6.0, 0], [1.8, 8.3, 0.5], 0.12, 0.06, { sides: 4, color: PALE_BARK }),
      limb([0.3, 6.0, 0], [-1.2, 8.7, -0.6], 0.12, 0.06, { sides: 4, color: PALE_BARK }),
      blob([1.9, 8.6, 0.5], [1.7, 1.3, 1.6], { bump: 0.2, seed: 14 }),
      blob([-1.3, 9.0, -0.6], [1.8, 1.2, 1.7], { bump: 0.2, seed: 15 }),
      blob([0.4, 7.3, -1.3], [1.4, 1.0, 1.4], { bump: 0.2, seed: 16 }),
      blob([0.2, 9.7, 0.4], [1.3, 0.9, 1.3], { bump: 0.2, seed: 17 }),
    ]),
    // Tall pine with uneven tiers of foliage (not a cone): Canary Island pine
    pine: build([
      limb([0, 0, 0], [0, 9.4, 0], 0.3, 0.08),
      blob([0.3, 4.6, 0.2], [2.4, 0.9, 2.3], { bump: 0.22, seed: 18 }),
      blob([-0.4, 6.0, -0.2], [2.1, 0.9, 2.2], { bump: 0.22, seed: 19 }),
      blob([0.3, 7.4, 0.3], [1.7, 0.85, 1.6], { bump: 0.22, seed: 20 }),
      blob([-0.1, 8.7, 0], [1.2, 0.9, 1.2], { bump: 0.22, seed: 21 }),
      blob([0, 9.7, 0], [0.6, 0.7, 0.6], { bump: 0.2, seed: 22 }),
    ]),
    // Drooping skirts narrowing to a spire: deodar cedar, redwood
    conical: build([
      limb([0, 0, 0], [0, 9.6, 0], 0.34, 0.05),
      skirt(1.6, 2.6, 3.4, 23),
      skirt(3.6, 2.1, 3.0, 24),
      skirt(5.6, 1.5, 2.6, 25),
      skirt(7.4, 0.9, 2.7, 26),
    ]),
    // Narrow column: Italian cypress, Hollywood juniper
    cypress: build([
      limb([0, 0, 0], [0, 0.8, 0], 0.16, 0.14, { sides: 4 }),
      column([[0.4, 0.3], [1.6, 0.8], [4.2, 0.92], [7.0, 0.7], [9.1, 0.36], [10, 0.02]], 6, 27),
    ]),
    // Small and rounded on several stems: redbud, citrus
    ornamentalA: build([
      limb([0, 0, 0], [0.6, 2.5, 0.2], 0.12, 0.07, { sides: 4 }),
      limb([0, 0, 0], [-0.6, 2.5, 0.3], 0.12, 0.07, { sides: 4 }),
      limb([0, 0, 0], [0.1, 2.6, -0.6], 0.12, 0.07, { sides: 4 }),
      blob([0, 3.6, 0], [2.0, 1.6, 2.0], { detail: 1, seed: 28 }),
      blob([0.9, 3.0, 0.7], [1.3, 1.0, 1.3], { seed: 29 }),
    ]),
    // Vase-shaped, widest at the top: crape myrtle
    ornamentalB: build([
      limb([0, 0, 0], [1.1, 2.8, 0.3], 0.11, 0.06, { sides: 4 }),
      limb([0, 0, 0], [-1.0, 2.9, 0.5], 0.11, 0.06, { sides: 4 }),
      limb([0, 0, 0], [0.2, 2.8, -1.1], 0.11, 0.06, { sides: 4 }),
      limb([0, 0, 0], [-0.3, 3.0, 0], 0.11, 0.06, { sides: 4 }),
      blob([0, 4.3, 0], [2.1, 1.3, 2.1], { detail: 1, seed: 30 }),
      blob([1.0, 3.6, -0.8], [1.3, 0.9, 1.3], { seed: 31 }),
      blob([-1.1, 3.7, 0.6], [1.3, 0.9, 1.2], { seed: 32 }),
    ]),
    // Spiky leaves from the ground: agave, yucca
    rosette: build([rosetteBlades(), blob([0, 0.2, 0], [0.25, 0.25, 0.25], { seed: 33 })]),

    // Palms are two pieces so the crown keeps its shape however tall the trunk is.
    // Trunk: 1 tall, 1 across. Crowns: 1 in radius, centered on the trunk top.
    palmTrunk: build([limb([0, 0, 0], [0, 1, 0], 0.55, 0.42, { sides: 6, color: PALM_BARK })], false),
    fanPalm: build([
      fanFronds(),
      blob([0, 0.05, 0], [0.3, 0.3, 0.3], { seed: 34 }),
      // The skirt of dead fronds under the crown, typical of Mexican fan palms
      limb([0, -1.2, 0], [0, 0, 0], 0.2, 0.42, { sides: 6, color: DEAD_FROND }),
    ], false),
    featherPalm: build([
      featherFronds(),
      limb([0, -0.45, 0], [0, 0.1, 0], 0.16, 0.26, { sides: 6, color: PALM_BARK }),
    ], false),
  };

  // ---------- simple shapes, used far from the camera ----------
  const far = {
    round: build([limb([0, 0, 0], [0, 4.4, 0], 0.3, 0.2, { sides: 4 }), blob([0, 7.0, 0], [4.4, 2.9, 4.2], { seed: 40 })]),
    oval: build([limb([0, 0, 0], [0, 3.4, 0], 0.26, 0.2, { sides: 4 }), blob([0, 6.4, 0], [2.8, 3.7, 2.8], { seed: 41 })]),
    pine: build([
      limb([0, 0, 0], [0, 6, 0], 0.26, 0.12, { sides: 3 }),
      blob([0, 5.6, 0], [2.3, 1.7, 2.3], { bump: 0.2, seed: 42 }),
      blob([0, 8.3, 0], [1.5, 1.8, 1.5], { bump: 0.2, seed: 43 }),
    ]),
    cypress: build([column([[0.3, 0.3], [3.5, 0.92], [7.5, 0.6], [10, 0.02]], 5, 44)]),
    palm: build([
      limb([0, 0, 0], [0, 9.5, 0], 0.2, 0.16, { sides: 4, color: PALM_BARK }),
      blades(
        Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2;
          const y = i % 2 ? 10 : 9.2;
          return [ring(a - 0.5, 0.2, 9.5), ring(a, 1.9, y), ring(a + 0.5, 0.2, 9.5)];
        }),
        [0.7, 1.0]
      ),
    ]),
  };

  // Which simple shape stands in for each detailed one
  const farFor = {
    spreadingA: 'round', spreadingB: 'round', ornamentalA: 'round', ornamentalB: 'round', rosette: 'round',
    uprightA: 'oval', uprightB: 'oval', gum: 'oval',
    pine: 'pine', conical: 'pine', cypress: 'cypress',
    fanPalm: 'palm', featherPalm: 'palm',
  };
  return { near, far, farFor };
}

// A low rounded shrub, 1 across and 1 tall, sitting on the ground
export function createShrubForm() {
  const shrub = blob([0, 0.45, 0], [0.5, 0.55, 0.5], { bump: 0.2, seed: 50 });
  return shrub;
}
