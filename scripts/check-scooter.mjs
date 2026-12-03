// Checks the electric scooter without a browser (src/scooter/ride.js): its
// three modes and their top speeds, smooth acceleration and braking, changing
// mode while moving, walls at full speed, stairs and ledges, the map's edge,
// summoning onto open ground and stepping off. First on a small test yard,
// then on the real campus. Run with: node scripts/check-scooter.mjs [--report]
import { createScooterRide } from '../src/scooter/ride.js';
import { createWalkSurfaces } from '../src/player/walk-surfaces.js';
import { createCollision } from '../src/controls/collision.js';
import { SCOOTER, PLAYER, WALK_SPEED, RUN_SPEED } from '../src/config.js';

const reportWanted = process.argv.includes('--report');
const rect = (x0, x1, z0, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const DT = 1 / 60;
let failed = 0, count = 0;
const report = [];
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); }
}

// The test yard. Heading 0 points +z. A wall across +z at z = 120 (x -20..20); a stair rising +x from
// x = 30 to 34 onto a terrace 1.8 m high; a 1 m ledge (a raised lawn) at z -40..-30; a 0.12 m curb at
// x -40..-30; a gentle 1:12 ramp at x -70..-58; a short stair (1 m, 0.5 m up) at x 30..31, z -60..-50; the map's edge at ±600.
const yard = {
  collision: createCollision([{ id: 'wall', rings: [rect(-20, 20, 120, 120.5)] }, { id: 'hall', rings: [rect(60, 80, 60, 80)] }]),
  surfaces: createWalkSurfaces([
    { ring: rect(30, 34, -3, 3), ramp: { from: { x: 30, z: 0 }, to: { x: 34, z: 0 }, y0: 0, y1: 1.8 } },
    { ring: rect(34, 40, -3, 3), y: 1.8 },
    { ring: rect(-10, 10, -40, -30), y: 1.0 },
    { ring: rect(-40, -30, -10, 10), y: 0.12 },
    { ring: rect(-70, -58, -10, 10), ramp: { from: { x: -58, z: 0 }, to: { x: -70, z: 0 }, y0: 0, y1: 1 } },
    { ring: rect(-82, -70, -10, 10), y: 1 },
    { ring: rect(30, 31, -60, -50), ramp: { from: { x: 30, z: -55 }, to: { x: 31, z: -55 }, y0: 0, y1: 0.5 } },
    { ring: rect(31, 45, -60, -50), y: 0.5 },
  ], [], { maxSlope: PLAYER.maxSlope }),
  bounds: { minX: -600, maxX: 600, minZ: -600, maxZ: 600 },
};

const [ECO, SPORT, PLUS] = SCOOTER.modes.map((m) => m.top);
const fresh = (x = 0, z = 0, heading = 0) => { const r = createScooterRide(yard); r.place(x, z, heading); r.mount(); return r; };
// Ride for some seconds; input may be a function of time. each(ride, t) may return true to stop.
function ride(r, seconds, input, each, step = DT) {
  for (let t = 0; t < seconds; t += step) { r.step(step, typeof input === 'function' ? input(t, r) : input); if (each?.(r, t) === true) return t; }
  return seconds;
}

check('three modes, slowest to fastest: Eco 12, Sport 20, Sports + 30 m/s', JSON.stringify(SCOOTER.modes.map((m) => [m.name, m.top])) === JSON.stringify([['Eco', 12], ['Sport', 20], ['Sports +', 30]]));
check('the player walks and runs as before', WALK_SPEED === 3 && RUN_SPEED === 8);

