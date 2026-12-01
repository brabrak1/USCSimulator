// DEVELOPMENT ONLY (?nav). One test character that follows a route using the
// game's ordinary mover and collision, to prove a route can really be walked.
// It reuses the existing character model. Normal play never creates it.
import { createCharacter } from '../../character/character.js';
import { createMover } from '../../player/mover.js';
import { WALK_SPEED, RUN_SPEED } from '../../config.js';

export function createTestWalker(scene, world) {
  const person = createCharacter({ top: '#1D6FB8', lettering: '#FFFFFF', backpack: null }); // blue, so it is never mistaken for the player
  person.group.visible = false;
  scene.add(person.group);
  const mover = createMover(world);
  let points = null, index = 0, result = null, stalled = 0, best = Infinity, speed = WALK_SPEED, worst = 0, walked = 0, done = null;

  // Starts walking; resolves with { arrived, why?, meters, seconds, offLine }
  function follow(route, { fast = false } = {}) {
    points = route; index = 1; stalled = 0; best = Infinity; worst = 0; walked = 0; result = null;
    speed = fast ? RUN_SPEED : WALK_SPEED;
    mover.teleport(points[0][0], points[0][1]);
    person.group.visible = true;
    const started = performance.now();
    return new Promise((resolve) => { done = (outcome) => { result = { ...outcome, meters: Math.round(walked), seconds: Math.round((performance.now() - started) / 100) / 10, offLine: Math.round(worst * 10) / 10 }; resolve(result); }; });
  }

  function update(dt) {
    if (!points) return;
    const s = mover.state;
    if (index < points.length) {
      const [tx, tz] = points[index], dx = tx - s.x, dz = tz - s.z, distance = Math.hypot(dx, dz);
      if (distance < 0.35) { index++; best = Infinity; stalled = 0; }
      else {
        if (distance < best - 0.02) { best = distance; stalled = 0; } else stalled += dt;
        const [ax, az] = points[index - 1], len = Math.hypot(tx - ax, tz - az) || 1;
        const along = Math.max(0, Math.min(1, ((s.x - ax) * (tx - ax) + (s.z - az) * (tz - az)) / (len * len)));
        worst = Math.max(worst, Math.hypot(s.x - (ax + (tx - ax) * along), s.z - (az + (tz - az) * along)));
        mover.step(dt, { x: dx, z: dz, speed });
        walked += s.moved;
        if (s.moved > 1e-4) person.group.rotation.y = Math.atan2(dx, dz);
        if (stalled > 2.5) { const at = [s.x.toFixed(1), s.z.toFixed(1)]; points = null; done({ arrived: false, why: `stuck at ${at}` }); return; }
      }
      if (index >= points.length) { points = null; mover.step(dt, {}); done({ arrived: true }); }
    }
    person.group.position.set(s.x, s.y, s.z);
    person.update(dt, s);
  }
  return { follow, update, group: person.group, get state() { return mover.state; }, get result() { return result; }, get walking() { return !!points; }, hide() { points = null; person.group.visible = false; } };
}
