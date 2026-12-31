// The Coliseum's tall pieces (used by coliseum.js), each from the measured
// shape and the photographs (see LANDMARKS.md):
//   * the Scholarship Tower (United Airlines Field Club, 2019) on the south
//     side: two glazed loge levels over the lower bowl, a terrace of seats,
//     the Otis Booth press box, a thin roof with lighting rigs, and the
//     UNITED AIRLINES FIELD sign; 33.3 m above the street (venue guide);
//   * the peristyle at the east end: 15 arches, the tall middle one in a
//     gateway lettered LOS ANGELES MEMORIAL COLISEUM over the Olympic rings,
//     and the cauldron on its white pedestal, 37.6 m above the street;
//   * the two end blocks beside it (29.2 m, measured), video boards, the two
//     light towers on the north rim (46.8 m, measured) and slimmer poles.
import { wall, row } from './kit-walls.js';
import { N, ZONES, inZone, at, point, outward, backRadius, PERISTYLE_FRONT } from './coliseum-geometry.js';
import { tunnelAtSlice, isAisle, TUNNEL } from './coliseum-access.js';

// A tunnel portal at street level in a back face: its slices start the face this high
const portalTop = (k) => (tunnelAtSlice(k) ? (tunnelAtSlice(k).field ? TUNNEL.fieldHeight : TUNNEL.height) : 0);
// Draws a band of a back face slice by slice, leaving tunnel portals open
function backFace(b, layer, ks, r, a, c) {
  for (const k of ks) face(b, layer, [k], r, () => Math.max(a, portalTop(k)), () => c, true);
}

export const PERISTYLE = { front: PERISTYLE_FRONT, back: PERISTYLE_FRONT + 4, height: 11.5, gateHeight: 24, gateHalf: 7.5, cauldronTop: 37.64, center: 180.3 };
export const DECK = { rail: 0.4 };
const TOWER = { loge: 11, seatsTop: 18, seatsDeep: 8, press: 27.5, roof: 28.4, rigs: 33.3, overhang: 3 };

const slicesIn = (zone) => { const out = []; for (let k = 0; k < N; k++) if (inZone(k, zone)) out.push(k); return out; };
const P = (k, r, y) => { const [x, z] = point(k, r); return [x, y, z]; };
const inwardN = (k) => outward(k).map((v) => -v);
const kOf = (degrees) => (degrees / 360) * N;

// A curved band of wall between two radii... here just one face: radius r(k), from y0(k) to y1(k), over slices k0..k1
function face(b, layer, ks, r, y0, y1, facingOut) {
  for (const k of ks) {
    const k1 = k + 1, a0 = y0(k), a1 = y0(k1), c0 = y1(k), c1 = y1(k1);
    if (c0 - a0 < 0.01 && c1 - a1 < 0.01) continue;
    b.quad(layer, P(k, r(k), a0), P(k1, r(k1), a1), P(k1, r(k1), Math.max(a1, c1)), P(k, r(k), Math.max(a0, c0)), facingOut ? outward(k + 0.5) : inwardN(k + 0.5));
  }
}
function lid(b, layer, ks, r0, r1, y, up = 1) {
  for (const k of ks) b.quad(layer, P(k, r0(k), y(k)), P(k + 1, r0(k + 1), y(k + 1)), P(k + 1, r1(k + 1), y(k + 1)), P(k, r1(k), y(k)), [0, up, 0]);
}
// The closing side of a band at slice k, between radii and heights
function side(b, layer, k, r0, r1, y0, y1, towardLower) {
  const o = outward(k), n = towardLower ? [o[2], 0, -o[0]] : [-o[2], 0, o[0]];
  b.quad(layer, P(k, r0, y0), P(k, r1, y0), P(k, r1, y1), P(k, r0, y1), n);
}

