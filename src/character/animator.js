// Poses the student's joints every frame: standing, walking, running,
// jumping, falling, landing, with smooth blends between them.
// Driven only by what the body actually did (meters covered, on the ground
// or not, vertical speed), never by which keys are held: pushing into a wall
// covers no ground, so the legs stop.
//
// Activities (Phase 17) are laid over that with setActivity({ kind, seat }):
//   sit        seated, resting, hands on the lap
//   study      seated at a table, leaning over a book or laptop
//   eat        seated at a table, one hand going to the mouth now and then
//   sit-phone  seated, looking down at a phone held in both hands
//   phone      standing, looking at a phone
//   stagger    knocked off balance for a moment (bumped into)
//   horse      astride Traveler: knees out and bent, hands forward on the reins
//   scooter    standing on a scooter's deck: one foot ahead of the other, knees soft, hands on the bar
// `seat` is the height of the seat in the figure's own meters (null standing).
// Seated legs are worked out so the feet rest on the floor whatever the
// seat height and the figure's size. The blend in and out takes about a second,
// so sitting down and standing up are smooth.
import { BODY } from './parts.js';
import { WALK_SPEED, RUN_SPEED } from '../config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const toward = (current, target, rate, dt) => current + (target - current) * Math.min(1, rate * dt);

// A pose is a plain list of angles in radians ("forward" = swung toward the front)
const NAMES = ['thighL', 'thighR', 'kneeL', 'kneeR', 'armL', 'armR', 'elbowL', 'elbowR', 'armOut', 'legOut', 'lean', 'twist', 'sway', 'nod', 'turn'];

const BLINK = 0.17; // seconds
const SWELL = { depth: 0.045, width: 0.018 }; // how much deeper and wider the chest is on a full breath: 6 and 3 mm

