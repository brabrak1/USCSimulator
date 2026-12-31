// Checks the campus clock, the day/night model, and the place-name rules,
// without a browser. Run with: node scripts/check-time.mjs   (part of npm run check)
import { createClock } from '../src/clock.js';
import { sunAt, daylightAt } from '../src/daylight.js';
import { LOOKS, applyLook, isLook } from '../src/lighting-looks.js';
import { createDiscovery, DISCOVERY } from '../src/discovery.js';
import { TIME, SUN, SKY, LOOK } from '../src/config.js';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }
const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

// ---------- the clock (driven here by a made-up real time) ----------
{
  let real = 100; const now = () => real;
  const clock = createClock({ now });
  const R = TIME.rate, HOUR_REAL = 3600 / R; // real seconds in a campus hour
  check('campus time starts at 4:00 p.m.', clock.hour === 16 && clock.label() === '4:00 PM' && clock.day === 0);
  check('campus time runs eight times as fast as real time', R === 8 && clock.rate === 8, R);
  real += HOUR_REAL;
  check('seven and a half real minutes are one campus hour', near(clock.hour, 17, 1e-9) && clock.label() === '5:00 PM');
  real += HOUR_REAL / 60;
  check('seven and a half real seconds are one campus minute', clock.label() === '5:01 PM');
  // Pausing: several reasons at once; time resumes exactly where it stopped
  clock.pause('help'); const stopped = clock.seconds; real += 500;
  check('time does not pass while paused', clock.seconds === stopped && clock.paused);
  clock.pause('hidden'); clock.resume('help'); real += 500;
  check('...and stays stopped until every reason has gone', clock.seconds === stopped && clock.paused);
  clock.resume('hidden');
  check('resuming continues from the same moment, with no jump', clock.seconds === stopped && !clock.paused);
  real += 10;
  check('...and then runs on', near(clock.seconds, stopped + 10 * R, 1e-6));
  clock.resume('never-paused'); clock.pause('x'); clock.pause('x'); clock.resume('x');
  check('pausing twice for the same reason, or resuming something never paused, changes nothing', !clock.paused && near(clock.seconds, stopped + 10 * R, 1e-6));
  // Changing the speed does not move the time; it only changes how fast it runs from now
  const before = clock.seconds; clock.setRate(600);
  check('changing the speed keeps the present time', near(clock.seconds, before, 1e-9));
  real += 6; check('at 600 times real time, six real seconds are a campus hour', near(clock.seconds, before + 3600, 1e-6));
  clock.setRate(R);
  // The anchor: another clock given the same anchor tells the same time
  const other = createClock({ now, startHour: 3 }); other.anchor = clock.anchor;
  real += 1234.5;
  check('a second clock given the same anchor tells the same time', near(other.seconds, clock.seconds, 1e-9) && other.label() === clock.label());
  // A day rolls over
  const midnight = createClock({ now, startHour: 23.5 }); real += HOUR_REAL;
  check('past midnight the day count goes up and the hour starts again', midnight.day === 1 && near(midnight.hour, 0.5, 1e-9) && midnight.label() === '12:30 AM');
  check('noon and midnight read 12', createClock({ now, startHour: 12 }).label() === '12:00 PM' && createClock({ now, startHour: 0 }).label() === '12:00 AM');
  // Notices
  const noticed = { hours: [], parts: [], lamps: [] };
  const day = createClock({ now, startHour: 16 });
  day.on('hour', (h) => noticed.hours.push(h)); day.on('part', (p) => noticed.parts.push(p)); const stop = day.on('lamps', (on) => noticed.lamps.push(on));
  for (let i = 0; i < 24 * 60; i++) { real += HOUR_REAL / 60; day.tick(); }
  check('each hour is announced once, in order', noticed.hours.length === 24 && noticed.hours[0] === 17 && noticed.hours.at(-1) === 16, noticed.hours.join(' '));
  check('the parts of the day follow each other in order', noticed.parts.join(' ') === 'sunset twilight night dawn day', noticed.parts.join(' '));
  check('lamps are asked on once in the evening and off once in the morning', noticed.lamps.join() === 'true,false', noticed.lamps.join());
  stop(); for (let i = 0; i < 24 * 60; i++) { real += HOUR_REAL / 60; day.tick(); }
  check('a listener that has stopped listening hears nothing more', noticed.lamps.length === 2);
  check('the clock offers how dark it is and whether lamps should be lit', createClock({ now, startHour: 12 }).darkness === 0 && !createClock({ now, startHour: 12 }).lampsOn && createClock({ now, startHour: 23 }).darkness === 1 && createClock({ now, startHour: 23 }).lampsOn);
  // Lamps do not flicker at the boundary: sweep slowly back and forth across it
  const edge = createClock({ now, startHour: 19 }); let flips = 0; edge.on('lamps', () => flips++);
  let lit = null; for (let h = 18.8; h < 19.4; h += 0.002) { edge.setHour(h); edge.tick(); if (edge.lampsOn && lit === null) lit = h; }
  for (let k = 0; k < 200; k++) { edge.setHour(lit - 0.01 + (k % 2) * 0.012); edge.tick(); }
  check('lamps come on once at dusk and do not flicker when the light hovers at the boundary', flips === 1 && edge.lampsOn, `${flips} changes`);
}

