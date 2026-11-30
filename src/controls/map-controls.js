// Overhead map view.
//   click-drag = pan, two-finger scroll or pinch = zoom,
//   WASD / arrows = pan, Q/E = rotate, R/F = tilt
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { isDown } from './keys.js';
import { BOUNDS } from '../projection.js';
import { MAP_MIN_DISTANCE, MAP_MAX_DISTANCE } from '../config.js';

const MAX_TILT = Math.PI / 2 - 0.1; // a bit above the horizon
const MIN_TILT = 0.01; // almost straight down
const ROTATE_SPEED = 1.2; // radians per second
const TILT_SPEED = 0.8;
const PAN_SPEED = 0.8; // screen-heights per second, roughly

export function createMapControls(camera, domElement) {
  const orbit = new OrbitControls(camera, domElement);
  orbit.enableDamping = true;
  orbit.enableRotate = false; // rotating is done with Q/E/R/F instead
  orbit.screenSpacePanning = false; // pan along the ground, not the screen
  orbit.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  orbit.minDistance = MAP_MIN_DISTANCE;
  orbit.maxDistance = MAP_MAX_DISTANCE;
  orbit.maxPolarAngle = MAX_TILT;

  const offset = new THREE.Vector3();
  const spherical = new THREE.Spherical();

  // Places the camera looking at (x, z) from a distance.
  // rotation: 0 = north at the top of the screen. tilt: 0 = straight down.
  function lookAt(x, z, distance, rotation = 0, tilt = 0.8) {
    orbit.target.set(x, 0, z);
    spherical.set(distance, THREE.MathUtils.clamp(tilt, MIN_TILT, MAX_TILT), rotation);
    camera.position.setFromSpherical(spherical).add(orbit.target);
    orbit.update();
  }

  function update(dt) {
    if (!orbit.enabled) return;
    offset.copy(camera.position).sub(orbit.target);
    spherical.setFromVector3(offset);

    // Q/E rotate, R/F tilt
    if (isDown('KeyQ')) spherical.theta -= ROTATE_SPEED * dt;
    if (isDown('KeyE')) spherical.theta += ROTATE_SPEED * dt;
    if (isDown('KeyR')) spherical.phi -= TILT_SPEED * dt;
    if (isDown('KeyF')) spherical.phi += TILT_SPEED * dt;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi, MIN_TILT, MAX_TILT);

    // WASD / arrows pan, relative to which way the camera faces
    const forward = (isDown('KeyW', 'ArrowUp') ? 1 : 0) - (isDown('KeyS', 'ArrowDown') ? 1 : 0);
    const right = (isDown('KeyD', 'ArrowRight') ? 1 : 0) - (isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    if (forward || right) {
      const step = spherical.radius * PAN_SPEED * dt;
      const sin = Math.sin(spherical.theta);
      const cos = Math.cos(spherical.theta);
      orbit.target.x += (-sin * forward + cos * right) * step;
      orbit.target.z += (-cos * forward - sin * right) * step;
    }

    // Can't pan off the bounding box
    orbit.target.x = THREE.MathUtils.clamp(orbit.target.x, BOUNDS.minX, BOUNDS.maxX);
    orbit.target.z = THREE.MathUtils.clamp(orbit.target.z, BOUNDS.minZ, BOUNDS.maxZ);
    orbit.target.y = 0;

    camera.position.setFromSpherical(spherical).add(orbit.target);
    orbit.update();

    // Dragging can also push the target past the edge; pull it back
    const dx = THREE.MathUtils.clamp(orbit.target.x, BOUNDS.minX, BOUNDS.maxX) - orbit.target.x;
    const dz = THREE.MathUtils.clamp(orbit.target.z, BOUNDS.minZ, BOUNDS.maxZ) - orbit.target.z;
    if (dx || dz) {
      orbit.target.x += dx;
      orbit.target.z += dz;
      camera.position.x += dx;
      camera.position.z += dz;
    }
  }

  return {
    update,
    lookAt,
    get target() { return orbit.target; },
    get distance() { return camera.position.distanceTo(orbit.target); },
    set enabled(value) { orbit.enabled = value; },
    get enabled() { return orbit.enabled; },
  };
}
