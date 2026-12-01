// One character: the 3D student (model.js) plus its animation (animator.js).
// It does not know about keyboards or cameras, so the same thing can be used
// for the player and, later, for other people on campus.
//   const person = createCharacter({ top: '#990000', backpack: null });
//   person.group            add this to the scene; move and turn it as needed
//   person.update(dt, motion)   motion = the state reported by player/mover.js
import { buildModel } from './model.js';
import { createAnimator } from './animator.js';

export { DEFAULT_LOOK } from './model.js';

export function createCharacter(look = {}) {
  const model = buildModel(look);
  const animator = createAnimator(model.joints);
  animator.update(0, { moved: 0, grounded: true, vy: 0 });
  return {
    group: model.group,
    look: model.look,
    update: (dt, motion) => animator.update(dt, motion),
    get status() { return animator.status; },
    dispose: model.dispose,
  };
}
