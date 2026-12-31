// The Coliseum's spectators: about 37,000 people in the stands, drawn as the
// same kind of figure as everyone else on campus (character/). How much of a
// figure is drawn depends on how far it is from the viewer:
//
//   beside you (nearest 40, within 10 m)   whole characters: the real recipes for clothes, hair and
//                                          faces (eight outfits, each in any colors), made as needed
//   close (within 20 m)                    a simpler figure with the same outline and shapes
//   the rest of the bowl                   plain blocks, in 24 parts of the stands, so what is behind the
//                                          viewer is not drawn; plainer still in parts over 70 m away
//
// Nobody is posed here. Every corner knows which joint it belongs to, and the
// graphics card works out each person's pose from the time and a few numbers
// of their own: sitting, clapping, jumping up to cheer, or standing; and for
// all of them breathing, looking about, and (close by) blinking.
import * as THREE from 'three';
import { createCharacter } from './character/character.js';
import { LIDS } from './character/face.js';
import { TOPS } from './character/recipes-clothes.js';
import { BODY, piece, loft, shell, bar, roundBox, ball, toonShader } from './character/parts.js';
import { lettering } from './character/recipes-football.js';
import { patchShader } from './shader-patch.js';

const RANGE = { full: 10, close: 20, plain: 70 }; // meters
const FULL_COUNT = 40; // whole characters at once, at most
const CLOSE_COUNT = 1600; // room for simpler figures (about 1,300 are in range in the middle of the stands)
const BLOCKS = 24;
const STEP = 0.75; // meters the viewer moves before the levels are worked out again

// Joint heights of the standing figure (meters), from the common skeleton
const KNEE = BODY.ankle + BODY.shin, HIP = KNEE + BODY.thigh, WAIST = HIP + BODY.spine, SHOULDER = WAIST + BODY.shoulder - 0.01, ELBOW = SHOULDER - BODY.upperArm, NECK = WAIST + BODY.neck, HEAD = NECK + BODY.headCenter, LID = HEAD + LIDS.y;

// Which joint moves a corner, and whose color it has (`own`: the color is its own)
const J = { hips: 0, chest: 1, head: 2, lids: 3, armL: 4, armR: 5, foreL: 6, foreR: 7, thigh: 8, shin: 9, seat: 10 };
const ROLE = { own: -1, skin: 0, hair: 1, top: 2, pants: 3, second: 4, sleeve: 5, leg: 6, crown: 7 }; // sleeve: top or skin; leg: trousers or skin; crown: hat or hair
const ONLY = { always: 0, longHair: 1, hat: 2 }; // parts some people do not have
// What a person is doing
export const DOING = { sitting: 0, clapping: 1, cheering: 2, standing: 3, empty: 4 };

// The outfits beside you. long: sleeves to the wrist; shorts; hair: long hair; hat
const OUTFITS = [
  { look: { topShape: 'tee', hairstyle: 'short-swept', bottomShape: 'jeans' }, letters: true },
  { look: { topShape: 'hoodie', hairstyle: 'buzz', bottomShape: 'jeans', headwear: 'cap' }, long: true, hat: true, letters: true },
  { look: { topShape: 'tee', hairstyle: 'ponytail', bottomShape: 'shorts', shoulders: 0.94 }, shorts: true, hair: true, letters: true },
  { look: { topShape: 'long-sleeve-tee', hairstyle: 'long-straight', bottomShape: 'jeans', shoulders: 0.93 }, long: true, hair: true, letters: true },
  { look: { topShape: 'polo', hairstyle: 'short-curly', bottomShape: 'shorts' }, shorts: true },
  { look: { topShape: 'crewneck', hairstyle: 'medium-wavy', bottomShape: 'trousers', shoulders: 0.95 }, long: true, hair: true, letters: true },
  { look: { topShape: 'oversized-tee', hairstyle: 'curly-volume', bottomShape: 'joggers' }, letters: true },
  { look: { topShape: 'jacket', hairstyle: 'short-swept', bottomShape: 'shorts', headwear: 'bucket-hat', accessory: 'glasses' }, long: true, shorts: true, hat: true },
];
export const OUTFIT_COUNT = OUTFITS.length;