// ---------- speed in each mode ----------
const reach = [];
{
  const r = fresh(0, -100);
  check('the first ride is in Eco', r.mode.name === 'Eco');
  for (let m = 0; m < 3; m++) {
    const top = r.mode.top;
    const at = fresh(-400 + m * 40, -500);
    for (let i = 0; i < m; i++) at.cycleMode();
    // check each mode on its own scooter, with the same rider settings
    let jerk = 0, last = 0, lastAccel = 0, highest = 0, time90 = null;
    ride(at, 12, { forward: 1 }, (s, t) => {
      const a = (s.speed - last) / DT;
      if (t > DT) jerk = Math.max(jerk, Math.abs(a - lastAccel) / DT);
      lastAccel = a; last = s.speed; highest = Math.max(highest, s.speed);
      if (time90 === null && s.speed >= top * 0.9) time90 = t;
    });
    reach.push({ name: at.mode.name, top, highest, time90 });
    check(`${at.mode.name}: reaches ${top} m/s and holds it, never more`, Math.abs(at.speed - top) < 0.01 && highest <= top + 1e-9, `${at.speed.toFixed(2)} (most ${highest.toFixed(2)})`);
    check(`${at.mode.name}: 90% of top speed in 2 to 4 seconds, smoothly`, time90 > 2 && time90 < 4 && jerk < 120, `${time90?.toFixed(2)} s, jerk ${jerk.toFixed(1)}`);
    r.cycleMode();
  }
  check('R cycles Eco, Sport, Sports +, and back to Eco', r.mode.name === 'Eco');
}

// ---------- changing mode while moving ----------
{
  const r = fresh(-100, -140);
  r.cycleMode(); r.cycleMode(); // Sports +
  ride(r, 10, { forward: 1 });
  const fast = r.speed;
  r.cycleMode(); // to Eco while at full speed
  let lowest = Infinity, prev = r.speed, worstDrop = 0, settled = null;
  ride(r, 6, { forward: 1 }, (s, t) => { worstDrop = Math.max(worstDrop, (prev - s.speed) / DT); prev = s.speed; lowest = Math.min(lowest, s.speed); if (settled === null && s.speed <= ECO + 0.001) settled = t; });
  check('changing down at speed eases to the new top speed (no sudden stop)', fast > PLUS - 0.1 && Math.abs(r.speed - ECO) < 0.01 && lowest >= ECO - 1e-6 && worstDrop <= SCOOTER.overTop + 0.01, `from ${fast.toFixed(1)}: ${settled?.toFixed(2)} s, sharpest ${worstDrop.toFixed(2)} m/s²`);
  r.cycleMode(); // Sport, while moving
  ride(r, 6, { forward: 1 });
  check('changing up while moving pulls to the higher top speed', Math.abs(r.speed - SPORT) < 0.01, r.speed.toFixed(2));
  report.push(`mode change at full speed: Sports + to Eco in ${settled?.toFixed(1)} s, never more than ${worstDrop.toFixed(1)} m/s² of slowing`);
}

// ---------- braking and coasting ----------
{
  const r = fresh(-100, -140); r.cycleMode(); r.cycleMode();
  ride(r, 10, { forward: 1 });
  const from = r.state.z;
  let peak = 0, prev = r.speed;
  const t = ride(r, 6, { forward: -1 }, (s) => { peak = Math.max(peak, (prev - s.speed) / DT); prev = s.speed; return s.speed === 0; });
  const distance = r.state.z - from;
  check(`braking from ${PLUS} m/s stops in about 3 to 4 seconds, smoothly, without rolling backward`, r.speed === 0 && t > 2.8 && t < 4 && peak <= SCOOTER.brake + 0.01, `${t.toFixed(2)} s, ${distance.toFixed(1)} m, peak ${peak.toFixed(2)} m/s²`);
  report.push(`braking: ${PLUS} m/s to a stop in ${t.toFixed(2)} s over ${distance.toFixed(1)} m`);
  const z0 = r.state.z;
  ride(r, 0.3, { forward: -1 });
  check('...holding S a moment longer does not back up at once', r.speed > -0.05 && r.state.z - z0 > -0.02, r.speed.toFixed(3));
  ride(r, 3, { forward: -1 });
  check('...then it backs up slowly', r.speed < -1 && r.speed >= -SCOOTER.reverse - 1e-9, r.speed.toFixed(2));
  ride(r, 3, {});
  check('...and coasts to rest when let go', r.speed === 0);
  const c = fresh(-100, -140); ride(c, 5, { forward: 1 });
  const coast = ride(c, 20, {}, (s) => s.speed === 0);
  check('letting go of W coasts down gently, to a full stop', c.speed === 0 && coast > 4, `${coast.toFixed(1)} s from ${ECO} m/s`);
}

