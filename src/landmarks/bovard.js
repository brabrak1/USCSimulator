// Bovard Administration Building and Auditorium (USC code ADM).
// Built from photographs (see LANDMARKS.md): a square brick bell tower with a
// big stepped stone doorway, round shafts carrying eight statues, an open
// arcade at the top and a low tile roof, standing in front of a lower link
// with a ground-floor arcade, between taller end wings.
//   * measured: the plan (USC's footprint), with the tower's face, the
//     arcades' piers and their spacing; the tower's 34.1 m top (OpenStreetMap).
//   * estimated from photographs: every other height and all window sizes.
// Guesses:
//   * the link's roof behind its front slope, and the auditorium's flat roof
//     running forward to the tower's back (seen only in a coarse aerial photo);
//   * the heights of the link's windows, and which of its top arches are blind;
//   * the end wings' inner side walls in front of the link, drawn plain;
//   * the three bays on the end wings' long sides (as on their fronts);
//   * the auditorium's side walls, and the size of its two rear windows.
// The real entrance steps are left out: the ground is level here.
import { Builder, rectangle, circle } from './kit.js';
import { wall, banded, mirrorWall, row } from './kit-walls.js';
import { wallSolids, boxSolid, openingPassages, passage } from './kit-solids.js';

// Local (0, 0) is the middle of the front, level with the end wings
const PLACE = { x: 10.35, z: -33.3, angle: 1.0814 };

const HALF = 38.8;
const HEAD = { inner: 26.2, back: -12.6 }; // the end wings step forward at the front
const SIDE = { outer: 37.5, inner: 17.9, back: -47.5, front: -16.7 }; // ranges running back along each side (front: where their roofs begin)
const FRONT = -7.0; // face of the arcades between the tower and the end wings (USC's pier outlines: -6.9)
const GROUND_WALL = -10.8; // back of the open ground-floor arcade
const RANGE_BACK = -22.7;
const TOWER = { x: 6.2, front: -4.3, back: -16.7 };
const HALL = { x: 14.1, back: -50.1, front: TOWER.back }; // the auditorium; its flat roof reaches the tower's back
const H = { arcade: 5.2, towerHall: 8.4, eave: 15.5, hall: 15.5, belfry: 25.4, towerEave: 31.4, towerTop: 34.1 };
const PITCH = 0.38;
const OVERHANG = 0.8;
// The lower link between the tower and the end wings. Its ridge stays just under the wings' eaves.
const LINK = { eave: 12.5, ridge: 15.15, middle: (FRONT + RANGE_BACK) / 2 };
const linkRoofAt = (z) => LINK.eave + (LINK.ridge - LINK.eave) * (1 - Math.abs(z - LINK.middle) / ((FRONT - RANGE_BACK) / 2 + OVERHANG));

const SUNK = 0.1; // open walls are drawn this far into the ground, or a sliver shows across each opening
const sunk = (o) => ({ ...o, y: o.y - SUNK, h: o.h + SUNK });

const zones = [[0, 0.6, 'stone'], [0.6, 5.4, 'brick'], [5.4, 5.8, 'stone'], [5.8, 10.2, 'brick'], [10.2, 10.5, 'stone'], [10.5, 14.5, 'brick'], [14.5, H.eave, 'stone']];
const cream = { frame: 0.16, frameLayer: 'castStone' };
// Windows for a wall of the given length: plain below, arched on the top floor
const upperWindows = (length, bays = Math.round(length / 3.33)) => [
  ...row(bays * 2, 0.4, length - 0.4, { y: 6.7, w: 1.05, h: 2.5, depth: 0.2, bars: { across: 2, up: 3 } }),
  ...row(bays * 2, 0.4, length - 0.4, { y: 11.0, w: 1.1, h: 2.9, arch: 'round', depth: 0.25, bars: { across: 2, up: 3 }, ...cream }),
];
const groundWindows = (length, bays = Math.round(length / 3.33)) =>
  row(bays, 0.4, length - 0.4, { y: 1.2, w: 1.8, h: 3.4, arch: 'round', depth: 0.25, bars: { across: 2, up: 2 }, ...cream });
// The row of small blind arches under the eaves
const corbels = (length, y = 14.6) => row(Math.round(length / 0.9), 0.2, length - 0.2, { y, w: 0.62, h: 0.75, arch: 'round', depth: 0.12, fill: 'castStone', reveal: 'castStone' });
const allWindows = (length) => [...groundWindows(length), ...upperWindows(length), ...corbels(length)];