export function buildTower(b) {
  const ks = slicesIn(ZONES.tower), first = ks[0], last = ks[ks.length - 1] + 1, T = TOWER;
  const rf = (k) => at.rTop(k), rb = (k) => at.rOut(k), base = (k) => Math.max(0, at.top(k));
  // Front of the loge levels: glass between white slabs
  const bands = [[0, 0.8, 'white'], [0.8, 4.6, 'glass'], [4.6, 5.6, 'white'], [5.6, 9.8, 'glass'], [9.8, T.loge, 'white']];
  for (const [a, c, layer] of bands) face(b, layer, ks, rf, (k) => Math.max(base(k), a), (k) => Math.max(base(k), c), false);
  // The terrace of seats on top of the loge block
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const y0 = T.loge + ((T.seatsTop - T.loge) * i) / steps, y1 = T.loge + ((T.seatsTop - T.loge) * (i + 1)) / steps;
    const r0 = (k) => rf(k) + (T.seatsDeep * i) / steps, r1 = (k) => rf(k) + (T.seatsDeep * (i + 1)) / steps;
    face(b, i === 0 ? 'white' : 'seatRed', ks, r0, () => y0, () => y1, false);
    lid(b, 'seatRedDark', ks, r0, r1, () => y1);
  }
  // The press-box block behind the terrace
  const rp = (k) => rf(k) + T.seatsDeep;
  for (const [a, c, layer] of [[T.seatsTop, T.seatsTop + 1, 'white'], [T.seatsTop + 1, 21.6, 'glass'], [21.6, 22.6, 'white'], [22.6, 26.4, 'glassLight'], [26.4, T.press, 'white']]) face(b, layer, ks, rp, () => a, () => c, false);
  // The roof slab reaching out over the press box, its edge, and its underside
  const ro0 = (k) => rp(k) - T.overhang, ro1 = (k) => rb(k) + 0.8;
  lid(b, 'gravel', ks, ro0, ro1, () => T.roof);
  lid(b, 'white', ks, ro0, ro1, () => T.press, -1);
  face(b, 'white', ks, ro0, () => T.press, () => T.roof, false);
  face(b, 'white', ks, ro1, () => T.press, () => T.roof, true);
  // The back, toward Exposition Park: white concrete with glazed bands
  // (tunnels T3-T10 come out through it at street level: coliseum-access.js)
  for (const [a, c, layer] of [[0, 4, 'white'], [4, 6.5, 'glass'], [6.5, 10, 'white'], [10, 12.5, 'glass'], [12.5, 18, 'white'], [18, 21, 'glass'], [21, T.press, 'white']]) backFace(b, layer, ks, rb, a, c);
  // Ends
  for (const [k, lower] of [[first, true], [last, false]]) {
    side(b, 'white', k, rf(k), rb(k), base(k), T.loge, lower);
    side(b, 'white', k, rp(k), rb(k), T.loge, T.press, lower);
    side(b, 'white', k, ro0(k), ro1(k), T.press, T.roof, lower);
    side(b, 'white', k, rf(k), rp(k), T.loge, T.seatsTop, lower);
    // Where the tower stands out beyond the outer wall beside it, its end comes down to the street
    side(b, 'white', k, Math.min(rb(k), backRadius(k)), rb(k), 0, Math.max(base(k), T.loge), lower);
  }
  // Lighting rigs on the roof, two runs (the photographs show lamp rows over each half)
  for (const run of [[240, 268], [286, 313]]) {
    const rk = slicesIn(run), r0 = (k) => rp(k) - 1.5, r1 = (k) => rp(k) + 0.3;
    face(b, 'white', rk, r0, () => T.roof, () => T.rigs, false); // the lamps, facing the field
    face(b, 'steel', rk, r1, () => T.roof, () => T.rigs, true);
    lid(b, 'steel', rk, r0, r1, () => T.rigs);
    side(b, 'steel', rk[0], r0(rk[0]), r1(rk[0]), T.roof, T.rigs, true);
    side(b, 'steel', rk[rk.length - 1] + 1, r0(rk[rk.length - 1] + 1), r1(rk[rk.length - 1] + 1), T.roof, T.rigs, false);
  }
  // The sign on the roof's front edge, and the press box's name, in the middle
  const mid = kOf(276), half = 6.5;
  const sign = (text, r, y0, y1, width) => {
    const dk = (width / 2 / r) * (N / (2 * Math.PI));
    const [ax, az] = point(mid - dk, r), [cx, cz] = point(mid + dk, r);
    b.sign(text, [cx, cz], [ax, az], y0, y1, '#F4F2EC', true, 'sans');
  };
  const rEdge = ro0(mid) - 0.08;
  sign('UNITED AIRLINES FIELD', rEdge - 0.3, T.roof + 0.1, T.roof + 1.5, half * 2.6);
  sign('OTIS BOOTH PRESS BOX', rEdge, T.press + 0.15, T.roof - 0.15, 12);
  return { extra: [] };
}

