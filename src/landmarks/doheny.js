// Edward L. Doheny Jr. Memorial Library (USC code DML).
// Built from photographs of the west front (see LANDMARKS.md): a recessed
// center with a white stone entrance, two wings that step forward around a
// raised terrace, and the taller book-stack tower behind with green louvers.
// Measurements along the ground come from the USC footprint; heights are
// estimated from photos (22.8 m tower top matches OpenStreetMap's height).
// The long sides follow street-level photographs: 5 m bays either side of a
// middle pavilion, tall reading-room windows toward the rear on the south.
// Photo-read sizes may be off by about 0.4 m in height, 0.5 m along the wall.
// Guesses: the brick's color; the bays nearest the rear (three or four a side
// were measured, the rest repeat the spacing); the sizes of the pavilions'
// upper windows, the lanterns and the frieze panels. Unseen: the south wing's
// rear end, the tower's sides and back.
import { Builder, rectangle } from './kit.js';
import { wall, banded, mirrorWall, row, stripes } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';

// Local (0, 0) is the middle of the front, level with the wing fronts
const PLACE = { x: 125.84, z: 27.34, angle: -2.0563 };

const HALF = 26.6; // half the width of the building
const WING = 16.2; // the wings run from here out to HALF
const RECESS = -14.3; // the center front is set back this far
const BACK = -75.3;
const COURT = { x: 11, front: -58.4, back: -70.5 }; // open courtyard near the back
const STEPS = { steps: 11, run: 0.36 }; // the entrance steps up to the terrace
const H = { terrace: 1.8, wing: 13.5, center: 16.5, shoulder: 20, tower: 22.8 };
const TOWER = { x: 8, shoulder: 11.5, front: -24, back: -50 };
// Lantern posts on the terrace, 0.9 m clear of the pavilion so a person fits behind them
const LANTERN = { x: 3.7, z: -9.6, height: 3.4 };

const BRICK = 'hancockBrick'; // tan-salmon, by eye from sunlit photos; close enough to Hancock's to share its color

// Stripes of stone and brick, bottom to top: base, main floor, band, upper
// floor, thin band, brick frieze, coping
const wingZones = [
  [0, 4.6, 'stone'], [4.6, 8.8, BRICK], [8.8, 9.2, 'stone'], [9.2, 11.8, BRICK],
  [11.8, 12.05, 'stone'], [12.05, 13.1, BRICK], [13.1, H.wing, 'stone'],
];
// The same where tall windows run up through the 8.8 m band (laid over the brick instead)
const tallZones = [[0, 4.6, 'stone'], [4.6, 11.8, BRICK], ...wingZones.slice(4)];
// The pavilion's doors start at the ground, so its base starts just below
const pavilionZones = [[-0.02, 4.6, 'stone'], ...wingZones.slice(1)];

// The long sides, in meters back from the front (s = -z): bays, the middle pavilion, more bays
const PAVILION = { from: 19.4, to: 34.8 }; // jogs in USC's outline
const FRONT_BAYS = [4.3, 9.3, 14.3];
const REAR_BAYS = [38.7, 43.7, 48.7, 53.7, 58.7, 63.7, 68.7];
const BAY = 5;
const COURSES = [1.0, 1.9, 2.8, 3.7]; // thin brick courses in the stone base

// Plain rows for the walls no photograph shows
const sideWindows = (length) => [
  ...row(Math.round(length / 4.4), 1, length - 1, { y: 1.6, w: 1.2, h: 1.6, depth: 0.2 }),
  ...row(Math.round(length / 4.4), 1, length - 1, { y: 5.3, w: 1.5, h: 2.9, arch: 'round', depth: 0.25, bars: { across: 2, up: 2 } }),
  ...row(Math.round(length / 4.4), 1, length - 1, { y: 9.6, w: 1.3, h: 1.9, depth: 0.2, bars: { across: 2, up: 1 } }),
];