// The five open arches of the ground-floor arcade on each side of the tower
// (drawn and walked through). Their middles come from the piers in USC's
// outline, 3.85 m apart; the two sides agree to 0.06 m about this average.
const ARCH_X = [8.18, 12.03, 15.88, 19.73, 23.58];
const ARCADE_DEPTH = 0.6; // the arcade's front wall, as deep as USC's piers: arches cut right through it
const arcadeArches = () => ARCH_X.map((x) => ({ at: x - TOWER.x, y: 0, w: 2.35, h: 4.4, arch: 'round', depth: ARCADE_DEPTH, fill: null, reveal: 'brick', ...cream, frame: 0.22 }));

// The tower's doorway: three stone arches, each set back behind the one before.
// Only the innermost, 3.8 m wide, is the way in (drawn and walked through).
const TOWER_WALL = 1.2;
const INNER = TOWER.x - TOWER_WALL; // the entrance hall's side walls
const PORTAL_STEP = TOWER_WALL / 3;
const portalArch = (at, w, h) => ({ at, y: 0, w, h, arch: 'round', depth: PORTAL_STEP, fill: null, reveal: 'castStone' });
const towerDoor = (at) => portalArch(at, 3.8, 6.2);
// The arches in its sides, from the hall into the arcades
const SIDE_ARCH_Z = -9.2;
const towerSideArch = (at) => ({ at, y: 0, w: 2.6, h: 4.6, arch: 'round', depth: TOWER_WALL, fill: null, reveal: 'brick' });

// Round shafts on the tower's faces, each with a figure on top: 1.9 m in from every corner
const SHAFT = { inset: 1.9, r: 0.55, cap: 0.65, top: 25.8 };

// Points on a wall's face: s along it, t out from it
function onFace([fx, fz], [tx, tz]) {
  const length = Math.hypot(tx - fx, tz - fz), dx = (tx - fx) / length, dz = (tz - fz) / length;
  return { out: [-dz, 0, dx], p: (s, t) => [fx + dx * s - dz * t, fz + dz * s + dx * t] };
}

// A flat round disc on a face
function disc(b, layer, face, s, y, r, t) {
  const [cx, cz] = face.p(s, t);
  const edge = (i) => { const a = (i / 16) * Math.PI * 2, [x, z] = face.p(s + Math.cos(a) * r, t); return [x, y + Math.sin(a) * r, z]; };
  for (let i = 0; i < 16; i++) b.tri(layer, [cx, y, cz], edge(i), edge(i + 1), face.out);
}

// A standing figure 2.7 m tall: [half width, half depth, height] up a robe, shoulders, neck and head
const FIGURE = [[0.42, 0.28, 0], [0.33, 0.25, 1.2], [0.36, 0.22, 1.75], [0.375, 0.2, 2.0], [0.32, 0.17, 2.12], [0.1, 0.1, 2.22], [0.1, 0.1, 2.28], [0.17, 0.17, 2.36], [0.17, 0.17, 2.54], [0.11, 0.11, 2.65], [0.02, 0.02, 2.7]];
const FIGURE_OUT = 0.35, ARM = 0.08;
function figure(b, face, s, armRaised) {
  const ring = ([w, d, y]) => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2, [x, z] = face.p(s + Math.cos(a) * w, FIGURE_OUT + Math.sin(a) * d);
    return [x, SHAFT.top + y, z];
  });
  for (let i = 1; i < FIGURE.length; i++) b.loft('limestone', ring(FIGURE[i - 1]), ring(FIGURE[i]));
  // Arms, from [along, out, height] at the lower end to the upper
  const arm = (low, high) => {
    const ends = [low, high].map(([ds, t, y]) => [[-ARM, -ARM], [ARM, -ARM], [ARM, ARM], [-ARM, ARM]].map(([i, j]) => { const [x, z] = face.p(s + ds + i, t + j); return [x, SHAFT.top + y, z]; }));
    b.loft('limestone', ends[0], ends[1]);
    b.flat('limestone', ends[0].map(([x, , z]) => [x, z]), SHAFT.top + low[2], -1);
    b.flat('limestone', ends[1].map(([x, , z]) => [x, z]), SHAFT.top + high[2]);
  };
  if (armRaised) arm([-0.33, 0.35, 1.9], [-0.6, 0.42, 2.9]);
  else arm([-0.38, 0.45, 0.95], [-0.36, 0.35, 2.03]);
  arm([0.38, 0.45, 0.95], [0.36, 0.35, 2.03]);
}