// ---------- shapes ----------
// Collects corners: position, normal, color (or a shade, for a role) and [role, joint, only]
function collector() {
  const position = [], normal = [], color = [], part = [], index = [];
  return {
    corners(p, n, faces, role, joint, only, tint) {
      const first = position.length / 3;
      for (let i = 0; i < p.length; i++) { position.push(p[i]); normal.push(n ? n[i] : i % 3 === 1 ? -1 : 0); }
      for (let i = 0; i < p.length; i += 3) { color.push(...tint); part.push(role, joint, only); }
      for (const f of faces) index.push(first + f);
    },
    // A piece from character/parts.js, and its ink outline. dy: its joint's height
    piece(made, role, joint, { dy = 0, dx = 0, only = ONLY.always, amount = 1 } = {}) {
      const at = (list) => Array.from(list, (v, i) => v + (i % 3 === 1 ? dy : i % 3 === 0 ? dx : 0));
      this.corners(at(made.position), made.normal, made.faces, role, joint, only, role === ROLE.own ? made.color.toArray() : [amount, amount, amount]);
      if (made.outlineFaces.length) this.corners(at(made.outline), null, made.outlineFaces, ROLE.own, joint, only, INK);
    },
    // A plain block, narrower or wider at the top. sides: how many (3 or 4); lid: a top face. Its faces share
    // corners (the flat bands of light keep it from looking soft): half the work for the graphics card
    block(y0, w0, d0, y1, w1, d1, role, joint, { x = 0, z = 0, sides = 4, lid = true } = {}) {
      const p = [], n = [], faces = [], k = sides === 4 ? Math.SQRT2 : 1;
      for (const [y, w, d, rise] of [[y0, w0, d0, 0], [y1, w1, d1, lid ? 0.55 : 0.1]]) for (let i = 0; i < sides; i++) {
        const a = ((i + 0.5) / sides) * Math.PI * 2, l = Math.hypot(1, rise);
        p.push(x + Math.sin(a) * w * k, y, z + Math.cos(a) * d * k); n.push(Math.sin(a) / l, rise / l, Math.cos(a) / l);
      }
      for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; faces.push(i, j, sides + j, i, sides + j, sides + i); }
      if (lid) for (let i = 1; i < sides - 1; i++) faces.push(sides, sides + i, sides + i + 1);
      this.corners(p, n, faces, role, joint, ONLY.always, [1, 1, 1]);
    },
    finish() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
      g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3));
      g.setIndex(index);
      return g;
    },
  };
}
const INK = new THREE.Color('#120B0C').toArray();
const SEAT = '#7d0a14';

// The seat behind each person: bolted to the step, its front edge under the knees. The feet are at z = 0
const seatPieces = (c, plain = false) => {
  const slab = (w, h, d) => (plain ? bar(w, h, d) : roundBox(w, h, d, 0.015));
  c.piece(piece(slab(0.46, 0.05, 0.4), SEAT, [0, 0.415, -0.4], { ink: !plain }), ROLE.own, J.seat);
  c.piece(piece(slab(0.46, 0.36, 0.045), SEAT, [0, 0.62, -0.62], { rotate: [-0.12, 0, 0], ink: !plain }), ROLE.own, J.seat);
  c.piece(piece(bar(0.06, 0.4, 0.2), '#4b4a4c', [0, 0.2, -0.46], { ink: false }), ROLE.own, J.seat);
};

