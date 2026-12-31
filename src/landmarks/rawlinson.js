// Rawlinson Stadium (USC code RWS), the soccer and lacrosse stadium opened
// on August 17, 2025 on the site of Soni McAlister Field. Built from USC's
// post-opening photographs and the 2026 team notes (see LANDMARKS.md) on
// USC's current footprint; the 2023-24 survey predates it and is used only
// for the surroundings. Campus-grid meters (x north, z east).
//   * The grandstand on the south side (USC's long wing): dark red bench
//     seating in sections, a red LED ribbon lettered RAWLINSON STADIUM along
//     its top, a covered concourse on dark steel columns, the press box with
//     its winged roof (white above, sage-green beneath) lettered with the
//     stadium's name, and tall red pylons at both ends.
//   * The east-end building (USC's short wing): brick, one story, with the
//     Chad Peets Family Deck on its roof (black railing, umbrellas) and red
//     padded walls at field level.
//   * The LED video board at the west end on red legs, the entrance arch
//     (brick with a cast-stone round arch, lettered, iron gates), light poles.
//   * Natural grass with soccer markings.
// No measured height of the finished stadium exists: heights are read from
// the photographs and are approximate.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { solid } from './kit-solids.js';

const STAND = { x0: 655.9, x1: 669.6, z0: -118.9, z1: -42.1 }; // USC's long wing
const SEATS = { front: 669.6, back: 662.4, y0: 1.1, y1: 5.6, rows: 14 };
const CANOPY = { y: 9.2, front: 663.8, back: 655.6 };
const PRESS = { x0: 656.6, x1: 661.6, z0: -100, z1: -60, y1: 12.6 };
const END = { x0: 669.6, x1: 738.1, z0: -38.6, z1: -29.2, top: 4.4 }; // USC's short wing: the deck building
export const RAWLINSON_FIELD = { x: 705.4, z: -95.4, length: 105, width: 68 }; // soccer, within the space between the stands and the deck building
const BOARD = { x0: 726.5, x1: 739.5, z: -152.5, y0: 2.6, y1: 9.8 };
const ARCH = { x0: 662.1, x1: 666.2, z0: -128.1, z1: -121.8 }; // USC's small piece by the grandstand's west end