// One outside wall of an end wing: three wide bays, with paired lights under one arch on the top floor
function wingWall(b, side, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const bays = row(3, 0.4, length - 0.4, {}).map((o) => o.at); // the same from either end, so mirroring leaves them in place
  const [a, c] = mirrorWall(side, from, to);
  banded(b, zones, a, c, [...corbels(length), ...bays.flatMap((at) => [
    { at, y: 1.2, w: 2.3, h: 3.4, arch: 'round', depth: 0.25, bars: { across: 2, up: 2 }, ...cream },
    ...[-0.75, 0.75].map((d) => ({ at: at + d, y: 6.7, w: 1.05, h: 2.5, depth: 0.2, bars: { across: 2, up: 3 } })),
    { at, y: 11.0, w: 2.6, h: 3.1, arch: 'round', depth: 0.25, fill: null, reveal: 'castStone', ...cream },
  ])]);
  const face = onFace(a, c), half = 1.4;
  for (const at of bays) {
    wall(b, 'castStone', face.p(at - half, 0), face.p(at + half, 0), 10.9, 14.2, [-0.62, 0.62].map((d) => ({ at: half + d, y: 11.05, w: 0.95, h: 2.25, arch: 'round', depth: 0.15, bars: { across: 2, up: 3 } })), { inset: 0.25 });
    disc(b, 'shadow', face, at, 13.68, 0.26, -0.23);
  }
}

