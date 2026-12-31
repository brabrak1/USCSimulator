// Checks how characters move, without a browser: gravity, jumping, steps,
// walls, and things overhead. Run with: node scripts/check-movement.mjs
import { createMover } from '../src/player/mover.js';
import { createWalkSurfaces } from '../src/player/walk-surfaces.js';
import { createCollision } from '../src/controls/collision.js';
import { createFollowCamera, CAMERA_DISTANCE } from '../src/controls/follow-camera.js';
import { PLAYER, EYE_HEIGHT } from '../src/config.js';
import { PerspectiveCamera } from 'three';

const rect = (x0, x1, z0, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
// A test yard: a wall at x = 10; a stair climbing +x from x = 20 to 24 up to a
// terrace 1.8 m high (x 24..30); a ledge 1 m high at z 20..24; a low ceiling at z = -20
const world = {
  collision: createCollision([{ id: 'wall', rings: [rect(10, 10.5, -5, 5)] }]),
  surfaces: createWalkSurfaces(
    [
      { ring: rect(20, 24, -2, 2), ramp: { from: { x: 20, z: 0 }, to: { x: 24, z: 0 }, y0: 0, y1: 1.8 } },
      { ring: rect(24, 30, -2, 2), y: 1.8 },
      { ring: rect(-5, 5, 20, 24), y: 1.0 },
      { ring: rect(40, 41, -2, 2), ramp: { from: { x: 40, z: 0 }, to: { x: 41, z: 0 }, y0: 0, y1: 3 } }, // far too steep
    ],
    [{ ring: rect(-5, 5, -25, -15), height: 2.3 }],
    { maxSlope: PLAYER.maxSlope },
  ),
};
const DT = 1 / 60;
let failed = 0, count = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); }
}
const start = (x, z) => { const m = createMover(world); m.teleport(x, z); return m; };
const run = (m, seconds, intent, each) => { for (let t = 0; t < seconds; t += DT) { m.step(DT, typeof intent === 'function' ? intent(t) : intent); each?.(m.state, t); } };

