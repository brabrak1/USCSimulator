// The sounds of the campus: a soft breeze for as long as you explore, and footsteps (yours, the students' and
// other players') that change with the ground, with a thud on landing from a jump or a fall. Brought over from Destroy UCLA.
// The files in public/sounds are made from code by that project's scripts/game-sounds.py, except welcome-song.m4a:
// a recording (credits.js), looped on the opening screen until Explore campus is pressed.
import { createMotors } from './motors.js'; // the scooter's whirr and the drone's hum

const COUNT = { 'step-concrete': 5, 'step-brick': 5, 'step-asphalt': 5, 'step-dirt': 5, 'step-leaves': 5, 'step-grass': 5, land: 2 }; // takes of each: soft little pats (scripts/make-step-sounds.py)
// gain; near: meters within which it is at full level
const MIX = { step: { gain: 0.3, near: 3 }, land: { gain: 0.4, near: 5 } };
const AIR = 0.15; // the breeze's level: well under the footsteps
const SONG = 0.5; // the welcome song's level
const PAD = 1; // seconds of the breeze repeated at each end of its file, so the loop's join is never at the edge
const VOICES = 26; // most footsteps heard at once
const EAR = 1.6; // meters from the feet to the ears

// surface({ x, y, z }) => 'grass' | 'path': what is underfoot there
const MUTE_KEY = 'uscsim.muted.v1'; // the choice is kept in this browser
function savedMute() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } }

export function createSound({ surface }) {
  const buffers = new Map(), last = new Map(), feet = new WeakMap(), ear = { x: 0, y: 0, z: 0, yaw: 0 };
  let motors = null; // made once the audio runs
  let ctx = null, out = null, master = null, air = null, on = false, muted = savedMute(), voices = 0, steps = 0;
  let song = null, songOn = true, songOver = false, songStop = 0; // { element, url, amp }

  // Files are fetched and decoded right away; the audio itself starts with the first click or key, as browsers ask
  const decoder = globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 48000) : null;
  async function load(name) {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.m4a`);
      if (!response.ok) throw new Error(`status ${response.status}`);
      buffers.set(name, await decoder.decodeAudioData(await response.arrayBuffer()));
    } catch (error) { console.warn(`No sound ${name}: ${error.message}`); } // the game plays on without it
  }
  if (decoder) {
    load('air-quad');
    loadSong();
    for (const [name, takes] of Object.entries(COUNT)) for (let i = 1; i <= takes; i++) load(`${name}-${i}`);
    for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, wake, true);
    document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); if (document.hidden) song?.element.pause(); else sing(); });
    wake(); // plays at once where the browser allows it (or was clicked already); else the first click or key wakes it
  }
  function wake() {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); sing(); return; }
    ctx = new AudioContext();
    out = new DynamicsCompressorNode(ctx, { threshold: -9, knee: 6, ratio: 12, attack: 0.002, release: 0.18 });
    master = new GainNode(ctx, { gain: muted ? 0 : 1 });
    out.connect(master).connect(ctx.destination);
    sing();
  }

  // The welcome song. Played by an audio element, as decoding all of it would take some 90 MB; fetched whole first,
  // as Safari only streams from servers that answer range requests.
  async function loadSong() {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sounds/welcome-song.m4a`, { priority: 'low' });
      if (!response.ok) throw new Error(`status ${response.status}`);
      const url = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'audio/mp4' }));
      if (songOver) { URL.revokeObjectURL(url); return; }
      const element = new Audio(url);
      element.loop = true;
      song = { element, url, amp: null };
      sing();
    } catch (error) { console.warn(`No welcome song: ${error.message}`); }
  }
  function sing() {
    if (!song || songOver || !songOn || !ctx || document.hidden) return;
    if (!song.amp) {
      song.amp = new GainNode(ctx, { gain: 0 });
      ctx.createMediaElementSource(song.element).connect(song.amp).connect(master);
    }
    clearTimeout(songStop);
    fadeSong(SONG, 0.6); // comes in gently, so a first click that is Explore campus is not a burst of music
    if (song.element.paused) song.element.play().catch(() => {}); // not allowed yet: the next click or key tries again
  }
  function fadeSong(level, seconds) {
    const t = ctx.currentTime, gain = song.amp.gain, was = gain.value;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(was, t);
    gain.setTargetAtTime(level, t, seconds);
  }
  // Explore campus fades it out; back on the opening screen (the shared campus could not be joined) it comes back in
  function playSong(yes) {
    songOn = yes;
    if (yes) { sing(); return; }
    if (!song?.amp) return;
    fadeSong(0, 0.4);
    clearTimeout(songStop);
    songStop = setTimeout(() => song?.element.pause(), 2500);
  }
  // On campus: it is not needed again
  function endSong() {
    songOver = true;
    clearTimeout(songStop);
    if (!song) return;
    song.element.pause(); song.element.removeAttribute('src'); song.element.load();
    URL.revokeObjectURL(song.url); song.amp?.disconnect(); song = null;
  }

  // One take of a sound, never the same twice running
  function take(name) {
    const n = COUNT[name];
    let i = 1 + Math.floor(Math.random() * n);
    if (i === last.get(name)) i = (i % n) + 1;
    last.set(name, i);
    return buffers.get(`${name}-${i}`);
  }
  const vary = (n) => 1 + (Math.random() * 2 - 1) * n;

  // How something at a point is heard: quieter, duller and to the side as it is away from the listener. d: meters away
  function place(at, near) {
    const dx = at.x - ear.x, dy = at.y - ear.y, dz = at.z - ear.z, d = Math.hypot(dx, dy, dz);
    const side = d > 0.5 ? (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / d : 0;
    return { d, gain: d <= near ? 1 : (near / d) ** 1.25, pan: side * 0.75 * Math.min(1, d / 6), tone: Math.max(500, 20000 / (1 + (Math.max(0, d - near * 0.5) / 45) ** 1.3)) };
  }
  // Plays a sound at a point
  function play(name, mix, at, gain, rate) {
    if (!on || ctx?.state !== 'running' || voices >= VOICES) return;
    const heard = place(at, mix.near), level = gain * mix.gain * heard.gain;
    if (!(level >= 0.004)) return; // too far to hear
    const buffer = take(name);
    if (!buffer) return;
    const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate });
    const low = new BiquadFilterNode(ctx, { type: 'lowpass', Q: 0.3, frequency: heard.tone });
    const amp = new GainNode(ctx, { gain: level }), pan = new StereoPannerNode(ctx, { pan: heard.pan });
    source.connect(low).connect(amp).connect(pan).connect(out);
    source.start(ctx.currentTime + heard.d / 343); // sound takes its time to arrive
    voices++;
    source.onended = () => { voices--; pan.disconnect(); };
  }

  function breathe() {
    const buffer = !air && buffers.get('air-quad');
    if (!buffer) return;
    const amp = new GainNode(ctx, { gain: 0 });
    const source = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: PAD, loopEnd: buffer.duration - PAD });
    source.connect(amp).connect(out);
    source.start(0, PAD + Math.random() * (buffer.duration - 2 * PAD));
    source.onended = () => amp.disconnect();
    amp.gain.setTargetAtTime(AIR, ctx.currentTime, 0.9);
    air = { source, amp };
  }
  function hush() {
    if (!air) return;
    const t = ctx.currentTime;
    air.amp.gain.cancelScheduledValues(t);
    air.amp.gain.setTargetAtTime(0, t, 0.15);
    air.source.stop(t + 1);
    air = null;
  }

  return {
    // Every frame. playing: the campus is on screen and running; at: the listener's feet (or the drone); yaw: which way they look
    update(playing, at, yaw) {
      on = playing;
      if (!on) { hush(); motors?.quiet(); return; }
      motors?.sweep();
      ear.x = at.x; ear.y = at.y + EAR; ear.z = at.z; ear.yaw = yaw;
      if (ctx?.state === 'running') breathe();
    },
    // One body's feet, every frame it is on foot: a step each time a foot comes down in its stride, a thud on landing.
    // body: { x, y, z } and (in `motion`, or the same object) { moved, grounded, vy }; phase: its animator's (one turn = two steps)
    walk(body, phase, motion = body) {
      const n = Math.floor(phase / Math.PI - 0.5); // a foot is furthest forward every half turn
      let f = feet.get(body);
      if (!f) feet.set(body, f = { n, fall: 0 });
      if (!motion.grounded) f.fall = Math.max(0, -motion.vy);
      else if (f.fall) {
        if (f.fall > 3) {
          play('land', MIX.land, body, Math.min(1.6, f.fall / 8), vary(0.05));
          play(`step-${surface(body)}`, MIX.step, body, 1, vary(0.08)); // and what it lands on
        }
        f.fall = 0;
      } else if (n !== f.n && motion.moved) {
        steps++;
        play(`step-${surface(body)}`, MIX.step, body, 0.8 + Math.random() * 0.4, vary(0.08));
      }
      f.n = n;
    },
    // An electric motor running this frame (motors.js says what each argument is)
    motor(key, kind, at, speed, climb, dt) {
      if (!on || ctx?.state !== 'running') return;
      motors ??= createMotors({ ctx, out, place });
      motors.run(key, kind, at, speed, climb, dt);
    },
    // This body is not on foot (riding, flying): whatever its feet were doing is forgotten
    lift(body) { feet.delete(body); },
    surface, // what is underfoot at { x, y, z } (ground-material.js)
    playSong, // the welcome song: false fades it out, true brings it back
    endSong, // the player is on campus: it is let go for good
    // All sound off or on (the opening screen, and the Settings part of the help panel: ui/hud.js)
    get muted() { return muted; },
    mute(yes) {
      muted = yes;
      try { localStorage.setItem(MUTE_KEY, yes ? '1' : '0'); } catch { /* not kept */ }
      if (!ctx) return;
      const t = ctx.currentTime, was = master.gain.value;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(was, t);
      master.gain.linearRampToValueAtTime(yes ? 0 : 1, t + 0.05); // a quick fade, no click
    },
    // For checks
    get state() { return { muted, context: ctx?.state ?? 'none', loaded: buffers.size, air: !!air, song: !!song && !song.element.paused, voices, steps, motors: motors?.state ?? [] }; },
    get context() { return ctx; },
    get out() { return master; },
  };
}