// ---------- the sun and the light ----------
{
  const start = sunAt(TIME.startHour), look = daylightAt(TIME.startHour);
  check('at 4:00 p.m. the sun is exactly where the campus was first lit from', near(start.azimuth, SUN.azimuth, 0.05) && near(start.elevation, SUN.elevation, 0.05), JSON.stringify(start));
  check('...and every color and strength is the original afternoon\'s', hex(look.sky.zenith) === SKY.zenith && hex(look.sky.horizon) === SKY.horizon && hex(look.fill.sky) === SKY.fill && hex(look.fill.ground) === SKY.groundBounce && hex(look.light.color) === SUN.color
    && look.light.strength === SUN.intensity && look.fill.strength === SUN.fillIntensity && look.exposure === SUN.exposure && look.darkness === 0 && look.stars === 0 && look.unlit === 1 && look.treeShadow === 1);
  check('the same holds through the middle of the day', [10, 12, 14, 15, 16.5].every((h) => hex(daylightAt(h).sky.zenith) === SKY.zenith && daylightAt(h).light.strength === SUN.intensity));
  const noon = sunAt(TIME.solarNoon);
  check('the sun is due south and highest at solar noon, rises in the east, sets in the west', near(noon.azimuth, 180, 0.01) && near(noon.elevation, 90 - TIME.latitude + TIME.declination, 0.01) && sunAt(7).azimuth < 100 && sunAt(18.5).azimuth > 260);
  const rise = [...Array(2400).keys()].map((i) => i / 100).find((h) => h > 3 && sunAt(h).elevation > 0), set = [...Array(2400).keys()].map((i) => i / 100).find((h) => h > 13 && sunAt(h).elevation < 0);
  check('sunrise and sunset fall where the settings say', near(rise, 6.72, 0.1) && near(set, 18.88, 0.1), `${rise} and ${set}`);
  // No steps anywhere in the day: walk it a campus minute at a time
  const parts = new Set(); let biggest = { what: '', by: 0 }, turnedLit = 0, darkest = Infinity, lightSwaps = 0, was = null;
  const value = (l) => ({ zenith: l.sky.zenith, horizon: l.sky.horizon, fill: l.fill.sky, bounce: l.fill.ground, fillStrength: [l.fill.strength / 2], sunStrength: [l.light.strength / 3], exposure: [l.exposure], stars: [l.stars], unlit: [l.unlit], shadow: [l.treeShadow], dark: [l.darkness] });
  const way = (l) => { const a = l.light.azimuth * Math.PI / 180, e = l.light.elevation * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
  for (let minute = 0; minute <= 1440; minute++) {
    const l = daylightAt(minute / 60); parts.add(l.part);
    darkest = Math.min(darkest, l.fill.strength + l.light.strength);
    if (was) {
      const a = value(was), b = value(l);
      for (const key of Object.keys(a)) for (let i = 0; i < a[key].length; i++) { const by = Math.abs(a[key][i] - b[key][i]); if (by > biggest.by) biggest = { what: `${key} at ${(minute / 60).toFixed(2)} h`, by }; }
      // The one moving light: while it is lit it turns smoothly; it may only change hands (sun to moon) while dark
      const p = way(was), q = way(l), turn = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) * 180 / Math.PI;
      if (Math.min(was.light.strength, l.light.strength) > 0.001) turnedLit = Math.max(turnedLit, turn);
      if (was.light.moon !== l.light.moon) { lightSwaps++; if (Math.max(was.light.strength, l.light.strength) > 0.001) turnedLit = 999; }
    }
    was = l;
  }
  check('every part of the day occurs', ['night', 'dawn', 'day', 'sunset', 'twilight'].every((p) => parts.has(p)), [...parts].join(' '));
  check('nothing about the light changes by more than a few percent in a campus minute', biggest.by < 0.05, `${biggest.what}: ${biggest.by.toFixed(3)}`);
  check('the sun or moon never jumps across the sky while it is lit', turnedLit < 1 && lightSwaps === 2, `${turnedLit.toFixed(2)} degrees in a minute; ${lightSwaps} hand-overs`);
  check('a low sun\'s light is kept off the horizon, so shadows fade instead of stretching', [6.8, 7, 18.5, 18.8].every((h) => daylightAt(h).light.elevation >= 8) && daylightAt(18.95).light.strength < 1 && daylightAt(19.2).light.strength === 0);
  const night = daylightAt(0.5);
  check('night is moonlit and readable, never black', night.light.moon && night.light.strength > 0.4 && night.fill.strength >= 0.6 && darkest >= 0.8 && night.light.elevation >= 28, `darkest total light ${darkest.toFixed(2)}`);
  check('night is clearly darker than day, with stars', night.fill.strength + night.light.strength < 0.35 * (SUN.intensity + SUN.fillIntensity) && night.stars === 1 && night.darkness === 1);
  check('painted tree shadows fade out before the sun sets and stay off by moonlight', daylightAt(18.8).treeShadow < 0.05 && night.treeShadow === 0 && daylightAt(9).treeShadow === 1);
  check('things with their own color are dimmed at night', night.unlit <= 0.25);
}

