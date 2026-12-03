// Checks drone flight (src/drone/flight.js) and the spawn finder (src/spawn.js)
// without a browser. Drone: speeds and smooth easing, walls stop it at their
// height and it passes over roofs once high enough, it never goes below what is
// under it or above anything overhead or the height limit, never off the map,
// and never through a wall at full speed even at a low frame rate. Spawn
// finder: inside a building, in water, against a wall or a piece of
// furniture, outside the map, snapping to good ground close by. First on a
// small test yard, then on the real campus. Run with: node scripts/check-drone.mjs [--report]
import { createFlight } from '../src/drone/flight.js';
import { createSpawnFinder } from '../src/spawn.js';
import { createWalkSurfaces } from '../src/player/walk-surfaces.js';
import { createCollision } from '../src/controls/collision.js';
import { DRONE, PLAYER, WALK_SPEED, RUN_SPEED } from '../src/config.js';

const reportWanted = process.argv.includes('--report');
const rect = (x0, x1, z0, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
let failed = 0, count = 0;
const report = [];
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); }
}

// The test yard. Yaw 0 looks toward -z. A hall 12 m tall at x -10..10, z -60..-40 (a thin wall in
// front of it at z -30, 0.3 m thick, 6 m tall); a terrace 3 m up at x 30..40; an arch's lintel (a
// solid from 3 to 4 m) over x -40..-30; a bench 0.45 m tall at x 50..52, z 0..0.5; a pool at x 60..70;
// the map's edge at ±300.
const yard = {
  collision: createCollision([
    { id: 'hall', height: 12, rings: [rect(-10, 10, -60, -40)] },
    { id: 'wall', height: 6, rings: [rect(-20, 20, -30.3, -30)] },
    { id: 'lintel', rings: [rect(-40, -30, -5, 5)], y0: 3, y1: 4 },
    { id: 'furniture/bench', height: 0.45, rings: [rect(50, 52, 0, 0.5)] },
  ]),
  surfaces: createWalkSurfaces([{ ring: rect(30, 40, -5, 5), y: 3 }], [], { maxSlope: PLAYER.maxSlope }),
  bounds: { minX: -300, maxX: 300, minZ: -300, maxZ: 300 },
};
const fresh = (x, y, z) => { const f = createFlight(yard); f.place(x, y, z); return f; };
function fly(f, seconds, input, yaw = 0, dt = 1 / 60, each) {
  for (let t = 0; t < seconds; t += dt) { f.step(dt, typeof input === 'function' ? input(t, f) : input, yaw); if (each?.(f, t) === true) return t; }
  return seconds;
}

check('the player walks and runs as before', WALK_SPEED === 3 && RUN_SPEED === 8);

// ---------- speed, easing ----------
{
  const f = fresh(0, 10, 100);
  let time90 = null, last = 0, jump = 0;
  fly(f, 6, { forward: 1 }, 0, 1 / 60, (s, t) => { jump = Math.max(jump, Math.abs(s.speed - last)); last = s.speed; if (time90 === null && s.speed >= DRONE.speed * 0.9) time90 = t; });
  check('it speeds up smoothly to its level speed', Math.abs(f.speed - DRONE.speed) < 0.05 && jump < 0.5, `${f.speed.toFixed(2)} m/s, largest change in a frame ${jump.toFixed(2)}`);
  check('W flies the way the view looks (yaw 0: -z)', f.state.vz < -DRONE.speed * 0.95 && Math.abs(f.state.vx) < 0.01);
  const fast = fresh(0, 10, 200);
  fly(fast, 6, { forward: 1, fast: true }, Math.PI / 2);
  check('Shift: faster, and A/D/W/S follow the view (yaw π/2: -x)', Math.abs(fast.speed - DRONE.fast) < 0.2 && fast.state.vx < 0, `${fast.speed.toFixed(2)}`);
  let stopIn = null, slowIn = null;
  fly(f, 5, {}, 0, 1 / 60, (s, t) => { if (slowIn === null && s.speed < DRONE.speed * 0.1) slowIn = t; if (stopIn === null && s.speed === 0) stopIn = t; });
  check('it slows when the keys are let go, quicker than it sped up, and comes to rest', slowIn !== null && slowIn < time90 && stopIn !== null && stopIn < 3, `90% of speed gone in ${slowIn?.toFixed(2)} s (sped up in ${time90?.toFixed(2)} s), still after ${stopIn?.toFixed(2)} s`);
  report.push(`level speed ${DRONE.speed} m/s (90% in ${time90.toFixed(2)} s), Shift ${DRONE.fast} m/s; slows to 10% in ${slowIn.toFixed(2)} s, still after ${stopIn.toFixed(2)} s`);
  const up = fresh(0, 10, 300 - 50);
  fly(up, 3, { up: 1 });
  check('E climbs', up.state.y > 18 && up.state.vy > DRONE.climb * 0.9, `${up.state.y.toFixed(1)}`);
  fly(up, 6, { up: -1 });
  check('Q descends, and it stops just above the ground', Math.abs(up.state.y - (DRONE.half + DRONE.clearance)) < 0.01 && up.altitude >= DRONE.clearance - 1e-6, `${up.state.y.toFixed(2)}`);
}

