// Checks every real staircase and raised area a character can use, against
// the game's own collision and walkable surfaces, with the game's own mover.
// Run with: node scripts/check-stairs.mjs   (part of npm run check)
import { loadWorld, readData } from './nav/world.mjs';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

const world = await loadWorld();
const { createMover } = await import('../src/player/mover.js');
const { createNavigation } = await import('../src/nav/navigation.js');
const { WALK_SPEED, RUN_SPEED, PLAYER } = await import('../src/config.js');
const nav = await readData('nav.json');

// Each landmark's own meters -> scene meters (the same numbers its file uses)
const place = (px, pz, a) => (x, z) => [px + x * Math.cos(a) + z * Math.sin(a), pz - x * Math.sin(a) + z * Math.cos(a)];
const TUTOR = place(-73.58, 32.69, 1.0857), GRID = place(0, 0, 1.0814), ALUMNI = place(240.05, 120.11, 1.0814), DOHENY = place(125.84, 27.34, -2.0563);

// Walks the mover through the points at 60 frames a second and reports what happened
function walk(points, { speed = WALK_SPEED, from = null } = {}) {
  const mover = createMover(world), s = mover.state;
  mover.teleport(...points[0]);
  if (from !== null) s.y = from;
  const out = { arrived: true, startY: s.y, highest: s.y, lowest: s.y, airborne: 0, biggestStep: 0, heights: [s.y] };
  for (let i = 1; i < points.length && out.arrived; i++) {
    const [tx, tz] = points[i];
    let best = Infinity, since = 0;
    for (let frame = 0; ; frame++) {
      const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz);
      if (d < 0.25) break;
      if (d < best - 0.01) { best = d; since = 0; } else if (++since > 90) { out.arrived = false; out.stoppedAt = [s.x, s.z]; break; }
      const before = s.y;
      mover.step(1 / 60, { x: dx, z: dz, speed });
      if (!s.grounded) out.airborne++;
      out.biggestStep = Math.max(out.biggestStep, Math.abs(s.y - before));
      out.highest = Math.max(out.highest, s.y); out.lowest = Math.min(out.lowest, s.y);
    }
    out.heights.push(Math.round(s.y * 100) / 100);
  }
  out.endY = s.y; out.end = [s.x, s.z];
  return out;
}
const near = (a, b, tolerance = 0.02) => Math.abs(a - b) <= tolerance;
// A way up: walked both ways at a walk and at a sprint, feet down throughout, no sudden change of height
function stair(name, points, top) {
  for (const [pace, speed] of [['walking', WALK_SPEED], ['sprinting', RUN_SPEED]]) {
    const up = walk(points, { speed }), down = walk([...points].reverse(), { speed });
    check(`${name}: climbed ${pace}`, up.arrived && near(up.startY, 0) && near(up.endY, top), JSON.stringify(up.heights));
    check(`${name}: descended ${pace}`, down.arrived && near(down.startY, top) && near(down.endY, 0), JSON.stringify(down.heights));
    check(`${name}: feet stay on the steps ${pace} (no jump needed, no fall)`, up.airborne === 0 && down.airborne === 0, `${up.airborne} and ${down.airborne} frames in the air`);
    // The camera follows the body, so the body's height must change smoothly
    check(`${name}: height changes smoothly ${pace}`, up.biggestStep <= 0.12 && down.biggestStep <= 0.12, `${up.biggestStep.toFixed(3)} and ${down.biggestStep.toFixed(3)} m in one frame`);
    check(`${name}: never above the top or below the ground`, up.highest <= top + 0.01 && down.lowest >= -0.001);
  }
}
// A way that must stay shut: the walker does not get there (and does not drop to another level trying)
function shut(name, points, from = null) {
  const r = walk(points, { from });
  check(`${name}: blocked`, !r.arrived && r.airborne === 0, r.arrived ? `walked to ${r.end.map((v) => v.toFixed(1))} at height ${r.endY.toFixed(2)}` : `${r.airborne} frames in the air`);
}
const heightAt = (p) => world.surfaces.heightAt(p[0], p[1]);

