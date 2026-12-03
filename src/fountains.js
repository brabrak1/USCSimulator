// The modeled fountains: basin walls with real thickness, water set down
// inside the rim, a center feature where the real one has one, and simple
// moving water. Outlines come from OpenStreetMap or from USC Facilities'
// own fountain layer (public/data/usc-fountains.geojson, which also gives
// the names). The flat blue patches the ground layer would otherwise draw
// for them are skipped (see ground.js). What each is based on, and which
// fountains are still flat, is listed in LANDMARKS.md.
//   * Fubon Fountain (USC Village): low rectangular pool, jets along its
//     edges arcing inward (photograph).
//   * Alumni Park fountain: raised round basin, stepped center, upper bowl.
//     The real one carries bronze figures; those are not modeled.
//   * Brunkow Fountain (Tutor Campus Center): a pool at the foot of the
//     grand stair's wall, jets arcing toward the arched niche, water falling
//     from the bowl above it (photographs). The wall, niche, and bowl are
//     in landmarks/tutor-plaza.js.
//   * Shumway Fountain (Hahn Plaza): round pool with planter piers on its
//     rim, a stepped cascade, a bowl on a pedestal and tall jets (photograph).
//   * Leavey Library reflecting pool: a long still pool raised on two
//     broad stone steps with a pale coping (photographs). No jets.
//   * Cinematic Arts courtyard fountain: round raised basin and the tiered
//     pedestal the Douglas Fairbanks statue stands on (photographs).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { projectRing } from './projection.js';
import { COLORS } from './config.js';
import { TUTOR_PLACE } from './landmarks/tutor-plaza.js';
import { STONE, inset, rimGeometry, waterGeometry, rippleTexture, jetGeometry, arcGeometry, drumGeometry, discGeometry, centerOf } from './fountain-parts.js';

// OpenStreetMap water outlines that are replaced by a model (not painted flat)
export const FOUNTAIN_IDS = { village: 'way/642008252', alumniPark: 'way/442277318', shumway: 'way/1061517961', leavey: 'way/221557202' };
export const MODELED_FOUNTAINS = Object.values(FOUNTAIN_IDS);
const BRUNKOW = 'usc/Fountain/38'; // only in USC's layer
const CINEMA = 'usc/Fountain/30'; // the Cinematic Arts courtyard fountain, likewise

const loadFeatures = (file) => fetch(`/data/${file}`).then((r) => r.json()).then((d) => d.features);
const along = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });

