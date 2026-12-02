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
  flyUp: ['KeyE'],
  flyDown: ['KeyQ'],
  toggleMode: ['Tab'],
  toggleView: ['KeyV'],
  help: ['KeyH'],
  minimap: ['KeyM'], // show or hide the corner map
  minimapSize: ['KeyN'], // larger or smaller corner map
};
const ACTION_OF = new Map(Object.entries(KEYS).flatMap(([action, codes]) => codes.map((code) => [code, action])));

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
    const action = ACTION_OF.get(event.code);
    if (action && !event.repeat && !held.has(event.code)) pressed.add(action);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => clearInput());
}

// The action a key event stands for (null when typing in a field, or for an unused key)
export const actionFor = (event) => (typing(event) ? null : ACTION_OF.get(event.code) ?? null);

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
