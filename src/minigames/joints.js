// The joints of a drawn figure by name (character/model.js names them), so a
// minigame can pose a figure over what the animator has just done to it.
const NAMES = ['pelvis', 'spine', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];
const known = new WeakMap();
export function jointsOf(group) {
  let joints = known.get(group);
  // (the player's figure is replaced inside its group when their look changes: look again then)
  if (!joints || !group.getObjectById(joints.pelvis.id)) {
    joints = Object.fromEntries(NAMES.map((name) => [name, group.getObjectByName(name)]));
    known.set(group, joints);
  }
  return joints;
}
export const HIP = 0.935; // the hips' height standing, in the figure's own meters