// ---------- the lighting looks, and the sun in the sky ----------
{
  check('the standard look is Golden Contrast, and it draws no finishing pass', LOOK.standard === 'golden' && isLook('golden') && !isLook('nonsense') && [0, 6, 12, 18, 20].every((h) => applyLook('golden', daylightAt(h)).scene.effects === null));
  check('an unknown look falls back to the standard one', JSON.stringify(applyLook('nonsense', daylightAt(17))) === JSON.stringify(applyLook(LOOK.standard, daylightAt(17))));
  for (const { id } of LOOKS) {
    const at = (h) => applyLook(id, daylightAt(h));
    const flat = (l) => [...l.sky.zenith, ...l.sky.horizon, ...l.fill.sky, ...l.fill.ground, ...l.light.color.map((c) => c * l.light.strength / 3), l.fill.strength / 2, l.light.strength / 3, l.exposure,
      l.scene.glow, l.scene.halo, l.scene.haze, l.scene.windows, l.scene.skyCurve, l.scene.disc.shown / 10, ...l.scene.disc.color, l.scene.effects?.rays ?? 0];
    let biggest = 0, when = 0, darkest = Infinity, was = flat(at(0));
    for (let m = 1; m <= 1440; m++) {
      const l = at(m / 60), now = flat(l);
      now.forEach((v, i) => { const by = Math.abs(v - was[i]); if (!(by <= biggest)) { biggest = by; when = m / 60; } });
      darkest = Math.min(darkest, l.fill.strength + l.light.strength); was = now;
    }
    check(`${id}: nothing changes by more than a few percent in a campus minute`, biggest < 0.05, `${biggest.toFixed(3)} at ${when.toFixed(2)} h`);
    const noon = at(12.8), night = at(0.5), plain = daylightAt(12.8);
    check(`${id}: the sun is stronger and the shade deeper than plain daylight`, noon.light.strength > plain.light.strength * 1.2 && noon.fill.strength < plain.fill.strength * 0.7);
    check(`${id}: night stays readable, and darker than day`, night.fill.strength >= 0.6 && night.light.strength > 0.4 && darkest >= 0.8 && night.fill.strength + night.light.strength < 0.35 * (noon.fill.strength + noon.light.strength), `darkest ${darkest.toFixed(2)}`);
    check(`${id}: windows are lit at night and never by day`, night.scene.windows > 0.3 && [8, 12, 16, 17.5].every((h) => at(h).scene.windows === 0));
    // The sun in the sky: up in the east, over the south at midday, down in the west, always moving on, gone at night
    check(`${id}: the sun crosses the sky from east to west with the clock`, at(7).scene.sun.azimuth < 100 && Math.abs(at(12.8).scene.sun.azimuth - 180) < 0.1 && at(18.5).scene.sun.azimuth > 260
      && [...Array(110).keys()].every((i) => at(7 + (i + 1) / 10).scene.sun.azimuth > at(7 + i / 10).scene.sun.azimuth));
    check(`${id}: the sun shows from sunrise to sunset and not at night`, [7, 10, 13, 16, 18.7].every((h) => at(h).scene.disc.shown === 1) && [0, 4, 6, 19.5, 22].every((h) => at(h).scene.disc.shown === 0));
    check(`${id}: sunlight comes from where the sun is seen`, [8, 10, 13, 16, 18].every((h) => { const l = at(h); return l.light.azimuth === l.scene.sun.azimuth && Math.abs(l.light.elevation - l.scene.sun.elevation) < 0.01; }));
  }
}

