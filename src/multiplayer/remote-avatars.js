// Other real players, drawn. Separate from the campus students (src/npc/):
// nothing here simulates anyone, it only shows what the server reported, a
// moment late and smoothed (net/interpolation.js).
//
// Each player is built once from their canonical appearance record, with the
// game's own figure and animation (character/student.js, merged into one
// drawn object as the campus students are), and rebuilt only when the
// server says their appearance changed. Their walking, running, jumping and
// falling come out of the same animator as the player's own, driven by how
// far they moved and whether they are on the ground. Their scooter and drone
// are the game's own models.
//
// Cost stays bounded however many join: at most `figures` full figures (the
// nearest), posed every frame only when near and on screen; everyone else
// is a plain figure in one shared drawn object (npc/crowd.js); shadows for
// the nearest few; name tags for the nearest few. Figures of players who walk
// out of range are kept a while (`cache`), so coming back costs nothing.
import * as THREE from 'three';
import { createStudentSteps } from '../character/student.js';
import { resolveAppearance } from '../character/appearance.js';
import { createScooterModel } from '../scooter/model.js';
import { createDroneModel } from '../drone/model.js';
import { mergeParts, setCastShadow } from './merge-parts.js';
import { createCrowd, crowdColors } from '../npc/crowd.js';
import { createTrack } from '../net/interpolation.js';
import { createHorse, holdStatue } from '../minigames/traveler/horse.js';
import { HORSE } from '../minigames/traveler/ride.js';
import { STATUE_SPOTS } from '../landmarks/statue-spots.js';
import { MODE, isDroneMode, decodeEntry, decodeScooter } from '../net/protocol.js';
import { NET } from '../net/settings.js';
import { throughDoor } from '../interiors/doorways.js';
import { SCOOTER } from '../config.js';

const RISE = 0.7, VANISH = 0.5; // seconds of turning into the drone and back (as drone/drone.js)
const CHEST = 1.0; // the drone's middle above the feet when it appears (drone.js)
const PARKED_LEAN = -0.09; // a parked scooter leans onto its kickstand (scooter.js)
const ease = (t) => t * t * (3 - 2 * t);
const NAME_CSS = `
  .mp-names { position: fixed; inset: 0; pointer-events: none; z-index: 2; overflow: hidden; }
  .mp-name { position: absolute; left: 0; top: 0; padding: 3px 9px 4px; border-radius: 999px; white-space: nowrap;
    font: 600 12px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; color: #F5F6F8; letter-spacing: .01em;
    background: rgba(18,20,26,.42); border: 1px solid rgba(255,255,255,.22);
    -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
    text-shadow: 0 1px 2px rgba(0,0,0,.6); will-change: transform, opacity; transition: opacity .2s; }
`;