// ---------- Tutor Campus Center: grand stair, landing, terrace, arcade ----------
{
  const line = -3.6; // the middle of the stair's width
  stair('Tutor grand stair', [TUTOR(-5, line), TUTOR(0, line), TUTOR(6.3, line), TUTOR(12.6, line), TUTOR(20, line)], 4.2);
  check('Tutor stair: the landing is level and halfway up', near(heightAt(TUTOR(5.6, line)), 2.1) && near(heightAt(TUTOR(6.9, line)), 2.1));
  check('Tutor stair: the flights rise steadily', [1, 2, 3, 4, 5].every((x) => heightAt(TUTOR(x, line)) > heightAt(TUTOR(x - 1, line))) && [8, 9, 10, 11, 12].every((x) => heightAt(TUTOR(x, line)) > heightAt(TUTOR(x - 0.9, line))));
  check('Tutor stair: level across its width', [-5.3, -4.5, -2.5, -1.9].every((z) => near(heightAt(TUTOR(3, z)), heightAt(TUTOR(3, line)))));
  check('Tutor terrace and arcade are one level', near(heightAt(TUTOR(20, line)), 4.2) && near(heightAt(TUTOR(20, -7.8)), 4.2) && near(heightAt(TUTOR(-10, -7.8)), 4.2));
  const up = walk([TUTOR(20, line), TUTOR(25.2, line), TUTOR(25.2, -7.8), TUTOR(-12, -7.8)]);
  check('from the terrace through an arch and along the arcade', up.arrived && near(up.lowest, 4.2) && near(up.highest, 4.2) && up.airborne === 0, JSON.stringify(up.heights));
  shut('through the stair wall from the plaza', [TUTOR(3, 2), TUTOR(3, line)]);
  shut('onto the landing from the plaza side', [TUTOR(6.3, 2), TUTOR(6.3, line)]);
  shut('off the terrace over its wall', [TUTOR(20, line), TUTOR(20, 3)]);
  shut('off the north end of the terrace', [TUTOR(26, line), TUTOR(31, line)]);
  shut('from the arcade out of a railed arch above the plaza', [TUTOR(-5, -7.8), TUTOR(-5, -2)]);
  shut('from the arcade out of the railed arch over the stair', [TUTOR(9, -7.8), TUTOR(9, line)]);
  shut('between the terrace and the arcade through a pier', [TUTOR(19.05, line), TUTOR(19.05, -7.8)]);
  shut('from the ground into the building under the arcade', [TUTOR(-5, -2), TUTOR(-5, -8)]);
  shut('from the fountain side into the space under the terrace', [TUTOR(19.1, 3), TUTOR(19.1, -3)]);
  shut('past the far end of the arcade', [TUTOR(-10, -7.8), TUTOR(-18, -7.8)]);
  check('the arcade has its ceiling overhead, with room to jump', near(world.surfaces.ceilingAbove(...TUTOR(10, -7.8), 4.2 + PLAYER.height), 9.8) && 9.8 - 4.2 > PLAYER.height + PLAYER.jumpHeight);
  check('the terrace is open to the sky', world.surfaces.ceilingAbove(...TUTOR(20, line), 6) === Infinity);
  check('the seating steps by the Student Union stay solid (seating, not a stair)', world.collision.buildingAt(...TUTOR(5, 21.5)) === 'usc/TCC' && heightAt(TUTOR(5, 21.5)) === 0);
  check('the passage under the bridge to Sample Hall is still open ground', !world.collision.isInsideBuilding(...TUTOR(-24.6, -3)) && heightAt(TUTOR(-24.6, -3)) === 0);
}