// A pair of arched windows as seen through one of the big blind arches
const pairedLights = (at, y, h) => [-0.85, 0.85].map((dx) => ({ at: at + dx, y, w: 1.25, h, arch: 'round', depth: 0.15, bars: { across: 1, up: 2 } }));
const blindArch = (at, more) => ({ at, y: 5.0, w: 3.4, h: 3.6, arch: 'round', depth: 0.3, fill: null, ...more });
const tripleArches = (at) => [-1.15, 0, 1.15].map((dx) => ({ at: at + dx, y: 9.5, w: 0.8, h: 2.1, arch: 'round', depth: 0.25, frame: 0.12 }));
const basementPair = (at, y = 1.35, h = 1.85) => [-0.7, 0.7].map((dx) => ({ at: at + dx, y, w: 0.95, h, depth: 0.2, bars: { across: 2, up: 4 }, barWidth: 0.025 }));
// The south reading rooms' tall windows. Lighter glass: panes this large look like black holes in the dark one
const tallPair = (at) => [-0.7, 0.7].map((dx) => ({ at: at + dx, y: 6.2, w: 0.97, h: 4.4, arch: 'round', depth: 0.25, frame: 0.12, fill: 'glassLight', bars: { across: 3, up: 7 }, barWidth: 0.02 }));

// Flat ornament laid on a wall that runs from `from` to `to` (outside on the
// right). s: meters along it; proud: how far in front of its face (negative =
// back inside an opening). side = -1 flips it to the other wing.
function onFace(b, side, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const n = [side * -dz, 0, dx];
  const at = (s, y, proud, u = s, v = y) => [side * (from[0] + dx * s - dz * proud), y, from[1] + dz * s + dx * proud, u, v];
  return {
    // upright: bricks standing on end
    panel(layer, s0, s1, y0, y1, proud = 0.02, upright = false) {
      const p = (s, y) => (upright ? at(s, y, proud, y, s) : at(s, y, proud));
      b.quad(layer, p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), n);
    },
    diamond(layer, s, y, rs, ry = rs, proud = 0.02) {
      b.quad(layer, at(s, y - ry, proud), at(s + rs, y, proud), at(s, y + ry, proud), at(s - rs, y, proud), n);
    },
    // Part of a disc, from angle a0 to a1 (0 = along the wall, counterclockwise)
    disc(layer, s, y, r, proud, a0 = 0, a1 = Math.PI * 2, steps = 16) {
      const p = (i) => { const a = a0 + ((a1 - a0) * i) / steps; return at(s + Math.cos(a) * r, y + Math.sin(a) * r, proud); };
      for (let i = 0; i < steps; i++) b.tri(layer, at(s, y, proud), p(i), p(i + 1), n);
    },
  };
}