// ---------- walls, roofs, overhangs ----------
for (const [label, dt] of [['60 fps', 1 / 60], ['20 fps', 1 / 20], ['10 fps', 1 / 10]]) {
  // Low: the wall at z -30 stops it (flying -z at full speed)
  const low = fresh(0, 3, 0);
  let crossed = false;
  fly(low, 8, { forward: 1, fast: true }, 0, dt, (s) => { if (s.state.z < -30.3 + DRONE.radius - 0.05) crossed = true; });
  check(`${label}: a wall stops it at full speed at its own height`, !crossed && low.state.z > -30 + DRONE.radius - 0.1 && low.state.z < -29, `z ${low.state.z.toFixed(2)}`);
  // Higher than the wall but lower than the hall: over the wall, stopped by the hall
  const mid = fresh(0, 8, 0);
  let inside = false;
  fly(mid, 8, { forward: 1, fast: true }, 0, dt, (s) => { if (s.state.z < -40 && s.state.z > -60) inside = true; });
  check(`${label}: over the 6 m wall at 8 m, stopped by the 12 m hall`, !inside && mid.state.z > -40 && mid.state.z < -39, `z ${mid.state.z.toFixed(2)}`);
  // High: over everything
  const high = fresh(0, 14, 0);
  fly(high, 6, { forward: 1, fast: true }, 0, dt);
  check(`${label}: at 14 m it flies over the hall`, high.state.z < -70 && high.state.y > 13.9, `z ${high.state.z.toFixed(1)}`);
}
{
  // Sinking onto the roof: the hall's top holds it up
  const roof = fresh(0, 20, -50);
  fly(roof, 10, { up: -1 });
  check('it settles on a roof, not into it', Math.abs(roof.state.y - (12 + DRONE.half + DRONE.clearance)) < 0.05, `${roof.state.y.toFixed(2)}`);
  // The terrace (a raised surface): onto it from above; its side stops a low drone
  const terrace = fresh(35, 10, 0);
  fly(terrace, 6, { up: -1 });
  check('it settles on a terrace', Math.abs(terrace.state.y - (3 + DRONE.half + DRONE.clearance)) < 0.05, `${terrace.state.y.toFixed(2)}`);
  const side = fresh(20, 1, 0);
  fly(side, 4, { right: 1 });
  check("a raised terrace's side stops a low drone", side.state.x < 30, `x ${side.state.x.toFixed(2)}`);
  // Under the lintel: E cannot lift it through (3 m), and flying through under it works
  const under = fresh(-35, 1.5, 20);
  fly(under, 4, { forward: 1 });
  check('it flies under an arch', under.state.z < -10, `z ${under.state.z.toFixed(1)}`);
  const lift = fresh(-35, 1.5, 0);
  fly(lift, 4, { up: 1 });
  check('it cannot climb through what is overhead', lift.state.y <= 3 - DRONE.half + 1e-6 && lift.state.y > 2.5, `${lift.state.y.toFixed(2)}`);
  // The height limit
  const top = fresh(150, 100, 150);
  fly(top, 12, { up: 1, fast: true });
  check(`never above ${DRONE.ceiling} m`, Math.abs(top.state.y - DRONE.ceiling) < 1e-6, `${top.state.y.toFixed(2)}`);
  // The map's edge, at full speed, at 20 fps
  for (const [yaw, axis, edge] of [[0, 'z', -300], [Math.PI, 'z', 300], [Math.PI / 2, 'x', -300], [-Math.PI / 2, 'x', 300]]) {
    const e = fresh(0, 30, 0);
    fly(e, 20, { forward: 1, fast: true }, yaw, 1 / 20);
    check(`never off the map (${axis} ${edge})`, Math.abs(e.state[axis]) <= 300 - DRONE.radius - 1 + 1e-6 && Math.abs(e.state[axis]) > 290, `${e.state[axis].toFixed(2)}`);
  }
  // A lumpy frame: one 0.25 s frame at full speed against the wall
  const lump = fresh(0, 3, -27);
  lump.state.vz = -DRONE.fast;
  lump.step(0.25, { forward: 1, fast: true }, 0);
  check('a long frame at full speed does not pass through a wall', lump.state.z > -30, `z ${lump.state.z.toFixed(2)}`);
  // People: pushed round, not through
  const crowd = { ...yard, people: (x, z, lo, hi, r) => { const dx = x - 0, dz = z - 150, d = Math.hypot(dx, dz); if (d >= r + 0.3 || hi < 0 || lo > 1.85) return null; return { x: (dx / (d || 1)) * (r + 0.3), z: 150 + (dz / (d || 1)) * (r + 0.3) }; } };
  const p = createFlight(crowd); p.place(0.05, 1, 160);
  let through = false;
  for (let t = 0; t < 4; t += 1 / 60) { p.step(1 / 60, { forward: 1 }, 0); if (Math.hypot(p.state.x, p.state.z - 150) < 0.69) through = true; }
  check('flying low, a person stops it (never through them)', !through, `${p.state.x.toFixed(2)}, ${p.state.z.toFixed(2)}`);
  const high = createFlight(crowd); high.place(0.05, 2.5, 160);
  fly(high, 3, { forward: 1 });
  check('flying above head height, it passes over', high.state.z < 145);
}

