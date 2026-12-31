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
import { createFollowCamera, PIVOT_HEIGHT, CAMERA_DISTANCE } from '../controls/follow-camera.js';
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
const lerp = (a, b, k) => a + (b - a) * k;
// The walker's own pitch limits (walk-controls.js), which the view eases into while landing
const walkerPitch = (p, firstPerson) => (firstPerson ? THREE.MathUtils.clamp(p, -1.5, 1.5) : THREE.MathUtils.clamp(p, -0.3, 1.3));
// Where the camera looks from, below the drone's middle: flying (third person, first person), and once landed (the walker's feet)
const AIM = { third: PIVOT_HEIGHT - 0.3, first: EYE_HEIGHT + 0.06, landed: CHEST };

export function createDrone({ scene, lighting, camera, domElement, character, hud }) {
  const world = { collision: null, surfaces: null, bounds: BOUNDS, people: null };
  const flight = createFlight(world);
  const s = flight.state;
  const follow = createFollowCamera(camera, { distance: CAMERA_BACK, lift: 0 });
  const ui = createDroneHud({ root: hud.root, stack: hud.stack });
  let model = null, ring = null;
  let phase = null; // null (a walker), 'rising', 'flying', 'landing', 'vanish'
  let t = 0, from = null, to = null, landed = null;
  let yaw = 0, pitch = 0.3, firstPerson = false;
  let heading = 0, tiltPitch = 0, tiltRoll = 0, scripted = null;

  domElement.ownerDocument.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== domElement) return;
    turnBy(event.movementX, event.movementY);
  });
  // The view turned by (dx, dy) pixels of mouse movement, or of a finger dragged on a touch screen
  // (ui/touch-controls.js: no pointer to capture there)
  function turnBy(dx, dy) {
    if (!phase || phase === 'vanish') return; // vanishing: the walker looks again
    yaw -= dx * LOOK_SENSITIVITY;
    pitch = clampPitch(pitch + dy * LOOK_SENSITIVITY);
  }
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

  // The walker becomes the drone. player: { x, y, z } feet; view: { yaw, pitch, firstPerson, zoom } carried over
  function start(player, view) {
    ensureModel();
    yaw = view.yaw; firstPerson = !!view.firstPerson; pitch = clampPitch(firstPerson ? view.pitch : Math.max(0.15, view.pitch));
    heading = yaw + Math.PI;
    from = { x: player.x, y: player.y, z: player.z };
    flight.place(player.x, player.y + CHEST, player.z);
    // Up to head height, but never into anything overhead (an arcade's roof, a deck)
    to = { y: Math.max(s.y, Math.min(s.y + (DRONE.takeOff - CHEST), flight.roomAbove(s.x, s.z, s.y))) };
    phase = 'rising'; t = 0; landed = null;
    model.group.visible = true;
    follow.setDistance(CAMERA_BACK);
    if (view.zoom) follow.zoom = view.zoom;
    follow.reset(s.y - aimOffset());
    show(0);
  }

  // Back to a walker at `spot` ({ x, y, z } from spawn.js); onLanded(spot) is called once the drone is down
  // The glide: across first (at its own height, which spawn.js found clear), then straight down (also clear);
  // the drone's speed is dropped, and the camera eases into the walker's framing so nothing jumps at the end.
  function land(spot, onLanded) {
    if (phase !== 'flying') return false;
    phase = 'landing'; t = 0;
    s.vx = s.vy = s.vz = 0;
    from = { x: s.x, y: s.y, z: s.z, pitch, aim: aimOffset(), distance: follow.distance / follow.zoom };
    const across = Math.hypot(spot.x - s.x, spot.z - s.z), down = Math.abs(spot.y + CHEST - s.y);
    to = { x: spot.x, y: spot.y + CHEST, z: spot.z, pitch: walkerPitch(pitch, firstPerson), time: THREE.MathUtils.clamp(across / 6 + down / 14, 0.6, 3.2), across: across > 0.05 ? 0.35 : 0 };
    landed = { spot, onLanded };
    return true;
  }
  // How far below the drone's middle the camera's target (the walker's feet) is
  function aimOffset() { return firstPerson ? AIM.first : AIM.third; }

  // At once, no transformation (a correction from the server, which cannot wait for one): flying at (x, y, z),
  // ending any take-off or landing under way (a landing's onLanded is not called). Call start() first if a walker.
  function fly(x, y, z) {
    if (!phase) return false;
    ensureModel();
    flight.place(x, y, z);
    phase = 'flying'; t = 0; landed = null; from = null; to = null;
    model.group.visible = true; model.group.scale.setScalar(1);
    character.group.scale.setScalar(1); character.group.visible = false;
    ring.visible = false;
    pitch = clampPitch(pitch);
    follow.setDistance(CAMERA_BACK);
    follow.reset(s.y - aimOffset());
    show(0);
    return true;
  }
  // At once, no landing: the drone is gone and the walker shows again (the caller puts the walker down)
  function stop() {
    if (!phase) return false;
    phase = null; t = 0; landed = null; from = null; to = null;
    if (model) { model.group.visible = false; model.group.scale.setScalar(1); }
    if (ring) ring.visible = false;
    character.group.scale.setScalar(1); character.group.visible = true;
    ui.update(0, null);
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
      const k = Math.min(1, t / to.time);
      // Across in the first part (if snapped to one side), down over the rest; both start and end at rest
      const h = to.across ? ease(Math.min(1, k / to.across)) : 1, v = ease(to.across ? Math.max(0, (k - to.across * 0.6) / (1 - to.across * 0.6)) : k);
      s.x = lerp(from.x, to.x, h); s.z = lerp(from.z, to.z, h); s.y = lerp(from.y, to.y, v);
      s.vx = s.vy = s.vz = 0;
      const e = ease(k);
      pitch = lerp(from.pitch, to.pitch, e);
      if (!firstPerson) follow.setDistance(lerp(from.distance, CAMERA_DISTANCE, e));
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
    // While landing, the target eases down to where the walker's feet will be, so the walker's camera takes over in place
    const aim = phase === 'landing' ? lerp(from.aim, AIM.landed, ease(Math.min(1, t / to.time))) : aimOffset();
    const target = { x: s.x, y: s.y - aim, z: s.z };
    // Landing: the glide is already smooth, so the camera follows it exactly (no lag in height or distance),
    // ending precisely where the walker's camera starts
    if (phase === 'landing') follow.reset(target.y);
    const hide = follow.update(dt, target, { yaw, pitch, firstPerson }, world);
    if (phase !== 'rising' || t > RISE * 0.5) model.group.visible = !hide;
    ui.update(dt, phase === 'flying' || phase === 'rising' ? { altitude: flight.altitude, height: s.y, speed: flight.speed, ceiling: s.y >= DRONE.ceiling - 0.05 } : null);
  }

  return {
    start, land, fly, stop, update, turnBy,
    setWorld(collision, surfaces) { world.collision = collision; world.surfaces = surfaces; },
    setPeople(fn) { world.people = fn; }, // see flight.js
    toggleFirstPerson() { if (phase !== 'flying') return; firstPerson = !firstPerson; follow.reset(s.y - aimOffset()); pitch = clampPitch(pitch); },
    // Scrolled or pinched, as on foot (walk-controls.js)
    zoomBy(factor) {
      if (phase !== 'flying') return;
      const next = follow.zoomBy(factor, firstPerson);
      if (next !== firstPerson) { firstPerson = next; pitch = clampPitch(pitch); }
    },
    get zoom() { return follow.zoom; },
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
    get cameraDistance() { return follow.distance; },
  };
}
