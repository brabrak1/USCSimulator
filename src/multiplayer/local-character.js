// The player's own character, with a look that can be changed in place.
// walk-controls.js and drone/drone.js hold on to one character for the whole
// visit and move its `group`; when the server gives this player an appearance
// (on joining, or "New appearance"), the figure inside that group is replaced
// and they never notice. Same interface as character/character.js.
import * as THREE from 'three';
import { createCharacter } from '../character/character.js';
import { resolveAppearance } from '../character/appearance.js';

// look: the starting look (DEFAULT_LOOK's fields, or a resolved appearance). prepare(group): lighting.addShadows
export function createLocalCharacter(look = {}, { prepare = () => {} } = {}) {
  const group = new THREE.Group();
  group.name = 'player';
  let inner = createCharacter(look), activity = null, record = null, own = null; // own: the everyday figure, while something else is worn
  group.add(inner.group);
  prepare(group);
  // Puts another figure in this one's place, in the same pose and activity
  const swap = (next) => {
    next.setActivity(activity);
    next.update(0.5, { moved: 0, grounded: true, vy: 0 }); // settled, not mid-stride
    group.remove(inner.group);
    inner = next;
    group.add(inner.group);
    prepare(group);
  };
  return {
    group,
    // An outfit over the player's own look for a while (DEFAULT_LOOK's fields; the marching band's uniform), or null for their own clothes again.
    // Only drawn here: their appearance record, and what other players see, stay as they were.
    dress(outfit) {
      if (own) { inner.dispose(); swap(own); own = null; }
      if (outfit) { const next = createCharacter({ ...inner.look, ...outfit }); own = inner; swap(next); }
    },
    get look() { return inner.look; },
    get record() { return record; }, // the appearance record shown, or null for the default look
    update: (dt, motion) => inner.update(dt, motion),
    setWalkSpeed: (speed) => inner.setWalkSpeed(speed),
    setActivity(next) { activity = next; inner.setActivity(next); },
    get activity() { return inner.activity; },
    get status() { return inner.status; },
    // A new appearance record ({ schema, ..., options }): the figure is rebuilt, in the same pose and activity
    wear(nextRecord) {
      if (record && JSON.stringify(record.options) === JSON.stringify(nextRecord.options)) return false;
      this.dress(null);
      const next = createCharacter(resolveAppearance(nextRecord).look);
      inner.dispose();
      swap(next);
      record = nextRecord;
      return true;
    },
    dispose() { own?.dispose(); inner.dispose(); group.removeFromParent(); },
  };
}