// A whole character, from the ordinary recipes. It is built in marker colors (pure red for skin, blue for hair...):
// what comes out in a marker's color takes each person's own, keeping the recipe's lighter and darker shades.
const MARK = { skin: '#AA0000', hair: '#0000AA', top: '#00AA00', pants: '#AAAA00', second: '#AA00AA' };
const MARK_LEVEL = new THREE.Color('#AA0000').r;
const roleOf = (r, g, b) => (r && !g && !b ? ROLE.skin : b && !r && !g ? ROLE.hair : g && !r && !b ? ROLE.top : r && b && !g ? ROLE.second : r && g && !b && Math.abs(r - g) < 0.002 ? ROLE.pants : ROLE.own);
const BONES = { pelvis: J.hips, spine: J.chest, ribs: J.chest, head: J.head, lids: J.lids, shoulderL: J.armL, shoulderR: J.armR, elbowL: J.foreL, elbowR: J.foreR, hipL: J.thigh, hipR: J.thigh, kneeL: J.shin, kneeR: J.shin, ankleL: J.shin, ankleR: J.shin };
function wholeFigure(outfit) {
  const second = MARK.second, figure = createCharacter({
    ...outfit.look, skin: MARK.skin, hair: MARK.hair, top: MARK.top, pants: MARK.pants, topSecond: second, headwearColor: second,
    shoes: '#E9E6DF', soles: '#B9B2A4', shoeAccent: second, lettering: null, backpack: null,
  }, { merged: true });
  const { body } = figure.merged, g = body.geometry, bones = body.skeleton.bones, c = collector();
  const n = g.attributes.position.count, tint = g.attributes.color, joint = g.attributes.skinIndex;
  const colors = new Float32Array(n * 3), part = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const rgb = [tint.getX(i), tint.getY(i), tint.getZ(i)], role = roleOf(...rgb);
    (role === ROLE.own ? rgb : [Math.max(...rgb) / MARK_LEVEL, 0, 0]).forEach((v, k) => { colors[i * 3 + k] = v; });
    part[i * 3] = role; part[i * 3 + 1] = BONES[bones[joint.getX(i)].name] ?? J.hips;
  }
  const normals = Float32Array.from({ length: n * 3 }, (_, i) => g.attributes.normal.getComponent(Math.floor(i / 3), i % 3));
  seatPieces(c);
  if (outfit.letters) { // USC across the chest, sewn on
    const skin = TOPS[outfit.look.topShape]({ main: MARK.top, second, trim: MARK.top }).skin;
    for (const p of lettering('USC', skin, { y: 0.27, tall: 0.075, wide: 0.05, gap: 0.016, out: 0.003 }, second)) c.piece(p, ROLE.second, J.chest, { dy: WAIST });
  }
  const extra = c.finish(), whole = new THREE.BufferGeometry(), join = (a, b) => { const out = new Float32Array(a.length + b.length); out.set(a); out.set(b, a.length); return out; };
  whole.setAttribute('position', new THREE.BufferAttribute(join(g.attributes.position.array, extra.attributes.position.array), 3));
  whole.setAttribute('normal', new THREE.BufferAttribute(join(normals, extra.attributes.normal.array), 3));
  whole.setAttribute('color', new THREE.BufferAttribute(join(colors, extra.attributes.color.array), 3));
  whole.setAttribute('aPart', new THREE.BufferAttribute(join(part, extra.attributes.aPart.array), 3));
  whole.setIndex([...g.index.array, ...Array.from(extra.index.array, (i) => i + n)]);
  figure.dispose(); extra.dispose();
  return whole;
}