function buildWing(b, side) {
  const W = (zones, from, to, openings, options) => banded(b, zones, ...mirrorWall(side, from, to, openings), options);
  const face = (from, to) => onFace(b, side, from, to);
  // The wall 0.3 m back inside a blind arch at `at`. lights(center): its windows
  const backing = (from, to, at, lights = (c) => pairedLights(c, 5.3, 2.6), layer = BRICK) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]), half = 1.8;
    const p = (s) => [from[0] + ((to[0] - from[0]) * s) / length, from[1] + ((to[1] - from[1]) * s) / length];
    W([[5, 8.8, layer]], p(at - half), p(at + half), lights(half), { inset: 0.3 });
  };
  const courses = (from, to, openings = []) => {
    const [f, t, o] = mirrorWall(side, from, to, openings);
    stripes(b, BRICK, f, t, COURSES, 0.08, o);
  };
  const friezeDiamonds = (on, at) => { for (const dx of [-1.25, 1.25]) on.diamond('limestone', at + dx, 12.55, 0.2); };

  // An end of the wing: balcony window below, three small arches above,
  // diamond-shaped stone ornaments beside them
  const mid = (HALF - WING) / 2, bx = side * (WING + mid);
  const wingEnd = (from, to, basement = []) => {
    W(wingZones, from, to, [...basement, blindArch(mid, { frame: 0.2 }), ...tripleArches(mid)]);
    backing(from, to, mid);
    const on = face(from, to);
    for (const dx of [-3.3, 3.3]) on.diamond('limestone', mid + dx, 10.95, 0.45, 0.55, 0.05);
    friezeDiamonds(on, mid);
  };
  wingEnd([WING, 0], [HALF, 0]);
  courses([WING, 0], [HALF, 0]);
  b.box('limestone', bx - 2.1, bx + 2.1, 4.5, 5.5, 0, 0.7, { skip: 'back', bottom: true }); // balcony
  if (side < 0) { // the north wing's rear end repeats the front, with basement windows
    wingEnd([HALF, BACK], [WING, BACK], basementPair(mid));
    b.box('limestone', bx - 2.1, bx + 2.1, 4.5, 5.5, BACK - 0.7, BACK, { skip: 'front', bottom: true });
  } else W(wingZones, [HALF, BACK], [WING, BACK], sideWindows(HALF - WING)); // unseen

  // Inner side, facing the terrace. The terrace wall meets the bay nearer the
  // front, so only the other one has basement windows
  const inner = [[WING, RECESS], [WING, 0]], innerBays = row(2, 1.5, -RECESS - 1, {}).map((o) => o.at);
  W(wingZones, ...inner, [
    ...basementPair(innerBays[0], 2.2, 1.3),
    ...innerBays.flatMap((at) => [blindArch(at), ...tripleArches(at)]),
  ]);
  for (const at of innerBays) {
    backing(...inner, at);
    friezeDiamonds(face(...inner), at);
  }

  // Long outer side: three stretches of one wall. Everything in `s`, back from the front
  const outer = (s0, s1) => [[HALF, -s0], [HALF, -s1]];
  const stretch = (zones, s0, s1, openings) =>
    W(zones, ...outer(s0, s1), openings.map((o) => ({ ...o, at: o.at - s0 })), { uStart: side > 0 ? s0 : -BACK - s1 });
  const whole = outer(0, -BACK), on = face(...whole);

  const standardBays = (s0, s1, bays) => {
    stretch(wingZones, s0, s1, bays.flatMap((at) => [...basementPair(at), blindArch(at, { frame: 0.2 }), ...tripleArches(at)]));
    for (const at of bays) backing(...whole, at);
  };
  standardBays(0, PAVILION.from, FRONT_BAYS);
  if (side < 0) standardBays(PAVILION.to, -BACK, REAR_BAYS);
  else { // south: tall reading-room windows in pairs, a panel of upright bricks under each
    const tall = REAR_BAYS.flatMap(tallPair);
    stretch(tallZones, PAVILION.to, -BACK, [...REAR_BAYS.flatMap((at) => basementPair(at)), ...tall]);
    stripes(b, 'limestone', ...outer(PAVILION.to, -BACK), [8.8], 0.4, tall.map((o) => ({ ...o, at: o.at - PAVILION.to })));
    for (const { at } of tall) {
      on.panel(BRICK, at - 0.485, at + 0.485, 4.85, 6.0, 0.02, true);
      for (const [y0, y1] of [[4.75, 4.85], [6.0, 6.08]]) on.panel('limestone', at - 0.56, at + 0.56, y0, y1, 0.04);
    }
  }
  // Between neighboring bays: a brick panel in the base, a stone tablet on the parapet
  for (const bays of [FRONT_BAYS, REAR_BAYS]) {
    for (const at of bays) friezeDiamonds(on, at);
    for (const at of bays.slice(0, -1)) {
      const s = at + BAY / 2, x0 = side * (HALF - 0.3), x1 = side * (HALF + 0.1);
      on.panel(BRICK, s - 0.85, s + 0.85, 0.5, 3.5);
      b.box('limestone', Math.min(x0, x1), Math.max(x0, x1), 10.3, 13.7, -s - 0.55, -s + 0.55, { bottom: true });
    }
  }

  // The middle pavilion. South: twin doors between engaged columns under a big
  // arched window. North: no doors, three pairs of arched windows
  const c = (PAVILION.from + PAVILION.to) / 2, ends = [c - 5.9, c + 5.9];
  const pavilion = [
    ...[-1.15, 0, 1.15].map((dx) => ({ at: c + dx, y: 9.5, w: 0.8, h: 1.6, depth: 0.25, frame: 0.12 })),
    ...ends.map((at) => ({ at, y: 9.5, w: 0.9, h: 1.7, arch: 'round', depth: 0.25, frame: 0.12 })),
    ...(side > 0
      ? [
        ...[-0.95, 0.95].map((dx) => ({ at: c + dx, y: 0, w: 1.5, h: 2.5, depth: 0.3, fill: 'door' })),
        blindArch(c, { frame: 0.2 }),
        ...ends.map((at) => ({ at, y: 5.2, w: 1.0, h: 2.5, arch: 'round', depth: 0.25, frame: 0.2, bars: { across: 2, up: 3 }, barWidth: 0.025 })),
        ...ends.map((at) => ({ at, y: 1.6, w: 0.6, h: 1.2, depth: 0.2 })),
      ]
      : [c, ...ends].flatMap((at) => [-0.8, 0.8].map((dx) => ({ at: at + dx, y: 4.9, w: 1.1, h: 2.5, arch: 'round', depth: 0.25, frame: 0.12, bars: { across: 2, up: 3 }, barWidth: 0.025 })))),
  ];
  stretch(pavilionZones, PAVILION.from, PAVILION.to, pavilion);
  courses(...outer(PAVILION.from, PAVILION.to), pavilion.map((o) => ({ ...o, at: o.at - PAVILION.from })));
  if (side > 0) {
    backing(...whole, c, (m) => [-1.05, 0, 1.05].map((dx) => ({ at: m + dx, y: 5.2, w: 0.85, h: 2.2, arch: 'round', depth: 0.15, bars: { across: 2, up: 2 }, barWidth: 0.025 })), 'stone');
    for (const dz of [-2.1, 2.1]) b.cylinder('limestone', HALF, -c + dz, 0.18, 0, 6.8);
  }

  b.flat('gravel', rectangle(side * WING, side * HALF, BACK, 0), H.wing);
}

