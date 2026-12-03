// DEVELOPMENT ONLY. Opened with ?students in the page address, instead of
// the campus: a plain room showing generated students side by side, for
// checking how the appearance catalog looks and fits. It has its own drawing
// surface and camera and never starts the game, so it cannot interfere with
// play or with the navigation tools.
//   ?students            twenty students from a seed
//   ?students=new        one student wearing each option added in catalog version 2
//   ?students=campus     the 150 campus students exactly as the game makes them (?students=campus&n=200)
// The gait buttons include the seated activities (sit, study, eat, phone).
// From the console: __students.regenerate('seed'), __students.select(3), __students.export()
import * as THREE from 'three';
import { generateGroup, generateAppearance, exportAppearance, importAppearance, validateAppearance } from '../appearance.js';
import { createStudent } from '../student.js';
import { sharedCounts } from '../parts.js';
import { CATALOG, CATALOG_VERSION, SLOTS, ADDED_IN, find } from '../catalog.js';
import { WALK_SPEED, RUN_SPEED, NPC } from '../../config.js';
import { studentLook } from '../../npc/roster.js';

const COUNT = 20, SPACING = 1.8;

// One student per option added in version 2, each with otherwise ordinary
// choices that the option can be worn with (a bag needs no backpack, a hat short hair)
export function newOptionRecords() {
  const out = [];
  for (const [slot, list] of Object.entries(ADDED_IN(2))) {
    if (slot.endsWith('Colors')) continue;
    const seen = new Set();
    for (const entry of list) {
      if (seen.has(entry.recipe)) continue; // one of each shape (the other colors are palettes)
      seen.add(entry.recipe);
      // Nothing else carried or worn on top, so the option itself is in plain view
      const fixed = { hairstyle: 'short-swept', backpack: 'none', backpackColors: null, accessory: 'none', headwear: 'none', bag: 'none', ...(slot === 'shoes' ? { bottom: 'athletic-shorts' } : {}), [slot]: entry.id };
      // The first seed whose other choices go with this option
      for (let n = 0; n < 50; n++) {
        try { out.push({ ...generateAppearance(`new-option/${entry.id}/${n}`, fixed), id: `${slot}:${entry.id}` }); break; } catch { /* another seed */ }
      }
    }
  }
  return out;
}