// ---------- Dauterive Hall: the two courtyard stairs and the deck ----------
{
  for (const [side, z] of [['west', 219.4], ['east', 228.6]]) {
    stair(`Dauterive ${side} stair`, [GRID(-66, z), GRID(-68.6, z), GRID(-77.4, z), GRID(-77.4, 224)], 5);
    shut(`Dauterive ${side} stair: through its outer wall`, [GRID(-73, z), GRID(-73, z + (side === 'west' ? -4 : 4))], heightAt(GRID(-73, z)));
    shut(`Dauterive ${side} stair: from halfway up onto the deck (a 2 m ledge)`, [GRID(-73, z), GRID(-73, 224)], heightAt(GRID(-73, z)));
  }
  const across = walk([GRID(-66, 219.4), GRID(-77.4, 219.4), GRID(-77.4, 228.6), GRID(-66, 228.6)]);
  check('up one Dauterive stair, across the deck, down the other', across.arrived && near(across.highest, 5) && near(across.endY, 0) && across.airborne === 0, JSON.stringify(across.heights));
  shut('off the front of the deck (rail)', [GRID(-74, 224), GRID(-66, 224)]);
  shut('from the courtyard into the entrance block', [GRID(-66, 224), GRID(-74, 224)]);
  shut('through the back of the courtyard into the building', [GRID(-77.4, 224), GRID(-82, 224)]);
  check('the courtyard floor in front of the entrance is open ground', !world.collision.isInsideBuilding(...GRID(-69.4, 224)) && heightAt(GRID(-69.4, 224)) === 0);
  check('the rest of Dauterive Hall still blocks', world.collision.buildingAt(...GRID(-90, 224)) === 'usc/VPD' && world.collision.buildingAt(...GRID(-74, 215)) === 'usc/VPD');
}

// ---------- Dauterive's east arcade: a covered walk, not a solid block ----------
{
  const along = walk([[166.5, 219.5], [170.22, 212.91], [180, 196], [186.5, 185.6]]);
  check('into the arcade by its south arch and along the walk', along.arrived && along.highest === 0, JSON.stringify(along.stoppedAt ?? ''));
  shut('through the arcade wall between two arches', [GRID(-95.8, 256), GRID(-95.8, 250)]);
  const overhead = world.surfaces.ceilingAbove(180, 196, PLAYER.height);
  check('the arcade roof is overhead, with room to stand and jump', overhead > PLAYER.height + PLAYER.jumpHeight && overhead < 6, `${overhead}`);
}

// ---------- Alumni House: the brick steps ----------
{
  stair('Alumni House steps', [ALUMNI(-9, -0.8), ALUMNI(-7.5, -0.8), ALUMNI(-5.35, -0.8)], 0.9);
  shut('from the doorstep into the house', [ALUMNI(-5.35, -0.8), ALUMNI(-3, -0.8)]);
  shut('onto the doorstep from the side (a 0.9 m ledge)', [ALUMNI(-5.3, -5), ALUMNI(-5.3, -0.8)]);
}

// ---------- Doheny Library: unchanged ----------
{
  stair('Doheny entrance steps', [DOHENY(0, 3), DOHENY(0, 0.5), DOHENY(0, -4.5), DOHENY(0, -9)], 1.8);
  shut('Doheny terrace: through its front wall', [DOHENY(-10, 0), DOHENY(-10, -8)]);
  const off = walk([DOHENY(3, -8), DOHENY(6, -8)]);
  check('Doheny terrace is level', off.arrived && near(off.highest, 1.8) && near(off.lowest, 1.8));
}

