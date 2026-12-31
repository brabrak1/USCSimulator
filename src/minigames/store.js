// Personal bests, kept by this browser (or for this visit only, where it keeps nothing)
const KEY = 'usc-minigames', memory = {};
function read() { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return memory; } }
export const bestOf = (name) => read()[name] ?? 0;
// -> true when it is a new best
export function keepBest(name, value) {
  if (!(value > bestOf(name))) return false;
  memory[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [name]: value })); } catch { /* private browsing */ }
  return true;
}
