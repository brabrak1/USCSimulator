// Riding Traveler: E by his statue on Hahn Plaza wakes him, he rears and leaps off the pedestal
// with the player on his back, and E again lets him go: he is dust, and a statue where he was.
//   gait.js   how his body moves          ride.js  speeds, jumping, walls, stairs
//   horse.js  the model made from the statue, and the coat     dust.js  the gold dust
// controls/walk-controls.js carries the player on him just as on the scooter.
import { STATUE_SPOTS } from '../../landmarks/statue-spots.js';
import { BOUNDS } from '../../projection.js';
import { createHorseRide, HORSE, WAKE } from './ride.js';
import { createHorse, holdStatue } from './horse.js';
import { createDust } from './dust.js';

const SPOT = STATUE_SPOTS.traveler, HELP = 9; // seconds the keys are shown after he lands
const ramp = (from, to, t) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); };
const BACK = ['Back on the pedestal. He saw nothing.', 'A statue again. He will not be answering questions.', 'He has a pose to hold.', 'Somebody has to stand there.'];

export function createTraveler({ scene, lighting, walkControls, character, ui, sfx, world }) {
  const ride = createHorseRide({ get collision() { return world.collision; }, get surfaces() { return world.surfaces; }, bounds: BOUNDS });
  const dust = createDust(scene), climb = { x: 0, y: 0, z: 0 };
  let horse = null, out = false, help = 0, cues = 0;

  const away = () => Math.hypot(walkControls.position.x - SPOT.x, walkControls.position.z - SPOT.z);
  const near = () => !walkControls.riding && walkControls.enabled && away() < HORSE.reach && Math.abs(walkControls.position.y) < 1.5;
  const statue = () => scene.getObjectByName(`statue: ${SPOT.name}`);

  function mount() {
    if (!near() || !statue()) return false;
    horse ??= createHorse({ scene, lighting });
    if (!horse) return false;
    const p = walkControls.position, to = ride.landing(SPOT);
    Object.assign(climb, { x: p.x, y: p.y, z: p.z });
    ride.wakeAt(SPOT, world.surfaces?.heightAt(to.x, to.z, SPOT.top, 0.3) ?? 0);
    if (!walkControls.mount(ride)) return false;
    out = true; cues = 0; help = HELP;
    holdStatue(scene, 'me', true);
    horse.show(true);
    sfx.wake();
    return true;
  }
  // Got off him, however that came about (E, the drone, DPS, a correction from the server)
  function vanish() {
    out = false;
    const h = ride.heading;
    dust.burst(horse, { vx: Math.sin(h) * 2.5, vz: Math.cos(h) * 2.5 });
    horse.show(false);
    holdStatue(scene, 'me', false);
    sfx.shimmer();
    ui.banner('Traveler has left you', BACK[Math.floor(Math.random() * BACK.length)]);
  }

  return {
    ride, spot: SPOT, mount,
    get offering() { return !!world.collision && near() && !!statue(); },
    get riding() { return walkControls.ride === ride; },
    // What the E prompt says while riding, or null
    get prompt() { return help > 0 && ride.waking === null ? '<kbd>E</kbd> Let him go<span class="gap">&nbsp;&nbsp; </span><kbd>Shift</kbd> Gallop<span class="gap">&nbsp;&nbsp; </span><kbd>Space</kbd> Jump' : null; },
    // Every frame, after the player has moved. dt: 0 while the game is paused
    update(dt) {
      dust.update(dt);
      if (!out) return;
      if (walkControls.ride !== ride) { vanish(); return; }
      const s = ride.state, t = ride.waking ?? Infinity;
      if (t === Infinity) help -= dt;
      // The sounds of waking, each once
      const due = [[0, () => { sfx.crack(1); ui.banner('Traveler lives', 'Hold on'); }], [WAKE.white[0] + 0.25, () => sfx.crack(0.7)], [WAKE.white[0] + 0.6, () => { sfx.crack(0.9); sfx.shimmer(); }], [WAKE.rear[0] + 0.1, () => sfx.whinny()], [WAKE.land, () => sfx.hoof(1.6)]];
      while (cues < due.length && t >= due[cues][0]) due[cues++][1]();
      horse.pose(dt, {
        x: s.x, y: s.y, z: s.z, heading: ride.heading, lean: ride.lean, slope: ride.slope, speed: ride.speed, steer: ride.steer, grounded: s.grounded, vy: s.vy,
        wake: ramp(...WAKE.white, t), live: ramp(WAKE.leap, WAKE.land, t), rear: ramp(WAKE.rear[0], WAKE.rear[0] + 0.45, t) * (1 - ramp(WAKE.leap - 0.35, WAKE.leap + 0.1, t)),
        onStep: (leg) => sfx.hoof(0.45 + Math.min(0.55, Math.abs(ride.speed) / 24) + (leg % 2 ? 0.1 : 0)),
      });
      if (s.landed && t === Infinity && s.landingSpeed > 3) sfx.hoof(1.4);
      const g = character.group;
      horse.seat(g, character.status.pelvis ?? 0.9);
      if (t < WAKE.up) { // swinging up onto his back
        const k = ramp(0, WAKE.up, t), up = Math.sin(k * Math.PI) * 0.5;
        g.position.set(climb.x + (g.position.x - climb.x) * k, climb.y + (g.position.y - climb.y) * k + up, climb.z + (g.position.z - climb.z) * k);
      }
    },
    get out() { return out; },
    get horse() { return horse; },
  };
}
