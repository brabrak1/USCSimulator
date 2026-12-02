// One generated student: an appearance record turned into a character that
// animates like the player. Appearance only: where a student goes and what
// they do belong to later features and are not stored here.
import { createCharacter } from './character.js';
import { generateAppearance, resolveAppearance } from './appearance.js';

// record: from generateAppearance(seed) or a saved one. Returns the character
// (group, update, status) plus `record` and any `issues` found while reading it.
// options: { strict } for reading the record; { merged } for one draw call per figure.
export function createStudent(record, options = {}) {
  const { look, issues } = resolveAppearance(record, options);
  const character = createCharacter(look, { merged: options.merged });
  character.group.name = record.id ?? 'student';
  return Object.assign(character, { record, issues });
}

// Straight from a seed
export const createStudentFromSeed = (seed, overrides) => createStudent(generateAppearance(seed, overrides));
