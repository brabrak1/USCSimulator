// Tracks which keyboard keys are currently held down.
const held = new Set();

window.addEventListener('keydown', (event) => held.add(event.code));
window.addEventListener('keyup', (event) => held.delete(event.code));
window.addEventListener('blur', () => held.clear());

// True if any of the given keys is held, e.g. isDown('KeyW', 'ArrowUp')
export function isDown(...codes) {
  return codes.some((code) => held.has(code));
}
