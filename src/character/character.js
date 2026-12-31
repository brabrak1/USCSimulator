// One character: the 3D student (model.js) plus its animation (animator.js).
// It does not know about keyboards or cameras, so the same thing can be used
// for the player and, later, for other people on campus.
//   const person = createCharacter({ top: '#990000', backpack: null });
//   person.group            add this to the scene; move and turn it as needed
//   person.update(dt, motion)   motion = the state reported by player/mover.js
import * as THREE from 'three';
import { buildModelSteps } from './model.js';
import { runSteps } from './merged.js';
import { createAnimator } from './animator.js';

// Small things held in the hand (Phase 17): one shared shape and material for
// every character, added to the hand only while in use
let phoneMesh = null;
function phoneShape() {
  phoneMesh ??= {
    geometry: new THREE.BoxGeometry(0.072, 0.145, 0.012),
    material: new THREE.MeshStandardMaterial({ color: '#1C1D21', roughness: 0.35, metalness: 0.2 }),
  };
  return phoneMesh;
}

export { DEFAULT_LOOK } from './model.js';

// How long a campus student's walking stride is at a given speed (meters for
// two steps, in the figure's own measure). People lengthen their stride as
// they walk faster, and quicken it less: about 1.45 m at 1.4 m/s, 1.9 m at
// 2.1 m/s, 2.6 m from 3.3 m/s up, so a student at the usual 3.4 m/s takes about
// 155 steps a minute (the player, at 3 m/s with a 1.45 m stride, about 250).
export const studentStride = (speed) => Math.min(2.6, Math.max(1.3, 0.62 + 0.6 * speed));

// Each look breathes and blinks to its own time, so a group never does so together. The same look always
// gives the same number (0 to 1), however the figure is drawn.
function lifeSeed(look) {
  let h = 2166136261;
  for (const c of [look.skin, look.hair, look.hairstyle, look.topShape, look.top, look.pants, look.shoes, look.scale, look.build, look.number].join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}

// options.merged: one drawn object per figure instead of one per body part
// (for the many campus students; see merged.js). Nothing else differs.
// options.stride: (speed) => stride length, for a stride that lengthens with
// speed (studentStride); without it the stride is the player's fixed one.
export const createCharacter = (look = {}, options = {}) => runSteps(createCharacterSteps(look, options));
// The same, a few parts at a time (see buildModelSteps)
export function* createCharacterSteps(look = {}, options = {}) {
  const model = yield* buildModelSteps(look, options);
  const seed = lifeSeed(model.look);
  const animator = createAnimator(model.joints, options.stride ? { stride: options.stride, seed } : { seed });
  animator.update(0, { moved: 0, grounded: true, vy: 0 });
  // A taller or shorter figure is the same skeleton scaled, so its stride
  // covers proportionally more or less ground: the animation is told the
  // distance in the figure's own measure, which keeps feet from sliding.
  const scale = model.look.scale;
  const scaled = { moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 };
  let current = '', phone = null;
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
    // activity: { kind, seat } with seat the seat's height above the floor in
    // meters (null standing), or null; see animator.js. A phone appears in the
    // hand for the phone activities.
    setActivity(activity) {
      const key = activity ? `${activity.kind}|${activity.seat ?? ''}` : '';
      if (key === current) return;
      current = key;
      animator.setActivity(activity ? { kind: activity.kind, seat: activity.seat == null ? null : activity.seat / scale } : null);
      const wantsPhone = activity && (activity.kind === 'phone' || activity.kind === 'sit-phone');
      if (wantsPhone && !phone) {
        const { geometry, material } = phoneShape();
        phone = new THREE.Mesh(geometry, material);
        phone.name = 'phone';
        phone.position.set(-0.02, -0.3, 0.05); phone.rotation.set(-1.1, 0, 0);
        model.joints.elbowR.add(phone);
      } else if (!wantsPhone && phone) { phone.removeFromParent(); phone = null; }
    },
    get activity() { return current; },
    get status() { return animator.status; },
    dispose() { phone?.removeFromParent(); model.dispose(); },
  };
}
