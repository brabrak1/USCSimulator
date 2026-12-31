// What each campus student looks like on screen, by distance (Phase 17b). The
// students themselves (agent.js: who they are, their day, where they are) are
// kept for everyone; the costly things here are made only for the students
// close enough to need them, the way the grass keeps its detail round the
// player and thins it out beyond.
//
//   near (within 45 m of the player)  the full figure: posed every frame, lettering, shadows
//   mid (45 to 100 m)                 the same figure, no lettering or shadow, posed every
//                                     other frame and not at all while out of view
//   far (100 to 180 m)                a plain figure in the student's colors, all of them in
//                                     one drawn object (crowd.js), fading in where it starts
//   beyond                            nothing drawn
// Map view has its own, smaller numbers, measured from the camera, and a cap
// on how many full figures there may be however far out the view is zoomed.
//
// Each band is left a few meters farther out than it is entered, so a student
// walking along a boundary never flickers between two. Full figures are made
// a few body parts at a time between frames (a figure takes about 6 ms in
// all), nearest first, starting before a student reaches the middle band, and
// kept (hidden, out of the scene) after they leave it, up to a limit, so
// walking back costs nothing. A student's look never changes, so a kept figure
// is always the right one.
import { createCrowd, crowdColors } from './crowd.js';
import { resolveAppearance } from '../character/appearance.js';
import { studentStride } from '../character/character.js';

export const NEAR = 0, MID = 1, FAR = 2, NONE = 3;
export const BAND_NAMES = ['near', 'mid', 'far', 'none'];
const TINTS_PER_FRAME = 24; // distant students whose plain-figure colors are worked out in one frame
const now = () => (globalThis.performance ?? Date).now();

