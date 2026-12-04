// The campus clock. One shared clock tells everything what time it is on
// campus: the sky today, lamps and student timetables later, and one day a
// server that keeps every player on the same time.
//
// The time is never added up frame by frame. It is worked out from an
// "anchor": a campus time, the real moment that time was set, and how fast
// campus time runs. So it cannot drift, and handing the same anchor to
// another computer gives it the same time.
//
// Campus time is separate from movement time: walking, jumping, and
// animation use real frame time, whatever the clock's speed.
// No drawing and no browser code: this runs the same in checks.
import { TIME } from './config.js';
import { daylightAt } from './daylight.js';

const DAY = 86400;

// now(): real seconds, from any steady source
export function createClock({ startHour = TIME.startHour, rate = TIME.rate, now = () => performance.now() / 1000 } = {}) {
  let anchor = { campus: startHour * 3600, real: now(), rate };
  const stops = new Set(); // why the clock is stopped right now: 'screen', 'help', 'hidden'...
  const listeners = { hour: [], part: [], lamps: [] };
  // Shared (multiplayer): the clock follows the server's anchor and never stops for this one browser;
  // reasons to pause are still remembered, and count again if it goes back to being this browser's own
  let shared = false;
  const stopped = () => stops.size > 0 && !shared;
  const seconds = () => (stopped() ? anchor.campus : anchor.campus + (now() - anchor.real) * anchor.rate);
  const hourOf = (s) => (((s % DAY) + DAY) % DAY) / 3600;
  const reanchor = (changes = {}) => { anchor = { campus: seconds(), real: now(), rate: anchor.rate, ...changes }; };
  let lastHour = Math.floor(seconds() / 3600), lastPart = daylightAt(hourOf(seconds())).part;
  let lampsOn = daylightAt(hourOf(seconds())).darkness >= TIME.lampsOn;

  const clock = {
    get seconds() { return seconds(); }, // campus seconds since midnight of the first day
    get hour() { return hourOf(seconds()); }, // 0 up to 24, with fractions: 16.5 is 4:30 p.m.
    get day() { return Math.floor(seconds() / DAY); },
    get rate() { return anchor.rate; },
    get paused() { return stopped(); },
    get shared() { return shared; },
    // How dark it is, 0 (day) to 1 (night); whether lamps should be lit; and which part of the day it is
    get darkness() { return daylightAt(clock.hour).darkness; },
    get lampsOn() { return lampsOn; },
    get part() { return daylightAt(clock.hour).part; }, // 'night' | 'dawn' | 'day' | 'sunset' | 'twilight'
    // "4:05 PM"
    label() {
      const minutes = Math.floor(clock.hour * 60 + 1e-6), h = Math.floor(minutes / 60) % 24, m = minutes % 60;
      return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
    },

    // Stop the clock for a reason, and start it again when every reason has
    // gone. Time picks up exactly where it stopped, however long that was.
    pause(reason = 'paused') { if (stops.has(reason)) return; if (!stopped() && !shared) reanchor(); stops.add(reason); },
    resume(reason = 'paused') { if (!stops.delete(reason)) return; if (!stops.size && !shared) anchor = { ...anchor, real: now() }; },
    // Follow a shared anchor ({ campus, real, rate }, real in this clock's own now() seconds) from now on: a
    // multiplayer server's time. Nothing pauses it. Called again whenever a better estimate of the server's time comes.
    share(value) { shared = true; anchor = { campus: value.campus, real: value.real, rate: value.rate }; },
    // Back to this browser's own clock (offline play), carrying on from the present moment
    unshare() { if (!shared) return; const s = seconds(); shared = false; anchor = { ...anchor, campus: s, real: now() }; },
    setRate(value) { reanchor({ rate: value }); },
    setHour(hour) { reanchor({ campus: clock.day * DAY + hour * 3600 }); lastHour = Math.floor(seconds() / 3600); check(false); },

    // Everything needed to put another clock on the same time (a future server sends this)
    get anchor() { return { ...anchor, paused: stopped() }; },
    set anchor(value) { anchor = { campus: value.campus, real: value.real, rate: value.rate }; },

    // on('hour', (hour, day) => ...), on('part', (part) => ...), on('lamps', (on) => ...). Returns a function that stops listening.
    on(event, fn) { listeners[event].push(fn); return () => { listeners[event] = listeners[event].filter((f) => f !== fn); }; },
    // Call once a frame: sends out the notices above when something has changed
    tick() { check(true); },
  };

  function check(announce) {
    const s = seconds(), light = daylightAt(hourOf(s));
    const hour = Math.floor(s / 3600);
    if (hour !== lastHour) { lastHour = hour; if (announce) for (const fn of listeners.hour) fn(((hour % 24) + 24) % 24, Math.floor(s / DAY)); }
    if (light.part !== lastPart) { lastPart = light.part; if (announce) for (const fn of listeners.part) fn(light.part); }
    // Lamps come on a little darker than they go off, so they never flicker at the boundary
    const wanted = lampsOn ? light.darkness > TIME.lampsOff : light.darkness >= TIME.lampsOn;
    if (wanted !== lampsOn) { lampsOn = wanted; for (const fn of listeners.lamps) fn(lampsOn); }
  }
  return clock;
}
