// The band itself: twenty-three students in the Trojan Marching Band's uniform
// (character/recipes-uniforms.js) with an instrument each, in four ranks on Hahn
// Plaza with one gap in the front rank. They are ordinary student figures
// (character/) dressed alike and posed here; made a few parts at a time as the
// player comes near, and not drawn from far away.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCharacterSteps } from '../character/character.js';
import { resolveAppearance } from '../character/appearance.js';
import { studentLook } from '../npc/roster.js';
import { BAND_UNIFORM } from '../character/recipes-uniforms.js';
import { jointsOf, HIP } from './joints.js';

export const BAND = { x: 30, z: 24, files: 6, ranks: 4, across: 1.75, deep: 2 }; // the middle of the block; it faces north (-z)
const FACING = Math.PI;
const GAP = 2; // the file of the front rank left open for the player
const place = (rank, file) => ({ x: BAND.x + (file - (BAND.files - 1) / 2) * BAND.across, z: BAND.z + (rank - (BAND.ranks - 1) / 2) * BAND.deep });
export const SLOT = { ...place(0, GAP), facing: FACING };
const BUILD_FROM = 170, SEEN_FROM = 140, POSED_FROM = 60; // meters

// ---------- instruments and headgear: small shapes with a color each, merged into one ----------
export const at = (geometry, color, [x, y, z], [rx = 0, ry = 0, rz = 0] = []) => {
  const g = (geometry.index ? geometry.toNonIndexed() : geometry);
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  const c = new THREE.Color(color), colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
};
export const tube = (r0, r1, h, n = 10, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const BRASS = '#D9A62E', SILVER = '#D5D8DC', RED = '#990000', CREAM = '#F4EFE2', FORWARD = [Math.PI / 2, 0, 0];
// Each is drawn with the mouthpiece (or the drum's top) at 0, 0, 0 and the player behind it (-z)
const SHAPES = {
  trumpet: () => [at(tube(0.009, 0.009, 0.5), BRASS, [0, 0, 0.25], FORWARD), at(tube(0.075, 0.012, 0.15, 16), BRASS, [0, 0, 0.55], FORWARD),
    at(new THREE.TorusGeometry(0.05, 0.009, 6, 14), BRASS, [0, -0.045, 0.25], [0, Math.PI / 2, 0]), ...[-1, 0, 1].map((i) => at(tube(0.013, 0.013, 0.12), SILVER, [0, -0.03, 0.25 + i * 0.035]))],
  trombone: () => [at(tube(0.008, 0.008, 0.85), BRASS, [0.02, -0.02, 0.42], FORWARD), at(tube(0.008, 0.008, 0.85), BRASS, [0.02, -0.12, 0.42], FORWARD), at(tube(0.01, 0.01, 0.5), BRASS, [-0.07, 0.03, 0.2], FORWARD),
    at(tube(0.1, 0.012, 0.2, 16), BRASS, [-0.07, 0.03, 0.54], FORWARD), at(tube(0.01, 0.01, 0.1), BRASS, [0.02, -0.07, 0.845])],
  sousaphone: () => [at(new THREE.TorusGeometry(0.33, 0.045, 8, 26), BRASS, [0.08, -0.32, -0.1], [0.35, 0.5, 0]), at(tube(0.05, 0.04, 0.6), BRASS, [-0.2, 0.18, -0.22]),
    at(tube(0.31, 0.05, 0.26, 24, true), BRASS, [-0.2, 0.52, -0.06], [1.15, 0, 0]), at(tube(0.27, 0.03, 0.03, 24), '#A87A1E', [-0.2, 0.535, -0.02], [1.15, 0, 0]), at(tube(0.012, 0.012, 0.2), BRASS, [0.02, -0.06, 0.05], [0.9, 0, 0])],
  snare: () => [at(tube(0.19, 0.19, 0.26, 20), RED, [0, -0.13, 0]), at(tube(0.2, 0.2, 0.025, 20), SILVER, [0, -0.01, 0]), at(tube(0.2, 0.2, 0.025, 20), SILVER, [0, -0.25, 0]), at(tube(0.18, 0.18, 0.01, 20), CREAM, [0, 0.006, 0])],
  // In a drummer's hand: along the forearm and out past the fingers
  stick: () => [at(tube(0.007, 0.009, 0.3, 6), '#E9D3A6', [0, -0.44, 0.02], [0.12, 0, 0])],
  mallet: () => [at(tube(0.008, 0.008, 0.22, 6), '#E9D3A6', [0, -0.4, 0.02]), at(new THREE.SphereGeometry(0.036, 10, 8), CREAM, [0, -0.52, 0.02])],
  bass: () => [at(tube(0.36, 0.36, 0.34, 26), RED, [0, 0, 0], [0, 0, Math.PI / 2]), ...[-1, 1].map((s) => at(tube(0.35, 0.35, 0.012, 26), CREAM, [s * 0.175, 0, 0], [0, 0, Math.PI / 2])), ...[-1, 1].map((s) => at(new THREE.TorusGeometry(0.36, 0.018, 6, 26), '#FFCC00', [s * 0.165, 0, 0], [0, Math.PI / 2, 0]))],
};
let material = null;
const shapes = new Map();
function prop(name) {
  material ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide });
  if (!shapes.has(name)) shapes.set(name, mergeGeometries(SHAPES[name]()));
  const mesh = new THREE.Mesh(shapes.get(name), material);
  mesh.name = name;
  return mesh;
}