// ---------- the walking network: stairs joined only where the mover walked them ----------
{
  const service = createNavigation(nav);
  const edge = (test) => nav.edges.filter(test);
  const door = (n) => nav.accessPoints.find((ap) => ap.id === `usc/BuildingEntrance/${n}`);
  const stairLink = edge((e) => e.way === 'override/tcc-grand-stair');
  check('the Tutor grand stair is in the network, walked both ways', stairLink.length > 0 && stairLink.every((e) => e.world === 'ok' && e.stairs && near(e.climbs, 4.2)));
  check('the map\'s own line for that stair (9 m off, through the stair wall) stays out', edge((e) => e.way === 'way/1061160629').every((e) => e.world !== 'ok'));
  check('the upper door of the Campus Center is reached from the terrace', door(2183).status === 'verified' && near(heightAt(door(2183).arrive), 4.2));
  const up = service.route('place/hahn-plaza', 'usc/BuildingEntrance/2183'), down = service.route('usc/BuildingEntrance/2183', 'place/hahn-plaza');
  check('a route climbs the grand stair to that door, and one comes back down', up.ok && down.ok && up.edges.some((id) => id.startsWith('override/tcc-grand-stair')) && near(up.distance, down.distance, 0.5), up.ok ? `${up.distance} m` : up.detail);
  if (up.ok) {
    const walked = walk(up.points.slice(-12));
    check('...and the mover walks its last stretch up to the door', walked.arrived && near(walked.endY, 4.2) && walked.airborne === 0, JSON.stringify(walked.heights));
  }
  check('the Alumni House door is reached up its steps', door(209).status === 'verified' && near(heightAt(door(209).arrive), 0.9) && service.route('place/mccarthy-quad', 'usc/ALM').ok);
  check('the arcade walk is in the network and a door on it is reached', edge((e) => e.way === 'way/1061517969').every((e) => e.world === 'ok') && edge((e) => e.way === 'way/1060896596').every((e) => e.world === 'ok') && door(1518).status === 'verified' && door(1526).status === 'verified');
  check('the path that meets an arcade pier stays blocked', edge((e) => e.id === 'way/1061517968#0').every((e) => e.world === 'blocked'));
  const stairs = edge((e) => e.stairs && e.world === 'ok');
  check('every connection marked as a stair really changes height', stairs.length >= 4 && stairs.every((e) => e.climbs > 0.3), stairs.map((e) => `${e.id} ${e.climbs}`).join(', '));
  const level = edge((e) => e.levelSteps);
  check('mapped steps counted as paths are all on level, open ground', level.length >= 30 && level.every((e) => e.world === 'ok' && e.points.every((p) => heightAt(p) === 0) && !e.points.some((p) => world.collision.isInsideBuilding(p[0], p[1]))), `${level.length}`);
  check('bridges, tunnels, and other floors are still unsupported', edge((e) => e.structure === 'bridge' || e.structure === 'tunnel' || e.level !== 0).filter((e) => e.kind !== 'approach').every((e) => e.world === 'unsupported' || e.world === 'outside'));
  check('steps the mover cannot walk are still out', edge((e) => e.kind === 'steps' && e.world === 'unsupported').length > 0 && edge((e) => e.kind === 'steps' && e.world !== 'ok').every((e) => e.worldWhy));
  check('no route uses a connection that is not walkable', ['usc/TCC', 'usc/VPD', 'usc/ALM', 'usc/DML', 'usc/RGL'].every((id) => { const r = service.route('place/hahn-plaza', id); return r.ok && r.edges.every((e) => nav.edges.find((x) => x.id === e).world === 'ok'); }));
}

// ---------- sunken places (walk-surfaces cuts) ----------
{
  const heightAt = (x, z) => world.surfaces.heightAt(x, z);
  // DMC: the deck, its steps, and the sunken garden (campus grid meters)
  const deck = GRID(96, 75), street = GRID(86, 75), garden = GRID(112, 94), stairTop = GRID(103.5, 86), stairFoot = GRID(113.5, 86);
  check('DMC: the deck stands 0.7 m above the street', near(heightAt(...deck), 0.7) && heightAt(...street) === 0, `${heightAt(...deck)}`);
  check('DMC: the sunken garden floor is 4 m below the street', near(heightAt(...garden), -4.0), `${heightAt(...garden)}`);
  const up = walk([street, GRID(91, 75), deck]);
  check('DMC: the south steps are walked up onto the deck', up.arrived && near(up.endY, 0.7), JSON.stringify(up.heights));
  const down = walk([deck, GRID(101.5, 84.5), stairTop, stairFoot, garden]);
  check('DMC: the stair goes down into the garden', down.arrived && near(down.endY, -4.0) && down.airborne < 30, `${JSON.stringify(down.heights)} airborne ${down.airborne}`);
  const out = walk([garden, GRID(112, 84)], {});
  check('DMC: the garden wall cannot be walked up', !out.arrived || out.endY < -3, JSON.stringify(out));
  // USC Village garage ramp: from the street down to the door
  const top = [104, -545], foot = [75, -545];
  check('Village ramp: the apron is 3.1 m below the street', near(heightAt(...foot), -3.1) && heightAt(...top) === 0, `${heightAt(...foot)}`);
  const ramp = walk([top, [90, -545], foot]);
  check('Village ramp: walked down from the street to the garage door', ramp.arrived && near(ramp.endY, -3.1) && ramp.airborne < 30, JSON.stringify(ramp.heights));
  const rail = walk([[88, -556], [88, -545]]);
  check('Village ramp: its railings keep walkers out at the side', !rail.arrived, JSON.stringify(rail.end));
}

console.log(failed ? `${failed} of ${count} stair checks FAILED` : `${count} stair checks passed.`);
process.exit(failed ? 1 : 0);
