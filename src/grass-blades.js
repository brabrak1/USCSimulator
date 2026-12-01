// The shared grass shape: one clump of broad, tapered blades that bend over
// toward their tips. Every clump on campus is this one shape, drawn many
// times, each turned, stretched, and tinted differently.
//   * A blade is a strip narrowing to a point, in a few pieces along its
//     length so it can curve.
//   * Blades in a clump differ in height, width, lean, curve, and facing, and
//     stand at uneven spots, so clumps overlap into a carpet instead of
//     reading as identical stars.
//   * Each blade's lighting direction is mostly "up" (like the lawn under
//     it) nudged toward the way the blade faces, so blades catch the light
//     a little differently from each other and from the ground.
import * as THREE from 'three';

// A small repeatable random source: the clump is the same on every visit
function sequence(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

// How wide a blade is along its length (0 = base, 1 = tip): a little
// narrower at the ground, widest a third of the way up, then tapering to a
// point. The simple blade (for the middle distance) has one piece fewer.
const ROWS = [[0, 0.78], [0.32, 1], [0.68, 0.7]]; // [how far up, share of full width]; the tip follows
const SIMPLE_ROWS = [[0, 0.85], [0.42, 1]];

// settings: { blades, radius (m), bladeWidth (m), colors: { base, middle, tip } }
//   keep: draw only the first so-many blades (the simple clump is the first
//         few blades of the detailed one, so the two line up when they swap)
//   simple: fewer pieces per blade;  widen: blades this much wider
// Heights run 0 (ground) to about 1; the shader stretches each clump to its own height.
export function clumpGeometry({ blades, radius, bladeWidth, colors, keep = blades, simple = false, widen = 1 }) {
  const rows = simple ? SIMPLE_ROWS : ROWS;
  const random = sequence(20261201);
  const base = new THREE.Color(colors.base), middle = new THREE.Color(colors.middle), tip = new THREE.Color(colors.tip);
  const positions = [], normals = [], tints = [], heights = [], index = [];
  const shade = new THREE.Color();

  for (let b = 0; b < blades; b++) {
    // Where it stands: scattered unevenly, the first one near the middle
    const spot = random() * Math.PI * 2, out = b === 0 ? 0.15 * radius : radius * Math.sqrt(0.08 + 0.92 * random());
    const bx = Math.cos(spot) * out, bz = Math.sin(spot) * out;
    // Which way it bends: mostly outward from the clump, with a wide spread
    const bend = spot + (random() - 0.5) * 2.2;
    const lean = 0.12 + random() * 0.3; // how far the tip ends up from above its base, as a share of height
    const tall = b === 0 ? 1 : 0.62 + random() * 0.38;
    const wide = bladeWidth * (0.8 + random() * 0.45) * widen;
    // The flat of the blade faces roughly along the bend, turned a little
    const face = bend + (random() - 0.5) * 0.9;
    const wx = -Math.sin(face), wz = Math.cos(face); // across the blade
    const tone = 0.93 + random() * 0.14; // slight difference between blades
    if (b >= keep) continue; // the random numbers above are still drawn, so every blade matches its detailed twin
    const first = positions.length / 3;

    const along = (t) => { // center line: straight up at the base, curving over toward the tip
      const reach = lean * tall * t * t;
      return [bx + Math.cos(bend) * reach, tall * (t - 0.16 * lean * t * t), bz + Math.sin(bend) * reach];
    };
    const push = (p, t) => {
      positions.push(p[0], p[1], p[2]);
      // Lighting direction: up, tipped toward the bend more as the blade curves over
      const tilt = 0.25 + 0.45 * t;
      const n = new THREE.Vector3(Math.cos(bend) * tilt, 1, Math.sin(bend) * tilt).normalize();
      normals.push(n.x, n.y, n.z);
      // Darker at the base (as if shaded by its neighbours), lighter toward the tip
      if (t < 0.5) shade.copy(base).lerp(middle, t / 0.5); else shade.copy(middle).lerp(tip, (t - 0.5) / 0.5);
      tints.push(shade.r * tone, shade.g * tone, shade.b * tone);
      heights.push(t);
    };
    for (const [t, share] of rows) {
      const c = along(t), half = (wide * share) / 2;
      push([c[0] - wx * half, c[1], c[2] - wz * half], t);
      push([c[0] + wx * half, c[1], c[2] + wz * half], t);
    }
    push(along(1), 1);
    for (let r = 0; r < rows.length - 1; r++) {
      const a = first + r * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const last = first + (rows.length - 1) * 2;
    index.push(last, last + 1, last + 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  geometry.setAttribute('aUp', new THREE.Float32BufferAttribute(heights, 1)); // 0 at the ground, 1 at the tip
  geometry.setIndex(index);
  geometry.userData.triangles = index.length / 3;
  return geometry;
}