// How each instrument is held, playing and at ease: [x, y, z, tilt] in the chest's space, then the arms [forward, inward, elbow] left and right
// (worked out so that each hand lies on its valves, slide or sticks)
const HOLD = {
  trumpet: { up: [0, 0.56, 0.135, -0.08], down: [0, 0.2, 0.2, 0.75], arms: [[1.07, -0.55, 1.51], [1.19, -0.46, 1.3]], rest: [[0.27, -0.33, 0.82], [0.54, -0.29, 0.36]] },
  trombone: { up: [0, 0.56, 0.135, -0.05], down: [0, 0.25, 0.2, 0.85], arms: [[0.98, -0.64, 1.55], [1.35, -0.43, 0.83]], rest: [[0.08, -0.43, 1.14], [0.62, -0.33, 0.15]] },
  sousaphone: { up: [0, 0.56, 0.12, 0], down: [0, 0.56, 0.12, 0], arms: [[0.24, -0.32, 2.24], [0.2, -0.95, 1.89]], rest: [[0.24, -0.32, 2.24], [0.2, -0.95, 1.89]] },
  snare: { up: [0, 0.04, 0.34, 0], down: [0, 0.04, 0.34, 0], arms: [[-0.35, -0.54, 2], [-0.35, -0.54, 2]], rest: [[-0.35, -0.43, 1.88], [-0.35, -0.43, 1.88]] },
  bass: { up: [0, 0.2, 0.52, 0], down: [0, 0.2, 0.52, 0], arms: [[0.13, 0.41, 1.74], [0.13, 0.41, 1.74]], rest: [[0, 0.34, 1.62], [0, 0.34, 1.62]] },
};
const RANKS = [ // front to back
  ['trumpet', 'trumpet', null, 'trumpet', 'trumpet', 'trumpet'],
  ['trombone', 'trombone', 'trumpet', 'trumpet', 'trombone', 'trombone'],
  ['snare', 'snare', 'bass', 'bass', 'snare', 'snare'],
  ['sousaphone', 'sousaphone', 'sousaphone', 'sousaphone', 'sousaphone', 'sousaphone'],
];
const mix = (a, b, t) => a + (b - a) * t;

// Holds an instrument up to a figure's face (raised 0..1) and marches on the spot.
// beat: the song's beat (whole numbers on the beat), or null standing still; glance: how far the head is turned (radians)
export function poseMusician(group, held, name, { raised = 0, beat = null, glance = 0, sway = 0 }) {
  const j = jointsOf(group), hold = HOLD[name], drum = name === 'snare' || name === 'bass';
  held.position.set(mix(hold.down[0], hold.up[0], raised), mix(hold.down[1], hold.up[1], raised), mix(hold.down[2], hold.up[2], raised));
  held.rotation.set(mix(hold.down[3], hold.up[3], raised), 0, 0);
  ['L', 'R'].forEach((side, i) => {
    const s = i ? -1 : 1, arm = hold.arms[i].map((v, k) => mix(hold.rest[i][k], v, raised));
    // Drummers hit on the beat, left and right in turn; the trombones' slides go in and out
    const hit = drum && beat !== null ? Math.max(0, Math.cos((beat * 2 + i) * Math.PI)) ** 3 * 0.4 : 0;
    const slide = name === 'trombone' && i && beat !== null ? Math.sin(beat * Math.PI) * 0.3 : 0;
    j[`shoulder${side}`].rotation.set(-(arm[0] + slide), 0, s * arm[1]);
    j[`elbow${side}`].rotation.x = -(arm[2] + hit - slide);
  });
  if (beat !== null) {
    for (const [side, half] of [['L', 0], ['R', 1]]) { // knees up: left on the odd beats, right on the even
      const lift = Math.max(0, Math.sin((beat + half) * Math.PI)) ** 0.8;
      j[`hip${side}`].rotation.x = -lift * 0.85; j[`knee${side}`].rotation.x = lift * 1.2; j[`ankle${side}`].rotation.x = lift * 0.2;
    }
    j.pelvis.position.y = HIP - 0.01 + Math.abs(Math.sin(beat * Math.PI)) * 0.015;
    j.spine.rotation.set(-0.03, Math.sin(beat * Math.PI * 0.5) * 0.12 * raised, sway);
  }
  j.head.rotation.set(0, glance, 0);
}
export const createInstrument = (name) => prop(name);

