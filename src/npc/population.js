// The small crowd of campus students: makes them, places them, runs them
// every frame, and takes them away again. Each student is three parts kept
// apart on purpose:
//   agent.js      what they decide (go, wait, recover)
//   follower.js   walking a route with the game's mover and collision
//   character/    the generated figure and its animation
// Nothing here reads the keyboard or the camera. The game hands in the
// player's position only so students can keep their distance from it.
import { createMover } from '../player/mover.js';
import { createStudent } from '../character/student.js';
import { generateAppearance } from '../character/appearance.js';
import { createRandom } from './random.js';
import { createDestinations } from './destinations.js';
import { createFollower } from './follower.js';
import { createSpacing } from './spacing.js';
import { createAgent } from './agent.js';
import { createChooser } from './choices.js';
import { NPC } from '../config.js';

// world: { collision, surfaces, bounds } as the player's mover uses.
// navigation: the service from src/nav/navigation.js.
// scene and onAdd are optional (checks run without drawing anything).
export function createPopulation({ world, navigation, scene = null, onAdd = null, count = NPC.count, settings = NPC, makeCharacter = createStudent }) {
  const spacing = createSpacing(world, { space: settings.space });
  const destinations = createDestinations(navigation, world, spacing.open, settings);
  const students = []; // { agent, character }
  const queue = []; // agents waiting for a route
  const bodies = []; // everyone's position and velocity this frame, for personal space
  let clock = 0, frame = 0, nextSearch = 0, searches = 0, longestQueue = 0, visible = false, shortBy = 0;
  let playerBody = null;

  const requestRoute = (agent) => { if (!queue.includes(agent)) queue.push(agent); longestQueue = Math.max(longestQueue, queue.length); };

  // Makes the students and stands them on verified arrival points, hidden.
  //   keepClear: [{ x, z, radius }] spots to stay away from (the player)
  //   allow(x, z): an extra test, e.g. "not where the visitor is looking"
  function spawn({ keepClear = [], allow = () => true } = {}) {
    const random = createRandom(`${settings.seed}/places`);
    const spots = random.shuffle(destinations.startingPoints());
    // Spread over the whole area, not clustered: each new student starts well
    // away from those already placed; the distance asked for shrinks only if the campus runs out of room
    let apart = settings.spawnSpread;
    const fits = (s, gap) => !s.used && destinations.waiting.occupied(s.node) === 0 && allow(s.x, s.z)
      && keepClear.every((k) => Math.hypot(s.x - k.x, s.z - k.z) >= k.radius)
      && students.every(({ agent }) => Math.hypot(s.x - agent.body.x, s.z - agent.body.z) >= gap)
      && spacing.open(s.x, s.z, world.surfaces?.heightAt(s.x, s.z) ?? 0);
    for (let n = 1; n <= count; n++) {
      const id = `student-${String(n).padStart(2, '0')}`;
      let spot = spots.find((s) => fits(s, apart));
      while (!spot && apart > settings.spawnClearance.student) { apart = Math.max(settings.spawnClearance.student, apart * 0.7); spot = spots.find((s) => fits(s, apart)); }
      if (!spot) { shortBy = count - students.length; break; }
      spot.used = true;
      // Looks come from their own seed; choices (below) from another, so changing one never changes the other
      const record = { ...generateAppearance(`${settings.seed}/look/${n}`), id };
      const behavior = createRandom(`${settings.seed}/behavior/${n}`);
      const mover = createMover(world);
      const chooser = createChooser(`${settings.seed}/student/${n}`, settings); // lasting tastes, from a seed of their own
      const agent = createAgent({ id, record, random: behavior, chooser, mover, follower: createFollower(mover, world), spacing, destinations, settings, requestRoute });
      destinations.waiting.claim(spot.node, id, 0);
      agent.place(spot, behavior.next() * Math.PI * 2);
      const character = makeCharacter ? makeCharacter(record, { merged: settings.mergedFigures }) : null;
      if (character) {
        character.setWalkSpeed?.(agent.pace);
        character.group.visible = visible;
        pose(agent, character, 0);
        scene?.add(character.group);
        onAdd?.(character.group);
      }
      students.push({ agent, character, shadow: null, away: 0, owedTime: 0, owedMeters: 0, turn: n });
    }
    return students.length;
  }

  function pose(agent, character, dt) {
    const b = agent.body;
    character.group.position.set(b.x, b.y, b.z);
    character.group.rotation.y = agent.heading;
    character.update(dt, b);
  }
  // Far-off figures have their joints posed every other frame; the time and
  // ground covered in the skipped frame are carried over, so strides still match.
  const carried = { moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 };
  function poseFar(student, dt) {
    const b = student.agent.body, group = student.character.group;
    group.position.set(b.x, b.y, b.z);
    group.rotation.y = student.agent.heading;
    student.owedTime += dt; student.owedMeters += b.moved;
    if ((frame + student.turn) % 2) return;
    carried.moved = student.owedMeters; carried.grounded = b.grounded; carried.vy = b.vy;
    student.character.update(student.owedTime, carried);
    student.owedTime = 0; student.owedMeters = 0;
  }

  // Far-off students are drawn more cheaply: no shadow beyond shadowRange, not drawn beyond drawRange.
  // viewpoint: { x, y, z } of whoever is looking (a plain position; this code never touches a camera).
  function detail(student, viewpoint) {
    const b = student.agent.body, group = student.character.group;
    const away = viewpoint ? Math.hypot(b.x - viewpoint.x, b.y - viewpoint.y, b.z - viewpoint.z) : 0;
    group.visible = visible && away <= settings.drawRange;
    student.away = away;
    // Shadows: the figure's own up close, a plain stand-in farther off, none beyond that
    const merged = student.character.merged;
    const shadow = away > settings.shadowRange ? 'none' : merged && away > settings.fullShadowRange ? 'simple' : 'full';
    if (shadow === student.shadow) return;
    student.shadow = shadow;
    if (merged) merged.setShadow(shadow);
    else group.traverse((part) => { if (part.isMesh) part.castShadow = shadow === 'full'; });
    group.traverse((part) => { if (part.name === 'lettering') part.castShadow = false; }); // chest lettering is flat on the body: no shadow of its own
  }

  // One frame. player: { x, z } or null. Does nothing while dt is 0 (paused).
  function update(dt, { player = null, viewpoint = null } = {}) {
    if (!(dt > 0) || !students.length) return;
    clock += dt; frame++;
    // Route searches are handed out one at a time, spaced apart
    if (queue.length && clock >= nextSearch) {
      const agent = queue.shift();
      nextSearch = clock + settings.routeInterval;
      searches++;
      agent.assign(destinations.plan(agent.at, agent.chooser, createPick(agent), agent.id, { avoid: agent.avoid }));
    }
    bodies.length = 0;
    for (const { agent } of students) {
      const b = agent.body, moving = b.moved / dt;
      bodies.push({ id: agent.id, x: b.x, z: b.z, vx: Math.sin(agent.heading) * moving, vz: Math.cos(agent.heading) * moving, yields: true });
    }
    if (player) {
      const vx = playerBody ? (player.x - playerBody.x) / dt : 0, vz = playerBody ? (player.z - playerBody.z) / dt : 0;
      playerBody = { x: player.x, z: player.z };
      bodies.push({ id: 'the player', x: player.x, z: player.z, vx, vz, yields: false });
    } else playerBody = null;
    for (const student of students) {
      student.agent.update(dt, bodies);
      if (!student.character) continue;
      if (student.away > settings.fullAnimationRange) poseFar(student, dt);
      else { pose(student.agent, student.character, dt + student.owedTime); student.owedTime = 0; student.owedMeters = 0; }
      detail(student, viewpoint);
    }
  }
  // Destination choices use each student's own random stream
  const picks = new Map();
  const createPick = (agent) => { if (!picks.has(agent.id)) picks.set(agent.id, createRandom(`${settings.seed}/trips/${agent.id}`)); return picks.get(agent.id); };

  // Development and checks: give one standing student a particular trip, to a
  // destination ('usc/TCC') or one of its doors ('usc/BuildingEntrance/2183').
  // The route is found and checked like any other; nothing is moved.
  function send(studentId, target) {
    const agent = students.find((s) => s.agent.id === studentId)?.agent;
    const door = navigation.data.accessPoints.find((ap) => ap.id === target);
    const destination = destinations.pool.byId.get(door ? door.building : target);
    if (!agent || !destination || !['idle', 'waiting'].includes(agent.state)) return { ok: false, reason: 'not-available' };
    const route = navigation.route({ node: agent.at.node }, target, { ...navigation.WALKER, weight: agent.chooser.weight });
    if (!route.ok) return route;
    const spot = destinations.waiting.claim(route.to.node, agent.id);
    if (!spot) return { ok: false, reason: 'destination-full' };
    destinations.head(destination.id);
    return { ok: agent.take({ ok: true, destination, route, node: route.to.node, spot, long: false }), distance: route.distance };
  }

  function setVisible(show) {
    visible = show;
    for (const { character } of students) if (character) character.group.visible = show;
  }

  // Takes every student away. Shapes, the body material, and lettering are
  // shared with the player and the preview, so none of those are freed here.
  function dispose() {
    for (const { agent, character } of students) { agent.leave(); character?.dispose(); }
    students.length = 0; queue.length = 0;
  }

  return {
    spawn, update, setVisible, dispose, send, destinations,
    get students() { return students; },
    get agents() { return students.map((s) => s.agent); },
    get visible() { return visible; },
    // For the console and the checks: what everyone is doing
    info: () => ({ count: students.length, shortBy, searches, waitingForRoute: queue.length, longestQueue, destinations: destinations.pool.length, students: students.map((s) => s.agent.info()) }),
  };
}
