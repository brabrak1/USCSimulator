// Real players' appearances: the same procedural generator and catalog as the
// campus students (src/character/), with three rules of their own.
//   * The server decides. A player's appearance is always a record the
//     server generated from a seed (generateAppearance), and every browser
//     builds that one record: nobody's browser rolls its own look for anyone.
//   * Versioned. A saved player appearance is { v, record }, and the record
//     names the generator version that made it. It is rebuilt with that same
//     generator version, so later catalog additions never change it.
//   * Visibly unique. Two connected players never look identical. Different
//     seeds or ids are not enough: what is compared is the look the model
//     draws (visibleSignature), so two records that would be drawn alike count
//     as the same.
// No drawing, no browser code: the server and the checks use this as is.
import { generateAppearance, migrateAppearance, resolveAppearance, validateAppearance } from '../character/appearance.js';
import { GENERATOR_VERSION } from '../character/catalog.js';

export const PLAYER_APPEARANCE_VERSION = 1; // the layout of { v, record }
const TRIES = 64; // fresh seeds tried before giving up on finding a look nobody connected has

// What is drawn, as one string: the resolved look with equivalent spellings made the same
export function visibleSignature(record) {
  const { look } = resolveAppearance(record);
  const l = { ...look };
  // A generator-1 cap (an accessory) is drawn on the head like a generator-2 cap (headwear)
  if (l.accessory === 'cap' && !l.headwear) { l.headwear = 'cap'; l.headwearColor = l.accessoryColor; l.accessory = null; }
  // Colors of things that are not there are not seen
  if (!l.accessory) l.accessoryColor = null;
  if (!l.headwear) l.headwearColor = null;
  if (!l.bag) l.bagColor = null;
  if (!l.backpack) l.backpackShape = null;
  return Object.keys(l).sort().map((key) => `${key}=${l[key] ?? ''}`).join(';');
}

// A new player appearance from a seed (the server makes the seeds)
export function playerAppearance(seed, version = GENERATOR_VERSION) {
  return { v: PLAYER_APPEARANCE_VERSION, record: generateAppearance(seed, {}, { version }) };
}

// Is this a player appearance this server could have made? It must be valid, of a known layout and
// generator version, and exactly what its seed and generator version give (nothing picked by hand).
// -> null when acceptable, else the reason: 'invalid' or 'version'
export function checkPlayerAppearance(saved) {
  if (!saved || typeof saved !== 'object' || saved.v !== PLAYER_APPEARANCE_VERSION || !saved.record || typeof saved.record !== 'object') return saved?.v > PLAYER_APPEARANCE_VERSION ? 'version' : 'invalid';
  const record = migrateAppearance(saved.record);
  const generator = record.generator;
  if (!Number.isInteger(generator) || generator < 1) return 'invalid';
  if (generator > GENERATOR_VERSION) return 'version'; // made by a newer server than this one
  if (typeof record.seed !== 'string' || record.seed.length > 80) return 'invalid';
  if (validateAppearance(record).length) return 'invalid';
  let again;
  try { again = generateAppearance(record.seed, {}, { version: generator }); } catch { return 'invalid'; }
  if (JSON.stringify(again.options) !== JSON.stringify(record.options)) return 'invalid';
  return null;
}

// The appearance a player gets on joining. saved: what their browser kept (or null); taken(signature): true
// when a connected player already looks like that; newSeed(): a fresh random seed.
// -> { ap: { v, record }, signature, why } with why 'kept', 'new' (nothing saved), 'conflict' (someone
// connected looks the same), 'invalid' (not one this server makes), or 'version' (unknown version)
export function assignPlayerAppearance(saved, { taken = () => false, newSeed }) {
  let why = 'new';
  if (saved) {
    why = checkPlayerAppearance(saved) ?? 'kept';
    if (why === 'kept') {
      const ap = { v: PLAYER_APPEARANCE_VERSION, record: migrateAppearance(saved.record) };
      const signature = visibleSignature(ap.record);
      if (!taken(signature)) return { ap, signature, why };
      why = 'conflict';
    }
  }
  return { ...freshAppearance({ taken, newSeed }), why };
}

// A new appearance nobody connected has. avoid: a signature to differ from as well (the player's current look)
export function freshAppearance({ taken = () => false, newSeed, avoid = null }) {
  for (let i = 0; i < TRIES; i++) {
    const ap = playerAppearance(newSeed());
    const signature = visibleSignature(ap.record);
    if (signature !== avoid && !taken(signature)) return { ap, signature };
  }
  throw new Error('No unused appearance could be found');
}
