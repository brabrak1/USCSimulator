// Walk mode for the person at the keyboard. It only connects things:
//   input.js          which actions are held or pressed
//   player/mover.js   moves the body (walls, gravity, jumping, stairs)
//   character/        draws and animates the body
//   follow-camera.js  keeps the camera on it
// Mouse or trackpad (pointer captured) = look around; WASD/arrows = move
// relative to the camera; Shift = sprint; Space = jump; V = first/third person;
// scrolling = the camera nearer or farther, all the way in being first person.
// On the electric scooter (scooter/ride.js moves it; see mount) W / S are the
// throttle and brake, A / D steer, and Space jumps off. Traveler (minigames/traveler/ride.js,
// `horse`) is ridden the same way, except that Space and Shift are his: he jumps, and gallops.
import * as THREE from 'three';
import { axis, isHeld, wasPressed } from './input.js';
import { createMover } from '../player/mover.js';
import { createFollowCamera, DEFAULT_PITCH, CAMERA_DISTANCE } from './follow-camera.js';
import { BOUNDS } from '../projection.js';
import { WALK_SPEED, RUN_SPEED, SCOOTER } from '../config.js';

const LOOK_SENSITIVITY = 0.0025; // radians per pixel of finger movement
const TURN_SPEED = 10; // how quickly the character turns to face its movement
const RECENTER_AFTER = 1.5; // riding: seconds after the last look around before the view swings back behind the rider
const RECENTER_RATE = 1.6; // ...and how quickly
const angleTo = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from)); // the short way round