// walkSpeed: the ground speed at which this character takes full walking
// strides. The player strides out at WALK_SPEED; someone strolling more
// slowly passes their own pace, so their legs still match the ground covered.
// stride: (speed) => meters for two walking steps at that speed (campus students lengthen
// their stride as they speed up); without it, a fixed walking stride of 1.45 m (the player).
export function createAnimator(joints, { walkSpeed = WALK_SPEED, stride = null, seed = 0 } = {}) {
  let phase = 0; // where we are in the stride (one full turn = two steps)
  let amount = 0; // 0 standing ... 1 fully walking or running
  let gait = 0; // 0 walk ... 1 run
  let speed = 0; // smoothed ground speed
  let air = 0; // 0 on the ground ... 1 in the air
  let landing = 0; // counts down after touching the ground
  let landingDepth = 0;
  let time = seed * 100; // everyone somewhere else in their breath
  const breathRate = 1.45 + 0.5 * ((seed * 7.31) % 1); // a breath every 3.2 to 4.3 s
  const breathing = () => Math.sin(time * breathRate);
  // Blinks: about a sixth of a second, every 2 to 6.5 s, now and then two together
  let chance = Math.floor(seed * 233280);
  const random = () => (chance = (chance * 9301 + 49297) % 233280) / 233280;
  let nextBlink = time + 0.5 + 5 * random();
  let pelvisY = null;
  function blink() {
    if (time > nextBlink + BLINK) nextBlink = time + (random() < 0.12 ? 0.14 : 2 + 4.5 * random());
    const t = (time - nextBlink) / BLINK;
    return t <= 0 || t >= 1 ? 0 : t < 0.35 ? t / 0.35 : t < 0.5 ? 1 : (1 - t) / 0.5; // down quickly, up a little slower
  }
  const ground = {}, airborne = {}, pose = {}, acted = {};
  // The activity being blended in (or out): act 0 = none ... 1 = fully in it
  let activity = null, act = 0, seated = 0, seatHeight = 0.475, wantSeated = 0;
  let reach = 1; // how much longer than the player's the current walking stride is (wider leg and arm swing)

  function groundPose() {
    const p = phase, a = amount, g = gait;
    const swing = mix(0.46 * reach, 0.82, g) * a;
    const crouch = landing > 0 ? landingDepth * Math.sin(Math.PI * clamp(landing / 0.3, 0, 1)) : 0;
    const breath = breathing();
    for (const [side, q] of [['L', p], ['R', p + Math.PI]]) {
      const other = side === 'L' ? 'R' : 'L';
      ground[`thigh${side}`] = swing * Math.sin(q) + a * mix(0.04, 0.16, g) + crouch * 0.75;
      // The knee folds while the leg swings forward, and gives a little as the foot takes weight
      ground[`knee${side}`] = a * (mix(0.14, 0.3, g) + mix(0.85, 1.55, g) * Math.max(0, Math.cos(q + 0.55)) ** 1.4) + 0.04 + crouch * 1.5;
      // Arms swing against the legs; elbows bend more at a run
      ground[`arm${other}`] = mix(0.5, 0.95, g) * a * Math.sin(q) + (1 - a) * 0.03 * breath - crouch * 0.3;
      ground[`elbow${other}`] = 0.16 + a * (mix(0.25, 1.3, g) + 0.3 * Math.max(0, Math.sin(q))) + crouch * 0.4;
    }
    ground.legOut = 0;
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
    airborne.legOut = 0;
    airborne.armOut = mix(0.75, 0.2, up);
    airborne.lean = mix(0.02, 0.14, up);
    airborne.twist = 0; airborne.sway = 0; airborne.nod = mix(0.12, -0.05, up); airborne.turn = 0;
    return airborne;
  }

  // How far the hip sits above the ankle for a leg bent this way
  const legReach = (thigh, knee) => BODY.thigh * Math.cos(thigh) + BODY.shin * Math.cos(thigh - knee);

  // Seated legs: thighs forward along the seat, shins down to the floor.
  // hip: the hip joints' height above the floor (figure meters)
  function seatedLegs(hip) {
    let thigh = 1.42; // a little below level, as the thighs rest on the seat's front edge
    let drop = hip - BODY.thigh * Math.cos(thigh) - BODY.ankle; // knee height above the ankle's place
    if (drop > BODY.shin) { thigh = Math.acos(clamp((hip - BODY.ankle - BODY.shin) / BODY.thigh, 0, 1)); drop = BODY.shin; } // a high seat: thighs slope down
    const shin = Math.acos(clamp(drop / BODY.shin, 0, 1)); // the shin's angle forward of upright
    return { thigh, knee: thigh - shin };
  }

  // The pose of the current activity (angles as in groundPose)
  function activityPose(kind) {
    const t = time, sit = kind !== 'phone' && kind !== 'stagger' && kind !== 'scooter' && kind !== 'horse';
    const legs = seatedLegs(seatHeight + 0.075);
    const p = acted;
    for (const name of NAMES) p[name] = 0;
    if (sit) { p.thighL = legs.thigh; p.thighR = legs.thigh; p.kneeL = legs.knee; p.kneeR = legs.knee; }
    else if (kind === 'scooter') { p.thighL = 0.2; p.kneeL = 0.22; p.thighR = -0.12; p.kneeR = 0.2; } // front foot by the stem, back foot behind
    else if (kind === 'horse') { p.thighL = p.thighR = 0.95; p.kneeL = p.kneeR = 1.15; p.legOut = 0.5; }
    else { const g = ground; for (const name of ['thighL', 'thighR', 'kneeL', 'kneeR']) p[name] = g[name]; }
    p.armOut = 0.08;
    const breath = breathing();
    if (kind === 'sit') { // resting: leaning back a little, hands on the thighs, looking about now and then
      p.armL = p.armR = 0.42; p.elbowL = p.elbowR = 0.75; p.lean = -0.06 + 0.01 * breath; p.nod = 0.02; p.turn = 0.35 * Math.sin(t * 0.21) * Math.max(0, Math.sin(t * 0.07));
    } else if (kind === 'study') { // over a book or laptop on the table, writing or typing
      p.armL = 0.6; p.armR = 0.56 + 0.04 * Math.sin(t * 3.1); p.elbowL = 0.7; p.elbowR = 0.78 + 0.05 * Math.sin(t * 2.3); p.lean = 0.24; p.nod = 0.32 + 0.04 * Math.sin(t * 0.4); p.turn = 0.05 * Math.sin(t * 0.13);
    } else if (kind === 'eat') { // one forearm on the table; the other hand to the mouth every few seconds
      const bite = Math.max(0, Math.sin(t * 1.05)) ** 3;
      p.armL = 0.6; p.elbowL = 0.75; p.armR = mix(0.6, 0.5, bite); p.elbowR = mix(0.8, 2.2, bite); p.lean = 0.14 - 0.05 * bite; p.nod = 0.12 - 0.12 * bite; p.turn = 0.08 * Math.sin(t * 0.17);
    } else if (kind === 'sit-phone' || kind === 'phone') { // a phone held in front in both hands, head down; thumb taps
      p.armL = 0.42; p.armR = 0.48; p.elbowL = 1.55; p.elbowR = 1.6 + 0.04 * Math.sin(t * 6.3); p.armOut = 0.2; p.lean = sit ? 0.1 : 0.04; p.nod = 0.42 + 0.03 * Math.sin(t * 0.5);
    } else if (kind === 'scooter') { // reaching forward to the handlebar, leaning in a little, looking ahead
      p.armL = p.armR = 0.5; p.elbowL = p.elbowR = 0.75; p.armOut = 0.12; p.lean = 0.16; p.nod = -0.1; p.twist = 0; p.sway = 0;
    } else if (kind === 'horse') { // leaning in over the reins, looking ahead
      p.armL = p.armR = 0.62; p.elbowL = p.elbowR = 0.95; p.armOut = -0.02; p.lean = 0.2; p.nod = -0.14;
    } else if (kind === 'stagger') { // knocked back: leaning away, arms thrown out for balance
      p.armL = p.armR = 0.35; p.elbowL = p.elbowR = 0.6; p.armOut = 0.75; p.lean = -0.22; p.nod = -0.12; p.twist = 0.12 * Math.sin(t * 9);
    }
    return p;
  }

  // motion: { moved, grounded, vy, landed, landingSpeed } for this frame (as mover.js reports it)
  function update(dt, motion) {
    time += dt;
    const actual = dt > 0 ? motion.moved / dt : 0;
    speed = toward(speed, motion.grounded ? actual : speed, 12, dt);
    const moving = motion.grounded && speed > 0.25;
    amount = toward(amount, moving ? clamp(speed / walkSpeed, 0.35, 1) : 0, moving ? 9 : 7, dt);
    gait = toward(gait, clamp((speed - walkSpeed) / (RUN_SPEED - walkSpeed), 0, 1), 6, dt);
    // The stride follows the ground actually covered: a walking stride is about 1.45 m (longer for a brisk
    // student: see stride), a running one 3 m
    const walkStride = stride ? stride(speed) : 1.45;
    reach = clamp(1 + (walkStride / 1.45 - 1) * 0.6, 1, 1.5); // the swing widens more gently than the stride grows
    if (motion.grounded) phase += (motion.moved / mix(walkStride, 3.0, gait)) * Math.PI * 2;
    if (amount < 0.02 && !moving) phase = toward(phase, Math.round(phase / Math.PI) * Math.PI, 6, dt); // come to rest with feet together
    if (motion.landed) { landing = 0.3; landingDepth = clamp((motion.landingSpeed - 2) / 9, 0.12, 0.6); }
    landing = Math.max(0, landing - dt);
    air = toward(air, motion.grounded ? 0 : 1, motion.grounded ? 16 : 11, dt);

    const g = groundPose(), a = airPose(motion.vy ?? 0);
    for (const name of NAMES) pose[name] = mix(g[name], a[name], air);
    // Activities blend in over about a second (a stagger in a fraction of one)
    const quick = activity?.kind === 'stagger' || (activity === null && lastKind === 'stagger');
    act = toward(act, activity ? 1 : 0, quick ? 10 : 3.2, dt);
    seated = toward(seated, wantSeated, quick ? 10 : 3.2, dt);
    if (act < 0.002 && !activity) { act = 0; lastKind = null; }
    if (act > 0 && lastKind) {
      const p = activityPose(lastKind);
      for (const name of NAMES) pose[name] = mix(pose[name], p[name], act);
    }

    const j = joints;
    j.hipL.rotation.x = -pose.thighL; j.hipR.rotation.x = -pose.thighR;
    j.hipL.rotation.z = pose.legOut; j.hipR.rotation.z = -pose.legOut;
    j.kneeL.rotation.x = pose.kneeL; j.kneeR.rotation.x = pose.kneeR;
    // Feet: the one carrying weight stays flat on the ground; the other may hang a little
    const reachL = legReach(pose.thighL, pose.kneeL), reachR = legReach(pose.thighR, pose.kneeR);
    const flatL = air > 0.5 ? 0.35 : reachL >= reachR ? 1 : 0.55, flatR = air > 0.5 ? 0.35 : reachR >= reachL ? 1 : 0.55;
    j.ankleL.rotation.x = (pose.thighL - pose.kneeL) * flatL + (1 - flatL) * 0.25;
    j.ankleR.rotation.x = (pose.thighR - pose.kneeR) * flatR + (1 - flatR) * 0.25;
    j.shoulderL.rotation.set(-pose.armL, 0, pose.armOut);
    j.shoulderR.rotation.set(-pose.armR, 0, -pose.armOut);
    j.elbowL.rotation.x = -pose.elbowL; j.elbowR.rotation.x = -pose.elbowR;
    j.spine.rotation.set(pose.lean, pose.twist, 0);
    j.pelvis.rotation.set(0, -pose.twist * 0.5, pose.sway);
    j.head.rotation.set(pose.nod, pose.turn - pose.twist * 0.6, 0);
    // Signs of life, meant to be felt more than seen: the chest swells with each breath, and the eyes blink
    const full = 0.5 + 0.5 * breathing(), shut = blink();
    j.ribs?.scale.set(1 + SWELL.width * full, 1, 1 + SWELL.depth * full);
    j.lids?.scale.set(1, Math.max(0.02, shut), shut > 0 ? 1 : 0.02);
    // Hips ride at the height that puts the lower foot exactly on the ground; seated, on the seat
    const standing = BODY.ankle + Math.max(reachL, reachR);
    const wanted = mix(mix(standing, seatHeight + 0.075, seated), BODY.ankle + BODY.thigh + BODY.shin - 0.03, air);
    pelvisY = pelvisY === null ? wanted : toward(pelvisY, wanted, 30, dt);
    j.pelvis.position.y = pelvisY;
  }

  let lastKind = null;
  return {
    update,
    setWalkSpeed(value) { walkSpeed = value; },
    // activity: { kind, seat } or null (see the top of this file)
    setActivity(next) {
      activity = next?.kind ? next : null;
      if (activity) { lastKind = activity.kind; if (activity.seat != null) seatHeight = activity.seat; }
      wantSeated = activity && activity.seat != null && !['phone', 'stagger', 'scooter', 'horse'].includes(activity.kind) ? 1 : 0;
    },
    // For checks: what the animation is doing right now
    get status() { return { amount, gait, air, landing, phase, speed, activity: activity?.kind ?? null, act, seated, pelvis: pelvisY }; },
  };
}
