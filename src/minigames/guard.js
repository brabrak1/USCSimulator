// Guard duty: an arcade cabinet beside Tommy Trojan. E starts an 8-bit game
// on a screen of its own over the campus: sweep the flashlight over the
// bushes, and shout at the Bruins but not at the squirrels. The rules are
// guard-rules.js and the pictures guard-art.js.
import * as THREE from 'three';
import { suspendInput } from '../controls/input.js';
import { SCREEN, createGuard } from './guard-rules.js';
import { draw, drawScene, drawStatus, drawAim, write } from './guard-art.js';
import { sign, solid } from './props.js';
import { createMarker } from './marker.js';
import { bestOf, keepBest } from './store.js';

const CABINET = { x: 7, z: 5.5, facing: 1.0814 - Math.PI / 4 }; // beside the statue, facing the plaza as he does
const NEAR = 3; // meters from the ring at which E plays
export const GUARD_SPOT = { x: CABINET.x + Math.sin(CABINET.facing) * 1.4, z: CABINET.z + Math.cos(CABINET.facing) * 1.4 };
export { CABINET };
const SPEED = 150; // pixels a second with the keys
const MOVES = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
const SORRY = { squirrel: ['JUST A SQUIRREL', 'HE HAS A NUT PERMIT'], student: ["THAT'S A FRESHMAN", 'HE WAS NAPPING', 'HE PAYS TUITION'], dog: ['GOOD BOY. SORRY.', 'THAT IS A DOG'] };
const GOTCHA = ['BUSTED!', 'BACK TO WESTWOOD!', 'GOTCHA!', 'NOT TODAY!'];
const TUNE = [45, 0, 45, 48, 0, 45, 50, 48, 43, 0, 43, 46, 0, 43, 48, 46]; // sneaking about
const one = (list) => list[Math.floor(Math.random() * list.length)];

const CSS = `
  .mg-arcade { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; background: rgba(6,6,14,.86); touch-action: none; user-select: none; -webkit-user-select: none; }
  .mg-arcade[hidden] { display: none; }
  .mg-arcade .screen { position: relative; border: 10px solid #1a1b26; border-radius: 16px; background: #000; box-shadow: 0 0 0 3px #990000, 0 0 60px rgba(80,110,255,.28); overflow: hidden; }
  .mg-arcade canvas { display: block; image-rendering: pixelated; cursor: none; }
  .mg-arcade .screen::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, rgba(0,0,0,.16) 0 1px, transparent 1px 3px); }
  .mg-arcade .keys { display: flex; gap: 14px; align-items: center; color: #cfd3e6; font: 600 13px system-ui, sans-serif; }
  .mg-arcade button { font: inherit; color: #fff; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25); border-radius: 999px; padding: 6px 14px; cursor: pointer; }
`;

function buildCabinet() {
  const g = new THREE.Group();
  g.name = 'guard duty cabinet';
  g.add(solid(new THREE.BoxGeometry(0.72, 1, 0.7), '#990000', 0, 0.5, 0), solid(new THREE.BoxGeometry(0.72, 0.8, 0.42), '#990000', 0, 1.35, -0.14), solid(new THREE.BoxGeometry(0.74, 0.06, 0.34), '#1B1D26', 0, 1.02, 0.2), solid(new THREE.BoxGeometry(0.76, 0.24, 0.5), '#FFCC00', 0, 1.8, -0.1));
  g.add(solid(new THREE.CylinderGeometry(0.012, 0.012, 0.1), '#C9CCD3', -0.16, 1.1, 0.24), solid(new THREE.SphereGeometry(0.03, 12, 8), '#E5352B', -0.16, 1.16, 0.24));
  for (const [x, c] of [[0.08, '#FFCC00'], [0.18, '#2D7DD2']]) g.add(solid(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 14), c, x, 1.06, 0.24));
  const title = sign([['GUARD DUTY', 0.52, '900 40px ui-monospace, Menlo, monospace']], 0.72, 0.2, '#990000', '#FFCC00');
  title.position.set(0, 1.8, 0.152);
  const side = sign([['PROTECT', 0.3, '900 44px system-ui'], ['TOMMY', 0.52, '900 62px system-ui'], ['25¢', 0.76, '800 40px system-ui']], 0.62, 0.62, '#990000', '#FFCC00');
  side.position.set(0, 0.55, 0.352);
  // Its own screen, playing to itself: one still picture of the game
  const canvas = Object.assign(document.createElement('canvas'), { width: SCREEN.w, height: SCREEN.h }), c = canvas.getContext('2d'), demo = createGuard({ random: () => 0.4 });
  drawScene(c, { visitors: [{ kind: 'bruin', spot: 1, phase: 'peek', t: 1 }, { kind: 'dog', spot: 7, phase: 'peek', t: 1 }], paint: 1, at: demo.at }, { x: 74, y: 88 }, 0);
  write(c, 'GUARD DUTY', 128, 14, '#FFC72C', 4);
  write(c, 'PRESS E', 128, 160, '#FFFFFF', 3);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.465), new THREE.MeshBasicMaterial({ map }));
  screen.position.set(0, 1.38, 0.074);
  g.add(title, side, screen);
  g.position.set(CABINET.x, 0, CABINET.z); g.rotation.y = CABINET.facing;
  return g;
}

