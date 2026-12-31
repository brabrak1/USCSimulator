// Smooth movement for another player: their updates arrive a few times a
// second, a little irregularly, so they are drawn a short time in the past,
// between the two updates around that moment. The delay follows how often
// this player's updates actually arrive (often when near, less often far
// away). A move longer than `snap` meters between two updates is a jump (a
// spawn or a correction) and is shown as one, not as a glide. After the
// newest update the player holds still (or, with `extrapolate`, carries on
// briefly). No drawing: remote-avatars.js draws what this gives.
const lerp = (a, b, k) => a + (b - a) * k;
const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// settings: { delayMin, delayMax, snap, extrapolate } (NET.view); through(a, b): true when that
// move was a door or an elevator (a jump too)
export function createTrack(settings, size = 24) {
  const samples = []; // { t (server seconds), x, y, z, h, m, g, vy, l }, oldest first
  let interval = 1 / 15, delay = settings.delayMin * 1.5;

  return {
    // A state at server time t (seconds). Older than the newest: ignored
    push(t, s) {
      const last = samples.at(-1);
      if (last && t <= last.t) { if (t === last.t) Object.assign(last, s, { t }); return; }
      if (last) interval += (Math.min(0.6, t - last.t) - interval) * 0.25; // how often updates come (long pauses count as 0.6 s)
      samples.push({ t, x: s.x, y: s.y, z: s.z, h: s.h, m: s.m, g: s.g, vy: s.vy, l: s.l });
      if (samples.length > size) samples.shift();
    },
    // The state to draw at server time `now`, into out. dt: real seconds since the last call (the delay eases).
    // -> out, with out.jumped true when this call crossed a jump
    sample(now, out, dt = 0) {
      const wanted = Math.min(settings.delayMax, Math.max(settings.delayMin, interval * 1.6 + 0.04));
      delay += (wanted - delay) * Math.min(1, dt * 2);
      const t = now - delay;
      out.jumped = false;
      if (!samples.length) return out;
      while (samples.length > 2 && samples[1].t <= t) samples.shift(); // keep the pair around t (and the one before)
      let a = samples[0], b = samples[1];
      if (!b || t <= a.t) { copy(out, t <= a.t ? a : samples.at(-1)); return out; }
      if (t >= b.t) {
        const last = samples.at(-1), prev = samples.at(-2);
        copy(out, last);
        const over = t - last.t;
        if (settings.extrapolate > 0 && prev && over < settings.extrapolate && last.t - prev.t < 0.3 && last.m === prev.m) {
          const k = over / (last.t - prev.t);
          out.x = last.x + (last.x - prev.x) * k; out.z = last.z + (last.z - prev.z) * k; out.y = last.y + (last.y - prev.y) * k;
        }
        return out;
      }
      const apart = Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y), far = apart > settings.snap || (apart > 1.2 && !!settings.through?.(a, b));
      const k = (t - a.t) / (b.t - a.t);
      if (far) { copy(out, a); return out; } // a jump: hold, then appear at b
      out.x = lerp(a.x, b.x, k); out.y = lerp(a.y, b.y, k); out.z = lerp(a.z, b.z, k);
      out.h = lerpAngle(a.h, b.h, k); out.l = lerp(a.l, b.l, k); out.vy = lerp(a.vy, b.vy, k);
      out.m = a.m; out.g = a.g; // the mode changes when the update that changed it is reached
      return out;
    },
    // A jump from one update to the next (a respawn): the newest becomes the only one
    reset() { if (samples.length > 1) samples.splice(0, samples.length - 1); },
    get delay() { return delay; },
    get newest() { return samples.at(-1) ?? null; },
    get length() { return samples.length; },
  };
}
function copy(out, s) { out.x = s.x; out.y = s.y; out.z = s.z; out.h = s.h; out.m = s.m; out.g = s.g; out.vy = s.vy; out.l = s.l; }