export function buildPeristyle(b) {
  const p = PERISTYLE, piers = [];
  const ks = slicesIn(ZONES.peristyle), first = ks[0], last = ks[ks.length - 1] + 1;
  const kc = kOf(p.center), gate = (p.gateHalf / ((p.front + p.back) / 2)) * (N / (2 * Math.PI));
  const rMid = (p.front + p.back) / 2;
  // The arcade on each side of the gateway: seven bays, each a straight chord
  // Seven bays on each side, the same width both sides so the arcade is
  // symmetric about the gateway (sized from the north side, which reaches its
  // end block). On the south the arcade then stops short of the end block and
  // a plain wall closes the gap. This puts arches where USC's survey has the
  // doors at both ends (BuildingEntrance 570 north, 571-572 south).
  const step = (kc - gate - first) / 7;
  const bays = (ka, dir) => Array.from({ length: 7 }, (_, i) => (dir > 0 ? [ka + step * i, ka + step * (i + 1)] : [ka - step * (i + 1), ka - step * i]));
  const arcade = [...bays(first, 1), ...bays(kc + gate + 7 * step, -1)];
  const southEnd = kc + gate + 7 * step;
  if (last - southEnd > 0.05) {
    for (const k of [southEnd]) {
      const ks2 = []; for (let kk = Math.ceil(southEnd); kk < last; kk++) ks2.push(kk);
      const pts = [southEnd, ...ks2, last];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax0, az0] = point(pts[i], p.back), [bx0, bz0] = point(pts[i + 1], p.back), [cx0, cz0] = point(pts[i], p.front), [dx0, dz0] = point(pts[i + 1], p.front);
        wall(b, 'peristyle', [bx0, bz0], [ax0, az0], 0, p.height, []);
        wall(b, 'peristyle', [cx0, cz0], [dx0, dz0], 0, p.height, []);
        b.quad('aisleGrey', [cx0, p.height, cz0], [dx0, p.height, dz0], [bx0, p.height, bz0], [ax0, p.height, az0], [0, 1, 0]);
      }
      piers.push([point(k, p.front), point(last, p.front), point(last, p.back), point(k, p.back)].map(([x, z]) => ({ x, z })));
    }
  }
  for (const [ka, kb] of arcade) {
    const [fax, faz] = point(ka, p.front), [fbx, fbz] = point(kb, p.front), [bax, baz] = point(ka, p.back), [bbx, bbz] = point(kb, p.back);
    const len = Math.hypot(bbx - bax, bbz - baz), arch = { at: len / 2, y: 0, w: Math.min(5.6, len - 2.6), h: 9.6, arch: 'round', fill: null, reveal: 'peristyle' };
    // The plaza side (outside on the right of from -> to, so from kb to ka), arches cut through the thickness
    wall(b, 'peristyle', [bbx, bbz], [bax, baz], 0, p.height, [{ ...arch, depth: p.back - p.front }]);
    const lenF = Math.hypot(fbx - fax, fbz - faz);
    wall(b, 'peristyle', [fax, faz], [fbx, fbz], 0, p.height, [{ ...arch, at: lenF / 2, w: Math.min(5.6, lenF - 2.6), depth: 0.01 }]);
    // cornice and top
    b.quad('aisleGrey', [fax, p.height, faz], [fbx, p.height, fbz], [bbx, p.height, bbz], [bax, p.height, baz], [0, 1, 0]);
    // The piers block walking; the arches are open
    const w = (len - arch.w) / 2, t = w / len;
    for (const [s0, s1] of [[0, t], [1 - t, 1]]) {
      const ka0 = ka + (kb - ka) * s0, kb0 = ka + (kb - ka) * s1;
      piers.push([point(ka0, p.front), point(kb0, p.front), point(kb0, p.back), point(ka0, p.back)].map(([x, z]) => ({ x, z })));
    }
  }
  // The arcade's ends against the end blocks
  side(b, 'peristyle', first, p.front, p.back, 0, p.height, true);
  side(b, 'peristyle', last, p.front, p.back, 0, p.height, false);

  // The gateway: a tall block with the big arch, the name and the rings on the plaza side
  const g0 = kc - gate, g1 = kc + gate, gr0 = p.front - 1, gr1 = p.back + 1, H = p.gateHeight;
  const [ax, az] = point(g0, gr1), [bx, bz] = point(g1, gr1), [cx, cz] = point(g0, gr0), [dx, dz] = point(g1, gr0);
  const glen = Math.hypot(bx - ax, bz - az), big = { at: glen / 2, y: 0, w: 7.0, h: 14.5, arch: 'round', fill: null, reveal: 'peristyle' };
  wall(b, 'peristyle', [bx, bz], [ax, az], 0, H, [{ ...big, depth: gr1 - gr0 }]);
  wall(b, 'peristyle', [cx, cz], [dx, dz], 0, H, [{ ...big, depth: 0.01 }]);
  side(b, 'peristyle', g0, gr0, gr1, 0, H, true);
  side(b, 'peristyle', g1, gr0, gr1, 0, H, false);
  b.quad('peristyle', [cx, H, cz], [dx, H, dz], [bx, H, bz], [ax, H, az], [0, 1, 0]);
  // Lettering and the Olympic rings, on the plaza face (seen from the east)
  const lift = 0.06, o = outward(kc), along = [bx - ax, bz - az].map((v) => v / glen);
  const onFace = (s, y) => [ax + along[0] * s + o[0] * lift, y, az + along[1] * s + o[2] * lift];
  const text = (t, y0, y1, w) => { const s0 = glen / 2 - w / 2, s1 = glen / 2 + w / 2; const p0 = onFace(s1, 0), p1 = onFace(s0, 0); b.sign(t, [p0[0], p0[2]], [p1[0], p1[2]], y0, y1, '#6B5A45', true); };
  text('LOS ANGELES', 21.6, 22.7, 9.5); text('MEMORIAL', 20.1, 21.2, 8.0); text('COLISEUM', 18.6, 19.7, 8.0);
  const rings = [['ringBlue', -1.05, 0.25], ['ringBlack', 0, 0.25], ['ringRed', 1.05, 0.25], ['ringYellow', -0.52, -0.2], ['ringGreen', 0.52, -0.2]];
  for (const [layer, ds, dy] of rings) {
    const c = glen / 2 - ds, y = 17.2 + dy, R = 0.46, r = 0.36;
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
      const q = (a, rad) => onFace(c + Math.cos(a) * rad, y + Math.sin(a) * rad);
      b.quad(layer, q(a0, r), q(a1, r), q(a1, R), q(a0, R), o);
    }
  }
  // The cauldron: a white tapering pedestal on the gateway, a bronze bowl on top
  const [mx, mz] = point(kc, rMid + 0.5);
  const sq = (half, y) => [[mx - half, y, mz - half], [mx + half, y, mz - half], [mx + half, y, mz + half], [mx - half, y, mz + half]];
  b.loft('peristyle', sq(2.3, H), sq(1.25, 33.4));
  b.flat('peristyle', sq(1.25, 33.4).map(([x, , z]) => [x, z]), 33.4);
  b.cylinder('bronze', mx, mz, 0.85, 33.4, 34.2, { sides: 12 });
  b.cylinder('bronze', mx, mz, 1.0, 34.2, p.cauldronTop, { sides: 14, r1: 1.7 });
  piers.push(...[[g0, g0 + (g1 - g0) * 0.27], [g1 - (g1 - g0) * 0.27, g1]].map(([a, c]) => [point(a, gr0), point(c, gr0), point(c, gr1), point(a, gr1)].map(([x, z]) => ({ x, z }))));

  // The deck behind the arcade at street level, and a railing on the seats' top edge
  for (const k of slicesIn(ZONES.peristyle)) {
    const r0 = at.top(k) < 1.5 ? at.rTop(k) : Math.min(at.rTop(k) + 4, p.front - 0.3);
    b.quad('paving', P(k, r0, 0.03), P(k + 1, r0, 0.03), P(k + 1, p.back, 0.03), P(k, p.back, 0.03), [0, 1, 0]);
  }
  const inner = [], outerRing = [];
  for (const k of [...slicesIn(ZONES.peristyle), last]) {
    const r0 = at.top(k) < 1.5 ? at.rTop(k) : Math.min(at.rTop(k) + 4, p.front - 0.3);
    inner.push(point(k, r0)); outerRing.push(point(k, p.back));
  }
  const paved = [[...inner, ...outerRing.reverse()].map(([x, z]) => ({ x, z }))];
  // (with a gap at every aisle, so the aisles lead down from the deck)
  const deckKs = slicesIn(ZONES.deck).filter((k) => !isAisle(k)), rr = (k) => at.rTop(k) + DECK.rail * 0.5;
  face(b, 'steel', deckKs, rr, () => 0.98, () => 1.06, true);
  face(b, 'steel', deckKs, rr, () => 0.98, () => 1.06, false);
  for (const k of deckKs) for (const kk of [k, k + 1]) if (kk % 2 === 0 || isAisle(kk) || isAisle(kk - 1)) { const [x, z] = point(kk, rr(kk)); b.box('steel', x - 0.04, x + 0.04, 0, 1.0, z - 0.04, z + 0.04); }
  return { piers, paved };
}

