// Touch controls: a thin overlay for phones and tablets that feeds the same
// named actions as the keyboard (controls/input.js) and the same shortcuts
// (main.js). It moves nothing itself:
//   left thumb   a joystick: forward / back / left / right, part way or all the way (walking: the way to go, at
//                walking speed as with keys; the scooter: throttle, brake and steering; the drone: flying, both by how far)
//   right side   drag to look around (the same turning as the mouse, with no pointer to capture)
//                a second finger there pinches: the camera nearer or farther, all the way in being first person
//   buttons      the actions of the moment: walking, riding the scooter, or flying the drone
// Touch state is its own (input.js keeps it apart from the keys), so a key and a touch never let go
// of each other. Everything is let go when a touch is cancelled, the overlay hides (help, a menu,
// leaving play), the window loses focus or the page is hidden: nothing can stay stuck.
//
// Shown only during play, and only on a touch device: one whose main pointer is a finger, or one
// that has just been touched (a laptop with a touch screen). Using a mouse there hides it again, so
// the mouse and keyboard work exactly as without it. ?touch shows it anyway (for checking on a desktop).
import { setTouchAction, pressTouchAction, clearTouch } from '../controls/input.js';
import { installGlass } from './glass.js';

const STICK = 56; // joystick radius (pixels)
const DEAD = 0.14; // fraction of the radius that does nothing (a resting thumb)
const LOOK = 1.5; // a finger turns the view this much more than the mouse does per pixel (screens are small)

// What each mode offers. kind: tap (a shortcut, as its key: main.js), press (a tap read as a key press: jump),
// hold (held while the finger is down), latch (on until tapped again: sprint, so walking and looking need two thumbs)
const BUTTONS = {
  walk: [
    { id: 'jump', label: 'Jump', kind: 'press', action: 'jump', big: true },
    { id: 'run', label: 'Run', kind: 'latch', action: 'sprint' },
    { id: 'interact', label: 'Talk', kind: 'tap', action: 'interact' },
    { id: 'scooter', label: 'Scooter', kind: 'tap', action: 'scooter' },
    { id: 'drone', label: 'Drone', kind: 'tap', action: 'toggleMode' },
    { id: 'view', label: 'View', kind: 'tap', action: 'toggleView' },
  ],
  ride: [
    { id: 'jump', label: 'Jump off', kind: 'press', action: 'jump', big: true },
    { id: 'interact', label: 'Get off', kind: 'tap', action: 'interact' },
    { id: 'mode', label: 'Mode', kind: 'tap', action: 'scooterMode' },
    { id: 'drone', label: 'Drone', kind: 'tap', action: 'toggleMode' },
    { id: 'view', label: 'View', kind: 'tap', action: 'toggleView' },
  ],
  horse: [
    { id: 'jump', label: 'Jump', kind: 'press', action: 'jump', big: true },
    { id: 'run', label: 'Gallop', kind: 'latch', action: 'sprint' },
    { id: 'interact', label: 'Get off', kind: 'tap', action: 'interact' },
    { id: 'drone', label: 'Drone', kind: 'tap', action: 'toggleMode' },
    { id: 'view', label: 'View', kind: 'tap', action: 'toggleView' },
  ],
  drone: [
    { id: 'up', label: 'Up', kind: 'hold', action: 'ascend', big: true },
    { id: 'down', label: 'Down', kind: 'hold', action: 'descend' },
    { id: 'fast', label: 'Fast', kind: 'latch', action: 'sprint' },
    { id: 'land', label: 'Land', kind: 'tap', action: 'toggleMode' },
    { id: 'scooter', label: 'Scooter', kind: 'tap', action: 'scooter' },
    { id: 'view', label: 'View', kind: 'tap', action: 'toggleView' },
  ],
};
const HINTS = {
  walk: 'Left thumb to move  ·  Drag on the right to look around',
  ride: 'Left thumb: up to go, down to brake, sideways to steer  ·  Drag to look around',
  horse: 'Left thumb: up to go, down to stop, sideways to steer  ·  Drag to look around',
  drone: 'Left thumb to fly  ·  Up and Down to climb  ·  Drag to look around',
};

