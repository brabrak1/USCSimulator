// On-screen interface: mode button, help overlay, hints, and attribution.
import { CREDITS } from '../credits.js';
import { CARDINAL, GOLD } from '../config.js';

const HELP_HTML = `
  <h1>USC Simulator</h1>
  <div class="columns">
    <div>
      <h2>Map view</h2>
      <p><b>W A S D / arrows</b> fly</p>
      <p><b>Q / E</b> down / up</p>
      <p><b>Shift</b> fly faster</p>
      <p><b>Click-drag</b> look around</p>
      <p><b>Two-finger scroll, pinch</b> zoom</p>
      <p><b>Double-click ground</b> walk there</p>
    </div>
    <div>
      <h2>Walk mode</h2>
      <p><b>Click</b> capture pointer</p>
      <p><b>Move finger</b> look around</p>
      <p><b>W A S D / arrows</b> move</p>
      <p><b>Shift</b> sprint</p>
      <p><b>Space</b> jump</p>
      <p><b>V</b> third / first person</p>
      <p><b>Esc</b> release pointer (click to look again)</p>
    </div>
  </div>
  <p class="both"><b>Tab</b> switch map / walk &nbsp;·&nbsp; <b>H</b> show or hide this help</p>
  <p class="dismiss">Click anywhere or press H to close</p>
`;

const CSS = `
  .hud { font: 14px system-ui, sans-serif; color: #fff; user-select: none; }
  .hud-button { position: fixed; top: 12px; right: 12px; padding: 8px 14px; border: 0; border-radius: 6px;
    background: ${CARDINAL}; color: ${GOLD}; font: 600 14px system-ui, sans-serif; cursor: pointer; }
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
  .hud-help .columns p { display: grid; grid-template-columns: 175px 1fr; }
  .hud-help .columns { display: flex; gap: 32px; }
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

  // Mode button
  const button = document.createElement('button');
  button.className = 'hud-button';
  button.addEventListener('click', () => {
    button.blur(); // so later key presses don't re-click the button
    onToggleMode();
  });
  root.appendChild(button);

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
      button.textContent = mode === 'map' ? 'Walk (Tab)' : 'Map view (Tab)';
    },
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