// ---------- steering ----------
{
  const turnAt = (top, modes) => { const r = fresh(-100, -140); for (let i = 0; i < modes; i++) r.cycleMode(); ride(r, 10, { forward: 1 }); const h0 = r.heading; ride(r, 1, { forward: 1, steer: 1 }); return { rate: Math.abs(Math.atan2(Math.sin(r.heading - h0), Math.cos(r.heading - h0))), speed: r.speed }; };
  const slow = turnAt(ECO, 0), fast = turnAt(PLUS, 2);
  check('D turns right, and turning is wider at higher speed', slow.rate > fast.rate * 1.3, `${slow.rate.toFixed(2)} vs ${fast.rate.toFixed(2)} rad in a second`);
  const r = fresh(-100, -140); const h0 = r.heading; ride(r, 0.5, { steer: 1 });
  check('turning when stopped turns it on the spot (right = heading decreasing)', r.heading < h0 - 0.2 && Math.hypot(r.state.x + 100, r.state.z + 140) < 0.01, `${(r.heading - h0).toFixed(2)}`);
}

// ---------- walls, stairs, ledges, the map's edge ----------
{
  // Straight at the wall at full speed (Sports +), at a smooth frame rate and at the slowest the game allows (20 a second)
  for (const step of [DT, 1 / 20]) {
    const r = fresh(15, -60, 0); r.cycleMode(); r.cycleMode();
    let through = false, hitSpeed = 0, prev = 0;
    ride(r, 14, { forward: 1 }, (s) => { if (s.state.z > 120 - SCOOTER.radius + 0.01) through = true; if (s.bumped > 0) hitSpeed = Math.max(hitSpeed, prev); prev = s.speed; }, step);
    check(`at ${PLUS} m/s straight into a wall (${Math.round(1 / step)} frames a second): stopped at it, never through it`, !through && r.state.z > 119 && r.state.z <= 120 - SCOOTER.radius + 0.01, r.state.z.toFixed(3));
    check(`...and the crash takes its speed (${Math.round(1 / step)} frames a second)`, hitSpeed > PLUS - 1 && Math.abs(r.speed) < 0.4, `hit at ${hitSpeed.toFixed(1)}, now ${r.speed.toFixed(2)}`);
  }
  // At a glancing angle it slides along the wall and keeps part of its speed
  const g = fresh(-15, 110, 0.45); g.cycleMode();
  let hitX = null;
  ride(g, 4, { forward: 1 }, (q) => { if (hitX === null && q.bumped > 0) hitX = q.state.x; });
  check('at a glancing angle it scrapes along the wall, turning with it and keeping some speed', hitX !== null && g.state.z <= 120 - SCOOTER.radius + 0.01 && g.state.x > hitX + 1 && g.speed > 2, `hit at x ${hitX?.toFixed(1)}, now ${g.state.x.toFixed(1)}, ${g.state.z.toFixed(2)}, ${g.speed.toFixed(1)} m/s`);
  // Into a building's corner at full speed from many angles: never inside it
  let inside = 0;
  let fastestIn = 0;
  for (const step of [DT, 1 / 20]) for (let a = 0; a < 16; a++) {
    const h = (a / 16) * Math.PI * 2, s = fresh(70 - Math.sin(h) * 120, 70 - Math.cos(h) * 120, h); s.cycleMode(); s.cycleMode();
    ride(s, 8, { forward: 1, steer: Math.sin(a) * 0.15 }, (q) => { fastestIn = Math.max(fastestIn, q.speed); if (yard.collision.isInsideBuilding(q.state.x, q.state.z)) inside++; }, step);
  }
  check('at full speed into a building from 16 directions, at 60 and 20 frames a second: never inside it', inside === 0 && fastestIn > PLUS - 1, `${inside} frames inside, fastest ${fastestIn.toFixed(1)}`);
  // A short stair (three steps) met at full speed at 20 frames a second: still refused
  const sh = fresh(-200, -55, Math.PI / 2); sh.cycleMode(); sh.cycleMode();
  let shortTop = 0, shortFast = 0; ride(sh, 12, { forward: 1 }, (q) => { shortTop = Math.max(shortTop, q.state.y); shortFast = Math.max(shortFast, q.speed); }, 1 / 20);
  check('a short stair met at full speed at 20 frames a second is refused too', shortTop < 0.05 && sh.state.x < 30.2 && shortFast > PLUS - 1, `x ${sh.state.x.toFixed(2)}, highest ${shortTop.toFixed(2)}, fastest ${shortFast.toFixed(1)}`);
  // Up a stair: refused
  const st = fresh(20, 0, Math.PI / 2); st.cycleMode();
  let highest = 0; ride(st, 6, { forward: 1 }, (q) => { highest = Math.max(highest, q.state.y); });
  check('a stair is as good as a wall: it does not ride up it', highest < 0.05 && st.state.x < 30.5, `x ${st.state.x.toFixed(2)}, highest ${highest.toFixed(2)}`);
  // Off a 1 m ledge: refused too (the rider can jump off instead)
  const le = fresh(0, -35, Math.PI); le.mover.teleport(0, -35, 1.05);
  let lowest = 9; ride(le, 4, { forward: 1 }, (q) => { lowest = Math.min(lowest, q.state.y); });
  check('...and so is the edge of a 1 m drop', lowest > 0.95 && le.state.z > -40.5, `z ${le.state.z.toFixed(2)}, lowest ${lowest.toFixed(2)}`);
  // A 12 cm curb, and a gentle ramp: fine
  for (const [what, input] of [['at a crawl', { forward: 0.25 }], ['at speed', { forward: 1 }]]) {
    const cu = fresh(input.forward < 1 ? -27 : -10, 0, -Math.PI / 2);
    let onIt = false, offIt = false;
    ride(cu, 12, input, (q) => { if (q.state.x < -32 && q.state.x > -38 && Math.abs(q.state.y - 0.12) < 0.01) onIt = true; if (q.state.x < -41 && q.state.y === 0) { offIt = true; return true; } });
    check(`up and down a 12 cm curb, ${what}`, onIt && offIt, `x ${cu.state.x.toFixed(1)}, y ${cu.state.y.toFixed(2)}`);
  }
  const ra = fresh(-52, 0, -Math.PI / 2); ra.cycleMode();
  ride(ra, 5, { forward: 1 });
  check('up a gentle ramp (1 in 12) onto the terrace', ra.state.x < -71 && Math.abs(ra.state.y - 1) < 0.01, `x ${ra.state.x.toFixed(1)}, y ${ra.state.y.toFixed(2)}`);
  // The map's edge
  for (const step of [DT, 1 / 20]) {
    const ed = fresh(300, 200, Math.PI / 2); ed.cycleMode(); ed.cycleMode();
    let top = 0; ride(ed, 16, { forward: 1 }, (q) => { top = Math.max(top, q.speed); }, step);
    check(`the edge of the map stops it at full speed (${Math.round(1 / step)} frames a second)`, ed.state.x <= 600 - SCOOTER.radius + 1e-6 && ed.speed < 0.5 && top > PLUS - 1, `x ${ed.state.x.toFixed(2)}, ${ed.speed.toFixed(2)} m/s`);
  }
}