// The simpler figure: the same shapes with fewer sides, outlined
function closeFigure() {
  const c = collector(), W = '#ffffff', few = { seg: 8, sub: 1 };
  c.piece(piece(loft([[-0.09, 0.172, 0.13, 0.002, 2.4], [0.03, 0.162, 0.117, 0, 2.3], [0.29, 0.204, 0.13, -0.003, 2.6], [0.37, 0.19, 0.112, -0.007, 2.4], [0.45, 0.07, 0.07, -0.003, 2]], { seg: 10, sub: 1 }), W), ROLE.top, J.chest, { dy: WAIST });
  c.piece(piece(roundBox(0.17, 0.05, 0.02, 0.005), W, [0, 0.265, 0.127], { ink: false }), ROLE.second, J.chest, { dy: WAIST }); // the lettering, as a bar
  c.piece(piece(loft([[0, 0.054], [0.12, 0.048]], { seg: 6, sub: 1 }), W, [0, 0.42, 0], { ink: false }), ROLE.skin, J.chest, { dy: WAIST, amount: 0.9 });
  c.piece(piece(loft([[-0.12, 0.12, 0.1], [-0.05, 0.16, 0.12], [0.08, 0.13, 0.095]], few), W), ROLE.pants, J.hips, { dy: HIP });
  c.piece(piece(loft([[-0.13, 0.042, 0.046, 0.044], [-0.07, 0.095, 0.1, 0.016], [0.03, 0.12, 0.128, 0.002], [0.12, 0.106, 0.114, -0.004], [0.175, 0.04, 0.045, -0.008]], { seg: 10, sub: 1 }), W), ROLE.skin, J.head, { dy: HEAD });
  for (const s of [-1, 1]) {
    c.piece(piece(ball(0.024, 5), '#FFFFFF', [s * 0.046, 0.014, 0.116], { scale: [1, 1.1, 0.4], ink: false }), ROLE.own, J.head, { dy: HEAD });
    c.piece(piece(ball(0.0195, 5), '#2b1a14', [s * 0.045, 0.012, 0.121], { scale: [1, 1.1, 0.4], ink: false }), ROLE.own, J.head, { dy: HEAD });
    c.piece(piece(bar(0.05, 0.013, 0.012), W, [s * 0.048, 0.062, 0.12], { rotate: [0, s * 0.36, s * -0.1], ink: false }), ROLE.hair, J.head, { dy: HEAD }); // eyebrow
  }
  c.piece(piece(shell([[-0.05, 0.12, 0.124, -0.012], [0.1, 0.13, 0.138, -0.006]], 1.12, Math.PI * 2 - 1.12, 0.02, { seg: 7, sub: 1 }), W), ROLE.hair, J.head, { dy: HEAD });
  c.piece(piece(loft([[0.083, 0.138, 0.148], [0.15, 0.122, 0.132], [0.205, 0.04, 0.04]], { seg: 9, sub: 1 }), W), ROLE.crown, J.head, { dy: HEAD });
  c.piece(piece(roundBox(0.17, 0.014, 0.12, 0.004), W, [0, 0.088, 0.18], { rotate: [0.2, 0, 0] }), ROLE.crown, J.head, { dy: HEAD, only: ONLY.hat, amount: 0.8 });
  c.piece(piece(loft([[-0.3, 0.1, 0.04], [-0.1, 0.13, 0.07], [0.04, 0.12, 0.06]], few), W, [0, 0, -0.085]), ROLE.hair, J.head, { dy: HEAD, only: ONLY.longHair });
  for (const [s, arm, fore] of [[1, J.armL, J.foreL], [-1, J.armR, J.foreR]]) {
    const dx = s * BODY.shoulderHalf;
    c.piece(piece(loft([[-0.29, 0.055], [-0.1, 0.07], [0.01, 0.03]], { seg: 6, sub: 1 }), W, [0, 0, 0], { inkY: [-0.25, 1] }), ROLE.top, arm, { dy: SHOULDER, dx });
    c.piece(piece(loft([[-0.24, 0.04], [-0.08, 0.052], [0.03, 0.045]], { seg: 6, sub: 1 }), W, [0, 0, 0], { inkY: [-1, -0.03] }), ROLE.sleeve, fore, { dy: ELBOW, dx });
    c.piece(piece(loft([[-0.35, 0.02, 0.03], [-0.28, 0.028, 0.044], [-0.22, 0.024, 0.032]], { seg: 5, sub: 1 }), W), ROLE.skin, fore, { dy: ELBOW, dx });
    const lx = s * BODY.hipHalf;
    c.piece(piece(loft([[-0.45, 0.068], [-0.15, 0.09, 0.095], [0, 0.06]], { seg: 6, sub: 1 }), W, [0, 0, 0], { inkY: [-0.4, 0.02] }), ROLE.pants, J.thigh, { dy: HIP, dx: lx });
    c.piece(piece(loft([[-0.38, 0.062], [-0.12, 0.072], [0.045, 0.05]], { seg: 6, sub: 1 }), W, [0, 0, 0], { inkY: [-1, -0.04] }), ROLE.leg, J.shin, { dy: KNEE, dx: lx });
    c.piece(piece(bar(0.1, 0.085, 0.27), '#E9E6DF', [lx, 0.043, 0.05], { ink: false }), ROLE.own, J.shin);
  }
  seatPieces(c, true);
  return c.finish();
}