// An end block beside the peristyle: beige concrete from the top row out to
// the measured back, 29.2 m (measured); the south-east one carries the red
// video board seen in one photograph
export function buildEndBlock(b, zone, height, board = false) {
  const ks = slicesIn(zone), first = ks[0], last = ks[ks.length - 1] + 1;
  const rf = (k) => at.rTop(k), rb = (k) => at.rOut(k);
  face(b, 'colFacade', ks, rf, (k) => Math.max(0, at.top(k)), () => height, false);
  backFace(b, 'colFacade', ks, rb, 0, height - 0.6); // with the portal of a tunnel (T1, T28)
  face(b, 'aisleGrey', ks, rb, () => height - 0.6, () => height, true);
  lid(b, 'gravel', ks, rf, rb, () => height);
  side(b, 'colFacade', first, rf(first), rb(first), 0, height, true);
  side(b, 'colFacade', last, rf(last), rb(last), 0, height, false);
  // Narrow vertical slots on the outside (the north-east block in the photographs)
  if (!board) for (const k of ks) if (k % 2 === 0) for (let y = 8; y < height - 3; y += 3) { const [x, z] = point(k + 0.5, rb(k + 0.5) + 0.04); const o = outward(k + 0.5), s = [-o[2] * 0.25, o[0] * 0.25]; b.quad('shadow', [x - s[0], y, z - s[1]], [x + s[0], y, z + s[1]], [x + s[0], y + 2, z + s[1]], [x - s[0], y + 2, z - s[1]], o); }
  if (board) {
    // One flat panel standing just in front of the block's curved face
    const mid = ks[Math.floor(ks.length / 2)], dk = ks.length * 0.3;
    const rIn = Math.min(rf(mid - dk), rf(mid + dk), rf(mid)) - 0.6;
    const [ax, az] = point(mid - dk, rIn), [cx, cz] = point(mid + dk, rIn), y0 = height - 8.5, y1 = height - 1.0;
    const n = inwardN(mid);
    b.quad('cardinal', [ax, y0, az], [cx, y0, cz], [cx, y1, cz], [ax, y1, az], n);
    b.quad('colFacade', [cx, y0, cz], [ax, y0, az], [ax, y1, az], [cx, y1, cz], n.map((v) => -v));
    const lift = (x, z) => [x + n[0] * 0.4, z + n[2] * 0.4]; // far enough out not to flicker into the board from across the bowl
    const len = Math.hypot(cx - ax, cz - az), t = 0.28;
    const p0 = lift(ax + (cx - ax) * t, az + (cz - az) * t), p1 = lift(cx - (cx - ax) * t, cz - (cz - az) * t);
    b.sign('SC', p0, p1, y0 + 1.2, y1 - 1.0, '#FFCC00', true, 'sans');
    void len;
  }
}

