// The Los Angeles Memorial Coliseum (USC code CLS). The bowl is partly
// shaped earth and its field lies 12.5 m below the street, so it is built
// from the measured shape in coliseum-shape.js (2023-24 LiDAR; see
// LANDMARKS.md), not as a block on the ground:
//   * the field: turf with football markings inside a red-brown apron, at the
//     measured field level;
//   * the seating bowl: red rows stepping up from a low wall round the field
//     to the measured top row, following the measured rake all round (high
//     on the sides and the west end, down to street level at the east end),
//     grey aisles, a cross aisle with tunnel mouths;
//   * the outer wall: warm beige concrete with a row of arched openings,
//     from the street to just above the top row;
//   * the Scholarship Tower on the south side, the peristyle and cauldron at
//     the east end, the end blocks, video boards and light towers
//     (coliseum-parts.js).
// Below the street, the bowl is only seen through its opening: the ground
// round it is masked (coliseum-ground.js). The stadium cannot be entered on
// foot except onto the peristyle deck at the east end, through its arches.
import { Builder } from './kit.js';
import { wall } from './kit-walls.js';
import { S, N, STEPS, FRONT_WALL, PARAPET, ZONES, inZone, at, point, fieldPoint, outward, radiusFor, rowHeight, rowRadius, backRadius } from './coliseum-geometry.js';
import { buildTower, buildPeristyle, buildEndBlock, buildBoards, buildLights, PERISTYLE, DECK } from './coliseum-parts.js';

const AISLE_EVERY = 7; // slices between aisles
const CROSS_AISLE = 11; // the step that is the cross aisle
const YARD = 0.9144;

function buildBowl(b) {
  const F = S.field;
  for (let k = 0; k < N; k++) {
    const k1 = k + 1, aisle = k % AISLE_EVERY === 0;
    const P = (kk, r, y) => { const [x, z] = point(kk, r); return [x, y, z]; };
    const inward = outward(k + 0.5).map((v) => -v);
    // The low wall round the field (red sponsor boards in the photographs)
    b.quad('cardinal', P(k, at.rIn(k), F), P(k1, at.rIn(k1), F), P(k1, at.rIn(k1), F + FRONT_WALL), P(k, at.rIn(k), F + FRONT_WALL), inward);
    for (let i = 0; i < STEPS; i++) {
      const ra0 = rowRadius(k, i), rb0 = rowRadius(k1, i), ra1 = rowRadius(k, i + 1), rb1 = rowRadius(k1, i + 1);
      const ya0 = rowHeight(k, i), yb0 = rowHeight(k1, i), ya1 = rowHeight(k, i + 1), yb1 = rowHeight(k1, i + 1);
      const cross = i + 1 === CROSS_AISLE;
      const riser = aisle || cross ? 'aisleGrey' : 'seatRed', tread = aisle || cross ? 'aisleGrey' : 'seatRedDark';
      b.quad(riser, P(k, ra0, ya0), P(k1, rb0, yb0), P(k1, rb0, yb1), P(k, ra0, ya1), inward);
      b.quad(tread, P(k, ra0, ya1), P(k1, rb0, yb1), P(k1, rb1, yb1), P(k, ra1, ya1), [0, 1, 0]);
    }
    // Tunnel mouths on the cross aisle, in the middle of every other section
    if (k % (AISLE_EVERY * 2) === AISLE_EVERY && !inZone(k, ZONES.deck)) {
      const r = rowRadius(k + 0.5, CROSS_AISLE), y = rowHeight(k + 0.5, CROSS_AISLE);
      const [x0, z0] = point(k + 0.1, r + 0.2), [x1, z1] = point(k + 0.9, r + 0.2), o = outward(k + 0.5);
      const back = (p) => [p[0] + o[0] * 2.6, p[1], p[2] + o[2] * 2.6];
      const fa = [x0, y, z0], fb = [x1, y, z1];
      b.quad('shadow', fa, fb, [x1, y + 2.1, z1], [x0, y + 2.1, z0], inward);
      b.quad('aisleGrey', [x0, y + 2.1, z0], [x1, y + 2.1, z1], back([x1, y + 2.1, z1]), back([x0, y + 2.1, z0]), [0, 1, 0]);
      for (const p of [fa, fb]) b.quad('aisleGrey', p, back(p), back([p[0], y + 2.1, p[2]]), [p[0], y + 2.1, p[2]], [p === fa ? -1 : 1, 0, 0]);
    }
  }
}