// ---------- the spawn finder, on the yard ----------
{
  const water = [rect(60, 70, -5, 5)];
  const finder = createSpawnFinder(yard, { water, nameOf: (id) => (id === 'hall' ? 'Test Hall' : null) });
  const open = finder.find(0, 100);
  check('open ground: accepted where clicked', open.ok && !open.snapped && open.x === 0 && open.z === 100);
  const hall = finder.find(0, -50);
  check('inside a building: refused, with its name', !hall.ok && hall.why === 'building' && /Test Hall/.test(hall.message), JSON.stringify(hall));
  const edge = finder.find(0, -39);
  check('just outside a building: accepted, on the ground', edge.ok && edge.y === 0 && edge.z > -40 + PLAYER.radius - 0.01, JSON.stringify(edge));
  const nearWall = finder.find(5, -40.2);
  check('a click just inside a wall snaps out to the ground beside it', nearWall.ok && nearWall.snapped && nearWall.moved <= 3 && !yard.collision.buildingAt(nearWall.x, nearWall.z, 0), JSON.stringify(nearWall));
  const pool = finder.find(65, 0);
  check('in the middle of water: refused', !pool.ok && pool.why === 'water', JSON.stringify(pool));
  const poolEdge = finder.find(61, 0);
  check('at the edge of water: snapped to dry ground', poolEdge.ok && poolEdge.snapped && !finder.inWater(poolEdge.x, poolEdge.z));
  const bench = finder.find(51, 0.25);
  check('on a bench: moved beside it', bench.ok && bench.snapped && bench.y === 0, JSON.stringify(bench));
  const out = finder.find(320, 0);
  check('outside the map: refused, no snapping', !out.ok && out.why === 'outside');
  const edgeIn = finder.find(298.5, 0);
  check('right at the edge: refused (kept off the edge)', !edgeIn.ok && edgeIn.why === 'outside');
  const terrace = finder.find(35, 0, { from: 3.3 });
  check('from above a terrace: put on the terrace', terrace.ok && Math.abs(terrace.y - 3) < 0.01, JSON.stringify(terrace));
  const wallLine = finder.find(0, -30.15);
  check('on a wall: moved off it', wallLine.ok && wallLine.snapped && (wallLine.z > -30 + PLAYER.radius - 0.02 || wallLine.z < -30.3 - PLAYER.radius + 0.02), JSON.stringify(wallLine));
}