export function createWalkControls(camera, domElement, character) {
  const world = { collision: null, surfaces: null, bounds: BOUNDS };
  const mover = createMover(world);
  const player = mover.state;
  const follow = createFollowCamera(camera);
  let yaw = 0; // camera direction: 0 = facing north, turning counterclockwise
  let pitch = DEFAULT_PITCH; // positive = looking down
  let heading = 0; // direction the character's body faces
  let firstPerson = false;
  let enabled = false;
  let scripted = null; // automated checks can steer the character directly (see `drive` below)
  let people = null; // (player, before, dt, running) => { x, z } the player is pushed back by, from bumping into people (setPeople)
  let ride = null; // the scooter (scooter/ride.js), or Traveler (minigames/traveler/ride.js), while riding it: it moves the body instead of the walk keys
  let sinceLook = Infinity; // seconds since the view was last turned by hand
  const standingOnDeck = { moved: 0, grounded: true, vy: 0, landed: false, jumped: false, landingSpeed: 0 }; // what the legs are told while riding

  // Mouse or trackpad movement while the pointer is captured
  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== domElement) return;
    turnBy(event.movementX, event.movementY);
  });
  // The view turned by (dx, dy) pixels of mouse movement, or of a finger dragged on a touch screen
  // (ui/touch-controls.js: no pointer to capture there)
  function turnBy(dx, dy) {
    if (!enabled) return;
    yaw -= dx * LOOK_SENSITIVITY;
    pitch += dy * LOOK_SENSITIVITY;
    if (dx) sinceLook = 0;
    clampPitch();
  }

  function clampPitch() {
    // Third-person: don't let the camera dip under the ground or flip overhead
    pitch = firstPerson ? THREE.MathUtils.clamp(pitch, -1.5, 1.5) : THREE.MathUtils.clamp(pitch, -0.3, 1.3);
  }

  function capturePointer() {
    if (document.pointerLockElement === domElement) return;
    // Browsers refuse this briefly after Esc; that's fine, the user can click again
    Promise.resolve(domElement.requestPointerLock()).catch(() => {});
  }

  function show(dt) {
    character.group.position.set(player.x, player.y, player.z);
    character.group.rotation.y = heading;
    character.update(dt, player);
    const hide = follow.update(dt, player, { yaw, pitch, firstPerson }, world);
    character.group.visible = !hide;
  }

  // paused: help is open (riding holds still; walking already has no keys then)
  function update(dt, { paused = false } = {}) {
    if (!enabled) return;
    if (ride) { rideFrame(paused ? 0 : dt); return; }
    // What the person is asking for, relative to the camera: W/S forward/back, A/D sideways
    const forward = axis('back', 'forward'), right = axis('left', 'right');
    const intent = scripted ?? {
      x: -Math.sin(yaw) * forward + Math.cos(yaw) * right,
      z: -Math.cos(yaw) * forward - Math.sin(yaw) * right,
      speed: isHeld('sprint') ? RUN_SPEED : WALK_SPEED,
      jump: wasPressed('jump'),
    };
    if (scripted?.jump) scripted = { ...scripted, jump: false }; // a scripted jump is one press
    const beforeX = player.x, beforeZ = player.z;
    mover.step(dt, intent);
    if (people) {
      // Walking into someone: they give way if they can; what they cannot give pushes the player back (walls still stop it)
      const back = people(player, { x: beforeX, z: beforeZ }, dt, (intent.speed ?? 0) > WALK_SPEED + 0.01);
      if (back && (back.x || back.z)) mover.nudge(back.x, back.z);
    }
    if (intent.x || intent.z) {
      // Turn the body smoothly toward the movement direction (shortest way round)
      const wanted = Math.atan2(intent.x, intent.z);
      const diff = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
      heading += diff * Math.min(1, dt * TURN_SPEED);
    }
    show(dt);
  }

  // ---------- riding the scooter ----------
  // One frame on the scooter: the keys go to it, the body stands on its deck, the view turns with it
  function rideFrame(dt) {
    const forward = scripted ? (scripted.forward ?? 0) : axis('back', 'forward');
    const steer = scripted ? (scripted.steer ?? 0) : axis('left', 'right');
    const jump = dt > 0 && (scripted ? !!scripted.jump : wasPressed('jump'));
    if (scripted?.jump) scripted = { ...scripted, jump: false };
    if (jump && !ride.horse) { dismount({ jump: true }); show(dt); return; }
    const before = ride.heading, deck = ride.seat ?? SCOOTER.deck;
    ride.step(dt, ride.horse ? { forward, steer, jump, sprint: scripted ? !!scripted.sprint : isHeld('sprint') } : { forward, steer }, people ? (body, from, step) => people(body, from, step, true) : null);
    const r = ride.state;
    player.x = r.x; player.y = r.y; player.z = r.z;
    player.vx = player.vz = player.vy = 0; player.grounded = r.grounded; player.moved = 0;
    heading = ride.heading;
    // The view turns with the scooter, and after a moment without looking around swings back behind the rider
    yaw += angleTo(ride.heading, before);
    sinceLook += dt;
    if (ride.speed > 1.5 && sinceLook > RECENTER_AFTER) yaw += angleTo(ride.heading + Math.PI, yaw) * Math.min(1, dt * RECENTER_RATE);
    character.group.position.set(player.x, player.y + deck, player.z); // (on Traveler, traveler.js then sits them in the saddle)
    character.group.rotation.set(0, heading, ride.lean);
    character.update(dt, standingOnDeck);
    const hide = follow.update(dt, { x: player.x, y: player.y + deck, z: player.z }, { yaw, pitch, firstPerson }, world);
    character.group.visible = !hide;
  }

  // Step onto the scooter (scooter/ride.js); the caller has checked it is within reach
  function mount(scooter) {
    if (ride || !scooter.mount()) return false;
    ride = scooter;
    sinceLook = RECENTER_AFTER; // the view swings round behind the rider once moving
    character.setActivity({ kind: ride.horse ? 'horse' : 'scooter' });
    follow.setDistance(ride.camera ?? CAMERA_DISTANCE);
    rideFrame(0);
    return true;
  }

  // Off the scooter: stepping off beside it (it stops where it is), or with jump: Space, the
  // player's own jump from the deck, carrying the scooter's speed up to a running jump's.
  // -> where the rider landed or will land from, { x, z }, or null when not riding
  function dismount({ jump = false } = {}) {
    if (!ride) return null;
    const r = ride, speed = r.speed, way = r.heading;
    ride = null;
    const spot = r.dismount({ jump });
    follow.setDistance(CAMERA_DISTANCE);
    character.group.rotation.set(0, heading, 0);
    character.setActivity(null);
    if (jump) {
      mover.teleport(spot.x, spot.z, r.state.y + 0.05);
      const carry = Math.min(Math.abs(speed), RUN_SPEED) * Math.sign(speed);
      mover.step(1 / 120, { x: Math.sin(way) * carry, z: Math.cos(way) * carry, speed: Math.abs(carry), jump: true });
    } else mover.teleport(spot.x, spot.z, r.state.y + 0.3);
    return spot;
  }

  // Start walking at a spot. facing: yaw in radians (0 = north).
  // capture: also grab the pointer (only works right after a click or key press).
  // from: the height to look down from (a landing drone: the spot spawn.js found), else the highest surface there.
  // view: the pitch to look at and the zoom (a landing drone hands over its own), else the usual pitch and the zoom as it was
  function enter(x, z, facing = yaw, capture = true, from = Infinity, view = null) {
    enabled = true;
    mover.teleport(x, z, from); // nudged out of any wall, standing on whatever is there (and still: no speed carried in)
    yaw = facing;
    if (view?.zoom) follow.zoom = view.zoom;
    pitch = view?.pitch ?? (firstPerson ? 0 : DEFAULT_PITCH);
    clampPitch();
    heading = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)); // body faces where the camera faces
    follow.reset(player.y);
    wasPressed('jump'); // a Space press from before does not count
    if (capture) capturePointer();
    show(0);
  }

  // Stop walking (the drone takes over). keepPointer: leave the pointer captured for the next controls
  function exit({ keepPointer = false } = {}) {
    if (ride) dismount(); // never left riding
    enabled = false;
    mover.teleport(player.x, player.z, player.y + 0.3); // if in mid-air, stand on the ground below
    character.group.position.set(player.x, player.y, player.z);
    character.group.rotation.set(0, heading, 0);
    character.update(0.5, player); // settle into a standing pose
    character.group.visible = true;
    if (!keepPointer && document.pointerLockElement === domElement) document.exitPointerLock();
  }

  function toggleFirstPerson() {
    firstPerson = !firstPerson;
    follow.reset(player.y);
    clampPitch();
  }

  // Scrolled or pinched: the camera `factor` times as far away; close enough is first person
  function zoomBy(factor) {
    if (!enabled) return;
    const next = follow.zoomBy(factor, firstPerson);
    if (next !== firstPerson) { firstPerson = next; clampPitch(); }
  }

  return {
    update, enter, exit, toggleFirstPerson, zoomBy, capturePointer, turnBy,
    setWorld(collision, surfaces) { world.collision = collision; world.surfaces = surfaces; },
    setPeople(fn) { people = fn; },
    get enabled() { return enabled; },
    get position() { return player; },
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get firstPerson() { return firstPerson; },
    get zoom() { return follow.zoom; },
    get cameraDistance() { return follow.distance; },
    mount, dismount,
    get riding() { return ride !== null; },
    get ride() { return ride; }, // what is being ridden: the scooter's ride, Traveler's, or null
    // For automated checks: the mover and a way to turn the view
    mover,
    look(nextYaw, nextPitch = pitch) { yaw = nextYaw; pitch = nextPitch; },
    drive(intent) { scripted = intent; }, // { x, z, speed, jump } in scene directions (riding: { forward, steer, jump }), or null to hand back the keyboard
  };
}
