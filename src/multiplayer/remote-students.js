// The campus students as the server runs them (server/students.mjs), drawn in
// this browser. Online, every player sees the same students: the server
// decides where each one is and what they are doing, and this only draws them,
// with the same figures, distance bands, poses and table props as offline play
// (npc/visuals.js, npc/props.js), a little in the past and smoothed between
// updates (net/interpolation.js), like other players.
//
// It stands in for the population (npc/population.js) wherever the game uses
// one: update, students and agents, bumping into them (contact), and asking
// them where they are going (the server answers, and the student stops for
// everyone). A student's identity and look come from the same seed as offline
// (npc/roster.js), so only place and doing travel over the network.
import { createVisuals } from '../npc/visuals.js';
import { createProps } from '../npc/props.js';
import { createStudentSteps } from '../character/student.js';
import { studentId, studentLook, studentPace } from '../npc/roster.js';
import { furnitureSeats } from '../furniture.js';
import { createTrack } from '../net/interpolation.js';
import { decodeStudent, STUDENT_STATES, STUDENT_ACTIVITIES } from '../net/protocol.js';
import { NET } from '../net/settings.js';
import { NPC, PLAYER } from '../config.js';

const BODY = PLAYER.radius;
const TALKABLE = new Set(['walking', 'standing', 'seated', 'blocked', 'resting']);
const propFor = (agent) => (agent.activity === 'eat' ? 'meal' : agent.activity === 'study' ? (agent.number % 3 === 0 ? 'book' : 'laptop') : agent.activity === 'sit-phone' || agent.activity === 'sit' ? (agent.number % 4 === 0 ? 'drink' : null) : null);

