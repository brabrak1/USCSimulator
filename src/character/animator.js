// Poses the student's joints every frame: standing, walking, running,
// jumping, falling, landing, with smooth blends between them.
// Driven only by what the body actually did (meters covered, on the ground
// or not, vertical speed), never by which keys are held: pushing into a wall
// covers no ground, so the legs stop.
import { BODY } from './parts.js';
import { WALK_SPEED, RUN_SPEED } from '../config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const toward = (current, target, rate, dt) => current + (target - current) * Math.min(1, rate * dt);

// A pose is a plain list of angles in radians ("forward" = swung toward the front)
const NAMES = ['thighL', 'thighR', 'kneeL', 'kneeR', 'armL', 'armR', 'elbowL', 'elbowR', 'armOut', 'lean', 'twist', 'sway', 'nod', 'turn'];

// walkSpeed: the ground speed at which this character takes full walking
// strides. The player strides out at WALK_SPEED; someone strolling more
// slowly passes their own pace, so their legs still match the ground covered.
export function createAnimator(joints, { walkSpeed = WALK_SPEED } = {}) {
  let phase = 0; // where we are in the stride (one full turn = two steps)
  let amount = 0; // 0 standing ... 1 fully walking or running
  let gait = 0; // 0 walk ... 1 run
  let speed = 0; // smoothed ground speed
  let air = 0; // 0 on the ground ... 1 in the air
  let landing = 0; // counts down after touching the ground
  let landingDepth = 0;
  let time = 0;
  let pelvisY = null;
  const ground = {}, airborne = {}, pose = {};

  function groundPose() {
    const p = phase, a = amount, g = gait;
    const swing = mix(0.46, 0.82, g) * a;
    const crouch = landing > 0 ? landingDepth * Math.sin(Math.PI * clamp(landing / 0.3, 0, 1)) : 0;
    const breath = Math.sin(time * 1.7);
    for (const [side, q] of [['L', p], ['R', p + Math.PI]]) {
      const other = side === 'L' ? 'R' : 'L';
      ground[`thigh${side}`] = swing * Math.sin(q) + a * mix(0.04, 0.16, g) + crouch * 0.75;
      // The knee folds while the leg swings forward, and gives a little as the foot takes weight
      ground[`knee${side}`] = a * (mix(0.14, 0.3, g) + mix(0.85, 1.55, g) * Math.max(0, Math.cos(q + 0.55)) ** 1.4) + 0.04 + crouch * 1.5;
      // Arms swing against the legs; elbows bend more at a run
      ground[`arm${other}`] = mix(0.5, 0.95, g) * a * Math.sin(q) + (1 - a) * 0.03 * breath - crouch * 0.3;
      ground[`elbow${other}`] = 0.16 + a * (mix(0.25, 1.3, g) + 0.3 * Math.max(0, Math.sin(q))) + crouch * 0.4;
    }
    ground.armOut = 0.07 + (1 - a) * 0.01 * breath;
    ground.lean = a * mix(0.05, 0.24, g) + 0.012 * breath * (1 - a) + crouch * 0.35;
    ground.twist = a * mix(0.08, 0.17, g) * Math.sin(p);
    ground.sway = a * 0.035 * Math.cos(p);
    ground.nod = -ground.lean * 0.6 + crouch * 0.1;
    ground.turn = (1 - a) * 0.07 * Math.sin(time * 0.45);
    return ground;
  }

  function airPose(vy) {
    const up = clamp(vy / 5 + 0.5, 0, 1); // 1 rising ... 0 falling
    airborne.thighL = mix(0.3, 0.85, up); airborne.kneeL = mix(0.45, 1.25, up);
    airborne.thighR = mix(0.08, -0.2, up); airborne.kneeR = mix(0.3, 0.7, up);
    airborne.armL = mix(0.35, -0.55, up); airborne.armR = mix(0.25, 0.9, up);
    airborne.elbowL = mix(0.55, 1.0, up); airborne.elbowR = mix(0.55, 1.1, up);
    airborne.armOut = mix(0.75, 0.2, up);
    airborne.lean = mix(0.02, 0.14, up);
    airborne.twist = 0; airborne.sway = 0; airborne.nod = mix(0.12, -0.05, up); airborne.turn = 0;
    return airborne;
  }

  // How far the hip sits above the ankle for a leg bent this way
  const reach = (thigh, knee) => BODY.thigh * Math.cos(thigh) + BODY.shin * Math.cos(thigh - knee);

  // motion: { moved, grounded, vy, landed, landingSpeed } for this frame (as mover.js reports it)
  function update(dt, motion) {
    time += dt;
    const actual = dt > 0 ? motion.moved / dt : 0;
    speed = toward(speed, motion.grounded ? actual : speed, 12, dt);
    const moving = motion.grounded && speed > 0.25;
    amount = toward(amount, moving ? clamp(speed / walkSpeed, 0.35, 1) : 0, moving ? 9 : 7, dt);
    gait = toward(gait, clamp((speed - walkSpeed) / (RUN_SPEED - walkSpeed), 0, 1), 6, dt);
    // The stride follows the ground actually covered: a walking stride is about 1.45 m, a running one 3 m
    if (motion.grounded) phase += (motion.moved / mix(1.45, 3.0, gait)) * Math.PI * 2;
    if (amount < 0.02 && !moving) phase = toward(phase, Math.round(phase / Math.PI) * Math.PI, 6, dt); // come to rest with feet together
    if (motion.landed) { landing = 0.3; landingDepth = clamp((motion.landingSpeed - 2) / 9, 0.12, 0.6); }
    landing = Math.max(0, landing - dt);
    air = toward(air, motion.grounded ? 0 : 1, motion.grounded ? 16 : 11, dt);

    const g = groundPose(), a = airPose(motion.vy ?? 0);
    for (const name of NAMES) pose[name] = mix(g[name], a[name], air);

    const j = joints;
    j.hipL.rotation.x = -pose.thighL; j.hipR.rotation.x = -pose.thighR;
    j.kneeL.rotation.x = pose.kneeL; j.kneeR.rotation.x = pose.kneeR;
    // Feet: the one carrying weight stays flat on the ground; the other may hang a little
    const reachL = reach(pose.thighL, pose.kneeL), reachR = reach(pose.thighR, pose.kneeR);
    const flatL = air > 0.5 ? 0.35 : reachL >= reachR ? 1 : 0.55, flatR = air > 0.5 ? 0.35 : reachR >= reachL ? 1 : 0.55;
    j.ankleL.rotation.x = (pose.thighL - pose.kneeL) * flatL + (1 - flatL) * 0.25;
    j.ankleR.rotation.x = (pose.thighR - pose.kneeR) * flatR + (1 - flatR) * 0.25;
    j.shoulderL.rotation.set(-pose.armL, 0, pose.armOut);
    j.shoulderR.rotation.set(-pose.armR, 0, -pose.armOut);
    j.elbowL.rotation.x = -pose.elbowL; j.elbowR.rotation.x = -pose.elbowR;
    j.spine.rotation.set(pose.lean, pose.twist, 0);
    j.pelvis.rotation.set(0, -pose.twist * 0.5, pose.sway);
    j.head.rotation.set(pose.nod, pose.turn - pose.twist * 0.6, 0);
    // Hips ride at the height that puts the lower foot exactly on the ground
    const standing = BODY.ankle + Math.max(reachL, reachR);
    const wanted = mix(standing, BODY.ankle + BODY.thigh + BODY.shin - 0.03, air);
    pelvisY = pelvisY === null ? wanted : toward(pelvisY, wanted, 30, dt);
    j.pelvis.position.y = pelvisY;
  }

  return {
    update,
    setWalkSpeed(value) { walkSpeed = value; },
    // For checks: what the animation is doing right now
    get status() { return { amount, gait, air, landing, phase, speed }; },
  };
}
