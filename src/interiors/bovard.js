// Inside Bovard Auditorium (usc/ADM): the two entries from the tower, the
// lobby, the hall with its 514 orchestra seats, and the stage.
//
// What it is based on:
//   * The walls, the stage's edge, every row and seat of the orchestra and the
//     balconies' curves follow the hall's own house diagrams and stage plan;
//     the slope of the floor and the balconies' heights a section drawing.
//   * Colors, the pointed arch over the stage, the lattice screens, the timber
//     ceiling, the wood slats and the lobby are from photographs.
// What is guessed or made up:
//   * The balconies can be seen but not reached: no source shows their stairs,
//     and the doors marked stairs at the lobby's ends are made up.
//   * The sizes of the windows, screens and arch are judged by eye.
//   * The lobby's far ends, and at which end its big counter stands.
//   * The floor is one even slope; the lobby's doors, the control booth and the
//     slats are straight. The ceiling under the balcony is a little higher than
//     it is, and the lobby's is flat.
//   * The ramps up to the stage are simplified from a railed walkway.
//   * The red curtain is open, in white light; in photos it is often lit red.
//   * The entries' stone, and everything in the passage behind the stage.
//   * The wheelchair places are left as open floor.
//
// All numbers are meters in the building's frame: x runs from the stage (west)
// to the tower (east), z across. The hall is the same on both sides of its
// axis, so most places are given as v, the distance from it, and a side s (-1
// or 1). The rows, the stage's edge and the balconies are arcs round one point O.
import { createKit, finishPlan, insideDoors, outsideDoors, STEEL, LIGHT, LAMP } from './kit.js';
import { createDining, ceilingOver } from './dining.js';
import { lectern } from './furniture.js';
import { PICTURES } from './textures.js';

const PLACE = { x: -11, z: -44, angle: -0.4885 }, NAME = 'Bovard Auditorium';
// y: the floor inside; the ground outside is at 0
const DOORS = [
  { x: 11.22, z: 0.74, in: [-1, 0], out: 2.6, inside: 1.4, y: 0 },
  { x: 11.22, z: -1.89, in: [-1, 0], out: 2.6, inside: 1.4, y: 0 },
  { x: -8.16, z: -14.3, in: [0, 1], out: 1.15, inside: 1.6, y: -1.87 },
  { x: -8.16, z: 13.26, in: [0, -1], out: 1.3, inside: 1.6, y: -1.87 },
  { x: -23.64, z: 13.2, in: [0, -1], out: 1.05, inside: 1.4, y: -1.47 },
];

const O = { x: -26.8, z: -0.52 }, SIDES = [-1, 1];
const HALF = 13.4; // from the axis to the hall's side walls
const LOW = -2.25, STAGE = -1.47, DEEP = -2.3; // the front floor, the stage, and how far down walls go
const SLOPE = { top: 2.9, foot: -10.4 };
const LOBBY = 3.2, SOFFIT = 2.9, TOP = 14.3, REAR_TOP = 15.3, SHELF = 6.9; // ceilings; SHELF: the top of the screens
const LIP = { r: 14.2, half: 0.625 }, FRONT = -17.55, BACK = -18.95; // the stage's edge; the wall round the stage's opening, front and back
const REAR = 8.5; // the lobby's street wall, and the balconies' back wall

const PLASTER = '#d9c3a0', FRONTS = '#d8c6ac', SCREEN = '#7a5a3c', RED = '#8e1318', RED_FOLD = '#6d0d12', DRAPE = '#3a3b3d', DRAPE_FOLD = '#2c2d2f';
const BOARDS = '#2b2a2e', LIP_WOOD = '#7a3a20', TIMBER = '#33261c', SLATS = '#a2492b', SEAT = '#a81f24', SHELL = '#17181a', ARM = '#b98046';
const AISLE = '#a8713c', CONCRETE = '#8a8375', LOBBY_CARPET = '#a8603a', LOBBY_WALL = '#e1c9a0', CHERRY = '#8a3a1e', STONE = '#857d70', PALE = '#cdbb9c', GLASS = '#e8c48a', DARK_STAGE = '#242427';

// ---------- the seats: 15 rows, C to S (without I and O) ----------
const PITCH = 0.53, CENTER = [15, 18, 19, 20, 19, 20, 19, 18, 17, 16, 15, 16, 15, 16, 17];
// Row: [seats in each side block, the angle at which it starts]. Rows 6 to 8 have none: the way to the side exits
const SIDE = { 0: [8, 0.3556], 1: [8, 0.3576], 2: [9, 0.3581], 3: [10, 0.3554], 4: [11, 0.3457], 5: [12, 0.3328], 9: [12, 0.2408], 10: [12, 0.2252], 11: [12, 0.2149], 12: [11, 0.2083], 13: [11, 0.2078], 14: [11, 0.207] };
const radius = (i) => 15.33 + 0.917 * i, half = (i) => (CENTER[i] * PITCH) / 2 / radius(i);
const outer = (i) => SIDE[i]?.[1] ?? SIDE[5][1] + ((SIDE[9][1] - SIDE[5][1]) * (i - 5)) / 4; // the aisle's far edge
const middle = (i) => (half(i) + outer(i)) / 2;

const hallY = (x) => LOW * Math.max(0, Math.min(1, (SLOPE.top - x) / (SLOPE.top - SLOPE.foot)));
const P = (r, p) => [O.x + r * Math.cos(p), O.z + r * Math.sin(p)];
const at = (s, v) => O.z + s * v;
const xAt = (r, v) => O.x + Math.sqrt(r * r - v * v);
const slices = (from, to, n) => Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]);
const head = (u) => 0.82 * Math.sqrt(Math.max(0, 1 - u * u)) + 0.18 * (1 - Math.abs(u)); // a low pointed arch: u -1..1 across it, 0..1 up

