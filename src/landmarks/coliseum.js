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
//   * the outer wall: warm beige concrete with a row of rectangular openings,
//     two to a panel, under a maroon rim, from the street to just above the
//     top row;
//   * the Scholarship Tower on the south side, the peristyle and cauldron at
//     the east end, the end blocks, video boards and light towers
//     (coliseum-parts.js).
// Below the street, the bowl is only seen through its opening: the ground
// round it is masked (coliseum-ground.js). The ways in on foot are the
// peristyle's arches at the east end, the public tunnels all round, and the
// field tunnel at the west end (coliseum-access.js).
import { Builder } from './kit.js';
import { wall } from './kit-walls.js';
import { S, N, STEPS, FRONT_WALL, PARAPET, CROSS_AISLE, ZONES, inZone, at, point, fieldPoint, outward, backRadius } from './coliseum-geometry.js';
import { TUNNELS, TUNNEL, tunnelAtSlice, isAisle, zoneOf, stepGeometry, stepOverTunnel, tunnelShape, floorAt, ceilingOf, rowR, bowlLevels, bowlRing, openingRing, bowlSolids, outerFace } from './coliseum-access.js';
import { buildTower, buildPeristyle, buildEndBlock, buildBoards, buildLights, PERISTYLE } from './coliseum-parts.js';

const YARD = 0.9144;

function buildBowl(b) {
  const F = S.field;
  const P = (kk, r, y) => { const [x, z] = point(kk, r); return [x, y, z]; };
  for (let k = 0; k < N; k++) {
    const k1 = k + 1, aisle = isAisle(k), tunnel = tunnelAtSlice(k);
    const inward = outward(k + 0.5).map((v) => -v);
    // The low wall round the field (red sponsor boards in the photographs); open at the field tunnel
    if (!tunnel?.field) b.quad('cardinal', P(k, at.rIn(k), F), P(k1, at.rIn(k1), F), P(k1, at.rIn(k1), F + FRONT_WALL), P(k, at.rIn(k), F + FRONT_WALL), inward);
    for (let i = 0; i < STEPS; i++) {
      const cross = i + 1 === CROSS_AISLE;
      // An aisle is three small steps to every row, so it can be walked
      for (const j of aisle ? [0, 1, 2] : [-1]) {
        const over = stepOverTunnel(k, i, j);
        if (over === 'trench') continue; // cut away over a tunnel's open end
        const a = stepGeometry(k, i, j, 0), c = stepGeometry(k, i, j, 1);
        if (over === 'deck') { // over a tunnel, a riser stops at the tunnel's ceiling
          a.bottom = Math.max(a.bottom, ceilingOf(tunnelShape(tunnel, k), a.r0));
          c.bottom = Math.max(c.bottom, ceilingOf(tunnelShape(tunnel, k1), c.r0));
        }
        const riser = aisle || cross ? 'aisleGrey' : 'seatRed', tread = aisle || cross ? 'aisleGrey' : 'seatRedDark';
        b.quad(riser, P(k, a.r0, a.bottom), P(k1, c.r0, c.bottom), P(k1, c.r0, c.top), P(k, a.r0, a.top), inward);
        b.quad(tread, P(k, a.r0, a.top), P(k1, c.r0, c.top), P(k1, c.r1, c.top), P(k, a.r1, a.top), [0, 1, 0]);
        // Beside an aisle's lower steps, the end of the seat row next to it
        if (j >= 0 && j < 2) {
          for (const [kb, g, toward] of [[k, a, 1], [k1, c, -1]]) {
            if (isAisle(kb === k ? k - 1 : k1)) continue;
            const rowTop = stepGeometry(k, i, -1, kb === k ? 0 : 1).top, o = outward(kb), n = [-o[2] * toward, 0, o[0] * toward];
            b.quad('seatRed', P(kb, g.r0, g.top), P(kb, g.r1, g.top), P(kb, g.r1, rowTop), P(kb, g.r0, rowTop), n);
          }
        }
      }
    }
  }
  for (const t of TUNNELS) buildTunnel(b, t);
}

