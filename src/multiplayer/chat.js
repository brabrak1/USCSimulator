// Chat between players near each other, in the browser: the bubbles over their
// heads, the message picker and the list of players (ui/chat-panel.js), and muting
// and blocking. Only preset messages can be sent (net/chat-messages.js): they
// travel as ids, and the words shown are always this browser's own. The server
// decides who is near enough (server/chat.mjs).
//   mute    their messages are not shown here (this browser leaves them out)
//   block   the server sends nothing of them at all: no figure, name, sounds or chat
// Both are only for this player, last until undone, and the other is not told.
import * as THREE from 'three';
import { createChatPanel } from '../ui/chat-panel.js';
import { chatText } from '../net/chat-messages.js';
import { createPeople } from '../net/people.js';

const CSS = `
  .mp-says { position: fixed; inset: 0; pointer-events: none; z-index: 2; overflow: hidden; }
  .mp-say { position: absolute; left: 0; top: 0; width: max-content; max-width: 230px; box-sizing: border-box; padding: 6px 11px 7px; border-radius: 13px;
    background: rgba(250,250,252,.95); color: #17181c; font: 550 13.5px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif; text-align: center;
    overflow-wrap: anywhere; box-shadow: 0 2px 10px rgba(0,0,0,.28); will-change: transform; transition: opacity .2s; }
  .mp-say::after { content: ''; position: absolute; left: 50%; bottom: -6px; margin-left: -6px; border: 6px solid transparent; border-bottom: 0; border-top-color: rgba(250,250,252,.95); }
`;
const HIDE_KEY = 'uscsim.chat.hidden';
const lasting = (text) => Math.min(11, 4 + text.length * 0.06); // seconds a bubble stays