// ---------- place names ----------
{
  // Two buildings 16 m apart with doors facing each other, a third far off, and a plaza
  const places = () => [
    { id: 'a', name: 'Alpha Hall', code: 'AAA', points: [{ x: 0, z: 0 }] },
    { id: 'b', name: 'Beta Hall', code: 'BBB', points: [{ x: 16, z: 0 }] },
    { id: 'c', name: 'Gamma Library', code: 'GGG', landmark: true, points: [{ x: 200, z: 0 }, { x: 200, z: 20 }] },
    { id: 'p', name: 'The Plaza', ring: [{ x: 300, z: -30 }, { x: 360, z: -30 }, { x: 360, z: 30 }, { x: 300, z: 30 }] },
    { id: 'd', name: 'Delta Hall', code: 'DDD', points: [{ x: 330, z: 34 }] }, // its door opens onto the plaza
    { id: 'v', name: 'The Village', circle: { x: 500, z: 0, radius: 40 } },
  ];
  const run = (d, path, { step = 0.2, from = 0 } = {}) => { const out = []; let t = from; for (const [x, z, heading = 0] of path) { const place = d.update({ x, z, heading }, t); if (place) out.push([place.name, +t.toFixed(1)]); t += step; } return { out, t }; };
  const line = (x0, z0, x1, z1, speed = 3, step = 0.2) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (speed * step)); return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, Math.atan2(-(x1 - x0), -(z1 - z0))]); };
  const stand = (x, z, seconds, step = 0.2) => Array.from({ length: Math.ceil(seconds / step) }, () => [x, z, 0]);

  let d = createDiscovery(places());
  check('nothing is announced far from everything', run(d, stand(100, 100, 30)).out.length === 0);
  let r = run(d, line(-60, 0, -3, 0));
  check('a building is announced once on reaching its door', r.out.length === 1 && r.out[0][0] === 'Alpha Hall', JSON.stringify(r.out));
  // Standing between two close buildings for five minutes
  d = createDiscovery(places());
  r = run(d, stand(8, 3, 300));
  check('standing between two close buildings names each once and never flickers', r.out.length === 2 && new Set(r.out.map((o) => o[0])).size === 2, JSON.stringify(r.out));
  check('...one title at a time, the second only after the first has had its time', r.out[1][1] - r.out[0][1] >= DISCOVERY.gap - 0.2, JSON.stringify(r.out));
  // Pacing back and forth between them for five minutes
  d = createDiscovery(places());
  const pacing = []; for (let i = 0; i < 25; i++) pacing.push(...line(2, 3, 14, 3), ...line(14, 3, 2, 3));
  r = run(d, pacing);
  check('pacing between them does not repeat either name', r.out.length === 2, JSON.stringify(r.out));
  // Leaving and coming back
  d = createDiscovery(places());
  r = run(d, [...line(-40, 0, -3, 0), ...line(-3, 0, -20, 0), ...line(-20, 0, -3, 0)]);
  check('stepping back a little and returning does not repeat the name', r.out.length === 1, JSON.stringify(r.out));
  r = run(d, [...line(-3, 0, -80, 0), ...line(-80, 0, -3, 0)], { from: r.t });
  check('going well away and coming straight back is still too soon', r.out.length === 0, JSON.stringify(r.out));
  r = run(d, [...stand(-80, 0, DISCOVERY.cooldown), ...line(-80, 0, -3, 0)], { from: r.t });
  check('going well away and returning later announces it again', r.out.length === 1 && r.out[0][0] === 'Alpha Hall', JSON.stringify(r.out));
  r = run(d, stand(-3, 0, DISCOVERY.cooldown * 3), { from: r.t });
  check('staying put never repeats a name, however long', r.out.length === 0);
  // Areas
  d = createDiscovery(places());
  r = run(d, line(280, 0, 330, 0));
  check('walking into an area announces the area', r.out.length === 1 && r.out[0][0] === 'The Plaza', JSON.stringify(r.out));
  r = run(d, [...line(330, 0, 330, 21), ...stand(330, 21, 10)], { from: r.t });
  check('inside an area a building is not announced from a distance', r.out.length === 0, JSON.stringify(r.out));
  r = run(d, [...line(330, 21, 330, 28), ...stand(330, 28, 10)], { from: r.t });
  check('...but is, once the player is at its door', r.out.length === 1 && r.out[0][0] === 'Delta Hall', JSON.stringify(r.out));
  d = createDiscovery(places());
  r = run(d, [...line(330, 60, 330, 44), ...stand(330, 44, 10)]);
  check('from outside the area the same building is announced at the normal distance', r.out.length === 1 && r.out[0][0] === 'Delta Hall', JSON.stringify(r.out));
  r = run(d, [...line(330, 44, 330, 20), ...stand(330, 20, 10)], { from: r.t });
  check('...and walking on into the area then announces the area', r.out.length === 1 && r.out[0][0] === 'The Plaza', JSON.stringify(r.out));
  d = createDiscovery(places());
  check('a round area with no outline works the same', run(d, line(440, 0, 480, 0)).out[0]?.[0] === 'The Village');
  // Preferences between buildings
  const two = () => [{ id: 'x', name: 'Ahead Hall', points: [{ x: 0, z: -10 }] }, { id: 'y', name: 'Behind Hall', points: [{ x: 0, z: 9 }] }];
  check('of two buildings in reach, the one ahead is named first even if a little farther', createDiscovery(two()).update({ x: 0, z: 0, heading: 0 }, 0).name === 'Ahead Hall' && createDiscovery(two()).update({ x: 0, z: 0, heading: Math.PI }, 0).name === 'Behind Hall');
  const mark = () => [{ id: 'x', name: 'Plain Hall', points: [{ x: 9, z: 0 }] }, { id: 'y', name: 'Famous Library', landmark: true, points: [{ x: -12, z: 0 }] }];
  check('a landmark outranks an ordinary building a little nearer', createDiscovery(mark()).update({ x: 0, z: 0, heading: Math.PI / 2 * 0 + Math.PI / 2 }, 0).name === 'Famous Library');
  // Fast arrival (a bicycle later): neither skipped nor stacked
  d = createDiscovery(places());
  r = run(d, line(-80, 3, 60, 3, 9));
  check('riding past two buildings at 9 m/s names the first at once and does not stack a second title on it', r.out.length === 1 && r.out[0][0] === 'Alpha Hall', JSON.stringify(r.out));
  d = createDiscovery(places());
  r = run(d, [...line(120, 10, 215, 10, 9), ...stand(215, 10, 3)]);
  check('...and a fast arrival is not missed', r.out.length === 1 && r.out[0][0] === 'Gamma Library', JSON.stringify(r.out));
  d.reset(); check('starting over forgets what was announced', d.update({ x: 201, z: 10, heading: 0 }, 9999)?.name === 'Gamma Library');
}

console.log(failed ? `${failed} of ${count} time and place-name checks FAILED` : `${count} time and place-name checks passed.`);
process.exit(failed ? 1 : 0);