// ---------- people ----------
{
  // Someone standing in the way who cannot step aside (as population.contact reports it: what they cannot give pushes back)
  for (const offset of [0, 0.25]) {
    const person = { x: -100 + offset, z: 0 }, reach = 0.6;
    const people = (body) => { const dx = person.x - body.x, dz = person.z - body.z, d = Math.hypot(dx, dz); if (d >= reach) return null; const left = reach - d; return { x: (-dx / d) * left, z: (-dz / d) * left }; };
    for (const step of [1 / 60, 1 / 20]) { // a smooth frame rate, and the slowest the game allows
      const r = fresh(-100, -150, 0); r.cycleMode(); r.cycleMode();
      let passed = false, closest = Infinity, hit = 0;
      for (let t = 0; t < 8; t += step) { r.step(step, { forward: 1 }, people); closest = Math.min(closest, Math.hypot(r.state.x - person.x, r.state.z - person.z)); if (r.state.z > person.z && Math.abs(r.state.x - person.x) < 0.3) passed = true; hit = Math.max(hit, r.bumped); }
      check(offset ? `at full speed into someone a little to one side (${Math.round(1 / step)} frames a second): scrapes round them, never through them`
        : `at full speed straight into someone who cannot move (${Math.round(1 / step)} frames a second): stopped by them, never through them`, !passed && closest > reach - 0.05 && hit > (offset ? 2 : 5) && (offset || r.state.z < person.z), `closest ${closest.toFixed(2)} m, lost ${hit.toFixed(1)} m/s`);
    }
  }
}

