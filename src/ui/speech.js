// The "E — Ask where they're going" prompt and the small speech bubble a
// student answers in (walking mode only). The bubble is pinned above the
// student's head as they move or turn, and hidden while they are behind a
// wall or off screen. Styled like the rest of the interface (hud.js): dark
// glass, white text, a gold edge.
import * as THREE from 'three';
import { GOLD } from '../config.js';

const CSS = `
  .hud-prompt { position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%); padding: 7px 14px;
    background: rgba(16,18,24,.66); border: 1px solid rgba(255,255,255,.18); border-radius: 999px;
    font: 600 14px system-ui, sans-serif; color: #fff; pointer-events: none; white-space: nowrap;
    transition: opacity .15s; }
  .hud-prompt kbd { display: inline-block; min-width: 18px; padding: 1px 6px; margin-right: 4px; border-radius: 4px;
    background: ${GOLD}; color: #1a1a1a; font: 700 13px system-ui, sans-serif; text-align: center; }
  .hud-bubble { position: fixed; left: 0; top: 0; max-width: 240px; padding: 7px 12px 8px;
    background: rgba(16,18,24,.84); border: 1px solid rgba(255,255,255,.16); border-top: 2px solid ${GOLD};
    border-radius: 10px; font: 500 14px/1.3 system-ui, sans-serif; color: #fff; pointer-events: none;
    text-align: center; will-change: transform; opacity: 0; transition: opacity .18s; }
  .hud-bubble.on { opacity: 1; }
  .hud-bubble::after { content: ''; position: absolute; left: 50%; bottom: -7px; margin-left: -7px;
    border: 7px solid transparent; border-bottom: 0; border-top-color: rgba(16,18,24,.84); }
`;

// root: where the elements go (the HUD's root, so they hide with it)
export function createSpeech({ root }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const prompt = document.createElement('div');
  prompt.className = 'hud-prompt';
  prompt.innerHTML = '<kbd>E</kbd>— Ask where they’re going';
  prompt.hidden = true;
  const bubble = document.createElement('div');
  bubble.className = 'hud-bubble';
  bubble.setAttribute('role', 'status');
  bubble.hidden = true;
  root.appendChild(prompt);
  root.appendChild(bubble);
  const point = new THREE.Vector3();
  let text = '';

  // prompt: show the prompt; say: { text, at: { x, y, z } above the head } or null;
  // camera: to place the bubble; blocked(from, to): true when a wall hides `to` from `from`
  function update({ prompt: showPrompt = false, say = null, camera = null, blocked = null } = {}) {
    prompt.hidden = !showPrompt;
    if (!say || !camera) { hideBubble(); return; }
    if (say.text !== text) { text = say.text; bubble.textContent = text; }
    point.set(say.at.x, say.at.y, say.at.z);
    const behindWall = blocked ? blocked(camera.position, point) : false;
    point.project(camera);
    const onScreen = point.z > -1 && point.z < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1.1;
    if (!onScreen || behindWall) { bubble.classList.remove('on'); return; }
    const x = (point.x * 0.5 + 0.5) * window.innerWidth, y = (-point.y * 0.5 + 0.5) * window.innerHeight;
    bubble.hidden = false;
    bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, calc(-100% - 8px))`;
    bubble.classList.add('on');
  }
  function hideBubble() { bubble.classList.remove('on'); bubble.hidden = true; text = ''; }

  return {
    update,
    hide() { prompt.hidden = true; hideBubble(); },
    get promptShown() { return !prompt.hidden; },
    get bubbleShown() { return !bubble.hidden && bubble.classList.contains('on'); },
    get bubbleText() { return bubble.hidden ? '' : bubble.textContent; },
  };
}
