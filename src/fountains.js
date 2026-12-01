// The two modeled fountains: raised basin walls, water set down inside the
// rim, a center feature, and simple moving water. Their outlines come from
// OpenStreetMap (the ids below); the flat blue patches the ground layer would
// draw for them are skipped (see ground.js).
//   * Fubon Fountain, USC Village: a long low rectangular pool with rows of
//     small jets (seen in reference/village photos).
//   * Alumni Park fountain, in front of Doheny: a round raised basin with a
//     stepped stone center and upper bowl. The real one carries bronze
//     figures ("Youth Triumphant"); those are not modeled.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { projectRing } from './projection.js';
import { COLORS } from './config.js';

export const FOUNTAIN_IDS = { village: 'way/642008252', alumniPark: 'way/442277318' };
export const MODELED_FOUNTAINS = Object.values(FOUNTAIN_IDS);

const STONE = '#D9CFBD';
const toShape = (ring) => new THREE.Shape(ring.map((p) => new THREE.Vector2(p.x, -p.z)));

// Shrinks a convex outline toward its middle by `amount` meters
function inset(ring, amount) {
  const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length, cz = ring.reduce((s, p) => s + p.z, 0) / ring.length;
  return ring.map((p) => {
    const d = Math.hypot(p.x - cx, p.z - cz) || 1;
    return { x: p.x - ((p.x - cx) / d) * amount, z: p.z - ((p.z - cz) / d) * amount };
  });
}

// A wall of the given height and thickness following an outline, with a flat top
function rimGeometry(ring, thickness, height) {
  const shape = toShape(ring);
  shape.holes.push(new THREE.Path(inset(ring, thickness).map((p) => new THREE.Vector2(p.x, -p.z))));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2); // extruded upward
  return geometry;
}

function waterGeometry(ring, y) {
  const geometry = new THREE.ShapeGeometry(toShape(ring));
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  const position = geometry.attributes.position;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) { uv[i * 2] = position.getX(i) / 7; uv[i * 2 + 1] = position.getZ(i) / 7; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

// Soft light ripples that repeat seamlessly; slid slowly across the water
function rippleTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2, v = (y / size) * Math.PI * 2;
      const wave = Math.sin(u * 2 + Math.sin(v * 3) * 1.3) * Math.sin(v * 2 + Math.sin(u * 2) * 1.1);
      const light = 232 + 22 * wave;
      image.data.set([light, light, 255, 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.userData.owned = true; // freed with the fountains if loading is retried
  return texture;
}

// A thin jet of water: a narrow cone, base on the water
function jetGeometry(x, z, y, height, radius = 0.07) {
  const geometry = new THREE.ConeGeometry(radius, height, 5, 1, true);
  geometry.translate(x, y + height / 2, z);
  return geometry;
}

export async function loadFountains() {
  const water = await fetch('/data/water.geojson').then((r) => r.json()).then((d) => d.features);
  const ringOf = (id) => {
    const feature = water.find((f) => f.id === id);
    return feature ? projectRing(feature.geometry.coordinates[0]) : null;
  };
  const stone = [], pools = [], jets = [], outlines = [];

  // ----- Fubon Fountain: low kerb, shallow pool, rows of small jets -----
  const village = ringOf(FOUNTAIN_IDS.village);
  if (village) {
    stone.push(rimGeometry(village, 0.45, 0.42));
    pools.push(waterGeometry(inset(village, 0.4), 0.3));
    // Jets on a grid along the pool's own long and short sides
    const [a, b, c] = village;
    const longer = Math.hypot(b.x - a.x, b.z - a.z) > Math.hypot(c.x - b.x, c.z - b.z);
    const [o, along, across] = longer ? [a, b, village[3]] : [b, c, a];
    for (let i = 1; i <= 9; i++) {
      for (let j = 1; j <= 3; j++) {
        const s = i / 10, t = j / 4;
        jets.push(jetGeometry(o.x + (along.x - o.x) * s + (across.x - o.x) * t, o.z + (along.z - o.z) * s + (across.z - o.z) * t, 0.3, 0.9 + ((i + j) % 2) * 0.35));
      }
    }
    outlines.push({ id: 'fountain/fubon', height: 0.42, rings: [village] });
  }

  // ----- Alumni Park fountain: raised round basin, stepped center, upper bowl -----
  const alumni = ringOf(FOUNTAIN_IDS.alumniPark);
  if (alumni) {
    const cx = alumni.reduce((s, p) => s + p.x, 0) / alumni.length, cz = alumni.reduce((s, p) => s + p.z, 0) / alumni.length;
    stone.push(rimGeometry(alumni, 0.55, 0.7));
    pools.push(waterGeometry(inset(alumni, 0.5), 0.5));
    const drum = (r0, r1, y0, y1) => {
      const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 12);
      g.translate(cx, (y0 + y1) / 2, cz);
      return g;
    };
    stone.push(drum(1.0, 0.85, 0, 1.1), drum(0.45, 0.4, 1.1, 2.1), drum(0.5, 1.15, 2.1, 2.4), drum(0.25, 0.2, 2.4, 3.1));
    const bowl = new THREE.CircleGeometry(1.05, 12);
    bowl.rotateX(-Math.PI / 2);
    bowl.translate(cx, 2.36, cz);
    const uv = bowl.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, bowl.attributes.position.getX(i) / 7, bowl.attributes.position.getZ(i) / 7);
    pools.push(bowl);
    jets.push(jetGeometry(cx, cz, 3.1, 0.8, 0.09));
    // Water falling from the upper bowl's edge, and small jets around the basin
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const fall = new THREE.CylinderGeometry(0.05, 0.09, 1.86, 4, 1, true);
      fall.translate(cx + Math.cos(angle) * 1.1, 0.5 + 0.93, cz + Math.sin(angle) * 1.1);
      jets.push(fall);
      jets.push(jetGeometry(cx + Math.cos(angle + 0.39) * 3.1, cz + Math.sin(angle + 0.39) * 3.1, 0.5, 0.7));
    }
    outlines.push({ id: 'fountain/alumni-park', height: 0.7, rings: [alumni] });
  }

  const group = new THREE.Group();
  group.name = 'fountains';
  if (!stone.length) return { group, outlines, update() {} };
  const flat = (list) => mergeGeometries(list.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
  const walls = new THREE.Mesh(flat(stone), new THREE.MeshStandardMaterial({ color: STONE, roughness: 0.85 }));
  walls.name = 'fountain stone';
  const ripples = rippleTexture();
  const pool = new THREE.Mesh(
    mergeGeometries(pools.map((g) => (g.index ? g.toNonIndexed() : g))),
    new THREE.MeshStandardMaterial({ color: COLORS.water, map: ripples, roughness: 0.25, metalness: 0.1 })
  );
  pool.name = 'fountain water';
  const spray = new THREE.Mesh(
    flat(jets),
    new THREE.MeshBasicMaterial({ color: '#F4FAFF', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })
  );
  spray.name = 'fountain jets';
  group.add(walls, pool, spray);

  // Called every frame with the time in seconds: slides the ripples and makes the jets shimmer
  function update(time) {
    ripples.offset.set(time * 0.03, time * 0.021);
    spray.material.opacity = 0.62 + 0.12 * Math.sin(time * 7.3) * Math.sin(time * 3.1);
  }
  return { group, outlines, update, castsShadow: walls };
}