// ---------- getting on and off; summoning ----------
{
  const r = createScooterRide(yard);
  check('nothing to ride before it is summoned', !r.placed && !r.canMount({ x: 0, y: 0, z: 0 }) && !r.mount());
  const got = r.summon({ x: 0, y: 0, z: 0 }, Math.PI); // looking +z
  check('summoned onto open ground within 8 m, ahead of where the player looks', got.ok && Math.hypot(got.x, got.z) >= 1.5 && Math.hypot(got.x, got.z) <= 8 && got.z > 0, JSON.stringify(got));
  const first = { x: r.state.x, z: r.state.z };
  const again = r.summon({ x: 50, y: 0, z: -60 }, 0); // looking -z
  check('summoning again moves the same scooter', again.ok && Math.hypot(r.state.x - 50, r.state.z + 60) <= 8 && (r.state.x !== first.x || r.state.z !== first.z));
  check('E reaches it within 1.8 m, not from farther', r.canMount({ x: r.state.x + 1.5, y: 0, z: r.state.z }) && !r.canMount({ x: r.state.x + 2.2, y: 0, z: r.state.z }));
  check('...nor through a wall', (() => { const w = createScooterRide(yard); w.place(0, 121.2, 0); return !w.canMount({ x: 0, y: 0, z: 119.6 }); })());
  r.mount(); r.cycleMode();
  ride(r, 2, { forward: 1 });
  const off = r.dismount();
  check('E again: stops it where it is and steps off beside it, on open ground', !r.riding && r.speed === 0 && Math.hypot(off.x - r.state.x, off.z - r.state.z) > 0.5 && Math.hypot(off.x - r.state.x, off.z - r.state.z) < 1.2);
  check('the mode chosen is kept for the next ride', r.mode.name === 'Sport' && r.mount() && r.mode.name === 'Sport');
  ride(r, 3, { forward: 1 });
  const before = r.speed, jumped = r.dismount({ jump: true });
  check('Space: the rider leaves from the deck, and the scooter rolls on', jumped && Math.hypot(jumped.x - r.state.x, jumped.z - r.state.z) < 0.01 && r.speed === before);
  const rolled = ride(r, 10, {}, (s) => s.speed === 0);
  check('...coasting to a stop by itself', r.speed === 0 && rolled > 1 && rolled < 6, `${rolled.toFixed(1)} s`);
  check('summoning is refused while riding', (() => { r.mount(); const no = r.summon({ x: 0, y: 0, z: 0 }, 0); r.dismount(); return !no.ok; })());
  const blocked = createScooterRide(yard).summon({ x: 70, y: 0, z: 70 }, 0, () => false);
  check('no open ground within reach (inside a building): refused, not put somewhere odd', !blocked.ok);
  const crowd = createScooterRide(yard).summon({ x: 0, y: 0, z: 0 }, Math.PI, (x, z) => z > 0);
  check('...and never onto someone standing there', crowd.ok && crowd.z <= 0);
  // Stepping off beside a wall: onto the open side
  const w = createScooterRide(yard); w.place(0, 119.4, Math.PI / 2); w.mount();
  const side = w.dismount();
  check('stepping off beside a wall: onto the open side, not into it', side.z < 119.4 - 0.4, JSON.stringify(side));
}

