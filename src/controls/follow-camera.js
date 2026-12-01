// Keeps the camera on a character: behind and above it (third person) or at
// its eyes (first person). It is told where the character is and which way
// the viewer is looking; it does not read input or move anyone.
import * as THREE from 'three';
import { EYE_HEIGHT, CAMERA_BACK, CAMERA_UP } from '../config.js';

const PIVOT_HEIGHT = 1.45; // the third-person camera orbits this point on the character
export const CAMERA_DISTANCE = Math.hypot(CAMERA_BACK, CAMERA_UP - PIVOT_HEIGHT);
export const DEFAULT_PITCH = Math.atan2(CAMERA_UP - PIVOT_HEIGHT, CAMERA_BACK);
const CAMERA_RADIUS = 0.25; // keeps the camera this far from walls
const HEIGHT_FOLLOW = 9; // how quickly the camera follows height changes (lower = gentler on stairs)

export function createFollowCamera(camera) {
  let distance = CAMERA_DISTANCE;
  let baseY = 0; // the character's height as the camera sees it: smoothed, so single steps do not jolt
  const lookTarget = new THREE.Vector3();

  // target: { x, y, z } feet position. view: { yaw, pitch, firstPerson }.
  // world: { collision, surfaces } (both optional).
  // Returns true when the camera is so close that the character should be hidden.
  function update(dt, target, view, world = {}) {
    const { collision, surfaces } = world;
    baseY += (target.y - baseY) * Math.min(1, dt * HEIGHT_FOLLOW);
    if (Math.abs(target.y - baseY) > 3) baseY = target.y; // a big jump in height (moved elsewhere): no slow glide
    const forwardX = -Math.sin(view.yaw), forwardZ = -Math.cos(view.yaw);

    if (view.firstPerson) {
      const eye = baseY + EYE_HEIGHT;
      camera.position.set(target.x, eye, target.z);
      lookTarget.set(target.x + forwardX * Math.cos(view.pitch), eye - Math.sin(view.pitch), target.z + forwardZ * Math.cos(view.pitch));
      camera.lookAt(lookTarget);
      return true;
    }

    // Where the camera would like to be: behind and above the character
    const back = Math.cos(view.pitch) * CAMERA_DISTANCE;
    const wantX = target.x - forwardX * back, wantZ = target.z - forwardZ * back;
    // If a wall is in the way, pull the camera in closer
    let allowed = CAMERA_DISTANCE;
    if (collision) {
      const hit = collision.raycast(target.x, target.z, wantX, wantZ);
      if (hit < 1) allowed = Math.max(0.05, hit * back - CAMERA_RADIUS) / Math.cos(view.pitch);
    }
    // Pull in instantly, ease back out smoothly
    distance = allowed < distance ? allowed : distance + (allowed - distance) * Math.min(1, dt * 6);

    let camX = target.x - forwardX * Math.cos(view.pitch) * distance;
    let camZ = target.z - forwardZ * Math.cos(view.pitch) * distance;
    if (collision) ({ x: camX, z: camZ } = collision.resolve(camX, camZ, CAMERA_RADIUS));
    // Never under the ground, a terrace, or a stair
    const floor = (surfaces?.heightAt(camX, camZ) ?? 0) + 0.3;
    const camY = Math.max(floor, baseY + PIVOT_HEIGHT + Math.sin(view.pitch) * distance);
    camera.position.set(camX, camY, camZ);
    lookTarget.set(target.x, baseY + PIVOT_HEIGHT, target.z);
    camera.lookAt(lookTarget);
    return distance < 0.7; // squeezed right up against the character: hide it so we don't see its insides
  }

  return {
    update,
    reset(y = 0) { distance = CAMERA_DISTANCE; baseY = y; },
  };
}
