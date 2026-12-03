// Statue bases and small monuments, built in code. The statues themselves
// are sculpted figures and are NOT built here: each is a model file loaded
// by statues.js (see LANDMARKS.md). If a file is missing, its base stands empty.
import { Builder, circle, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { STATUE_SPOTS } from './statue-spots.js';

const squareRing = (b, half) => rectangle(-half, half, -half, half).map(([x, z]) => b.toScene(x, z));

// Tommy Trojan (the Trojan Shrine, 1930): a tall light grey granite block on a
// three-step brick platform, with bronze panels on its faces.
// Sizes are estimated from photos; published pedestal heights disagree
// (about 2 m and about 3 m), and the photos favor about 3 m.
function buildTommyBase({ layers, index }) {
  const spot = STATUE_SPOTS.tommyTrojan;
  const b = new Builder(layers, { x: spot.x, z: spot.z, angle: spot.facing }, index);
  [2.6, 2.2, 1.8].forEach((half, i) => b.box('brick', -half, half, i * 0.16, (i + 1) * 0.16, -half, half, { topLayer: 'brick' }));
  const base = 0.48;
  b.box('granite', -1.0, 1.0, base, base + 0.4, -0.85, 0.85); // plinth
  b.box('paleGranite', -0.8, 0.8, base + 0.4, spot.top - 0.25, -0.65, 0.65); // light grey (Look Around, stop 132)
  b.box('granite', -0.9, 0.9, spot.top - 0.25, spot.top, -0.75, 0.75); // band under the statue
  // Bronze relief panels (front and back) and the seal and plaque on the sides
  for (const side of [1, -1]) {
    b.quad('bronze', [-0.55, 1.3, side * 0.66], [0.55, 1.3, side * 0.66], [0.55, 2.3, side * 0.66], [-0.55, 2.3, side * 0.66], [0, 0, side]);
    b.quad('bronze', [side * 0.81, 1.5, -0.3], [side * 0.81, 1.5, 0.3], [side * 0.81, 2.1, 0.3], [side * 0.81, 2.1, -0.3], [side, 0, 0]);
  }
  return { height: spot.top, collision: [squareRing(b, 2.6)] };
}

// Hecuba (USC Village, 2017): a round bronze drum 9 ft tall carrying six
// figures in relief, on a round three-step platform of dark stone.
function buildHecubaBase({ layers, index }) {
  const spot = STATUE_SPOTS.hecuba;
  const b = new Builder(layers, { x: spot.x, z: spot.z, angle: 0 }, index);
  [2.7, 2.3, 1.9].forEach((r, i) => b.cylinder('darkStone', 0, 0, r, i * 0.15, (i + 1) * 0.15, { sides: 24 }));
  b.cylinder('bronzeGreen', 0, 0, 0.92, 0.45, spot.top - 0.12, { sides: 16 });
  b.cylinder('bronze', 0, 0, 1.0, spot.top - 0.12, spot.top, { sides: 16 });
  b.cylinder('bronze', 0, 0, 1.0, 0.45, 0.6, { sides: 16 });
  return { height: spot.top, collision: [circle(0, 0, 2.7, 10).map(([x, z]) => b.toScene(x, z))] };
}

// Neil Armstrong (Epstein Family Plaza, 2013): the bronze stands on a low
// concrete slab in a planting bed. Which way it faces is not confirmed.
function buildArmstrongBase({ layers, index }) {
  const spot = STATUE_SPOTS.armstrong;
  const b = new Builder(layers, { x: spot.x, z: spot.z, angle: spot.facing }, index);
  b.box('granite', -0.8, 0.8, 0, spot.top, -0.8, 0.8);
  b.box('granite', -0.3, 0.3, 0, 0.7, 1.1, 1.25); // plaque stand
  b.quad('bronze', [-0.28, 0.35, 1.26], [0.28, 0.35, 1.26], [0.28, 0.68, 1.26], [-0.28, 0.68, 1.26], [0, 0, 1]);
  return { height: spot.top, collision: [squareRing(b, 0.8)] };
}

// The Trojan Sword (John McKay Center, 2012): a sword plunged into a white
// stone column, in front of a brick and stone arch at the top of the players'
// ramp. The arch stands on the two small piers in USC's footprint for the
// building; the sword's exact spot in front of it is estimated from a photo.
function buildTrojanSword({ layers, index }) {
  const b = new Builder(layers, { x: -220.95, z: -272.49, angle: -0.487 }, index);
  // Arch: brick with pale stone blocks, and a stone band across the top
  const half = 2.6, depth = 0.45;
  const opening = { at: half, y: 0, w: 3.1, h: 3.9, arch: 'round', depth: depth * 2, fill: null, reveal: 'limestone', frame: 0.45, frameLayer: 'limestone' };
  wall(b, 'brick', [-half, depth], [half, depth], 0, 4.4, [opening]);
  wall(b, 'brick', [half, -depth], [-half, -depth], 0, 4.4, [{ ...opening, depth: 0.01, frame: 0.45 }]);
  wall(b, 'brick', [half, depth], [half, -depth], 0, 4.4);
  wall(b, 'brick', [-half, -depth], [-half, depth], 0, 4.4);
  b.box('limestone', -half - 0.1, half + 0.1, 4.4, 5.2, -depth - 0.1, depth + 0.1, { bottom: true });
  for (const [x0, x1] of [[-half - 0.05, -1.5], [1.5, half + 0.05]]) b.box('limestone', x0, x1, 0, 1.7, -depth - 0.05, depth + 0.05); // stone pier bases

  // Column and sword, a few steps in front of the arch
  const z = 3.2;
  b.box('white', -0.45, 0.45, 0, 0.18, z - 0.45, z + 0.45);
  b.cylinder('white', 0, z, 0.4, 0.18, 0.36, { sides: 16, r1: 0.31 });
  b.cylinder('white', 0, z, 0.3, 0.36, 1.05, { sides: 16 });
  b.cylinder('white', 0, z, 0.33, 1.05, 1.12, { sides: 16 });
  b.quad('bronze', [-0.2, 0.62, z + 0.3], [0.2, 0.62, z + 0.3], [0.2, 0.9, z + 0.3], [-0.2, 0.9, z + 0.3], [0, 0, 1]); // plaque
  b.box('steel', -0.035, 0.035, 1.12, 1.22, z - 0.012, z + 0.012); // stub of blade
  b.box('steel', -0.16, 0.16, 1.22, 1.26, z - 0.03, z + 0.03); // cross-guard
  b.cylinder('gold', 0, z, 0.025, 1.26, 1.42, { sides: 8 }); // grip
  b.dome('gold', 0, z, 0.045, 1.42, { sides: 8, rings: 2, squash: 1.3 }); // pommel
  const ring = (x0, x1, z0, z1) => rectangle(x0, x1, z0, z1).map(([x, zz]) => b.toScene(x, zz));
  return { height: 5.2, collision: [ring(-half, -1.55, -depth, depth), ring(1.55, half, -depth, depth), ring(-0.45, 0.45, z - 0.45, z + 0.45)] };
}

// Plain stone plinths for Traveler (Hahn Plaza) and George Tirebiter
// (Trousdale Parkway at Bloom Walk). Their real bases were not seen in any
// reference; sizes follow the source scene's base heights.
const plinth = (key, halfX, halfZ) => ({ layers, index }) => {
  const spot = STATUE_SPOTS[key];
  const b = new Builder(layers, { x: spot.x, z: spot.z, angle: 0 }, index);
  b.box('granite', -halfX - 0.12, halfX + 0.12, 0, 0.14, -halfZ - 0.12, halfZ + 0.12);
  b.box('limestone', -halfX, halfX, 0.14, spot.top, -halfZ, halfZ);
  return { height: spot.top, collision: [rectangle(-halfX - 0.12, halfX + 0.12, -halfZ - 0.12, halfZ + 0.12).map(([x, z]) => b.toScene(x, z))] };
};

export const MONUMENTS = [
  { id: 'landmark/traveler-base', name: 'Traveler (base)', build: plinth('traveler', 1.0, 1.9) },
  { id: 'landmark/tirebiter-base', name: 'George Tirebiter (base)', build: plinth('tirebiter', 0.5, 0.5) },
  { id: 'landmark/tommy-trojan-base', name: 'Tommy Trojan (pedestal)', build: buildTommyBase },
  { id: 'landmark/hecuba-base', name: 'Hecuba (pedestal)', build: buildHecubaBase },
  { id: 'landmark/neil-armstrong-base', name: 'Neil Armstrong statue (base)', build: buildArmstrongBase },
  { id: 'landmark/trojan-sword', name: 'The Trojan Sword', build: buildTrojanSword },
];
