// Moves the camera through the intro's shots (tour-shots.js). It is the only
// thing steering the camera while it runs. Between shots the view fades to
// dark, the camera jumps, and the view fades back, so the camera never flies
// through buildings.
import * as THREE from 'three';

const FADE = 0.4; // seconds for each half of the fade between shots

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
// Resolves once four frames in a row have come quickly, or after half a second on a slow computer
async function smooth() {
  const start = performance.now();
  let last = start, quick = 0;
  while (quick < 4 && last - start < 500) {
    await nextFrame();
    const now = performance.now();
    quick = now - last < 34 ? quick + 1 : 0;
    last = now;
  }
}

// hooks: { fadeOut(seconds) -> Promise, fadeIn(seconds), setCaption(text), prepareShot(shot) }
export function createTour(camera, shots, hooks, { still = false } = {}) {
  let index = 0, time = 0, running = false, paused = false, switching = false;
  const from = new THREE.Vector3(), to = new THREE.Vector3(), look = new THREE.Vector3(), lookTo = new THREE.Vector3(), aim = new THREE.Vector3();

  // Where the camera is `fraction` of the way through shot `shot`
  function pose(shot, fraction) {
    from.fromArray(shot.from); to.fromArray(shot.to);
    look.fromArray(shot.look); lookTo.fromArray(shot.lookTo ?? shot.look);
    camera.position.lerpVectors(from, to, fraction);
    camera.up.set(0, 1, 0); // level horizon
    camera.lookAt(aim.lerpVectors(look, lookTo, fraction));
  }

  function show(i) {
    index = i;
    time = 0;
    const shot = shots[index];
    pose(shot, still ? 0.5 : 0);
    hooks.prepareShot(shot); // tree detail and shadows for this place
    hooks.setCaption(shot.place);
  }

  async function next() {
    switching = true;
    await hooks.fadeOut(FADE);
    if (!running) return; // the visitor left during the fade
    show((index + 1) % shots.length);
    // The first frames of a new place can be slow: they are drawn in the dark, so the fade in never stutters
    await smooth();
    if (!running) return;
    hooks.fadeIn(FADE);
    switching = false;
  }

  return {
    start() { running = true; paused = false; switching = false; show(0); },
    stop() { running = false; },
    // Call every frame with the seconds since the last frame
    update(dt) {
      if (!running || paused || still) return;
      const shot = shots[index];
      time += dt;
      pose(shot, Math.min(time / shot.seconds, 1));
      if (!switching && time >= shot.seconds - FADE) next(); // the camera keeps gliding through the fade
    },
    set paused(value) { paused = value; },
    get paused() { return paused; },
    get running() { return running; },
    get shotIndex() { return index; },
    jumpTo(i) { show(i); }, // for testing
    pose,
  };
}