// ---------- the real campus ----------
const { loadWorld } = await import('./nav/world.mjs');
const world = await loadWorld();
const { BOUNDS } = await import('../src/projection.js');
const { START } = await import('../src/config.js');
const campus = { ...world, bounds: BOUNDS };
{
  const r = createScooterRide(campus);
  const got = r.summon({ x: START.x, y: 0, z: START.z }, START.yaw);
  check('on campus: summoned near the starting spot', got.ok && Math.hypot(got.x - START.x, got.z - START.z) <= 8, JSON.stringify(got));
  // Every stair in the game (a walkable slope steeper than 20 degrees: the game draws stairs as slopes),
  // ridden at from 6 m below its foot at Sport speed: it climbs none of them
  let tried = 0, gentle = 0; const climbed = [];
  for (const surface of world.surfaces.surfaces) {
    if (!surface.ramp || surface.tooSteep || surface.cut) continue;
    const { from, to, y0, y1 } = surface.ramp;
    if (surface.slope < 20) { gentle++; continue; }
    const [low, high, base] = y0 <= y1 ? [from, to, y0] : [to, from, y1];
    const h = Math.atan2(high.x - low.x, high.z - low.z);
    const sx = low.x - Math.sin(h) * 6, sz = low.z - Math.cos(h) * 6;
    if (world.collision.isInsideBuilding(sx, sz, base)) continue;
    const s = createScooterRide(campus); s.mover.teleport(sx, sz, base + 0.05); s.heading = h;
    if (Math.abs(s.state.y - base) > 0.05 || Math.hypot(s.state.x - sx, s.state.z - sz) > 0.05) continue; // not open, level ground below this stair
    s.place(s.state.x, s.state.z, h); s.mover.teleport(sx, sz, base + 0.05);
    s.mount(); s.cycleMode(); tried++;
    let top = s.state.y;
    ride(s, 6, (t, q) => { const want = Math.atan2(high.x - q.state.x, high.z - q.state.z); return { forward: 1, steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(q.heading - want), Math.cos(q.heading - want)) * 3)) }; }, (q) => { top = Math.max(top, q.state.y); });
    if (top - base > 0.3) climbed.push(`${surface.id ?? `(${low.x.toFixed(0)}, ${low.z.toFixed(0)})`} +${(top - base).toFixed(2)}`);
  }
  check('on campus: it rides up none of the stairs', tried >= 10 && climbed.length === 0, `${tried} tried; ${climbed.slice(0, 5).join(', ')}`);
  report.push(`campus: summoned ${Math.hypot(got.x - START.x, got.z - START.z).toFixed(1)} m from the start; ${tried} stairs ridden at from below, ${climbed.length} climbed (${gentle} gentle ramps not tried)`);
  // A long ride at full speed through campus, steering by a pattern: never inside a building, never off the map
  const long = createScooterRide(campus); long.summon({ x: START.x, y: 0, z: START.z }, START.yaw); long.mount(); long.cycleMode(); long.cycleMode();
  let inside = 0, outside = 0, hits = 0, travelled = 0, last = { x: long.state.x, z: long.state.z }, fastest = 0;
  ride(long, 240, (t) => ({ forward: 1, steer: Math.sin(t * 0.7) * 0.6 + (Math.sin(t * 0.13) > 0.8 ? 1 : 0) }), (q) => {
    if (world.collision.isInsideBuilding(q.state.x, q.state.z, q.state.y)) inside++;
    if (q.state.x < BOUNDS.minX || q.state.x > BOUNDS.maxX || q.state.z < BOUNDS.minZ || q.state.z > BOUNDS.maxZ) outside++;
    if (q.bumped > 3) hits++;
    travelled += Math.hypot(q.state.x - last.x, q.state.z - last.z); last = { x: q.state.x, z: q.state.z }; fastest = Math.max(fastest, q.speed);
  });
  check('on campus: four minutes at full speed, never inside a building or off the map', inside === 0 && outside === 0 && travelled > 300, `${inside} inside, ${outside} outside, ${travelled.toFixed(0)} m`);
  report.push(`campus ride: ${travelled.toFixed(0)} m in 4 minutes on Sports +, top ${fastest.toFixed(1)} m/s, ${hits} hard hits, never inside a building`);
}

report.unshift(...reach.map((m) => `${m.name}: top ${m.top} m/s, 90% of it after ${m.time90.toFixed(1)} s`));
if (failed) console.error(`${failed} of ${count} scooter checks FAILED`);
else console.log(`${count} scooter checks passed.`);
if (reportWanted || failed) for (const line of report) console.log(`  ${line}`);
process.exit(failed ? 1 : 0);