// One tunnel: its floor, its walls (the ends of the seat blocks beside its
// open trench, then plain walls under the seats), its ceiling, and the face
// under the first row of seats that spans it
function buildTunnel(b, t) {
  const P = (kk, r, y) => { const [x, z] = point(kk, r); return [x, y, z]; };
  const k0 = t.ks, k1 = t.ks + TUNNEL.width;
  const s0 = tunnelShape(t, k0), s1 = tunnelShape(t, k1);
  // Where the seats begin to roof it, in each slice (the first step that is a deck over it)
  const roofStart = (k, tt) => {
    for (let i = s0.first; i < STEPS; i++) for (const j of isAisle(k) ? [0, 1, 2] : [-1]) if (stepOverTunnel(k, i, j) === 'deck') return { i, j, g: stepGeometry(k, i, j, tt) };
    return null;
  };
  // Floor and ceiling across the two slices, in pieces where the floor's slope changes
  for (let k = k0; k < k1; k++) {
    const a = tunnelShape(t, k), c = tunnelShape(t, k + 1);
    const breaks = (sh) => [sh.r0, sh.rZero, sh.rOuter];
    const [ra, rc] = [breaks(a), breaks(c)];
    for (let p = 0; p < 2; p++) {
      b.quad('aisleGrey', P(k, ra[p], floorAt(a, ra[p]) + 0.01), P(k + 1, rc[p], floorAt(c, rc[p]) + 0.01), P(k + 1, rc[p + 1], floorAt(c, rc[p + 1]) + 0.01), P(k, ra[p + 1], floorAt(a, ra[p + 1]) + 0.01), [0, 1, 0]);
    }
    // The ceiling, from the first row of seats over it to the outside
    const startA = roofStart(k, 0), startC = roofStart(k, 1);
    if (!startA || !startC) continue;
    const ca = [startA.g.r0, Math.max(startA.g.r0, a.rZero), a.rOuter], cc = [startC.g.r0, Math.max(startC.g.r0, c.rZero), c.rOuter];
    for (let p = 0; p < 2; p++) {
      if (ca[p + 1] - ca[p] < 0.01 && cc[p + 1] - cc[p] < 0.01) continue;
      b.quad('aisleGrey', P(k, ca[p + 1], ceilingOf(a, ca[p + 1])), P(k + 1, cc[p + 1], ceilingOf(c, cc[p + 1])), P(k + 1, cc[p], ceilingOf(c, cc[p])), P(k, ca[p], ceilingOf(a, ca[p])), [0, -1, 0]);
    }
    // The face over the tunnel's open end, from its ceiling up to the first row's riser
    const inward = outward(k + 0.5).map((v) => -v);
    const lowA = ceilingOf(a, startA.g.r0), lowC = ceilingOf(c, startC.g.r0);
    if (startA.g.bottom > lowA || startC.g.bottom > lowC) b.quad('aisleGrey', P(k, startA.g.r0, lowA), P(k + 1, startC.g.r0, lowC), P(k + 1, startC.g.r0, Math.max(lowC, startC.g.bottom)), P(k, startA.g.r0, Math.max(lowA, startA.g.bottom)), inward);
  }
  // The two walls, each facing into the tunnel
  for (const [kb, sh, dir] of [[k0, s0, 1], [k1, s1, -1]]) {
    const o = outward(kb), n = [-o[2] * dir, 0, o[0] * dir];
    const quad = (r0, r1, y0a, y0b, y1a, y1b, layer = 'aisleGrey') => { if (y1a - y0a > 0.01 || y1b - y0b > 0.01) b.quad(layer, P(kb, r0, y0a), P(kb, r1, y0b), P(kb, r1, y1b), P(kb, r0, y1a), n); };
    let roofed = null;
    for (let i = sh.first; i < STEPS && roofed === null; i++) {
      const g = stepGeometry(kb === k0 ? k0 : k1 - 1, i, -1, kb === k0 ? 0 : 1);
      const over = stepOverTunnel(kb === k0 ? k0 : k1 - 1, i, isAisle(kb === k0 ? k0 : k1 - 1) ? 2 : -1);
      if (over === 'deck') { roofed = g.r0; break; }
      // The end of the neighbouring seat row, from the floor up to its top
      quad(g.r0, g.r1, floorAt(sh, g.r0), floorAt(sh, g.r1), Math.max(floorAt(sh, g.r0), g.top), Math.max(floorAt(sh, g.r1), g.top), 'seatRed');
    }
    if (roofed === null) roofed = rowR(kb, STEPS);
    for (const [ra, rb] of [[roofed, Math.max(roofed, sh.rZero)], [Math.max(roofed, sh.rZero), sh.rOuter]]) {
      if (rb - ra > 0.01) quad(ra, rb, floorAt(sh, ra), floorAt(sh, rb), ceilingOf(sh, ra), ceilingOf(sh, rb));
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
// except where the tower, the end blocks or the peristyle deck take over.
// It is drawn in panels of about three slices. Where the wall is tall, each
// has two rectangular openings high up, and (except beside the peristyle) a
// maroon rim with a thin yellow line under it; at street level a tunnel
// portal opens wherever a tunnel comes out (panels never break across a
// portal).
function buildOuterWall(b) {
  const skip = (k) => zoneOf(k) !== 'wall';
  const PANEL = 3, LOW = 3.6;
  // Runs of slices that have the wall, each split into panels
  const runs = [];
  const startAt = [...Array(N).keys()].find((k) => skip(k) && !skip(k + 1)) ?? -1;
  let run = null;
  for (let n = 1; n <= N; n++) {
    const k = startAt + n;
    if (!skip(k)) { if (!run) runs.push((run = [k, k + 1])); else run[1] = k + 1; } else run = null;
  }
  const panels = [];
  for (const [a, c] of runs) {
    let k = a;
    while (k < c) {
      let next = Math.min(c, k + PANEL);
      const t = tunnelAtSlice(next) && tunnelAtSlice(next - 1) === tunnelAtSlice(next) ? tunnelAtSlice(next) : null; // would break a portal
      if (t && next < c) next += 1;
      if (c - next > 0 && c - next < 2) next = c; // no sliver at the end of a run
      // Where the stand drops steeply it also curves, and a long straight panel would
      // cut in front of its top seats: there, a panel to a slice (two at a tunnel)
      const steep = Math.max(...Array.from({ length: next - k + 1 }, (_, i) => at.top(k + i))) - Math.min(at.top(k), at.top(next)) > 3;
      for (let a = k, c; steep && a < next; a = c) { c = a + (tunnelAtSlice(a) && tunnelAtSlice(a) === tunnelAtSlice(a + 1) ? 2 : 1); panels.push([a, c]); }
      if (!steep) panels.push([k, next]);
      k = next;
    }
  }
  for (const [k, k1] of panels) {
    // The wall's top at every slice boundary, always PARAPET above the top row. Most
    // panels are level; where the stand drops steeply (beside the peristyle and the
    // tower) the top slopes with it, or the crowd behind would show above the wall.
    const tops = Array.from({ length: k1 - k + 1 }, (_, i) => Math.max(1.2, at.top(k + i) + PARAPET));
    const level = Math.max(...tops) - Math.min(...tops) < 0.35;
    if (level) tops.fill(Math.max(...tops));
    const h = Math.min(...tops); // the rectangular part of the wall reaches this
    const r0 = backRadius(k), r1 = backRadius(k1);
    const [ax, az] = point(k, r0), [bx, bz] = point(k1, r1);
    const len = Math.hypot(bx - ax, bz - az);
    // Outside face: the kit puts the outside on the right of from -> to, which is from k1 to k
    const openings = h > 16 ? (k1 - k > 1 ? [0.29, 0.71] : [0.5]).map((f) => ({ at: len * f, y: h - 9.5, w: Math.min(2.6, len * (k1 - k > 1 ? 0.28 : 0.6)), h: 5.6, depth: 0.6, fill: 'shadow', reveal: 'colFacade' })) : [];
    const rim = h > LOW + 1.45 && !inZone(k, ZONES.peristyle); // everywhere but beside the peristyle, down to the tower's corners
    // Portals: along the wall (measured from k1 toward k), the slices of any tunnel coming out here
    const portals = [];
    for (let kk = k; kk < k1; kk++) {
      const t = tunnelAtSlice(kk);
      if (!t || tunnelAtSlice(kk - 1) === t) continue;
      const sa = (len * (k1 - (kk + TUNNEL.width))) / (k1 - k) + 0.25, sb = (len * (k1 - kk)) / (k1 - k) - 0.25;
      portals.push({ at: (sa + sb) / 2, y: 0, w: sb - sa, h: t.field ? TUNNEL.fieldHeight : TUNNEL.height, fill: null, depth: 0.6, reveal: 'colFacade' });
    }
    const low = Math.min(LOW, h - 0.6), band = rim ? 1.45 : 0.6; // band: the depth of the colored strip along the top
    wall(b, 'colFacade', [bx, bz], [ax, az], 0, low, portals);
    wall(b, 'colFacade', [bx, bz], [ax, az], low, h - band, openings);
    const strips = rim ? [['gold', 1.45, 1.2], ['colRim', 1.2, 0]] : [['aisleGrey', 0.6, 0]];
    const out = outward((k + k1) / 2), inward = out.map((v) => -v);
    for (let i = 0; i < k1 - k; i++) {
      // This slice's piece of the panel's straight outside face, and of its top
      const on = (n) => [ax + ((bx - ax) * n) / (k1 - k), az + ((bz - az) * n) / (k1 - k)];
      const [px, pz] = on(i), [qx, qz] = on(i + 1), hp = tops[i], hq = tops[i + 1];
      if (!level) b.quad('colFacade', [qx, h - band, qz], [px, h - band, pz], [px, hp - band, pz], [qx, hq - band, qz], out);
      for (const [layer, from, to] of strips) b.quad(layer, [qx, hq - from, qz], [px, hp - from, pz], [px, hp - to, pz], [qx, hq - to, qz], out);
      // Inside: the parapet behind the top row, and the cap
      const [tx, tz] = point(k + i, at.rTop(k + i)), [ux, uz] = point(k + i + 1, at.rTop(k + i + 1));
      b.quad('aisleGrey', [tx, at.top(k + i), tz], [ux, at.top(k + i + 1), uz], [ux, hq, uz], [tx, hp, tz], inward);
      b.quad('aisleGrey', [tx, hp, tz], [ux, hq, uz], [qx, hq, qz], [px, hp, pz], [0, 1, 0]);
    }
    // Where the wall stops beside a zone, close its end
    for (const [kk, r, nb, end] of [[k, r0, k - 1, tops[0]], [k1, r1, k1, tops[tops.length - 1]]]) {
      if (!skip(nb)) continue;
      const [px, pz] = point(kk, at.rTop(kk)), [qx, qz] = point(kk, r);
      const o = outward(kk), side = kk === k ? [o[2], 0, -o[0]] : [-o[2], 0, o[0]];
      b.quad('colFacade', [px, 0, pz], [qx, 0, qz], [qx, end, qz], [px, end, pz], side);
      // Beside the peristyle the wall stands inside the top row: close the slot between it and its neighbor from this side too
      if (r < at.rTop(kk)) b.quad('colFacade', [px, 0, pz], [qx, 0, qz], [qx, end, qz], [px, end, pz], side.map((v) => -v));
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
  // Walking: the bowl is one sunken place (its floor is the field) holding
  // every level inside it: the seats, the aisles' small steps, the tunnels'
  // floors and the seats roofing them (coliseum-access.js). What blocks: the
  // structure behind the top row (solid above each tunnel's ceiling), the
  // tunnels' walls, the deck railing with a gap at every aisle, the
  // peristyle's piers.
  const ring = bowlRing();
  const walk = [{ ring, y: S.field, cut: true }, { ring, below: true, levels: bowlLevels }];
  // On the corner map: the whole stadium inside its outside faces, as before
  const plan = Array.from({ length: N }, (_, k) => { const [x, z] = point(k, outerFace(k, k)); return { x, z }; });
  return { height: PERISTYLE.cauldronTop, collision: [...bowlSolids(), ...peristyle.piers, ...tower.extra], walk, paved: [...peristyle.paved, ring], minimap: [plan] };
}

// The bowl's opening at street level (scene points): inside it, the ground is
// not drawn over the bowl. It follows where the seats rise through the
// street (at the east end, the top row: the deck covers the rest) and
// reaches out along every tunnel to its portal.
export const coliseumOpening = () => openingRing();