function buildCenter(b) {
  const width = WING * 2;
  // Raised terrace between the wings, with its low wall and the entrance steps
  b.flat('paving', rectangle(-WING, WING, RECESS, -4), H.terrace);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -WING : 4.6, x1 = side < 0 ? -4.6 : WING;
    b.box('limestone', x0, x1, 0, H.terrace + 0.95, -4.45, -4, { skip: side < 0 ? 'left' : 'right' });
    // Brick panels set into the terrace wall, each with a pale star (drawn as a diamond)
    const on = onFace(b, 1, [x0, -4], [x1, -4]);
    for (let s = 1.4; s < x1 - x0 - 1; s += 2.6) {
      on.panel(BRICK, s, s + 1.5, 0.9, 1.9, 0.03);
      on.diamond('limestone', s + 0.75, 1.4, 0.28, 0.28, 0.04);
      on.diamond('verdeMarble', s + 0.75, 1.4, 0.11, 0.11, 0.05);
    }
  }
  b.stairs('limestone', -4.6, 4.6, -4, H.terrace, STEPS);

  // The recessed front. Bottom to top: stone basement, stone arcade of blind
  // arches, cornice, a brick floor of small windows, then the arched top floor.
  const zones = [
    [H.terrace, 10.1, 'stone'], [10.1, 12.1, BRICK], [12.1, 12.5, 'stone'],
    [12.5, 15.6, BRICK], [15.6, H.center, 'stone'],
  ];
  const topArches = row(7, WING - 11.9, WING + 11.9, { y: 12.8, w: 2.1, h: 2.5, arch: 'round', depth: 0.3, frame: 0.15, bars: { across: 2, up: 1 } });
  const arches = [7.0, 10.65, 14.3].flatMap((x) => [WING - x, WING + x]); // three each side of the entrance
  banded(b, zones, [-WING, RECESS], [WING, RECESS], [
    ...arches.map((at) => ({ at, y: 4.4, w: 2.9, h: 4.7, arch: 'round', depth: 0.3, fill: null })),
    ...arches.map((at) => ({ at, y: 2.2, w: 1.0, h: 1.1, depth: 0.2 })),
    ...row(8, 1.2, width - 1.2, { y: 10.5, w: 1.5, h: 1.2, depth: 0.2, bars: { across: 2, up: 1 } }).filter((o) => Math.abs(o.at - WING) > 5.6),
    ...topArches,
    ...[-13.7, 13.7].map((x) => ({ at: WING + x, y: 13.1, w: 1.1, h: 1.9, arch: 'round', depth: 0.25, frame: 0.12 })),
  ]);
  wall(b, BRICK, [-WING, RECESS], [WING, RECESS], 4.4, 9.4, arches.flatMap((at) => [-0.68, 0.68].map((dx) => ({ at: at + dx, y: 5.0, w: 1.05, h: 3.2, arch: 'round', depth: 0.15, bars: { across: 1, up: 2 } }))), { inset: 0.3 });
  b.box('limestone', -WING, WING, 9.55, 9.95, RECESS, RECESS + 0.3, { skip: 'back', bottom: true }); // cornice
  b.box('limestone', -WING, WING, 16.25, H.center + 0.25, RECESS, RECESS + 0.3, { skip: 'back', bottom: true });
  const face = onFace(b, 1, [-WING, RECESS], [WING, RECESS]);
  // Each top-floor arch reads as two flat-topped windows: a stone panel fills
  // its half-round top, a post stands down the middle, both just before the glass
  for (const { at } of topArches) {
    face.disc('limestone', at, 14.25, 1.05, -0.24, 0, Math.PI, 8);
    face.panel('limestone', at - 0.15, at + 0.15, 12.8, 14.25, -0.24);
  }
  // Frieze under the cornice: two brick panels, then a green marble one, two brick ones in the middle
  for (let i = -14; i < 14; i++) {
    const s = WING + (i + 0.5) * 1.133;
    face.panel((i - 1) % 3 === 0 ? 'verdeMarble' : BRICK, s - 0.425, s + 0.425, 15.7, 16.15);
  }

  // White stone entrance pavilion with its deep arched doorway and statue niches
  const front = -10.7, px = 5.1, top = 11.7;
  wall(b, 'limestone', [-px, front], [px, front], H.terrace, top, [
    { at: px, y: H.terrace, w: 4.0, h: 6.7, arch: 'round', depth: 1.9, fill: 'castStone', reveal: 'castStone', frame: 0.45, frameLayer: 'castStone' },
    ...[-3.55, 3.55].map((x) => ({ at: px + x, y: 5.3, w: 0.95, h: 2.5, arch: 'round', depth: 0.4, fill: 'castStone', reveal: 'castStone' })),
  ]);
  wall(b, 'limestone', [px, front], [px, RECESS], H.terrace, top);
  wall(b, 'limestone', [-px, RECESS], [-px, front], H.terrace, top);
  b.flat('limestone', rectangle(-px, px, RECESS, front), top);
  b.box('limestone', -2.9, 2.9, top, top + 0.8, RECESS, front); // stepped top
  const portal = onFace(b, 1, [0, front], [px, front]); // s = x here
  for (const x of [-2.1, 0, 2.1]) portal.diamond('verdeMarble', x, 11.2, 0.35);
  // Green marble strip just under the stepped top edge
  portal.panel('verdeMarble', -2.8, 2.8, top + 0.5, top + 0.7);
  for (const side of [-1, 1]) {
    const strip = (x0, x1, y0, y1) => portal.panel('verdeMarble', Math.min(side * x0, side * x1), Math.max(side * x0, side * x1), y0, y1);
    strip(2.6, 2.8, top - 0.1, top + 0.5);
    strip(2.6, px, top - 0.3, top - 0.1);
    b.cylinder('verdeMarble', side * 2.25, front + 0.21, 0.14, H.terrace, 6.4); // shaft beside the arch
  }
  // Deep in the arch: bronze double doors with raised panels, the inscription,
  // and a round white relief between gold mosaics
  const DOOR = { half: 1.65, y0: H.terrace, y1: 5.4 };
  portal.panel('bronze', -DOOR.half, DOOR.half, DOOR.y0, DOOR.y1, -1.87);
  portal.panel('shadow', -0.02, 0.02, DOOR.y0, DOOR.y1, -1.855);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
    const x = side * (0.32 + i * 0.52), y = DOOR.y0 + 0.35 + j * 0.58;
    portal.panel('door', x - 0.21, x + 0.21, y - 0.23, y + 0.23, -1.855);
    portal.panel('bronze', x - 0.14, x + 0.14, y - 0.16, y + 0.16, -1.84);
  }
  b.sign('EDWARD L. DOHENY JR.', [-1.6, front - 1.87], [1.6, front - 1.87], 5.82, 6.1, '#7A6E5C');
  b.sign('MEMORIAL LIBRARY', [-1.6, front - 1.87], [1.6, front - 1.87], 5.5, 5.78, '#7A6E5C');
  for (const side of [-1, 1]) {
    const p = (x, y) => [side * x, y, front - 1.87];
    b.quad('gold', p(0.3, 6.5), p(1.75, 6.5), p(1.35, 7.6), p(0.3, 8.0), [0, 0, 1]);
  }
  portal.disc('white', 0, 7.2, 0.7, -1.85);
  // Lantern posts either side of the entrance
  for (const side of [-1, 1]) {
    const x = side * LANTERN.x, z = LANTERN.z, y = H.terrace;
    b.box('bronze', x - 0.2, x + 0.2, y, y + 0.35, z - 0.2, z + 0.2);
    b.cylinder('bronze', x, z, 0.1, y + 0.35, y + 2.6, { sides: 8, cap: false });
    b.box('bronze', x - 0.52, x + 0.52, y + 2.6, y + 2.7, z - 0.1, z + 0.1, { bottom: true });
    for (const [dx, r, glass, tip] of [[0, 0.13, 3.15, LANTERN.height], [-0.42, 0.1, 3.0, 3.15], [0.42, 0.1, 3.0, 3.15]]) {
      b.box('lanternGlass', x + dx - r, x + dx + r, y + 2.7, y + glass, z - r, z + r, { skip: 'top', bottom: true });
      b.pyramid('bronze', rectangle(x + dx - r, x + dx + r, z - r, z + r), y + glass, [x + dx, y + tip, z]);
    }
  }
  // The statues in their niches
  for (const x of [-3.55, 3.55]) b.box('white', x - 0.25, x + 0.25, 5.5, 7.2, front - 0.35, front - 0.1, { skip: 'back' });

  // The parts of the center block that stand above the wings
  wall(b, BRICK, [WING, RECESS], [WING, COURT.front], H.wing, H.center);
  wall(b, BRICK, [-WING, COURT.front], [-WING, RECESS], H.wing, H.center);
  wall(b, BRICK, [WING, COURT.front], [COURT.x, COURT.front], H.wing, H.center);
  wall(b, BRICK, [-COURT.x, COURT.front], [-WING, COURT.front], H.wing, H.center);
  b.flat('gravel', rectangle(-WING, WING, COURT.front, RECESS), H.center);
}