// The big video board above the west end (measured 56 m wide, top 37.4 m)
export function buildBoards(b) {
  const x0 = -394.2, x1 = -388.5, z0 = 694.5, z1 = 749.6, y0 = 24.4, y1 = 37.4;
  // The screen stands well in front of the housing, inside a frame with nothing behind it nearer than 0.7 m:
  // seen from across the bowl (200 m and more) surfaces a few centimeters apart flicker through each other
  const back = x1 - 1.2, front = x1 - 0.3, screen = x1 - 0.5, edge = 0.6;
  b.box('steel', x0 + 2.4, back, y0, y1, z0, z1, { bottom: true });
  b.box('steel', back, front, y0, y0 + edge, z0, z1, { skip: 'left', bottom: true });
  b.box('steel', back, front, y1 - edge, y1, z0, z1, { skip: 'left', bottom: true });
  for (const z of [z0, z1 - edge]) b.box('steel', back, front, y0 + edge, y1 - edge, z, z + edge, { skip: 'left top' });
  b.quad('black', [screen, y0 + edge, z0 + edge], [screen, y0 + edge, z1 - edge], [screen, y1 - edge, z1 - edge], [screen, y1 - edge, z0 + edge], [1, 0, 0]);
  for (const z of row(5, z0 + 2, z1 - 2, {}).map((o) => o.at)) b.box('steel', x0 + 3, x0 + 4.2, 21, y0, z - 0.6, z + 0.6);
}