// Across the bowl: plain blocks in the right places
function farFigure() {
  const c = collector();
  c.block(HIP - 0.03, 0.155, 0.11, WAIST + 0.4, 0.21, 0.115, ROLE.top, J.chest);
  c.block(HEAD - 0.13, 0.075, 0.09, HEAD + 0.09, 0.112, 0.12, ROLE.skin, J.head, { lid: false });
  c.block(HEAD + 0.05, 0.125, 0.13, HEAD + 0.19, 0.08, 0.085, ROLE.crown, J.head, { z: -0.012 });
  c.block(KNEE, 0.165, 0.07, HIP, 0.165, 0.09, ROLE.pants, J.thigh, { lid: false });
  c.block(0.0, 0.14, 0.075, KNEE, 0.155, 0.07, ROLE.leg, J.shin);
  for (const [s, arm, fore] of [[1, J.armL, J.foreL], [-1, J.armR, J.foreR]]) {
    const x = s * BODY.shoulderHalf;
    c.block(ELBOW, 0.06, 0.06, SHOULDER, 0.075, 0.075, ROLE.top, arm, { x, sides: 3, lid: false });
    c.block(ELBOW - 0.34, 0.05, 0.05, ELBOW, 0.06, 0.06, ROLE.sleeve, fore, { x, sides: 3, lid: false });
  }
  const seat = new THREE.Color(SEAT).toArray(), back = [-0.23, 0.42, -0.6, 0.23, 0.42, -0.6, 0.23, 0.8, -0.66, -0.23, 0.8, -0.66]; // the seat's back, from both sides
  c.corners(back, back.map((_, i) => (i % 3 === 2 ? 1 : 0)), [0, 1, 2, 0, 2, 3], ROLE.own, J.seat, 0, seat);
  c.corners(back, back.map((_, i) => (i % 3 === 2 ? -1 : 0)), [0, 2, 1, 0, 3, 2], ROLE.own, J.seat, 0, seat);
  return c.finish();
}

// The far side of the bowl, a few dots tall: body, head, hair, legs, and arms to wave
function plainFigure() {
  const c = collector();
  c.block(HIP - 0.03, 0.16, 0.11, WAIST + 0.41, 0.2, 0.115, ROLE.top, J.chest, { lid: false });
  c.block(HEAD - 0.14, 0.09, 0.1, HEAD + 0.07, 0.112, 0.12, ROLE.skin, J.head, { sides: 3, lid: false });
  c.block(HEAD + 0.03, 0.125, 0.13, HEAD + 0.18, 0.09, 0.095, ROLE.crown, J.head, { z: -0.012 });
  c.block(0.0, 0.15, 0.075, KNEE + 0.06, 0.16, 0.08, ROLE.leg, J.shin, { sides: 3, lid: false });
  c.block(KNEE, 0.18, 0.08, HIP, 0.18, 0.1, ROLE.pants, J.thigh, { sides: 3, lid: false });
  for (const [s, arm] of [[1, J.armL], [-1, J.armR]]) c.block(ELBOW - 0.3, 0.055, 0.055, SHOULDER, 0.075, 0.075, ROLE.sleeve, arm, { x: s * BODY.shoulderHalf, sides: 3, lid: false });
  return c.finish();
}