export function createGuardDuty({ scene, lighting, hud, walkControls, sfx }) {
  const cabinet = buildCabinet();
  scene.add(cabinet);
  lighting?.addShadows(cabinet);
  const marker = createMarker(scene, { radius: 0.8 });
  marker.show(GUARD_SPOT.x, 0, GUARD_SPOT.z);
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const root = document.createElement('div');
  root.className = 'mg-arcade'; root.hidden = true;
  root.innerHTML = '<div class="screen"></div><div class="keys"><span>Move the light: mouse, or W A S D</span><span>Shout: click, or Space</span><button type="button">X&nbsp; Leave</button></div>';
  const canvas = Object.assign(document.createElement('canvas'), { width: SCREEN.w, height: SCREEN.h }), g = canvas.getContext('2d');
  root.querySelector('.screen').append(canvas);
  document.body.appendChild(root);

  let game = null, title = false, time = 0, shake = 0, beat = 0, step = 0, record = false;
  const light = { x: 128, y: 120 }, held = new Set(), notes = [];
  const away = () => { const p = walkControls.position; return Math.abs(p.y) > 1.5 ? Infinity : Math.hypot(p.x - GUARD_SPOT.x, p.z - GUARD_SPOT.z); };
  const open = () => !root.hidden;

  function size() { // whole multiples of a pixel where they fit
    const k = Math.min((window.innerWidth - 36) / SCREEN.w, (window.innerHeight - 96) / SCREEN.h), s = k >= 2 ? Math.floor(k * 2) / 2 : k;
    canvas.style.width = `${SCREEN.w * s}px`; canvas.style.height = `${SCREEN.h * s}px`;
  }
  window.addEventListener('resize', () => { if (open()) size(); });

  function begin() {
    if (open()) return;
    if (walkControls.riding) walkControls.dismount();
    if (document.pointerLockElement) document.exitPointerLock();
    suspendInput(true);
    held.clear(); notes.length = 0; title = true; game = null; time = 0;
    root.hidden = false; size();
    sfx.wake(); sfx.chip([[69, 0.08], [72, 0.08], [76, 0.08], [81, 0.2]]);
  }
  function quit() { root.hidden = true; game = null; held.clear(); suspendInput(false); }
  function start() { game = createGuard(); title = false; record = false; notes.length = 0; time = 0; step = 0; beat = 0; }

  function act() { // a click or Space: start, start again, or shout
    if (title) { start(); return; }
    if (game.over) { if (game.t > 1.2) start(); return; }
    game.grab(light.x, light.y);
  }
  const point = (event) => { const r = canvas.getBoundingClientRect(); light.x = Math.max(0, Math.min(SCREEN.w, ((event.clientX - r.left) / r.width) * SCREEN.w)); light.y = Math.max(0, Math.min(SCREEN.h, ((event.clientY - r.top) / r.height) * SCREEN.h)); };
  root.addEventListener('pointermove', point);
  root.addEventListener('pointerdown', (event) => { event.preventDefault(); if (event.target.closest('button')) { quit(); return; } point(event); act(); });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  const say = (text, x, y, color, left = 1.1) => notes.push({ text, x: Math.max(text.length * 2 + 2, Math.min(SCREEN.w - text.length * 2 - 2, x)), y, color, left });
  function hear(e) {
    if (e.type === 'rustle') sfx.crackle();
    else if (e.type === 'peek') sfx.chip([[88, 0.03], [93, 0.03]], 0.018);
    else if (e.type === 'dash') sfx.chip([[60, 0.05], [64, 0.05], [67, 0.05]], 0.04);
    else if (e.type === 'whiff') { sfx.zap(300, 160, 0.09, 0.03); say('...', e.x, e.y - 14, '#8FA0D8', 0.5); }
    else if (e.type === 'caught') { sfx.chip([[72, 0.05], [79, 0.05], [84, 0.1]]); say(e.early ? 'SIXTH SENSE!' : one(GOTCHA), e.x, e.y - 16, '#FFC72C'); say(`+${e.points}`, e.x, e.y - 9, '#FFFFFF'); }
    else if (e.type === 'wrong') { sfx.chip([[50, 0.1], [45, 0.18]]); say(one(SORRY[e.kind]), e.x, e.y - 14, '#FF9C8F', 1.4); }
    else if (e.type === 'splat') { sfx.zap(420, 60, 0.3, 0.1); sfx.splat(1); shake = 0.35; say('SPLAT!', 128, 60, '#7DB8F5'); }
    else if (e.type === 'clear') sfx.chip([[67, 0.09], [71, 0.09], [74, 0.09], [79, 0.22]]);
    else if (e.type === 'won' || e.type === 'lost') { record = keepBest('guard', game.score); if (e.type === 'won') { sfx.fanfare(3); sfx.crowd(); } else sfx.chip([[60, 0.16], [59, 0.16], [58, 0.16], [57, 0.4]], 0.06); }
  }
  const panel = (y, h) => { g.fillStyle = 'rgba(5,6,15,.86)'; g.fillRect(0, y, SCREEN.w, h); g.fillStyle = '#990000'; g.fillRect(0, y, SCREEN.w, 1); g.fillRect(0, y + h - 1, SCREEN.w, 1); };
  const blink = () => time % 1 < 0.65;

  function paintTitle() {
    drawScene(g, { visitors: [], paint: 0 }, { x: 128 + Math.sin(time) * 80, y: 104 + Math.sin(time * 1.7) * 30 }, time);
    panel(12, 40);
    write(g, 'GUARD DUTY', 128, 18, '#FFC72C', 4);
    write(g, 'RIVALRY WEEK. PROTECT TOMMY.', 128, 42, '#FFFFFF');
    panel(118, 62);
    draw(g, 'bruin', 38, 124); write(g, 'BRUIN: SHOUT!', 38, 138, '#7DB8F5');
    draw(g, 'squirrel', 128, 124); draw(g, 'student', 176, 124); draw(g, 'dog', 220, 124); write(g, 'NOT BRUINS: LET THEM BE', 174, 138, '#FF9C8F');
    write(g, 'SHOUT EARLY FOR MORE POINTS, IF YOU DARE', 128, 151, '#CFD3E6');
    if (blink()) write(g, 'CLICK OR SPACE TO START', 128, 165, '#FFC72C');
  }
  function paintGame() {
    g.save();
    if (shake > 0) g.translate(Math.round((Math.random() - 0.5) * 5), Math.round((Math.random() - 0.5) * 5));
    drawScene(g, game, game.phase === 'won' ? null : light, time);
    g.restore();
    for (const n of notes) write(g, n.text, n.x, Math.round(Math.max(11, n.y - (1 - n.left) * 7)), n.color);
    if (game.phase === 'intro') { panel(74, 36); write(g, game.plan.day, 128, 80, '#FFC72C', 3); write(g, game.plan.line, 128, 100, '#FFFFFF'); }
    else if (game.phase === 'clear') { panel(74, 36); write(g, `${game.plan.day} SURVIVED`, 128, 80, '#A9D8B8', 2); write(g, game.paint ? 'THE MORNING CREW SCRUBS HIM DOWN' : 'NOT A DROP ON HIM', 128, 98, '#FFFFFF'); }
    else if (game.over) {
      const won = game.phase === 'won', c = game.counts;
      panel(48, 98);
      write(g, won ? 'GAME DAY!' : game.why === 'paint' ? 'TOMMY IS BLUE' : 'RELIEVED OF DUTY', 128, 55, won ? '#FFC72C' : '#7DB8F5', 3);
      write(g, won ? 'TOMMY SHINES. FIGHT ON.' : game.why === 'paint' ? 'WESTWOOD IS INSUFFERABLE ABOUT IT' : 'THE SQUIRRELS HAVE A LAWYER', 128, 76, '#FFFFFF');
      write(g, `SCORE ${game.score}${record ? '  NEW BEST!' : ''}`, 128, 90, '#FFC72C', 2);
      write(g, `BRUINS ${c.caught}   SIXTH SENSE ${c.early}   INNOCENT ${c.wrong}`, 128, 108, '#CFD3E6');
      if (game.t > 1.2 && blink()) write(g, 'CLICK OR SPACE: AGAIN    X: LEAVE', 128, 128, '#FFFFFF');
    }
    drawStatus(g, game, bestOf('guard'));
    if (game.phase === 'watch') drawAim(g, light.x, light.y, true);
  }

  return {
    get busy() { return open(); }, spot: GUARD_SPOT,
    get offering() { return !open() && away() < NEAR; },
    begin, quit, act, light, get game() { return game; },
    key(event) {
      if (!open()) return false;
      if (/^F\d/.test(event.code)) return false; // the browser's own
      if (event.code === 'KeyX' || event.code === 'Escape') quit();
      else if (MOVES[event.code]) held.add(event.code);
      else if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) act();
      return true;
    },
    update(dt) {
      const d = away();
      cabinet.visible = d < 200;
      marker.group.visible = !open() && d < 60;
      marker.update(dt);
      if (!open()) return;
      time += dt; shake = Math.max(0, shake - dt);
      let dx = 0, dy = 0;
      for (const code of held) { dx += MOVES[code][0]; dy += MOVES[code][1]; }
      if (dx || dy) { const k = (SPEED * dt) / Math.hypot(dx, dy); light.x = Math.max(0, Math.min(SCREEN.w, light.x + dx * k)); light.y = Math.max(0, Math.min(SCREEN.h, light.y + dy * k)); }
      for (let i = notes.length - 1; i >= 0; i--) if ((notes[i].left -= dt) <= 0) notes.splice(i, 1);
      if (title) { paintTitle(); return; }
      game.update(dt);
      for (const e of game.take()) hear(e);
      if (game.phase === 'watch' && (beat -= dt) <= 0) { beat = Math.max(0, beat + 0.24 - game.night * 0.018); const n = TUNE[step++ % TUNE.length]; if (n) sfx.chip([[n, 0.1]], 0.028, 'triangle'); }
      paintGame();
    },
  };
}
