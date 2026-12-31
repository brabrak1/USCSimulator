// The DPS chase: a long enough bowling streak and campus safety comes after
// you on three-wheeled patrol scooters. Get out of everyone's sight for a few
// seconds, or last until their shift ends. Rules: chase-rules.js.
//
// Each officer rides the same physics as the player (scooter/ride.js), so
// walls and stairs stop them too. They ride straight at a player they have a
// clear way to, and otherwise follow the trail the player left, which is
// known to be rideable. Only this player sees them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createScooterRide } from '../scooter/ride.js';
import { SCOOTER } from '../config.js';
import { BOUNDS } from '../projection.js';
import { createCharacterSteps } from '../character/character.js';
import { resolveAppearance } from '../character/appearance.js';
import { studentLook } from '../npc/roster.js';
import { CHASE, createChase, officerSpeed, citation } from './chase-rules.js';
import { at, tube } from './band-figures.js';
import { jointsOf } from './joints.js';
import { bestOf, keepBest } from './store.js';

const HORSE_SHOUTS = ['DISPATCH, IT IS A HORSE', 'How do I ticket a HORSE?!', 'Is that TRAVELER?!', 'WHOA! WHOA!!', 'Sir, put the statue BACK', 'There is no code for this!', 'He needs a PARKING PERMIT', 'Does he have a U-lock?!'];
const DECK = 0.3; // the officer's feet above the ground
const CRUMB = 2.5, TRAIL = 70; // meters between marks of the player's trail, and how many are kept
const THINK = 0.12; // seconds between an officer's looks around
const SHOUTS = ['SIR, THIS IS A WALK ZONE', 'DISMOUNT!!', 'I have a Segway license!', 'PULL OVER... ON THE GRASS', 'Do you have a U-lock for that?!', 'I was on my LUNCH', 'That was a PRE-MED!', 'We just want to talk!',
  'I will email your RA!', 'This is going in the crime log!', 'You are getting SO many Trojans Alerts'];