export function startPreview() {
  document.getElementById('intro')?.remove();
  for (const canvas of document.querySelectorAll('body > canvas')) canvas.style.display = 'none'; // the game's own (idle) surface
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.cssText = 'position:fixed;inset:0';
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#DCE3EA');
  scene.add(new THREE.HemisphereLight('#F4F7FB', '#B9AE9C', 1.9));
  const sun = new THREE.DirectionalLight('#FFF1DC', 2.6);
  sun.position.set(6, 12, 9); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#CFC9BD', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: '#990000' }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.visible = false;
  scene.add(ring);

  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  const view = { target: new THREE.Vector3(0, 0.8, 0), distance: 13.5, yaw: 0, pitch: 0.42 };
  const placeCamera = () => {
    camera.position.set(view.target.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.distance, view.target.y + Math.sin(view.pitch) * view.distance, view.target.z + Math.cos(view.yaw) * Math.cos(view.pitch) * view.distance);
    camera.lookAt(view.target);
  };

  const params = new URLSearchParams(location.search), mode = params.get('students') || 'seed';
  let students = [], selected = -1, seed = params.get('seed') || 'usc-2026', gait = 'idle', turn = 0;
  let columns = 5, spacing = SPACING, total = COUNT;
  const spot = (i) => new THREE.Vector3(((i % columns) - (columns - 1) / 2) * spacing, 0, (Math.floor(i / columns) - (Math.ceil(total / columns) - 1) / 2) * spacing);
  function place(record, i) {
    const student = createStudent(record, { merged: total > 40 });
    student.group.position.copy(spot(i));
    student.group.traverse((child) => { if (child.isMesh) child.castShadow = true; });
    scene.add(student.group);
    return student;
  }
  function show(records) {
    for (const student of students) student.dispose();
    total = records.length; columns = total > 40 ? 15 : total > 20 ? 8 : 5; spacing = total > 40 ? 1.25 : SPACING;
    students = records.map(place);
    select(-1);
    return students.map((s) => s.record);
  }
  function regenerate(next = seed) {
    seed = String(next);
    panel.seed.value = seed;
    return show(generateGroup(seed, COUNT));
  }
  const campus = (n = Number(params.get('n')) || NPC.count) => show(Array.from({ length: n }, (_, i) => studentLook(NPC.seed, i + 1)));
  const newOptions = () => show(newOptionRecords());
  function select(i) {
    selected = i;
    // While one student is inspected the others step out of the way; "Whole group" brings them back
    students.forEach((student, k) => { student.group.visible = i < 0 || k === i; });
    ring.visible = i >= 0;
    if (i >= 0) { ring.position.x = students[i].group.position.x; ring.position.z = students[i].group.position.z; }
    panel.record.value = i >= 0 ? JSON.stringify(students[i].record, null, 2) : '';
    panel.note.textContent = i >= 0 ? `${students[i].record.id}: ${describe(students[i].record)}${students[i].issues.length ? ` — ${students[i].issues.join('; ')}` : ''}` : 'Click a student to inspect it.';
    frame(i);
  }
  // Camera on one student, or on the whole group
  function frame(i = selected, side = 'front') {
    const yaw = { front: 0, side: Math.PI / 2, rear: Math.PI }[side] ?? 0;
    if (i >= 0) { view.target.copy(students[i].group.position).setY(0.95 * students[i].look.scale); view.distance = 4.6; view.pitch = 0.08; }
    else { view.target.set(0, 0.8, 0); view.distance = total > 40 ? 26 : total > 20 ? 17 : 13.5; view.pitch = 0.42; }
    view.yaw = yaw; turn = yaw;
  }
  // Replace the selected student with one made from a pasted record (shows that a saved record recreates the same student)
  function load(text) {
    const { record, problems } = importAppearance(text);
    const i = Math.max(0, selected);
    students[i].dispose();
    students[i] = place(record, i);
    select(i);
    return problems;
  }

  const panel = buildPanel({
    regenerate: () => regenerate(panel.seed.value), random: () => regenerate(Math.random().toString(36).slice(2, 8)), campus: () => campus(), newOptions,
    view: (side) => frame(selected, side), all: () => select(-1), gait: (g) => { gait = g; },
    exportOne: () => { if (selected >= 0) download(`${students[selected].record.id}.json`, exportAppearance(students[selected].record)); },
    exportAll: () => download(`students-${seed}.json`, JSON.stringify(students.map((s) => s.record))),
    load: () => { const problems = load(panel.record.value); if (problems.length) panel.note.textContent += ` — ${problems.join('; ')}`; },
  });

  // Click to select; drag to turn the view; scroll to move closer
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let dragged = 0, down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; dragged = 0; });
  window.addEventListener('pointermove', (e) => { if (!down) return; view.yaw -= (e.clientX - down.x) * 0.008; view.pitch = Math.max(-0.1, Math.min(1.2, view.pitch + (e.clientY - down.y) * 0.005)); dragged += Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y); down = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointerup', (e) => {
    if (down && dragged < 5 && e.target === renderer.domElement) {
      mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(students.map((s) => s.group), true)[0];
      let found = -1;
      if (hit) students.forEach((s, i) => { let o = hit.object; while (o) { if (o === s.group) found = i; o = o.parent; } });
      select(found);
    }
    down = null;
  });
  renderer.domElement.addEventListener('wheel', (e) => { e.preventDefault(); view.distance = Math.max(1.6, Math.min(22, view.distance * (1 + e.deltaY * 0.0015))); }, { passive: false });
  window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

  if (mode === 'campus') campus(); else if (mode === 'new') newOptions(); else regenerate(seed);
  let last = performance.now(), since = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.05); last = now;
    // Walking and running in place: the animation is told ground was covered, but nobody moves
    const speed = gait === 'walk' ? WALK_SPEED : gait === 'run' ? RUN_SPEED : 0;
    const activity = ['sit', 'study', 'eat', 'phone', 'sit-phone'].includes(gait) ? gait : null;
    for (const student of students) {
      student.setActivity?.(activity ? { kind: activity, seat: activity === 'phone' ? null : 0.475 } : null);
      student.update(dt, { moved: speed * dt * student.look.scale, grounded: true, vy: 0, landed: false, landingSpeed: 0 });
    }
    placeCamera();
    renderer.render(scene, camera);
    if ((since += dt) > 0.5) { since = 0; const info = renderer.info; panel.stats.textContent = `${info.render.calls} draw calls · ${info.render.triangles.toLocaleString()} triangles · ${info.memory.geometries} shapes · ${info.memory.textures} images · shared: ${JSON.stringify(sharedCounts())}`; window.__studentStats = { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, ...sharedCounts() }; }
  });

  window.__students = {
    regenerate, select, frame, load, campus, newOptions,
    // Replace student i with one made from a seed and fixed choices, e.g. make(0, 'x', { hairstyle: 'ponytail' })
    make(i, studentSeed, overrides) { students[i].dispose(); students[i] = place(generateAppearance(studentSeed, overrides), i); select(i); return students[i].record; },
    gait: (g) => { gait = g; },
    get records() { return students.map((s) => s.record); },
    get selected() { return selected; },
    export: () => (selected >= 0 ? exportAppearance(students[selected].record) : JSON.stringify(students.map((s) => s.record))),
    view, catalogVersion: CATALOG_VERSION, validate: validateAppearance,
    // Lowest point of each student's shoes above the floor (for checking feet are grounded)
    feet: () => students.map((s) => { const b = new THREE.Box3(); s.group.updateWorldMatrix(true, true); s.group.traverse((c) => { if (c.name === 'shoe') b.expandByObject(c); }); return +b.min.y.toFixed(3); }),
  };
}