// hud, camera, client, remotes: the game's own. blocked(from, to): a wall between. ownHead(out): above this player's head, or
// null while their own figure is not drawn. notify(text, seconds). canOpen(): nothing else has the keyboard.
// onOpen(): the panel took the keys; onClose(sent): gave them back
export function createChat({ hud, camera, client, remotes, blocked, ownHead, notify, canOpen, onOpen, onClose, buttons }) {
  const people = createPeople();
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const layer = document.createElement('div'); layer.className = 'mp-says'; hud.root.appendChild(layer);
  const bubbles = new Map(); // nid -> { element, left, check, behind }
  const last = new Map(); // pid -> the last thing they said
  const point = new THREE.Vector3();
  let state = 'off', kept = false, hidden = false;
  try { hidden = localStorage.getItem(HIDE_KEY) === '1'; } catch { /* storage blocked: shown */ }

  const panel = createChatPanel({
    root: hud.root, onClose, onAct: act,
    onSend(id) { if (client.say(id)) return true; notify('Not connected to the campus right now.', 3); return false; },
    people: () => remotes.people().map((p) => ({ ...p, kind: people.kind(p.pid), said: last.get(p.pid) })),
    listed: () => people.list,
  });

  function act(what, { pid, name }) {
    const was = people.kind(pid);
    people.set(pid, what === 'undo' ? null : what === 'block' ? 'blocked' : 'muted', name);
    if (what === 'block') client.block([pid], true); else if (was === 'blocked') client.block([pid], false);
    if (what !== 'undo') {
      for (const [nid, b] of bubbles) if (b.pid === pid) remove(nid);
    }
    notify(what === 'block' ? `${name} is gone from your campus. They are not told. Undo it in Players (P).` : what === 'mute' ? `${name} is muted. They are not told. Undo it in Players (P).` : was === 'blocked' ? `${name} is unblocked.` : `${name} is unmuted.`, 5);
  }

  // ---------- bubbles ----------
  function remove(nid) { bubbles.get(nid)?.element.remove(); bubbles.delete(nid); }
  function bubble(nid, pid, text) {
    remove(nid);
    const element = document.createElement('div');
    element.className = 'mp-say'; element.textContent = text; element.style.opacity = '0';
    layer.appendChild(element);
    bubbles.set(nid, { element, pid, left: lasting(text), check: 0, behind: false });
  }
  function frame(dt) {
    for (const [nid, b] of bubbles) {
      b.left -= dt;
      const mine = nid === client.nid, at = mine ? ownHead(point) : remotes.headOf(nid, point);
      if (b.left <= 0 || (!mine && !at)) { remove(nid); continue; }
      if (at && !mine && (b.check -= dt) <= 0) { b.check = 0.25; b.behind = blocked(camera.position, point); }
      if (at) point.project(camera);
      if (!at || b.behind || point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.05 || Math.abs(point.y) > 1.1) { b.element.style.opacity = '0'; continue; }
      const x = (point.x * 0.5 + 0.5) * window.innerWidth, y = (-point.y * 0.5 + 0.5) * window.innerHeight;
      b.element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, calc(-100% - ${mine ? 8 : 32}px))`; // above the name tag
      b.element.style.opacity = b.left < 0.3 ? '0' : '1';
    }
  }

  // ---------- from the server ----------
  client.on('welcome', (m) => {
    state = m.chat ?? 'off'; kept = m.chatKept === true;
    for (const nid of [...bubbles.keys()]) remove(nid);
    const gone = people.blocked;
    for (let i = 0; i < gone.length; i += 100) client.block(gone.slice(i, i + 100), true);
    update();
    if (m.badName) notify(`That name isn’t allowed here, so you are ${m.name}.`, 7);
  });
  client.on('chat', (m) => {
    state = m.state;
    if (state === 'off') { for (const nid of [...bubbles.keys()]) remove(nid); last.clear(); panel.wipe(); } // nuked: nothing of it stays on screen
    update();
    notify({ on: 'Chat is on.', frozen: 'Chat is frozen for everyone.' }[state] ?? 'Chat has been switched off for everyone.', 4);
  });
  client.on('say', (m) => {
    const mine = m.n === client.nid, text = chatText(m.x);
    if (text === null) return; // a newer server's message this page does not know
    if (!mine && (hidden || people.kind(m.p))) return;
    if (!mine) last.set(m.p, text);
    bubble(m.n, m.p, text);
    if (mine && m.heard === 0) notify('Nobody is close enough to see that.', 3);
  });
  client.on('unsaid', (m) => notify(m.msg, 4));

  // ---------- buttons, and the Chat switch in the settings ----------
  const button = (text, which) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'net-button hud-glass hud-glass-button'; b.textContent = text;
    b.addEventListener('click', () => { b.blur(); open(which); });
    buttons.append(b);
    return b;
  };
  const chatButton = button('Chat (/)', 'chat'), playersButton = button('Players (P)', 'players');
  playersButton.title = 'Who is near you; mute or block someone';
  function update() {
    const on = state !== 'off';
    chatButton.hidden = !on || hidden;
    panel.setChat(on && !hidden, { kept, frozen: state === 'frozen' });
    hud.setChat(on ? !hidden : null);
  }
  function open(which) {
    if (client.status !== 'online' || !canOpen() || (which === 'chat' && (state === 'off' || hidden))) return false;
    onOpen();
    panel.show(which);
    return true;
  }
  update();

  return {
    frame, open, close: () => panel.close(),
    // The Chat switch in the settings: off, nobody's messages are shown and there is no picker
    setHidden(yes) {
      hidden = yes;
      try { localStorage.setItem(HIDE_KEY, yes ? '1' : '0'); } catch { /* for this visit only */ }
      if (yes) for (const nid of [...bubbles.keys()]) remove(nid);
      update();
    },
    get isOpen() { return !!panel.open; },
    // For checks
    get bubbles() { return [...bubbles].map(([nid, b]) => ({ nid, text: b.element.textContent, shown: b.element.style.opacity === '1' })); },
    act, people, panel,
  };
}