// root: the HUD's element (name tags hide with it). blocked(from, to): true when a wall hides `to` (name tags behind walls are hidden)
export function createRemoteAvatars({ scene, lighting, camera, root = null, blocked = () => false, settings = NET.view }) {
  const players = new Map(); // nid -> remote player in range
  const records = new Map(); // nid -> { rev, ap, look } of everyone seen and not gone (kept out of range)
  const cache = new Map(); // nid -> { rev, figure } of players out of range, oldest first
  const building = []; // players whose figure is being made
  const scooters = [], drones = []; // spare models
  const crowd = createCrowd({ scene, capacity: Math.max(16, NET.capacity + 8), prepare: (mesh) => lighting?.addShadows(mesh, { cast: false }) });
  crowd.mesh.name = 'distant players';
  const frustum = new THREE.Frustum(), viewMatrix = new THREE.Matrix4(), probe = new THREE.Sphere(new THREE.Vector3(), 1.4);
  const head = new THREE.Vector3();
  let frame = 0;

  // Name tags
  let names = null, tags = [];
  if (root && typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = NAME_CSS;
    document.head.appendChild(style);
    names = document.createElement('div');
    names.className = 'mp-names';
    root.appendChild(names);
  }

  // ---------- what the server says ----------
  function remember(nid, rev, ap) {
    const known = records.get(nid);
    if (known && known.rev >= rev) return known;
    const record = { rev, ap, look: resolveAppearance(ap.record).look };
    record.colors = crowdColors(record.look);
    records.set(nid, record);
    return record;
  }

  // Players coming into range: [{ n, p, name, rev, ap?, s, k }]
  function add(list, serverNow) {
    for (const info of list) {
      if (info.ap) remember(info.n, info.rev, info.ap);
      const record = records.get(info.n);
      if (!record) continue; // never sent a look (cannot happen with this server): drawn once it arrives
      let p = players.get(info.n);
      if (!p) {
        p = {
          nid: info.n, name: info.name, rev: record.rev, track: createTrack({ ...settings, through: throughDoor }),
          pose: { x: 0, y: 0, z: 0, h: 0, m: 0, g: true, vy: 0, l: 0 },
          figure: null, building: null, scooter: null, scooterShown: { x: 0, y: 0, z: 0, h: 0 }, scooterModel: null, scooterStill: 0,
          drone: null, mode: -1, modeTime: 0, last: null, wasGrounded: true, lastVy: 0, motion: { moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 },
          skipped: 0, skippedMoved: 0, phase: 0, amount: 0, dist: Infinity, onScreen: true, tag: null, tagCheck: 0, tagHidden: false, droneTilt: { p: 0, r: 0, h: 0 },
        };
        const kept = cache.get(info.n);
        if (kept) { cache.delete(info.n); if (kept.rev === record.rev) { p.figure = kept.figure; p.figure.group.visible = true; } else dropFigure(kept.figure); }
        players.set(info.n, p);
      }
      p.name = info.name; p.pid = info.p ?? null;
      const s = decodeEntry(info.s);
      p.track.push((serverNow - s.age) / 1000, s);
      setScooter(p, decodeScooter(info.k), true);
    }
  }

  // Players gone: why 'range' (still on campus, kept a while) or 'left' (gone: everything of theirs goes)
  function remove(nids, why) {
    for (const nid of nids) {
      const p = players.get(nid);
      if (p) {
        players.delete(nid);
        releaseModels(p);
        if (p.building) { p.building = null; }
        if (p.figure) {
          p.figure.group.visible = false;
          if (why === 'range') { cache.set(nid, { rev: p.rev, figure: p.figure }); trimCache(); } else dropFigure(p.figure);
        }
        hideTag(p);
      }
      if (why === 'left') {
        records.delete(nid);
        const kept = cache.get(nid);
        if (kept) { dropFigure(kept.figure); cache.delete(nid); }
      }
    }
  }

  // Movement: ts server time (ms); entries and scooters as the protocol sends them
  const entry = {};
  function update(ts, entries = [], scooterList = []) {
    for (const e of entries) {
      const p = players.get(e[0]);
      if (!p) continue;
      decodeEntry(e, entry);
      p.track.push((ts - entry.age) / 1000, entry);
    }
    for (const k of scooterList) { const p = players.get(k[0]); if (p) setScooter(p, decodeScooter(k), false); }
  }

  // A new look (the server's): rebuilt; the old figure stays until the new one is ready
  function appearance(nid, ap, rev) {
    remember(nid, rev, ap);
    const kept = cache.get(nid);
    if (kept && kept.rev !== rev) { dropFigure(kept.figure); cache.delete(nid); }
  }

  function setScooter(p, sc, instant) {
    p.scooter = sc;
    if (sc && (instant || !p.scooterModel)) Object.assign(p.scooterShown, sc);
  }

  // Everything off (the connection was lost and a fresh picture is coming, or leaving for offline play)
  function clear() {
    remove([...players.keys()], 'left');
    for (const nid of [...cache.keys()]) { dropFigure(cache.get(nid).figure); cache.delete(nid); }
    records.clear();
  }

  // ---------- models ----------
  function dropFigure(figure) { figure.group.removeFromParent(); figure.dispose(); }
  function trimCache() {
    while (cache.size > settings.cache) { const [nid, kept] = cache.entries().next().value; dropFigure(kept.figure); cache.delete(nid); }
  }
  // Another player's scooter or drone: parts joined by material (a few draw calls instead of dozens), and the
  // parts that never cast a shadow (the drone's propeller blur) marked so they never start to
  function vehicle(model) {
    model.group.traverse((child) => { if (child.isMesh && !child.castShadow) child.userData.castsShadow = false; });
    mergeParts(model.group);
    scene.add(model.group);
  }
  function takeScooter() {
    const model = scooters.pop() ?? (() => { const m = createScooterModel(); m.group.name = 'player scooter'; vehicle(m); lighting?.addShadows(m.group); return m; })();
    model.group.visible = true;
    return model;
  }
  function takeDrone() {
    const model = drones.pop() ?? (() => { const m = createDroneModel(); m.group.name = 'player drone'; vehicle(m); lighting?.addShadows(m.group, { receive: false }); return m; })();
    model.group.visible = true;
    return model;
  }
  // Another player's Traveler (minigames/traveler/horse.js): made from the statue, so none where that did not load
  const horses = [];
  function takeHorse() {
    const horse = horses.pop() ?? createHorse({ scene, lighting });
    horse?.show(true);
    return horse;
  }
  function releaseHorse(p) { if (!p.horse) return; p.horse.show(false); horses.push(p.horse); p.horse = null; holdStatue(scene, p, false); }
  function releaseModels(p) {
    releaseHorse(p);
    if (p.scooterModel) { p.scooterModel.group.visible = false; scooters.push(p.scooterModel); p.scooterModel = null; }
    if (p.drone) { p.drone.group.visible = false; drones.push(p.drone); p.drone = null; }
  }

  // Makes figures a few parts at a time, nearest first, within the frame's budget
  function build(budgetMs) {
    if (!building.length) return;
    building.sort((a, b) => a.dist - b.dist);
    const until = performance.now() + budgetMs;
    while (building.length && performance.now() < until) {
      const p = building[0];
      if (!players.has(p.nid) || !p.building) { building.shift(); continue; }
      const step = p.building.steps.next();
      if (!step.done) continue;
      building.shift();
      const figure = step.value, rev = p.building.rev;
      p.building = null;
      if (rev !== records.get(p.nid)?.rev) { dropFigure(figure); continue; } // changed again meanwhile
      if (p.figure) dropFigure(p.figure);
      figure.group.name = `player #${p.nid}`;
      figure.group.userData.goesInside = true; // drawn indoors too (src/interiors/interiors.js)
      scene.add(figure.group);
      lighting?.addShadows(figure.group);
      figure.merged?.setShadow('none');
      p.figure = figure; p.rev = rev; p.mode = -1; // the pose is set afresh next frame
    }
  }
  function wantFigure(p) {
    const record = records.get(p.nid);
    if (!record || p.building || (p.figure && p.rev === record.rev)) return;
    p.building = { rev: record.rev, steps: createStudentSteps(record.ap.record, { merged: true }) };
    building.push(p);
  }

  // ---------- every frame ----------
  const ranked = [];
  // serverNow: server time in ms (net client), or null before it is known. focus: { x, y, z } the player (or camera)
  function frameUpdate(dt, { serverNow, focus }) {
    frame++;
    if (serverNow === null) return;
    const now = serverNow / 1000;
    frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    ranked.length = 0;
    for (const p of players.values()) {
      p.track.sample(now, p.pose, dt);
      p.dist = Math.hypot(p.pose.x - focus.x, p.pose.z - focus.z, (p.pose.y - focus.y) * 0.5);
      ranked.push(p);
    }
    ranked.sort((a, b) => a.dist - b.dist);
    crowd.begin();
    let shadows = 0;
    vehicleShadows = 0;
    for (let i = 0; i < ranked.length; i++) {
      const p = ranked[i];
      const full = i < settings.figures && p.dist < settings.crowdBeyond;
      if (full) wantFigure(p);
      probe.center.set(p.pose.x, p.pose.y + 1, p.pose.z);
      p.onScreen = frustum.intersectsSphere(probe);
      const drawn = full && p.figure && p.rev === records.get(p.nid)?.rev ? 'figure' : full && p.figure ? 'figure' : 'crowd';
      show(p, dt, drawn, shadows < settings.shadows && p.dist < 30);
      if (drawn === 'figure' && p.dist < 30 && p.figure?.group.visible) shadows++;
    }
    crowd.end();
    build(settings.buildBudget);
    tagsUpdate(dt);
  }

  // Scooters and drones casting shadows this frame: only the nearest few (each shadow is drawn once per cascade)
  let vehicleShadows = 0;
  function vehicleShadow(p, model) {
    const cast = vehicleShadows < settings.vehicleShadows && p.dist < 30;
    if (cast) vehicleShadows++;
    setCastShadow(model, cast);
  }

  // One player this frame: figure or plain crowd figure, scooter, drone, transitions
  function show(p, dt, drawn, shadow) {
    const s = p.pose, record = records.get(p.nid);
    // Mode changes start their transformation (as the player's own drone.js shows it)
    if (s.m !== p.mode) {
      const from = p.mode;
      p.mode = s.m; p.modeTime = 0;
      p.figure?.setActivity(s.m === MODE.ride ? { kind: 'scooter' } : s.m === MODE.horse ? { kind: 'horse' } : null);
      if (from === -1) p.modeTime = 10; // first sight: no transformation replayed
    }
    p.modeTime += dt;
    // Movement since last frame (for legs and wheels); a jump is not a stride
    const last = p.last ?? (p.last = { x: s.x, y: s.y, z: s.z });
    let moved = Math.hypot(s.x - last.x, s.z - last.z);
    const jumped = moved > settings.snap || (moved > 1.2 && throughDoor(last, s));
    if (jumped) moved = 0;
    const vx = dt > 0 && !jumped ? (s.x - last.x) / dt : 0, vz = dt > 0 && !jumped ? (s.z - last.z) / dt : 0;
    p.speed = Math.hypot(vx, vz); p.climb = dt > 0 && !jumped ? (s.y - last.y) / dt : 0; // for the sound of their scooter or drone
    last.x = s.x; last.y = s.y; last.z = s.z;

    // ---------- the drone ----------
    const droneShown = isDroneMode(s.m) || (s.m === MODE.droneVanish && p.modeTime < VANISH);
    if (droneShown && p.dist < settings.crowdBeyond) {
      p.drone ??= takeDrone();
      const d = p.drone;
      let scale = 1, y = s.y;
      if (s.m === MODE.droneUp) scale = 0.25 + 0.75 * ease(Math.min(1, p.modeTime / RISE));
      if (s.m === MODE.droneVanish) { scale = Math.max(0.001, 1 - ease(Math.min(1, p.modeTime / VANISH))); y = s.y + CHEST; }
      d.group.scale.setScalar(scale);
      d.group.position.set(s.x, y, s.z);
      const t = p.droneTilt, fx = Math.sin(s.h), fz = Math.cos(s.h);
      t.p += (THREE.MathUtils.clamp((vx * fx + vz * fz) / 24, -1, 1) * 0.32 - t.p) * Math.min(1, dt * 5);
      t.r += (THREE.MathUtils.clamp(-(vx * fz - vz * fx) / 24, -1, 1) * 0.32 - t.r) * Math.min(1, dt * 5);
      d.group.rotation.set(0, s.h, 0);
      d.setTilt(t.p, t.r);
      d.spin(dt, 30 + Math.hypot(vx, vz) * 1.5);
      vehicleShadow(p, d);
    } else if (p.drone) { p.drone.group.visible = false; drones.push(p.drone); p.drone = null; }

    // ---------- the scooter ----------
    const riding = s.m === MODE.ride;
    const sc = riding ? { x: s.x, y: s.y, z: s.z, h: s.h } : p.scooter;
    if (sc && p.dist < settings.crowdBeyond) {
      const fresh = !p.scooterModel;
      p.scooterModel ??= takeScooter();
      const m = p.scooterModel, shown = p.scooterShown;
      const before = { x: shown.x, z: shown.z };
      if (fresh || riding || Math.hypot(sc.x - shown.x, sc.z - shown.z) > 6) Object.assign(shown, sc);
      else { const k = Math.min(1, dt * 12); shown.x += (sc.x - shown.x) * k; shown.y += (sc.y - shown.y) * k; shown.z += (sc.z - shown.z) * k; shown.h += Math.atan2(Math.sin(sc.h - shown.h), Math.cos(sc.h - shown.h)) * k; }
      const along = (shown.x - before.x) * Math.sin(shown.h) + (shown.z - before.z) * Math.cos(shown.h);
      p.scooterStill = Math.abs(along) < 0.002 ? p.scooterStill + dt : 0;
      const parked = !riding && p.scooterStill > 0.3;
      m.group.position.set(shown.x, shown.y, shown.z);
      m.group.rotation.set(0, shown.h, parked ? PARKED_LEAN : riding ? s.l : 0);
      m.setParked(parked);
      m.roll(along);
      vehicleShadow(p, m);
    } else if (p.scooterModel) { p.scooterModel.group.visible = false; scooters.push(p.scooterModel); p.scooterModel = null; }

    // ---------- Traveler ----------
    const mounted = s.m === MODE.horse;
    if (mounted && p.dist < settings.crowdBeyond) p.horse ??= takeHorse(); else releaseHorse(p);
    if (p.horse) {
      const spot = STATUE_SPOTS.traveler, back = vx * Math.sin(s.h) + vz * Math.cos(s.h) < -0.1;
      p.horse.pose(dt, { x: s.x, y: s.y, z: s.z, heading: s.h, lean: s.l, speed: (back ? -1 : 1) * Math.min(24, p.speed), grounded: s.g, vy: s.vy, wake: Math.min(1, p.modeTime / 1.5), live: Math.min(1, Math.max(0, p.modeTime / 1.5 - 1)) });
      holdStatue(scene, p, Math.hypot(s.x - spot.x, s.z - spot.z) < 3); // one Traveler to a pedestal, while they are still on it
    }

    // ---------- the person ----------
    let personScale = 1;
    if (s.m === MODE.droneUp) personScale = Math.max(0.001, 1 - ease(Math.min(1, p.modeTime / RISE)));
    else if (isDroneMode(s.m)) personScale = 0;
    else if (s.m === MODE.droneVanish) personScale = Math.max(0.001, ease(Math.min(1, p.modeTime / VANISH)));
    const y = riding ? s.y + SCOOTER.deck : mounted ? s.y + HORSE.seat : s.y, carried = riding || mounted;
    const motion = p.motion;
    motion.moved = carried ? 0 : moved; motion.grounded = carried || s.g; motion.vy = carried ? 0 : s.vy;
    motion.landed = !p.wasGrounded && motion.grounded; motion.landingSpeed = motion.landed ? Math.max(0, -p.lastVy) : 0;
    p.wasGrounded = motion.grounded; p.lastVy = motion.vy;
    // For the plain figure: where it is in its stride, and how much it is walking
    p.phase += (motion.moved / 1.45) * Math.PI * 2;
    p.amount += ((dt > 0 && motion.grounded ? Math.min(1, motion.moved / dt / 3) : 0) - p.amount) * Math.min(1, dt * 8);

    if (drawn === 'figure' && p.figure && personScale > 0) {
      const g = p.figure.group;
      g.visible = true;
      g.position.set(s.x, y, s.z);
      g.rotation.set(0, s.h, riding ? s.l : 0);
      g.scale.setScalar(record.look.scale * personScale);
      // Posed every frame when near and on screen, less often otherwise (the movement adds up meanwhile)
      const every = !p.onScreen ? 8 : p.dist < 30 ? 1 : p.dist < 80 ? 2 : 4;
      p.skipped += dt; p.skippedMoved += motion.moved;
      if ((frame + p.nid) % every === 0 || motion.landed) {
        const moving = motion.moved; motion.moved = p.skippedMoved;
        p.figure.update(p.skipped, motion);
        motion.moved = moving; p.skipped = 0; p.skippedMoved = 0;
      }
      if (p.horse) p.horse.seat(g, p.figure.status.pelvis ?? 0.9);
      p.figure.merged?.setShadow(shadow ? 'full' : 'none');
    } else {
      if (p.figure) p.figure.group.visible = false;
      if (personScale > 0 && record) crowd.add(s.x, y, s.z, s.h, record.look.scale * personScale, record.colors, p.phase, carried ? 0 : p.amount, -1, 1);
    }
  }

  // Just above a player's head (or their drone)
  function overHead(p, out) {
    const s = p.pose;
    const lift = isDroneMode(s.m) ? 0.45 : (s.m === MODE.ride ? SCOOTER.deck : s.m === MODE.horse ? HORSE.seat : 0) + 1.95 * (records.get(p.nid)?.look.scale ?? 1) + 0.18;
    return out.set(s.x, s.y + lift, s.z);
  }

  // ---------- name tags ----------
  function tagsUpdate(dt) {
    if (!names) return;
    let shown = 0;
    for (const p of ranked) {
      if (shown >= settings.names || p.dist > settings.nameRange) { hideTag(p); continue; }
      overHead(p, head);
      // Hidden behind walls (checked a few times a second), off screen, or too close to read past
      p.tagCheck -= dt;
      if (p.tagCheck <= 0) { p.tagCheck = 0.25; p.tagHidden = blocked(camera.position, head); }
      head.project(camera);
      if (p.tagHidden || head.z < -1 || head.z > 1 || Math.abs(head.x) > 1.05 || Math.abs(head.y) > 1.05 || p.dist < 1) { hideTag(p); continue; }
      if (!p.tag) { p.tag = tags.pop() ?? Object.assign(document.createElement('div'), { className: 'mp-name' }); names.appendChild(p.tag); }
      if (p.tag.textContent !== p.name) p.tag.textContent = p.name;
      const x = (head.x * 0.5 + 0.5) * window.innerWidth, y = (-head.y * 0.5 + 0.5) * window.innerHeight;
      p.tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      p.tag.style.opacity = String(Math.min(1, (settings.nameRange - p.dist) / 6));
      shown++;
    }
  }
  function hideTag(p) { if (p.tag) { p.tag.remove(); tags.push(p.tag); p.tag = null; } }

  return {
    add, remove, update, appearance, clear,
    frame: frameUpdate,
    // Everyone's feet, for their footsteps (audio/sound.js): walk(pose, phase, motion) for those on foot, lift(pose) for the rest
    eachWalker(walk, lift) {
      for (const p of players.values()) {
        if (p.pose.m === MODE.walk) walk(p.pose, p.figure?.group.visible ? p.figure.status.phase : p.phase, p.motion); else lift(p.pose);
      }
    },
    // The motors running (audio/motors.js): fn(key, 'scooter' | 'drone', pose, speed, climb) for everyone riding or flying
    eachMotor(fn) {
      for (const p of players.values()) {
        if (p.pose.m === MODE.ride) fn(p, 'scooter', p.pose, p.speed ?? 0, 0);
        else if (isDroneMode(p.pose.m)) fn(p, 'drone', p.pose, p.speed ?? 0, p.climb ?? 0);
      }
    },
    // Where each other player stands (for not putting anyone down on top of them): fn(x, y, z, mode)
    forEach(fn) { for (const p of players.values()) fn(p.pose.x, p.pose.y, p.pose.z, p.pose.m); },
    someoneAt(x, z, radius) { for (const p of players.values()) if (!isDroneMode(p.pose.m) && Math.hypot(p.pose.x - x, p.pose.z - z) < radius) return true; return false; },
    // Just above player nid's head, for their chat bubble; null when they are not in range
    headOf(nid, out) { const p = players.get(nid); return p ? overHead(p, out) : null; },
    // Everyone in range, nearest first: [{ pid, name, dist }]
    people() { return [...players.values()].filter((p) => p.pid).sort((a, b) => a.dist - b.dist).map((p) => ({ pid: p.pid, name: p.name, dist: p.dist })); },
    get count() { return players.size; },
    // For checks: what is drawn
    info() {
      let figures = 0, crowdCount = crowd.count, drones = 0, scooterCount = 0;
      for (const p of players.values()) { if (p.figure?.group.visible) figures++; if (p.drone) drones++; if (p.scooterModel) scooterCount++; }
      return { players: players.size, figures, crowd: crowdCount, drones, scooters: scooterCount, building: building.length, cached: cache.size, records: records.size, tags: names ? names.childElementCount : 0 };
    },
    player(nid) { const p = players.get(nid); return p ? { nid, name: p.name, rev: p.rev, record: records.get(nid)?.ap.record ?? null, pose: { ...p.pose }, figure: !!p.figure, figureVisible: !!p.figure?.group.visible, scooter: p.scooter, scooterShown: !!p.scooterModel?.group.visible, drone: !!p.drone?.group.visible, delay: p.track.delay, look: records.get(nid)?.look ?? null, figureLook: p.figure?.look ?? null } : null; },
    get nids() { return [...players.keys()]; },
  };
}