{ // standing still stays put
  const m = start(0, 0); run(m, 1, {});
  check('standing still', m.state.y === 0 && m.state.grounded && m.state.moved === 0);
}
{ // a jump reaches the configured height, lands again, and one press gives one jump
  const m = start(0, 0); let top = 0, jumps = 0, landings = 0;
  run(m, 2, (t) => ({ jump: t === 0 }), (s) => { top = Math.max(top, s.y); if (s.jumped) jumps++; if (s.landed) landings++; });
  check('jump height', Math.abs(top - PLAYER.jumpHeight) < 0.06, `reached ${top.toFixed(2)}`);
  check('single jump per press', jumps === 1 && landings === 1 && m.state.grounded && m.state.y === 0, `${jumps} jumps, ${landings} landings`);
}
{ // no second jump in mid-air
  const m = start(0, 0); let jumps = 0;
  run(m, 1.5, (t) => ({ jump: t === 0 || Math.abs(t - 0.25) < DT / 2 }), (s) => { if (s.jumped) jumps++; });
  check('no double jump', jumps === 1, `${jumps} jumps`);
}
{ // a press just before landing is remembered (jump buffer)
  const m = start(0, 0); let jumps = 0, air = 0;
  run(m, 0.02, { jump: true }); run(m, 3, {}, (s) => { if (!s.grounded) air += DT; });
  const m2 = start(0, 0); m2.step(DT, { jump: true });
  let pressedAt = null;
  for (let t = 0; t < 3; t += DT) {
    const early = pressedAt === null && m2.state.vy < 0 && m2.state.y < 0.12;
    if (early) pressedAt = t;
    m2.step(DT, { jump: early });
    if (m2.state.jumped) jumps++;
  }
  check('jump buffer', jumps === 1 && air > 0.4, `${jumps} buffered jumps`);
}
{ // walking into a wall: stopped, and no ground is covered (so the walk animation stops too)
  const m = start(8, 0); let lastMoved = 1;
  run(m, 2, { x: 1, z: 0, speed: 3 }, (s) => { lastMoved = s.moved; });
  check('wall stops movement', m.state.x < 10 - PLAYER.radius + 0.01 && lastMoved < 1e-6, `x ${m.state.x.toFixed(2)}, moved ${lastMoved}`);
  const j = start(9, 0); run(j, 1, (t) => ({ x: 1, z: 0, speed: 3, jump: t === 0 }));
  check('cannot jump through a wall', j.state.x < 10);
}
{ // stairs: up to the terrace, never leaving the ground, and back down
  const m = start(18, 0); let airborne = 0, maxRise = 0, last = 0;
  run(m, 3, { x: 1, z: 0, speed: 3 }, (s) => { if (!s.grounded) airborne++; maxRise = Math.max(maxRise, s.y - last); last = s.y; });
  check('climbs stairs to the landing', Math.abs(m.state.y - 1.8) < 1e-6 && m.state.x > 26 && airborne === 0, `y ${m.state.y}, airborne frames ${airborne}`);
  check('smooth climb', maxRise < 0.06, `largest rise in a frame ${maxRise.toFixed(3)}`);
  airborne = 0;
  run(m, 1.5, { x: -1, z: 0, speed: 8 }, (s) => { if (!s.grounded) airborne++; });
  check('runs back down stairs without falling', m.state.y === 0 && m.state.x < 20 && airborne === 0, `airborne frames ${airborne}`);
}
{ // the side of the terrace is a wall from the ground, and an edge to fall from on top
  const m = start(27, -4); run(m, 2, { x: 0, z: 1, speed: 3 });
  check('ledge too tall to step onto blocks', m.state.z < -2 && m.state.y === 0, `z ${m.state.z.toFixed(2)}`);
  const t = start(27, 0); let fell = false, landed = false;
  check('spawns on the terrace', t.state.y === 1.8);
  run(t, 3, { x: 0, z: 1, speed: 3 }, (s) => { if (!s.grounded) fell = true; if (s.landed) landed = true; });
  check('falls off an edge and lands', fell && landed && t.state.y === 0 && t.state.z > 2);
}
{ // coyote time: a jump just after leaving the edge still works
  const t = start(27, 1.5); let jumped = false, pressed = false;
  for (let i = 0; i < 200; i++) {
    const press = !pressed && !t.state.grounded;
    if (press) pressed = true;
    t.step(DT, { x: 0, z: 1, speed: 3, jump: press });
    if (t.state.jumped) jumped = true;
  }
  check('coyote time', jumped);
}
{ // a 1 m ledge: too tall to walk onto, but a jump gets there
  const m = start(0, 18); run(m, 2, { x: 0, z: 1, speed: 3 });
  check('1 m ledge blocks walking', m.state.y === 0 && m.state.z < 20);
  const j = start(0, 18.6); run(j, 1.2, (t) => ({ x: 0, z: 1, speed: 3, jump: t === 0 }));
  check('jumping onto a 1 m ledge', j.state.y === 1.0 && j.state.grounded && j.state.z > 20, `y ${j.state.y}, z ${j.state.z.toFixed(2)}`);
}
{ // a ramp steeper than the limit is a wall
  const m = start(38, 0); run(m, 2, { x: 1, z: 0, speed: 3 });
  check('too-steep ramp blocks', m.state.x < 40 && m.state.y === 0, `x ${m.state.x.toFixed(2)}`);
}
{ // overhead: the head stops at a 2.3 m ceiling
  const m = start(0, -20); let top = 0;
  run(m, 2, (t) => ({ jump: t === 0 }), (s) => { top = Math.max(top, s.y); });
  check('ceiling stops a jump', Math.abs(top - (2.3 - PLAYER.height)) < 0.02 && m.state.grounded, `feet reached ${top.toFixed(2)}`);
}
{ // a very long frame cannot tunnel through the wall or the floor
  const m = start(9, 0); m.step(0.5, { x: 1, z: 0, speed: 8 });
  check('no tunnelling in a long frame', m.state.x < 10);
  const f = start(27, 0); f.step(DT, { jump: true }); for (let i = 0; i < 10; i++) f.step(0.25, {});
  check('no falling through a landing', f.state.y === 1.8 && f.state.grounded, `y ${f.state.y}`);
}
{ // scrolling the camera: nearer, into first person, back out, and where a wall already holds it close
  const rig = (x, z = 0, bare = true) => {
    const camera = new PerspectiveCamera(), follow = createFollowCamera(camera), view = { yaw: 0, pitch: 0.14, firstPerson: false };
    const feet = { x, y: 0, z }, run = (seconds) => { for (let t = 0; t < seconds; t += DT) follow.update(DT, feet, view, bare ? {} : world); };
    const scroll = (factor, times = 1) => { for (let i = 0; i < times; i++) view.firstPerson = follow.zoomBy(factor, view.firstPerson); run(1.5); };
    follow.reset(0); run(0.5);
    return { camera, follow, view, scroll, run };
  };
  const near = (a, b) => Math.abs(a - b) < 0.05, IN = 0.75, OUT = 1.35;
  const r = rig(0);
  check('zoom: untouched, the camera stays its usual distance back', near(r.follow.distance, CAMERA_DISTANCE), `${r.follow.distance}`);
  r.scroll(IN, 2);
  check('zoom: scrolling in brings it closer, still third person', !r.view.firstPerson && near(r.follow.distance, CAMERA_DISTANCE * IN * IN), `${r.follow.distance}`);
  r.scroll(IN, 5);
  check('zoom: all the way in is first person, at the eyes', r.view.firstPerson && near(r.camera.position.y, EYE_HEIGHT) && near(r.camera.position.z, 0), `${r.camera.position.toArray()}`);
  r.scroll(1.05);
  check('zoom: a slight touch does not leave first person', r.view.firstPerson);
  r.scroll(OUT, 2);
  check('zoom: scrolling out leaves it, just behind the character', !r.view.firstPerson && r.follow.distance > 1 && r.follow.distance < 2, `${r.follow.distance}`);
  r.scroll(OUT, 40);
  check('zoom: scrolling out stops at three times the usual distance', near(r.follow.distance, CAMERA_DISTANCE * 3), `${r.follow.distance}`);
  // Back against the wall (x 10..10.5), looking away from it (toward -x): the wall holds the camera close
  const w = rig(9.2, 0, false); w.view.yaw = Math.PI / 2; w.run(1);
  const held = w.follow.distance;
  w.scroll(IN, 1);
  check('zoom: held close by a wall, the first scroll in counts', held < 1.2 && w.view.firstPerson, `${held}`);
}
console.log(failed ? `${failed} of ${count} movement checks FAILED` : `${count} movement checks passed`);
process.exit(failed ? 1 : 0);