// ---------- the poses, on the graphics card ----------
// iAct: (their own number 0..1, what they are doing, what they wear in bits, 1 = hidden near the viewer)
const f = (v) => v.toFixed(4);
const POSE = `
  attribute vec3 aPart; attribute vec4 iAct;
  attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iTop; attribute vec3 iPants; attribute vec3 iSecond;
  uniform float uTime; uniform vec4 uNear;
  mat3 aboutX( float a ) { float c = cos( a ), s = sin( a ); return mat3( 1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c ); }
  mat3 aboutY( float a ) { float c = cos( a ), s = sin( a ); return mat3( c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c ); }
  mat3 aboutZ( float a ) { float c = cos( a ), s = sin( a ); return mat3( c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0 ); }
  bool wears( float bit ) { return mod( floor( iAct.z / bit ), 2.0 ) > 0.5; }
  void turn( inout vec3 p, inout vec3 n, vec3 pivot, mat3 m ) { p = pivot + m * ( p - pivot ); n = m * n; }
  void fanPose( inout vec3 p, inout vec3 n ) {
    float joint = aPart.y, own = iAct.x, ph = own * 6.2832, doing = iAct.y;
    if ( joint > 9.5 ) return; // the seat
    bool gone = doing > 3.5 || ( aPart.z > 1.5 && ! wears( 8.0 ) ) || ( aPart.z > 0.5 && aPart.z < 1.5 && ! wears( 4.0 ) );
    if ( gone ) { p = vec3( 0.0, 0.3, -0.45 ); return; }
    // Bursts of clapping and cheering, each person's at their own times
    float mood = sin( uTime * ( 0.23 + 0.17 * own ) + ph * 5.0 );
    float burst = smoothstep( 0.15, 0.32, mood );
    float up = doing > 2.5 ? 1.0 : doing > 1.5 ? burst : 0.0;
    float cheer = doing > 1.5 && doing < 2.5 ? burst : 0.0;
    float clap = doing > 2.5 || ( doing > 0.5 && doing < 1.5 ) ? burst : 0.0;
    if ( joint > 8.5 ) return; // the shins: feet stay where they are
    // Rising from the seat: the hips swing up and forward over the knees
    float bend = 1.5 * ( 1.0 - up );
    vec3 hip = vec3( 0.0, ${f(HIP)}, 0.0 ), seated = vec3( 0.0, ${f(KNEE)} + ${f(BODY.thigh)} * cos( bend ), -${f(BODY.thigh)} * sin( bend ) );
    if ( joint > 7.5 ) { turn( p, n, hip, aboutX( - bend ) ); p += seated - hip; return; }
    if ( joint > 0.5 ) {
      float breath = 0.0;
      #ifdef LIVELY
      breath = 0.5 + 0.5 * sin( uTime * ( 1.45 + 0.5 * own ) + ph * 9.0 );
      #endif
      if ( joint < 1.5 ) { p.x *= 1.0 + 0.018 * breath; p.z *= 1.0 + 0.045 * breath; }
      else if ( joint < 3.5 ) {
        #ifdef LIVELY
        if ( joint > 2.5 ) { // eyelids: folded away, down for a sixth of a second every few seconds
          float t = mod( uTime + ph * 5.0, 3.0 + 3.0 * own ), shut = 1.0 - smoothstep( 0.02, 0.085, abs( t - 0.09 ) );
          p = shut < 0.03 ? vec3( 0.0, ${f(LID)}, 0.0 ) : vec3( p.x, ${f(LID)} + ( p.y - ${f(LID)} ) * shut, p.z );
        }
        vec3 neck = vec3( 0.0, ${f(NECK)}, 0.0 );
        turn( p, n, neck, aboutY( 0.45 * sin( uTime * 0.31 + ph * 3.0 ) * sin( uTime * 0.13 + ph ) ) * aboutX( 0.1 - 0.22 * cheer ) );
        #endif
      } else {
        float side = joint < 4.5 || ( joint > 5.5 && joint < 6.5 ) ? 1.0 : -1.0;
        float beat = max( 0.0, sin( uTime * ( 11.0 + 3.0 * own ) + ph ) ), wave = sin( uTime * ( 5.0 + 2.0 * own ) + ph + side );
        float arm = mix( mix( -0.42, -0.04, up ), -0.78, clap ), fore = mix( mix( -0.78, -0.18, up ), -1.2, clap ), out_ = 0.07;
        arm = mix( arm, -2.7 + 0.16 * wave, cheer ); fore = mix( fore, -0.3 + 0.2 * wave, cheer ); out_ = mix( out_, -0.3, cheer );
        float inward = mix( mix( 0.12, 0.0, up ), 0.74 - 0.34 * beat, clap ) * ( 1.0 - cheer );
        vec3 shoulder = vec3( side * ${f(BODY.shoulderHalf)}, ${f(SHOULDER)}, 0.0 ), elbow = vec3( side * ${f(BODY.shoulderHalf)}, ${f(ELBOW)}, 0.0 );
        if ( joint > 5.5 ) turn( p, n, elbow, aboutY( - side * inward ) * aboutX( fore ) );
        turn( p, n, shoulder, aboutZ( side * out_ ) * aboutX( arm ) );
      }
      turn( p, n, vec3( 0.0, ${f(WAIST)}, 0.0 ), aboutX( mix( -0.05, 0.02, up ) + 0.012 * breath + 0.05 * clap ) );
    }
    p += seated - hip;
  }
  vec3 fanColor( vec3 own ) {
    float r = aPart.x;
    if ( r < -0.5 ) return own;
    vec3 c = r < 0.5 ? iSkin : r < 1.5 ? iHair : r < 2.5 ? iTop : r < 3.5 ? iPants : r < 4.5 ? iSecond : r < 5.5 ? ( wears( 1.0 ) ? iTop : iSkin ) : r < 6.5 ? ( wears( 2.0 ) ? iSkin : iPants ) : ( wears( 8.0 ) ? iSecond : iHair );
    return c * c * own.r; // sent as square roots, which keeps dark colors exact in a byte
  }`;

