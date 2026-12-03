// Keyboard input as named actions. The rest of the app asks "is sprint
// held?" or "was jump just pressed?" and never looks at key codes, so keys
// can be changed here in one place.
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
  help: ['KeyH'],
  minimap: ['KeyM'], // show or hide the corner map
  minimapSize: ['KeyN'], // larger or smaller corner map
};
// A key can stand for more than one action when they never apply together (E climbs in drone mode
// and gets on the scooter or asks a student a question in walk mode)
const ACTIONS_OF = new Map();
for (const [action, codes] of Object.entries(KEYS)) for (const code of codes) { if (!ACTIONS_OF.has(code)) ACTIONS_OF.set(code, []); ACTIONS_OF.get(code).push(action); }

const held = new Set(); // key codes held down
const pressed = new Set(); // actions pressed since last asked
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
  window.addEventListener('blur', () => clearInput());
}

// The action a key event stands for (null when typing in a field, or for an unused key); the first, where it has several
export const actionFor = (event) => (typing(event) ? null : ACTIONS_OF.get(event.code)?.[0] ?? null);
// Every action a key event stands for
export const actionsFor = (event) => (typing(event) ? [] : ACTIONS_OF.get(event.code) ?? []);

// True while any key of the action is held
export const isHeld = (action) => !suspended && KEYS[action].some((code) => held.has(code));

// +1, -1 or 0 from a pair of opposite actions, e.g. axis('back', 'forward')
export const axis = (negative, positive) => (isHeld(positive) ? 1 : 0) - (isHeld(negative) ? 1 : 0);

// True once per key press (the press is used up by asking)
export function wasPressed(action) {
  const yes = pressed.has(action);
  pressed.delete(action);
  return yes && !suspended;
}

// Forget everything held or pressed (a menu opened, the window lost focus, the pointer was released)
export function clearInput() {
  held.clear();
  pressed.clear();
}

// While suspended, nothing counts as held or pressed (help or a menu is open)
export function suspendInput(value) {
  suspended = value;
  clearInput();
}
