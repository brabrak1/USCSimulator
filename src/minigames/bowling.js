// Scooter bowling: ride into a student fast enough and they take off, tumble,
// land, get up and run back to whatever they were doing. The rules (points,
// tiers) are streak.js; this is the flying.
//
// A student in the air is still the same student: only their drawn figure is
// moved, after npc/visuals.js has placed it, while they themselves wait where
// they were hit (agent.flung: population.js and remote-students.js leave them
// alone). Offline their day then carries on from there. On the shared campus
// the server moves the students, so there the figure runs back to wherever
// the server has them by now, and only this player sees them fly.
import * as THREE from 'three';
import { createStreak, TIERS } from './streak.js';
import { jointsOf, HIP } from './joints.js';
import { bestOf, keepBest } from './store.js';

const FAST = 4; // m/s: slower than this is an ordinary bump
const REACH = 1.3; // meters from the scooter's middle to a student's: more than their bodies touch at, since aiming at 27 mph is hard enough
const GRAVITY = 15;
const LYING = 0.17; // the hips' height lying down
const PAGES = 90; // sheets of homework in the air at most
const SHOUTS = [
  'MY MATCHA!', 'I have a midterm!!', 'Fight Onnnnnn', 'WORTH ITTTT', 'NOT THE LAPTOP', 'my GPA!!', 'Tell my RA I tried', 'I JUST got off the waitlist',
  'THIS is why tuition went up', 'Is this for credit?', 'I was on my phone!!', 'my AirPods!!', 'Call my TA!', 'I can see the Coliseum!', '10/10 would graduate',
  'Do you even have a license?', 'I am PRE-LAW', 'Weeeeeee', 'My startup!!', 'Finally, some fresh air', 'I regret walking to class', 'YOU GO TO UCLA??',
];
const HOOVES = ['IS THAT A HORSE??', 'TRAVELER NO', 'I touched that statue for LUCK', 'he is a STATUE', 'the statue. the STATUE.', 'I am allergic!!', 'Fight Onnnnnn', 'my GPA!!', 'he looked me in the EYES', 'worth the tuition', 'since WHEN', 'neigh means NEIGH'];
const AGAIN = ['AGAIN??', 'I JUST got up', 'why me', 'ok this is personal', 'I live here now'];

