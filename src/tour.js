// Moves the camera through the intro's shots (tour-shots.js). It is the only
// thing steering the camera while it runs. Between shots the view fades to
// dark, the camera jumps, and the view fades back, so the camera never flies
// through buildings.
import * as THREE from 'three';

const FADE = 0.8; // seconds for each half of the fade between shots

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
    hooks.fadeIn(FADE);
    switching = false;
  }

  return {
    start() { running = true; paused = false; switching = false; show(0); },
    stop() { running = false; },
    // Call every frame with the seconds since the last frame
    update(dt) {
      if (!running || paused || still || switching) return;
      const shot = shots[index];
      time += dt;
      pose(shot, Math.min(time / shot.seconds, 1));
      if (time >= shot.seconds - FADE) next(); // start fading just before the move ends
    },
    set paused(value) { paused = value; },
    get paused() { return paused; },
    get running() { return running; },
    get shotIndex() { return index; },
    jumpTo(i) { show(i); }, // for testing
    pose,
  };
}