const TINTS = ['iSkin', 'iHair', 'iTop', 'iPants', 'iSecond'];

// people: [{ x, y, z (their feet), angle, scale, own (0..1), doing, outfit, tint: Uint8Array(15), block }]
export function createFans({ group, people, prepare }) {
  const uniforms = { uTime: { value: 0 }, uNear: { value: new THREE.Vector4(0, 0, 0, 0) } }; // uNear: the viewer, and how far the closer figures reach
  // lively: people near enough to see them breathe, blink and look about; plain: the rest, without that work
  const lively = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), plain = lively.clone();
  lively.defines = { ...lively.defines, LIVELY: 1 };
  const bits = OUTFITS.map((o) => (o.long ? 1 : 0) + (o.shorts ? 2 : 0) + (o.hair ? 4 : 0) + (o.hat ? 8 : 0));
  const object = new THREE.Object3D();
  const matrices = new Float32Array(people.length * 16);
  people.forEach((s, i) => { object.position.set(s.x, s.y, s.z); object.rotation.set(0, s.angle, 0); object.scale.setScalar(s.scale); object.updateMatrix(); object.matrix.toArray(matrices, i * 16); });

  // One drawn object with room for `room` people, sharing the figure's shape
  function crowd(name, shape, room, changing, twin = null) {
    const g = new THREE.BufferGeometry();
    for (const [key, attribute] of Object.entries(shape.attributes)) g.setAttribute(key, attribute);
    g.setIndex(shape.index);
    const add = (key, array, size, bytes) => { const a = new THREE.InstancedBufferAttribute(array, size, bytes); if (changing) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(key, a); return a; };
    if (twin) for (const key of ['iAct', ...TINTS]) g.setAttribute(key, twin.geometry.getAttribute(key)); // the same people in another shape
    const act = twin ? null : add('iAct', new Float32Array(room * 4), 4), tints = twin ? null : TINTS.map((key) => add(key, new Uint8Array(room * 3), 3, true));
    const mesh = new THREE.InstancedMesh(g, changing ? lively : plain, room);
    if (twin) mesh.instanceMatrix = twin.instanceMatrix;
    if (changing) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.name = name; mesh.count = 0; mesh.castShadow = false; mesh.receiveShadow = true;
    group.add(mesh);
    return {
      mesh,
      put(i) {
        const n = mesh.count++, s = people[i];
        mesh.instanceMatrix.array.set(matrices.subarray(i * 16, i * 16 + 16), n * 16);
        act.array[n * 4] = s.own; act.array[n * 4 + 1] = s.doing; act.array[n * 4 + 2] = bits[s.outfit]; act.array[n * 4 + 3] = changing ? 0 : 1;
        tints.forEach((a, k) => { for (let j = 0; j < 3; j++) a.array[n * 3 + j] = s.tint[k * 3 + j]; });
      },
      sent() {
        for (const a of [mesh.instanceMatrix, act, ...tints]) {
          if (changing) { a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * a.itemSize); }
          a.needsUpdate = mesh.count > 0;
        }
      },
    };
  }

  const far = farFigure(), counts = new Array(BLOCKS).fill(0);
  for (const s of people) counts[s.block]++;
  const farther = plainFigure();
  const blocks = counts.map((n, i) => crowd(`Spectators, block ${i + 1}`, far, Math.max(1, n), false));
  people.forEach((s, i) => blocks[s.block].put(i));
  for (const b of blocks) {
    b.sent(); b.mesh.computeBoundingSphere();
    b.plain = crowd(`${b.mesh.name}, from afar`, farther, b.mesh.count, false, b.mesh).mesh;
    b.plain.count = b.mesh.count; b.plain.boundingSphere = b.mesh.boundingSphere; b.plain.visible = false;
  }
  const close = crowd('Spectators close by', closeFigure(), CLOSE_COUNT, true);
  close.mesh.frustumCulled = false;
  const full = OUTFITS.map(() => null); // each outfit's whole characters, made one a frame when the viewer is near the stands
  prepare?.(blocks[0].mesh); prepare?.(close.mesh);
  for (const material of [lively, plain]) patchShader(material, 'coliseum-fans-1', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${POSE}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 posed = position;\nfanPose( posed, objectNormal );')
      .replace('#include <begin_vertex>', 'vec3 transformed = posed;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = fanColor( color );')
      .replace('#include <project_vertex>', `#include <project_vertex>
        if ( iAct.w > 0.5 && distance( instanceMatrix[ 3 ].xyz, uNear.xyz ) < uNear.w ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); // drawn as a closer figure instead`);
    toonShader(shader);
  });

  let last = null, waiting = true;
  const near = [];
  function sort(viewer) {
    // Everyone within range, nearest first
    near.length = 0;
    const reach = RANGE.close * RANGE.close;
    for (let i = 0; i < people.length; i++) {
      const s = people[i], dx = s.x - viewer.x, dy = s.y - viewer.y, dz = s.z - viewer.z, d = dx * dx + dy * dy + dz * dz;
      if (d < reach) near.push({ i, d });
    }
    near.sort((a, b) => a.d - b.d);
    for (const b of blocks) {
      const { center, radius } = b.mesh.boundingSphere, away = Math.hypot(center.x - viewer.x, center.y - viewer.y, center.z - viewer.z) - radius;
      b.plain.visible = away > RANGE.plain; b.mesh.visible = !b.plain.visible;
    }
    // More than there is room for: the closer figures reach only as far as the last one who fits
    let range = RANGE.close;
    if (near.length > CLOSE_COUNT) { range = Math.sqrt(near[CLOSE_COUNT].d); near.length = CLOSE_COUNT; }
    uniforms.uNear.value.set(viewer.x, viewer.y, viewer.z, range);
    close.mesh.count = 0;
    for (const c of full) if (c) c.mesh.count = 0;
    near.forEach(({ i, d }, rank) => {
      const whole = rank < FULL_COUNT && d < RANGE.full * RANGE.full ? full[people[i].outfit] : null;
      (whole ?? close).put(i);
    });
    close.sent();
    for (const c of full) c?.sent();
  }

  return {
    uniforms,
    // time: seconds; viewer: where the camera is
    update(time, viewer) {
      uniforms.uTime.value = time;
      const moved = !last || Math.hypot(viewer.x - last.x, viewer.y - last.y, viewer.z - last.z) > STEP;
      if (moved || waiting) { sort(viewer); last = { x: viewer.x, y: viewer.y, z: viewer.z }; waiting = false; }
      const next = near.length ? full.indexOf(null) : -1;
      if (next >= 0) {
        full[next] = crowd(`Spectators beside you, outfit ${next + 1}`, wholeFigure(OUTFITS[next]), FULL_COUNT, true);
        full[next].mesh.frustumCulled = false;
        waiting = true;
      }
    },
    counts: () => ({ whole: full.reduce((n, c) => n + (c?.mesh.count ?? 0), 0), close: close.mesh.count, all: people.length }),
  };
}

export { BLOCKS };
