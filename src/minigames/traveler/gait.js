// How Traveler moves his body: pure arithmetic, no drawing (scripts/check-minigames.mjs).
// Everything is in the statue's own meters (2.9 m to the ears), in the plane he moves in:
// z forward, y up. A segment's angle is its turn about x from hanging straight down, so a
// positive angle swings its lower end backward.
//
// Each leg is three segments: hip or shoulder -> hock or knee -> fetlock -> hoof. The fetlock is
// told where to be (on the ground, sliding back as fast as the ground does, or swinging forward)
// and the two upper segments are worked out to reach it. The rest pose is the statue's, one
// foreleg raised, so the joints below are measured on the statue.
export const SIZE = 0.86; // Traveler alive, against the statue (which is larger than life)
export const LEGS = [ // x > 0 is his left. joints: [z, y] of the four points
  { name: 'hindL', hind: true, side: 1, joints: [[-0.85, 1.5], [-1.17, 0.8], [-1.06, 0.3], [-1.0, 0.04]] },
  { name: 'foreL', hind: false, side: 1, joints: [[0.6, 1.4], [0.6, 0.82], [0.59, 0.28], [0.66, 0.04]] },
  { name: 'hindR', hind: true, side: -1, joints: [[-0.85, 1.5], [-0.92, 0.8], [-0.75, 0.3], [-0.66, 0.04]] },
  { name: 'foreR', hind: false, side: -1, joints: [[0.62, 1.45], [1.08, 1.12], [0.9, 0.67], [0.83, 0.48]] },
];
export const angleOf = ([z0, y0], [z1, y1]) => Math.atan2(z0 - z1, y0 - y1);
for (const leg of LEGS) {
  const j = leg.joints;
  leg.rest = [0, 1, 2].map((i) => angleOf(j[i], j[i + 1]));
  leg.bones = [0, 1, 2].map((i) => Math.hypot(j[i][0] - j[i + 1][0], j[i][1] - j[i + 1][1])); // as the statue has them
  // The raised foreleg is drawn too short to stand on: alive, it is as long as it has to be (horse.js draws it out)
  leg.length = leg.name === 'foreR' ? [0.64, 0.545, 0.25] : leg.bones;
}
const NEUTRAL = { hind: [-0.92, 0.3], fore: [0.62, 0.28] }; // the fetlock, standing square
// When each leg lands (share of a stride, in the order of LEGS) and how much of the stride it stays down
const GAITS = [
  { at: 1.4, land: [0, 0.25, 0.5, 0.75], down: 0.62, lift: 0.16 }, // walk: four even beats
  { at: 5, land: [0, 0.5, 0.5, 1], down: 0.46, lift: 0.26 }, // trot: diagonal pairs
  { at: 9.5, land: [0, 0.4, 0.14, 0.56], down: 0.27, lift: 0.4 }, // gallop: hind, hind, fore, fore, then all in the air
];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const wrap = (v) => v - Math.floor(v);

export function gaitAt(speed) {
  const v = Math.abs(speed);
  let i = 0;
  while (i < GAITS.length - 2 && v > GAITS[i + 1].at) i++;
  const a = GAITS[i], b = GAITS[i + 1], t = smooth((v - a.at) / (b.at - a.at));
  return { land: a.land.map((n, k) => mix(n, b.land[k], t)), down: mix(a.down, b.down, t), lift: mix(a.lift, b.lift, t), gallop: smooth((v - 5) / 4.5), trot: v > 1.4 ? Math.max(0, 1 - Math.abs(v - 5) / 4) : 0 };
}
// Meters covered in one stride at this speed
export const strideAt = (speed) => 0.95 + 0.34 * Math.abs(speed);

// The two upper segments' angles so that the fetlock is at `to` (or as near as the leg reaches). -> [upper, lower]
export function reach(leg, from, to) {
  const [a, b] = leg.length, dz = to[0] - from[0], dy = to[1] - from[1];
  const d = clamp(Math.hypot(dz, dy), Math.abs(a - b) + 0.12, a + b - 0.004);
  const line = Math.atan2(-dz, -dy), bend = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const upper = line + (leg.hind ? bend : -bend); // a hock points back, a knee forward
  const knee = [from[0] - Math.sin(upper) * a, from[1] - Math.cos(upper) * a];
  return [upper, angleOf(knee, [from[0] - Math.sin(line) * d, from[1] - Math.cos(line) * d])];
}

