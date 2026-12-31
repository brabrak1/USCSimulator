// Going inside buildings. An interior stands exactly where its building does,
// in the same meters, so the campus server, the corner map and other players
// need to know nothing about it. While the player is inside:
//   * walking uses the interior's own walls and floors instead of the campus's
//   * only the interior and people in it are drawn (the campus is left out)
//   * the light is steady indoor light, whatever the time outside
// An interior is built the first time its door is used. Doors and elevators
// are used with E (the touch E button does the same), through a short fade.
import * as THREE from 'three';
import { createCollision } from '../controls/collision.js';
import { createWalkSurfaces } from '../player/walk-surfaces.js';
import { PLAYER } from '../config.js';
import { createInteriorMaterials } from './textures.js';
import { createIndoorPeople } from './people.js';
import { createEntranceDoors } from './entrance-doors.js';
import { BUILDINGS } from './index.js';

const SEEN = 70; // meters: how far off students are watched going in at doors
const STAYS = 75 * 60; // campus seconds a student who went in is remembered, should the player follow
const FADE = 0.28; // seconds to black, and the same back

// place(at, world): put the walker at { x, y, z, yaw } in { collision, surfaces }
// someoneAt(x, z, radius): another player there; clock: the campus clock, which the students indoors keep to; people: false for none
export function createInteriors({ scene, lighting, hud, character, outdoors, place, clock, people = true, someoneAt = null }) {
  let inside = null; // the interior the player is in
  let cameBy = null; // the door they came in by
  let offer = null; // what E would do here: { say, act }
  let fade = 0, act = null; // act: waiting for the fade to reach black
  let night = -1;

  scene.add(createEntranceDoors()); // outside, where a building shows no door of its own

  const cover = document.createElement('div');
  cover.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4';
  document.body.appendChild(cover);
  const prompt = document.createElement('div');
  prompt.className = 'scooter-prompt hud-glass';
  prompt.hidden = true;
  hud.stack.appendChild(prompt);
  let notice = '', noticeFor = 0, shown = '';

  // Students seen going in at a door turn up inside. seen: student number -> where they were last outdoors
  let seen = new Map(), look = 0, whose = null;
  const wentIn = []; // { building, n, door, at, pace }, for a while
  function remember(who) {
    if (wentIn.some((w) => w.n === who.n && w.building === who.building && Math.abs(w.at - who.at) < 60)) return; // told twice (a reconnect)
    while (wentIn.length && Math.abs(clock.seconds - wentIn[0].at) > STAYS) wentIn.shift();
    wentIn.push(who);
    who.building.made?.people?.follow(who); // built already, whether or not the player is inside; else when it is (open)
  }
  const doorNear = (x, z, reach) => doorsOf.reduce((best, d) => { const far = Math.hypot(d.door.x - x, d.door.z - z); return far < (best?.far ?? reach) ? { ...d, far } : best; }, null);
  const doorsOf = BUILDINGS.flatMap((building) => building.doors.map((door) => ({ building, door: door.at, to: door.to })));
  // online: the server says who went in instead (wentIn), the same for everyone
  function watch(dt, population, me, online = false) {
    if (online) { seen = new Map(); return; }
    const students = population?.students ?? [];
    if (whose !== population || !students.length) { whose = population; seen = new Map(); return; } // the students were replaced: nobody went in
    if ((look -= dt) > 0) return;
    look = 0.2;
    const now = new Map(), time = clock.seconds;
    for (const { agent } of students) if (!agent.hidden && Math.hypot(agent.body.x - me.x, agent.body.z - me.z) < SEEN) now.set(agent.number, { x: agent.body.x, z: agent.body.z, pace: agent.pace });
    for (const [n, last] of seen) {
      if (now.has(n) || Math.hypot(last.x - me.x, last.z - me.z) > SEEN - 5) continue; // walked off
      const at = doorNear(last.x, last.z, 3);
      if (!at) continue;
      remember({ building: at.building, n, door: at.to, at: time, pace: last.pace });
    }
    while (wentIn.length && Math.abs(time - wentIn[0].at) > STAYS) wentIn.shift();
    seen = now;
  }

  // From the server: { p: [[student number, x, z, campus time, pace]] }, who went in where
  function heard({ p = [] }) {
    for (const [n, x, z, at, pace] of p) { const d = doorNear(x, z, 4); if (d && Math.abs(clock.seconds - at) < STAYS) remember({ building: d.building, n, door: d.to, at, pace }); }
  }

  function open(building) {
    if (building.made) return building.made;
    for (const other of BUILDINGS) if (other.made) close(other); // one is kept at a time
    const plan = building.build(), materials = createInteriorMaterials(plan.rooms, plan.name);
    const group = new THREE.Group();
    group.name = `inside ${plan.name}`;
    group.rotation.y = plan.angle;
    group.position.set(plan.origin.x, 0, plan.origin.z);
    group.add(...plan.builder.meshes(materials));
    // A soft spot under the walker, since nothing indoors casts a shadow
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'varying vec2 vUv; void main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, 0.42 * smoothstep( 0.5, 0.08, distance( vUv, vec2( 0.5 ) ) ) ); }',
    }));
    blob.rotation.x = -Math.PI / 2;
    const root = new THREE.Group();
    root.add(group, blob);
    root.visible = false;
    scene.add(root);
    const inner = { collision: createCollision(plan.outlines, { cell: 2 }), surfaces: createWalkSurfaces(plan.walk, plan.ceilings, { maxSlope: PLAYER.maxSlope }) };
    const crowdMeshes = []; // the plain figures and what they hold: their own to throw away (the detailed figures share theirs)
    const crowd = people && plan.seats.length ? createIndoorPeople({ someoneAt, plan, world: inner, scene: root, onAdd: (figure) => lighting.addShadows(figure), prepareCrowd: (mesh) => { crowdMeshes.push(mesh); lighting.addShadows(mesh, { cast: false }); } }) : null;
    building.made = { id: building.of ?? building.id.split('/').slice(0, 2).join('/'), plan, root, crowdMeshes, blob, materials, world: inner, people: crowd };
    if (crowd) for (const who of wentIn) if (who.building === building) crowd.follow(who);
    return building.made;
  }

  function close(building) {
    const { root, blob, materials, people: crowd } = building.made;
    for (const mesh of building.made.crowdMeshes) lighting.dropShadows(mesh);
    crowd?.dispose();
    blob.geometry.dispose(); blob.material.dispose();
    root.removeFromParent();
    root.traverse((o) => { if (o.name.startsWith('interior ')) o.geometry.dispose(); });
    for (const material of Object.values(materials)) { material.map?.dispose(); material.dispose(); }
    building.made = null;
  }

  function goInside(building, door) {
    inside = open(building);
    cameBy = door;
    lighting.setIndoors(true);
    night = -1;
    place(door.to, inside.world);
  }
  // at: where to stand outside; null: leave the player where they are (the caller puts them somewhere)
  function goOutside(at) {
    inside = null;
    lighting.setIndoors(false);
    place(at, outdoors());
  }

  const near = (spot, me) => Math.abs(me.y - spot.at.y) < 1 && Math.hypot(me.x - spot.at.x, me.z - spot.at.z) < spot.radius;
  // Out by the door one came in at: back to that entrance, which may be another than the door's own (index.js)
  const wayOut = (spot) => (cameBy?.out && Math.hypot(cameBy.to.x - spot.at.x, cameBy.to.z - spot.at.z) < 1.5 ? cameBy.out : spot.out);
  function offered(me) {
    if (inside) {
      const spot = inside.plan.spots.find((s) => near(s, me));
      return spot ? { say: spot.say, act: spot.to ? () => place(spot.to, inside.world) : () => goOutside(wayOut(spot)) } : null;
    }
    let found = null, best = Infinity; // the nearest: entrances may stand side by side
    for (const building of BUILDINGS) for (const door of building.doors) {
      const far = Math.hypot(me.x - door.at.x, me.z - door.at.z);
      if (far < best && near({ at: door.at, radius: door.radius }, me)) { best = far; found = { say: door.say, act: () => goInside(building, door) }; }
    }
    return found;
  }

  return {
    // Every frame. me: the walker's feet; ready: on foot, with nothing open over the game
    update(dt, me, ready) {
      if (act) {
        fade = Math.min(1, fade + dt / FADE);
        if (fade === 1) { const now = act; act = null; now(); }
      } else if (fade > 0) fade = Math.max(0, fade - dt / FADE);
      cover.style.opacity = String(fade);
      offer = ready && !act && fade < 0.5 ? offered(me) : null;
      noticeFor = Math.max(0, noticeFor - dt);
      const html = noticeFor > 0 ? notice : offer ? `<kbd>E</kbd> ${offer.say}` : '';
      if (html !== shown) { shown = html; prompt.innerHTML = html; prompt.hidden = !html; }
      if (inside) {
        inside.people?.update(dt, me, clock.seconds, clock.rate);
        inside.blob.position.set(me.x, inside.world.surfaces.heightAt(me.x, me.z, me.y, 0.3) + 0.022, me.z);
        const light = lighting.outdoorLight; // the windows darken with the day
        if (Math.abs(light - night) > 0.005) { night = light; inside.materials.view.color.setRGB(0.05 + 0.95 * light, 0.07 + 0.93 * light, 0.12 + 0.88 * light); }
      }
    },
    watch, wentIn: heard,
    // The player walking into a student indoors (walk-controls.js setPeople), or null
    contact: (player, before, dt) => inside?.people?.contact(player, before, dt) ?? null,
    // E. -> true when it was for a door or an elevator
    interact() {
      if (!offer || act) return false;
      act = offer.act;
      offer = null;
      return true;
    },
    // Draws the frame. Indoors, everything else at the top of the scene is left out for just this picture.
    // people: the figures that may stand indoors too (other players)
    draw(render) {
      if (!inside) return render();
      const hidden = [];
      for (const object of scene.children) {
        if (!object.visible || object.isLight || object === character.group || object.userData.goesInside) continue;
        object.visible = false;
        hidden.push(object);
      }
      inside.root.visible = true;
      try { render(); } finally {
        inside.root.visible = false;
        for (const object of hidden) object.visible = true;
      }
    },
    // Out at once, with no fade, when the player is put somewhere else (the campus server's correction)
    // flying: put in the air, never inside
    release(x, z, flying = false) { if (inside && (flying || !inside.plan.contains(x, z))) goOutside(null); act = null; },
    notify(html, seconds = 2.5) { notice = html; noticeFor = seconds; },
    get inside() { return inside; },
    get offering() { return !!offer; },
    get busy() { return !!act; },
    get promptText() { return prompt.hidden ? '' : prompt.textContent; },
  };
}