// The patrol scooter: +z forward, 0 the ground; two wheels in front of the deck, one behind
function patrolShape() {
  const WHITE = '#F3F4F6', DARK = '#1B1D22', NAVY = '#1F2B4D', axle = [0, 0, Math.PI / 2];
  return mergeGeometries([
    at(new THREE.BoxGeometry(0.62, 0.12, 0.95), WHITE, [0, DECK - 0.07, -0.05]), at(new THREE.BoxGeometry(0.56, 0.02, 0.8), DARK, [0, DECK, -0.08]),
    at(new THREE.BoxGeometry(0.66, 0.05, 0.97), NAVY, [0, DECK - 0.1, -0.05]),
    at(new THREE.BoxGeometry(0.5, 0.75, 0.1), WHITE, [0, 0.68, 0.45], [-0.14, 0, 0]), at(new THREE.BoxGeometry(0.51, 0.14, 0.105), NAVY, [0, 0.72, 0.448], [-0.14, 0, 0]),
    at(tube(0.03, 0.03, 0.42), DARK, [0, 1.15, 0.36], [-0.2, 0, 0]), at(tube(0.02, 0.02, 0.62), DARK, [0, 1.32, 0.32], axle),
    ...[[-0.36, 0.42], [0.36, 0.42], [0, -0.55]].map(([x, z]) => at(tube(0.19, 0.19, 0.1, 18), DARK, [x, 0.19, z], axle)),
    ...[[-0.36, 0.42], [0.36, 0.42], [0, -0.55]].map(([x, z]) => at(tube(0.09, 0.09, 0.106, 12), '#A9AEB6', [x, 0.19, z], axle)),
    at(new THREE.BoxGeometry(0.09, 0.09, 0.03), '#FFF6DD', [0, 0.98, 0.49]),
  ]);
}
export function createDpsChase({ scene, lighting, walkControls, ui, sfx, world, onCaught = () => {} }) {
  const officers = [], trail = [];
  const riding = { get collision() { return world.collision; }, get surfaces() { return world.surfaces; }, bounds: BOUNDS };
  let chase = null, leaving = 0, wail = 0, shoutIn = 0, sinceSeen = 0, flash = 0, parts = null, making = null, cry = '';
  const lastAt = { x: 0, z: 0 }, velocity = { x: 0, z: 0 };

  // ---------- the officers ----------
  function addOfficer() {
    parts ??= {
      body: patrolShape(), material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }),
      lamp: new THREE.BoxGeometry(0.16, 0.07, 0.08), on: [new THREE.MeshBasicMaterial({ color: '#FF2A2A' }), new THREE.MeshBasicMaterial({ color: '#2F6BFF' })], off: new THREE.MeshBasicMaterial({ color: '#2A2C36' }),
    };
    const group = new THREE.Group(), n = officers.length;
    group.name = 'dps officer';
    const body = new THREE.Mesh(parts.body, parts.material);
    const lamps = [-0.1, 0.1].map((x) => { const l = new THREE.Mesh(parts.lamp, parts.off); l.position.set(x, 1.1, 0.41); return l; });
    group.add(body, ...lamps);
    lighting?.addShadows(body);
    group.visible = false;
    scene.add(group);
    const ride = createScooterRide(riding, { ...SCOOTER, modes: [{ name: 'Patrol', top: 14, accel: 9 }] });
    const o = { n, group, lamps, ride, modes: ride.mode, figure: null, at: new THREE.Vector3(), out: false, think: n * 0.03, target: null, sees: false, stuck: 0, away: Infinity };
    officers.push(o);
    return o;
  }
  // Their figures are made a little at a time, from when a streak looks promising
  function* makeFigures() {
    for (let n = 0; n < CHASE.units; n++) {
      const o = officers[n] ?? addOfficer(), { look } = resolveAppearance(studentLook('trojan-dps', n + 7));
      o.figure = yield* createCharacterSteps({ ...look, topShape: 'crewneck', top: '#1F2B4D', topTrim: '#121A30', lettering: null, topStripe: null, bottomShape: 'jeans', pants: '#161B2B', shoes: '#111111', soles: '#111111', shoeShape: 'sneaker', shoeAccent: '#111111',
        backpack: null, bag: null, accessory: null, headwear: 'officer-cap', headwearColor: '#1B2645' }, { merged: true });
      o.figure.group.position.y = DECK;
      lighting?.addShadows(o.figure.group);
      o.group.add(o.figure.group);
      yield;
    }
  }
  function prepare() {
    if (making === true) return;
    making ??= makeFigures();
    const until = performance.now() + 3;
    let done = false;
    do done = making.next().done; while (!done && performance.now() < until);
    if (done) making = true;
  }

  // Puts an officer on open ground out of the player's face: on the trail behind, or anywhere round about
  function deploy(o) {
    const p = walkControls.position, spots = trail.filter((c) => { const d = Math.hypot(c.x - p.x, c.z - p.z); return d > 26 && d < 55; }).slice(-3);
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 18, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      const y = world.surfaces?.heightAt(x, z, p.y, 0.5) ?? 0;
      if (Math.abs(y - p.y) < 2 && !world.collision?.isInsideBuilding(x, z, y)) spots.push({ x, y, z });
    }
    if (o.ride.riding) o.ride.dismount();
    for (const s of spots) {
      if (!o.ride.summon(s, 0, (x, z) => officers.some((e) => e !== o && e.out && Math.hypot(e.ride.state.x - x, e.ride.state.z - z) < 2)).ok) continue;
      o.ride.mount();
      o.ride.heading = Math.atan2(p.x - o.ride.state.x, p.z - o.ride.state.z);
      o.out = true; o.stuck = 0; o.target = null; o.think = 0;
      return true;
    }
    o.out = false;
    return false;
  }
  const clear = (a, b, width = 0.4) => !world.collision || world.collision.raycast(a.x, a.z, b.x, b.z, a.y + 0.7, b.y + 0.7, width) >= 1;
  // Looks round: can they see the player, and where should they ride?
  function look(o, p) {
    const s = o.ride.state;
    o.sees = o.away < CHASE.sight && clear(s, p, 0.05);
    if (o.sees && clear(s, p)) { o.target = 'player'; return; }
    for (let i = trail.length - 1, tries = 0; i >= 0 && tries < 14; i -= i > trail.length - 6 ? 1 : 3, tries++) if (clear(s, trail[i])) { o.target = trail[i]; return; }
    o.target = null;
  }
  function drive(o, dt, p, speed) {
    const s = o.ride.state;
    let x = s.x, z = s.z, go = false;
    if (o.target) {
      const player = o.target === 'player', lead = player ? Math.min(0.7, o.away / 22) : 0;
      x = player ? p.x + velocity.x * lead : o.target.x; z = player ? p.z + velocity.z * lead : o.target.z;
      if (player && o.away > 7) { const a = Math.atan2(x - s.x, z - s.z), side = [0, 1.6, -1.6, 3][o.n]; x += Math.cos(a) * side; z -= Math.sin(a) * side; } // not all in one line
      go = player || Math.hypot(x - s.x, z - s.z) > 1.5;
    }
    const turn = Math.atan2(x - s.x, z - s.z) - o.ride.heading, off = Math.atan2(Math.sin(turn), Math.cos(turn));
    o.modes.top = officerSpeed(speed, o.away);
    const slow = Math.abs(off) > 0.9 ? 5 : Infinity;
    o.ride.step(dt, go ? { forward: o.ride.speed > slow ? -0.7 : 1, steer: Math.max(-1, Math.min(1, -off * 3)) } : { forward: o.ride.speed > 0.5 ? -0.6 : 0 });
    // Held up by a wall, or left far behind: sent round to come at the player from somewhere else
    o.stuck = (go && Math.abs(o.ride.speed) < 1 && o.away > CHASE.grab) || !o.target || o.away > 95 ? o.stuck + dt : Math.max(0, o.stuck - dt * 2);
    if (o.stuck > 2.4 && sinceSeen < 2.5) deploy(o);
  }

  // ---------- starting and ending ----------
  function start() {
    if (chase || leaving > 0) return;
    chase = createChase(); sinceSeen = 0; wail = 0; shoutIn = 1.2;
    while (officers.length < CHASE.units) addOfficer();
    for (const o of officers) o.out = false;
    sfx.wake();
  }
  function finish(how) {
    const { time, hits } = chase, over = how === 'caught' ? onCaught() : null;
    const seconds = Math.round(time), record = how !== 'caught' && keepBest('chase', seconds);
    chase = null; leaving = how === 'hidden' ? 0.01 : 5;
    ui.chase(null);
    if (how === 'caught') {
      const horse = !!walkControls.ride?.horse;
      if (walkControls.riding) walkControls.dismount();
      const fines = citation({ horse,  hits: hits + (over?.hits ? Math.max(0, over.hits - hits) : 0), time }), total = fines.reduce((sum, [, d]) => sum + d, 0);
      sfx.trombone();
      ui.card({ over: 'Department of Public Safety', title: 'Citation issued', line: horse ? 'They wrote “horse” under “make and model”. The horse was gone before they finished.' : 'They tried to impound the scooter. It did not fit in the trunk.', seconds: 12, rows: [...fines.map(([a, d]) => [a, `$${d.toFixed(2)}`]), ['Total, billed to your parents', `$${total.toFixed(2)}`]] });
    } else {
      sfx.fanfare(4);
      ui.card({ over: 'DPS chase', title: how === 'shift' ? 'Their shift ended' : 'You lost them', line: how === 'shift' ? 'They clocked out mid-sentence. You are free.' : 'Officially you are now “a person of interest”.', seconds: 9,
        rows: [['On the run', `${seconds} s${record ? ' (your best)' : ''}`], ['Longest yet', `${bestOf('chase')} s`], ['Students launched on the way', hits]] });
    }
  }

  return {
    get active() { return !!chase; }, officers,
    start,
    // A student was just hit. hit: from streak.js; name: the tier it reached
    onHit(hit, name) {
      if (chase) chase.hit();
      else if (hit.up && name === CHASE.name) start();
    },
    get markers() { return chase ? officers.filter((o) => o.out).map((o) => ({ x: o.ride.state.x, z: o.ride.state.z, color: flash ? '#FF4040' : '#4C8DFF', label: 'DPS' })) : []; },
    // Every frame while walking or riding. streak: students hit in the streak so far
    update(dt, { streak = 0 } = {}) {
      if (dt <= 0) return;
      const p = walkControls.position, speed = walkControls.riding ? walkControls.ride.speed : Math.hypot(velocity.x, velocity.z);
      const blend = Math.min(1, dt * 8), vx = (p.x - lastAt.x) / dt, vz = (p.z - lastAt.z) / dt;
      if (Math.hypot(vx, vz) < 45) { velocity.x += (vx - velocity.x) * blend; velocity.z += (vz - velocity.z) * blend; } else trail.length = 0; // moved by something else
      lastAt.x = p.x; lastAt.z = p.z;
      const last = trail.at(-1);
      if (sinceSeen < 3 && (!last || Math.hypot(p.x - last.x, p.z - last.z) > CRUMB)) { trail.push({ x: p.x, y: p.y, z: p.z }); if (trail.length > TRAIL) trail.shift(); }
      if (making || streak >= 2 || chase) prepare();
      if (!chase && !leaving) return;

      let nearest = Infinity, seen = false;
      flash = Math.floor(performance.now() / 170) % 2;
      const wanted = chase?.units ?? 0;
      for (const o of officers) {
        if (chase && !o.out && o.n < wanted && (o.wait = (o.wait ?? 0) - dt) <= 0) { if (deploy(o)) { if (o.n) ui.shout('Unit ' + (o.n + 1) + ', responding!', null, o.at); } else o.wait = 0.7; }
        o.group.visible = o.out;
        if (!o.out) continue;
        const s = o.ride.state;
        o.away = Math.hypot(s.x - p.x, s.z - p.z);
        if (chase) {
          if ((o.think -= dt) <= 0) { o.think = THINK; look(o, p); }
          drive(o, dt, p, speed);
          if (Math.abs(s.y - p.y) < 2) nearest = Math.min(nearest, Math.hypot(s.x - p.x, s.z - p.z));
          seen ||= o.sees;
        } else o.ride.step(dt, { forward: o.ride.speed > 0.4 ? -1 : 0 });
        o.group.position.set(s.x, s.y, s.z);
        o.group.rotation.set(0, o.ride.heading, o.ride.lean * 0.6);
        o.at.set(s.x, s.y + 1.2, s.z);
        o.lamps.forEach((l, i) => { l.material = i === (flash ^ (o.n & 1)) ? parts.on[i] : parts.off; });
        if (o.figure) {
          o.figure.update(dt, { moved: 0, grounded: true, vy: 0 });
          const j = jointsOf(o.figure.group);
          for (const side of ['L', 'R']) { j[`shoulder${side}`].rotation.set(-0.75, 0, side === 'L' ? -0.06 : 0.06); j[`elbow${side}`].rotation.x = -0.55; }
          j.spine.rotation.x = Math.min(0.22, Math.abs(o.ride.speed) * 0.014);
        }
      }
      if (leaving) { if ((leaving = Math.max(0, leaving - dt)) === 0) for (const o of officers) { o.out = false; o.group.visible = false; } return; }

      if (!officers.some((o) => o.out)) seen = true; // nobody has arrived yet: not hidden
      sinceSeen = seen ? 0 : sinceSeen + dt;
      if ((wail -= dt) <= 0) { wail = 0.68; if (nearest < 90) sfx.siren(Math.max(0.15, 1 - nearest / 70) * 0.8); }
      if ((shoutIn -= dt) <= 0) {
        const near = officers.filter((o) => o.out && o.away < 28)[0];
        if (near) { const list = walkControls.ride?.horse ? HORSE_SHOUTS : SHOUTS; let text; do text = list[Math.floor(Math.random() * list.length)]; while (text === cry); cry = text; ui.shout(text, null, near.at, 2.2); }
        shoutIn = 3 + Math.random() * 2;
      }
      const how = chase.update(dt, { seen, nearest, speed: Math.abs(speed) });
      if (how) finish(how); else ui.chase({ seen, hidden: chase.hidden, held: chase.held, left: chase.left, units: officers.filter((o) => o.out).length, flash });
    },
    get state() { return chase; },
  };
}
