// The message picker and the list of players.
//   Chat (/)     the preset messages (net/chat-messages.js) in groups. Press a
//                number, click or tap to send one, which also closes it; the
//                keys Q and E at either end of the groups (also A and D, or the
//                left and right arrows) change group; / or Esc closes it. What is
//                said shows only in bubbles over people's heads
//                (multiplayer/chat.js); nothing stays on screen
//   Players (P)  everyone near, nearest first, with the last thing each said and
//                Mute and Block; and everyone muted or blocked, with Undo
// Players works without chat as well: someone can be a nuisance without a word.
// It only draws and says what was clicked; multiplayer/chat.js does the rest.
import { installGlass } from './glass.js';
import { CHAT_GROUPS } from '../net/chat-messages.js';

const CSS = `
  .chat-picker { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); width: 560px; max-width: calc(100vw - 20px); box-sizing: border-box; z-index: 6;
    padding: 10px; border-radius: var(--glass-radius); font-size: 14px; background: var(--glass-sheen), rgba(18,20,26,.62); outline: none; }
  .chat-picker button { font: inherit; color: inherit; text-shadow: inherit; cursor: pointer; }
  .chat-picker .top { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; }
  .chat-picker .turn { flex: none; display: flex; align-items: center; gap: 2px; padding: 5px 7px; border: 0; border-radius: 999px; background: none; }
  .chat-picker .turn:hover { background: rgba(255,255,255,.22); }
  .chat-picker .tabs { flex: 1; min-width: 0; display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; }
  .chat-picker .tabs button { flex: 1 0 auto; padding: 6px 10px; border: 0; border-radius: 999px; background: none; opacity: .75; white-space: nowrap; }
  .chat-picker .tabs button[aria-selected="true"] { background: rgba(255,255,255,.2); opacity: 1; }
  .chat-picker .messages { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .chat-picker .messages button { display: flex; align-items: center; gap: 9px; min-height: 38px; padding: 6px 10px; border: 1px solid rgba(255,255,255,.18); border-radius: 10px; background: rgba(255,255,255,.08); text-align: left; }
  .chat-picker .messages button:hover:not(:disabled), .chat-picker .tabs button:hover { background: rgba(255,255,255,.22); opacity: 1; }
  .chat-picker .messages button:disabled { opacity: .4; cursor: default; }
  .chat-picker button:focus-visible { outline: 2px solid var(--accent-gold); outline-offset: 1px; }
  .chat-picker i { flex: none; min-width: 1em; font-style: normal; text-align: center; color: var(--accent-gold); }
  .chat-picker .note .kept { margin-left: 10px; }
  .chat-picker .note { margin-top: 8px; font-size: 12px; font-weight: 500; opacity: .75; text-align: center; }
  body.touch-device .chat-picker .messages button { min-height: 44px; }
  /* On a narrow screen every group still fits: they can be tapped, so the two keys go */
  @media (max-width: 520px) { .chat-picker .turn { display: none; } .chat-picker .tabs button { padding: 8px 5px; font-size: 13px; } }
  body.touch-device .chat-picker i, body.touch-device .chat-picker .keys, body.touch-device .chat-picker .turn { display: none; }

  .players-panel { position: fixed; left: 14px; bottom: 150px; width: 330px; max-width: calc(100vw - 28px); box-sizing: border-box; z-index: 6;
    padding: 10px 12px 12px; border-radius: var(--glass-radius-small); font-size: 13.5px; }
  body.touch-device .players-panel { top: 12px; bottom: auto; }
  .players-panel header { display: flex; align-items: center; margin-bottom: 6px; font-weight: 650; }
  .players-panel .close { margin-left: auto; padding: 4px 9px; border: 0; border-radius: 999px; background: none; color: inherit; font: inherit; cursor: pointer; }
  .players-panel .list { max-height: min(260px, 38vh); overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 5px; }
  .players-panel .row { display: flex; gap: 8px; align-items: center; }
  .players-panel .words { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .players-panel .words b { color: var(--accent-gold); }
  .players-panel small { opacity: .65; }
  .players-panel h3 { margin: 6px 0 0; font-size: 12px; font-weight: 650; opacity: .7; }
  .players-panel .empty { opacity: .7; }
  .players-panel .said { display: block; }
  .chat-acts { display: flex; gap: 5px; }
  .chat-acts button { padding: 3px 9px; border-radius: 7px; border: 1px solid rgba(255,255,255,.3); background: rgba(255,255,255,.09); color: inherit; font: 500 12.5px/1.35 system-ui, sans-serif; cursor: pointer; }
  .chat-acts button:hover, .players-panel .close:hover { background: rgba(255,255,255,.22); }
  .chat-acts button:focus-visible, .players-panel .close:focus-visible { outline: 2px solid var(--accent-gold); outline-offset: 1px; }
  body.touch-device .chat-acts button { padding: 8px 12px; }
`;
const TURN = { KeyQ: -1, KeyA: -1, ArrowLeft: -1, KeyE: 1, KeyD: 1, ArrowRight: 1 }; // the keys that change group
const make = (tag, className = '', text = '') => { const e = document.createElement(tag); if (className) e.className = className; if (text) e.textContent = text; return e; };

