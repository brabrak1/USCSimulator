// The minigames' sounds. All but the band's are made here from oscillators and
// noise; the band has recorded instruments (public/sounds/band, made by
// scripts/make-band-music.py), fetched when it is asked to play. The audio starts with the first key or click, as browsers ask.
const FILE = { click: 0.05, lead: 0.5, low: 60, high: 84, spacing: 3.4 }; // as in make-band-music.py
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function createSfx() {
  let ctx = null, out = null, master = null, noise = null, quiet = false;
  const files = new Map(); // name -> { buffer, start } or null while it loads
  function wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    if (!globalThis.AudioContext) return;
    ctx = new AudioContext();
    out = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 8, attack: 0.003, release: 0.2 });
    master = new GainNode(ctx, { gain: quiet ? 0 : 0.55 });
    out.connect(master).connect(ctx.destination);
    noise = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate });
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, wake, true);

  // A swelling and dying level; everything after it stops at t + length
  function shape(t, level, attack, length) {
    const g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.setValueAtTime(level, t + Math.max(attack, length * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0008, t + length);
    g.connect(out);
    return g;
  }
  function tone(type, from, to, t, length, level, attack = 0.005, into = null) {
    const o = new OscillatorNode(ctx, { type, frequency: from }), g = shape(t, level, attack, length);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + length);
    if (into) o.connect(into).connect(g); else o.connect(g);
    o.start(t); o.stop(t + length + 0.02);
    o.onended = () => g.disconnect();
    return o;
  }
  function hiss(t, length, level, type, frequency) {
    const s = new AudioBufferSourceNode(ctx, { buffer: noise }), g = shape(t, level, 0.002, length);
    s.connect(new BiquadFilterNode(ctx, { type, frequency })).connect(g);
    s.start(t, Math.random() * 0.5, length + 0.02);
    s.onended = () => g.disconnect();
  }
  const ready = () => ctx?.state === 'running';
  const at = (t) => Math.max(ctx.currentTime, t ?? 0);

  // One recording, played from `offset` seconds after its music begins
  function play({ buffer, start }, t, offset, length, level) {
    const g = new GainNode(ctx, { gain: level }), s = new AudioBufferSourceNode(ctx, { buffer });
    s.connect(g).connect(out);
    s.start(t, start + offset, length);
    s.onended = () => g.disconnect();
    return { s, g };
  }

  const api = {
    wake,
    // The Sound switch in the help panel
    set muted(yes) { if (yes === quiet) return; quiet = yes; if (master) master.gain.setTargetAtTime(yes ? 0 : 0.55, ctx.currentTime, 0.02); },
    // Fetches one of the band's recordings: a song's id, or 'trumpet'. Without it, the band is played by brass() below
    async load(name) {
      wake();
      if (!ctx || files.has(name)) return;
      if (name !== 'trumpet') for (const other of files.keys()) if (other !== 'trumpet') files.delete(other); // one song at a time: each is some 15 MB unpacked
      files.set(name, null);
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}sounds/band/${name}.m4a`);
        if (!response.ok) throw new Error(`status ${response.status}`);
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer()), x = buffer.getChannelData(0);
        const click = x.subarray(0, buffer.sampleRate * 0.3).findIndex((v) => Math.abs(v) > 0.25);
        if (files.has(name)) files.set(name, { buffer, start: (click < 0 ? FILE.click : click / buffer.sampleRate) + FILE.lead - FILE.click });
      } catch (error) { files.delete(name); console.warn(`No band music ${name}: ${error.message}`); }
    },
    loaded: (name) => !!files.get(name),
    loading: (name) => files.get(name) === null,
    // The band's part of a song, its first beat at t -> { stop() }, or null if it is not here
    song(name, t, level = 0.95) {
      const file = files.get(name);
      if (!file || !ready()) return null;
      const { s, g } = play(file, t, 0, undefined, level);
      return { stop() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.06); s.stop(ctx.currentTime + 0.4); } };
    },
    // One note of the player's trumpet: a recorded one, or a made one where there is none
    trumpet(pitch, length, level = 0.9) {
      const file = files.get('trumpet');
      if (!file || !ready() || pitch < FILE.low || pitch > FILE.high) { api.brass(pitch, 0, length, 0.17); return; }
      const t = ctx.currentTime, held = Math.min(length, FILE.spacing - 0.4), { g } = play(file, t, (pitch - FILE.low) * FILE.spacing, held + 0.15, level);
      g.gain.setValueAtTime(level, t + held); g.gain.linearRampToValueAtTime(0, t + held + 0.14);
    },
    get now() { return ctx?.currentTime ?? 0; },
    get ready() { return ready(); },
    // Seconds between a sound being made and being heard, where the browser says
    get lag() { return Math.min(0.25, ctx?.outputLatency || ctx?.baseLatency || 0); },
    // A brass note: two reeds a hair apart, opening as it is blown
    brass(pitch, t, length, level = 0.12) {
      if (!ready()) return;
      const f = hz(pitch), start = at(t);
      const low = new BiquadFilterNode(ctx, { type: 'lowpass', Q: 1.2, frequency: f * 1.5 });
      low.frequency.setValueAtTime(f * 1.5, start);
      low.frequency.linearRampToValueAtTime(f * 5.5, start + 0.05);
      low.frequency.linearRampToValueAtTime(f * 3, start + length);
      const g = shape(start, level, 0.02, length);
      low.connect(g);
      for (const cents of [-6, 5]) { const o = new OscillatorNode(ctx, { type: 'sawtooth', frequency: f, detune: cents }); o.connect(low); o.start(start); o.stop(start + length + 0.02); o.onended = () => g.disconnect(); }
    },
    sour(pitch = 62) { // a wrong note
      if (!ready()) return;
      const t = ctx.currentTime;
      tone('sawtooth', hz(pitch) * 1.03, hz(pitch) * 0.86, t, 0.28, 0.1);
      tone('square', hz(pitch - 1), hz(pitch - 3), t, 0.28, 0.05);
    },
    bass(t) { if (ready()) { tone('sine', 120, 45, at(t), 0.22, 0.6, 0.002); } },
    snare(t, level = 0.16) { if (ready()) { hiss(at(t), 0.11, level, 'highpass', 1800); tone('triangle', 210, 160, at(t), 0.07, level * 0.8); } },
    click(t) { if (ready()) tone('square', 1500, 1200, at(t), 0.05, 0.12, 0.001); },
    // A student over the handlebars: a bonk, then a slide whistle on its way up. n: hits in the streak (higher each time)
    bonk(n = 1) {
      if (!ready()) return;
      const t = ctx.currentTime, up = 1 + Math.min(n, 24) * 0.035;
      tone('sine', 340 * up, 90, t, 0.16, 0.5, 0.001);
      hiss(t, 0.06, 0.3, 'bandpass', 900);
      tone('sine', 520 * up, 1500 * up, t + 0.05, 0.5, 0.09, 0.03);
    },
    splat(level = 1) { if (ready()) { const t = ctx.currentTime; tone('sine', 130, 50, t, 0.14, 0.32 * level, 0.001); hiss(t, 0.09, 0.14 * level, 'lowpass', 700); } },
    fanfare(tier = 1) { if (ready()) [0, 4, 7, 12].forEach((n, i) => api.brass(58 + tier * 2 + n, ctx.currentTime + i * 0.085, i === 3 ? 0.55 : 0.12, 0.09)); },
    trombone() { if (ready()) [58, 57, 56, 55].forEach((p, i) => api.brass(p - 7, ctx.currentTime + i * 0.24, i === 3 ? 0.75 : 0.22, 0.09)); }, // wah wah wah
    siren(level = 1) { if (ready()) { const t = ctx.currentTime; tone('triangle', 620, 1150, t, 0.34, 0.13 * level, 0.02); tone('triangle', 1150, 620, t + 0.33, 0.34, 0.13 * level, 0.02); } }, // one wail, 0.66 s
    // Square-wave notes, as from an old game: [[midi, seconds]]
    chip(notes, level = 0.05, type = 'square') { if (ready()) { let t = ctx.currentTime; for (const [pitch, length] of notes) { if (pitch) tone(type, hz(pitch), hz(pitch), t, length * 0.95, level, 0.002); t += length; } } },
    zap(from, to, length, level = 0.07) { if (ready()) tone('square', from, to, ctx.currentTime, length, level, 0.002); },
    crackle(length = 0.08, level = 0.06) { if (ready()) hiss(ctx.currentTime, length, level, 'highpass', 2500); }, // leaves
    // Traveler: a hoof coming down, the statue cracking, a whinny, and gold dust
    hoof(level = 1) {
      if (!ready()) return;
      const t = ctx.currentTime, f = 0.9 + Math.random() * 0.25;
      tone('sine', 190 * f, 70, t, 0.09, 0.3 * level, 0.001);
      tone('triangle', 980 * f, 520 * f, t, 0.045, 0.1 * level, 0.001);
      hiss(t, 0.04, 0.12 * level, 'bandpass', 1700 * f);
    },
    crack(level = 1) { if (ready()) for (let i = 0; i < 7; i++) { const t = ctx.currentTime + Math.random() * 0.35; hiss(t, 0.05 + Math.random() * 0.06, 0.35 * level, 'bandpass', 700 + Math.random() * 2600); tone('square', 240 + Math.random() * 200, 70, t, 0.05, 0.05 * level, 0.001); } },
    whinny() {
      if (!ready()) return;
      const t = ctx.currentTime, length = 1.35, g = shape(t, 0.2, 0.06, length), throat = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1500, Q: 1.1 });
      const shake = new OscillatorNode(ctx, { frequency: 11 }), depth = new GainNode(ctx, { gain: 60 }), flutter = new GainNode(ctx, { gain: 0.75 }), much = new GainNode(ctx, { gain: 0.25 });
      shake.connect(depth); shake.connect(much).connect(flutter.gain);
      throat.connect(flutter).connect(g);
      for (const [type, times] of [['sawtooth', 1], ['triangle', 2]]) {
        const o = new OscillatorNode(ctx, { type });
        o.frequency.setValueAtTime(620 * times, t); o.frequency.linearRampToValueAtTime(1180 * times, t + 0.2); o.frequency.linearRampToValueAtTime(980 * times, t + 0.6); o.frequency.exponentialRampToValueAtTime(330 * times, t + length);
        depth.connect(o.frequency); o.connect(throat); o.start(t); o.stop(t + length);
      }
      depth.gain.linearRampToValueAtTime(130, t + length * 0.7);
      shake.start(t); shake.stop(t + length); shake.onended = () => g.disconnect();
      hiss(t + 0.95, 0.5, 0.07, 'bandpass', 900);
    },
    shimmer() { if (ready()) [84, 88, 91, 96, 100, 103].forEach((n, i) => tone('sine', hz(n), hz(n), ctx.currentTime + i * 0.055, 0.55, 0.05, 0.004)); },
    crowd(t = 0, length = 2.6) { // cheering, more or less
      if (!ready()) return;
      const start = at(t);
      for (const f of [700, 1100, 1700]) hiss(start + Math.random() * 0.1, Math.min(0.95, length), 0.08, 'bandpass', f);
      hiss(start + 0.7, 0.95, 0.07, 'bandpass', 1200);
    },
  };
  return api;
}