export function createBowling({ scene, students, ui, sfx, world, onHit = () => {} }) {
  const streak = createStreak();
  const flying = new Map(); // student -> their flight
  const q = new THREE.Quaternion(), turn = new THREE.Quaternion(), hips = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
  let lastShout = '', total = 0;
  const groundAt = (x, z, y) => world.surfaces?.heightAt(x, z, y, 0.3) ?? 0;
  const pick = (list) => { let text; do text = list[Math.floor(Math.random() * list.length)]; while (text === lastShout); return (lastShout = text); };

  // ---------- homework ----------
  let pages = null;
  const sheets = Array.from({ length: PAGES }, () => ({ left: 0, at: new THREE.Vector3(), v: new THREE.Vector3(), spin: new THREE.Vector3(), turn: new THREE.Euler() }));
  let nextSheet = 0;
  const matrix = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  function scatter(at, vx, vz) {
    if (!pages) {
      pages = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.21, 0.28), new THREE.MeshStandardMaterial({ color: '#FBF9F2', side: THREE.DoubleSide, roughness: 0.9 }), PAGES);
      pages.name = 'homework'; pages.frustumCulled = false;
      scene.add(pages);
    }
    for (let i = 0; i < 7; i++) {
      const s = sheets[nextSheet = (nextSheet + 1) % PAGES], r = () => Math.random() * 2 - 1;
      s.left = 2.4 + Math.random();
      s.at.set(at.x + r() * 0.2, at.y + 0.3, at.z + r() * 0.2);
      s.v.set(vx * 0.35 + r() * 2.5, 3.5 + Math.random() * 3, vz * 0.35 + r() * 2.5);
      s.spin.set(r() * 7, r() * 7, r() * 7);
    }
  }
  function moveSheets(dt) {
    if (!pages?.visible && !sheets.some((s) => s.left > 0)) return;
    let n = 0;
    for (const s of sheets) {
      if (s.left <= 0) continue;
      s.left -= dt;
      s.v.x *= 1 - dt * 1.6; s.v.z *= 1 - dt * 1.6;
      s.v.y = Math.max(-1.3, s.v.y - 9 * dt); // paper: soon falls no faster than this
      s.at.addScaledVector(s.v, dt);
      const ground = groundAt(s.at.x, s.at.z, s.at.y) + 0.09;
      if (s.at.y <= ground) { s.at.y = ground; s.v.set(0, 0, 0); s.turn.set(-Math.PI / 2, 0, s.turn.z); } else { s.turn.x += s.spin.x * dt; s.turn.y += s.spin.y * dt; s.turn.z += s.spin.z * dt; }
      pages.setMatrixAt(n++, matrix.compose(s.at, q.setFromEuler(s.turn), one));
    }
    pages.count = n; pages.visible = n > 0; pages.instanceMatrix.needsUpdate = true;
  }

  // ---------- hits ----------
  // The player's mount has just moved a little way (walk-controls.js): anyone in reach takes off. player: { x, y, z }
  // on: what it is that is moving, the scooter's ride or Traveler's (which reaches farther, from his chest)
  function strike(body, on) {
    const speed = on.speed, reach = on.strike ?? REACH, ahead = on.ahead ?? 0, player = { x: body.x + Math.sin(on.heading) * ahead, y: body.y, z: body.z + Math.cos(on.heading) * ahead }, population = students.population;
    if (Math.abs(speed) < FAST || !population) return;
    const way = on.heading + (speed < 0 ? Math.PI : 0), dirX = Math.sin(way), dirZ = Math.cos(way);
    for (const student of population.students) {
      const { agent } = student, flight = flying.get(student);
      if (flight ? flight.phase === 'air' : agent.hidden) continue;
      const at = flight ? flight.at : agent.body, dx = at.x - player.x, dz = at.z - player.z;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach || Math.hypot(dx, dz) > reach || Math.abs((flight ? at.y - 0.5 : at.y) - player.y) > 1.3) continue;
      if (!student.figure?.attached) continue; // not drawn as a person yet: an ordinary bump
      launch(student, flight, dirX, dirZ, Math.min(28, Math.abs(speed)), dx * dirZ - dz * dirX, on.horse);
    }
  }
  function launch(student, before, dirX, dirZ, speed, side, horse = false) {
    const { agent } = student, b = agent.body;
    const f = before ?? { student, at: new THREE.Vector3(b.x, b.y + HIP, b.z), v: new THREE.Vector3(), facing: new THREE.Quaternion(), pose: {} };
    const away = Math.sign(side || Math.random() - 0.5) * (1 + Math.random() * 2.5) * (0.5 + speed / 20);
    f.v.set(dirX * (speed * 0.85 + 2.5) + dirZ * away, 4.6 + speed * 0.27 + Math.random() * 1.8, dirZ * (speed * 0.85 + 2.5) - dirX * away);
    f.at.y = Math.max(f.at.y, groundAt(f.at.x, f.at.z, f.at.y) + 0.5);
    if (!before) f.facing.setFromAxisAngle(UP, agent.heading);
    f.axis = new THREE.Vector3(dirZ + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.7, -dirX + (Math.random() - 0.5) * 0.9).normalize(); // head over heels, forward
    f.spin = 7 + Math.random() * 5 + speed * 0.15;
    f.phase = 'air'; f.t = 0; f.bounces = 0; f.run = 0; f.seed = Math.random() * 6;
    flying.set(student, f);
    agent.flung = true;
    total++;
    const hit = streak.hit({ again: !!before }), tier = TIERS[hit.tier];
    sfx.bonk(hit.hits);
    scatter(f.at, f.v.x, f.v.z);
    ui.shout(pick(before ? AGAIN : horse ? HOOVES : SHOUTS), hit.points, f.at);
    ui.streak(streak, tier, TIERS[hit.tier + 1]);
    if (hit.up && hit.tier > 0) { ui.banner(tier.name, tier.line, tier.color); sfx.fanfare(hit.tier); }
    onHit(hit);
  }

  // ---------- flying, lying there, and going back ----------
  function step(f, dt) {
    const b = f.student.agent.body;
    f.t += dt;
    if (f.phase === 'air') {
      f.v.y -= GRAVITY * dt;
      const nx = f.at.x + f.v.x * dt, nz = f.at.z + f.v.z * dt;
      if (world.collision && world.collision.raycast(f.at.x, f.at.z, nx, nz, f.at.y, f.at.y, 0.2) < 1) { // off a wall
        f.v.x *= -0.35; f.v.z *= -0.35; f.spin *= -0.6;
        sfx.splat(1);
      } else { f.at.x = nx; f.at.z = nz; }
      const floor = groundAt(f.at.x, f.at.z, f.at.y);
      f.at.y += f.v.y * dt;
      f.facing.premultiply(turn.setFromAxisAngle(f.axis, f.spin * dt)).normalize();
      if (f.at.y <= floor + LYING && f.v.y < 0) {
        f.at.y = floor + LYING;
        sfx.splat(f.bounces ? 0.5 : 1);
        if (f.bounces++ < 2 && f.v.y < -3.5) { f.v.y *= -0.4; f.v.x *= 0.6; f.v.z *= 0.6; f.spin *= 0.6; }
        else { f.phase = 'down'; f.t = 0; f.rest = 1.2 + Math.random() * 0.9; f.lie = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(f.v.x, f.v.z)).multiply(turn.setFromAxisAngle(SIDE, Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2)); }
      }
    } else if (f.phase === 'down') {
      const slide = Math.max(0, 1 - f.t * 2.5);
      f.at.x += f.v.x * slide * dt * 0.5; f.at.z += f.v.z * slide * dt * 0.5;
      f.facing.slerp(f.lie, Math.min(1, dt * 12));
      if (f.t > f.rest) { f.phase = 'back'; f.t = 0; f.speed = Math.max(5.5, Math.hypot(b.x - f.at.x, b.z - f.at.z) / 4); }
    } else {
      const dx = b.x - f.at.x, dz = b.z - f.at.z, d = Math.hypot(dx, dz), up = Math.min(1, f.t / 0.45);
      const wanted = turn.setFromAxisAngle(UP, d > 0.3 ? Math.atan2(dx, dz) : f.student.agent.heading);
      f.facing.slerp(wanted, Math.min(1, dt * 11));
      const go = up < 1 ? 0 : Math.min(d, f.speed * dt);
      if (d > 1e-4) { f.at.x += (dx / d) * go; f.at.z += (dz / d) * go; }
      f.run += go; f.running = up === 1 && d > 0.05;
      const feet = groundAt(f.at.x, f.at.z, f.at.y);
      f.at.y += (feet + HIP - f.at.y) * Math.min(1, dt * 10);
      if ((up === 1 && d < 0.06) || f.t > 9) return false;
    }
    return true;
  }
  // The figure put where the flight has it, limbs and all
  function draw(f) {
    const { group } = f.student.figure.character, j = jointsOf(group), t = f.t + f.seed, scale = group.scale.x;
    const lying = f.phase === 'down';
    hips.set(0, HIP * scale, 0).applyQuaternion(f.facing);
    group.position.copy(f.at).sub(hips);
    group.quaternion.copy(f.facing);
    j.pelvis.position.y = HIP; j.pelvis.rotation.set(0, 0, 0);
    if (f.phase === 'back') {
      const s = f.running ? Math.sin(f.run * 2.3) : 0;
      j.hipL.rotation.x = -s * 0.9; j.hipR.rotation.x = s * 0.9;
      j.kneeL.rotation.x = f.running ? 0.5 - s * 0.5 : 0.05; j.kneeR.rotation.x = f.running ? 0.5 + s * 0.5 : 0.05;
      j.shoulderL.rotation.set(s * 0.9, 0, 0.12); j.shoulderR.rotation.set(-s * 0.9, 0, -0.12);
      j.elbowL.rotation.x = j.elbowR.rotation.x = -1.2;
      j.spine.rotation.set(f.running ? 0.2 : 0, 0, 0); j.head.rotation.set(0, 0, 0);
      return;
    }
    const w = lying ? 0 : 1, twitch = lying ? Math.max(0, Math.sin(f.t * 9)) * Math.max(0, 1 - f.t) * 0.5 : 0;
    j.hipL.rotation.x = w * Math.sin(t * 15) * 1.1 - 0.15; j.hipR.rotation.x = -w * Math.sin(t * 13) * 1.1 - twitch;
    j.kneeL.rotation.x = 0.35 + w * 0.7 * (1 + Math.sin(t * 11)) / 2; j.kneeR.rotation.x = 0.2 + w * 0.8 * (1 + Math.cos(t * 12)) / 2 + twitch;
    j.shoulderL.rotation.set(w ? -t * 14 : -0.2, 0, 1.35 - w * 0.6); j.shoulderR.rotation.set(w ? -t * 12 - 2 : -0.2, 0, -1.35 + w * 0.6);
    j.elbowL.rotation.x = -0.3; j.elbowR.rotation.x = -0.4;
    j.spine.rotation.set(w * Math.sin(t * 7) * 0.3, 0, 0); j.head.rotation.set(-0.25 * w, w * Math.sin(t * 9) * 0.4, 0);
  }
  function settle(f) {
    f.student.agent.flung = false;
    const group = f.student.figure?.character.group;
    if (group) group.rotation.set(0, f.student.agent.heading, 0);
    flying.delete(f.student);
  }

  return {
    strike,
    // Students to aim for, as minimap dots, while riding at `from`; null: none
    targets(from) {
      if (!from) return [];
      return (students.population?.students ?? []).map((s) => s.agent)
        .filter((a) => !a.hidden && !a.flung && Math.hypot(a.body.x - from.x, a.body.z - from.z) < 170)
        .slice(0, 60).map((a) => ({ x: a.body.x, z: a.body.z, color: '#FFFFFF', label: 'Student' }));
    },
    // Every frame, after the students have moved and been placed
    update(dt) {
      const list = students.population?.students;
      for (const f of [...flying.values()]) {
        // Taken away meanwhile (indoors, out of range, a new population): nothing left to fly
        if (!f.student.figure?.attached || !list?.includes(f.student) || !step(f, dt)) settle(f); else draw(f);
      }
      moveSheets(dt);
      const over = streak.update(dt);
      if (streak.hits) ui.streakLeft(streak.left);
      if (over) {
        ui.hideStreak();
        const record = keepBest('streak', over.hits);
        keepBest('score', over.score);
        if (over.hits >= 3) ui.banner(`${over.hits} students`, `${over.score.toLocaleString('en-US')} points as ${TIERS[over.tier].name}${record ? ' · your best streak yet' : ` · best streak ${bestOf('streak')}`}`, TIERS[over.tier].color);
      }
    },
    // Not riding round campus any more (the band, the drone): the flights still finish
    get flying() { return flying.size; },
    get total() { return total; },
    // The streak is over at once (caught). -> { hits, score, tier } or null
    end() { const over = streak.update(Infinity); ui.hideStreak(); if (over) { keepBest('streak', over.hits); keepBest('score', over.score); } return over; },
    streak,
  };
}
