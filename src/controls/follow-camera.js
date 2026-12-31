// Keeps the camera on a character: behind and above it (third person) or at
// its eyes (first person). Scrolling moves it nearer or farther (zoomBy), and all
// the way in becomes first person. It is told where the character is and which way
// the viewer is looking; it does not read input or move anyone.
import * as THREE from 'three';
import { EYE_HEIGHT, CAMERA_BACK, CAMERA_UP } from '../config.js';

export const PIVOT_HEIGHT = 1.45; // the third-person camera orbits this point on the character
export const CAMERA_DISTANCE = Math.hypot(CAMERA_BACK, CAMERA_UP - PIVOT_HEIGHT);
export const DEFAULT_PITCH = Math.atan2(CAMERA_UP - PIVOT_HEIGHT, CAMERA_BACK);
const CAMERA_RADIUS = 0.25; // keeps the camera this far from walls
const FIRST_PERSON_AT = 0.9; // meters: scrolled closer than this, the view becomes first person
const NEAREST = 1.3; // the closest third-person view, where scrolling back out of first person begins
const FARTHEST = 3; // scrolled all the way out, the camera is this many times its usual distance away
const STAY_IN = 1.6; // scrolling out of first person takes this much zoom, so a slight touch does not leave it
const ZOOM_RATE = 14; // how quickly the camera glides to where it was scrolled
const HEIGHT_FOLLOW = 9; // how quickly the camera follows height changes (lower = gentler on stairs)

// options.distance: how far the third-person camera stays back before any scrolling (the drone's is closer than a walker's)
// options.lift: how much higher the eyes are than the point orbited; the camera rises by it as it closes in
export function createFollowCamera(camera, { distance: usual = CAMERA_DISTANCE, lift = EYE_HEIGHT - PIVOT_HEIGHT } = {}) {
  let distance = usual;
  let zoom = 1, zoomNow = 1; // times the usual distance: as scrolled to, and on its way there
  let glide = 0; // meters the camera is still behind the eyes, just after scrolling into first person
  let leaving = 1; // zoom gathered so far towards scrolling out of first person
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

    zoomNow += (zoom - zoomNow) * Math.min(1, dt * ZOOM_RATE);
    if (view.firstPerson) {
      glide = glide < 0.01 ? 0 : glide * Math.exp(-dt * ZOOM_RATE);
      const level = Math.cos(view.pitch), down = Math.sin(view.pitch);
      const x = target.x - forwardX * level * glide, z = target.z - forwardZ * level * glide;
      const eye = baseY + EYE_HEIGHT - lift * Math.min(1, glide) + down * glide;
      camera.position.set(x, eye, z);
      lookTarget.set(x + forwardX * level, eye - down, z + forwardZ * level);
      camera.lookAt(lookTarget);
      return glide < 0.7;
    }
    const farthest = usual * zoomNow;

    // Where the camera would like to be: behind and above the character
    const pivotY = baseY + PIVOT_HEIGHT + lift * (1 - Math.min(1, distance));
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

  // Scrolled: `factor` times as far away (below 1 = closer). -> whether the view is now first person
  function zoomBy(factor, firstPerson) {
    if (firstPerson) {
      leaving = Math.max(1, leaving * factor);
      if (leaving < STAY_IN) return true;
      leaving = 1;
      zoom = zoomNow = NEAREST / usual;
      distance = glide; // eases out from the eyes
      return false;
    }
    // Closer than a wall already holds the camera: from there, so indoors the first scroll in counts
    const from = factor < 1 ? Math.min(usual * zoom, distance) : usual * zoom;
    const wanted = from * factor;
    if (factor < 1 && wanted < FIRST_PERSON_AT) {
      glide = distance; leaving = 1;
      zoom = zoomNow = 1; // V steps back out to the usual distance
      return true;
    }
    zoom = Math.min(FARTHEST, Math.max(FIRST_PERSON_AT, wanted) / usual);
    return false;
  }

  return {
    update, zoomBy,
    reset(y = 0) { zoomNow = zoom; distance = usual * zoom; glide = 0; leaving = 1; baseY = y; },
    // How far back the third-person camera stays before scrolling (the drone's camera eases to the walker's while landing)
    setDistance(d) { usual = d; },
    // Times the usual distance, as scrolled to (handed over between the walker's camera and the drone's)
    get zoom() { return zoom; },
    set zoom(value) { zoom = zoomNow = value; },
    get distance() { return distance; },
  };
}
