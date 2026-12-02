// One character: the 3D student (model.js) plus its animation (animator.js).
// It does not know about keyboards or cameras, so the same thing can be used
// for the player and, later, for other people on campus.
//   const person = createCharacter({ top: '#990000', backpack: null });
//   person.group            add this to the scene; move and turn it as needed
//   person.update(dt, motion)   motion = the state reported by player/mover.js
import { buildModel } from './model.js';
import { createAnimator } from './animator.js';

export { DEFAULT_LOOK } from './model.js';

// options.merged: one drawn object per figure instead of one per body part
// (for the many campus students; see merged.js). Nothing else differs.
export function createCharacter(look = {}, options = {}) {
  const model = buildModel(look, options);
  const animator = createAnimator(model.joints);
  animator.update(0, { moved: 0, grounded: true, vy: 0 });
  // A taller or shorter figure is the same skeleton scaled, so its stride
  // covers proportionally more or less ground: the animation is told the
  // distance in the figure's own measure, which keeps feet from sliding.
  const scale = model.look.scale;
  const scaled = { moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 };
  return {
    group: model.group,
    look: model.look,
    merged: model.merged,
    update(dt, motion) {
      if (scale === 1) return animator.update(dt, motion);
      scaled.moved = motion.moved / scale; scaled.grounded = motion.grounded; scaled.vy = motion.vy; scaled.landed = motion.landed; scaled.landingSpeed = motion.landingSpeed;
      return animator.update(dt, scaled);
    },
    // The pace at which this character walks with a full stride (meters per second)
    setWalkSpeed(speed) { animator.setWalkSpeed(speed / scale); },
    get status() { return animator.status; },
    dispose: model.dispose,
  };
}