export function buildRawlinson({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const collision = [];
  const ring = (x0, x1, z0, z1, y1 = Infinity) => solid(rectangle(x0, x1, z0, z1).map(([x, z]) => b.toScene(x, z)), -Infinity, y1);

  // ---------- the grandstand ----------
  const S = SEATS, rowDepth = (S.front - S.back) / S.rows;
  b.box('cardinal', S.front - 0.3, S.front, 0, S.y0, STAND.z0, STAND.z1); // front wall (red, as in the photographs)
  const aisles = row(6, STAND.z0 + 2, STAND.z1 - 2, {}).map((o) => o.at);
  for (let i = 0; i < S.rows; i++) {
    const xa = S.front - (i + 1) * rowDepth, xb = S.front - i * rowDepth, y = S.y0 + ((S.y1 - S.y0) * (i + 1)) / S.rows;
    b.box('aisleGrey', xa, xb, 0, y, STAND.z0 + 0.8, STAND.z1 - 0.8, { skip: 'back' }); // the concrete step
    // benches in sections, leaving the aisles clear
    let z = STAND.z0 + 1.0;
    for (const at of [...aisles, STAND.z1 - 1.0]) {
      if (at - 0.7 - z > 1) b.box('seatRedDark', xa + 0.15, xa + 0.45, y, y + 0.42, z, at - 0.7);
      z = at + 0.7;
    }
  }
  // the LED ribbon along the top of the seating, and the concourse floor behind it
  b.box('cardinal', S.back - 0.25, S.back, S.y1, S.y1 + 1.15, STAND.z0 + 0.8, STAND.z1 - 0.8, { bottom: true });
  // (lettering reads from the field, which lies to the north: from the east end to the west end)
  for (const [za, zb] of [[STAND.z0 + 3, (STAND.z0 + STAND.z1) / 2 - 2], [(STAND.z0 + STAND.z1) / 2 + 2, STAND.z1 - 3]]) b.sign('RAWLINSON STADIUM', [S.back + 0.02, zb], [S.back + 0.02, za], S.y1 + 0.2, S.y1 + 0.95, '#FFFFFF', true, 'sans');
  b.box('brickPlain', STAND.x0, S.back, 0, S.y1, STAND.z0 + 0.8, STAND.z1 - 0.8, { topLayer: 'paving' });
  // the back wall toward the street: brick, with the concourse open above it
  wall(b, 'brickPlain', [STAND.x0, STAND.z1 - 0.8], [STAND.x0, STAND.z0 + 0.8], 0, S.y1 + 1.1, []);
  // the canopy over the concourse on dark steel columns
  b.box('white', CANOPY.back, CANOPY.front, CANOPY.y - 0.35, CANOPY.y, STAND.z0 + 0.3, STAND.z1 - 0.3, { bottom: true, topLayer: 'gravel' });
  for (const z of row(9, STAND.z0 + 1, STAND.z1 - 1, {}).map((o) => o.at)) for (const x of [CANOPY.front - 0.6, CANOPY.back + 0.5]) b.box('darkFrame', x - 0.15, x + 0.15, S.y1, CANOPY.y - 0.35, z - 0.15, z + 0.15);
  // the press box on the canopy: glass front, dark red ends, winged roof
  const P = PRESS;
  b.box('cardinal', P.x0, P.x1, CANOPY.y, P.y1, P.z0, P.z0 + 1.2); b.box('cardinal', P.x0, P.x1, CANOPY.y, P.y1, P.z1 - 1.2, P.z1);
  b.box('white', P.x0, P.x1 - 0.2, CANOPY.y, P.y1, P.z0 + 1.2, P.z1 - 1.2, { skip: 'front' });
  wall(b, 'darkFrame', [P.x1, P.z0 + 1.2], [P.x1, P.z1 - 1.2], CANOPY.y, P.y1, [{ at: (P.z1 - P.z0 - 2.4) / 2, y: CANOPY.y + 0.9, w: P.z1 - P.z0 - 3.2, h: 2.3, depth: 0.1, fill: 'glassLight', reveal: 'darkFrame', bars: { across: 16, up: 1 }, barLayer: 'darkFrame' }]);
  // winged roof: a flat middle and two ends sweeping up, sage underneath
  const roof = (za, zb, ya, yb, x0, x1) => {
    b.quad('white', [x0, ya + 0.35, za], [x1, ya + 0.35, za], [x1, yb + 0.35, zb], [x0, yb + 0.35, zb], [0, 1, 0]);
    b.quad('sage', [x0, ya, za], [x0, yb, zb], [x1, yb, zb], [x1, ya, za], [0, -1, 0]);
    b.quad('white', [x1, ya, za], [x1, yb, zb], [x1, yb + 0.35, zb], [x1, ya + 0.35, za], [1, 0, 0]);
    b.quad('white', [x0, yb, zb], [x0, ya, za], [x0, ya + 0.35, za], [x0, yb + 0.35, zb], [-1, 0, 0]);
  };
  const rx0 = P.x0 - 1.4, rx1 = P.x1 + 2.6, mid0 = P.z0 + 9, mid1 = P.z1 - 9;
  roof(mid0, mid1, P.y1, P.y1, rx0, rx1);
  roof(P.z0 - 4, mid0, P.y1 + 1.3, P.y1, rx0, rx1);
  roof(mid1, P.z1 + 4, P.y1, P.y1 + 1.3, rx0, rx1);
  for (const [z, y] of [[P.z0 - 4, P.y1 + 1.3], [P.z1 + 4, P.y1 + 1.3]]) b.quad('white', [rx0, y, z], [rx1, y, z], [rx1, y + 0.35, z], [rx0, y + 0.35, z], [0, 0, z < P.z0 ? -1 : 1]);
  b.sign('RAWLINSON STADIUM', [rx1 + 0.03, mid1 - 2], [rx1 + 0.03, mid0 + 2], P.y1 + 0.02, P.y1 + 0.34, '#5A6670', true);
  // tall red pylons at both ends of the grandstand
  for (const z of [STAND.z0, STAND.z1 - 2.4]) b.box('cardinal', STAND.x0, STAND.x0 + 4.2, 0, 11.0, z, z + 2.4, { topLayer: 'cardinal' });
  collision.push(ring(STAND.x0, S.front, STAND.z0, STAND.z1, PRESS.y1 + 1.65));

  // ---------- the deck building at the east end ----------
  const E = END;
  // the corner of USC's L-shaped footprint, between the grandstand and the deck building: brick, with the deck on top
  const C = { x0: STAND.x0, x1: E.x0, z0: STAND.z1, z1: E.z1 };
  wall(b, 'brick', [C.x0, C.z0], [C.x0, C.z1], 0, E.top, []); // west (the street side)
  wall(b, 'brick', [C.x0, C.z1], [C.x1, C.z1], 0, E.top, []);
  wall(b, 'brick', [C.x1, C.z0], [C.x0, C.z0], 0, E.top, []); // toward the grandstand's end
  b.box('castStone', C.x0, C.x1, E.top, E.top + 0.25, C.z0, C.z1, { bottom: true, topLayer: 'paving' });
  wall(b, 'brick', [C.x1, E.z0], [C.x1, C.z0], 0, E.top, []); // facing the field, beside the grandstand
  collision.push(ring(C.x0, C.x1, C.z0, C.z1, E.top + 0.25));
  wall(b, 'brick', [E.x1, E.z0], [E.x0, E.z0], 0, E.top, row(6, 4, E.x1 - E.x0 - 4, { y: 0.02, w: 2.2, h: 2.6, depth: 0.25, fill: 'glass', reveal: 'castStone' }));
  wall(b, 'brick', [E.x0, E.z1], [E.x1, E.z1], 0, E.top, []);
  wall(b, 'brick', [E.x1, E.z1], [E.x1, E.z0], 0, E.top, []);
  b.box('castStone', E.x0, E.x1, E.top, E.top + 0.25, E.z0 - 0.1, E.z1, { bottom: true, topLayer: 'paving' });
  b.box('cardinal', E.x0 + 0.5, E.x1 - 0.5, 0, 2.1, E.z0 - 0.35, E.z0); // red padded wall at field level
  const deckRail = (xa, xb, z) => { b.box('black', xa, xb, E.top + 1.05, E.top + 1.12, z - 0.04, z + 0.04, { bottom: true }); for (let x = xa; x <= xb; x += 1.6) b.box('black', x - 0.03, x + 0.03, E.top + 0.25, E.top + 1.1, z - 0.03, z + 0.03); };
  deckRail(E.x0 + 0.2, E.x1 - 0.2, E.z0 + 0.05);
  // umbrellas on the deck (red, grey, and yellow in the photographs)
  const colors = ['cardinal', 'aisleGrey', 'gold', 'cardinal', 'aisleGrey', 'cardinal'];
  row(6, 6, E.x1 - E.x0 - 6, {}).forEach((o, i) => {
    const x = E.x0 + o.at, z = (E.z0 + E.z1) / 2 + 0.6;
    b.cylinder('darkFrame', x, z, 0.05, E.top + 0.25, E.top + 2.6, { sides: 6 });
    b.pyramid(colors[i], rectangle(x - 1.5, x + 1.5, z - 1.5, z + 1.5), E.top + 2.3, [x, E.top + 2.9, z]);
  });
  b.sign('THE CHAD PEETS FAMILY DECK', [E.x1 - 20, E.z0 - 0.38], [E.x1 - 40, E.z0 - 0.38], 2.3, 2.9, '#F2EEE6', true, 'sans');
  collision.push(ring(E.x0, E.x1, E.z0 - 0.35, E.z1, E.top + 1.12));

  // ---------- the video board at the west end ----------
  const B = BOARD;
  b.box('cardinal', B.x0, B.x1, B.y0, B.y1, B.z - 0.5, B.z, { bottom: true });
  b.quad('black', [B.x0 + 0.5, B.y0 + 0.5, B.z + 0.01], [B.x1 - 0.5, B.y0 + 0.5, B.z + 0.01], [B.x1 - 0.5, B.y1 - 1.6, B.z + 0.01], [B.x0 + 0.5, B.y1 - 1.6, B.z + 0.01], [0, 0, 1]);
  b.sign('RAWLINSON STADIUM', [B.x0 + 2, B.z + 0.02], [B.x1 - 2, B.z + 0.02], B.y1 - 1.35, B.y1 - 0.4, '#F2EEE6', true);
  for (const x of row(4, B.x0 + 1, B.x1 - 1, {}).map((o) => o.at)) { b.box('cardinal', x - 0.35, x + 0.35, 0, B.y0, B.z - 0.6, B.z + 0.1); collision.push(ring(x - 0.35, x + 0.35, B.z - 0.6, B.z + 0.1, B.y0)); }
  b.box('cardinal', B.x0 - 6, B.x1 + 0.5, 0, 2.1, B.z + 0.4, B.z + 0.7); // padded wall beneath it
  collision.push(ring(B.x0 - 6, B.x1 + 0.5, B.z + 0.4, B.z + 0.7, 2.1));
  collision.push(ring(B.x0, B.x1, B.z - 0.5, B.z + 0.1, B.y1)); // the board over its legs

  // ---------- the entrance arch by the grandstand's west end ----------
  const A = ARCH, ax = (A.x0 + A.x1) / 2, width = 7.6, thick = A.z1 - A.z0;
  const x0 = ax - width / 2, x1 = ax + width / 2;
  const arch = { at: width / 2, y: 0, w: 3.6, h: 5.4, arch: 'round', fill: null, reveal: 'castStone', frame: 0.55, frameLayer: 'castStone' };
  // the kit puts the outside on the right of from -> to
  wall(b, 'brick', [x1, A.z0], [x0, A.z0], 0, 7.0, [{ ...arch, frame: 0.35, depth: thick }]); // the west face
  wall(b, 'brick', [x0, A.z1], [x1, A.z1], 0, 7.0, [{ ...arch, frame: 0.35, depth: 0.01 }]);
  for (const [xa, xb] of [[x0 - 0.5, x0], [x1, x1 + 0.5]]) b.box('castStone', xa, xb, 0, 7.6, A.z0 - 0.3, A.z1 + 0.3);
  b.box('castStone', x0 - 0.5, x1 + 0.5, 7.0, 8.2, A.z0 - 0.3, A.z1 + 0.3, { bottom: true });
  b.sign('RAWLINSON STADIUM', [x1, A.z0 - 0.32], [x0, A.z0 - 0.32], 7.2, 8.0, '#3F4A66', true);
  for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.2) b.box('black', x - 0.02, x + 0.02, 0, 3.4, A.z1 - 0.2, A.z1 - 0.16); // iron gates (shut)
  collision.push(ring(x0 - 0.5, x0 + (width - arch.w) / 2, A.z0 - 0.3, A.z1 + 0.3, 8.2), ring(x1 - (width - arch.w) / 2, x1 + 0.5, A.z0 - 0.3, A.z1 + 0.3, 8.2), ring(x0, x1, A.z1 - 0.25, A.z1 - 0.12, 3.4));
  collision.push(solid(ring(x0 - 0.5, x1 + 0.5, A.z0 - 0.3, A.z1 + 0.3), 5.4, 8.2)); // over the arch (its crown; the gates below are shut)

  // ---------- the field ----------
  const F = RAWLINSON_FIELD, y = 0.04, line = 0.12, hl = F.length / 2, hw = F.width / 2;
  const strip = (xa, xb, za, zb) => b.flat('white', rectangle(xa, xb, za, zb), y);
  strip(F.x - hw, F.x + hw, F.z - hl, F.z - hl + line); strip(F.x - hw, F.x + hw, F.z + hl - line, F.z + hl);
  strip(F.x - hw, F.x - hw + line, F.z - hl, F.z + hl); strip(F.x + hw - line, F.x + hw, F.z - hl, F.z + hl);
  strip(F.x - hw, F.x + hw, F.z - line / 2, F.z + line / 2); // halfway line
  const circle = (cx, cz, r, a0 = 0, a1 = Math.PI * 2, n = 40) => { for (let i = 0; i < n; i++) { const t0 = a0 + ((a1 - a0) * i) / n, t1 = a0 + ((a1 - a0) * (i + 1)) / n; b.quad('white', [cx + Math.cos(t0) * (r - line), y, cz + Math.sin(t0) * (r - line)], [cx + Math.cos(t1) * (r - line), y, cz + Math.sin(t1) * (r - line)], [cx + Math.cos(t1) * r, y, cz + Math.sin(t1) * r], [cx + Math.cos(t0) * r, y, cz + Math.sin(t0) * r], [0, 1, 0]); } };
  circle(F.x, F.z, 9.15);
  for (const s of [-1, 1]) {
    const end = F.z + s * hl, inside = -s;
    // penalty area (16.5 m) and goal area (5.5 m): three sides each
    for (const [half, depth] of [[20.16, 16.5], [9.16, 5.5]]) {
      const zIn = end + inside * depth;
      strip(F.x - half, F.x + half, Math.min(zIn, zIn + inside * line), Math.max(zIn, zIn + inside * line));
      strip(F.x - half, F.x - half + line, Math.min(end, zIn), Math.max(end, zIn));
      strip(F.x + half - line, F.x + half, Math.min(end, zIn), Math.max(end, zIn));
    }
    // the arc outside the penalty area
    circle(F.x, end + inside * 11, 9.15, s > 0 ? Math.PI + 0.93 : 0.93, s > 0 ? 2 * Math.PI - 0.93 : Math.PI - 0.93, 16);
    // goal: white posts and crossbar, 7.32 x 2.44 m, on the line
    for (const x of [F.x - 3.66, F.x + 3.66]) { b.box('white', x - 0.06, x + 0.06, 0, 2.44, end - 0.06, end + 0.06); collision.push(ring(x - 0.06, x + 0.06, end - 0.06, end + 0.06, 2.5)); }
    b.box('white', F.x - 3.72, F.x + 3.72, 2.38, 2.5, end - 0.06, end + 0.06, { bottom: true });
  }
  // A black picket fence along the open north side of the field: posts,
  // top and bottom rails, and pickets close enough that nobody passes (it
  // once drew only the posts, 2.5 m apart, which made its collision look
  // like an invisible wall). 2 m high: too high to jump.
  b.box('black', 742.2, 742.3, 1.9, 2.0, -152, -38.6, { bottom: true });
  b.box('black', 742.2, 742.3, 0.1, 0.18, -152, -38.6, { bottom: true });
  for (let z = -152; z <= -38.6; z += 2.5) b.box('black', 742.18, 742.32, 0, 2.0, z - 0.05, z + 0.05);
  for (let z = -152 + 0.125; z < -38.6; z += 0.125) b.box('black', 742.235, 742.265, 0.18, 1.9, z - 0.012, z + 0.012, { skip: 'top bottom' });
  collision.push(ring(742.15, 742.35, -152, -38.6, 2.0));

  // ---------- light poles at the field's corners ----------
  for (const [x, z] of [[667.5, -150.5], [667.5, -36.5], [744.5, -150.5], [744.5, -36.5]]) {
    b.cylinder('steel', x, z, 0.3, 0, 24, { sides: 8 });
    b.box('steel', x - 1.6, x + 1.6, 24, 26.2, z - 0.4, z + 0.4, { bottom: true });
    collision.push(ring(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 24));
  }
  return { height: 13.9, collision };
}