function buildField(b) {
  const F = S.field, grassInset = 6;
  const ring = Array.from({ length: N }, (_, k) => point(k, at.rIn(k)));
  const grass = Array.from({ length: N }, (_, k) => point(k, at.rIn(k) - grassInset));
  // The apron between the wall and the grass
  for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    b.quad('clay', [ring[k][0], F, ring[k][1]], [ring[j][0], F, ring[j][1]], [grass[j][0], F, grass[j][1]], [grass[k][0], F, grass[k][1]], [0, 1, 0]);
  }
  b.flat('turf', grass, F + 0.01);
  // Football markings: 120 x 53.3 yards, centred on the floor along the long axis
  const u0 = (S.rIn[0] - S.rIn[N / 2]) / 2, halfL = 60 * YARD, halfW = (160 / 6) * YARD, y = F + 0.03, line = 0.12;
  const strip = (ua, ub, va, vb) => b.flat('white', [fieldPoint(u0 + ua, va), fieldPoint(u0 + ub, va), fieldPoint(u0 + ub, vb), fieldPoint(u0 + ua, vb)], y);
  strip(-halfL, halfL, halfW, halfW + line); strip(-halfL, halfL, -halfW - line, -halfW);
  strip(-halfL - line, -halfL, -halfW, halfW); strip(halfL, halfL + line, -halfW, halfW);
  for (let yard = 0; yard <= 100; yard += 5) { const u = -50 * YARD + yard * YARD; strip(u - line / 2, u + line / 2, -halfW, halfW); }
  // Yellow goal posts just behind each end line
  for (const side of [-1, 1]) {
    const [x, z] = fieldPoint(u0 + side * (halfL + 1.2), 0), [gx0, gz0] = fieldPoint(u0 + side * (halfL + 0.2), -2.82), [gx1, gz1] = fieldPoint(u0 + side * (halfL + 0.2), 2.82);
    b.cylinder('gold', x, z, 0.12, F, F + 3.05, { sides: 6 });
    const [cx, cz] = fieldPoint(u0 + side * (halfL + 0.2), 0);
    b.cylinder('gold', cx, cz, 0.1, F + 2.95, F + 3.15, { sides: 6 });
    // crossbar and uprights, as thin boxes along the bar
    const bar = (p, q, y0, y1) => { const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), nx = -dz / len * 0.07, nz = dx / len * 0.07; b.quad('gold', [p[0] + nx, y0, p[1] + nz], [q[0] + nx, y0, q[1] + nz], [q[0] + nx, y1, q[1] + nz], [p[0] + nx, y1, p[1] + nz], [nx, 0, nz]); b.quad('gold', [q[0] - nx, y0, q[1] - nz], [p[0] - nx, y0, p[1] - nz], [p[0] - nx, y1, p[1] - nz], [q[0] - nx, y1, q[1] - nz], [-nx, 0, -nz]); };
    bar([gx0, gz0], [gx1, gz1], F + 2.97, F + 3.13);
    for (const [px, pz] of [[gx0, gz0], [gx1, gz1]]) b.cylinder('gold', px, pz, 0.06, F + 3.05, F + 9.1, { sides: 6 });
  }
}