export async function loadFountains() {
  const [water, named] = await Promise.all([loadFeatures('water.geojson'), loadFeatures('usc-fountains.geojson').catch(() => [])]);
  const ringOf = (id, features = water) => {
    const feature = features.find((f) => f.id === id);
    if (!feature) return null;
    const ring = projectRing(feature.geometry.type === 'MultiPolygon' ? feature.geometry.coordinates[0][0] : feature.geometry.coordinates[0]);
    const first = ring[0], last = ring[ring.length - 1];
    return Math.hypot(first.x - last.x, first.z - last.z) < 0.01 ? ring.slice(0, -1) : ring; // drop the repeated closing point
  };
  const stone = [], pools = [], jets = [], outlines = [];

  // ----- Fubon Fountain: low kerb, shallow pool, jets along the long sides arcing inward -----
  const village = ringOf(FOUNTAIN_IDS.village);
  if (village) {
    stone.push(rimGeometry(village, 0.45, 0.42));
    pools.push(waterGeometry(inset(village, 0.4), 0.3));
    const inner = inset(village, 0.8);
    const [a, b, c, d] = inner;
    const sides = Math.hypot(b.x - a.x, b.z - a.z) > Math.hypot(c.x - b.x, c.z - b.z) ? [[a, b, d, c]] : [[b, c, a, d]];
    for (const [p, q, r, s] of sides) {
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9;
        const near = along(p, q, t), far = along(r, s, t);
        jets.push(arcGeometry(near, along(near, far, 0.42), 0.3, 1.5), arcGeometry(far, along(far, near, 0.42), 0.3, 1.5));
      }
    }
    outlines.push({ id: 'fountain/fubon', height: 0.42, rings: [village] });
  }

  // ----- Alumni Park fountain: raised round basin, stepped center, upper bowl -----
  const alumni = ringOf(FOUNTAIN_IDS.alumniPark);
  if (alumni) {
    const { x: cx, z: cz } = centerOf(alumni);
    stone.push(rimGeometry(alumni, 0.55, 0.7));
    pools.push(waterGeometry(inset(alumni, 0.5), 0.5));
    stone.push(drumGeometry(cx, cz, 1.0, 0.85, 0, 1.1, 12), drumGeometry(cx, cz, 0.45, 0.4, 1.1, 2.1, 12), drumGeometry(cx, cz, 0.5, 1.15, 2.1, 2.4, 12), drumGeometry(cx, cz, 0.25, 0.2, 2.4, 3.1, 12));
    pools.push(discGeometry(cx, cz, 1.05, 2.36));
    jets.push(jetGeometry(cx, cz, 3.1, 0.8, 0.09));
    // Water falling from the upper bowl's edge, and small jets around the basin
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      jets.push(new THREE.CylinderGeometry(0.05, 0.09, 1.86, 4, 1, true).translate(cx + Math.cos(angle) * 1.1, 0.5 + 0.93, cz + Math.sin(angle) * 1.1));
      jets.push(jetGeometry(cx + Math.cos(angle + 0.39) * 3.1, cz + Math.sin(angle + 0.39) * 3.1, 0.5, 0.7));
    }
    outlines.push({ id: 'fountain/alumni-park', height: 0.7, rings: [alumni] });
  }

  // ----- Brunkow Fountain: pool against the stair wall of the Tutor Campus Center -----
  const brunkow = ringOf(BRUNKOW, named);
  if (brunkow) {
    const cos = Math.cos(TUTOR_PLACE.angle), sin = Math.sin(TUTOR_PLACE.angle);
    const toScene = (x, z) => ({ x: TUTOR_PLACE.x + x * cos + z * sin, z: TUTOR_PLACE.z - x * sin + z * cos });
    const toLocal = (p) => ({ x: (p.x - TUTOR_PLACE.x) * cos - (p.z - TUTOR_PLACE.z) * sin, z: (p.x - TUTOR_PLACE.x) * sin + (p.z - TUTOR_PLACE.z) * cos });
    stone.push(rimGeometry(brunkow, 0.35, 0.45));
    pools.push(waterGeometry(inset(brunkow, 0.3), 0.32));
    // Jets leave the water near the front edge and arc back toward the niche
    const local = brunkow.map(toLocal);
    const x0 = Math.min(...local.map((p) => p.x)), x1 = Math.max(...local.map((p) => p.x)), front = Math.max(...local.map((p) => p.z));
    const middle = (x0 + x1) / 2;
    for (let i = 0; i < 10; i++) {
      const x = x0 + 1 + ((x1 - x0 - 2) * i) / 9;
      const z = front - 0.8 - 1.3 * ((x - middle) / ((x1 - x0) / 2)) ** 2; // the front edge is bowed
      jets.push(arcGeometry(toScene(x, z), toScene(middle + (x - middle) * 0.25, -0.75), 0.32, 2.3));
    }
    // Water falling from the bowl above the niche
    for (let i = 0; i < 7; i++) {
      const angle = (i / 6) * Math.PI;
      const p = toScene(middle + Math.cos(angle) * 1.0, -0.85 + Math.sin(angle) * 1.0);
      jets.push(new THREE.CylinderGeometry(0.04, 0.07, 3.8, 4, 1, true).translate(p.x, 0.32 + 1.9, p.z));
    }
    const bowl = toScene(middle, -0.85);
    pools.push(discGeometry(bowl.x, bowl.z, 0.95, 4.12));
    outlines.push({ id: 'fountain/brunkow', height: 0.45, rings: [brunkow] });
  }

  // ----- Cinematic Arts courtyard: round basin, tiered pedestal for the Fairbanks statue -----
  const cinema = ringOf(CINEMA, named);
  if (cinema) {
    const { x: cx, z: cz } = centerOf(cinema);
    const radius = Math.hypot(cinema[0].x - cx, cinema[0].z - cz);
    stone.push(rimGeometry(cinema, 0.4, 0.7));
    pools.push(waterGeometry(inset(cinema, 0.35), 0.55));
    stone.push(drumGeometry(cx, cz, 1.15, 1.05, 0, 0.75, 12), drumGeometry(cx, cz, 0.85, 0.75, 0.75, 1.15, 12), drumGeometry(cx, cz, 0.62, 0.62, 1.15, 1.43, 12));
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      jets.push(jetGeometry(cx + Math.cos(angle) * (radius - 0.9), cz + Math.sin(angle) * (radius - 0.9), 0.55, 0.6));
    }
    outlines.push({ id: 'fountain/cinematic-arts', height: 0.7, rings: [cinema] });
  }

  // ----- Shumway Fountain: a brim-full round pool, a stepped cascade, a bowl and tall jets -----
  // (Look Around, stop 129): a low cast-stone rim broken by a dozen square
  // planter piers, water almost to the brim, a cone of seven shallow steps
  // in the middle with water sheeting down them, a broad bowl on a short
  // pedestal, and a cluster of jets reaching about 4.5 m. The LiDAR rim is 0.3-0.5 m.
  const shumway = ringOf(FOUNTAIN_IDS.shumway);
  if (shumway) {
    const { x: cx, z: cz } = centerOf(shumway);
    const RIM = 0.45, WATER = 0.36;
    stone.push(rimGeometry(shumway, 0.45, RIM));
    pools.push(waterGeometry(inset(shumway, 0.45), WATER));
    // the planter piers standing on the rim
    const radius = shumway.reduce((sum, p) => sum + Math.hypot(p.x - cx, p.z - cz), 0) / shumway.length;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const px = cx + Math.cos(angle) * (radius - 0.15), pz = cz + Math.sin(angle) * (radius - 0.15);
      stone.push(drumGeometry(px, pz, 0.62, 0.62, 0, 0.62, 4));
    }
    // the cascade: seven shallow steps rising out of the pool
    for (let k = 0; k < 7; k++) stone.push(drumGeometry(cx, cz, 3.0 - k * 0.3, 3.0 - k * 0.3, 0, WATER + 0.1 * (k + 1), 28));
    // pedestal and bowl, with water in the bowl
    stone.push(drumGeometry(cx, cz, 0.45, 0.4, WATER + 0.7, 1.35, 14), drumGeometry(cx, cz, 0.5, 1.4, 1.35, 1.65, 20));
    pools.push(discGeometry(cx, cz, 1.3, 1.6));
    // a tall central plume and a few shorter jets around it
    jets.push(jetGeometry(cx, cz, 1.6, 3.0, 0.16));
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      jets.push(jetGeometry(cx + Math.cos(angle) * 0.45, cz + Math.sin(angle) * 0.45, 1.6, 2.2, 0.1));
    }
    outlines.push({ id: 'fountain/shumway', height: RIM, rings: [shumway] });
  }

  // ----- Leavey Library reflecting pool: a raised still pool on two broad stone steps -----
  const leavey = ringOf(FOUNTAIN_IDS.leavey);
  if (leavey) {
    // Each step is a band of stone round the pool; the pale coping stands on the upper one
    stone.push(rimGeometry(inset(leavey, -1.5), 1.5, 0.3)); // lower step
    stone.push(rimGeometry(inset(leavey, -0.75), 0.75, 0.6)); // upper step
    stone.push(rimGeometry(leavey, 0.55, 0.9)); // coping
    pools.push(waterGeometry(inset(leavey, 0.5), 0.84)); // brim-full, just below the coping
    outlines.push({ id: 'fountain/leavey-pool', height: 0.9, rings: [inset(leavey, -1.5)] });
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
