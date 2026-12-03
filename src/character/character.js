// One character: the 3D student (model.js) plus its animation (animator.js).
// It does not know about keyboards or cameras, so the same thing can be used
// for the player and, later, for other people on campus.
//   const person = createCharacter({ top: '#990000', backpack: null });
//   person.group            add this to the scene; move and turn it as needed
//   person.update(dt, motion)   motion = the state reported by player/mover.js
import * as THREE from 'three';
import { buildModel } from './model.js';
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