function buildSide(b, side) {
  const W = (z, from, to, openings, options) => banded(b, z, ...mirrorWall(side, from, to, openings), options);
  const X = (x0, x1) => (side > 0 ? [x0, x1] : [-x1, -x0]);

  // End wing at the front, with its inner side standing clear of the arcade; then the long side and the back
  wingWall(b, side, [HEAD.inner, 0], [HALF, 0]);
  W(zones, [HEAD.inner, FRONT], [HEAD.inner, 0], corbels(-FRONT));
  wingWall(b, side, [HALF, 0], [HALF, HEAD.back]);
  W(zones, [HALF, HEAD.back], [SIDE.outer, HEAD.back], corbels(HALF - SIDE.outer));
  W(zones, [SIDE.outer, HEAD.back], [SIDE.outer, SIDE.back], allWindows(HEAD.back - SIDE.back));
  W(zones, [SIDE.outer, SIDE.back], [SIDE.inner, SIDE.back], allWindows(SIDE.outer - SIDE.inner));
  W(zones, [SIDE.inner, SIDE.back], [SIDE.inner, RANGE_BACK], upperWindows(RANGE_BACK - SIDE.back));
  W([[0, 0.6, 'stone'], [0.6, LINK.eave, 'brick']], [SIDE.inner, RANGE_BACK], [HALL.x, RANGE_BACK], []);

  // The link between the tower and the end wing: open arcade below, then small
  // paired windows over each arch, and a top row in which every second pair is blind
  const length = HEAD.inner - TOWER.x;
  const arches = arcadeArches();
  const small = { arch: 'round', depth: 0.2, bars: { across: 2, up: 2 }, frameLayer: 'castStone' };
  const linkWindows = arches.flatMap(({ at }) => [
    ...[-0.5, 0.5].map((d) => ({ ...small, at: at + d, y: 6.2, w: 0.74, h: 1.65, frame: 0.12 })),
    ...[-1.444, -0.481, 0.481, 1.444].map((d) => ({ ...small, at: at + d, y: 9.5, w: 0.68, h: 1.5, frame: 0.1, ...(Math.abs(d) > 1 ? { fill: 'brick', bars: null } : {}) })),
  ]).filter((o) => o.at > 0.8); // the one beside the tower would stand behind its shaft
  W([[-SUNK, 11.5, 'brick'], [11.5, LINK.eave, 'stone']], [TOWER.x, FRONT], [HEAD.inner, FRONT], [...arches.map(sunk), ...linkWindows, ...corbels(length, 11.6)]);
  const [x0, x1] = X(TOWER.x, HEAD.inner);
  b.box('castStone', x0, x1, 9.3, 9.42, FRONT, FRONT + 0.08, { bottom: true, skip: 'back' });
  for (const x of ARCH_X) b.box('castStone', side * x - 1.05, side * x + 1.05, 5.98, 6.1, FRONT, FRONT + 0.08, { bottom: true, skip: 'back' });

  // Inside the arcade: the back of the arches, the far wall with its doors, end wall, ceiling, floor
  const inside = FRONT - ARCADE_DEPTH;
  const thin = arches.map((o) => ({ ...sunk(o), at: length - o.at, depth: 0.01, frame: 0 }));
  W([[-SUNK, H.arcade, 'brick']], [HEAD.inner, inside], [TOWER.x, inside], thin);
  W([[-0.02, H.arcade, 'brick']], [TOWER.x, GROUND_WALL], [HEAD.inner, GROUND_WALL],
    row(6, 0, length, { y: 0, w: 2.0, h: 3.6, arch: 'round', depth: 0.3, fill: 'door', ...cream }).map((o, i) => (i % 2 ? { ...o, y: 1.1, h: 2.6, fill: 'glass', bars: { across: 2, up: 2 } } : o)));
  W([[0, H.arcade, 'brick']], [HEAD.inner, GROUND_WALL], [HEAD.inner, inside], []);
  b.flat('castStone', rectangle(x0, x1, GROUND_WALL, inside), H.arcade, -1);
  b.flat('paving', rectangle(x0, x1, GROUND_WALL, FRONT), 0.03);

  // The link's tile roof: a front slope, and a back slope that stops at the
  // auditorium and the side range except where it runs out to the court between them
  const slope = (xa, xb, low, high) => {
    const [a, c] = X(xa, xb), up = Math.hypot(high - low, linkRoofAt(high) - linkRoofAt(low));
    b.quad('roof', [a, linkRoofAt(low), low, a, 0], [c, linkRoofAt(low), low, c, 0], [c, linkRoofAt(high), high, c, up], [a, linkRoofAt(high), high, a, up], [0, 1, Math.sign(low - high)]);
  };
  slope(TOWER.x, HEAD.inner, FRONT + OVERHANG, LINK.middle);
  slope(TOWER.x, HEAD.inner, SIDE.front, LINK.middle);
  slope(HALL.x, SIDE.inner, RANGE_BACK - OVERHANG, SIDE.front);
  b.flat('castStone', rectangle(x0, x1, FRONT, FRONT + OVERHANG), LINK.eave - 0.01, -1);
  b.flat('castStone', rectangle(...X(HALL.x, SIDE.inner), RANGE_BACK - OVERHANG, RANGE_BACK), LINK.eave - 0.01, -1);
  // The walls that show above it: the end wing's, the side range's two, the auditorium's two
  const above = [[LINK.eave - 0.1, 14.5, 'brick'], [14.5, H.eave, 'stone']], step = above.slice(1);
  W(above, [HEAD.inner, SIDE.front], [HEAD.inner, FRONT], []);
  W(step, [SIDE.inner, SIDE.front], [HEAD.inner, SIDE.front], []);
  W(above, [SIDE.inner, RANGE_BACK], [SIDE.inner, SIDE.front], []);
  W(step, [TOWER.x, HALL.front], [HALL.x, HALL.front], []);
  W(above, [HALL.x, HALL.front], [HALL.x, RANGE_BACK], []);

  // The end wing's and side range's tile roofs, with their eaves closed underneath
  const roof = (xa, xb, z0, z1, rise) => {
    const [a, c] = X(xa, xb);
    b.hipRoof(a, c, z0, z1, H.eave, rise, { overhang: OVERHANG, ridge: 'z' });
    b.flat('castStone', rectangle(a - OVERHANG, c + OVERHANG, z0 - OVERHANG, z1 + OVERHANG), H.eave - 0.02, -1);
  };
  roof(HEAD.inner, HALF, RANGE_BACK, 0, PITCH * (HALF - HEAD.inner) / 2);
  roof(SIDE.inner, SIDE.outer, SIDE.back, SIDE.front, PITCH * (SIDE.outer - SIDE.inner) / 2);
}