// Courtyard near the back, and the low range behind it
function buildRear(b) {
  const windows = (length) => row(Math.round(length / 4.4), 1, length - 1, { y: 5.3, w: 1.4, h: 2.4, depth: 0.2, bars: { across: 2, up: 2 } });
  wall(b, BRICK, [COURT.x, COURT.front], [-COURT.x, COURT.front], 0, H.center, windows(COURT.x * 2));
  wall(b, BRICK, [-COURT.x, COURT.back], [COURT.x, COURT.back], 0, H.wing, windows(COURT.x * 2));
  wall(b, BRICK, [-COURT.x, COURT.front], [-COURT.x, COURT.back], 0, H.wing, windows(COURT.front - COURT.back));
  wall(b, BRICK, [COURT.x, COURT.back], [COURT.x, COURT.front], 0, H.wing, windows(COURT.front - COURT.back));
  banded(b, wingZones, [WING, BACK], [-WING, BACK], sideWindows(WING * 2));
  b.flat('gravel', rectangle(-WING, WING, BACK, COURT.back), H.wing);
  for (const side of [-1, 1]) b.flat('gravel', rectangle(side * COURT.x, side * WING, COURT.back, COURT.front), H.wing);
}

// The book-stack tower: tall narrow louvered arches in groups of three
function buildTower(b) {
  const { x, shoulder, front, back } = TOWER;
  const zones = [[H.center, H.tower - 0.3, BRICK], [H.tower - 0.3, H.tower, 'stone']];
  // One face: its louver groups (centers along the wall), and small stone
  // squares in a row above them, `reach` meters either side of the middle
  const side = (from, to, groups, reach) => {
    banded(b, zones, from, to, groups.flatMap((at) =>
      [-1.15, 0, 1.15].map((dx) => ({ at: at + dx, y: H.center + 1.6, w: 0.8, h: 3.6, arch: 'round', depth: 0.25, fill: 'louver', frame: 0.1 }))
    ));
    const on = onFace(b, 1, from, to), middle = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
    const n = Math.floor((reach - 0.25) / 0.7), y = H.tower - 0.65;
    for (let i = -n; i <= n; i++) on.panel('limestone', middle + i * 0.7 - 0.175, middle + i * 0.7 + 0.175, y - 0.175, y + 0.175);
  };
  const across = [x - 3.95, x, x + 3.95], along = row(5, 1.3, front - back - 1.3, {}).map((group) => group.at);
  const bay = { inner: 5.7, outer: x + 0.1, deep: 1.8 }; // the plain end bays at the corners
  side([-x, front], [x, front], across, bay.inner);
  side([x, back], [-x, back], across, bay.inner);
  side([x, front], [x, back], along, (front - back) / 2 - bay.deep);
  side([-x, back], [-x, front], along, (front - back) / 2 - bay.deep);
  b.flat('gravel', rectangle(-x, x, back, front), H.tower);
  // End bays: 0.1 m proud, a little above the roof line, each with a stone cap band
  const capped = H.tower + 0.25, cap = capped - 0.35, edge = 0.03;
  for (const [x0, x1] of [[-bay.outer, -bay.inner], [bay.inner, bay.outer]]) {
    for (const [z0, z1] of [[front - bay.deep, front + 0.1], [back - 0.1, back + bay.deep]]) {
      b.box(BRICK, x0, x1, H.center, cap, z0, z1, { skip: 'top' });
      b.box('limestone', x0 - edge, x1 + edge, cap, capped, z0 - edge, z1 + edge, { bottom: true });
    }
  }
  // Lower shoulders on each side
  for (const side of [-1, 1]) {
    const a = side * x, c = side * shoulder;
    b.box(BRICK, Math.min(a, c), Math.max(a, c), H.center, H.shoulder, back + 2, front - 2, { skip: side < 0 ? 'right' : 'left', topLayer: 'gravel' });
    b.box('limestone', Math.min(a, c) - (side < 0 ? 0.1 : 0), Math.max(a, c) + (side > 0 ? 0.1 : 0), H.shoulder - 0.5, H.shoulder + 0.05, back + 1.9, front - 1.9, { skip: side < 0 ? 'right' : 'left', bottom: true });
  }
}

