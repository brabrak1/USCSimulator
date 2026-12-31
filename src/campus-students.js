// Connects the campus students (src/npc/) to the running game: waits for the
// walking network, places the students where the campus clock says their day
// has them, and shows them behind the menu's camera tour (preview) and once
// the visitor is exploring. The student code
// itself never sees the camera; the camera is used here only to avoid placing
// someone where the visitor is looking, to tell what is on screen, and in map
// view to measure how far away students are. Asking a student where they are
// going (walking mode, E) is connected here too: conversation.js keeps the
// rules, speech.js draws the prompt and the bubble.
//
// Online (useServer), the campus server runs the students for everyone and
// this only draws them (multiplayer/remote-students.js): every player sees the
// same students, and the server answers when one is asked. Offline, or if the
// connection is lost (useLocal), the browser runs its own students again.
import * as THREE from 'three';
import { NPC, START } from './config.js';
import { BOUNDS } from './projection.js';
import { loadNavigation } from './nav/navigation.js';
import { createPopulation } from './npc/population.js';
import { createConversation } from './npc/conversation.js';
import { createSpeech } from './ui/speech.js';
import { createStudent } from './character/student.js';
import { studentStride } from './character/character.js';
import { studentLook } from './npc/roster.js';
import { createRemoteStudents } from './multiplayer/remote-students.js';

const REFUSED = { far: "Sorry, I didn't catch that.", busy: "Sorry, I can't stop right now." };
const RESYNC_JUMP = 900; // campus seconds (15 campus minutes) the clock may jump before the students are placed afresh

