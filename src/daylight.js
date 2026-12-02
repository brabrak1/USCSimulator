// What the light is like at a given campus time: where the sun (or the
// moon) stands, and the colors and strengths of sky, sun, fill light, and
// fog. Everything is a smooth function of how high the sun is, so dawn,
// day, sunset, twilight, and night run into each other with no steps.
// Pure arithmetic: no drawing, no clock. lighting.js applies the result.
import { TIME, SKY, SUN } from './config.js';

const RAD = Math.PI / 180;
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];
const smooth = (edge0, edge1, x) => { const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0))); return t * t * (3 - 2 * t); };

// Where the sun is at a campus hour. azimuth: compass degrees (0 north, 90
// east, 180 south, 270 west); elevation: degrees above the horizon (negative = below).
export function sunAt(hour) {
  const lat = TIME.latitude * RAD, dec = TIME.declination * RAD, angle = (hour - TIME.solarNoon) * 15 * RAD;
  const elevation = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(angle));
  const azimuth = Math.atan2(Math.sin(angle), Math.cos(angle) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI;
  return { azimuth: ((azimuth / RAD) % 360 + 360) % 360, elevation: elevation / RAD };
}

// The look at set heights of the sun, from full day down to full night.
// The top row is the afternoon the campus was first lit for (SKY and SUN in config.js).
const KEYS = [
  { at: 22, zenith: SKY.zenith, horizon: SKY.horizon, sun: SUN.color, sunStrength: SUN.intensity, fill: SKY.fill, bounce: SKY.groundBounce, fillStrength: SUN.fillIntensity, exposure: SUN.exposure },
  { at: 8, zenith: '#7FA8DE', horizon: '#F1DCC0', sun: '#FFC686', sunStrength: 2.7, fill: '#DCDCE2', bounce: '#C2A88C', fillStrength: 1.38, exposure: 1.0 },
  { at: 1, zenith: '#5F78B8', horizon: '#F3AE78', sun: '#FF9856', sunStrength: 1.4, fill: '#C3B6C8', bounce: '#8C7268', fillStrength: 1.1, exposure: 1.02 },
  { at: -2.5, zenith: '#46599E', horizon: '#C98A7C', sun: '#FF8850', sunStrength: 0, fill: '#AEA6C6', bounce: '#6A5A62', fillStrength: 1.15, exposure: 1.05 },
  { at: -7, zenith: '#222F66', horizon: '#5F5A86', sun: '#FF8850', sunStrength: 0, fill: '#8F98C8', bounce: '#3E4258', fillStrength: 1.05, exposure: 1.1 },
  { at: -13, zenith: '#0C1632', horizon: '#232F52', sun: '#FF8850', sunStrength: 0, fill: '#8EA2DA', bounce: '#2E3750', fillStrength: 0.78, exposure: 1.15 },
].map((k) => ({ ...k, zenith: rgb(k.zenith), horizon: rgb(k.horizon), sun: rgb(k.sun), fill: rgb(k.fill), bounce: rgb(k.bounce) }));
const MOON = { color: rgb('#B9C9F5'), strength: 0.62 };

const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
function lookAt(elevation) {
  if (elevation >= KEYS[0].at) return KEYS[0];
  if (elevation <= KEYS.at(-1).at) return KEYS.at(-1);
  const i = KEYS.findIndex((k) => elevation > k.at), above = KEYS[i - 1], below = KEYS[i];
  const t = smooth(0, 1, (above.at - elevation) / (above.at - below.at));
  return Object.fromEntries(Object.keys(above).map((key) => [key, mix(above[key], below[key], t)]));
}

// Everything about the light at this campus hour. Colors are [r, g, b], 0 to 1, as displayed.
export function daylightAt(hour) {
  const sun = sunAt(hour), look = lookAt(sun.elevation), morning = (((hour - TIME.solarNoon) % 24) + 24) % 24 > 12;
  // The moon takes over only after the sun's light has gone completely, so the
  // one moving light never jumps while it is lit. A full moon, opposite the sun.
  const moonStrength = smooth(-7.5, -12.5, sun.elevation), moon = sunAt(hour + 12);
  const byMoon = moonStrength > 0;
  const light = byMoon
    ? { azimuth: moon.azimuth, elevation: Math.max(28, moon.elevation), color: MOON.color, strength: MOON.strength * moonStrength, moon: true }
    // A low sun's light is kept from skimming the ground: shadows fade out rather than stretching to the horizon
    : { azimuth: sun.azimuth, elevation: Math.max(8, sun.elevation), color: look.sun, strength: look.sunStrength, moon: false };
  const darkness = smooth(4, -9, sun.elevation);
  const part = sun.elevation > 9 ? 'day' : sun.elevation > -1.5 ? (morning ? 'dawn' : 'sunset') : sun.elevation > -10 ? (morning ? 'dawn' : 'twilight') : 'night';
  return {
    hour, sun, moon, light, part, darkness,
    sky: { zenith: look.zenith, horizon: look.horizon },
    fill: { sky: look.fill, ground: look.bounce, strength: look.fillStrength },
    exposure: look.exposure,
    stars: smooth(-4, -11, sun.elevation), // 0 none ... 1 all out
    moonShown: smooth(-5, -10, sun.elevation),
    // How brightly things that carry their own color (lettering, fountain spray) should show, so they do not glow at night
    unlit: mix(1, 0.2, smooth(6, -10, sun.elevation)),
    // Painted shadows of far-off trees: the direction they fall and how strong they are
    treeShadow: byMoon ? 0 : smooth(2, 14, sun.elevation),
  };
}
