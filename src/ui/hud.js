// On-screen interface: mode button, help overlay, hints, and attribution.
import { CREDITS } from '../credits.js';
import { CARDINAL, GOLD } from '../config.js';
import { installGlass } from './glass.js';
import { LOOKS } from '../lighting-looks.js';

const HELP_HTML = `
  <h1>USC Simulator</h1>
  <div class="columns">
    <div>
      <h2>Walk mode</h2>
      <p><b>Click</b> capture pointer</p>
      <p><b>Move finger</b> look around</p>
      <p><b>W A S D / arrows</b> move</p>
      <p><b>Shift</b> sprint</p>
      <p><b>Space</b> jump</p>
      <p><b>Scroll</b> zoom, all the way in: first person</p>
      <p><b>V</b> third / first person</p>
      <p><b>E</b> ask a student where they're going</p>
      <p><b>Esc</b> help and settings (frees the pointer)</p>
    </div>
    <div>
      <h2>Drone</h2>
      <p><b>Tab</b> become the drone / land</p>
      <p><b>W A S D / arrows</b> fly, as you look</p>
      <p><b>E / Q</b> up / down</p>
      <p><b>Shift</b> fly faster</p>
      <p><b>Mouse</b> look around (click first)</p>
      <p><b>Scroll</b> zoom, all the way in: first person</p>
      <p><b>V</b> third / first person</p>
      <p><b>B</b> land and summon the scooter</p>
    </div>
    <div>
      <h2>Electric scooter</h2>
      <p><b>B</b> summon it</p>
      <p><b>E</b> get on / get off</p>
      <p><b>W / S</b> go / brake, then back up</p>
      <p><b>A / D</b> steer</p>
      <p><b>R</b> mode: Eco, Sport, Sports +</p>
      <p><b>Space</b> jump off</p>
    </div>
  </div>
  <p class="both"><b>Minigames</b> &nbsp; Ride the scooter into students to start a streak &nbsp;·&nbsp; <b>E</b> by the band on Hahn Plaza to play &nbsp;·&nbsp; <b>E</b> at the arcade cabinet by Tommy Trojan to guard him &nbsp;·&nbsp; <b>E</b> at Traveler’s statue on Hahn Plaza to ride him (<b>Shift</b> gallop, <b>Space</b> jump, <b>E</b> let him go) &nbsp;·&nbsp; Five students in one streak and DPS gives chase</p>
  <p class="both"><b>Tab</b> walk / drone &nbsp;·&nbsp; <b>/</b> chat (online) &nbsp;·&nbsp; <b>P</b> players near you, to mute or block someone &nbsp;·&nbsp; <b>M</b> corner map on or off &nbsp;·&nbsp; <b>N</b> corner map larger or smaller &nbsp;·&nbsp; <b>Esc</b> help and settings</p>
  <p class="both clock-note">Campus time runs eight times as fast as real time. The clock stops while this help is open.</p>
  <p class="both touch-note"><b>Touch</b> left thumb to move, drag on the right to look around, pinch there to zoom (all the way in for first person); the buttons jump, ride, fly and change the view (they change with what you are doing). <b>?</b> opens this help.</p>
  <div class="settings">
    <h2>Settings</h2>
    <button type="button" class="sound-switch" role="switch" aria-checked="true"><span>Sound</span><i></i><b>On</b></button>
    <button type="button" class="sound-switch chat-switch" role="switch" aria-checked="true" hidden><span>Chat</span><i></i><b>On</b></button>
    <div class="look-choice" role="radiogroup" aria-label="Lighting"><span>Lighting</span>${LOOKS.map((look) => `<button type="button" role="radio" aria-checked="false" data-look="${look.id}"><b>${look.name}</b><small>${look.note}</small></button>`).join('')}</div>
  </div>
  <button type="button" class="open-pamphlet">Open the orientation pamphlet</button>
  <p class="dismiss">Click anywhere else or press Esc to close</p>
`;