function buildHall(b) {
  const { x, back, front } = HALL;
  const hallZones = [[0, 0.6, 'stone'], [0.6, H.hall - 1, 'brick'], [H.hall - 1, H.hall, 'stone']];
  const tall = (length) => row(Math.round(length / 4.5), 1, length - 1, { y: 7, w: 1.6, h: 6, arch: 'round', depth: 0.3, bars: { across: 2, up: 4 }, ...cream });
  banded(b, hallZones, [x, RANGE_BACK], [x, back], tall(RANGE_BACK - back));
  banded(b, hallZones, [-x, back], [-x, RANGE_BACK], tall(RANGE_BACK - back));
  // The rear: plain plaster with four flat buttresses (in USC's outline too) and a small window at each end
  wall(b, 'stuccoPale', [x, back], [-x, back], 0, H.hall, [-11.2, 11.2].map((at) => ({ at: x + at, y: 2.6, w: 1.1, h: 1.9, depth: 0.2, bars: { across: 2, up: 3 } })));
  for (const at of [-8.2, -2.75, 2.75, 8.2]) b.box('stuccoPale', at - 0.25, at + 0.25, 0, 14.5, back - 0.3, back, { skip: 'front' });
  b.flat('gravel', rectangle(-x, x, back, front), H.hall); // the auditorium's roof is flat (seen in aerial photos)
}

function buildTower(b) {
  const { x, front, back } = TOWER;
  const width = x * 2;
  const faces = [
    [[-x, front], [x, front]], [[x, front], [x, back]], [[x, back], [-x, back]], [[-x, back], [-x, front]],
  ];
  const shaft = [H.belfry, 29.4, 'brick'], top = [29.4, H.towerEave, 'stone'];
  const belfry = row(5, x - 3.25, x + 3.25, { y: H.belfry + 0.5, w: 0.95, h: 3.1, arch: 'round', depth: 0.9, fill: 'shadow', reveal: 'castStone', ...cream });
  const blind = row(11, 0.3, width - 0.3, { y: 29.5, w: 0.8, h: 1.1, arch: 'round', depth: 0.15, fill: 'castStone', reveal: 'castStone' });
  const bigWindow = { at: x, y: 16.6, w: 4.6, h: 7.2, arch: 'round', depth: 0.35, fill: null, reveal: 'castStone', frame: 0.4, frameLayer: 'castStone' };
  const pair = [-1.05, 1.05].map((dx) => ({ at: x + dx, y: 10.6, w: 1.5, h: 3.5, arch: 'round', depth: 0.3, bars: { across: 2, up: 3 }, ...cream }));

  faces.forEach(([from, to], side) => {
    const isFront = side === 0;
    const isBack = side === 2;
    const openings = [...belfry, bigWindow, ...blind];
    if (isFront) openings.push(...pair, sunk({ ...portalArch(x, 5.6, 7.6), frame: 0.75, frameLayer: 'castStone' }));
    // The sides open into the arcade through lower arches
    if (!isFront && !isBack) openings.push(sunk(towerSideArch(side === 1 ? front - SIDE_ARCH_Z : SIDE_ARCH_Z - back)));
    // The back shows only above the auditorium's flat roof, which it stands against
    banded(b, [[isBack ? H.hall - 0.1 : -SUNK, H.belfry, 'brick'], shaft, top], from, to, openings);
    // Behind the big window: stone panel with two tall lights, and the round seal (its colors only)
    wall(b, 'castStone', from, to, 16.6, 23.8, [-1.0, 1.0].map((dx) => ({ at: x + dx, y: 17.2, w: 1.35, h: 4.4, arch: 'round', depth: 0.2, bars: { across: 2, up: 4 } })), { inset: 0.35 });
    const face = onFace(from, to);
    disc(b, 'black', face, x, 22.55, 0.75, -0.33);
    disc(b, 'gold', face, x, 22.55, 0.35, -0.31);

    // Two round shafts, each with a stone cap and a figure. The front four stand
    // clear of the arcades and reach the ground (tower-oblique-01.jpg); the rest rise from the roofs.
    for (const s of [SHAFT.inset, width - SHAFT.inset]) {
      const [cx, cz] = face.p(s, 0);
      const foot = isBack ? H.hall - 0.1 : cz > FRONT ? 0 : 14.8;
      b.cylinder('moultonBrick', cx, cz, SHAFT.r, foot, H.belfry, { cap: false });
      b.cylinder('castStone', cx, cz, SHAFT.cap, H.belfry, SHAFT.top);
      b.flat('castStone', circle(cx, cz, SHAFT.cap, 10), H.belfry, -1);
      figure(b, face, s, isFront && s < x); // the front's left figure raises an arm
    }
  });

  // The doorway's two inner arches, in stone
  for (const [i, w, h] of [[1, 4.7, 6.9], [2, 3.8, 6.2]]) {
    wall(b, 'castStone', [-3.2, front], [3.2, front], -SUNK, H.towerHall, [sunk(portalArch(3.2, w, h))], { inset: i * PORTAL_STEP });
  }
  // Name panel above the doorway
  b.box('bronze', -2.6, 2.6, 8.65, 9.8, front, front + 0.08, { skip: 'back' });
  ['GEORGE FINLEY BOVARD', 'ADMINISTRATION AUDITORIUM', 'UNIVERSITY OF SOUTHERN CALIFORNIA'].forEach((text, i) => {
    const y = 9.575 - i * 0.35;
    b.sign(text, [-2.45, front + 0.08], [2.45, front + 0.08], y - 0.22, y + 0.22, '#FFCC00', true);
  });

  // Cornice and the low tile roof
  b.box('castStone', -x - 0.45, x + 0.45, 30.8, H.towerEave, back - 0.45, front + 0.45, { bottom: true, skip: 'top' });
  const eave = rectangle(-x - 1.2, x + 1.2, back - 1.2, front + 1.2);
  b.flat('castStone', eave, H.towerEave - 0.02, -1);
  b.pyramid('roof', eave, H.towerEave, [0, H.towerTop, (front + back) / 2]);

  // Open entrance hall in the tower's base: inside faces, ceiling, doors at the back
  const inside = front - TOWER_WALL, thin = (o) => ({ ...sunk(o), depth: 0.01 });
  wall(b, 'brick', [INNER, inside], [-INNER, inside], -SUNK, H.towerHall, [thin(towerDoor(INNER))]);
  wall(b, 'brick', [INNER, GROUND_WALL], [INNER, inside], -SUNK, H.towerHall, [thin(towerSideArch(SIDE_ARCH_Z - GROUND_WALL))]);
  wall(b, 'brick', [-INNER, inside], [-INNER, GROUND_WALL], -SUNK, H.towerHall, [thin(towerSideArch(inside - SIDE_ARCH_Z))]);
  wall(b, 'castStone', [-INNER, GROUND_WALL], [INNER, GROUND_WALL], -0.02, H.towerHall, [{ at: INNER, y: 0, w: 3.6, h: 5.2, arch: 'round', depth: 0.5, fill: 'door', frame: 0.4, frameLayer: 'limestone' }]);
  b.flat('castStone', rectangle(-INNER, INNER, GROUND_WALL, inside), H.towerHall, -1);
  b.flat('paving', rectangle(-x, x, GROUND_WALL, front), 0.03);
}

