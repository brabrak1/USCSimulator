// The lighting looks a player can choose between (Settings, in the help
// panel). daylight.js says what the light is like at a campus time; a look
// makes it more dramatic: stronger sun, deeper and cooler shade, a glow round
// the sun, lit windows after dark, and for the two richer looks haze toward
// the sun and a finishing pass over the picture (light-effects.js).
// Pure arithmetic: no drawing, no clock. lighting.js applies the result.
import { LOOK } from './config.js';

export const LOOKS = [
  { id: 'golden', name: 'Golden Contrast', note: 'Fastest' },
  { id: 'cinematic', name: 'Cinematic Haze', note: 'Needs a faster graphics card' },
  { id: 'sunset', name: 'Trojan Sunset', note: 'Needs a faster graphics card' },
];
export const isLook = (id) => LOOKS.some((look) => look.id === id);

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
const smooth = (edge0, edge1, x) => { const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0))); return t * t * (3 - 2 * t); };

// How each look treats the light.
//   sun, sunColor, warm      how much stronger the sun is; the color it leans to, and how far
//   fill, fillColor, cool    how much of the sky's fill light is left (lower = deeper shade); its color, and how far
//   zenith                   the sky overhead, darkened color by color
//   horizon                  [color, how far]: the horizon's lean while the sun is low
//   glow, halo, glowColor    the glow along the horizon on the sun's side, and close round the sun
//   skyCurve                 how quickly the sky deepens with height (lower = sooner)
//   haze, hazeColor          air lit by the sun between the camera and far things
//   windows                  how brightly windows are lit at night
//   effects                  the finishing pass (light-effects.js); null = none, nothing extra is drawn
const SETTINGS = {
  golden: {
    sun: 1.35, sunColor: '#FFB040', warm: 0.6, fill: 0.52, fillColor: '#86B4F4', cool: 0.45, zenith: [0.45, 0.66, 0.9], horizon: ['#FFFFFF', 0],
    glow: 0.5, halo: 0.32, glowColor: '#FFB765', skyCurve: 0.62, haze: 0, hazeColor: '#FFDCB0', windows: 0.42, effects: null,
  },
  cinematic: {
    sun: 1.42, sunColor: '#FFB040', warm: 0.75, fill: 0.52, fillColor: '#86B4F4', cool: 0.55, zenith: [0.45, 0.66, 0.9], horizon: ['#FFFFFF', 0],
    glow: 0.8, halo: 0.3, glowColor: '#FFA950', skyCurve: 0.58, haze: 0.62, hazeColor: '#FCB36B', windows: 0.5,
    effects: { rays: 0.75, raysColor: '#FFAD57', bloom: 0.55, vignette: 0.32, contrast: 0.28, shadowTint: [0, 0.006, 0.02], lightTint: [0.012, 0, -0.03] },
  },
  sunset: {
    sun: 1.42, sunColor: '#FF8A42', warm: 0.8, fill: 0.6, fillColor: '#8288F0', cool: 0.7, zenith: [0.45, 0.52, 0.86], horizon: ['#FFAE80', 0.55],
    glow: 0.95, halo: 0.35, glowColor: '#FF7F48', skyCurve: 0.45, haze: 0.5, hazeColor: '#F28057', windows: 0.6,
    effects: { rays: 0.55, raysColor: '#FF8C4D', bloom: 0.6, vignette: 0.4, contrast: 0.38, shadowTint: [0.004, 0, 0.025], lightTint: [0.02, 0, -0.02] },
  },
};
const PREPARED = Object.fromEntries(Object.entries(SETTINGS).map(([id, s]) => [id, {
  ...s, sunColor: rgb(s.sunColor), fillColor: rgb(s.fillColor), glowColor: rgb(s.glowColor), hazeColor: rgb(s.hazeColor), horizon: [rgb(s.horizon[0]), s.horizon[1]],
  effects: s.effects && { ...s.effects, raysColor: rgb(s.effects.raysColor) },
}]));
const NIGHT_FILL = rgb('#5F7FE0'), MOONLIGHT = rgb('#9DB8FF'), DISC_HIGH = rgb('#FFF6DC'), DISC_LOW = rgb('#FFEBB0');

// light: from daylightAt (daylight.js). Returns the same description in this
// look, with `scene` added: everything the plain daylight has no word for.
export function applyLook(id, light) {
  const s = PREPARED[id] ?? PREPARED[LOOK.standard], height = light.sun.elevation, dark = light.darkness;
  const up = smooth(-4, 6, height); // the sun is shining
  const low = 1 - smooth(12, 40, height); // ...and is low enough to be golden
  const near = smooth(-6, 1, height), evening = 1 - smooth(14, 45, height); // its glow, which outlasts it a little
  const fill = light.fill.strength * mix(0.75, s.fill, up);
  const windows = s.windows * smooth(0.35, 0.95, dark);
  return {
    ...light,
    light: light.light.moon
      ? { ...light.light, strength: light.light.strength * LOOK.moon, color: MOONLIGHT }
      : { ...light.light, strength: light.light.strength * mix(1, s.sun, up), color: mix(light.light.color, s.sunColor, s.warm * (0.35 + 0.65 * low)) },
    // Never darker at night than the campus can be read in
    fill: { ...light.fill, strength: mix(fill, light.fill.strength * LOOK.nightFill, dark), sky: mix(mix(light.fill.sky, s.fillColor, s.cool), NIGHT_FILL, dark) },
    sky: { horizon: mix(light.sky.horizon, s.horizon[0], s.horizon[1] * near * evening), zenith: light.sky.zenith.map((v, i) => v * mix(1, s.zenith[i], up)) },
    scene: {
      sun: light.sun, // where the sun really is (light.light stays off the horizon, and turns into the moon)
      disc: { shown: smooth(-2.5, -0.5, height), color: mix(DISC_LOW, DISC_HIGH, smooth(3, 22, height)) },
      glow: s.glow * near * evening, halo: s.halo * near * (0.35 + 0.65 * evening), glowColor: s.glowColor, skyCurve: mix(s.skyCurve, 0.8, dark),
      haze: s.haze * near * (0.2 + 0.8 * evening), hazeColor: s.hazeColor,
      windows,
      effects: s.effects && { ...s.effects, rays: s.effects.rays * near * (0.3 + 0.7 * evening) },
    },
  };
}
