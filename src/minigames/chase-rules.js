// The DPS chase's rules: when it starts, how many officers come, and what it
// takes to get away or be caught. No drawing, sound or page code (chase.js).
export const CHASE = {
  name: 'Wanted by DPS', // the bowling tier (streak.js) that starts it
  units: 4, // officers at most
  every: 16, // seconds until another joins
  hitsPer: 3, // ...or this many more students hit
  sight: 60, // meters an officer can see
  hide: 7, // seconds out of everyone's sight to get away
  grace: 5, // seconds at the start in which hiding does not count yet
  shift: 60, // seconds until their shift is over
  grab: 2.7, // meters: this close, an officer has a hand on you
  hold: 1.2, // seconds of that to be caught (half as long when standing still)
};

export function createChase(rules = CHASE) {
  let time = 0, hits = 0, hidden = 0, held = 0, over = null;
  return {
    hit() { hits++; },
    // How many officers should be after the player by now
    get units() { return Math.min(rules.units, 1 + Math.floor(time / rules.every) + Math.floor(hits / rules.hitsPer)); },
    // seen: an officer sees the player; nearest: meters to the nearest one; speed: the player's, m/s
    // -> 'caught', 'hidden' or 'shift' in the frame it ends, else null
    update(dt, { seen, nearest, speed }) {
      if (over) return null;
      time += dt;
      held = nearest < rules.grab ? held + dt * (speed < 2 ? 2 : 1) : Math.max(0, held - dt * 0.8);
      hidden = seen || time < rules.grace ? 0 : hidden + dt;
      if (held >= rules.hold) over = 'caught';
      else if (hidden >= rules.hide) over = 'hidden';
      else if (time >= rules.shift) over = 'shift';
      return over;
    },
    get time() { return time; }, get hits() { return hits; },
    get held() { return Math.min(1, held / rules.hold); }, // 0..1: how nearly caught
    get hidden() { return Math.min(1, hidden / rules.hide); }, // 0..1: how nearly away
    get left() { return Math.max(0, rules.shift - time); },
  };
}

// How fast an officer may go: they catch up from afar, creep up on Eco from close by, and
// fall back slowly from the faster modes. speed: the player's; away: meters between them
export const officerSpeed = (speed, away) => Math.max(9, Math.min(28, Math.abs(speed) * 0.92 + (away > 16 ? 5 : 1.2)));

// The citation: [[what for, dollars]]
export function citation({ hits, time, horse = false }) {
  return [
    horse ? ['Unregistered horse', 175] : ['Riding in a walk zone', 75],
    [`Launching ${hits} ${hits === 1 ? 'student' : 'students'}`, hits * 40],
    ['Making officers jog', Math.round(time) * 2],
    ['Convenience fee', 14.95],
  ];
}