const CSS = `
  .touch-controls { position: fixed; inset: 0; z-index: 2; touch-action: none; user-select: none; -webkit-user-select: none;
    -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
  .touch-controls[hidden] { display: none; }
  .touch-stick { position: absolute; width: ${STICK * 2}px; height: ${STICK * 2}px; margin: -${STICK}px 0 0 -${STICK}px; border-radius: 50%;
    pointer-events: none; opacity: .55; transition: opacity .15s ease; }
  .touch-stick.on { opacity: 1; transition: none; }
  .touch-stick i { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%;
    background: rgba(255,255,255,.34); border: 1px solid rgba(255,255,255,.6); box-shadow: 0 2px 8px rgba(0,0,0,.25); }
  .touch-buttons { position: absolute; right: calc(14px + env(safe-area-inset-right, 0px)); bottom: calc(34px + env(safe-area-inset-bottom, 0px));
    width: 200px; display: flex; flex-direction: row-reverse; flex-wrap: wrap-reverse; gap: 10px; } /* the first (main) button bottom right, under the thumb */
  .touch-buttons button, .touch-help { width: 60px; height: 60px; padding: 0; border-radius: 50%; font: 650 11.5px/1.1 system-ui, -apple-system, sans-serif;
    letter-spacing: .01em; touch-action: none; cursor: pointer; }
  .touch-buttons button.big { background: linear-gradient(180deg, rgba(255,255,255,.2), rgba(255,255,255,.06)), rgba(150,30,40,.42); }
  .touch-buttons button.down, .touch-help.down { transform: scale(.93); background: linear-gradient(180deg, rgba(255,255,255,.06), rgba(255,255,255,.02)), rgba(18,20,26,.5); }
  .touch-buttons button.latched { border-color: var(--accent-gold); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-gold) 55%, transparent), var(--glass-shadow); color: var(--accent-gold); }
  .touch-help { position: absolute; left: calc(12px + env(safe-area-inset-left, 0px)); top: calc(12px + env(safe-area-inset-top, 0px)); width: 40px; height: 40px; font-size: 17px; }
  /* While touch controls are up: the panels that sit bottom left (the scooter's, the drone's) go top left, under the help
     button, clear of the left thumb; the attribution stays readable and tappable above the look area */
  body.touch-ui .scooter-panel, body.touch-ui .drone-panel { left: calc(12px + env(safe-area-inset-left, 0px)); top: calc(62px + env(safe-area-inset-top, 0px)); bottom: auto; }
  body.touch-ui .hud-credits { z-index: 3; }
  body.touch-ui .hud-stack { bottom: calc(176px + env(safe-area-inset-bottom, 0px)); max-width: calc(100vw - 32px); }
  @media (max-height: 460px) { body.touch-ui .hud-stack { bottom: auto; top: calc(14px + env(safe-area-inset-top, 0px)); } }
`;