// ---------- the real campus ----------
const { loadWorld } = await import('./nav/world.mjs');
const world = await loadWorld();
const { BOUNDS, project } = await import('../src/projection.js');
const { START } = await import('../src/config.js');
const { readFileSync } = await import('node:fs');
const campus = { ...world, bounds: BOUNDS };
{
  const waterFile = JSON.parse(readFileSync(new URL('../public/data/water.geojson', import.meta.url)));
  const water = waterFile.features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((p) => p[0]) : [])).map((ring) => ring.map(([lon, lat]) => project(lon, lat)));
  const finder = createSpawnFinder(campus, { water });
  const start = finder.find(START.x, START.z);
  check('on campus: the usual starting spot is good ground', start.ok && Math.hypot(start.x - START.x, start.z - START.z) < 3, JSON.stringify(start));
  // Every building's middle is refused (or, a courtyard, put on open ground inside it); a grid of spots: never accepted inside a building or in water
  let accepted = 0, bad = 0, refused = 0, snapped = 0;
  const why = {};
  for (let x = BOUNDS.minX + 10; x < BOUNDS.maxX - 10; x += 23) {
    for (let z = BOUNDS.minZ + 10; z < BOUNDS.maxZ - 10; z += 23) {
      const spot = finder.find(x, z);
      if (!spot.ok) { refused++; why[spot.why] = (why[spot.why] ?? 0) + 1; continue; }
      accepted++;
      if (spot.snapped) snapped++;
      if (campus.collision.buildingAt(spot.x, spot.z, spot.y, PLAYER.height) || finder.inWater(spot.x, spot.z) || Math.hypot(spot.x - x, spot.z - z) > 3 + 1e-6) bad++;
    }
  }
  check('on campus: no start is ever inside a building, in water, or more than 3 m from the click', bad === 0 && accepted > 1000, `${accepted} accepted, ${bad} bad`);
  check('on campus: clicks on buildings are refused', (why.building ?? 0) > 200, JSON.stringify(why));
  report.push(`campus grid (23 m): ${accepted} accepted (${snapped} snapped), ${refused} refused ${JSON.stringify(why)}`);
  // A drone flying across campus at full speed, low (5 m) and at 20 fps: never inside a building
  let inside = 0, steps = 0;
  const f = createFlight(campus); f.place(START.x, 5, START.z);
  for (let t = 0; t < 120; t += 1 / 20) {
    const yaw = Math.floor(t / 6) * 2.1;
    f.step(1 / 20, { forward: 1, fast: true }, yaw);
    steps++;
    const s = f.state;
    if (campus.collision.buildingAt(s.x, s.z, s.y - DRONE.half + 0.02, DRONE.half * 2 - 0.04)) inside++;
  }
  check('on campus: two minutes of low, fast flight at 20 fps, never inside a building', inside === 0, `${inside} of ${steps} frames`);
  report.push(`low flight: ${steps} frames at 20 fps, ${inside} inside a building`);
}

if (reportWanted) for (const line of report) console.log(line);
console.log(failed ? `${failed} of ${count} drone and spawn checks FAILED` : `All ${count} drone and spawn checks passed`);
process.exit(failed ? 1 : 0);
