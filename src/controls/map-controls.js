// Map view: a free-flying camera above campus.
//   WASD / arrows = fly (keeping altitude), Q / E = down / up, Shift = faster,
//   click-drag = look around, two-finger scroll or pinch = zoom
import * as THREE from 'three';
import { isDown } from './keys.js';
import { BOUNDS } from '../projection.js';
import { MAP_MIN_ALTITUDE, MAP_MAX_ALTITUDE, MAP_FLY_SPEED, MAP_FAST_MULTIPLIER } from '../config.js';

const MIN_PITCH = 0.06; // always look at least slightly below the horizon
const MAX_PITCH = Math.PI / 2 - 0.001; // straight down
const DRAG_SENSITIVITY = 0.004; // radians per pixel dragged
const ZOOM_SENSITIVITY = 0.002; // share of the altitude moved per scroll unit

export function createMapControls(camera, domElement) {
  let enabled = true;
  let yaw = 0; // direction faced: 0 = north, turning counterclockwise
  let pitch = 0.8; // how far the camera looks down: 0 = level, pi/2 = straight down
  const position = camera.position;
  const lookTarget = new THREE.Vector3();

  function clampPosition() {
    position.x = THREE.MathUtils.clamp(position.x, BOUNDS.minX, BOUNDS.maxX);
    position.z = THREE.MathUtils.clamp(position.z, BOUNDS.minZ, BOUNDS.maxZ);
    position.y = THREE.MathUtils.clamp(position.y, MAP_MIN_ALTITUDE, MAP_MAX_ALTITUDE);
  }

  // Unit vector the camera looks along
  function lookDirection(out) {
    return out.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  }

  function applyToCamera() {
    clampPosition();
    camera.lookAt(lookDirection(lookTarget).add(position));
  }

  // Click-drag: rotate and tilt, as if dragging the scene with your finger
  let dragging = false;
  domElement.addEventListener('pointerdown', (event) => {
    if (!enabled || event.button !== 0) return;
    dragging = true;
    domElement.setPointerCapture(event.pointerId);
  });
  domElement.addEventListener('pointermove', (event) => {
    if (!enabled || !dragging) return;
    yaw += event.movementX * DRAG_SENSITIVITY;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * DRAG_SENSITIVITY, MIN_PITCH, MAX_PITCH);
  });
  const stopDragging = () => (dragging = false);
  domElement.addEventListener('pointerup', stopDragging);
  domElement.addEventListener('pointercancel', stopDragging);

  // Two-finger scroll or pinch: move toward / away from what we're looking at
  const direction = new THREE.Vector3();
  domElement.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault(); // stop the page itself from scrolling or zooming
      if (!enabled) return;
      const pinchBoost = event.ctrlKey ? 5 : 1; // pinches arrive as small numbers
      const amount = -event.deltaY * ZOOM_SENSITIVITY * pinchBoost * Math.max(position.y, 20);
      position.addScaledVector(lookDirection(direction), amount);
      clampPosition();
    },
    { passive: false }
  );

  function update(dt) {
    if (!enabled) return;

    // Higher up, fly faster, so crossing the map always takes a similar time
    let speed = MAP_FLY_SPEED * Math.max(position.y, 25);
    if (isDown('ShiftLeft', 'ShiftRight')) speed *= MAP_FAST_MULTIPLIER;

    // WASD / arrows: fly level, relative to where the camera faces
    const forward = (isDown('KeyW', 'ArrowUp') ? 1 : 0) - (isDown('KeyS', 'ArrowDown') ? 1 : 0);
    const right = (isDown('KeyD', 'ArrowRight') ? 1 : 0) - (isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    const length = Math.hypot(forward, right);
    if (length > 0) {
      const step = (speed * dt) / length;
      position.x += (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * step;
      position.z += (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * step;
    }

    // Q / E: fly down / up
    const climb = (isDown('KeyE') ? 1 : 0) - (isDown('KeyQ') ? 1 : 0);
    position.y += climb * speed * dt;

    applyToCamera();
  }

  // Places the camera so it looks at ground point (x, z) from `distance` away.
  // facing: yaw in radians (0 = north). tilt: 0 = straight down, pi/2 = level.
  function lookAt(x, z, distance, facing = 0, tilt = 0.8) {
    yaw = facing;
    pitch = THREE.MathUtils.clamp(Math.PI / 2 - tilt, MIN_PITCH, MAX_PITCH);
    lookDirection(direction);
    position.set(x, 0, z).addScaledVector(direction, -distance);
    applyToCamera();
  }

  return {
    update,
    lookAt,
    get yaw() { return yaw; },
    get altitude() { return position.y; },
    set enabled(value) { enabled = value; dragging = false; },
    get enabled() { return enabled; },
  };
}