// The tower's side walls as far back as the hall runs, with their arches into the arcades
const towerSideWall = (side) => (side > 0
  ? [[TOWER.x, TOWER.front], [TOWER.x, GROUND_WALL], [towerSideArch(TOWER.front - SIDE_ARCH_Z)]]
  : [[-TOWER.x, GROUND_WALL], [-TOWER.x, TOWER.front], [towerSideArch(SIDE_ARCH_Z - GROUND_WALL)]]);
// Its front wall between them, with the doorway
const towerFrontWall = () => [[-INNER, TOWER.front], [INNER, TOWER.front], [towerDoor(INNER)]];

// What blocks walking, from the same measurements as the drawing: the
// closed building (both ranges behind the arcade, the end wings, the side
// ranges, the auditorium) and, in front, the arcades' front walls with their
// five open arches each, and the tower with its open doorway, side arches and
// the four shafts that reach the ground. The arcades and the tower's entrance
// hall are open ground; their doors are shut. No two solids overlap in plan,
// as tree planting would count the overlap as open ground.
function collision(b) {
  const solids = [
    boxSolid(b, -HEAD.inner, HEAD.inner, RANGE_BACK, GROUND_WALL), // behind the arcades and the tower hall
    boxSolid(b, -HALL.x, HALL.x, HALL.back, RANGE_BACK), // the auditorium
    boxSolid(b, -INNER, INNER, GROUND_WALL, TOWER.front - TOWER_WALL, H.towerHall, H.towerEave), // the tower over its hall
    ...wallSolids(b, ...towerFrontWall().slice(0, 2), 0, H.towerEave, towerFrontWall()[2], TOWER_WALL),
  ];
  for (const side of [1, -1]) {
    const X = (x) => x * side;
    solids.push(boxSolid(b, X(HEAD.inner), X(HALF), HEAD.back, 0)); // end wing
    solids.push(boxSolid(b, X(HEAD.inner), X(SIDE.outer), RANGE_BACK, HEAD.back)); // side range, beside the link
    solids.push(boxSolid(b, X(SIDE.inner), X(SIDE.outer), SIDE.back, RANGE_BACK)); // and behind it
    const [from, to, arches] = mirrorWall(side, [TOWER.x, FRONT], [HEAD.inner, FRONT], arcadeArches());
    solids.push(...wallSolids(b, from, to, 0, LINK.eave, arches, ARCADE_DEPTH));
    solids.push(boxSolid(b, X(TOWER.x), X(HEAD.inner), GROUND_WALL, FRONT - ARCADE_DEPTH, H.arcade, LINK.eave)); // the link over its arcade
    const [sFrom, sTo, sArch] = towerSideWall(side);
    solids.push(...wallSolids(b, sFrom, sTo, 0, H.towerEave, sArch, TOWER_WALL));
    // The shafts on the tower's front, and on its side in front of the arcade
    const middle = TOWER.x - SHAFT.inset;
    solids.push(boxSolid(b, X(middle - SHAFT.r), X(middle + SHAFT.r), TOWER.front, TOWER.front + SHAFT.r, -Infinity, H.belfry));
    solids.push(boxSolid(b, X(TOWER.x), X(TOWER.x + SHAFT.r), FRONT, TOWER.front - SHAFT.inset + SHAFT.r, -Infinity, H.belfry));
  }
  return solids;
}

