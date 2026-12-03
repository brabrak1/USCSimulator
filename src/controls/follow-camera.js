// Keeps the camera on a character: behind and above it (third person) or at
// its eyes (first person). It is told where the character is and which way
// the viewer is looking; it does not read input or move anyone.
import * as THREE from 'three';
import { EYE_HEIGHT, CAMERA_BACK, CAMERA_UP } from '../config.js';

export const PIVOT_HEIGHT = 1.45; // the third-person camera orbits this point on the character
export const CAMERA_DISTANCE = Math.hypot(CAMERA_BACK, CAMERA_UP - PIVOT_HEIGHT);
export const DEFAULT_PITCH = Math.atan2(CAMERA_UP - PIVOT_HEIGHT, CAMERA_BACK);
const CAMERA_RADIUS = 0.25; // keeps the camera this far from walls
const HEIGHT_FOLLOW = 9; // how quickly the camera follows height changes (lower = gentler on stairs)

// options.distance: how far the third-person camera stays back (the drone's is closer than a walker's)
export function createFollowCamera(camera, { distance: farthest = CAMERA_DISTANCE } = {}) {
  let distance = farthest;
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
    const pivotY = baseY + PIVOT_HEIGHT;
    const back = Math.cos(view.pitch) * farthest, rise = Math.sin(view.pitch) * farthest;
    const wantX = target.x - forwardX * back, wantZ = target.z - forwardZ * back;
    // If something solid is in the way of the line from the character to the
    // camera, pull the camera in closer. Heights count: a low wall under the
    // line, or an arch's opening it passes through, does not.
    let allowed = farthest;
    if (collision) {
      const hit = collision.raycast(target.x, target.z, wantX, wantZ, pivotY, pivotY + rise, CAMERA_RADIUS);
      if (hit < 1) allowed = Math.max(0.05, hit * farthest - CAMERA_RADIUS);
    }
    // Something overhead (a deck, a tunnel roof, a covered walk): keep the camera under it
    const overhead = (x, z) => Math.min(surfaces?.ceilingAbove(x, z, pivotY) ?? Infinity, collision?.ceilingAt?.(x, z, CAMERA_RADIUS, pivotY) ?? Infinity);
    const roof = overhead(target.x, target.z);
    if (rise > 0 && pivotY + rise > roof - 0.25) allowed = Math.min(allowed, Math.max(0.05, (roof - 0.25 - pivotY) / Math.sin(view.pitch)));
    // Pull in instantly, ease back out smoothly
    distance = allowed < distance ? allowed : distance + (allowed - distance) * Math.min(1, dt * 6);

    let camX = target.x - forwardX * Math.cos(view.pitch) * distance;
    let camZ = target.z - forwardZ * Math.cos(view.pitch) * distance;
    let camY = pivotY + Math.sin(view.pitch) * distance;
    if (collision) ({ x: camX, z: camZ } = collision.resolve(camX, camZ, CAMERA_RADIUS, camY - CAMERA_RADIUS, camY + CAMERA_RADIUS));
    // Never under the ground, a terrace, a stair, or a deck below the camera; never above a roof over it
    const floor = (surfaces?.heightAt(camX, camZ, camY, 0) ?? 0) + 0.3;
    camY = Math.min(Math.max(floor, camY), Math.max(floor, overhead(camX, camZ) - 0.25));
    camera.position.set(camX, camY, camZ);
    lookTarget.set(target.x, pivotY, target.z);
    camera.lookAt(lookTarget);
    return distance < 0.7; // squeezed right up against the character: hide it so we don't see its insides
  }

  return {
    update,
    reset(y = 0) { distance = farthest; baseY = y; },
    // How far back the third-person camera stays (the drone's camera eases to the walker's while landing)
    setDistance(d) { farthest = d; },
    get distance() { return distance; },
  };
}
