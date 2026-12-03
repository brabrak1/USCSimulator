// On-screen interface: mode button, help overlay, hints, and attribution.
import { CREDITS } from '../credits.js';
import { CARDINAL, GOLD } from '../config.js';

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
      <p><b>V</b> third / first person</p>
      <p><b>E</b> ask a student where they're going</p>
      <p><b>Esc</b> release pointer (click to look again)</p>
    </div>
    <div>
      <h2>Drone</h2>
      <p><b>Tab</b> become the drone / land</p>
      <p><b>W A S D / arrows</b> fly, as you look</p>
      <p><b>E / Q</b> up / down</p>
      <p><b>Shift</b> fly faster</p>
      <p><b>Mouse</b> look around (click first)</p>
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
  <p class="both"><b>Tab</b> walk / drone &nbsp;·&nbsp; <b>M</b> corner map on or off &nbsp;·&nbsp; <b>N</b> corner map larger or smaller &nbsp;·&nbsp; <b>H</b> this help</p>
  <p class="both">Campus time runs eight times as fast as real time. The clock stops while this help is open.</p>
  <p class="dismiss">Click anywhere or press H to close</p>
`;

const CSS = `
  .hud { font: 14px system-ui, sans-serif; color: #fff; user-select: none; }
  .hud-corner { position: fixed; top: 12px; right: 12px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; z-index: 4; }
  .hud-corner .row { display: flex; gap: 8px; align-items: center; }
  .hud-button { padding: 8px 14px; border: 0; border-radius: 6px;
    background: ${CARDINAL}; color: ${GOLD}; font: 600 14px system-ui, sans-serif; cursor: pointer; }
  .hud-clock { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 10px;
    background: rgba(16,18,24,.62); border: 1px solid rgba(255,255,255,.18); border-radius: 999px; font: 600 14px system-ui, sans-serif;
    font-variant-numeric: tabular-nums; letter-spacing: .02em; pointer-events: none; }
  .hud-clock i { width: 10px; height: 10px; border-radius: 50%; background: ${GOLD}; box-shadow: 0 0 6px rgba(255,204,0,.7); transition: background 1s, box-shadow 1s; }
  .hud-clock.night i { background: #C9D6FF; box-shadow: 0 0 6px rgba(190,205,255,.8); }
  .hud-credits { position: fixed; right: 8px; bottom: 6px; font-size: 11px; background: rgba(255,255,255,.7);
    padding: 2px 6px; border-radius: 3px; }
  .hud-credits a, .hud-credits span { color: #333; text-decoration: none; }
  .hud-hint { position: fixed; left: 50%; bottom: 40px; transform: translateX(-50%); padding: 8px 14px;
    background: rgba(0,0,0,.6); border-radius: 6px; pointer-events: none; }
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
  [hidden] { display: none !important; }
`;

export function createHud({ onToggleMode, onHelpChange = () => {} }) {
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
  button.className = 'hud-button';
  button.addEventListener('click', () => {
    button.blur(); // so later key presses don't re-click the button
    onToggleMode();
  });
  row.appendChild(button);

  // Campus clock: small, top left, on its own dark pill so it reads by day and by night
  const clock = document.createElement('div');
  clock.className = 'hud-clock';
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
  const hint = document.createElement('div');
  hint.className = 'hud-hint';
  hint.hidden = true;
  root.appendChild(hint);

  // Help overlay: shown on load and on H
  const help = document.createElement('div');
  help.className = 'hud-help';
  help.innerHTML = `<div class="panel">${HELP_HTML}</div>`;
  const setHelp = (open) => {
    if (help.hidden === !open) return;
    help.hidden = !open;
    onHelpChange(open);
  };
  help.addEventListener('click', () => setHelp(false));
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
    // Where the corner map goes: above the clock and the mode button, top right
    mountMap(element) { corner.prepend(element); },
    setHint(text) {
      hint.textContent = text || '';
      hint.hidden = !text;
    },
    // Adds an attribution line, e.g. for an outside 3D model once it has loaded
    addCredit(credit) {
      shownCredits.push(credit);
      showCredits();
    },
    // The whole gameplay interface is hidden during the loading screen and intro
    setVisible(visible) { root.hidden = !visible; },
    toggleHelp() { setHelp(help.hidden); },
    hideHelp() { setHelp(false); },
    get helpOpen() { return !help.hidden; },
  };
}
