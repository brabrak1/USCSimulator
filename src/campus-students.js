// Connects the campus students (src/npc/) to the running game: waits for the
// walking network, places the students where the campus clock says their day
// has them, and shows them once the visitor is exploring. The student code
// itself never sees the camera; the camera is used here only to avoid placing
// someone where the visitor is looking, to tell what is on screen, and in map
// view to measure how far away students are. Asking a student where they are
// going (walking mode, E) is connected here too: conversation.js keeps the
// rules, speech.js draws the prompt and the bubble.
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

const RESYNC_JUMP = 900; // campus seconds (15 campus minutes) the clock may jump before the students are placed afresh

// count: a number, a preset name from NPC.presets (off, light, medium, default, stress), or nothing for the default
// clock: the campus clock (clock.js); students keep to its time, and stop with it
// hud: the interface (hud.js), for the prompt and the speech bubble
// renderer: to prepare the students' shaders ahead of time (optional)
export function createCampusStudents({ scene, camera, lighting, clock, hud = null, renderer = null, count = NPC.count }) {
  const number = (value) => THREE.MathUtils.clamp(Math.floor(Number(NPC.presets[value] ?? value)) || 0, 0, NPC.maxCount);
  let wanted = number(count);
  let population = null, shown = false, latest = null, positionOf = null, collision = null, spawning = 0;
  const conversation = createConversation(NPC.talk);
  const speech = hud ? createSpeech({ root: hud.root }) : null;
  const frustum = new THREE.Frustum(), viewMatrix = new THREE.Matrix4(), probe = new THREE.Sphere(new THREE.Vector3(), 1.4);
  const inView = (x, y, z) => { probe.center.set(x, y, z); return frustum.intersectsSphere(probe); };

  // Called each time the campus has loaded. playerPosition() gives { x, z }.
  async function start(campus, playerPosition) {
    conversation.clear();
    population?.dispose();
    population = null;
    latest = campus; positionOf = playerPosition; collision = campus.collision;
    if (wanted <= 0) return;
    try {
      const navigation = await loadNavigation();
      if (latest !== campus) return; // the campus was reloaded while we waited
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
      made.setVisible(shown);
      population = made;
      // A few milliseconds of placing students at a time, between frames, until everyone is placed
      const run = ++spawning;
      const placeSome = () => {
        if (population !== made || run !== spawning) return;
        const until = performance.now() + 6;
        let result;
        do result = steps.next(); while (!result.done && performance.now() < until);
        if (!result.done) setTimeout(placeSome, 0);
        else if (made.students.length < wanted) console.warn(`Campus students: only ${made.students.length} of ${wanted} could be placed.`);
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
    if (!population || population.students.length < wanted) return false; // still being placed (they take the current time)
    if (Math.abs(clock.seconds - population.time - dt * clock.rate) < RESYNC_JUMP) return false;
    start(latest, positionOf);
    return true;
  }

  // Where a student's bubble sits: a little above their head, lower when they are seated
  const headOf = (agent) => {
    const scale = population?.studentOf(agent)?.scale ?? 1, b = agent.body;
    const seated = agent.state === 'seated' || agent.state === 'sitting';
    return { x: b.x, y: b.y + (seated ? 1.36 : 1.82) * scale + 0.28, z: b.z };
  };
  const blocked = (from, to) => !!collision && collision.raycast(from.x, from.z, to.x, to.z, from.y, to.y) < 0.98;

  return {
    start,
    // The visitor has started exploring: students may be seen from now on
    show() { shown = true; population?.setVisible(true); },
    // One frame of exploring. player: { x, y, z }; mode: 'walk' or 'map' (detail is measured from the player
    // when walking, from the camera when flying the drone)
    update(dt, player, mode = 'walk') {
      if (!population) return;
      if (resyncIfJumped(dt)) return;
      frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      population.update(dt, { player: mode === 'walk' ? player : null, viewpoint: camera.position, time: clock.seconds, rate: clock.rate, mode, inView });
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
    // Development: take everyone away and make a new population of this size (a number or a preset name)
    restart(value) { wanted = number(value); return latest ? start(latest, positionOf) : null; },
  };
}