// The outer wall behind the top row, with its parapet and cap, everywhere
// except where the tower, the end blocks or the peristyle deck take over
function buildOuterWall(b) {
  const skip = (k) => inZone(k, ZONES.tower) || inZone(k, ZONES.northEast) || inZone(k, ZONES.southEast) || inZone(k, ZONES.deck);
  const PANEL = 3; // slices per facade panel (one arched opening each)
  for (let k = 0; k < N; k += PANEL) {
    if (skip(k)) continue;
    const k1 = k + PANEL, h0 = at.top(k) + PARAPET, h1 = at.top(k1) + PARAPET, h = Math.max(1.2, Math.min(h0, h1));
    const r0 = backRadius(k), r1 = backRadius(k1);
    const [ax, az] = point(k, r0), [bx, bz] = point(k1, r1);
    const len = Math.hypot(bx - ax, bz - az);
    // Outside face: the kit puts the outside on the right of from -> to, which is from k1 to k
    const arches = h > 16 ? [{ at: len / 2, y: h - 9.5, w: Math.min(3.4, len * 0.45), h: 5.6, arch: 'round', depth: 0.6, fill: 'shadow', reveal: 'colFacade' }] : [];
    wall(b, 'colFacade', [bx, bz], [ax, az], 0, Math.min(1.2, h), []);
    wall(b, 'colFacade', [bx, bz], [ax, az], Math.min(1.2, h), h - 0.6, arches);
    wall(b, 'aisleGrey', [bx, bz], [ax, az], h - 0.6, h, []);
    // Inside: the parapet behind the top row, and the cap
    const [tx, tz] = point(k, at.rTop(k)), [ux, uz] = point(k1, at.rTop(k1));
    const ya = at.top(k), yb = at.top(k1);
    b.quad('aisleGrey', [tx, ya, tz], [ux, yb, uz], [ux, h, uz], [tx, h, tz], outward(k + 1.5).map((v) => -v));
    b.quad('aisleGrey', [tx, h, tz], [ux, h, uz], [bx, h, bz], [ax, h, az], [0, 1, 0]);
    // Where the wall stops beside a zone, close its end
    for (const [kk, r, y, nb] of [[k, r0, ya, k - 1], [k1, r1, yb, k1]]) {
      if (!skip(nb) && !skip(kk === k ? k - PANEL : k1)) continue;
      const [px, pz] = point(kk, at.rTop(kk)), [qx, qz] = point(kk, r);
      const o = outward(kk), side = kk === k ? [o[2], 0, -o[0]] : [-o[2], 0, o[0]];
      b.quad('colFacade', [px, 0, pz], [qx, 0, qz], [qx, h, qz], [px, h, pz], side);
    }
  }
}

export function buildColiseum({ layers, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  buildField(b);
  buildBowl(b);
  buildOuterWall(b);
  const tower = buildTower(b), peristyle = buildPeristyle(b);
  buildEndBlock(b, ZONES.northEast, 29.2); buildEndBlock(b, ZONES.southEast, 29.2, true);
  buildBoards(b); buildLights(b);
  // Walking: everything inside the outer wall is blocked, except the
  // peristyle deck (reached through the arches), which stops at a railing on
  // the seats' top edge. The arcade's piers block on their own.
  const ring = [];
  for (let k = 0; k < N; k++) {
    let r = backRadius(k);
    if (inZone(k, ZONES.tower) || inZone(k, ZONES.northEast) || inZone(k, ZONES.southEast)) r = at.rOut(k);
    if (inZone(k, ZONES.deck)) r = at.rTop(k) + DECK.rail;
    const [x, z] = point(k, r);
    ring.push({ x, z });
  }
  return { height: PERISTYLE.cauldronTop, collision: [ring, ...peristyle.piers, ...tower.extra], paved: peristyle.paved };
}

// The bowl's opening at street level (scene points): inside it, the ground is
// not drawn over the bowl. It follows where the seats rise through the
// street; at the east end, the top row (the deck covers the rest).
export function coliseumOpening() {
  const pts = [];
  for (let k = 0; k < N; k++) {
    let r = at.rTop(k);
    if (at.top(k) > 0.3) r = radiusFor(k, 0);
    pts.push(point(k, r));
  }
  return pts;
}