// onSend(id) -> false if it could not go; onAct(what, { pid, name }): 'mute', 'block' or 'undo';
// onClose(sent): the picker or the list has closed; people(): [{ pid, name, dist, kind, said }] near
// (said: the last thing they said, if anything); listed(): [{ pid, name, kind }] muted or blocked
export function createChatPanel({ root, onSend, onAct, onClose, people, listed }) {
  installGlass();
  const style = make('style'); style.textContent = CSS; document.head.appendChild(style);
  const picker = make('div', 'chat-picker hud-glass'), tabs = make('div', 'tabs'), messages = make('div', 'messages'), note = make('div', 'note');
  picker.tabIndex = -1; picker.setAttribute('role', 'dialog'); picker.setAttribute('aria-label', 'Say something');
  tabs.setAttribute('role', 'tablist');
  const turn = (key, arrow, step, title) => { // a key shown at one end of the groups, which can be clicked too
    const b = make('button', 'turn'), cap = make('kbd', '', key);
    b.type = 'button'; b.title = title; b.setAttribute('aria-label', title);
    b.append(...(step < 0 ? [arrow, cap] : [cap, arrow]));
    b.addEventListener('click', () => turnTo(step));
    return b;
  };
  const top = make('div', 'top');
  top.append(turn('Q', '‹', -1, 'Previous group'), tabs, turn('E', '›', 1, 'Next group'));
  picker.append(top, messages, note); picker.hidden = true;
  const panel = make('div', 'players-panel hud-glass'), head = make('header', '', 'Players near you'), shut = make('button', 'close', '✕'), list = make('div', 'list');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Players near you');
  shut.type = 'button'; shut.setAttribute('aria-label', 'Close');
  head.append(shut); panel.append(head, list); panel.hidden = true;
  root.append(picker, panel);

  let open = null; // 'chat', 'players' or null
  let timer = null, drawn = '', group = 0, frozen = false;

  // ---------- the messages ----------
  CHAT_GROUPS.forEach((g, i) => {
    const tab = make('button', '', g.name);
    tab.type = 'button'; tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => { showGroup(i); picker.focus({ preventScroll: true }); });
    tabs.append(tab);
  });
  function showGroup(i) {
    group = (i + CHAT_GROUPS.length) % CHAT_GROUPS.length;
    [...tabs.children].forEach((tab, k) => tab.setAttribute('aria-selected', String(k === group)));
    tabs.children[group].scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    messages.replaceChildren(...CHAT_GROUPS[group].messages.map(([id, text], k) => {
      const b = make('button');
      b.type = 'button'; b.disabled = frozen; b.append(make('i', '', String(k + 1)), make('span', '', text));
      b.addEventListener('click', () => pick(id));
      return b;
    }));
  }
  function turnTo(step) { showGroup(group + step); picker.focus({ preventScroll: true }); } // (the button that had the focus may be gone)
  function pick(id) { if (!frozen && onSend(id) !== false) close(true); }

  const act = (label, what, who, title) => {
    const b = make('button', '', label);
    b.type = 'button'; b.title = title;
    b.addEventListener('click', () => { onAct(what, who); drawPlayers(true); });
    return b;
  };
  function actions(who, kind) {
    const acts = make('div', 'chat-acts');
    if (kind) acts.append(act('Undo', 'undo', who, kind === 'blocked' ? 'See them again' : 'See their messages again'));
    else acts.append(act('Mute', 'mute', who, 'Hide what they say'));
    if (kind !== 'blocked') acts.append(act('Block', 'block', who, 'Remove them from your campus completely'));
    return acts;
  }

  // ---------- the players ----------
  // Drawn again only when something changed, so a button never moves from under the pointer for nothing
  function drawPlayers(force = false) {
    if (open !== 'players') return;
    const near = people(), away = listed().filter((p) => !near.some((q) => q.pid === p.pid));
    const state = JSON.stringify([near.map((p) => [p.pid, p.name, p.kind, p.said, Math.round(p.dist / 5)]), away]);
    if (!force && state === drawn) return;
    drawn = state;
    const focused = list.contains(document.activeElement), top = list.scrollTop;
    const row = (p, detail) => {
      const line = make('div', 'row'), words = make('div', 'words');
      words.append(make('b', '', p.name), ' ', make('small', '', detail));
      if (p.said && !p.kind) words.append(make('small', 'said', `“${p.said}”`));
      line.append(words, actions({ pid: p.pid, name: p.name }, p.kind));
      return line;
    };
    list.replaceChildren(...(near.length ? near.map((p) => row(p, `${Math.round(p.dist)} m${p.kind ? `, ${p.kind}` : ''}`)) : [make('div', 'empty', 'Nobody is near you.')]),
      ...(away.length ? [make('h3', '', 'Muted and blocked'), ...away.map((p) => row(p, p.kind))] : []));
    list.scrollTop = top;
    if (focused) shut.focus({ preventScroll: true }); // keys stay with the list
  }

  function show(which) {
    open = which;
    picker.hidden = which !== 'chat'; panel.hidden = which !== 'players';
    clearInterval(timer);
    if (which === 'chat') { showGroup(group); picker.focus({ preventScroll: true }); } else {
      drawPlayers(true); shut.focus({ preventScroll: true });
      timer = setInterval(drawPlayers, 1000); // who is near changes
    }
  }
  function close(sent = false) {
    if (!open) return;
    clearInterval(timer);
    open = null; picker.hidden = true; panel.hidden = true;
    onClose(sent);
  }
  shut.addEventListener('click', () => close());
  // While one is open the keys are its own, not the game's
  function keys(event) {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (open !== 'chat' || event.ctrlKey || event.metaKey || event.altKey) return;
    const number = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1];
    if (number) {
      event.preventDefault();
      const message = CHAT_GROUPS[group].messages[number - 1];
      if (message && !event.repeat) pick(message[0]);
    } else if (TURN[event.code]) {
      event.preventDefault();
      turnTo(TURN[event.code]);
    } else if (event.code === 'Slash' && !event.repeat) { event.preventDefault(); close(true); }
  }
  for (const part of [picker, panel]) part.addEventListener('keydown', keys);
  window.addEventListener('pointerdown', (event) => { if (open && ![picker, panel].some((part) => part.contains(event.target))) close(); }, true);

  return {
    show, close,
    wipe() { drawPlayers(true); }, // as if nothing had been said
    // on: chat is there and wanted; kept: messages are saved (players are told); frozen: the picker opens, and says so, but sends nothing
    setChat(on, { kept, frozen: shutNow }) {
      frozen = !!shutNow;
      note.replaceChildren(...(frozen ? ['Chat is frozen right now.'] : [make('span', 'keys', '1–8 to send  ·  Q and E to switch group  ·  Esc to close'), ...(kept ? [make('span', 'kept', 'Chat is saved.')] : [])]));
      showGroup(group);
      if (open === 'chat') { if (on) picker.focus({ preventScroll: true }); else close(); }
    },
    get open() { return open; },
  };
}
