// The pergola walk between the Student Union and Sample Hall: a covered
// path of brick piers with concrete caps, grey beams along each side and
// arched grey ribs across, under wisteria, opening west onto the Tutor Campus
// Center plaza. Along its south side, between the piers, runs a brick wall set
// with square donor tiles; low concrete planters line the north side.
// From the Look Around panorama taken under it (stop 6) and the LiDAR, which
// puts the vine-covered crown at 3.7-4.0 m over a band about 17 m long; stop
// 270, further east on the same line, sees its east end 12-15 m away. It runs
// along the mapped footpath at bearing 118,
// parallel to the Union's wall (that panorama's own compass is about 18° off
// here, so its vanishing points are not used for the line).
import { Builder, rectangle } from './kit.js';

const PLACE = { x: -51.4, z: 57.1, angle: (-28.6 * Math.PI) / 180 }; // local x runs east-south-east along the walk (bearing 118.6), local z across it, toward Sample Hall
const WALK = { x0: -3.5, x1: 14, z0: -1.6, z1: 3.4 }; // pier centre lines
const PIER = { half: 0.3, top: 2.55, cap: 0.18 };
const BEAM = { depth: 0.38, width: 0.22 }; // along each side, on the piers
const RIB = { every: 0.85, width: 0.12, depth: 0.16, crown: 3.95 };
const WALL = { x1: 6, height: 1.75 }; // the donor wall, west part of the south side
const PLANTER = 0.65;

function buildPergola({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  const { x0, x1, z0, z1 } = WALK;
  const bays = Math.round((x1 - x0) / 2.9);
  const piers = [];
  for (let i = 0; i <= bays; i++) {
    const x = x0 + ((x1 - x0) * i) / bays;
    for (const z of [z0, z1]) {
      const h = PIER.half;
      b.box('redStone', x - h, x + h, 0, PIER.top, z - h, z + h);
      b.box('castStone', x - h - 0.05, x + h + 0.05, PIER.top, PIER.top + PIER.cap, z - h - 0.05, z + h + 0.05);
      piers.push(rectangle(x - h, x + h, z - h, z + h).map(([px, pz]) => b.toScene(px, pz)));
    }
    if (i < bays) {
      const xa = x + PIER.half, xb = x0 + ((x1 - x0) * (i + 1)) / bays - PIER.half;
      // the donor wall on the south side, a planter on the north
      if (xb <= WALL.x1 + 0.5) b.box('redStone', xa, xb, 0, WALL.height, z1 - 0.18, z1 + 0.18);
      b.box('castStone', xa, xb, 0, PLANTER, z0 - 1.3, z0 - 0.2);
    }
  }
  // Beams along each side, on the pier caps
  const y = PIER.top + PIER.cap;
  for (const z of [z0, z1]) b.box('granite', x0 - 0.5, x1 + 0.5, y, y + BEAM.depth, z - BEAM.width / 2, z + BEAM.width / 2, { bottom: true });
  // Arched ribs across, every so often: a few straight pieces each
  const top = y + BEAM.depth, mid = (z0 + z1) / 2, half = (z1 - z0) / 2 + 0.3;
  const steps = 6;
  for (let x = x0 - 0.3; x <= x1 + 0.3; x += RIB.every) {
    for (let k = 0; k < steps; k++) {
      const t0 = -1 + (2 * k) / steps, t1 = -1 + (2 * (k + 1)) / steps;
      const ya = top + (RIB.crown - top) * (1 - t0 * t0), yb = top + (RIB.crown - top) * (1 - t1 * t1);
      const za = mid + t0 * half, zb = mid + t1 * half;
      const w = RIB.width / 2, d = RIB.depth;
      b.quad('granite', [x - w, ya, za], [x + w, ya, za], [x + w, yb, zb], [x - w, yb, zb], [0, -1, 0]); // underside
      b.quad('granite', [x - w, ya + d, za], [x + w, ya + d, za], [x + w, yb + d, zb], [x - w, yb + d, zb], [0, 1, 0]); // top
      for (const side of [-1, 1]) b.quad('granite', [x + side * w, ya, za], [x + side * w, yb, zb], [x + side * w, yb + d, zb], [x + side * w, ya + d, za], [side, 0, 0]);
    }
  }
  // Wisteria over the ribs: a loose green cover over the middle of the walk
  for (let x = x0; x < x1; x += 2.6) {
    for (let k = 0; k < steps; k++) {
      if ((Math.floor(x * 7) + k) % 3 !== 0) continue; // gaps where the sky shows through
      const t0 = -1 + (2 * k) / steps, t1 = -1 + (2 * (k + 1)) / steps;
      const ya = top + (RIB.crown - top) * (1 - t0 * t0) + RIB.depth + 0.05, yb = top + (RIB.crown - top) * (1 - t1 * t1) + RIB.depth + 0.05;
      const za = mid + t0 * half, zb = mid + t1 * half;
      b.quad('hedge', [x, ya, za], [x + 2.2, ya, za], [x + 2.2, yb, zb], [x, yb, zb], [0, 1, 0]);
      b.quad('hedge', [x, ya - 0.02, za], [x, yb - 0.02, zb], [x + 2.2, yb - 0.02, zb], [x + 2.2, ya - 0.02, za], [0, -1, 0]);
    }
  }
  const scene = (ring) => ring.map(([px, pz]) => b.toScene(px, pz));
  return {
    height: RIB.crown,
    // the piers, the donor wall and the planters block walking; the walk itself is open
    collision: [...piers, scene(rectangle(x0, Math.min(x1, WALL.x1 + 0.5), z1 - 0.2, z1 + 0.2)), scene(rectangle(x0, x1, z0 - 1.3, z0 - 0.2))],
    collisionHeight: WALL.height,
    roofs: [{ height: y, ring: scene(rectangle(x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5)) }],
  };
}

export const PERGOLA_SITES = [{ id: 'landmark/union-pergola', name: 'Student Union pergola walk', build: buildPergola }];