// The same openings as crossings to check: the arcade arches, the tower's
// doorway and its side arches, and the whole covered walk from end to end
function passages(b) {
  const out = openingPassages(b, ...towerFrontWall(), TOWER_WALL, { name: 'Bovard tower doorway' });
  for (const side of [1, -1]) {
    const label = side > 0 ? 'east' : 'west';
    out.push(...openingPassages(b, ...mirrorWall(side, [TOWER.x, FRONT], [HEAD.inner, FRONT], arcadeArches()), ARCADE_DEPTH, { name: `Bovard ${label} arcade arch` }));
    out.push(...openingPassages(b, ...towerSideWall(side), TOWER_WALL, { name: `Bovard tower ${label} side arch` }).filter((p) => p.kind === 'open'));
  }
  out.push(passage(b, 'Bovard arcades and tower hall, end to end', [-HEAD.inner + 0.8, SIDE_ARCH_Z], [HEAD.inner - 0.8, SIDE_ARCH_Z]));
  return out;
}

// The building's whole outline, covered walks included and the two open courts left out
const HALF_OUTLINE = [
  [TOWER.x, TOWER.front], [TOWER.x, FRONT], [HEAD.inner, FRONT], [HEAD.inner, 0], [HALF, 0], [HALF, HEAD.back], [SIDE.outer, HEAD.back],
  [SIDE.outer, SIDE.back], [SIDE.inner, SIDE.back], [SIDE.inner, RANGE_BACK], [HALL.x, RANGE_BACK], [HALL.x, HALL.back],
];
const OUTLINE = [...HALF_OUTLINE, ...HALF_OUTLINE.map(([x, z]) => [-x, z]).reverse()];

export function buildBovard({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  buildSide(b, 1);
  buildSide(b, -1);
  buildHall(b);
  buildTower(b);
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  return {
    height: H.towerTop,
    collision: collision(b),
    passages: passages(b),
    ceilings: [
      { ring: scene(rectangle(TOWER.x, HEAD.inner, GROUND_WALL, FRONT - ARCADE_DEPTH)), height: H.arcade },
      { ring: scene(rectangle(-HEAD.inner, -TOWER.x, GROUND_WALL, FRONT - ARCADE_DEPTH)), height: H.arcade },
      { ring: scene(rectangle(-INNER, INNER, GROUND_WALL, TOWER.front - TOWER_WALL)), height: H.towerHall },
    ],
    roofs: [{ height: 0.1, ring: scene(OUTLINE) }], // no surveyed tree stands inside, or in the covered walks
  };
}
