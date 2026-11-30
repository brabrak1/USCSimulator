// A simple stylized person built from boxes and a sphere, about 1.75 m tall.
// Faces +z. Call update() every frame to animate the arms and legs.
import * as THREE from 'three';
import { CARDINAL, GOLD, WALK_SPEED, RUN_SPEED } from './config.js';

const LEG_LENGTH = 0.85;
const TORSO_HEIGHT = 0.55;
const ARM_LENGTH = 0.6;
const HEAD_RADIUS = 0.15;

// A limb hangs from a pivot at its top (hip or shoulder) so it can swing
function makeLimb(width, length, material, x, y) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, length, width), material);
  mesh.position.y = -length / 2;
  pivot.add(mesh);
  return pivot;
}

export function createCharacter() {
  const cardinal = new THREE.MeshStandardMaterial({ color: CARDINAL });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD });
  const group = new THREE.Group();
  group.name = 'character';

  const shoulderY = LEG_LENGTH + TORSO_HEIGHT;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, TORSO_HEIGHT, 0.24), cardinal);
  torso.position.y = LEG_LENGTH + TORSO_HEIGHT / 2;

  const head = new THREE.Mesh(new THREE.SphereGeometry(HEAD_RADIUS, 16, 12), gold);
  head.position.y = shoulderY + 0.05 + HEAD_RADIUS; // top of head = 1.75 m

  const leftLeg = makeLimb(0.17, LEG_LENGTH, gold, -0.12, LEG_LENGTH);
  const rightLeg = makeLimb(0.17, LEG_LENGTH, gold, 0.12, LEG_LENGTH);
  const leftArm = makeLimb(0.12, ARM_LENGTH, cardinal, -0.29, shoulderY);
  const rightArm = makeLimb(0.12, ARM_LENGTH, cardinal, 0.29, shoulderY);

  group.add(torso, head, leftLeg, rightLeg, leftArm, rightArm);

  let phase = 0; // where we are in the walk cycle
  let swing = 0; // how far the limbs swing right now (0 = standing still)

  // speed is in meters per second; 0 means idle
  function update(dt, speed) {
    const moving = speed > 0.01;
    const runAmount = THREE.MathUtils.clamp((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED), 0, 1);
    const targetSwing = moving ? THREE.MathUtils.lerp(0.5, 0.95, runAmount) : 0;
    swing += (targetSwing - swing) * Math.min(1, dt * 10);
    if (moving) phase += dt * THREE.MathUtils.lerp(6, 11, runAmount); // faster when running
    else if (swing < 0.01) phase = 0;

    const angle = Math.sin(phase) * swing;
    leftLeg.rotation.x = angle;
    rightLeg.rotation.x = -angle;
    leftArm.rotation.x = -angle; // arms swing opposite to legs
    rightArm.rotation.x = angle;
  }

  return { group, update };
}
