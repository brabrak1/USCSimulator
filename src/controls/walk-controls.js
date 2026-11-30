// Walk mode: third-person by default, V switches to first-person.
//   trackpad (pointer captured) = orbit camera / look around
//   WASD / arrows = move relative to the camera, Shift = run
import * as THREE from 'three';
import { isDown } from './keys.js';
import { BOUNDS } from '../projection.js';
import {
  WALK_SPEED, RUN_SPEED, EYE_HEIGHT, PLAYER_RADIUS, CAMERA_BACK, CAMERA_UP,
} from '../config.js';

const LOOK_SENSITIVITY = 0.0025; // radians per pixel of finger movement
const PIVOT_HEIGHT = 1.5; // the third-person camera orbits this point on the character
const CAMERA_DISTANCE = Math.hypot(CAMERA_BACK, CAMERA_UP - PIVOT_HEIGHT);
const DEFAULT_PITCH = Math.atan2(CAMERA_UP - PIVOT_HEIGHT, CAMERA_BACK);
const CAMERA_RADIUS = 0.25; // keeps the camera this far from walls
const TURN_SPEED = 10; // how quickly the character turns to face its movement
const MAX_STEP = 0.15; // move in small steps so we never skip through a wall

export function createWalkControls(camera, domElement, character) {
  const player = { x: 0, z: 0 };
  let yaw = 0; // camera direction: 0 = facing north, turning counterclockwise
  let pitch = DEFAULT_PITCH; // positive = looking down
  let heading = 0; // direction the character's body faces
  let distance = CAMERA_DISTANCE; // current third-person camera distance
  let firstPerson = false;
  let enabled = false;
  let collision = null;

  const lookTarget = new THREE.Vector3();

  // Trackpad movement while the pointer is captured
  document.addEventListener('mousemove', (event) => {
    if (!enabled || document.pointerLockElement !== domElement) return;
    yaw -= event.movementX * LOOK_SENSITIVITY;
    pitch += event.movementY * LOOK_SENSITIVITY;
    clampPitch();
  });

  function clampPitch() {
    // Third-person: don't let the camera dip under the ground or flip overhead
    pitch = firstPerson
      ? THREE.MathUtils.clamp(pitch, -1.5, 1.5)
      : THREE.MathUtils.clamp(pitch, -0.3, 1.3);
  }

  function capturePointer() {
    if (document.pointerLockElement === domElement) return;
    // Browsers refuse this briefly after Esc; that's fine, the user can click again
    Promise.resolve(domElement.requestPointerLock()).catch(() => {});
  }

  function movePlayer(dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / MAX_STEP));
    for (let i = 0; i < steps; i++) {
      let x = player.x + dx / steps;
      let z = player.z + dz / steps;
      if (collision) ({ x, z } = collision.resolve(x, z, PLAYER_RADIUS));
      // Can't walk outside the bounding box
      player.x = THREE.MathUtils.clamp(x, BOUNDS.minX + PLAYER_RADIUS, BOUNDS.maxX - PLAYER_RADIUS);
      player.z = THREE.MathUtils.clamp(z, BOUNDS.minZ + PLAYER_RADIUS, BOUNDS.maxZ - PLAYER_RADIUS);
    }
  }

  function updateCamera(dt) {
    // The direction the camera faces, flat on the ground
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);

    if (firstPerson) {
      camera.position.set(player.x, EYE_HEIGHT, player.z);
      lookTarget.set(
        player.x + forwardX * Math.cos(pitch),
        EYE_HEIGHT - Math.sin(pitch),
        player.z + forwardZ * Math.cos(pitch)
      );
      camera.lookAt(lookTarget);
      return;
    }

    // Where the camera would like to be: behind and above the character
    const back = Math.cos(pitch) * CAMERA_DISTANCE;
    const wantX = player.x - forwardX * back;
    const wantZ = player.z - forwardZ * back;

    // If a wall is in the way, pull the camera in closer
    let allowed = CAMERA_DISTANCE;
    if (collision) {
      const hit = collision.raycast(player.x, player.z, wantX, wantZ);
      if (hit < 1) allowed = Math.max(0.05, hit * back - CAMERA_RADIUS) / Math.cos(pitch);
    }
    // Pull in instantly, ease back out smoothly
    distance = allowed < distance ? allowed : distance + (allowed - distance) * Math.min(1, dt * 6);

    let camX = player.x - forwardX * Math.cos(pitch) * distance;
    let camZ = player.z - forwardZ * Math.cos(pitch) * distance;
    if (collision) ({ x: camX, z: camZ } = collision.resolve(camX, camZ, CAMERA_RADIUS));
    const camY = Math.max(0.3, PIVOT_HEIGHT + Math.sin(pitch) * distance);

    // When squeezed right up against the character, hide it so we don't see its insides
    character.group.visible = distance > 0.7;

    camera.position.set(camX, camY, camZ);
    lookTarget.set(player.x, PIVOT_HEIGHT, player.z);
    camera.lookAt(lookTarget);
  }

  function update(dt) {
    if (!enabled) return;

    // Movement relative to the camera: W/S forward/back, A/D sideways
    const forward = (isDown('KeyW', 'ArrowUp') ? 1 : 0) - (isDown('KeyS', 'ArrowDown') ? 1 : 0);
    const right = (isDown('KeyD', 'ArrowRight') ? 1 : 0) - (isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    let dirX = -Math.sin(yaw) * forward + Math.cos(yaw) * right;
    let dirZ = -Math.cos(yaw) * forward - Math.sin(yaw) * right;
    const length = Math.hypot(dirX, dirZ);
    let speed = 0;

    if (length > 0) {
      dirX /= length;
      dirZ /= length;
      speed = isDown('ShiftLeft', 'ShiftRight') ? RUN_SPEED : WALK_SPEED;
      movePlayer(dirX * speed * dt, dirZ * speed * dt);

      // Turn the body smoothly toward the movement direction (shortest way round)
      const wanted = Math.atan2(dirX, dirZ);
      const diff = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
      heading += diff * Math.min(1, dt * TURN_SPEED);
    }

    character.group.position.set(player.x, 0, player.z);
    character.group.rotation.y = heading;
    character.update(dt, speed);
    updateCamera(dt);
  }

  // Start walking at a spot. facing: yaw in radians (0 = north).
  // capture: also grab the pointer (only works right after a click or key press).
  function enter(x, z, facing = yaw, capture = true) {
    enabled = true;
    player.x = x;
    player.z = z;
    movePlayer(0, 0); // nudge out of any wall and into bounds
    yaw = facing;
    pitch = firstPerson ? 0 : DEFAULT_PITCH;
    heading = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)); // body faces where the camera faces
    distance = CAMERA_DISTANCE;
    character.group.visible = !firstPerson;
    if (capture) capturePointer();
    update(0);
  }

  function exit() {
    enabled = false;
    character.group.visible = true; // shown standing in map view
    if (document.pointerLockElement === domElement) document.exitPointerLock();
  }

  function toggleFirstPerson() {
    firstPerson = !firstPerson;
    character.group.visible = !firstPerson;
    distance = CAMERA_DISTANCE;
    clampPitch();
  }

  return {
    update, enter, exit, toggleFirstPerson, capturePointer,
    setCollision(value) { collision = value; },
    get enabled() { return enabled; },
    get position() { return player; },
    get yaw() { return yaw; },
    get firstPerson() { return firstPerson; },
  };
}