// Light towers on the north rim (measured tops 46.8 m), slim lighting poles
// at the corners (30.8 m) and flagpoles round the west end (27 m)
export function buildLights(b) {
  for (const [x, z] of [[-207.5, 605.6], [-271.8, 608.4]]) {
    b.box('steel', x - 0.5, x + 0.5, 20, 43.4, z - 0.5, z + 0.5);
    b.box('steel', x - 3.3, x + 3.3, 43.3, 46.8, z - 0.9, z + 0.4, { bottom: true });
    b.quad('white', [x - 3.2, 43.4, z + 0.42], [x + 3.2, 43.4, z + 0.42], [x + 3.2, 46.7, z + 0.42], [x - 3.2, 46.7, z + 0.42], [0, 0, 1]);
  }
  for (const [x, z] of [[-343.0, 633.0], [-343.4, 810.4], [-130.4, 618.8], [-130.9, 824.6]]) {
    b.cylinder('steel', x, z, 0.22, 20, 30.2, { sides: 6 });
    b.box('steel', x - 0.9, x + 0.9, 30.0, 30.8, z - 0.4, z + 0.4, { bottom: true });
  }
  for (const [x, z] of [[-355.6, 644.6], [-363.0, 651.6], [-373.4, 666.5], [-379.6, 680.3], [-383.6, 754.6], [-380.6, 762.0], [-374.0, 776.0], [-370.3, 782.3], [-351.6, 803.0], [-329.0, 818.6], [-324.4, 623.5]]) {
    b.cylinder('white', x, z, 0.09, 20, 27.0, { sides: 6 });
  }
}
