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
import { createMover } from '../src/player/mover.js';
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
  check('just past the edge margin: moved inward (3 m from the edge), within 3 m of the click', edgeIn.ok && edgeIn.x <= 297 && Math.hypot(edgeIn.x - 298.5, edgeIn.z) <= 3, JSON.stringify(edgeIn));
  const wayOut = finder.find(304, 0);
  check('beyond reach of the edge: refused as outside', !wayOut.ok && wayOut.why === 'outside');
  const terrace = finder.find(35, 0, { from: 3.3 });
  check('from above a terrace: put on the terrace', terrace.ok && Math.abs(terrace.y - 3) < 0.01, JSON.stringify(terrace));
  const wallLine = finder.find(0, -30.15);
  check('on a wall: moved off it', wallLine.ok && wallLine.snapped && (wallLine.z > -30 + PLAYER.radius - 0.02 || wallLine.z < -30.3 - PLAYER.radius + 0.02), JSON.stringify(wallLine));
}


// ---------- landing: drone back to a walker (spawn.js landing), on the yard ----------
{
  const water = [rect(60, 70, -5, 5)];
  const someone = { x: 120, z: 120 };
  const finder = createSpawnFinder(yard, { water, nameOf: (id) => (id === 'hall' ? 'Test Hall' : null), people: (x, z) => Math.hypot(x - someone.x, z - someone.z) < 0.65 });
  const under = (y) => y - DRONE.half; // the drone's underside for a middle at y
  const ok = (spot, x, z, reach = 3) => spot.ok && Math.hypot(spot.x - x, spot.z - z) <= reach + 1e-6;
  // Valid for a walker: standing there, not pushed, not inside anything, head room, supported (does not fall or sink)
  function standsThere(spot) {
    const m = createMover(yard); m.teleport(spot.x, spot.z, spot.y + 0.05);
    const y0 = m.state.y;
    for (let i = 0; i < 30; i++) m.step(1 / 60, { x: 0, z: 0, speed: 0 });
    const s = m.state;
    return Math.hypot(s.x - spot.x, s.z - spot.z) < 0.02 && Math.abs(s.y - spot.y) < 0.01 && Math.abs(y0 - spot.y) < 0.01 && s.vx === 0 && s.vz === 0 && s.grounded &&
      !yard.collision.buildingAt(s.x, s.z, s.y, PLAYER.height) && (yard.surfaces.ceilingAbove(s.x, s.z, s.y + 0.05) ?? Infinity) >= s.y + PLAYER.height;
  }
  const low = finder.landing(0, 100, { underside: under(0.55) });
  check('landing just above open ground: right below, standing', ok(low, 0, 100, 0.001) && low.y === 0 && standsThere(low), JSON.stringify(low));
  const high = finder.landing(0, 100, { underside: under(110) });
  check('landing from 110 m: straight below, standing', ok(high, 0, 100, 0.001) && high.y === 0 && standsThere(high), JSON.stringify(high));
  const roof = finder.landing(0, -50, { underside: under(12.4) });
  check('resting on the middle of a roof: refused, naming the building', !roof.ok && roof.why === 'building' && /Test Hall/.test(roof.message), JSON.stringify(roof));
  const roofEdge = finder.landing(9, -50, { underside: under(12.4) });
  check('near the edge of a roof: down beside the building, within 3 m', ok(roofEdge, 9, -50) && roofEdge.x > 10 && roofEdge.y === 0 && standsThere(roofEdge), JSON.stringify(roofEdge));
  const lintel = finder.landing(-35, 0, { underside: under(6) });
  check('above an arch (something between the drone and the ground): refused, covered', !lintel.ok && lintel.why === 'covered', JSON.stringify(lintel));
  const lintelEdge = finder.landing(-31, 0, { underside: under(6) });
  check('above the edge of an arch: beside it in the open, within 3 m', ok(lintelEdge, -31, 0) && lintelEdge.x > -30 && standsThere(lintelEdge), JSON.stringify(lintelEdge));
  const beneath = finder.landing(-35, 0, { underside: under(1.5) });
  check('under the arch itself: straight down (nothing between)', ok(beneath, -35, 0, 0.001) && standsThere(beneath), JSON.stringify(beneath));
  const terrace = finder.landing(35, 0, { underside: under(5) });
  check('above a terrace: onto the terrace', ok(terrace, 35, 0, 0.001) && Math.abs(terrace.y - 3) < 0.01 && standsThere(terrace), JSON.stringify(terrace));
  const terraceSide = finder.landing(29.7, 0, { underside: under(1.2) });
  check("low beside a terrace's side: on the ground, not up on the terrace", terraceSide.ok && terraceSide.y === 0 && standsThere(terraceSide), JSON.stringify(terraceSide));
  const bench = finder.landing(51, 0.25, { underside: under(2) });
  check('above a bench: beside it, within 3 m', ok(bench, 51, 0.25) && bench.snapped && bench.y === 0 && standsThere(bench), JSON.stringify(bench));
  const pool = finder.landing(65, 0, { underside: under(4) });
  check('above the middle of water: refused, water', !pool.ok && pool.why === 'water');
  const poolEdge = finder.landing(60.8, 0, { underside: under(4) });
  check('above the edge of water: onto dry ground', ok(poolEdge, 60.8, 0) && !finder.inWater(poolEdge.x, poolEdge.z) && standsThere(poolEdge), JSON.stringify(poolEdge));
  const edge = finder.landing(298.6, 0, { underside: under(20) });
  check('at the edge of the map (where the drone stops): moved inward, within 3 m', ok(edge, 298.6, 0) && edge.x <= 297 && standsThere(edge), JSON.stringify(edge));
  const corner = finder.landing(298.6, -298.6, { underside: under(20) });
  check('in a corner of the map: moved inward, within 3 m', ok(corner, 298.6, -298.6) && standsThere(corner), JSON.stringify(corner));
  const person = finder.landing(someone.x, someone.z, { underside: under(3) });
  check('someone standing below: beside them, not on them', ok(person, someone.x, someone.z) && Math.hypot(person.x - someone.x, person.z - someone.z) >= 0.65, JSON.stringify(person));
  const wallTop = finder.landing(0, -30.15, { underside: under(6.4) });
  check('resting on top of a wall: down beside it, standing', ok(wallTop, 0, -30.15) && wallTop.y === 0 && standsThere(wallTop), JSON.stringify(wallTop));
  // Every accepted landing over a sweep of the yard is valid, at three heights
  let accepted = 0, bad = [];
  for (let x = -60; x <= 80; x += 1.7) for (let z = -70; z <= 20; z += 1.9) for (const y of [0.5, 7, 40]) {
    const floor = createFlight(yard).floorAt(x, z, y);
    const middle = Math.max(y, floor + DRONE.half + DRONE.clearance);
    const spot = finder.landing(x, z, { underside: under(middle) });
    if (!spot.ok) continue;
    accepted++;
    if (!ok(spot, x, z) || spot.y > under(middle) + 0.2 || !standsThere(spot)) bad.push([x, z, y, spot.x.toFixed(2), spot.z.toFixed(2), spot.y]);
  }
  check('every landing over a sweep of the yard (3 heights) stands on good ground within 3 m, below the drone', bad.length === 0 && accepted > 1000, `${accepted} accepted; bad: ${JSON.stringify(bad.slice(0, 4))}`);
  report.push(`yard landing sweep: ${accepted} accepted, ${bad.length} bad`);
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

  // Landing over the whole campus: drone middles on a 17 m grid at three heights (resting low, 12 m, 70 m)
  {
    const someMover = createMover(campus);
    let tried = 0, landed = 0, refused = {}, bad = [], far = 0;
    for (let x = BOUNDS.minX + 2; x < BOUNDS.maxX - 1; x += 17) {
      for (let z = BOUNDS.minZ + 2; z < BOUNDS.maxZ - 1; z += 17) {
        for (const want of [0.4, 12, 70]) {
          const flight = createFlight(campus);
          flight.place(x, want, z);
          const s = flight.state;
          tried++;
          const spot = finder.landing(s.x, s.z, { underside: s.y - DRONE.half });
          if (!spot.ok) { refused[spot.why] = (refused[spot.why] ?? 0) + 1; continue; }
          landed++;
          const away = Math.hypot(spot.x - s.x, spot.z - s.z);
          if (away > 3 + 1e-6) far++;
          someMover.teleport(spot.x, spot.z, spot.y + 0.05);
          for (let i = 0; i < 20; i++) someMover.step(1 / 60, { x: 0, z: 0, speed: 0 });
          const m = someMover.state;
          const head = campus.surfaces.ceilingAbove(m.x, m.z, m.y + 0.05) ?? Infinity;
          const wrong = Math.hypot(m.x - spot.x, m.z - spot.z) > 0.02 || Math.abs(m.y - spot.y) > 0.01 || !m.grounded || campus.collision.buildingAt(m.x, m.z, m.y, PLAYER.height) ||
            head < m.y + PLAYER.height || finder.inWater(m.x, m.z) || spot.y > s.y - DRONE.half + 0.2 ||
            (campus.surfaces.ceilingAbove(spot.x, spot.z, spot.y + 0.05) ?? Infinity) < s.y - DRONE.half;
          if (wrong) bad.push([Math.round(x), Math.round(z), want, +spot.x.toFixed(2), +spot.z.toFixed(2), +spot.y.toFixed(2)]);
        }
      }
    }
    check('on campus: every landing (17 m grid, 3 heights) stands on good ground, with head room, below the drone, within 3 m', bad.length === 0 && far === 0 && landed > 3000, `${landed} of ${tried}; bad ${JSON.stringify(bad.slice(0, 5))}; far ${far}`);
    check('on campus: landings are refused over buildings and covered places, and say why', (refused.building ?? 0) > 300 && Object.keys(refused).every((w) => ['building', 'covered', 'water', 'blocked', 'outside'].includes(w)), JSON.stringify(refused));
    report.push(`campus landing grid: ${landed} landed of ${tried}, refused ${JSON.stringify(refused)}`);
  }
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