// The hint line's keys as keycaps: 'W A S D', 'E / Q', 'Space', 'Tab', 'H' (a key only where it stands alone)
const KEY_NAMES = /\b(W A S D|[WEAQ] \/ [SQD]|Space|Tab|Esc|[A-Z])\b(?![a-z'])/g;
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function hintHtml(text) {
  // Each phrase stays on one line when the hint wraps (a narrow window); the dots go between phrases
  return text.split(/\s+·\s+/).map((part) => `<span class="phrase">${escapeHtml(part).replace(KEY_NAMES, (keys) =>
    keys.split(' ').map((k) => (k === '/' ? '/' : `<kbd>${k}</kbd>`)).join(keys.includes('/') ? ' ' : ''))}</span>`).join('<span class="sep"></span>');
}

const CSS = `
  .hud { font: 14px system-ui, sans-serif; color: #fff; user-select: none; }
  .hud-corner { position: fixed; top: 12px; right: 12px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; z-index: 4; }
  .hud-corner .row { display: flex; gap: 8px; align-items: center; }
  .hud-button { padding: 7px 14px 7px 12px; border-radius: 999px; font-size: 13.5px; display: flex; align-items: center; gap: 8px; }
  .hud-button::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--accent-cardinal); box-shadow: 0 0 5px color-mix(in srgb, var(--accent-cardinal) 60%, transparent); }
  .hud-clock { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 10px; border-radius: 999px; font-size: 13.5px;
    font-variant-numeric: tabular-nums; letter-spacing: .02em; pointer-events: none; }
  .hud-clock i { width: 8px; height: 8px; border-radius: 50%; background: var(--accent-gold); box-shadow: 0 0 6px color-mix(in srgb, var(--accent-gold) 60%, transparent); transition: background 1s, box-shadow 1s; }
  .hud-clock.night i { background: #C9D6FF; box-shadow: 0 0 6px rgba(190,205,255,.7); }
  .hud-credits { position: fixed; right: 8px; bottom: 6px; font-size: 11px; background: rgba(255,255,255,.7);
    padding: 2px 6px; border-radius: 3px; }
  .hud-credits a, .hud-credits span { color: #333; text-decoration: none; }
  /* Bottom middle: the hint, the scooter's prompt and message, the drone's notices, stacked (never overlapping) */
  .hud-stack { position: fixed; left: 50%; bottom: 40px; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 32px);
    display: flex; flex-direction: column; align-items: center; gap: 10px; pointer-events: none; z-index: 3; }
  .hud-stack > * { max-width: 100%; box-sizing: border-box; }
  .hud-hint { order: 4; padding: 7px 14px; border-radius: 999px; font-size: 13px; white-space: nowrap; color: var(--glass-text); }
  .hud-hint .phrase { white-space: nowrap; }
  .hud-hint .sep { display: inline-block; width: 3px; height: 3px; margin: 0 9px; border-radius: 50%; background: rgba(255,255,255,.45); vertical-align: 3px; }
  /* Narrower windows: the stack keeps clear of the bottom-left panel (and the credits), wrapping as needed */
  @media (max-width: 880px) {
    .hud-stack { max-width: calc(100vw - 404px); }
    .hud-stack > * { white-space: normal !important; text-align: center; }
    .hud-hint { border-radius: var(--glass-radius-small); line-height: 1.7; }
  }
  @media (max-width: 700px) {
    .hud-stack { bottom: 156px; max-width: calc(100vw - 32px); }
    .hud-credits { left: 196px; text-align: right; font-size: 10px; } /* beside the bottom-left panel, not under it */
  }
  .hud-help { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,.45); z-index: 10; }
  .hud-help .panel { background: rgba(20,20,24,.92); border-top: 4px solid ${GOLD}; border-radius: 10px;
    padding: 20px 32px; }
  .hud-help h1 { margin: 0 0 8px; font-size: 22px; color: ${GOLD}; }
  .hud-help h2 { margin: 8px 0; font-size: 15px; color: ${GOLD}; }
  .hud-help p { margin: 5px 0; }
  .hud-help .columns p { display: grid; grid-template-columns: 150px 1fr; }
  .hud-help .columns { display: flex; gap: 28px; }
  .hud-help .both { margin-top: 14px; }
  .hud-help .dismiss { margin-top: 14px; opacity: .6; font-size: 12px; }
  .hud-help .settings { margin-top: 14px; }
  .hud-help .sound-switch { display: flex; align-items: center; gap: 10px; padding: 6px 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
  .hud-help .sound-switch span { font-weight: 700; }
  .hud-help .sound-switch b { font-weight: 400; min-width: 2em; text-align: left; }
  .hud-help .sound-switch i { position: relative; width: 38px; height: 22px; border-radius: 999px; background: rgba(255,255,255,.25); transition: background .15s; }
  .hud-help .sound-switch i::after { content: ''; position: absolute; left: 3px; top: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .15s; }
  .hud-help .sound-switch[aria-checked="true"] i { background: ${CARDINAL}; }
  .hud-help .sound-switch[aria-checked="true"] i::after { transform: translateX(16px); }
  .hud-help .sound-switch:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 4px; border-radius: 6px; }
  .hud-help .look-choice { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 0; }
  .hud-help .look-choice span { font-weight: 700; margin-right: 2px; }
  .hud-help .look-choice button { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 7px 12px; border: 1px solid rgba(255,255,255,.25); border-radius: 8px; background: none; color: inherit; font: inherit; cursor: pointer; }
  .hud-help .look-choice small { font-size: 11px; opacity: .7; }
  .hud-help .look-choice button[aria-checked="true"] { background: ${CARDINAL}; border-color: ${GOLD}; }
  .hud-help .look-choice button[aria-checked="true"] small { opacity: .9; }
  .hud-help .look-choice button:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 2px; }
  .hud-help .open-pamphlet { margin-top: 8px; padding: 9px 14px; border: 1px solid rgba(255,255,255,.25); border-radius: 8px; background: none; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }
  .hud-help .open-pamphlet:hover { background: rgba(255,255,255,.1); } .hud-help .open-pamphlet:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 2px; }
  .hud-help .touch-note { display: none; }
  body.touch-device .hud-help .touch-note { display: block; }
  body.touch-device .hud-help .panel { max-height: calc(100vh - 24px); overflow: auto; box-sizing: border-box; max-width: calc(100vw - 24px); }
  @media (max-width: 760px) { body.touch-device .hud-help .columns { flex-direction: column; gap: 0; } }
  [hidden] { display: none !important; }
`;

export function createHud({ onToggleMode, onPamphlet = () => {}, onHelpChange = () => {}, onSound = () => {}, onLook = () => {}, onChat = () => {} }) {
  installGlass();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'hud';
  document.body.appendChild(root);

  // Top right: the corner map (added by surroundings.js), then the clock and the mode button in a row under it
  const corner = document.createElement('div');
  corner.className = 'hud-corner';
  root.appendChild(corner);
  const row = document.createElement('div');
  row.className = 'row';
  corner.appendChild(row);

  // Mode button
  const button = document.createElement('button');
  button.className = 'hud-button hud-glass hud-glass-button';
  button.addEventListener('click', () => {
    button.blur(); // so later key presses don't re-click the button
    onToggleMode();
  });
  row.appendChild(button);

  // Campus clock: small, top left, on its own dark pill so it reads by day and by night
  const clock = document.createElement('div');
  clock.className = 'hud-clock hud-glass';
  clock.setAttribute('aria-label', 'Campus time');
  clock.innerHTML = '<i></i><span></span>';
  row.prepend(clock);
  let clockText = '';

  // Attribution, always visible
  const credits = document.createElement('div');
  credits.className = 'hud-credits';
  const shownCredits = [...CREDITS];
  const showCredits = () => {
    credits.innerHTML = shownCredits.map((c) =>
      c.url ? `<a href="${c.url}" target="_blank" rel="noopener">${c.text}</a>` : `<span>${c.text}</span>`
    ).join(' · ');
  };
  showCredits();
  root.appendChild(credits);

  // One-line hint at the bottom
  let hintText = '';
  const hint = document.createElement('div');
  hint.className = 'hud-hint hud-glass';
  hint.hidden = true;
  const stack = document.createElement('div');
  stack.className = 'hud-stack';
  stack.appendChild(hint);
  root.appendChild(stack);

  // Help overlay: shown on Esc
  const help = document.createElement('div');
  help.className = 'hud-help';
  help.innerHTML = `<div class="panel">${HELP_HTML}</div>`;
  const setHelp = (open) => {
    if (help.hidden === !open) return;
    help.hidden = !open;
    onHelpChange(open);
  };
  help.addEventListener('click', () => setHelp(false));
  help.querySelector('.open-pamphlet').addEventListener('click', (event) => { event.stopPropagation(); setHelp(false); onPamphlet(); });
  let covered = false; // the orientation pamphlet is open: the game holds still as it does for help
  // Settings, in the help panel: sound on or off (a click here does not close the panel)
  const soundSwitch = help.querySelector('.sound-switch');
  const setSound = (yes) => {
    soundSwitch.setAttribute('aria-checked', String(yes));
    soundSwitch.querySelector('b').textContent = yes ? 'On' : 'Off';
  };
  help.querySelector('.settings').addEventListener('click', (event) => event.stopPropagation());
  soundSwitch.addEventListener('click', () => {
    const yes = soundSwitch.getAttribute('aria-checked') !== 'true';
    soundSwitch.blur(); // so later key presses don't re-click it
    setSound(yes);
    onSound(yes);
  });
  // ...chat shown or not (only offered where the campus has chat)
  const chatSwitch = help.querySelector('.chat-switch');
  const setChat = (yes) => {
    chatSwitch.hidden = yes === null;
    chatSwitch.setAttribute('aria-checked', String(!!yes));
    chatSwitch.querySelector('b').textContent = yes ? 'On' : 'Off';
  };
  chatSwitch.addEventListener('click', () => { chatSwitch.blur(); onChat(chatSwitch.getAttribute('aria-checked') !== 'true'); });
  // ...and how dramatic the light is
  const lookButtons = [...help.querySelectorAll('[data-look]')];
  const setLook = (id) => { for (const b of lookButtons) b.setAttribute('aria-checked', String(b.dataset.look === id)); };
  for (const b of lookButtons) b.addEventListener('click', () => { b.blur(); setLook(b.dataset.look); onLook(b.dataset.look); });
  root.appendChild(help);

  return {
    setMode(mode) {
      // The button says what Tab does next
      button.textContent = mode === 'drone' ? 'Land (Tab)' : 'Drone (Tab)';
      button.setAttribute('aria-label', mode === 'drone' ? 'Land and walk (Tab)' : 'Become the drone (Tab)');
    },
    // text: '4:05 PM'; night: true once it is dark (the dot turns from sun gold to moon blue)
    setClock(text, night) {
      if (text !== clockText) { clockText = text; clock.lastChild.textContent = text; }
      clock.classList.toggle('night', night);
    },
    root,
    stack, // the bottom-middle stack (scooter-hud.js and drone-hud.js add to it)
    // Where the corner map goes: above the clock and the mode button, top right
    mountMap(element) { corner.prepend(element); },
    // Something more under the clock and the mode button (the multiplayer row: ui/net-hud.js)
    mountCorner(element) { corner.append(element); },
    // Online, the shared campus clock never stops for one player's help panel
    setOnline(online) {
      help.querySelector('.clock-note').textContent = online
        ? 'Campus time runs eight times as fast as real time. You are on the shared campus: the clock keeps running for everyone while this help is open.'
        : 'Campus time runs eight times as fast as real time. The clock stops while this help is open.';
    },
    // text: 'Click to look around  ·  W A S D to move  ·  …': keys are shown as keycaps, the dots as quiet separators
    setHint(text) {
      if (text === hintText) return;
      hintText = text || '';
      hint.innerHTML = hintHtml(hintText);
      hint.hidden = !text;
    },
    // Adds an attribution line, e.g. for an outside 3D model once it has loaded
    addCredit(credit) {
      shownCredits.push(credit);
      showCredits();
    },
    // The whole gameplay interface is hidden during the loading screen and intro
    setVisible(visible) { root.hidden = !visible; },
    setChat, // what the Chat switch shows: true, false, or null for no switch
    setSound, // what the Sound switch shows
    setLook, // which Lighting choice is marked
    toggleHelp() { setHelp(help.hidden); },
    hideHelp() { setHelp(false); },
    get helpOpen() { return !help.hidden || covered; }, // (or the pamphlet)
    setCovered(yes) { if (covered !== yes) { covered = yes; onHelpChange(yes); } },
  };
}
