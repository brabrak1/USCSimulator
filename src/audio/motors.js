// The electric motors: the scooter's whirr and the drone's hum, made live (no files) so that their pitch follows
// the speed exactly. Yours and those of other players near you (sound.js says where each is heard from).
//   scooter  a hub motor: its note is the rate its magnets pass the coils, so it climbs with the speed, staying a low
//            hum; louder pulling away, softer coasting, over the hiss of the tires. Silent standing still.
//            It shifts like a car: the note climbs, the power lets go for a moment with a soft clunk, and the note
//            starts again lower in the next gear.
//   drone    four rotors, never quite at the same speed, so they beat against each other: a low, quiet hum that
//            rises a little with the speed and the climb, and a breath of air under it.
const LEVEL = { scooter: 0.0055, drone: 0.018 }; // how loud at their loudest
const NEAR = { scooter: 4, drone: 4 }; // meters within which each is at full level
const MOST = 6; // motors heard at once
const TOP = 30, FAST = 24; // m/s: the scooter's and the drone's top speeds
const PULL = 8; // m/s each second that counts as pulling hard
const GEARS = [{ to: 5, note: 38 }, { to: 10, note: 19 }, { to: 16, note: 12 }, { to: 23, note: 8.4 }, { to: Infinity, note: 7 }]; // to: m/s where it shifts up; note: Hz for each m/s, so each gear climbs to some 190-210 Hz
const DOWN = 0.8; // shifts back down at this much of the speed it shifted up at, so it never dithers between two
const CUT = 0.14; // seconds the power is off in a shift
const CLUNK = 0.01; // a shift's level
const gearFor = (speed) => GEARS.findIndex((gear) => speed < gear.to);
const ROTOR = 128; // Hz: a rotor's blades passing, hovering
const ROTORS = [1, 1.017, 0.988, 1.031]; // the four rotors' speeds against each other
const HARMONICS = {
  scooter: [0, 0.75, 0.3, 0.1, 0.05, 0.03, 0.09, 0.01], // nearly pure, as a smooth motor is; the 6th: the controller's six steps a turn, a trace of whine
  drone: [0, 1, 0.5, 0.26, 0.13, 0.07, 0.04],
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ctx: the audio context; out: where to play; place(at, near) => { gain, pan, tone }: how something there is heard
export function createMotors({ ctx, out, place }) {
  const running = new Map(); // key -> motor
  const waves = {};
  for (const [kind, sines] of Object.entries(HARMONICS)) waves[kind] = ctx.createPeriodicWave(new Float32Array(sines.length), new Float32Array(sines));
  // Two seconds of plain noise, for tires and air
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function start(kind) {
    const tone = new GainNode(ctx, { gain: 0 }), air = new GainNode(ctx, { gain: 0 });
    const low = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 20000, Q: 0.3 }), amp = new GainNode(ctx, { gain: 0 }), pan = new StereoPannerNode(ctx);
    const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: kind === 'drone' ? 700 : 900, Q: 0.4 });
    const floor = new BiquadFilterNode(ctx, { type: 'highpass', frequency: kind === 'drone' ? 60 : 45, Q: 0.5 }); // no buzz from a scooter barely rolling
    const spins = (kind === 'drone' ? ROTORS : [1]).map((ratio) => {
      const osc = new OscillatorNode(ctx, { frequency: 20 });
      osc.setPeriodicWave(waves[kind]);
      osc.connect(tone); osc.start();
      return { osc, ratio, drift: Math.random() * 9 };
    });
    const hiss = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    const band = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: kind === 'drone' ? 900 : 500, Q: 0.6 });
    hiss.connect(band).connect(air); hiss.start(0, Math.random() * 2);
    tone.connect(floor).connect(soften).connect(low); air.connect(low); low.connect(amp).connect(pan).connect(out);
    return { kind, spins, hiss, band, tone, air, low, amp, pan, speed: 0, pull: 0, time: 0, gear: 0, note: 0, shifted: 9, seen: true };
  }
  function stop(key, m) {
    const t = ctx.currentTime;
    m.amp.gain.cancelScheduledValues(t);
    m.amp.gain.setTargetAtTime(0, t, 0.08);
    for (const s of [...m.spins.map((spin) => spin.osc), m.hiss]) s.stop(t + 0.6);
    m.hiss.onended = () => m.pan.disconnect();
    running.delete(key);
  }

  // The soft clunk of a gear dropping in, through the motor's own distance and side
  function clunk(m, heard) {
    const t = ctx.currentTime + CUT * 0.5, amp = new GainNode(ctx, { gain: 0 }), knock = new OscillatorNode(ctx, { frequency: 150 });
    knock.frequency.setValueAtTime(150, t); knock.frequency.exponentialRampToValueAtTime(75, t + 0.07);
    amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(CLUNK * heard.gain, t + 0.006); amp.gain.setTargetAtTime(0, t + 0.006, 0.03);
    knock.connect(amp).connect(m.pan); knock.start(t); knock.stop(t + 0.25);
    knock.onended = () => amp.disconnect();
  }

  return {
    // One motor, every frame it runs. key: whose it is; kind: 'scooter' | 'drone'; at: { x, y, z };
    // speed: m/s; climb: m/s upward (the drone)
    run(key, kind, at, speed, climb, dt) {
      if (!(dt > 0) || !Number.isFinite(at.x + at.y + at.z + speed)) return;
      let m = running.get(key);
      const heard = place(at, NEAR[kind]), v = Math.abs(speed);
      if (heard.gain * LEVEL[kind] < 0.0004 || (kind === 'scooter' && v < 0.05)) return; // too far to hear, or standing: it falls silent (sweep)
      if (m && m.kind !== kind) { stop(key, m); m = null; }
      if (!m) {
        if (running.size >= MOST) return;
        running.set(key, m = start(kind));
        m.speed = v; m.gear = gearFor(v); m.note = GEARS[m.gear].note;
      }
      m.seen = true;
      m.time += dt; m.shifted += dt;
      const before = m.speed;
      m.speed += (v - m.speed) * Math.min(1, dt * 14);
      m.pull += (clamp((m.speed - before) / dt / PULL, -1, 1) - m.pull) * Math.min(1, dt * 6);
      const t = ctx.currentTime, to = (param, value, ease = 0.04) => param.setTargetAtTime(value, t, ease);
      if (kind === 'scooter') {
        const k = Math.min(1, m.speed / TOP);
        if (m.shifted > 0.35 && (m.speed >= GEARS[m.gear].to || (m.gear > 0 && m.speed < GEARS[m.gear - 1].to * DOWN))) {
          m.gear = gearFor(m.speed); m.shifted = 0; // straight to the right gear, however hard it brakes
          clunk(m, heard);
        }
        if (m.shifted > CUT * 0.4) m.note += (GEARS[m.gear].note - m.note) * Math.min(1, dt * 22);
        const grip = m.shifted < CUT ? 0.15 : 1 + 0.25 * Math.exp(-(m.shifted - CUT) / 0.2); // power off, then a push as the next gear takes hold
        for (const s of m.spins) to(s.osc.frequency, Math.max(8, m.speed * m.note * (1 + 0.004 * Math.sin(m.time * 5 + s.drift))));
        to(m.tone.gain, grip * Math.min(1, m.speed / 1.5) * (0.5 + 0.2 * k + 0.38 * Math.max(0, m.pull) + 0.12 * Math.max(0, -m.pull))); // braking puts power back: a little louder too
        to(m.air.gain, 0.6 * k ** 1.2);
        to(m.band.frequency, 260 + 450 * k);
      } else {
        const work = clamp(m.speed / FAST, 0, 1) * 0.22 + clamp(climb / 9, -1, 1) * 0.12;
        for (const s of m.spins) to(s.osc.frequency, ROTOR * s.ratio * (1 + work + 0.006 * Math.sin(m.time * (0.7 + s.ratio) + s.drift)), 0.12);
        to(m.tone.gain, 0.4 * (1 + work), 0.12);
        to(m.air.gain, 0.35 + 0.5 * Math.min(1, m.speed / FAST), 0.12);
      }
      to(m.amp.gain, heard.gain * LEVEL[kind], 0.06);
      to(m.pan.pan, heard.pan, 0.06);
      to(m.low.frequency, heard.tone, 0.06);
    },
    // Once a frame, before the runs: whatever did not run since the last sweep stops
    sweep() { for (const [key, m] of running) { if (!m.seen) stop(key, m); else m.seen = false; } },
    quiet() { for (const [key, m] of running) stop(key, m); },
    get state() { return [...running.values()].map((m) => ({ kind: m.kind, speed: +m.speed.toFixed(1), ...(m.kind === 'scooter' && { gear: m.gear + 1 }), hz: Math.round(m.spins[0].osc.frequency.value), gain: +m.amp.gain.value.toFixed(3) })); },
  };
}
