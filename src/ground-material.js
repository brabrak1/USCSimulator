// What a pair of feet stands on, for the sound of a footstep (audio/sound.js): one of 'concrete', 'brick',
// 'asphalt', 'dirt', 'leaves' (planting beds) and 'grass'.
import { S, at, polar } from './landmarks/coliseum-geometry.js';
import { RAWLINSON_FIELD as R } from './landmarks/rawlinson.js';

const NEAR = 0.35; // meters above or below a floor that still count as standing on it
const APRON = 6; // meters of red clay round the Coliseum's grass (landmarks/coliseum.js)

// at the feet: { x, y, z }; campus: what loading.js loaded (the map of the ground is made with its grass)
export function groundMaterial(campus, { x, y, z }) {
  if (Math.abs(y) < NEAR) {
    if (Math.abs(x - R.x) < R.length / 2 && Math.abs(z - R.z) < R.width / 2) return 'grass';
    return campus?.grass?.onLawn.madeOf(x, z) ?? 'concrete';
  }
  if (Math.abs(y - S.field) < NEAR) { // the Coliseum's field, far below the street
    const { k, r } = polar(x, z);
    if (r < at.rIn(k)) return r < at.rIn(k) - APRON ? 'grass' : 'dirt';
  }
  return 'concrete'; // stairs, terraces, decks
}