// onAction(action): run a shortcut as its key would (main.js). onLook(dx, dy): turn the view by pixels, as the mouse.
// onZoom(factor): the camera that many times as far away. onChange(): whether it shows, or has been used, changed (main.js updates the hint). force: show it on any device.
export function createTouchControls({ onAction, onLook, onZoom = () => {}, onChange = () => {}, force = false }) {
  installGlass();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'touch-controls';
  root.hidden = true;
  root.innerHTML = `<div class="touch-stick hud-glass"><i></i></div><div class="touch-buttons"></div>
    <button type="button" class="touch-help hud-glass hud-glass-button" aria-label="Help">?</button>`;
  document.body.appendChild(root);
  const stickEl = root.querySelector('.touch-stick'), knob = stickEl.firstElementChild, buttonsEl = root.querySelector('.touch-buttons');
  const helpButton = root.querySelector('.touch-help');

  // A touch device: the main pointer is a finger, or the screen has just been touched; a mouse used since says otherwise
  let touchFirst = force || (window.matchMedia?.('(pointer: coarse)').matches ?? false);
  window.addEventListener('pointerdown', (event) => {
    const next = event.pointerType === 'touch' || event.pointerType === 'pen' ? true : event.pointerType === 'mouse' && !force ? false : touchFirst;
    if (next !== touchFirst) { touchFirst = next; refresh(); }
  }, true);

  let wanted = false, shown = false, mode = null, used = false;
  let stick = null; // { id, x, y }: the finger on the joystick and where it came down
  let look = null; // { id, x, y }: the finger looking around, and where it was last
  let pinch = null; // { id, x, y }: a second finger beside it, zooming
  const buttons = new Map(); // id -> { def, el, pointer, latched }
  document.body.classList.toggle('touch-device', touchFirst);

  // ---------- the joystick ----------
  function stickRest() {
    // Where it waits: bottom left, inside the safe area
    stickEl.style.left = `calc(${STICK + 26}px + env(safe-area-inset-left, 0px))`;
    stickEl.style.top = `calc(100% - ${STICK + 40}px - env(safe-area-inset-bottom, 0px))`;
    knob.style.transform = '';
    stickEl.classList.remove('on');
  }
  function stickMove(x, y) {
    let dx = x - stick.x, dy = y - stick.y;
    const length = Math.hypot(dx, dy);
    if (length > STICK) { dx *= STICK / length; dy *= STICK / length; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    // 0 inside the dead zone, then up to 1 at the rim, along each direction
    const amount = Math.min(1, length / STICK), k = amount <= DEAD ? 0 : (amount - DEAD) / (1 - DEAD) / amount;
    const right = (dx / STICK) * k, forward = (-dy / STICK) * k;
    setTouchAction('forward', Math.max(0, forward)); setTouchAction('back', Math.max(0, -forward));
    setTouchAction('right', Math.max(0, right)); setTouchAction('left', Math.max(0, -right));
    if (k && !used) { used = true; onChange(); }
  }
  function stickEnd() {
    stick = null;
    for (const action of ['forward', 'back', 'left', 'right']) setTouchAction(action, 0);
    stickRest();
  }

  // ---------- the stick and looking: one surface, by where a finger comes down ----------
  root.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' || event.target !== root) return; // buttons handle their own
    event.preventDefault();
    root.setPointerCapture?.(event.pointerId);
    const { innerWidth: w, innerHeight: h } = window;
    if (!stick && event.clientX < w * 0.45 && event.clientY > h * 0.3) {
      stick = { id: event.pointerId, x: event.clientX, y: event.clientY };
      stickEl.style.left = `${event.clientX}px`; stickEl.style.top = `${event.clientY}px`;
      stickEl.classList.add('on');
      stickMove(event.clientX, event.clientY);
    } else if (!look) look = { id: event.pointerId, x: event.clientX, y: event.clientY };
    else if (!pinch) pinch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  root.addEventListener('pointermove', (event) => {
    if (stick?.id === event.pointerId) stickMove(event.clientX, event.clientY);
    else if (pinch && (pinch.id === event.pointerId || look.id === event.pointerId)) {
      const finger = pinch.id === event.pointerId ? pinch : look, apart = Math.hypot(pinch.x - look.x, pinch.y - look.y);
      finger.x = event.clientX; finger.y = event.clientY;
      const now = Math.hypot(pinch.x - look.x, pinch.y - look.y);
      if (apart > 20 && now > 20) onZoom((apart / now) ** 1.5); // fingers spreading: closer
    } else if (look?.id === event.pointerId) {
      const dx = event.clientX - look.x, dy = event.clientY - look.y;
      look.x = event.clientX; look.y = event.clientY;
      if (dx || dy) { onLook(dx * LOOK, dy * LOOK); if (!used) { used = true; onChange(); } }
    }
  });
  const lift = (event) => {
    if (stick?.id === event.pointerId) stickEnd();
    if (pinch?.id === event.pointerId) pinch = null;
    if (look?.id === event.pointerId) { look = pinch; pinch = null; } // the finger left looks around
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, lift);
  root.addEventListener('contextmenu', (event) => event.preventDefault());

  // ---------- buttons ----------
  function buildButtons() {
    for (const b of buttons.values()) release(b);
    buttons.clear();
    buttonsEl.textContent = '';
    for (const def of BUTTONS[mode] ?? []) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `hud-glass hud-glass-button${def.big ? ' big' : ''}`;
      el.textContent = def.label;
      el.dataset.id = def.id;
      const b = { def, el, pointer: null, latched: false };
      el.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && !force) return;
        event.preventDefault(); event.stopPropagation();
        el.setPointerCapture?.(event.pointerId);
        b.pointer = event.pointerId;
        el.classList.add('down');
        if (def.kind === 'hold') setTouchAction(def.action, 1);
        else if (def.kind === 'press') pressTouchAction(def.action);
        else if (def.kind === 'latch') { b.latched = !b.latched; setTouchAction(def.action, b.latched ? 1 : 0); el.classList.toggle('latched', b.latched); el.setAttribute('aria-pressed', String(b.latched)); }
        else onAction(def.action);
      });
      const up = (event) => {
        if (b.pointer !== event.pointerId) return;
        b.pointer = null;
        el.classList.remove('down');
        if (def.kind === 'hold') setTouchAction(def.action, 0);
      };
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, up);
      el.addEventListener('click', (event) => event.preventDefault()); // acted on at the touch, not again at the click
      buttonsEl.appendChild(el);
      buttons.set(def.id, b);
    }
  }
  function release(b) {
    b.pointer = null; b.el.classList.remove('down', 'latched');
    if (b.def.kind === 'latch') b.el.setAttribute('aria-pressed', 'false');
    if (b.def.kind === 'hold' || (b.def.kind === 'latch' && b.latched)) setTouchAction(b.def.action, 0);
    b.latched = false;
  }
  helpButton.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && !force) return;
    event.preventDefault(); event.stopPropagation();
    dropClickUntil = performance.now() + (event.pointerType === 'touch' ? 700 : 0);
    onAction('help');
  });
  // Help now covers this button, so the click that ends this same tap would land on help and close it again: that one
  // click is dropped. (Not acted on at the click instead: with another finger on the joystick there is none.)
  let dropClickUntil = 0;
  window.addEventListener('pointerdown', (event) => { if (event.target !== helpButton) dropClickUntil = 0; }, true); // a new tap counts
  window.addEventListener('click', (event) => {
    if (performance.now() < dropClickUntil) { event.preventDefault(); event.stopImmediatePropagation(); }
    dropClickUntil = 0;
  }, true);

  // Let go of everything: every finger, every held or latched button, the joystick
  function reset() {
    if (stick) stickEnd();
    look = pinch = null;
    for (const b of buttons.values()) release(b);
    clearTouch();
  }
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });

  function refresh() {
    document.body.classList.toggle('touch-device', touchFirst); // (the help panel then says how touch works)
    const next = wanted && touchFirst;
    if (next === shown) return;
    shown = next;
    if (!shown) reset();
    root.hidden = !shown;
    document.body.classList.toggle('touch-ui', shown);
    if (shown) stickRest();
    onChange();
  }

  return {
    // Every frame. show: in play and nothing over it (help, a menu); mode: 'walk', 'ride', 'horse' or 'drone';
    // offer: the scooter is in reach (the E button then says Ride)
    update({ show, mode: nextMode, offer = false }) {
      if (show !== wanted) { wanted = show; refresh(); }
      if (!shown) return;
      if (nextMode !== mode) { mode = nextMode; buildButtons(); onChange(); } // (the hint is the mode's)
      const interact = buttons.get('interact');
      if (interact && mode === 'walk') { const label = offer ? 'Ride' : 'Talk'; if (interact.el.textContent !== label) interact.el.textContent = label; }
    },
    reset,
    // The hint line while touch controls are up: until the joystick or looking has been used, how they work
    hint() { return used || !mode ? '' : HINTS[mode]; },
    get active() { return shown; },
    get used() { return used; },
    get mode() { return mode; },
    element: root,
  };
}
