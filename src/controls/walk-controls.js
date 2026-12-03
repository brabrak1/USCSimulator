// Walk mode for the person at the keyboard. It only connects things:
//   input.js          which actions are held or pressed
//   player/mover.js   moves the body (walls, gravity, jumping, stairs)
//   character/        draws and animates the body
//   follow-camera.js  keeps the camera on it
// Mouse or trackpad (pointer captured) = look around; WASD/arrows = move
// relative to the camera; Shift = sprint; Space = jump; V = first/third person.
import * as THREE from 'three';
import { axis, isHeld, wasPressed } from './input.js';
import { createMover } from '../player/mover.js';
import { createFollowCamera, DEFAULT_PITCH } from './follow-camera.js';
import { BOUNDS } from '../projection.js';
import { WALK_SPEED, RUN_SPEED } from '../config.js';

const LOOK_SENSITIVITY = 0.0025; // radians per pixel of finger movement
const TURN_SPEED = 10; // how quickly the character turns to face its movement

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

  // Mouse or trackpad movement while the pointer is captured
  document.addEventListener('mousemove', (event) => {
    if (!enabled || document.pointerLockElement !== domElement) return;
    yaw -= event.movementX * LOOK_SENSITIVITY;
    pitch += event.movementY * LOOK_SENSITIVITY;
    clampPitch();
  });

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

  function update(dt) {
    if (!enabled) return;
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

  // Start walking at a spot. facing: yaw in radians (0 = north).
  // capture: also grab the pointer (only works right after a click or key press).
  function enter(x, z, facing = yaw, capture = true) {
    enabled = true;
    mover.teleport(x, z); // nudged out of any wall, standing on whatever is there
    yaw = facing;
    pitch = firstPerson ? 0 : DEFAULT_PITCH;
    heading = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)); // body faces where the camera faces
    follow.reset(player.y);
    wasPressed('jump'); // a Space press from before does not count
    if (capture) capturePointer();
    show(0);
  }

  function exit() {
    enabled = false;
    mover.teleport(player.x, player.z); // if in mid-air, stand on the ground below
    character.group.position.set(player.x, player.y, player.z);
    character.update(0.5, player); // settle into a standing pose
    character.group.visible = true; // shown standing in map view
    if (document.pointerLockElement === domElement) document.exitPointerLock();
  }

  function toggleFirstPerson() {
    firstPerson = !firstPerson;
    follow.reset(player.y);
    clampPitch();
  }

  return {
    update, enter, exit, toggleFirstPerson, capturePointer,
    setWorld(collision, surfaces) { world.collision = collision; world.surfaces = surfaces; },
    setPeople(fn) { people = fn; },
    get enabled() { return enabled; },
    get position() { return player; },
    get yaw() { return yaw; },
    get firstPerson() { return firstPerson; },
    // For automated checks: the mover and a way to turn the view
    mover,
    look(nextYaw, nextPitch = pitch) { yaw = nextYaw; pitch = nextPitch; },
    drive(intent) { scripted = intent; }, // { x, z, speed, jump } in scene directions, or null to hand back the keyboard
  };
}