// count: a number, a preset name from NPC.presets (off, light, medium, default, stress), or nothing for the default
// clock: the campus clock (clock.js); students keep to its time, and stop with it
// hud: the interface (hud.js), for the prompt and the speech bubble
// renderer: to prepare the students' shaders ahead of time (optional)
export function createCampusStudents({ scene, camera, lighting, clock, hud = null, renderer = null, count = NPC.count }) {
  const number = (value) => THREE.MathUtils.clamp(Math.floor(Number(NPC.presets[value] ?? value)) || 0, 0, NPC.maxCount);
  let wanted = number(count);
  let population = null, shown = false, latest = null, positionOf = null, collision = null, spawning = 0;
  let remote = null, serverNow = () => null; // online: the server's students, drawn (remote-students.js), and its clock (ms)
  let previewing = false, previewTime = 0; // behind the menu: the students' own time, as the campus clock is stopped there
  let placed = false, newView = false, gathering = null; // the tour's extra students (npc/gathering.js)
  let backdrop = null; // joining online: the browser's own students, kept in view until the menu has gone
  const conversation = createConversation(NPC.talk);
  const speech = hud ? createSpeech({ root: hud.root }) : null;
  const frustum = new THREE.Frustum(), viewMatrix = new THREE.Matrix4(), probe = new THREE.Sphere(new THREE.Vector3(), 1.4);
  const inView = (x, y, z) => { probe.center.set(x, y, z); return frustum.intersectsSphere(probe); };

  // Called each time the campus has loaded. playerPosition() gives { x, z }.
  async function start(campus, playerPosition) {
    latest = campus; positionOf = playerPosition; collision = campus.collision;
    if (remote) return; // online: the server's students are drawn instead
    conversation.clear();
    population?.dispose();
    population = null;
    const run = ++spawning; // a newer start (or the server's students) ends this one
    previewTime = clock.seconds;
    placed = false; gathering = null; newView = true;
    if (wanted <= 0) return;
    try {
      const navigation = await loadNavigation();
      if (latest !== campus || remote || run !== spawning) return; // the campus was reloaded (or the server's students arrived) while we waited
      const made = createPopulation({
        scene, navigation, count: wanted,
        settings: { ...NPC, rate: clock.rate },
        world: { collision: campus.collision, surfaces: campus.surfaces, bounds: BOUNDS },
        onAdd: (group) => lighting.addShadows(group),
        prepareCrowd: (mesh) => lighting.addShadows(mesh, { cast: false }), // the distant figures and the table things
      });
      // Shaders are prepared now, behind the menu, not in the frame where the first student is seen
      if (made.visuals && renderer) { for (const mesh of made.drawn) renderer.compileAsync(mesh, camera, scene).catch(() => {}); warmFigureShaders(); }
      // Normally this happens behind the menu. If the visitor is already exploring,
      // nobody may appear near them or where they are looking from close by.
      const spot = new THREE.Vector3();
      const allow = (x, z) => {
        if (!shown) return true;
        const you = playerPosition();
        if (Math.hypot(x - you.x, z - you.z) < NPC.spawnClearance.player) return false;
        frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        return spot.set(x, 1, z).distanceTo(camera.position) > 80 || !frustum.containsPoint(spot);
      };
      const steps = made.spawnSteps({ time: clock.seconds, keepClear: shown ? [] : [{ x: START.x, z: START.z, radius: NPC.spawnClearance.player }], allow });
      made.setVisible(shown || previewing);
      population = made;
      // A few milliseconds of placing students at a time, between frames, until everyone is placed
      const placeSome = () => {
        if (population !== made || run !== spawning) return;
        const until = performance.now() + 6;
        let result;
        do result = steps.next(); while (!result.done && performance.now() < until);
        if (!result.done) { setTimeout(placeSome, 0); return; }
        placed = true;
        if (made.students.length < wanted) console.warn(`Campus students: only ${made.students.length} of ${wanted} could be placed.`);
      };
      placeSome();
    } catch (error) {
      console.warn('Campus students are off: the walking network could not be loaded. The campus itself is unaffected.', error);
    }
  }

  // One throwaway figure holding a phone, drawn once into a tiny image with a shadow-casting light, so the
  // shaders for figures, phones, and the two kinds of shadow are ready before anyone walks close to a student
  let warmed = false;
  function warmFigureShaders() {
    if (warmed || !renderer) return;
    warmed = true;
    const figure = createStudent(studentLook(NPC.seed, 1), { merged: true, stride: studentStride });
    figure.setActivity({ kind: 'phone', seat: null }); // the phone in the hand has a material of its own
    lighting.addShadows(figure.group);
    renderer.compileAsync(figure.group, camera, scene).catch(() => {});
    const stage = new THREE.Scene(), light = new THREE.DirectionalLight('#ffffff', 1), target = new THREE.WebGLRenderTarget(8, 8);
    light.position.set(2, 10, 3); light.castShadow = true; light.shadow.mapSize.set(16, 16);
    const look = new THREE.PerspectiveCamera(50, 1, 0.1, 50); look.position.set(0, 1, 4); look.lookAt(0, 1, 0);
    stage.add(light, light.target, figure.group);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    for (const kind of ['full', 'simple']) { figure.merged.setShadow(kind); renderer.render(stage, look); }
    renderer.setRenderTarget(before);
    figure.dispose(); light.shadow.map?.dispose(); light.dispose(); target.dispose();
  }

  // Campus time can jump: joining a shared (multiplayer) clock, or coming back to a hidden tab while a shared
  // clock ran on. Students far behind or ahead of the clock are placed afresh where their day has them by
  // now, rather than hurrying through hours of their timetable. Nothing to do with who is connected: only the time.
  function resyncIfJumped(dt = 0) {
    if (remote) return false; // online: the server keeps the students to the shared clock
    if (!population || population.students.length < wanted) return false; // still being placed (they take the current time)
    if (Math.abs(clock.seconds - population.time - dt * clock.rate) < RESYNC_JUMP) return false;
    start(latest, positionOf);
    return true;
  }

  // ---------- online: the server's students ----------
  // ask(n): send the question to the server; now(): the server's time (ms), or null
  function useServer({ ask, now }) {
    serverNow = now;
    if (remote) { remote.clear(); return remote; } // reconnected: a fresh picture follows
    spawning++; // any placing under way stops
    conversation.clear();
    if (previewing && population) backdrop = population; // the menu is still up: nobody vanishes from behind it
    else population?.dispose();
    remote = createRemoteStudents({
      scene, ask, settings: NPC,
      collision: { raycast: (...args) => (collision ? collision.raycast(...args) : 1) },
      onAdd: (group) => lighting.addShadows(group),
      prepareCrowd: (mesh) => lighting.addShadows(mesh, { cast: false }),
    });
    remote.setVisible(shown);
    population = remote;
    if (renderer) { for (const mesh of remote.drawn) renderer.compileAsync(mesh, camera, scene).catch(() => {}); warmFigureShaders(); }
    return remote;
  }
  // Offline again (the connection was lost, or the player left): this browser runs its own students
  function useLocal() {
    if (!remote) return;
    conversation.clear();
    remote.dispose();
    remote = null; population = null;
    if (latest) start(latest, positionOf);
  }

  // Where a student's bubble sits: a little above their head, lower when they are seated
  const headOf = (agent) => {
    const scale = population?.studentOf(agent)?.scale ?? 1, b = agent.body;
    const seated = agent.state === 'seated' || agent.state === 'sitting';
    return { x: b.x, y: b.y + (seated ? 1.36 : 1.82) * scale + 0.28, z: b.z };
  };
  const blocked = (from, to) => !!collision && collision.raycast(from.x, from.z, to.x, to.z, from.y, to.y) < 0.98;

  // What the camera has a clear sight of right now: on screen, with no building or tree crown between
  function cameraView() {
    camera.updateMatrixWorld();
    const seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const from = camera.position.clone(), point = new THREE.Vector3(), way = new THREE.Vector3(), spot = new THREE.Vector3();
    const crowns = (latest?.trees?.trees ?? []).filter((t) => Math.hypot(t.x - from.x, t.z - from.z) < NPC.tour.reach);
    const behindTree = (t) => { // the crown as an egg, squashed to a ball to test the line of sight against
      const r = t.crownWidth / 2, tall = r / (t.height * 0.35);
      way.set(point.x - from.x, (point.y - from.y) * tall, point.z - from.z);
      spot.set(t.x - from.x, (t.height * 0.65 - from.y) * tall, t.z - from.z);
      const k = Math.min(1, Math.max(0, spot.dot(way) / way.lengthSq()));
      return spot.addScaledVector(way, -k).lengthSq() < r * r;
    };
    return {
      x: from.x, z: from.z,
      sees: (x, y, z) => seen.containsPoint(point.set(x, y, z)) && !blocked(from, point) && !crowns.some(behindTree),
    };
  }

  // One frame of a population, seen from the camera
  function step(who, dt, options) {
    frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    who.update(dt, { viewpoint: camera.position, rate: clock.rate, inView, ...options });
  }

  return {
    start,
    // The menu is up: students are seen behind it, going about their day from the clock's (stopped) time
    preview() { previewing = true; previewTime = clock.seconds; population?.setVisible(true); },
    // The tour has come to a new place (the view is dark): students are brought into it over the next frames
    newView() { newView = true; },
    // One frame behind the menu
    updatePreview(dt) {
      const who = backdrop ?? population;
      if (!previewing || !who) return;
      previewTime += dt * clock.rate;
      if (newView && placed && !backdrop) { newView = false; gathering = who.gather?.(cameraView(), NPC.tour); }
      if (gathering) {
        const until = performance.now() + NPC.tour.budget;
        let done;
        do ({ done } = gathering.next()); while (!done && performance.now() < until);
        if (done) gathering = null;
      }
      step(who, dt, { time: previewTime, mode: 'tour' });
    },
    // The menu has gone (call while the view is covered): everyone is placed afresh where the campus clock has them
    endPreview() {
      if (!previewing) return;
      previewing = false; gathering = null;
      backdrop?.dispose(); backdrop = null;
      if (!remote && latest) start(latest, positionOf);
    },
    // The visitor has started exploring: students may be seen from now on
    show() { shown = true; population?.setVisible(true); },
    // One frame of exploring. player: { x, y, z }; mode: 'walk' or 'map' (detail is measured from the player
    // when walking, from the camera when flying the drone)
    // indoors: the player is inside a building, out of everyone's way
    update(dt, player, mode = 'walk', indoors = false) {
      if (!population) return;
      if (resyncIfJumped(dt)) return;
      step(population, dt, { player: mode === 'walk' ? player : null, time: clock.seconds, mode, playerIndoors: indoors, now: remote ? serverNow() : null });
    },
    // The prompt and the bubble, every frame. walking: in walk mode with nothing else open; yaw: the view direction
    // offer: false while E belongs to something else (the scooter's prompt is up): no "Ask" prompt then
    talk(dt, { walking = false, player = null, yaw = 0, offer = true } = {}) {
      const view = conversation.update(dt, { population, player: walking ? player : null, facing: yaw, enabled: walking && !!population });
      speech?.update({ prompt: view.prompt && offer, say: view.bubble ? { text: view.bubble.text, at: headOf(view.bubble.agent) } : null, camera, blocked });
      return view;
    },
    // The player pressed E in walk mode: ask the student they face where they are going
    ask() { return conversation.ask(); },
    // Campus time was just set (a shared clock joined): re-place everyone if it jumped. -> true if they were re-placed
    resync: () => resyncIfJumped(0),
    // Ends any conversation and hides the prompt (drone mode, help)
    quiet() { conversation.clear(); speech?.hide(); },
    get conversation() { return conversation; },
    get speech() { return speech; },
    // The player has just moved (walk-controls.js): bumping into students. -> { x, z } to push the player back by
    contact(player, before, dt, running) { return population ? population.contact(player, before, dt, running) : null; },
    get population() { return population; },
    useServer, useLocal,
    // The server's students, while online (or null)
    get remote() { return remote; },
    // The server answered a question to student n ({ ok, text, kind } or { ok: false, why })
    answer(n, m) {
      const agent = remote?.student(n);
      if (!agent) return false;
      return conversation.answer(agent, m.ok ? m.text : REFUSED[m.why] ?? REFUSED.busy, m.ok ? m.kind : 'refused');
    },
    // Development: take everyone away and make a new population of this size (a number or a preset name)
    restart(value) { wanted = number(value); return latest && !remote ? start(latest, positionOf) : null; },
  };
}
