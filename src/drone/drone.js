// Drone mode: the player turns into a drone and flies. It only connects things:
//   flight.js             how it flies (walls, floors, ceilings, the map's edge)
//   model.js              how it looks
//   follow-camera.js      the camera behind it (or under its nose, in first person)
//   ui/drone-hud.js       the flight panel and notices
// main.js decides when: Tab turns the walker into the drone (start) and the
// drone back into the walker (land, at a spot spawn.js found). Each change is
// a short transformation: a gold ring, the person shrinking away as the drone
// appears and rises (or the drone settling and the person growing back).
import * as THREE from 'three';
import { axis, isHeld } from '../controls/input.js';
import { createFlight } from './flight.js';
import { createDroneModel } from './model.js';
import { createFollowCamera, PIVOT_HEIGHT } from '../controls/follow-camera.js';
import { createDroneHud } from '../ui/drone-hud.js';
import { DRONE, EYE_HEIGHT, GOLD } from '../config.js';
import { BOUNDS } from '../projection.js';

const LOOK_SENSITIVITY = 0.0025; // radians per pixel, as on foot
const CAMERA_BACK = 3.2; // meters the third-person camera stays behind the drone
const RISE = 0.7; // seconds of turning into the drone
const VANISH = 0.5; // seconds of the person growing back after landing
const CHEST = 1.0; // the drone appears this far above the player's feet
const ease = (t) => t * t * (3 - 2 * t);
const angleTo = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createDrone({ scene, lighting, camera, domElement, character, hud }) {
  const world = { collision: null, surfaces: null, bounds: BOUNDS, people: null };
  const flight = createFlight(world);
  const s = flight.state;
  const follow = createFollowCamera(camera, { distance: CAMERA_BACK });
  const ui = createDroneHud({ root: hud.root });
  let model = null, ring = null;
  let phase = null; // null (a walker), 'rising', 'flying', 'landing', 'vanish'
  let t = 0, from = null, to = null, landed = null;
  let yaw = 0, pitch = 0.3, firstPerson = false;
  let heading = 0, tiltPitch = 0, tiltRoll = 0, scripted = null;

  domElement.ownerDocument.addEventListener('mousemove', (event) => {
    if (!phase || document.pointerLockElement !== domElement) return;
    yaw -= event.movementX * LOOK_SENSITIVITY;
    pitch = clampPitch(pitch + event.movementY * LOOK_SENSITIVITY);
  });
  const clampPitch = (p) => (firstPerson ? THREE.MathUtils.clamp(p, -1.2, 1.5) : THREE.MathUtils.clamp(p, -0.5, 1.45));

  function ensureModel() {
    if (model) return;
    model = createDroneModel();
    model.group.visible = false;
    scene.add(model.group);
    lighting?.addShadows(model.group, { receive: false });
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    ring.visible = false;
    scene.add(ring);
  }

  // The gold ring of a transformation at (x, y, z), k: 0..1 of the way through
  function showRing(x, y, z, k) {
    ring.visible = k < 1;
    ring.position.set(x, y, z);
    ring.scale.setScalar(0.4 + k * 1.8);
    ring.material.opacity = 0.85 * (1 - k);
  }

  // The walker becomes the drone. player: { x, y, z } feet; view: { yaw, pitch, firstPerson } carried over
  function start(player, view) {
    ensureModel();
    yaw = view.yaw; firstPerson = !!view.firstPerson; pitch = clampPitch(firstPerson ? view.pitch : Math.max(0.15, view.pitch));
    heading = yaw + Math.PI;
    from = { x: player.x, y: player.y, z: player.z };
    flight.place(player.x, player.y + CHEST, player.z);
    to = { y: Math.min(DRONE.ceiling, s.y + (DRONE.takeOff - CHEST)) };
    phase = 'rising'; t = 0; landed = null;
    model.group.visible = true;
    follow.reset(s.y - PIVOT_HEIGHT);
    show(0);
  }

  // Back to a walker at `spot` ({ x, y, z } from spawn.js); onLanded(spot) is called once the drone is down
  function land(spot, onLanded) {
    if (phase !== 'flying') return false;
    phase = 'landing'; t = 0;
    from = { x: s.x, y: s.y, z: s.z };
    to = { x: spot.x, y: spot.y + CHEST, z: spot.z, time: THREE.MathUtils.clamp(Math.hypot(spot.x - s.x, spot.y + CHEST - s.y, spot.z - s.z) / 9, 0.5, 2.6) };
    landed = { spot, onLanded };
    return true;
  }

  // One frame. paused: help is open (everything holds still)
  function update(dt, { paused = false } = {}) {
    if (!phase) return;
    if (paused) dt = 0;
    t += dt;
    if (phase === 'rising') {
      const k = Math.min(1, t / RISE), e = ease(k);
      s.y = from.y + CHEST + (to.y - from.y - CHEST) * e;
      model.group.scale.setScalar(0.25 + 0.75 * e);
      character.group.scale.setScalar(Math.max(0.001, 1 - e));
      character.group.visible = k < 1;
      showRing(from.x, from.y + 0.9, from.z, k);
      if (k >= 1) { phase = 'flying'; character.group.scale.setScalar(1); }
    } else if (phase === 'flying') {
      const input = scripted ?? { forward: axis('back', 'forward'), right: axis('left', 'right'), up: axis('descend', 'ascend'), fast: isHeld('sprint') };
      flight.step(dt, input, yaw);
    } else if (phase === 'landing') {
      const k = Math.min(1, t / to.time), e = ease(k);
      s.x = from.x + (to.x - from.x) * e; s.y = from.y + (to.y - from.y) * e; s.z = from.z + (to.z - from.z) * e;
      s.vx = s.vy = s.vz = 0;
      if (k >= 1) {
        phase = 'vanish'; t = 0;
        const { spot, onLanded } = landed;
        onLanded(spot); // the walker is put down (walk-controls), shown growing back below
        character.group.scale.setScalar(0.001);
      }
    }
    if (phase === 'vanish') {
      const k = Math.min(1, t / VANISH), e = ease(k);
      character.group.scale.setScalar(Math.max(0.001, e));
      model.group.scale.setScalar(Math.max(0.001, 1 - e));
      showRing(landed.spot.x, landed.spot.y + 0.9, landed.spot.z, k);
      if (k >= 1) { phase = null; model.group.visible = false; character.group.scale.setScalar(1); ring.visible = false; ui.update(0, null); }
      return; // the walker's camera has taken over
    }
    show(dt);
  }

  // The drone and the camera where the flight put them
  function show(dt) {
    // The body turns to face the view; it leans into its motion like a real quadcopter
    heading += angleTo(yaw + Math.PI, heading) * Math.min(1, dt * 6);
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const along = s.vx * fx + s.vz * fz, side = -(s.vx * fz - s.vz * fx); // forward, and to the drone's right
    tiltPitch += (THREE.MathUtils.clamp(along / DRONE.fast, -1, 1) * 0.32 - tiltPitch) * Math.min(1, dt * 5);
    tiltRoll += (THREE.MathUtils.clamp(side / DRONE.fast, -1, 1) * 0.32 - tiltRoll) * Math.min(1, dt * 5);
    model.group.position.set(s.x, s.y, s.z);
    model.group.rotation.set(0, heading, 0);
    model.setTilt(tiltPitch, tiltRoll);
    model.spin(dt, 30 + Math.hypot(s.vx, s.vz) * 1.5 + Math.max(0, s.vy) * 3);
    // The camera: behind and a little above, or (first person) under the nose looking out
    const target = firstPerson ? { x: s.x, y: s.y - EYE_HEIGHT - 0.06, z: s.z } : { x: s.x, y: s.y - PIVOT_HEIGHT + 0.3, z: s.z };
    const hide = follow.update(dt, target, { yaw, pitch, firstPerson }, world);
    if (phase !== 'rising' || t > RISE * 0.5) model.group.visible = !hide;
    ui.update(dt, phase === 'flying' || phase === 'rising' ? { altitude: flight.altitude, height: s.y, speed: flight.speed, ceiling: s.y >= DRONE.ceiling - 0.05 } : null);
  }

  return {
    start, land, update,
    setWorld(collision, surfaces) { world.collision = collision; world.surfaces = surfaces; },
    setPeople(fn) { world.people = fn; }, // see flight.js
    toggleFirstPerson() { firstPerson = !firstPerson; follow.reset(s.y - PIVOT_HEIGHT); pitch = clampPitch(pitch); },
    notify: (text, seconds) => ui.notify(text, seconds),
    get active() { return phase !== null; }, // a drone (taking off, flying, landing)
    get flying() { return phase === 'flying'; }, // under the player's control
    get phase() { return phase; },
    get position() { return s; }, // { x, y, z } of the drone's middle
    get yaw() { return yaw; }, get pitch() { return pitch; }, get firstPerson() { return firstPerson; },
    get altitude() { return flight.altitude; },
    get underside() { return s.y - DRONE.half; },
    flight, ui,
    get model() { return model; },
    // For automated checks: steer directly ({ forward, right, up, fast }) or null to hand back the keyboard; turn the view
    drive(input) { scripted = input; },
    look(nextYaw, nextPitch = pitch) { yaw = nextYaw; pitch = clampPitch(nextPitch); },
  };
}
