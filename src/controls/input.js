// Keyboard input as named actions. The rest of the app asks "is sprint
// held?" or "was jump just pressed?" and never looks at key codes, so keys
// can be changed here in one place.
//
// Touch (ui/touch-controls.js) feeds the same actions from its own state,
// kept apart from the keys: an action is held while a key OR a touch holds it,
// so letting go of one never lets go of the other. A joystick holds an action
// part way (0 to 1); keys always hold it all the way.
export const KEYS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  ascend: ['KeyE'], // drone mode
  descend: ['KeyQ'],
  interact: ['KeyE'], // walk mode: get on or off the scooter, or ask the student you face where they are going
  scooter: ['KeyB'], // summon the electric scooter (from drone mode, the drone lands first)
  scooterMode: ['KeyR'], // riding: Eco, Sport, Sports +
  toggleMode: ['Tab'],
  toggleView: ['KeyV'],
  chat: ['Slash'], // online: the preset messages
  players: ['KeyP'], // online: who is near, to mute or block someone
  help: ['Escape'],
  minimap: ['KeyM'], // show or hide the corner map
  minimapSize: ['KeyN'], // larger or smaller corner map
};
// A key can stand for more than one action when they never apply together (E climbs in drone mode
// and gets on the scooter or asks a student a question in walk mode)
const ACTIONS_OF = new Map();
for (const [action, codes] of Object.entries(KEYS)) for (const code of codes) { if (!ACTIONS_OF.has(code)) ACTIONS_OF.set(code, []); ACTIONS_OF.get(code).push(action); }

const held = new Set(); // key codes held down
const pressed = new Set(); // actions pressed since last asked
const touchHeld = new Map(); // action -> how far a touch holds it (0..1]
const touchPressed = new Set(); // actions tapped on the screen since last asked
let suspended = false;

// Typing in a text box must never move the character or trigger shortcuts
function typing(event) {
  const el = event.target;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (event) => {
    if (typing(event) || suspended) return;
    if (!event.repeat && !held.has(event.code)) for (const action of ACTIONS_OF.get(event.code) ?? []) pressed.add(action);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { clearInput(); clearTouch(); });
}

// The action a key event stands for (null when typing in a field, or for an unused key); the first, where it has several
export const actionFor = (event) => (typing(event) ? null : ACTIONS_OF.get(event.code)?.[0] ?? null);
// Every action a key event stands for
export const actionsFor = (event) => (typing(event) ? [] : ACTIONS_OF.get(event.code) ?? []);

const keyHeld = (action) => KEYS[action].some((code) => held.has(code));

// True while any key of the action is held, or a touch holds it
export const isHeld = (action) => !suspended && (keyHeld(action) || touchHeld.has(action));

// From a pair of opposite actions, e.g. axis('back', 'forward'): +1, -1 or 0 from the keys, plus how far a
// touch joystick holds each way, kept within -1..1 (keys alone give exactly +1, -1 or 0, as always)
export function axis(negative, positive) {
  if (suspended) return 0;
  const keys = (keyHeld(positive) ? 1 : 0) - (keyHeld(negative) ? 1 : 0);
  if (!touchHeld.size) return keys;
  return Math.max(-1, Math.min(1, keys + (touchHeld.get(positive) ?? 0) - (touchHeld.get(negative) ?? 0)));
}

// True once per key press or screen tap (the press is used up by asking)
export function wasPressed(action) {
  const yes = pressed.has(action) || touchPressed.has(action);
  pressed.delete(action);
  touchPressed.delete(action);
  return yes && !suspended;
}

// Forget every key held or pressed (a menu opened, the window lost focus, the pointer was released).
// Touches are not keys: see clearTouch.
export function clearInput() {
  held.clear();
  pressed.clear();
}

// ---------- touch (ui/touch-controls.js) ----------
// A touch holds an action part way (a joystick, 0..1) or all the way (a button); 0 lets go
export function setTouchAction(action, amount = 1) {
  if (!(action in KEYS)) return;
  if (amount > 0 && !suspended) touchHeld.set(action, Math.min(1, amount));
  else touchHeld.delete(action);
}
// A tap: pressed once, like a key going down (read by wasPressed)
export function pressTouchAction(action) {
  if (action in KEYS && !suspended) touchPressed.add(action);
}
// Forget every touch (a touch was cancelled, a menu opened, the window lost focus). Keys are not touched.
export function clearTouch() {
  touchHeld.clear();
  touchPressed.clear();
}

// While suspended, nothing counts as held or pressed (help or a menu is open)
export function suspendInput(value) {
  suspended = value;
  clearInput();
  clearTouch();
}