export function buildDoheny({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  buildWing(b, 1);
  buildWing(b, -1);
  buildCenter(b);
  buildRear(b);
  buildTower(b);
  // Walking: the entrance steps and the terrace can be walked on (see
  // player/walk-surfaces.js). What blocks comes from the drawing's own
  // measurements (USC's footprint, used before, strayed from the drawn walls
  // by up to 2 m): the wings, the center block, the courtyard range at the
  // back (its courtyard open), the entrance pavilion on the terrace with the
  // deep recess of its doors, the wing balconies, and the terrace's front
  // wall, 0.95 m above the terrace: from the terrace it can be jumped (a
  // 1.8 m drop to the street), from the street it is too high.
  const ring = (points) => points.map(([x, z]) => b.toScene(x, z));
  const point = (x, z) => b.toScene(x, z);
  const { steps, run } = STEPS;
  const pavilion = { front: -10.7, px: 5.1, door: 2.0, recess: 1.9, top: 11.7 };
  const collision = [
    boxSolid(b, -WING, WING, COURT.front, RECESS, -Infinity, H.center), // the center block
    boxSolid(b, -WING, WING, BACK, COURT.back, -Infinity, H.wing), // the range behind the courtyard
    ...[-1, 1].flatMap((side) => [
      boxSolid(b, side * WING, side * HALF, BACK, 0, -Infinity, H.wing), // a wing
      boxSolid(b, side * COURT.x, side * WING, COURT.back, COURT.front, -Infinity, H.wing), // beside the courtyard
      boxSolid(b, side * (WING + (HALF - WING) / 2) - 2.1, side * (WING + (HALF - WING) / 2) + 2.1, 0, 0.7, 4.5, 5.5), // balcony
      boxSolid(b, side < 0 ? -WING : 4.6, side < 0 ? -4.6 : WING, -4.45, -4, -Infinity, H.terrace + 0.95), // terrace wall
    ]),
    // The pavilion: solid either side of its doors, the doors 1.9 m in, the arch over them
    ...[-1, 1].map((side) => boxSolid(b, side * pavilion.door, side * pavilion.px, RECESS, pavilion.front, -Infinity, pavilion.top + 0.8)),
    boxSolid(b, -pavilion.door, pavilion.door, RECESS, pavilion.front - pavilion.recess, -Infinity, pavilion.top + 0.8),
    boxSolid(b, -pavilion.door, pavilion.door, pavilion.front - pavilion.recess, pavilion.front, H.terrace + 6.7 - pavilion.door, pavilion.top + 0.8),
    // The lantern posts on the terrace
    ...[-1, 1].map((side) => boxSolid(b, side * LANTERN.x - 0.2, side * LANTERN.x + 0.2, LANTERN.z - 0.2, LANTERN.z + 0.2, -Infinity, H.terrace + LANTERN.height)),
  ];
  const walk = [
    { ring: ring(rectangle(-WING, WING, RECESS, -4)), y: H.terrace },
    // The steps count as a slope touching the front edge of every step, so feet never sink into them
    { ring: ring(rectangle(-4.6, 4.6, -4, -4 + run * (steps + 1))), ramp: { from: point(0, -4 + run * (steps + 1)), to: point(0, -4 + run), y0: 0, y1: H.terrace } },
  ];
  // Crossings to check: across the terrace into the pavilion's recess, up to its doors (which stay shut)
  const passages = [
    passage(b, 'Doheny pavilion recess, to the doors', [0, -6], [0, pavilion.front - pavilion.recess + 0.45], H.terrace),
    passage(b, 'Doheny pavilion doors', [0, -6], [0, pavilion.front - pavilion.recess - 1.5], H.terrace, 'blocked'),
  ];
  return { height: H.tower, collision, walk, passages };
}