export function createBandFigures({ scene, lighting }) {
  const members = [], group = new THREE.Group();
  group.name = 'marching band';
  let steps = null, built = false, raised = 0;
  scene.add(group);

  function* build() {
    let n = 0;
    for (let rank = 0; rank < BAND.ranks; rank++) for (let file = 0; file < BAND.files; file++) {
      const name = RANKS[rank][file];
      if (!name) continue;
      const { look } = resolveAppearance(studentLook('trojan-marching-band', ++n + 40));
      const figure = yield* createCharacterSteps({ ...look, ...BAND_UNIFORM }, { merged: true });
      const spot = place(rank, file), held = createInstrument(name), j = jointsOf(figure.group);
      figure.group.position.set(spot.x, 0, spot.z);
      figure.group.rotation.y = FACING;
      j.spine.add(held);
      if (name === 'snare' || name === 'bass') for (const elbow of [j.elbowL, j.elbowR]) elbow.add(createInstrument(name === 'snare' ? 'stick' : 'mallet'));
      lighting?.addShadows(figure.group);
      figure.merged.setShadow('simple');
      group.add(figure.group);
      members.push({ figure, held, name, spot, late: (Math.random() - 0.5) * 0.09, glance: 0 });
      yield;
    }
  }
  const still = { moved: 0, grounded: true, vy: 0 };
  return {
    group,
    // player: { x, z }; beat: the song's beat or null; playing: horns up; upset: 0..1, how much they are looking at the player
    update(dt, player, { beat = null, playing = false, upset = 0 } = {}) {
      const away = Math.hypot(player.x - BAND.x, player.z - BAND.z);
      if (!built && away < BUILD_FROM) {
        steps ??= build();
        const until = performance.now() + 3;
        do built = steps.next().done; while (!built && performance.now() < until);
      }
      group.visible = away < SEEN_FROM;
      if (!group.visible || (away > POSED_FROM && members.every((m) => m.posed))) return;
      raised += ((playing ? 1 : 0) - raised) * Math.min(1, dt * 7);
      for (const m of members) {
        const { x, z } = m.spot, near = Math.hypot(player.x - x, player.z - z) < 4.5;
        const look = near ? Math.atan2(player.x - x, player.z - z) - FACING : 0;
        const wanted = near && upset > 0.4 && !(Math.abs(player.x - x) < 0.3 && Math.abs(player.z - z) < 0.3) ? Math.max(-1.35, Math.min(1.35, Math.atan2(Math.sin(look), Math.cos(look)))) : 0;
        m.glance += (wanted - m.glance) * Math.min(1, dt * 6);
        m.figure.update(dt, still);
        poseMusician(m.figure.group, m.held, m.name, { raised, beat: beat === null ? null : beat + m.late, glance: m.glance });
        m.posed = true;
      }
    },
    // Walking into the band: pushed back out. -> { x, z } or null
    contact(player) {
      if (Math.abs(player.x - BAND.x) > 7 || Math.abs(player.z - BAND.z) > 6 || Math.abs(player.y) > 1.5) return null;
      let x = 0, z = 0;
      for (const { spot } of members) {
        const dx = player.x - spot.x, dz = player.z - spot.z, d = Math.hypot(dx, dz);
        if (d > 0.62 || d < 1e-4) continue;
        x += (dx / d) * (0.62 - d); z += (dz / d) * (0.62 - d);
      }
      return x || z ? { x, z } : null;
    },
    get ready() { return built; }, members,
  };
}