const describe = (record) => SLOTS.map((slot) => record.options[slot]).filter((v) => v && v !== 'none').join(', ');

function download(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

function buildPanel(actions) {
  const box = document.createElement('div');
  box.id = 'student-preview';
  box.style.cssText = 'position:fixed;top:10px;left:10px;z-index:60;width:320px;max-height:94vh;overflow:auto;padding:10px 12px;background:rgba(20,20,24,.92);color:#eee;font:12px/1.45 system-ui,sans-serif;border-radius:8px';
  const counts = Object.entries(CATALOG).map(([slot, list]) => `${list.length} ${slot}`).join(', ');
  box.innerHTML = `<b style="color:#FFCC00">Student appearance preview (development)</b>
    <div style="color:#aaa;margin:4px 0">Catalog v${CATALOG_VERSION}: ${counts}. Drag to turn, scroll to zoom, click a student.</div>
    <label>Seed <input data-seed style="width:150px"></label>
    <div data-buttons style="margin:6px 0"></div>
    <div data-note style="margin:6px 0;color:#ddd"></div>
    <textarea data-record spellcheck="false" style="width:100%;height:230px;font:11px monospace;background:#111;color:#cfe;border:1px solid #444"></textarea>
    <div data-stats style="margin-top:6px;color:#9ab"></div>`;
  document.body.appendChild(box);
  const buttons = box.querySelector('[data-buttons]');
  const add = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.style.cssText = 'margin:2px 4px 2px 0;padding:3px 7px'; b.onclick = fn; buttons.appendChild(b); };
  add('Regenerate', actions.regenerate); add('New seed', actions.random); add('Whole group', actions.all);
  add('New options', actions.newOptions); add('Campus students', actions.campus);
  add('Front', () => actions.view('front')); add('Side', () => actions.view('side')); add('Rear', () => actions.view('rear'));
  add('Idle', () => actions.gait('idle')); add('Walk', () => actions.gait('walk')); add('Run', () => actions.gait('run'));
  for (const g of ['sit', 'study', 'eat', 'phone', 'sit-phone']) add(g[0].toUpperCase() + g.slice(1), () => actions.gait(g));
  add('Export selected', actions.exportOne); add('Export all', actions.exportAll); add('Load record from box', actions.load);
  return { seed: box.querySelector('[data-seed]'), note: box.querySelector('[data-note]'), record: box.querySelector('[data-record]'), stats: box.querySelector('[data-stats]') };
}