// scene: where figures go; onAdd(group): once per new figure (shadows); prepareCrowd(mesh): lighting for the
// distant figures; makeSteps(record, options): a generator that makes one figure (character/student.js)
// onFirstFigure(group): once, for the first figure made (the game prepares its shaders then, not when it is first seen)
export function createVisuals({ scene, onAdd = null, onFirstFigure = null, prepareCrowd = null, makeSteps, settings, capacity }) {
  const crowd = createCrowd({ scene, capacity, prepare: prepareCrowd });
  const holders = new Set(); // students who have a figure (shown or kept)
  const shown = []; // students whose figure is in the scene this frame, nearest first
  const queue = []; // the next few students to make figures for, nearest first
  const unculled = []; // parts of figures drawn for the first time last frame, drawn even if out of view
  let job = null; // { student, steps }: the figure being made
  let frame = 0, lastFocus = null, boost = 0;
  const totals = { built: 0, evicted: 0, attached: 0, detached: 0, buildMs: 0, slowestStep: 0, slowestFrame: 0 };
  const counts = { near: 0, mid: 0, far: 0, waiting: 0 };

  // The band for a student at distance d, from the band they were in (see the top of this file)
  function bandFor(student, d, policy) {
    let band = student.band ?? NONE;
    while (band > NEAR && d < [policy.near, policy.mid, policy.far][band - 1]) band--;
    while (band < NONE && d > [policy.near + policy.out[0], policy.mid + policy.out[1], policy.far + policy.out[2]][band]) band++;
    return band;
  }

  // ---------- one frame ----------
  // focus: { x, y, z } bands are measured from (the player walking, the camera in map view)
  // mode: 'walk' | 'map'; visible: students may be seen at all; time: campus seconds;
  // inView(x, y, z): whether a point is on screen (optional: figures out of view are posed less)
  function update(students, { focus, mode = 'walk', visible = true, dt = 0, time = 0, inView = null }) {
    frame++;
    const policy = settings.detail[mode] ?? settings.detail.walk;
    if (focus && lastFocus && Math.hypot(focus.x - lastFocus.x, focus.z - lastFocus.z) > 12) boost = 0.6; // jumped across campus: make figures quickly for a moment
    lastFocus = focus ? { x: focus.x, z: focus.z } : null;
    boost = Math.max(0, boost - dt);
    counts.near = counts.mid = counts.far = counts.waiting = 0;
    shown.length = 0;
    const candidates = shown; // reused: students in the near or middle band
    let tints = 0;
    for (const s of students) {
      const a = s.agent, b = a.body;
      const drawable = visible && !!focus && !a.hidden && a.state !== 'gone';
      const d = !focus ? Infinity : mode === 'map' ? Math.hypot(b.x - focus.x, b.y - focus.y, b.z - focus.z) : Math.hypot(b.x - focus.x, b.z - focus.z);
      s.away = d;
      s.band = drawable ? bandFor(s, d, policy) : NONE;
      if (!drawable) s.fade = 0; // gone indoors (through a door) or not to be seen: at once
      if (s.band <= MID) candidates.push(s);
      // Wanted soon: about to come into the middle band, or indoors close by and about to come out
      s.wanted = s.band <= MID || (visible && d < policy.prepare && (!a.hidden || (a.trip && a.departAt - time < 90)));
      if (s.band <= FAR && !s.tint && tints < TINTS_PER_FRAME) { tintOf(s); tints++; }
    }
    // Caps: the nearest keep the full figure; past the limits, the rest are drawn the plain way
    candidates.sort((p, q) => p.away - q.away);
    let nearCount = 0, kept = 0;
    for (const s of candidates) {
      if (kept >= policy.maxFigures) { s.band = FAR; continue; }
      kept++;
      if (s.band === NEAR && ++nearCount > policy.maxNear) s.band = MID;
    }
    for (let i = candidates.length - 1; i >= 0; i--) if (candidates[i].band > MID) candidates.splice(i, 1);

    // ---------- making figures ----------
    queue.length = 0;
    for (const s of candidates) if (!s.figure) { counts.waiting++; if (queue.length < 6) queue.push(s); }
    if (queue.length < 2 && holders.size < settings.figureCache) { // ahead of time only while there is room to keep them
      let best = null;
      for (const s of students) if (s.wanted && !s.figure && s.band > MID && (!best || s.away < best.away)) best = s;
      if (best) queue.push(best);
    }
    build(boost > 0 ? settings.jumpBuildBudget : settings.buildBudget);

    // ---------- figures in the scene ----------
    for (const s of holders) {
      const f = s.figure;
      if (s.band > MID && f.attached) { f.character.group.removeFromParent(); f.attached = false; totals.detached++; setShadow(s, 'none'); }
    }
    // A figure's first drawing sets it up on the graphics card (a few milliseconds), and being in the scene
    // is not enough: one behind the camera is not drawn until the player turns round, and then all of them
    // would be at once. So only a few new figures join the scene in a frame, nearest first, each drawn in
    // that frame wherever it is; the rest are drawn the plain way until their turn.
    for (const mesh of unculled) mesh.frustumCulled = true;
    unculled.length = 0;
    let fresh = 0;
    for (const s of candidates) {
      const f = s.figure;
      if (!f || f.attached) continue;
      if (!f.drawn) {
        if (fresh >= (settings.firstShows ?? 2)) { counts.waiting++; continue; }
        fresh++; f.drawn = true;
        f.character.group.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; unculled.push(o); } });
      }
      scene?.add(f.character.group); f.attached = true; totals.attached++; s.owedTime = 0; s.owedMeters = 0; pose(s, 1 / 30);
    }
    let rank = 0;
    for (const s of candidates) {
      if (!s.figure?.attached) continue;
      const f = s.figure, group = f.character.group, b = s.agent.body;
      group.position.set(b.x, b.y, b.z);
      group.rotation.y = s.agent.heading;
      const near = s.band === NEAR;
      if (near) counts.near++; else counts.mid++;
      if (f.lettering !== near) { f.lettering = near; for (const l of f.letters) l.visible = near; f.character.merged?.showInk(near); } // lettering and the ink outline: only near enough to see
      if (near) { pose(s, dt + (s.owedTime ?? 0)); s.owedTime = 0; s.owedMeters = 0; }
      else poseFar(s, dt, !inView || inView(b.x, b.y + 1, b.z));
      setShadow(s, near && rank < settings.fullShadows && s.away <= settings.fullShadowRange ? 'full' : near && rank < settings.shadowBudget && s.away <= settings.shadowRange ? 'simple' : 'none');
      if (near) rank++;
    }

    // ---------- the distant crowd ----------
    crowd.begin();
    const step = dt > 0 ? dt / (settings.fadeTime ?? 0.6) : 0;
    for (const s of students) {
      const a = s.agent, b = a.body;
      const inCrowd = s.band === FAR || (s.band <= MID && !s.figure?.attached); // also anyone close whose figure is not ready yet
      s.fade = Math.max(0, Math.min(1, (s.fade ?? 0) + (s.band <= FAR ? step : -step)));
      // Stride for the plain figure, from the ground actually covered
      const moved = s.px === undefined ? 0 : Math.hypot(b.x - s.px, b.z - s.pz);
      s.px = b.x; s.pz = b.z;
      if (!(inCrowd || (s.band === NONE && s.fade > 0)) || !s.tint) continue;
      if (moved < 3) s.phase = ((s.phase ?? 0) + (moved / studentStride(a.pace)) * Math.PI * 2) % (Math.PI * 200);
      s.amount = (s.amount ?? 0) + ((a.moving && moved > 0 ? 1 : 0) - (s.amount ?? 0)) * Math.min(1, dt * 6);
      const seat = a.state === 'seated' || a.state === 'sitting' ? (a.here?.seat ?? a.seat) : null;
      if (crowd.add(b.x, b.y, b.z, a.heading, s.scale ?? 1, s.tint, s.phase, s.amount, seat ? Math.max(0.3, seat.y - b.y) : -1, s.fade)) counts.far++;
    }
    crowd.end();
    for (let i = candidates.length - 1; i >= 0; i--) if (!candidates[i].figure?.attached) candidates.splice(i, 1); // shown: figures in the scene

    // ---------- keeping the number of figures in bounds ----------
    if (holders.size > settings.figureCache) {
      const spare = [...holders].filter((s) => !s.figure.attached && !s.wanted && s !== job?.student).sort((p, q) => q.away - p.away);
      for (const s of spare) { if (holders.size <= settings.figureCache) break; drop(s); }
    }
  }

  // Makes figures, a few parts at a time, for at most `budget` milliseconds (one step at least)
  function build(budget) {
    const start = now();
    for (let guard = 0; guard < 400; guard++) {
      if (!job) {
        const next = queue.find((s) => !s.figure);
        if (!next) break;
        queue.splice(queue.indexOf(next), 1);
        job = { student: next, steps: makeSteps(next.agent.record, { merged: settings.mergedFigures, stride: studentStride }) };
      }
      const t = now(), result = job.steps.next();
      totals.slowestStep = Math.max(totals.slowestStep, now() - t);
      if (result.done) { adopt(job.student, result.value); job = null; totals.built++; }
      if (now() - start >= budget) break;
    }
    totals.buildMs = now() - start;
    totals.slowestFrame = Math.max(totals.slowestFrame, totals.buildMs);
  }
  function adopt(student, character) {
    character.setWalkSpeed?.(student.agent.pace);
    character.group.visible = true;
    onAdd?.(character.group);
    const letters = [];
    character.group.traverse((o) => { if (o.name === 'lettering') letters.push(o); });
    student.figure = { character, letters, attached: false, lettering: true, shadow: null };
    student.character = character;
    student.scale = character.look.scale;
    student.tint ??= crowdColors(character.look);
    holders.add(student);
    setShadow(student, 'none');
    if (totals.built === 0) onFirstFigure?.(character.group);
  }
  function drop(student) {
    student.figure.character.dispose();
    holders.delete(student);
    student.figure = null; student.character = null;
    totals.evicted++;
  }
  // The plain figure's colors and the student's height (worked out once)
  function tintOf(student) {
    const { look } = resolveAppearance(student.agent.record);
    student.tint = crowdColors(look);
    student.scale = look.scale;
  }

  // ---------- posing ----------
  // What the figure is doing, from what the student is doing
  function activityOf(agent) {
    const s = agent.state;
    if (s === 'stumbling') return { kind: 'stagger', seat: null };
    if (s === 'seated' || s === 'sitting') { const seat = agent.here?.seat ?? agent.seat; return seat ? { kind: agent.activity ?? 'sit', seat: seat.y - agent.body.y } : null; }
    if (s === 'standing' && agent.activity === 'phone') return { kind: 'phone', seat: null };
    return null;
  }
  function pose(student, dt) {
    const { agent } = student, character = student.figure.character;
    character.setActivity?.(activityOf(agent));
    character.update(dt, agent.body);
  }
  // Middle band: joints posed every other frame, and not while out of view; the time and ground covered
  // in between are carried over, so strides still match the ground when they are posed
  const carried = { moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 };
  function poseFar(student, dt, onScreen) {
    const { agent } = student, b = agent.body, character = student.figure.character;
    student.owedTime = (student.owedTime ?? 0) + dt; student.owedMeters = (student.owedMeters ?? 0) + b.moved;
    if (!onScreen || (frame + agent.number) % (settings.midPoseEvery ?? 2)) return;
    character.setActivity?.(activityOf(agent));
    carried.moved = student.owedMeters; carried.grounded = b.grounded; carried.vy = b.vy;
    character.update(Math.min(student.owedTime, 1), carried);
    student.owedTime = 0; student.owedMeters = 0;
  }
  // 'full': the figure's own shadow; 'simple': the plain stand-in (merged.js); 'none'
  function setShadow(student, shadow) {
    const f = student.figure;
    if (!f || shadow === f.shadow) return;
    f.shadow = shadow;
    const character = f.character;
    if (character.merged) character.merged.setShadow(shadow);
    else character.group.traverse((part) => { if (part.isMesh) part.castShadow = shadow === 'full'; });
    character.group.traverse((part) => { if (part.name === 'lettering' || part.name === 'phone') part.castShadow = false; }); // flat on the body or tiny: no shadow of their own
  }

  return {
    update,
    // Students whose figure is in the scene this frame (nearest first)
    get shown() { return shown; },
    get crowd() { return crowd; },
    stats: () => ({ ...counts, figures: holders.size, building: job ? 1 : 0, ...totals }),
    // Takes one student's figure away (a student the server no longer sends: out of range or indoors)
    release(student) {
      if (student.figure) { if (student.figure.attached) student.figure.character.group.removeFromParent(); drop(student); }
      if (job?.student === student) job = null;
      const i = shown.indexOf(student); if (i >= 0) shown.splice(i, 1);
    },
    // Takes every figure away (the population is being removed)
    dispose() {
      for (const s of [...holders]) drop(s);
      job = null; queue.length = 0; shown.length = 0;
      crowd.dispose();
    },
  };
}