// The whole horse at one moment.
// phase: strides so far; speed: m/s; amount: 0 standing .. 1 moving; air: 0..1 off the ground; vy: rising or falling;
// rear: 0..1 up on his hind legs; slope: the ground's pitch (radians, uphill positive); time: seconds (breath, tail)
// -> { y, z, pitch, neck, head, tail: [2], legs: [[3 angles relative to the body] x 4], down: [4 booleans] }
export function poseAt({ phase = 0, speed = 0, amount = 0, air = 0, vy = 0, rear = 0, slope = 0, time = 0 }) {
  const g = gaitAt(speed), stride = strideAt(speed) / SIZE, turn = phase * Math.PI * 2, moving = amount * (1 - air);
  const up = smooth(rear), rise = clamp(vy / 6, -1, 1);
  const bounce = g.trot * 0.035 * Math.cos(turn * 2) + g.gallop * 0.07 * Math.sin(turn - 0.6);
  const pose = {
    y: -0.05 * moving * (1 - g.gallop) - 0.1 * g.gallop * moving + bounce * moving + 0.006 * Math.sin(time * 1.7) * (1 - amount), z: 0,
    pitch: -slope * (1 - up) + g.gallop * 0.085 * Math.cos(turn - 0.4) * moving - up * 0.82 - air * rise * 0.3,
    neck: 0, head: 0, tail: [0, 0], legs: [], down: [],
  };
  // Up on the hind legs: the body turns about the hips, which sink a little and come forward over the feet
  if (up) { const h = LEGS[0].joints[0], c = Math.cos(pose.pitch), s = Math.sin(pose.pitch); pose.y += up * (h[1] - 0.12 - (h[1] * c - h[0] * s)); pose.z += up * (h[0] - 0.1 - (h[1] * s + h[0] * c)); }
  pose.neck = g.gallop * moving * (0.24 - 0.12 * Math.cos(turn - 0.4)) + 0.05 * g.trot * moving + up * 0.2 + air * 0.2 + 0.015 * Math.sin(time * 0.9) * (1 - amount);
  pose.head = -pose.neck * 0.5 - up * 0.1 + 0.03 * Math.sin(time * 0.6) * (1 - amount);
  const flow = moving * clamp(Math.abs(speed) / 14, 0, 1) + air * 0.5;
  pose.tail = [flow * 0.75 + up * 0.2 + flow * 0.1 * Math.sin(turn), flow * 0.45 + 0.1 * Math.sin(turn - 1.2) * moving];

  const cos = Math.cos(pose.pitch), sin = Math.sin(pose.pitch);
  LEGS.forEach((leg, i) => {
    const [nz, ny] = leg.hind ? NEUTRAL.hind : NEUTRAL.fore, hip = leg.joints[0];
    const p = wrap(phase - g.land[i]), reachOut = (g.down * stride) / 2, swing = clamp((p - g.down) / (1 - g.down), 0, 1), onGround = p < g.down;
    // Where the fetlock is over the ground: sliding back while down, then folded up and forward
    let z = nz + amount * Math.sign(speed || 1) * (onGround ? reachOut * (1 - (2 * p) / g.down) : -reachOut * Math.cos(swing * Math.PI));
    let y = ny + amount * (onGround ? 0 : g.lift * Math.sin(swing * Math.PI) ** 1.2);
    let bent = onGround ? 0 : amount * Math.sin(swing * Math.PI);
    y += Math.tan(slope) * z; // feet on the slope, not under it
    // From over the ground to beside the body, which may be pitched, raised, or both
    const dz = z - pose.z, dy = y - pose.y;
    let bz = dz * cos - dy * sin, by = dy * cos + dz * sin;
    // In the air: forelegs tucked under the chest, hind legs pushed out behind and then gathered to land
    const jz = leg.hind ? mix(-0.75, -1.65, (rise + 1) / 2) : mix(1.1, 0.95, (rise + 1) / 2), jy = leg.hind ? mix(0.5, 0.62, (rise + 1) / 2) : mix(0.42, 0.85, (rise + 1) / 2);
    bz = mix(bz, jz, air); by = mix(by, jy, air); bent = mix(bent, leg.hind ? 0.5 : 0.85, air);
    if (!leg.hind && up) { // pawing at the sky
      const paw = Math.sin(time * 9 + (leg.side > 0 ? 0 : 2.2));
      bz = mix(bz, 1.12 + 0.12 * paw, up); by = mix(by, 0.98 + 0.13 * paw, up); bent = mix(bent, 0.9, up);
    }
    const [upper, lower] = reach(leg, hip, [bz, by]);
    const hoof = mix(-0.28 - pose.pitch, lower + 0.75, clamp(bent, 0, 1)); // flat on the ground, folded back in the air
    pose.legs.push([upper, lower, hoof]);
    pose.down.push(onGround && air < 0.5 && up < 0.3);
  });
  return pose;
}
