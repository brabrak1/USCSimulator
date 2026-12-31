// The minigames built into the campus, and the only file the game itself
// (main.js) talks to:
//   bowling.js    ride the scooter into students: streaks and tiers
//   band.js       join the marching band on Hahn Plaza
//   chase.js      DPS comes after a long bowling streak
//   traveler/     E by Traveler's statue: he comes to life and you ride him
//   guard.js      an 8-bit game beside Tommy Trojan: keep the Bruins off him
// Each keeps its rules in a file of its own without drawing or page code
// (streak.js, rhythm.js, chase-rules.js, guard-rules.js), checked by scripts/check-minigames.mjs.
import { createMinigameUi } from './ui.js';
import { createSfx } from './sfx.js';
import { createBowling } from './bowling.js';
import { createBand } from './band.js';
import { createDpsChase } from './chase.js';
import { createGuardDuty } from './guard.js';
import { createTraveler } from './traveler/traveler.js';
import { TIERS } from './streak.js';

export function createMinigames({ scene, camera, lighting, hud, walkControls, character, scooter, students, minimap, muted = () => false }) {
  const world = { collision: null, surfaces: null };
  const ui = createMinigameUi({ hud, camera }), sfx = createSfx();
  const bowling = createBowling({ scene, students, ui, sfx, world, onHit: (hit) => chase.onHit(hit, TIERS[hit.tier].name) });
  const chase = createDpsChase({ scene, lighting, walkControls, ui, sfx, world, onCaught: () => bowling.end() });
  const guard = createGuardDuty({ scene, lighting, hud, walkControls, sfx });
  const band = createBand({ scene, camera, lighting, hud, walkControls, character, ui, sfx });
  const traveler = createTraveler({ scene, lighting, walkControls, character, ui, sfx, world });
  let enabled = false, sinceMap = 0;

  // The games' own keys (1 2, A S D F, X). The game's shortcuts stay out of the way while `busy`
  window.addEventListener('keydown', (event) => {
    if (!enabled || hud.helpOpen || event.metaKey || event.ctrlKey || event.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return;
    if (guard.key(event) || band.key(event)) { event.preventDefault(); return; }
    if (event.code === 'KeyX' && ui.cardOpen) { event.preventDefault(); ui.dismiss(); }
  });
  // The minigame E would start now. With the scooter at hand as well, E is for whichever is nearer.
  const offer = () => {
    if (!enabled || band.busy || guard.busy) return null;
    const horse = traveler.offering;
    if (chase.active && !horse) return null; // (nobody hides from DPS in the band; a getaway horse is another matter)
    const what = horse ? 'traveler' : band.offering ? 'band' : guard.offering ? 'guard' : null;
    if (!what || !scooter.offering) return what;
    const p = walkControls.position, far = (spot) => Math.hypot(spot.x - p.x, spot.z - p.z);
    return far(scooter.ride.state) < far({ band, guard, traveler }[what].spot) ? null : what;
  };

  return {
    setWorld(collision, surfaces) { world.collision = collision; world.surfaces = surfaces; },
    // The band or the arcade game has the keyboard: none of the game's shortcuts apply
    get busy() { return band.busy || guard.busy; },
    // A minigame's own E prompt is up
    get offering() { return offer() !== null; },
    // E. -> true if it was for a minigame
    interact() {
      if (traveler.riding) { walkControls.dismount(); return true; }
      const what = offer();
      if (what === 'traveler') return traveler.mount();
      if (what === 'band') band.offer(); else if (what === 'guard') guard.begin();
      return what !== null;
    },
    // Tab: may the player become the drone now?
    allowDrone() { if (!chase.active) return true; ui.banner('Airspace closed', 'DPS has a guy for that'); return false; },
    // The player has just moved (walk-controls.js setPeople): scooter hits, and the band's own bodies in the way
    moved(player) { if (walkControls.riding) bowling.strike(player, walkControls.ride); return band.contact(player); },
    // Every frame of exploring, after the player and the students. walking: on foot or riding; paused: help is open
    update(dt, { walking, paused = false }) {
      enabled = walking && !paused;
      sfx.muted = muted();
      if (paused) { ui.prompt(null); traveler.update(0); return; }
      traveler.update(dt);
      bowling.update(dt);
      band.update(walking ? dt : 0);
      guard.update(dt);
      chase.update(walking ? dt : 0, { streak: bowling.streak.hits });
      ui.update(dt);
      const what = offer();
      ui.prompt(traveler.riding ? traveler.prompt : what === 'traveler' ? '<kbd>E</kbd> Ride Traveler' : what === 'band' ? '<kbd>E</kbd> Play with the band' : what === 'guard' ? '<kbd>E</kbd> Guard Tommy Trojan' : null);
      if ((sinceMap += dt) > (chase.active ? 0.17 : 0.5)) { sinceMap = 0; minimap()?.setMarkers([...bowling.targets(walkControls.riding ? walkControls.position : null), { ...band.spot, color: '#FF6A5C', label: 'Marching band' }, { ...guard.spot, color: '#C78BFF', label: 'Guard duty' }, ...(traveler.out ? [] : [{ ...traveler.spot, color: '#FFC72C', label: 'Traveler' }]), ...chase.markers]); }
    },
    bowling, band, chase, guard, traveler, sfx, ui,
  };
}
