// Remembers the lighting look chosen in the settings, in this browser.
import { LOOK } from './config.js';
import { isLook } from './lighting-looks.js';

const KEY = 'uscsim.look.v1';
export function savedLookChoice() {
  try { const id = localStorage.getItem(KEY); return isLook(id) ? id : LOOK.standard; } catch { return LOOK.standard; }
}
export function saveLookChoice(id) { try { localStorage.setItem(KEY, id); } catch { /* not kept */ } }
