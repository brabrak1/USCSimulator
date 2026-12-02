// Keeps the look of the campus in step with the campus clock: each frame it
// asks daylight.js what the light is like now and hands that to the lighting,
// the painted tree shadows, and the on-screen clock. It owns no state of its
// own beyond "what did I last apply".
import { daylightAt } from './daylight.js';

export function createDayNight({ clock, lighting, hud }) {
  let appliedHour = null, treeSun = { azimuth: null, elevation: 0, strength: 1 }, treesAt = 0, trees = null;

  function apply(force = false) {
    const hour = clock.hour;
    // The light changes too slowly to see within a twentieth of a campus minute
    if (!force && appliedHour !== null && Math.abs(hour - appliedHour) < 1 / 1200) return;
    appliedHour = hour;
    const light = daylightAt(hour);
    lighting.setDaylight(light);
    hud.setClock(clock.label(), light.darkness > 0.5);
    // Painted shadows of far-off trees: thousands of them, so only moved once
    // the sun has shifted noticeably, and not more than four times a second
    const now = performance.now();
    if (trees && (force || now - treesAt > 250)) {
      const turned = treeSun.azimuth === null || Math.abs(light.light.azimuth - treeSun.azimuth) > 1.2 || Math.abs(light.light.elevation - treeSun.elevation) > 0.8 || Math.abs(light.treeShadow - treeSun.strength) > 0.04;
      if (force || turned) {
        treeSun = { azimuth: light.light.azimuth, elevation: light.light.elevation, strength: light.treeShadow };
        treesAt = now;
        trees.setSun(treeSun.azimuth, treeSun.elevation, treeSun.strength);
      }
    }
  }

  return {
    // Call once a frame
    update() { clock.tick(); apply(); },
    // A campus has just been loaded: its trees' painted shadows join in
    setTrees(next) { trees = next; treeSun.azimuth = null; apply(true); },
    refresh: () => apply(true),
  };
}
