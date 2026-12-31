// The electric scooter in the game. It only connects things:
//   ride.js                  where it is, summoning, riding physics, modes
//   model.js                 how it looks
//   ui/scooter-hud.js        the messages, prompts and the riding panel
//   controls/walk-controls   the rider: mount and dismount, the keys while riding
// B summons it (main.js first switches to walk mode from map view), E gets on
// and off, R changes mode while riding, Space jumps off. There is only ever one.
import { createScooterRide } from './ride.js';
import { createScooterModel } from './model.js';
import { createScooterHud } from '../ui/scooter-hud.js';
import { SCOOTER } from '../config.js';
import { BOUNDS } from '../projection.js';

const APPEAR = 0.3; // seconds it takes to pop into place when summoned
const PARKED_LEAN = -0.09; // radians it leans onto its kickstand (to the left) when parked

// walkControls: the rider; busy(x, z): someone stands there (no summoning onto them)
export function createScooter({ scene, lighting, hud, walkControls, busy = () => false }) {
  const world = { collision: null, surfaces: null, bounds: BOUNDS };
  const ride = createScooterRide(world);
  const ui = createScooterHud({ root: hud.root, stack: hud.stack, modes: SCOOTER.modes });
  let model = null, appear = 1, lastX = 0, lastZ = 0, summoned = false;

  function ensureModel() {
    if (model) return;
    model = createScooterModel();
    scene.add(model.group);
    lighting?.addShadows(model.group);
  }

  // B. -> true when it is there (summoned or moved), false with a notice when there is no room
  function summon() {
    if (walkControls.riding) { ui.notify(mine() ? 'Already riding: <kbd>E</kbd> to get off' : 'Not in front of the horse'); return false; }
    const result = ride.summon(walkControls.position, walkControls.yaw, busy);
    if (!result.ok) { ui.notify('No open ground for the scooter here'); return false; }
    ensureModel();
    appear = 0;
    lastX = ride.state.x; lastZ = ride.state.z;
    summoned = true;
    return true;
  }

  // Where the server has it (a correction): x, y, z, h as the server sent them, on the same floor
  function place(x, y, z, h) {
    if (walkControls.riding) return false;
    ride.place(x, z, h, y);
    ensureModel();
    lastX = ride.state.x; lastZ = ride.state.z;
    return true;
  }
  // The server has no scooter for this player (a correction): it is taken away, not summoned again
  function remove() { return !walkControls.riding && ride.remove(); }

  const mine = () => walkControls.ride === ride; // riding this (and not Traveler, minigames/traveler/)
  const canMount = () => !walkControls.riding && ride.canMount(walkControls.position);

  // E in walk mode: off if riding, on if within reach. -> true if it did either (then E asks no student)
  function interact() {
    if (mine()) { walkControls.dismount(); return true; }
    if (canMount()) return walkControls.mount(ride);
    return false;
  }

  // R while riding. -> the new mode, or null when not riding
  function cycleMode() { return mine() ? ride.cycleMode() : null; }

  // Every frame of exploring (after walkControls.update). walking: in walk mode; paused: help is open;
  // banner: the "Press B" message is due (main.js times it)
  function update(dt, { walking = false, paused = false, banner = false } = {}) {
    const riding = mine();
    if (!riding && ride.placed) ride.step(paused ? 0 : dt); // rolling on after a jump, or standing (gravity)
    if (model) model.group.visible = ride.placed;
    if (model && ride.placed) {
      const s = ride.state;
      appear = Math.min(1, appear + dt / APPEAR);
      const pop = 1 - Math.pow(1 - appear, 3);
      model.group.scale.setScalar(0.6 + 0.4 * pop);
      model.group.position.set(s.x, s.y, s.z);
      const parked = !riding && !ride.moving;
      model.group.rotation.set(0, ride.heading, parked ? PARKED_LEAN : ride.lean);
      model.setParked(parked);
      model.setSteer((riding ? ride.steer : 0) * 0.45 / (1 + Math.abs(ride.speed) / 3));
      // The wheels turn with the ground actually covered (forward or back)
      const along = (s.x - lastX) * Math.sin(ride.heading) + (s.z - lastZ) * Math.cos(ride.heading);
      model.roll(along);
      lastX = s.x; lastZ = s.z;
    }
    const prompt = !walking || paused ? null : riding ? 'riding' : canMount() ? 'mount' : null;
    ui.update(dt, { banner: banner && !summoned && !paused, prompt, riding: riding ? { modeIndex: ride.modeIndex, speed: ride.speed } : null });
    return { prompt };
  }

  return {
    summon, place, remove, interact, cycleMode, update, canMount,
    setWorld(collision, surfaces) { world.collision = collision; world.surfaces = surfaces; },
    get riding() { return mine(); },
    get placed() { return ride.placed; },
    get offering() { return canMount(); }, // the "Ride scooter" prompt is up: E is the scooter's, not a student's
    ride, ui,
    get model() { return model; },
  };
}