// collision: the campus collision (no question through a wall); ask(n): send the question to the server;
// onAdd / prepareCrowd: lighting for figures and the distant crowd (as population.js)
export function createRemoteStudents({ scene, collision = null, ask = () => false, onAdd = null, prepareCrowd = null, settings = NPC }) {
  const visuals = createVisuals({ scene, onAdd, prepareCrowd, makeSteps: createStudentSteps, settings, capacity: settings.maxCount });
  const props = createProps(scene, prepareCrowd);
  const seats = furnitureSeats();
  const students = []; // drawn students, in arrival order
  const byNumber = new Map();
  const studentOf = new Map();
  const decoded = {}, sampled = {};
  let visible = false, campusTime = 0, serverNow = null;

  function make(n) {
    const agent = {
      id: studentId(n), number: n, record: studentLook(settings.seed, n), pace: studentPace(settings.seed, n, settings).pace,
      body: { x: 0, y: 0, z: 0, moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 },
      heading: 0, state: 'standing', activity: null, here: null, seat: null, hidden: false, trip: null, departAt: Infinity, listening: false,
      // The server's student does the stopping and turning; nothing to do here
      listen() {}, stopListening() {},
      get moving() { return this.state === 'walking' || this.state === 'stumbling' || this.body.moved > 0.002; },
    };
    const student = { agent, n, track: createTrack(NET.students.view), fresh: true, figure: null, character: null, band: 3, fade: 0, away: Infinity, turn: n };
    students.push(student); byNumber.set(n, student); studentOf.set(agent, student);
    return student;
  }
  function drop(student) {
    visuals.release(student);
    byNumber.delete(student.n); studentOf.delete(student.agent);
    const i = students.indexOf(student); if (i >= 0) students.splice(i, 1);
  }

  return {
    // nu: ts (server ms) and entries (protocol.encodeStudent)
    receive(ts, entries = []) {
      for (const e of entries) {
        const s = decodeStudent(e, decoded);
        const student = byNumber.get(s.n) ?? make(s.n);
        // The state and seat travel with the place (copied, not blended), so a student sits down when they reach the chair
        student.track.push(ts / 1000, { x: s.x, y: s.y, z: s.z, h: s.h, m: e[5], g: s.seat, vy: 0, l: 0 });
      }
    },
    // nr: out of range or gone indoors
    remove(numbers = []) { for (const n of numbers) { const s = byNumber.get(n); if (s) drop(s); } },
    // Everyone away (a fresh picture follows: reconnecting)
    clear() { for (const s of [...students]) drop(s); },
    // One frame. As population.update, plus serverNow (ms) for placing everyone in time
    update(dt, { player = null, viewpoint = null, time = null, mode = 'walk', inView = null, now = null } = {}) {
      if (time !== null) campusTime = time;
      if (now !== null) serverNow = now;
      if (serverNow === null || !(dt > 0)) return;
      const t = serverNow / 1000;
      for (const student of students) {
        const a = student.agent, b = a.body;
        student.track.sample(t, sampled, dt);
        const moved = student.fresh || sampled.jumped ? 0 : Math.hypot(sampled.x - b.x, sampled.z - b.z);
        student.fresh = false;
        b.x = sampled.x; b.y = sampled.y; b.z = sampled.z; b.moved = moved;
        a.heading = sampled.h;
        a.state = STUDENT_STATES[sampled.m % 16] ?? 'standing';
        a.activity = STUDENT_ACTIVITIES[Math.floor(sampled.m / 16)] ?? null;
        const seat = sampled.g >= 0 ? seats[sampled.g] ?? null : null;
        a.seat = seat; a.here = seat ? { type: 'seat', seat } : null;
      }
      const focus = mode === 'map' ? viewpoint ?? player : player ?? viewpoint;
      visuals.update(students, { focus, mode, visible, dt, time: campusTime, inView });
      props.update(visuals.shown.filter((s) => s.figure && s.agent.state === 'seated' && s.away < 60 && s.agent.here?.seat.table).map((s) => ({ kind: propFor(s.agent), seat: s.agent.here.seat })).filter((p) => p.kind));
    },
    setVisible(show) { visible = show; },
    dispose() { visuals.dispose(); props.dispose(); students.length = 0; byNumber.clear(); studentOf.clear(); },

    // ---------- as population.js ----------
    // The player walking into students: pushed back out (the server's students keep their own distance)
    contact(player, before, dt) {
      const result = { contacts: 0, pushed: 0, held: 0, x: 0, z: 0 };
      if (!(dt > 0)) return result;
      for (const { agent } of students) {
        const b = agent.body;
        if (agent.flung || Math.abs(b.y - player.y) > 1.2) continue; // (flung: knocked flying by this player's scooter, minigames/bowling.js)
        let dx = b.x - player.x, dz = b.z - player.z;
        const d = Math.hypot(dx, dz), reach = BODY * 2;
        if (d >= reach || d < 1e-4) continue;
        dx /= d; dz /= d;
        result.contacts++; result.held++;
        result.x -= dx * (reach - d); result.z -= dz * (reach - d);
      }
      return result;
    },
    // The student the player faces, within reach, on the same level, with no wall between (population.talkTarget)
    talkTarget(player, yaw, accept = () => true) {
      if (!player) return null;
      const talk = settings.talk, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      let best = null, bestScore = Infinity;
      for (const { agent } of students) {
        if (agent.flung || !TALKABLE.has(agent.state) || !accept(agent)) continue;
        const b = agent.body, dx = b.x - player.x, dz = b.z - player.z, d = Math.hypot(dx, dz);
        if (d > talk.reach || Math.abs(b.y - player.y) > 1) continue;
        const angle = d < 0.05 ? 0 : Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d)));
        if (angle > talk.cone) continue;
        if (collision && collision.raycast(player.x, player.z, b.x, b.z, player.y + 1.2, b.y + 1.2) < 0.999) continue;
        const score = d + angle * 1.5;
        if (score < bestScore) { bestScore = score; best = agent; }
      }
      return best;
    },
    // Asked: the question goes to the server; the answer arrives a moment later (conversation.answer)
    describe(agent) { ask(agent.number); return { text: '…', kind: 'asking' }; },
    agent: (id) => students.find((s) => s.agent.id === id)?.agent ?? null,
    studentOf: (agent) => studentOf.get(agent) ?? null,
    student: (n) => byNumber.get(n)?.agent ?? null,
    get students() { return students; },
    get agents() { return students.map((s) => s.agent); },
    get visible() { return visible; },
    get time() { return campusTime; },
    get visuals() { return visuals; },
    get drawn() { return [visuals.crowd.mesh, ...props.meshes]; },
    get stats() { return { ...visuals.stats(), shown: visuals.shown.length, received: students.length }; },
    info: () => ({ count: students.length, remote: true, students: students.map((s) => ({ id: s.agent.id, n: s.n, x: s.agent.body.x, z: s.agent.body.z, state: s.agent.state })) }),
    remote: true,
  };
}