export function buildBovard() {
  const kit = createKit({ levels: [[0, LOBBY]] }), d = createDining(kit), { b, wallRun, shutDoor, walk } = kit;
  const solid = { solid: true }, upright = { top: false, under: false };
  const exit = (x, y, z, nx, nz) => b.picture(PICTURES.exit, x + nx * 0.04, y, z + nz * 0.04, nx, nz, 0.5, 0.25);
  const lamp = (x, z, y, r = 0.1) => b.cylinder('plain', x, z, r, y - 0.02, y, LIGHT, { segments: 8, glow: true, top: false, sides: false });
  // A flat face seen from both sides, one color
  const flat = (points, color, shade = 1, material = 'plain') => d.sheet(material, points, points.map(([x, y, z]) => [(x + z) / 1.6, y / 1.6]), color, shade);
  // A floor covering: ring of [x, z], lying on the hall's slope (or at y(x))
  function laid(material, ring, color, y = (x) => hallY(x) + 0.012) {
    let area = 0; ring.forEach(([x, z], i) => { const [u, w] = ring[(i + 1) % ring.length]; area += x * w - u * z; });
    const points = area > 0 ? [...ring].reverse() : ring;
    b.quad(material, points.map(([x, z]) => [x, y(x), z]), points.map(([x, z]) => [x / 1.2, z / 1.2]), color, 1);
  }
  const across = (x0, x1, v = HALF) => [[x0, at(-1, v)], [x0, at(1, v)], [x1, at(1, v)], [x1, at(-1, v)]];
  // A hanging curtain in folds. put: from d.at, hanging from b = e0 to e1 and bulging toward +a
  function curtain(put, e0, e1, y0, y1, { color = RED, fold = RED_FOLD, pitch = 0.22, depth = 0.14 } = {}) {
    slices(e0, e1, Math.max(2, Math.round((e1 - e0) / pitch))).forEach(([c0, c1], i) => put('carpet', 0, i % 2 ? depth * 0.55 : depth, y0, y1, c0, c1, i % 2 ? fold : color, upright));
  }
  // A black handrail through points [x, z, height of the floor]. It blocks, from `down` (or the floor) up
  function rail(points, down = null) {
    points.forEach(([x, z, y], i) => {
      b.box('plain', x - 0.02, x + 0.02, y, y + 0.9, z - 0.02, z + 0.02, SHELL, upright);
      const q = points[i + 1]; if (!q) return;
      for (const h of [0.5, 0.9]) d.beam([x, y + h, z], [q[0], q[2] + h, q[1]], 0.04, 0.04, SHELL);
      const l = Math.hypot(q[0] - x, q[1] - z), ox = (-(q[1] - z) / l) * 0.03, oz = ((q[0] - x) / l) * 0.03;
      b.block([[x - ox, z - oz], [q[0] - ox, q[1] - oz], [q[0] + ox, q[1] + oz], [x + ox, z + oz]], down ?? Math.min(y, q[2]) - 0.1, (y + q[2]) / 2 + 0.9);
    });
  }
  // A pointed shape on a wall face at (x, z) looking toward (nx, nz)
  const onWall = (x, z, nx, nz) => (u, y, out) => [x + nz * u + nx * out, y, z - nx * u + nz * out];
  function pointed(p, w, y0, spring, y1, out, color, shade = 1) {
    const line = [[-w / 2, y0], [w / 2, y0], ...Array.from({ length: 13 }, (_, k) => { const u = Math.cos((k / 12) * Math.PI); return [(u * w) / 2, spring + (y1 - spring) * head(u)]; })];
    b.quad('plain', line.map(([u, y]) => p(u, y, out)), line.map(() => [0, 0]), color, shade);
  }
  function gothicWindow(x, z, nx, nz, w, y0, y1, { glass = GLASS, lights = 4, bars = true } = {}) {
    const p = onWall(x, z, nx, nz), rise = w * 0.7, spring = y1 - rise, wide = w / lights;
    const strip = (u0, h0, u1, h1, thick, color, out = 0.05) => { const l = Math.hypot(u1 - u0, h1 - h0), ox = (-(h1 - h0) / l) * (thick / 2), oy = ((u1 - u0) / l) * (thick / 2); b.quad('plain', [p(u0 - ox, h0 - oy, out), p(u1 - ox, h1 - oy, out), p(u1 + ox, h1 + oy, out), p(u0 + ox, h0 + oy, out)], [[0, 0], [1, 0], [1, 1], [0, 1]], color, 1); };
    pointed(p, w + 0.7, y0 - 0.3, spring, y1 + 0.35, 0.015, PALE); pointed(p, w + 0.2, y0 - 0.1, spring, y1 + 0.1, 0.025, '#9c8767'); pointed(p, w, y0, spring, y1, 0.035, glass);
    if (bars) for (let y = y0 + 0.45; y < spring; y += 0.45) strip(-w / 2, y, w / 2, y, 0.025, '#8d7650', 0.045);
    for (let i = 0; i < lights; i++) {
      const u = -w / 2 + i * wide;
      if (i) strip(u, y0, u, spring + rise * head((2 * u) / w), 0.1, '#7d694c');
      strip(u, spring, u + wide / 2, spring + wide * 0.8, 0.08, '#7d694c'); strip(u + wide / 2, spring + wide * 0.8, u + wide, spring, 0.08, '#7d694c');
    }
  }

  // ---------- floors ----------
  const xz = (ring) => ring.map(([x, z]) => ({ x, z }));
  // Everything west of the lobby is below the ground: the slope, and on it the stage
  walk.push({ ring: xz([[-25.9, -14.2], [-25.9, 13.15], [SLOPE.top, 13.15], [SLOPE.top, -14.2]]), ramp: { from: { x: SLOPE.top, z: O.z }, to: { x: SLOPE.foot, z: O.z }, y0: 0, y1: LOW }, cut: true });
  laid('plain', across(SLOPE.foot, SLOPE.top), CONCRETE, hallY); laid('plain', across(FRONT, SLOPE.foot), CONCRETE, hallY); laid('carpet', across(SLOPE.top, 3.8), AISLE, () => 0);

  const raised = (ring) => walk.push({ ring: xz(ring), y: STAGE, below: true });
  const boards = (ring) => b.prism('plain', ring, STAGE - 0.1, STAGE, BOARDS, { sides: false, under: false });
  const lip = slices(-LIP.half, LIP.half, 16);
  const apron = [[BACK, at(-1, 8.68)], [FRONT, at(-1, 8.68)], ...lip.map(([p]) => P(LIP.r, p)), P(LIP.r, LIP.half), [FRONT, at(1, 8.68)], [BACK, at(1, 8.68)]];
  raised(across(-25.8, -18.5, 8.25)); raised(apron); raised([[-25.2, 7.4], [-25.2, 13.1], [-22.4, 13.1], [-22.4, 7.4]]);
  boards(across(-25.68, BACK, 8.15)); boards(apron); boards([[-25.05, 7.6], [-25.05, 13], [-22.5, 13], [-22.5, 7.6]]);
  for (const [p0, p1] of lip) b.prism('wood', [P(LIP.r - 0.06, p0), P(LIP.r - 0.06, p1), P(LIP.r + 0.01, p1), P(LIP.r + 0.01, p0)], DEEP, STAGE + 0.005, LIP_WOOD, { under: false });
  for (const s of SIDES) {
    const edge = [[-15.28, at(s, 8.3)], [-12, at(s, 11.59)], [-12, at(s, 12.38)]], foot = hallY(-9);
    // The way along the screen, and the ramp down from it
    raised([[FRONT, at(s, 8.68)], [FRONT, at(s, 8)], [-16, at(s, 7.9)], edge[0], edge[1], [-12, at(s, HALF)], [-12.85, at(s, HALF)]]);
    boards([[FRONT, at(s, 8.68)], edge[0], edge[1], [-12, at(s, HALF)], [-12.85, at(s, HALF)]]);
    const ramp = [[-12.05, at(s, 12.4)], [-12.05, at(s, HALF)], [-9, at(s, HALF)], [-9, at(s, 12.4)]];
    walk.push({ ring: xz(ramp), ramp: { from: { x: -12, z: at(s, 12.9) }, to: { x: -9, z: at(s, 12.9) }, y0: STAGE, y1: foot }, below: true });
    laid('plain', ramp, BOARDS, (x) => STAGE + ((foot - STAGE) * (x + 12)) / 3 + 0.008);
    for (const [p, q] of [[edge[0], edge[1]], [edge[1], edge[2]]]) flat([[p[0], DEEP, p[1]], [q[0], DEEP, q[1]], [q[0], STAGE, q[1]], [p[0], STAGE, p[1]]], LIP_WOOD, 0.9, 'wood');
    flat([[-12, DEEP, at(s, 12.4)], [-9, DEEP, at(s, 12.4)], [-9, foot, at(s, 12.4)], [-12, STAGE, at(s, 12.4)]], LIP_WOOD, 0.85, 'wood');
    rail(edge.map(([x, z]) => [x, z, STAGE]), DEEP);
    rail([0, 1, 2, 3].map((i) => [-12 + i, at(s, 12.38), STAGE + ((foot - STAGE) * i) / 3]), DEEP);

    // Carpet down the two aisles, across to the side exits, and behind the rows
    const inner = (i) => P(radius(i), s * half(i)), far = (i) => P(radius(i), s * outer(i));
    for (let i = 0; i < 14; i++) laid('carpet', [inner(i), far(i), far(i + 1), inner(i + 1)], AISLE);
    laid('carpet', [P(LIP.r + 0.05, s * half(0)), P(LIP.r + 0.05, s * outer(0)), far(0), inner(0)], AISLE);
    laid('carpet', [inner(14), far(14), [1.9, at(s, 5.95)], [1.9, at(s, 4.65)]], AISLE);
    laid('carpet', [[1.9, at(s, 4.65)], [1.9, at(s, 11.95)], [SLOPE.top, at(s, 11.95)], [SLOPE.top, at(s, 4.65)]], AISLE);
    for (const [p0, p1] of slices(0.3, 0.585, 6)) laid('carpet', [P(20.6, s * p0), P(20.6, s * p1), P(22.6, s * p1), P(22.6, s * p0)], AISLE);
    for (const [r, from, to] of [[22.7, 0.25, 0.5], [20.45, 0.34, 0.6]]) rail(Array.from({ length: 6 }, (_, i) => { const [x, z] = P(r, s * (from + ((to - from) * i) / 5)); return [x, z, hallY(x)]; }));
  }

  // ---------- the 514 seats ----------
  function row(i, count, start, s) { // start: the angle of its first end; s: its side, or 0 in the middle
    const r = radius(i), step = PITCH / r, sign = s || 1;
    for (let k = 0; k < count; k++) {
      const p = sign * (start + (k + 0.5) * step), [x, z] = P(r, p), y = hallY(x), put = d.at(x, z, p + Math.PI);
      const panel = (a, y0, y1, to) => b.quad('plain', [[0.23 * to, y0], [-0.23 * to, y0], [-0.23 * to, y1], [0.23 * to, y1]].map(([e, h]) => { const [u, w] = put.spot(a, e); return [u, y + h, w]; }), [[0, 0], [1, 0], [1, 1], [0, 1]], SHELL, 1);
      put('carpet', -0.2, 0.2, y + 0.36, y + 0.45, -0.23, 0.23, SEAT, { under: false });
      put('carpet', -0.27, -0.2, y + 0.38, y + 0.9, -0.23, 0.23, SEAT, { under: false });
      put('wood', -0.2, 0.16, y + 0.56, y + 0.61, 0.235, 0.29, ARM, { under: false });
      panel(-0.28, 0.02, 0.88, -1); panel(0.19, 0.02, 0.36, 1); // the black shell, behind and below
      const end = s ? s * (start - 0.45 / r) : Math.sign(p || 1) * (half(i) + 0.45 / r); // in by the nearer aisle
      kit.seat(x, z, -Math.cos(p), -Math.sin(p), { y, room: 'Auditorium', via: [P(r - 0.42, end), P(r - 0.42, p)] });
    }
    for (let k = 0; k < count; k += 5) {
      const p0 = sign * (start + k * step), p1 = sign * (start + Math.min(count, k + 5) * step), y = hallY(P(r, (p0 + p1) / 2)[0]);
      b.block([P(r - 0.22, p0), P(r - 0.22, p1), P(r + 0.29, p1), P(r + 0.29, p0)], y - 0.3, y + 0.88);
    }
  }
  CENTER.forEach((count, i) => { row(i, count, -half(i), 0); if (SIDE[i]) for (const s of SIDES) row(i, ...SIDE[i], s); });

  // ---------- the hall's walls ----------
  const plan = (points, s) => points.map(([x, v]) => [x, at(s, v)]);
  for (const s of SIDES) {
    const side = (x0, x1, y0, y1, color) => b.box('plain', x0, x1, y0, y1, at(s, HALF), at(s, HALF + 0.3), color, solid);
    side(FRONT, 3.8, DEEP, LOBBY, PLASTER); side(3.8, REAR + 0.2, -0.1, LOBBY, LOBBY_WALL); side(FRONT, REAR + 0.2, LOBBY, REAR_TOP, PLASTER);
    for (const [x, w, y0, y1, lights] of [[-9.2, 3.2, 4.2, 11.5, 4], [-15.2, 2.6, 7.5, 11.3, 4], [1, 1.4, 10.7, 12.6, 3]]) gothicWindow(x, at(s, HALF), 0, -s, w, y0, y1, { lights });

    // The side exits, in pointed stone frames
    const face = at(s, HALF), p = onWall(-8.16, face, 0, -s);
    pointed(p, 2.4, DEEP, -0.1, 1.23, 0.015, PALE); pointed(p, 1.8, DEEP, -0.2, 0.9, 0.03, '#a8957a');
    shutDoor(-8.16, face - s * 0.03, 0, -s, { y: -1.87, w: 1.2, h: 2.2, color: CHERRY }); exit(-8.16, 1.45, face, 0, -s);

    // The slats at the back of the side blocks, with the elevator and a corridor behind them
    b.box('wood', -6.95, 3.6, DEEP, SOFFIT, at(s, 11.95), at(s, HALF), '#5b2716', { solid: true, under: false });
    for (let x = -6.9; x < 3.5; x += 0.2) b.box('wood', x, x + 0.1, hallY(x) - 0.03, SOFFIT, at(s, 11.95), at(s, 11.86), SLATS, upright);

    // The wall at the back, with the door to the lobby and a curtain
    wallRun('z', 3.6, 3.8, 0, LOBBY, ...(s > 0 ? [at(1, 4.65), at(1, HALF)] : [at(-1, HALF), at(-1, 4.65)]), [{ at: at(s, 10.7), w: 1.8, h: 2.2, frame: CHERRY }], LOBBY_WALL);
    for (const e of [-1, 1]) b.box('wood', 3.8, 3.85, 0.02, 2.2, at(s, 10.7) + e * 0.94, at(s, 10.7) + e * 1.8, CHERRY); // its leaves, open
    exit(3.6, 2.55, at(s, 10.7), -1, 0);
    curtain(d.at(3.6, at(s, 6.9), Math.PI), -1.7, 1.7, 0.03, 2.8);

    // ---------- the wall round the stage, and the lattice screens ----------
    b.prism('plain', plan([[FRONT, 7], [BACK, 5.79], [BACK, HALF + 0.3], [FRONT, HALF + 0.3]], s), DEEP, SHELF, PALE, solid);
    const pier = d.at((FRONT + BACK) / 2, at(s, 6.395), Math.atan2(-s * 1.4, 1.21));
    for (const e of [-0.85, -0.28, 0.28, 0.85]) pier('plain', 0, 0.06, STAGE, 5.45, e - 0.04, e + 0.04, '#a8957a', upright);
    for (const y of [-1.4, 0.8, 3, 5.2]) pier('plain', 0, 0.09, y, y + 0.14, -0.9, 0.9, '#b9a687');
    b.prism('plain', plan([[FRONT, 8.68], [-12.85, HALF], [FRONT, HALF]], s), DEEP, SHELF, PLASTER, solid);
    const screen = d.at((FRONT - 12.85) / 2, at(s, (8.68 + HALF) / 2), Math.atan2(-s * 4.7, 4.72)), wide = 6.3, bay = wide / 9, tier = 1.15;
    const bar = (e0, y0, e1, y1) => { const l = Math.hypot(e1 - e0, y1 - y0), oe = (-(y1 - y0) / l) * 0.04, oy = ((e1 - e0) / l) * 0.04; flat([[e0 - oe, y0 - oy], [e1 - oe, y1 - oy], [e1 + oe, y1 + oy], [e0 + oe, y0 + oy]].map(([e, y]) => { const [x, z] = screen.spot(0.07, e); return [x, y, z]; }), SCREEN); };
    screen('plain', 0, 0.03, 2, 5.45, -wide / 2, wide / 2, '#24170f');
    for (let i = 0; i <= 9; i++) screen('plain', 0.03, 0.15, 1.9, 5.5, -wide / 2 + i * bay - 0.05, -wide / 2 + i * bay + 0.05, '#a98a63', upright);
    for (let j = 0; j <= 3; j++) screen('plain', 0.03, 0.12, 2 + j * tier - 0.05, 2 + j * tier + 0.05, -wide / 2, wide / 2, '#a98a63');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { // a diamond and a cross in every bay
      const e = -wide / 2 + i * bay, y = 2 + j * tier, m = e + bay / 2, h = y + tier / 2;
      bar(e, h, m, y + tier); bar(m, y + tier, e + bay, h); bar(e + bay, h, m, y); bar(m, y, e, h); bar(e, y, e + bay, y + tier); bar(e, y + tier, e + bay, y);
    }
    for (const e of [-2.6, -1.3, 0, 1.3, 2.6]) { screen('plain', 0, 0.12, 1.66, 1.74, e - 0.1, e + 0.1, LAMP, { glow: true }); screen('plain', 0, 0.01, 0.5, 1.66, e - 0.22, e + 0.22, '#f0dcb8', { glow: true }); }
    cornice(screen, 6.5);
    gothicWindow(FRONT, at(s, 11), 1, 0, 2.2, 7.7, 10.8, { glass: '#a98c62', bars: false });
    flat([[FRONT, SHELF, at(s, 7)], [FRONT, SHELF, at(s, HALF)], [FRONT, TOP, at(s, HALF)], [FRONT, TOP, at(s, 7)]], PLASTER, 0.92);
  }
  // The band of pierced stone along the top of the screens and over the stage
  function cornice(put, length) {
    const n = Math.round(length / 0.7), step = length / n;
    put('plain', 0, 0.2, 5.45, SHELF, -length / 2, length / 2, '#b99b72'); put('plain', 0, 0.36, 6.55, 6.68, -length / 2, length / 2, '#cbb088');
    for (let i = 0; i <= n; i++) {
      const e = -length / 2 + i * step;
      if (i < n) put('plain', 0.2, 0.21, 5.7, 6.4, e + 0.12, e + step - 0.12, '#3a2a1c', upright);
      put('plain', 0.2, 0.34, 5.3, 6.55, e - 0.05, e + 0.05, '#cbb088', { top: false }); put('plain', 0.12, 0.24, SHELF, SHELF + 0.32, e - 0.05, e + 0.05, '#cbb088', { under: false });
    }
  }
  cornice(d.at(FRONT, O.z), 13.6);
  b.box('plain', BACK, FRONT, 6.6, SHELF, at(-1, 7), at(1, 7), PALE); b.box('plain', BACK - 0.04, BACK, 5.45, 12, at(-1, 8.15), at(1, 8.15), DARK_STAGE);
  // The pointed arch, stepping back in three bands to a paneled head
  const arch = (h, crown) => Array.from({ length: 21 }, (_, k) => { const u = -Math.cos((k / 20) * Math.PI); return [at(1, u * h), SHELF + (crown - SHELF) * head(u)]; });
  const bands = [[FRONT, arch(7, 11.6)], [-18, arch(6.4, 11)], [-18.5, arch(6, 10.6)]], on = (x, [z, y]) => [x, y, z];
  for (let k = 0; k < 20; k++) {
    const [, first] = bands[0];
    flat([on(FRONT, first[k]), on(FRONT, first[k + 1]), [FRONT, TOP, first[k + 1][0]], [FRONT, TOP, first[k][0]]], PLASTER, 0.92);
    bands.forEach(([x, line], i) => {
      const next = bands[i + 1], deep = next?.[0] ?? -18.9;
      flat([on(x, line[k]), on(x, line[k + 1]), on(deep, line[k + 1]), on(deep, line[k])], PALE, 0.76);
      if (next) flat([on(deep, line[k]), on(deep, line[k + 1]), on(deep, next[1][k + 1]), on(deep, next[1][k])], '#e2cdaa', 1);
    });
  }
  flat(arch(6, 10.6).map((q) => on(-18.9, q)), '#4a2418');
  for (let i = 0; i < 15; i++) { const v = (i - 7) * 0.76; b.box('plain', -18.9, -18.7, SHELF, SHELF + 3.7 * head(v / 6) - 0.12, at(1, v - 0.2), at(1, v + 0.2), '#ead3ac', { under: false }); }
  b.box('plain', -18.4, -18.3, SHELF, SHELF + 0.06, at(-1, 5.8), at(1, 5.8), '#ffc27a', { glow: true });

  // ---------- the stage ----------
  const dark = (x0, x1, y0, z0, z1) => b.box('plain', x0, x1, y0, 12, z0, z1, DARK_STAGE, solid);
  dark(-25.86, -25.68, DEEP, -14.22, 13.2); dark(-25.68, BACK, DEEP, -14.22, -8.67); dark(-22.5, BACK, DEEP, 7.63, 13.2); dark(-25.68, -25.05, DEEP, 7.63, 13.2); dark(-25.05, -22.5, 1.72, 7.63, 7.93);
  kit.room(-25.68, BACK, -8.67, 7.63, { y: STAGE, ceiling: 12 - STAGE, floor: null, ceilingColor: '#1b1b1d' });
  curtain(d.at(-25.3, O.z), -8.1, 8.1, STAGE, 6.5, { color: '#55575a', fold: '#45474a', pitch: 0.4 }); b.blockBox(-25.68, -25.15, DEEP, 6.5, at(-1, 8.12), at(1, 8.12));
  for (const s of SIDES) {
    for (const x of [-20.6, -22.3]) { curtain(d.at(x, at(s, 5.9)), -0.9, 0.9, STAGE, 6.5, { color: DRAPE, fold: DRAPE_FOLD, depth: 0.12 }); b.blockBox(x, x + 0.12, STAGE, 6.5, at(s, 5), at(s, 6.8)); }
    curtain(d.at(-19.3, at(s, 5.25)), -0.65, 0.65, STAGE, 5.6, { pitch: 0.16, depth: 0.28 }); b.blockBox(-19.3, -19.02, STAGE, 5.6, at(s, 4.6), at(s, 5.9));
  }
  lectern(kit.facingX(STAGE), -15, 4.6, { length: 0.8, wood: true });
  // Lights on a truss, and the column of speakers
  for (const x of [-16, -15.6]) for (const y of [7, 7.55]) b.box('plain', x - 0.03, x + 0.03, y, y + 0.06, at(-1, 6.8), at(1, 6.8), SHELL);
  slices(-6.8, 6.8, 16).forEach(([v0, v1], i) => { for (const x of [-16, -15.6]) d.beam([x, i % 2 ? 7.03 : 7.58, at(1, v0)], [x, i % 2 ? 7.58 : 7.03, at(1, v1)], 0.03, 0.03, SHELL); });
  for (let i = 0; i < 8; i++) { const z = at(1, -6.1 + i * 1.743); b.box('plain', -15.95, -15.65, 6.55, 6.95, z - 0.14, z + 0.14, SHELL); b.box('plain', -15.92, -15.68, 6.53, 6.55, z - 0.1, z + 0.1, '#ffd9a0', { glow: true }); }
  for (const v of [-6, -2, 2, 6]) b.box('plain', -15.82, -15.78, 7.6, TOP, at(1, v) - 0.02, at(1, v) + 0.02, SHELL, upright);
  b.box('plain', -15.25, -14.75, 5.5, 8.5, O.z - 0.25, O.z + 0.25, SHELL); b.box('plain', -15.03, -14.97, 8.5, TOP, O.z - 0.03, O.z + 0.03, SHELL, upright);

  // The passage behind it, to the loading door
  kit.room(-25.05, -22.5, 7.63, 13, { y: STAGE, ceiling: 3.2, floor: null });
  b.box('plain', -25.05, -22.5, DEEP, 12, 13, 13.2, '#a3a19b', solid);
  for (const [x0, x1] of [[-25.05, -25.03], [-22.52, -22.5]]) b.box('plain', x0, x1, STAGE, 1.73, 7.64, 13, '#a3a19b');
  for (const x of [-24.22, -23.06]) shutDoor(x, 13, 0, -1, { y: STAGE, w: 1.1, h: 2.2, color: STEEL });
  exit(-23.64, 1.2, 13, 0, -1); kit.light(-23.78, 10.4, 1.73, 0.5, 1.2);
  for (const z of [9.4, 10.6]) { b.box('plain', -25.05, -24.45, STAGE, -0.67, z, z + 1, '#1c1d20', solid); b.box('plain', -25.05, -24.44, -0.95, -0.91, z, z + 1, STEEL); }

  // ---------- the ceiling and its timber ----------
  kit.room(FRONT, 2.15, at(-1, HALF), at(1, HALF), { ceiling: TOP, floor: null, ceilingColor: '#84786a' });
  flat([[2.15, TOP, at(-1, HALF)], [2.15, TOP, at(1, HALF)], [6.5, REAR_TOP, at(1, HALF)], [6.5, REAR_TOP, at(-1, HALF)]], '#e2d2b4');
  b.box('plain', 6.5, REAR, REAR_TOP, REAR_TOP + 0.02, at(-1, HALF), at(1, HALF), '#e2d2b4', { sides: false, top: false, glow: true });
  for (const x of [1.89, -4.62, -11.13]) b.box('wood', x - 0.3, x + 0.3, 13.4, TOP, at(-1, HALF), at(1, HALF), TIMBER, { top: false });
  for (let i = 0; i < 14; i++) {
    const v = ((i + 1) * 2 * HALF) / 15 - HALF;
    b.box('wood', FRONT, 1.89, 13.85, TOP, at(1, v) - 0.125, at(1, v) + 0.125, '#3d2d21', { top: false });
    if (i % 2) for (const x of [-14.3, -7.9, -1.4]) lamp(x, at(1, v - 0.9), TOP, 0.13);
  }
  for (const s of SIDES) for (const x of [-4.62, -11.13]) { // posts, their curved brackets and the corbels under them
    b.box('wood', x - 0.3, x + 0.3, 9.4, 13.4, at(s, HALF), at(s, 13), TIMBER); b.box('wood', x - 0.22, x + 0.22, 8.8, 9.4, at(s, HALF), at(s, 12.9), '#5a4028'); b.box('wood', x - 0.12, x + 0.12, 8.5, 8.8, at(s, HALF), at(s, 13.1), '#5a4028');
    const curve = (k) => { const t = (k / 6) * (Math.PI / 2); return [x, 9.8 + 3.5 * Math.sin(t), at(s, 13.1 - 3 * (1 - Math.cos(t)))]; };
    for (let k = 0; k < 6; k++) d.beam(curve(k), curve(k + 1), 0.46, 0.42, TIMBER, 'wood');
  }

  // ---------- the balconies: seen, never entered ----------
  const FULL = slices(-HALF - 0.05, HALF + 0.05, 20), SEATED = [...slices(-HALF, -5.7, 7), ...slices(-4.4, 4.4, 8), ...slices(5.7, HALF, 7)]; // the aisles left open
  // A strip between two arcs (r1 null: back to the rear wall)
  const strip = (material, r0, r1, y0, y1, color, options, spans = FULL) => { for (const [v0, v1] of spans) { const x1 = (v) => (r1 === null ? REAR : xAt(r1, v)); b.prism(material, [[xAt(r0, v0), at(1, v0)], [xAt(r0, v1), at(1, v1)], [x1(v1), at(1, v1)], [x1(v0), at(1, v0)]], y0, y1, color, options); } };
  const under = { sides: false, top: false, glow: true }, over = { under: false };
  function balcony({ soffit, top, rows, walkway, upper }) {
    const tiers = [...rows.map((y, j) => [25.72 + 0.82 * j, y, true]), [30.865, walkway, false], ...upper.map((y, k) => [31.93 + 0.82 * k, y, true])];
    tiers.forEach(([r, y, seats], i) => {
      const r0 = i === 0 ? 25.1 : seats ? r - 0.42 : 30.22, r1 = i === tiers.length - 1 ? null : seats ? r + 0.4 : 31.51;
      strip('carpet', r0, r1, Math.max(soffit(r) + 0.02, y - 0.6), y, '#6f665a', over);
      if (!seats) return;
      strip('carpet', r - 0.2, r + 0.2, y + 0.34, y + 0.45, SEAT, over, SEATED); strip('carpet', r + 0.2, r + 0.27, y + 0.38, y + 0.9, SEAT, over, SEATED); strip('plain', r + 0.27, r + 0.29, y + 0.05, y + 0.88, SHELL, upright, SEATED);
    });
    const y0 = soffit(25);
    strip('plain', 24.97, 25.12, y0, top, FRONTS, over); strip('plain', 24.88, 24.97, y0, y0 + 0.14, '#c2ad8e'); strip('plain', 24.9, 25.18, top, top + 0.06, '#e9dcc4'); strip('plain', 24.99, 25.02, top + 0.17, top + 0.2, SHELL);
    for (let v = -12.6; v < 12.7; v += 1.8) { lamp(xAt(25.7, v), at(1, v), y0 - 0.005); lamp(xAt(28.4, v), at(1, v), y0 - 0.005); }
    for (let v = -12.9; v < 13; v += 1.29) b.box('plain', xAt(24.97, v) - 0.03, xAt(24.97, v) + 0.03, y0 + 0.14, top, at(1, v) - 0.05, at(1, v) + 0.05, '#c9b697', upright);
  }
  balcony({ soffit: () => SOFFIT, top: 3.8, rows: [3.12, 3.39, 3.66, 3.96, 4.26, 4.53], walkway: 4.86, upper: [5.28, 5.61, 6, 6.36] });
  balcony({ soffit: (r) => (r < 30.3 ? 6.5 : 8.1), top: 7.45, rows: [6.78, 7.29, 7.8, 8.31, 8.82, 9.33], walkway: 9.84, upper: [10.35, 10.83, 11.34, 11.85] });
  for (const [v0, v1] of FULL) b.prism('plain', [[xAt(24.97, v0), at(1, v0)], [xAt(24.97, v1), at(1, v1)], [3.6, at(1, v1)], [3.6, at(1, v0)]], SOFFIT, SOFFIT + 0.02, '#dccbab', under);
  ceilingOver(kit, [...FULL.map(([v]) => [xAt(24.97, v), at(1, v)]), [xAt(24.97, HALF), at(1, HALF)], [3.6, at(1, HALF)], [3.6, at(-1, HALF)]], SOFFIT);
  strip('plain', 24.97, 30.3, 6.5, 6.52, '#dccbab', under); strip('plain', 30.3, 30.34, 6.5, 8.1, FRONTS); strip('plain', 30.3, null, 8.1, 8.12, '#cdb999', under);
  b.box('plain', 3.2, 3.8, 4.86, 8.1, O.z - 0.3, O.z + 0.3, '#e9dcc4'); b.box('plain', 3.1, 3.9, 7.7, 7.95, O.z - 0.4, O.z + 0.4, '#e9dcc4');
  b.box('plain', REAR, REAR + 0.2, LOBBY, REAR_TOP + 0.02, at(-1, HALF), at(1, HALF), LOBBY_WALL);
  for (const s of SIDES) {
    curtain(d.at(REAR, at(s, 2.2), Math.PI), -2, 2, 12.3, 14.6); curtain(d.at(REAR, at(s, 8.5), Math.PI), -1.5, 1.5, 12.3, 14.6);
    const x = xAt(24.97, 2.1) - 0.16;
    b.box('plain', x, x + 0.08, 2.8, 3.8, at(s, 2.1) - 0.95, at(s, 2.1) + 0.95, SHELL).picture(PICTURES.welcome, x - 0.01, 3.3, at(s, 2.1), -1, 0, 1.76, 0.44);
  }
  strip('plain', 24.6, 24.64, 7.24, 7.28, SHELL);
  for (let i = 0; i < 14; i++) { const p = (i - 6.5) * 0.08, put = d.at(...P(24.62, p), p + Math.PI); put('plain', -0.12, 0.2, 6.86, 7.1, -0.1, 0.1, SHELL); put('plain', 0.2, 0.21, 6.89, 7.07, -0.07, 0.07, i % 4 === 1 ? '#fff0c8' : '#4b4d52', { glow: true }); put('plain', -0.02, 0.02, 7.1, 7.25, -0.02, 0.02, SHELL, upright); }

  // ---------- the control booth at the back of the hall ----------
  const Z0 = at(-1, 4.65), Z1 = at(1, 4.65);
  b.blockBox(1.85, 3.8, -0.4, LOBBY, Z0, Z1);
  b.box('plain', 1.85, 2, -0.3, 1.3, Z0, Z1, LOBBY_WALL).box('plain', 1.8, 2.08, 1.3, 1.35, Z0, Z1, '#c9b48f').box('plain', 1.85, 2, 2.6, SOFFIT, Z0, Z1, LOBBY_WALL);
  b.box('plain', 3.4, 3.8, 0, LOBBY, Z0, Z1, '#8a7f78').box('plain', 2, 2.7, 1.12, 1.2, Z0, Z1, '#4a4340').box('plain', 2.02, 2.08, 2.52, 2.58, Z0 + 0.2, Z1 - 0.2, LAMP, { glow: true });
  for (const [z0, z1] of [[Z0, Z0 + 0.15], [Z1 - 0.15, Z1]]) b.box('plain', 1.85, 3.4, -0.3, SOFFIT, z0, z1, LOBBY_WALL);
  for (const v of [-2.4, 0.3, 2.6]) b.box('plain', 2.4, 2.45, 1.25, 1.62, at(1, v) - 0.32, at(1, v) + 0.32, SHELL);

  // ---------- the lobby ----------
  kit.room(3.8, REAR, at(-1, HALF), at(1, HALF), { ceiling: LOBBY, color: LOBBY_CARPET, ceilingColor: '#e6d8bd' });
  for (const z of [-11, -6.7, -2.4, 1.9, 6.2, 10.5]) b.box('carpet', 3.9, REAR, 0, 0.004, z - 0.09, z + 0.09, '#8f5335', { sides: false, under: false });
  wallRun('z', REAR, REAR + 0.2, 0, LOBBY, at(-1, HALF), at(1, HALF), [1.7, -2.74].map((z) => ({ at: z, w: 2, h: 2.4, frame: STONE })), LOBBY_WALL);
  // The curved cherry wall, with light along its top. Behind it is nothing one can enter
  const curved = (r0, r1, y0, y1, color, options) => d.curvedWall(O.x, O.z, r0, r1, -0.272, 0.272, y0, y1, color, { steps: 16, ...options });
  curved(31.7, 31.9, 0, 2.6, CHERRY, { material: 'wood' }); curved(31.7, 31.84, 2.6, LOBBY, LOBBY_WALL); curved(31.84, 31.89, 2.65, 2.75, LAMP, { glow: true });
  b.block(Array.from({ length: 11 }, (_, i) => P(31.8, -0.27 + i * 0.054)), 0, LOBBY);
  for (let i = 0; i < 9; i++) lamp(...P(32.6, -0.24 + i * 0.06), LOBBY, 0.07);
  for (const z of [-11, -7.5, -4, -0.5, 3, 6.5, 10]) lamp(7, z, LOBBY, 0.22);
  // Cherry baseboards
  for (const [z0, z1] of [[at(-1, HALF), -4.14], [-1.34, 0.3], [3.1, at(1, HALF)]]) b.box('wood', REAR - 0.03, REAR, 0, 0.25, z0, z1, CHERRY);
  for (const s of SIDES) { b.box('wood', 3.8, REAR, 0, 0.25, at(s, HALF), at(s, HALF - 0.03), CHERRY); b.box('wood', 3.8, 3.83, 0, 0.25, at(s, 11.6), at(s, HALF), CHERRY); }
  // Stone round the two ways out, and the entries behind them
  for (const z of [1.7, -2.74]) {
    for (const e of [-1, 1]) b.box('tile', REAR - 0.05, REAR, 0, 2.4, z + e, z + e * 1.4, STONE);
    b.box('tile', REAR - 0.05, REAR, 2.4, 2.8, z - 1.4, z + 1.4, STONE); exit(REAR, 2.98, z, -1, 0);
    kit.room(REAR, 11.1, z - 1.5, z + 1.5, { ceiling: LOBBY, floor: 'tile', color: '#8f887c' });
    for (const e of [-0.6, 0.6]) shutDoor(11.1, z + e, -1, 0, { w: 1.14, h: 2.4, color: CHERRY });
    exit(11.1, 2.75, z, -1, 0); kit.light(9.9, z, LOBBY, 0.5, 0.5);
  }
  for (const [x0, x1, z0, z1] of [[8.7, 11.1, -4.44, -4.24], [8.7, 11.1, -1.24, 0.2], [8.7, 11.1, 3.2, 3.4], [11.1, 11.22, -4.44, 3.4]]) b.box('tile', x0, x1, 0, LOBBY, z0, z1, STONE, solid);
  // The counter, the podium, posters and a screen; the shut doors to the stairs
  const round = (r) => Array.from({ length: 11 }, (_, i) => { const t = Math.PI / 2 + (i / 10) * Math.PI; return [7.5 + r * Math.cos(t), 8.5 + r * Math.sin(t)]; });
  b.prism('wood', round(0.86), 0, 1, CHERRY, { top: false, under: false }).prism('wood', round(0.92), 1, 1.05, '#9c4a2a').block(round(0.92), 0, 1.05);
  b.box('wood', 6.42, 7.58, 0, 1, -12.88, -12.32, CHERRY, { top: false }).box('wood', 6.4, 7.6, 1, 1.05, -12.9, -12.3, '#9c4a2a').blockBox(6.4, 7.6, 0, 1.05, -12.9, -12.3);
  for (const [x, s, picture] of [[4.7, 1, PICTURES.sun], [5.9, 1, PICTURES.flowers], [4.9, -1, PICTURES.sun]]) {
    const z = at(s, HALF);
    b.box('wood', x - 0.45, x + 0.45, 0.9, 2.3, z, z - s * 0.08, CHERRY).box('plain', x - 0.39, x + 0.39, 0.96, 2.24, z - s * 0.08, z - s * 0.085, '#1f2024').picture(picture, x, 1.75, z - s * 0.1, 0, -s, 0.72, 0.72).picture(PICTURES.fightOn, x, 1.15, z - s * 0.1, 0, -s, 0.66, 0.33);
  }
  b.box('plain', REAR - 0.1, REAR, 1.88, 2.53, 5.65, 6.75, SHELL);
  shutDoor(7.5, at(1, HALF), 0, -1, { color: CHERRY, sign: PICTURES.stairs }); shutDoor(7.9, at(-1, HALF), 0, 1, { color: CHERRY, sign: PICTURES.stairs });

  // ---------- what the game and the checks need ----------
  const sideName = (s) => (s > 0 ? 'south' : 'north'), end = (p) => hallY(p[0]);
  const routes = SIDES.flatMap((s) => {
    const down = [[2.4, at(s, 10.7)], [2.4, at(s, 5.2)], ...[14, 13, 12, 11, 10, 9].map((i) => P(radius(i), s * middle(i))), P(22.7, s * 0.225), ...[5, 4, 3, 2, 1, 0].map((i) => P(radius(i), s * middle(i))), P(14.65, s * middle(0))];
    const out = [...[0.27, 0.36, 0.44, 0.5].map((p) => P(21.6, s * p)), [-8.4, at(s, 12.5)]];
    return [
      { name: `down the ${sideName(s)} aisle`, points: [[5.9, at(s, 10.7)], ...down], from: 0, to: LOW },
      { name: `to the ${sideName(s)} side exit`, points: out, from: end(out[0]), to: end(out[4]) },
      { name: `up the ${sideName(s)} ramp to the stage`, points: [[-8.6, at(s, 12.92)], [-12.4, at(s, 12.92)], [-16.4, at(s, 8.42)], [-20, at(s, 0.52)]], from: hallY(-8.6), to: STAGE },
    ];
  });
  return finishPlan({
    id: 'usc/ADM', name: NAME, place: PLACE, kit, zones: [[-25.9, 8.75, -14.3, 13.25], [8.4, 11.3, -4.5, 3.45]], rooms: [],
    spots: insideDoors(PLACE, NAME, DOORS).map((spot) => ({ ...spot, out: { ...spot.out, y: 0 } })),
    layout: { rooms: [
      { name: 'Entry south', rect: [8.7, 11.1, 0.2, 3.2], y: 0 }, { name: 'Entry north', rect: [8.7, 11.1, -4.24, -1.24], y: 0 },
      { name: 'Lobby', rect: [3.8, REAR, at(-1, HALF), at(1, HALF)], y: 0 },
      { name: 'Auditorium', rect: [FRONT, 3.6, at(-1, HALF), at(1, HALF)], y: LOW / 2 }, // halfway down its slope
      { name: 'Stage', rect: [-25.68, BACK, -8.67, 7.63], y: STAGE }, { name: 'Stage passage', rect: [-25.05, -22.5, 7.63, 13], y: STAGE },
    ] },
    routes: [
      { name: 'south entry to the lobby', points: [[9.8, 0.74], [8.6, 1.7], [6.3, 1.4], [6.3, -1]], from: 0, to: 0 },
      { name: 'north entry to the lobby', points: [[9.8, -1.89], [8.6, -2.74], [6.3, -2.5], [6.3, -1]], from: 0, to: 0 },
      { name: 'the length of the lobby', points: [[5.9, at(1, 10.7)], [6.1, 1.9], [6.1, -2.9], [5.9, at(-1, 10.7)], [6.1, -2.9], [6.1, -1]], from: 0, to: 0 },
      ...routes,
      { name: 'across the front of the hall', points: [-0.3, -0.15, 0, 0.15, 0.3].map((p) => P(14.65, p)), from: LOW, to: LOW },
      { name: 'the stage to the loading door', points: [[-20, 0], [-23.6, 2], [-23.7, 6.8], [-23.7, 12.3]], from: STAGE, to: STAGE },
    ],
  });
}

// The doors from outside: known without building anything indoors
export const BOVARD_DOORS = outsideDoors(PLACE, NAME, DOORS).map((door) => ({ ...door, at: { ...door.at, y: 0 } }));
