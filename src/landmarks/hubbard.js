// John R. Hubbard Hall (USC code JHH, Student Administrative Services): a
// three-story brick U open to campus south under tiled hip roofs, with a center
// bay standing out of its north front behind a raised terrace, and a one-story
// block filling most of the court. What the numbers rest on:
//   * measured: the plan (USC's footprint turned onto the campus grid), the
//     doors' places (USC's entrance points) and the roof heights (LiDAR);
//   * read off four photographs (reference/building-photos/usc-JHH), to about
//     0.2 to 0.5 m: all windows, the portal, terrace, urns, awning, wooden stair
//     and downspouts.
// Guesses:
//   * front: its east half, partly mirrored from the west; how far the portal,
//     its balcony and the iron rails stand out; plain shapes for its carving;
//   * the awning's length (about 1.5 m either way), and everything under it;
//   * long sides: the three northernmost windows on each floor, and the west
//     side's whole ground floor (behind shrubs);
//   * every window in the court and in the east wing's south end; plain doors;
//   * a hip, not a gable, on the west wing's south end (LiDAR would allow both);
//   * the infill's gravel roof, the brick color, the lighter brick sills.
// Left out: the stair down under the awning (its depth is unknown, so it is
// closed), basement windows, a handrail on the terrace steps, the pale areas
// the aerial photo shows in the roof. All doors are shut.
import { Builder, circle, rectangle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'hubbardBrick', STONE = 'limestone', WOOD = 'tanStucco', IRON = 'darkFrame', TILE = 'villageTile', METAL = 'bronzeGreen', AWNING_CLOTH = 'colRim';

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east. The front
// is laid out by the distance d from its middle line.
const MIDDLE = 159.82;
const NORTH = -40.0, BAY = -38.75, SOUTH = -64.98, COURT = -50.64; // wall lines, x
const W0 = 141.97, W1 = 153.24, E0 = 166.4, E1 = 177.72; // the two wings, z
const BAY_W = 148.15, BAY_E = 171.48;
const INFILL = { x0: -64.95, x1: COURT, z0: 157.65, z1: E0, top: 4.9 };
const EAVE = 11.5, RIDGE = 14.7; // EAVE: the tiles' height over the wall line
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const EDGE = 0.12; // thickness of the roof at its edge
const TOP = EAVE - EDGE + 0.02; // walls end just inside the roof

// ---------- roof ----------
// Each corner of the main walls with the ridge point its hip or valley climbs
// to, in order round the building. Every slope lies between two neighbors here.
const NW = [-45.32, 147.61], NE = [-45.32, 172.06], SW = [-59.3, 147.61], SE = [-59.3, 172.06], BW = [-45.32, 154.72], BE = [-45.32, 164.92];
const ROOF = [
  [[NORTH, W0], NW], [[NORTH, BAY_W], BW], [[BAY, BAY_W], BW], [[BAY, BAY_E], BE], [[NORTH, BAY_E], BE], [[NORTH, E1], NE],
  [[SOUTH, E1], SE], [[SOUTH, E0], SE], [[COURT, E0], NE], [[COURT, W1], NW], [[SOUTH, W1], SW], [[SOUTH, W0], SW],
];
const PLAN = ROOF.map(([corner]) => corner); // the three-story part
// The eaves run on down the same slopes to one level, 0.33 to 0.41 m past the walls
const DROP = 0.2, BEYOND = DROP / (RIDGE - EAVE), EAVE_LOW = EAVE - DROP;
const EAVES = ROOF.map(([[x, z], [rx, rz]]) => [x + (x - rx) * BEYOND, z + (z - rz) * BEYOND]);

// ---------- the terrace (across: distance from the middle line, the same both sides) ----------
const FLOOR = 1.05, WALL_TOP = 1.7;
const FRONT_WALL = { x0: -33.2, x1: -32.8, half: 8.65 };
const FLIGHT = { d0: 9.55, d1: 12.4, top: -34.9, foot: -32.8, risers: 7, rise: 0.15, run: 0.3 };
// The cheek walls fill the whole width up to the steps, so no pocket is left behind the pedestals
const CHEEKS = [
  { x0: FLIGHT.top, x1: -33.25, d0: 8.85, d1: FLIGHT.d0 },
  { x0: FLIGHT.top, x1: -33.25, d0: FLIGHT.d1, d1: 12.9 },
  { x0: NORTH, x1: -33.25, d0: 12.9, d1: 13.3 },
];
const PEDESTAL = { x0: -33.25, x1: -32.35, top: 1.25, across: [[8.65, 9.55], [12.4, 13.3]] };
const URN = [[1.25, 0.4], [1.35, 0.4], [1.45, 0.26], [1.6, 0.28], [1.75, 0.41], [2.3, 0.43], [2.4, 0.475], [2.6, 0.475]]; // [y, radius]

// ---------- the wooden stair and the awning ----------
const STAIR = { x0: -67.0, x1: SOUTH, foot: 144.3, top: 146.7, end: 150.4, y: 1.2, risers: 8, run: 0.3, rail: 1.0, thick: 0.1 };
const FIRST_STEP = STAIR.top - (STAIR.risers - 1) * STAIR.run; // the front of the lowest step, where the rail begins
const AWNING = { z: 145.04, half: 1.35, x0: NORTH, x1: -36.3, low: 1.1, spring: 3.2, crown: 4.6 };

// ---------- openings (`on`: their center, a campus-grid coordinate) ----------
const pane = (on, w, y0, y1, more) => ({ on, w, y: y0, h: y1 - y0, depth: 0.2, fill: 'glassLight', bars: { across: w > 0.95 ? 4 : 2, up: 4 }, barLayer: WOOD, barWidth: 0.015, casing: 0.08, mullion: w > 0.95, ...more });
const casement = (on, w, y0, y1) => pane(on, w, y0, y1, { sill: true });
const frenchDoor = (on, w, y0, y1, more) => pane(on, w, y0, y1, { kick: 0.5, mullion: w > 1.3, rail: y1 - 0.7, ...more });
const plainDoor = (on) => ({ on, w: 0.9, y: 0, h: 2.12, depth: 0.12, fill: WOOD, reveal: BRICK });
const bothSides = (...list) => list.flatMap((d) => [MIDDLE - d, MIDDLE + d]);

const LONG = [[-62.0, 1.2], [-58.4, 1.25], [-55.9, 0.85], [-54.65, 0.85], [-52.1, 1.2], [-48.45, 1.25], [-46.0, 0.85], [-44.7, 0.85], [-42.2, 1.0]]; // [x, width]
const LONG_UPPER = LONG.flatMap(([x, w]) => [casement(x, w, 5.25, 7.0), casement(x, w, 8.4, 10.2)]);
const SIDE_DOOR = { on: -49.44, w: 1.1, y: 0, h: 3.3, depth: 0.15, fill: WOOD };
const EAST_LOW = [
  ...[-58.3, -52.1].map((x) => ({ on: x, w: 1.25, y: 2.0, h: 1.5, depth: 0.08, fill: 'redStone', reveal: BRICK, sill: true })), // bricked up
  { on: -55.25, w: 1.35, y: 2.0, h: 1.5, depth: 0.15, fill: 'charcoal', casing: 0.08, sill: true },
  SIDE_DOOR,
  casement(-47.85, 1.4, 1.5, 3.3),
];
const DOWNSPOUTS = { east: [-57.0, -51.0], west: [-64.0, -53.5] };

const PORTAL = { half: 1.6, y0: 0.95, top: 5.1, out: 0.2, slab: [5.0, 5.2], deep: 0.6, rail: 5.95 };
const UPPER = { half: 1.1, y0: 5.15, top: 8.4, out: 0.12 };
// 1 cm up, so that its sill is not level with the terrace
const PORTAL_DOOR = frenchDoor(MIDDLE, 1.6, FLOOR + 0.01, 4.2, { arch: 'round', depth: 0.35, reveal: STONE, rail: 0 });
const PORTAL_WINDOW = pane(MIDDLE, 0.95, 5.25, 7.25, { arch: 'round', depth: 0.3, reveal: STONE, mullion: false });
const ARCHED = bothSides(6.6).map((z) => pane(z, 0.8, 1.35, 3.55, { arch: 'round', reveal: STONE, surround: 0.25 }));
const BALCONIES = [...bothSides(9.8).map((z) => [z, 1.2]), ...bothSides(3.2).map((z) => [z, 1.1])];
const NARROW = bothSides(5.6, 6.95);
const FRONT = [
  // Holes behind the portal's two stone surrounds, a little wider than their openings
  { on: MIDDLE, w: 2.0, y: FLOOR, h: 3.4, depth: 0.01, fill: null }, { on: MIDDLE, w: 1.2, y: 5.2, h: 2.2, depth: 0.01, fill: null },
  ...bothSides(3.2).map((z) => frenchDoor(z, 1.4, FLOOR, 3.75)), ...bothSides(9.8).map((z) => frenchDoor(z, 1.6, FLOOR, 3.75)),
  ...ARCHED,
  ...BALCONIES.map(([z, w]) => pane(z, w, 5.0, 7.35)), ...NARROW.map((z) => casement(z, 0.9, 5.45, 7.3)),
  ...[...BALCONIES, ...NARROW.map((z) => [z, 0.9]), [MIDDLE, 0.9]].map(([z, w]) => casement(z, w, 8.75, 10.5)),
];
// Each end of the front has one column of openings, 12 to 15 cm from the inside corner
const END_DOORS = [147.5, 172.1];
const endColumn = (z) => [frenchDoor(z, 1.0, FLOOR, 3.6), casement(z, 1.0, 5.1, 6.9), casement(z, 1.0, 8.2, 10.1)];
const SOUTH_DOOR = 147.69;
const WEST_END = [
  ...[144.0, 147.6, 151.2].flatMap((z) => [casement(z, 1.0, 5.25, 7.0), casement(z, 1.0, 8.4, 10.2)]),
  ...[144.0, 151.2].map((z) => casement(z, 1.0, 1.9, 3.6)),
  frenchDoor(SOUTH_DOOR, 1.0, STAIR.y, 3.5),
];

// ---------- helpers ----------
// The two ends of a wall, left to right as seen from outside
const facingNorth = (x, z0, z1) => [[x, z1], [x, z0]];
const facingSouth = (x, z0, z1) => [[x, z0], [x, z1]];
const facingEast = (z, x0, x1) => [[x0, z], [x1, z]];
const facingWest = (z, x0, x1) => [[x1, z], [x0, z]];
const along = ([from, to], on) => { const axis = from[0] === to[0] ? 1 : 0; return Math.abs(on - from[axis]); }; // meters from the wall's left end
const across = (side, d0, d1) => [MIDDLE + side * d0, MIDDLE + side * d1].sort((p, q) => p - q);

// A wall's own axes: x along it from its left end, z out of it
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const plate = (f, layer, s0, s1, y0, y1, t) => f.quad(layer, [s0, y0, t], [s1, y0, t], [s1, y1, t], [s0, y1, t], [0, 0, 1]);

// A wall with its openings and their woodwork
function clad(b, run, y0, y1, openings = [], layer = BRICK) {
  const placed = openings.map((o) => ({ reveal: o.fill === null ? layer : WOOD, ...o, at: along(run, o.on) }));
  wall(b, layer, ...run, y0, y1, placed);
  const f = face(b, run);
  for (const o of placed) woodwork(f, o);
}

// What stands in and round one opening: a wooden frame, a middle post, the solid
// foot of a glazed door and the rail under its top light, a brick sill, a stone surround
function woodwork(f, o) {
  const s0 = o.at - o.w / 2, s1 = o.at + o.w / 2, back = -o.depth;
  if (o.casing) {
    const c = o.casing, outer = openingOutline(o), inner = openingOutline({ ...o, y: o.y + c, w: o.w - c * 2, h: o.h - c * 2 });
    outer.forEach((p, i) => {
      const j = (i + 1) % outer.length;
      f.quad(WOOD, [...p, back + 0.06], [...outer[j], back + 0.06], [...inner[j], back + 0.06], [...inner[i], back + 0.06], [0, 0, 1]);
    });
  }
  if (o.mullion) plate(f, WOOD, o.at - 0.04, o.at + 0.04, o.y, o.y + o.h - (o.arch ? o.w / 2 : 0), back + 0.055);
  if (o.kick) plate(f, WOOD, s0, s1, o.y, o.y + o.kick, back + 0.05);
  if (o.rail) plate(f, WOOD, s0, s1, o.rail - 0.05, o.rail + 0.05, back + 0.05);
  if (o.sill) f.box('redStone', s0 - 0.08, s1 + 0.08, o.y - 0.08, o.y, 0, 0.05, { skip: 'back', bottom: true });
  if (o.surround) surround(f, o, o.surround, 0.06);
}

// A raised stone ring round an opening, with its inner and outer edges
function surround(f, o, wide, out) {
  const inner = openingOutline(o), outer = openingOutline({ ...o, y: o.y - wide, w: o.w + wide * 2, h: o.h + wide * 2 }), middle = o.y + o.h / 2;
  inner.forEach((p, i) => {
    const j = (i + 1) % inner.length, away = [(outer[i][0] + outer[j][0]) / 2 - o.at, (outer[i][1] + outer[j][1]) / 2 - middle, 0];
    f.quad(STONE, [...p, out], [...inner[j], out], [...outer[j], out], [...outer[i], out], [0, 0, 1]);
    f.quad(STONE, [...outer[i], 0], [...outer[j], 0], [...outer[j], out], [...outer[i], out], away);
    f.quad(STONE, [...p, 0], [...inner[j], 0], [...inner[j], out], [...p, out], away.map((v) => -v));
  });
}

// An iron rail in front of a wall: out from it at s0, along, and back at s1
function ironRail(f, s0, s1, deep, y0, y1) {
  const thick = 0.03, bar = 0.018, gap = 0.13, under = y1 - 0.04;
  f.box(IRON, s0, s1, under, y1, deep - thick, deep, { bottom: true });
  for (const s of [s0, s1 - thick]) f.box(IRON, s, s + thick, under, y1, 0, deep - thick, { skip: 'back front', bottom: true });
  const post = (s, t) => f.box(IRON, s, s + bar, y0, under, t, t + bar, { skip: 'top' });
  const n = Math.round((s1 - s0) / gap), m = Math.max(1, Math.round(deep / gap));
  for (let i = 0; i <= n; i++) post(s0 + ((s1 - s0 - bar) * i) / n, deep - thick + 0.006);
  for (let i = 0; i < m; i++) for (const s of [s0 + 0.006, s1 - bar - 0.006]) post(s, (deep * i) / m);
}

// ---------- the north front ----------
function northFront(b) {
  const run = facingNorth(BAY, BAY_W, BAY_E), f = face(b, run), length = BAY_E - BAY_W, middle = along(run, MIDDLE);
  clad(b, run, START, TOP, FRONT);
  const returns = [facingWest(BAY_W, NORTH, BAY), facingEast(BAY_E, NORTH, BAY)];
  for (const side of returns) clad(b, side, START, TOP);
  clad(b, facingNorth(NORTH, W0, BAY_W), START, TOP, endColumn(END_DOORS[0]));
  clad(b, facingNorth(NORTH, BAY_E, E1), START, TOP, endColumn(END_DOORS[1]));

  // The stone frieze, round the bay's two corners
  const frieze = [10.8, TOP], proud = 0.04;
  f.box(STONE, -proud, length + proud, ...frieze, 0, proud, { skip: 'back', bottom: true });
  for (const side of returns) face(b, side).box(STONE, 0, BAY - NORTH, ...frieze, 0, proud, { skip: 'back left right', bottom: true });

  // The portal: a stone surround with a round-topped door, a balcony, and a second surround over it
  const P = PORTAL, U = UPPER;
  for (const [{ half, y0, top, out }, opening] of [[P, PORTAL_DOOR], [U, PORTAL_WINDOW]]) {
    clad(b, facingNorth(BAY + out, MIDDLE - half, MIDDLE + half), y0, top, [opening], STONE);
    f.box(STONE, middle - half, middle + half, y0, top, 0, out, { skip: 'front back' });
  }
  f.box(STONE, middle - P.half, middle + P.half, ...P.slab, 0, P.deep, { skip: 'back', bottom: true });
  ironRail(f, middle - P.half + 0.04, middle + P.half - 0.04, P.deep - 0.04, P.slab[1], P.rail);
  for (const [z, w] of BALCONIES) {
    const s0 = along(run, z) - w / 2 - 0.1, s1 = s0 + w + 0.2;
    f.box(IRON, s0, s1, 4.95, 5.0, 0, 0.3, { skip: 'back', bottom: true });
    ironRail(f, s0, s1, 0.3, 5.0, 5.85);
  }
}

// ---------- the terrace ----------
// Its floor, one piece: up to the front wall, the two flights, and the walls of the building
const TERRACE = [
  [NORTH, MIDDLE - 12.9], [FLIGHT.top, MIDDLE - 12.9], [FLIGHT.top, MIDDLE - 8.85], [FRONT_WALL.x0, MIDDLE - 8.85],
  [FRONT_WALL.x0, MIDDLE + 8.85], [FLIGHT.top, MIDDLE + 8.85], [FLIGHT.top, MIDDLE + 12.9], [NORTH, MIDDLE + 12.9],
  [NORTH, BAY_E], [BAY, BAY_E], [BAY, BAY_W], [NORTH, BAY_W],
];
const urnAt = (side, [d0, d1]) => [(PEDESTAL.x0 + PEDESTAL.x1) / 2, MIDDLE + (side * (d0 + d1)) / 2];

function terrace(b) {
  const W = FRONT_WALL, F = FLIGHT, P = PEDESTAL;
  b.flat('castStone', TERRACE, FLOOR);
  b.box(STONE, W.x0, W.x1, START, WALL_TOP, MIDDLE - W.half, MIDDLE + W.half);
  b.sign('STUDENT ADMINISTRATIVE SERVICES', [W.x1, 155.2], [W.x1, 152.1], 1.25, 1.5, '#3A3631');
  for (const side of [-1, 1]) {
    for (const c of CHEEKS) b.box(STONE, c.x0, c.x1, START, WALL_TOP, ...across(side, c.d0, c.d1));
    for (const ends of P.across) {
      b.box(STONE, P.x0, P.x1, START, P.top, ...across(side, ...ends));
      const [x, z] = urnAt(side, ends), ring = ([y, r]) => circle(x, z, r, 14).map(([px, pz]) => [px, y, pz]);
      for (let i = 1; i < URN.length; i++) b.loft(STONE, ring(URN[i - 1]), ring(URN[i]));
      const [top, r] = URN.at(-1);
      b.flat(STONE, circle(x, z, r, 14), top);
    }
    // Six treads; the terrace itself is the seventh step
    const [z0, z1] = across(side, F.d0, F.d1);
    for (let i = 1; i < F.risers; i++) {
      const x = F.top + (F.risers - i) * F.run;
      b.box(STONE, x - F.run, x, i === 1 ? START : (i - 1) * F.rise, i * F.rise, z0, z1, { skip: 'left front back' });
    }
    b.quad(STONE, [F.top, FLOOR - F.rise, z0], [F.top, FLOOR - F.rise, z1], [F.top, FLOOR, z1], [F.top, FLOOR, z0], [1, 0, 0]);
  }
}

// The maroon barrel awning over the basement stair, drawn as a closed block
function awning(b) {
  const { z, half, x0, x1, low, spring, crown } = AWNING, steps = 14;
  const p = (i) => { const a = (i / steps) * Math.PI; return [spring + Math.sin(a) * (crown - spring), z + Math.cos(a) * half]; };
  for (let i = 0; i < steps; i++) {
    const [ya, za] = p(i), [yc, zc] = p(i + 1), m = ((i + 0.5) / steps) * Math.PI;
    b.quad(AWNING_CLOTH, [x0, ya, za], [x1, ya, za], [x1, yc, zc], [x0, yc, zc], [0, Math.sin(m), Math.cos(m)]);
    b.tri(AWNING_CLOTH, [x1, spring, z], [x1, ya, za], [x1, yc, zc], [1, 0, 0]);
  }
  b.flat(AWNING_CLOTH, rectangle(x0, x1, z - half, z + half), spring, -1);
  b.box('charcoal', x0, x1 - 0.15, low, spring, z - half + 0.1, z + half - 0.1, { skip: 'left top' });
  b.box(STONE, x0, x1, START, low, z - half, z + half, { skip: 'left' });
  b.quad('charcoal', [x1 + 0.015, 0, z - 0.85], [x1 + 0.015, 0, z + 0.85], [x1 + 0.015, low - 0.02, z + 0.85], [x1 + 0.015, low - 0.02, z - 0.85], [1, 0, 0]);
  for (const side of [-1, 1]) {
    const c = z + side * (half - 0.05);
    b.box(IRON, x1 - 0.09, x1 - 0.03, low, spring, c - 0.03, c + 0.03, { skip: 'top' });
  }
  for (const [text, width, y] of [['Enrollment Services', 1.6, 3.95], ['John R.', 0.58, 3.66], ['Hubbard Hall', 1.05, 3.37]]) {
    b.sign(text, [x1, z + width / 2], [x1, z - width / 2], y, y + 0.22, '#F2EEE6', true, 'sans');
  }
}

// ---------- the other sides ----------
function otherSides(b) {
  const west = facingWest(W0, SOUTH, NORTH), east = facingEast(E1, SOUTH, NORTH);
  clad(b, west, START, TOP, [...LONG_UPPER, ...LONG.map(([x, w]) => casement(x, w, 1.9, 3.6))]);
  clad(b, east, START, TOP, [...LONG_UPPER, ...EAST_LOW]);
  // The east door: a blank panel over it, a dark pane in its upper half
  const f = face(b, east), s = along(east, SIDE_DOOR.on), back = -SIDE_DOOR.depth;
  plate(f, 'stuccoPale', s - 0.47, s + 0.47, 2.24, 3.22, back + 0.02);
  plate(f, 'charcoal', s - 0.3, s + 0.3, 1.15, 1.95, back + 0.02);
  for (const [run, list] of [[east, DOWNSPOUTS.east], [west, DOWNSPOUTS.west]]) {
    const side = face(b, run);
    for (const x of list) side.box(METAL, along(run, x) - 0.06, along(run, x) + 0.06, START, EAVE_LOW + 0.04, 0, 0.1, { skip: 'back top' });
  }

  clad(b, facingSouth(SOUTH, W0, W1), START, TOP, WEST_END);
  // Closed low down, where Town & Gown stands against it
  clad(b, facingSouth(SOUTH, E0, E1), START, TOP, [168.44, 172.04, 175.64].map((z) => casement(z, 1.0, 8.4, 10.2)));

  // Round the court, and above the one-story block's roof
  const I = INFILL, above = I.top - 0.02;
  const barWindows = (z) => [casement(z, 1.0, 5.25, 7.0), casement(z, 1.0, 8.4, 10.2)];
  clad(b, facingEast(W1, SOUTH, COURT), START, TOP, [plainDoor(-51.5)]);
  clad(b, facingSouth(COURT, W1, I.z0), START, TOP, [plainDoor(154.5), ...barWindows(155.5)]);
  clad(b, facingSouth(COURT, I.z0, E0), above, TOP, [159.8, 164.1].flatMap(barWindows));
  clad(b, facingWest(E0, SOUTH, COURT), above, TOP);
  clad(b, facingWest(E0, SOUTH, I.x0), START, above); // the 3 cm by which the wing passes the block
  clad(b, facingWest(I.z0, I.x0, I.x1), START, I.top, [plainDoor(-62.2), plainDoor(-53.1)]);
  clad(b, facingSouth(I.x0, I.z0, I.z1), START, I.top, [plainDoor(160.56)]);
  b.flat('gravel', rectangle(I.x0, I.x1, I.z0, I.z1), I.top);
}

// A straight bar running along z from [z, bottom] to [z, bottom], level or sloping
function beam(b, layer, x0, x1, [za, ya], [zc, yc], tall) {
  const p = (x, i, up) => (i ? [x, yc + up, zc] : [x, ya + up, za]);
  b.quad(layer, p(x0, 0, tall), p(x1, 0, tall), p(x1, 1, tall), p(x0, 1, tall), [0, 1, 0]);
  b.quad(layer, p(x0, 0, 0), p(x1, 0, 0), p(x1, 1, 0), p(x0, 1, 0), [0, -1, 0]);
  for (const [x, n] of [[x0, -1], [x1, 1]]) b.quad(layer, p(x, 0, 0), p(x, 1, 0), p(x, 1, tall), p(x, 0, tall), [n, 0, 0]);
  for (const [i, n] of [[0, -1], [1, 1]]) b.quad(layer, p(x0, i, 0), p(x1, i, 0), p(x1, i, tall), p(x0, i, tall), [0, 0, n]);
}

// The wooden stair and deck at the west wing's south door
const stairHeight = (z) => Math.min(STAIR.y, Math.max(0, (STAIR.y * (z - STAIR.foot)) / (STAIR.top - STAIR.foot)));
function woodenStair(b) {
  const S = STAIR, rise = S.y / S.risers, inner = S.x0 + S.thick;
  for (let i = 1; i < S.risers; i++) {
    const z = S.top - (S.risers - i) * S.run;
    b.box(WOOD, S.x0, S.x1, START, i * rise, z, z + S.run, { skip: 'right front' });
  }
  b.box(WOOD, S.x0, S.x1, START, S.y, S.top, S.end, { skip: 'right' });

  // Handrails on posts, with thin uprights between
  const cap = 0.06, top = S.rail - cap, first = FIRST_STEP;
  beam(b, WOOD, S.x0, inner, [first, stairHeight(first) + top], [S.top, S.y + top], cap);
  beam(b, WOOD, S.x0, inner, [S.top, S.y + top], [S.end, S.y + top], cap);
  b.box(WOOD, inner, S.x1, S.y + top, S.y + S.rail, S.end - S.thick, S.end, { bottom: true, skip: 'left right' });
  const upright = (x, z, half, y0, y1) => b.box(WOOD, x - half, x + half, y0, y1, z - half, z + half, { skip: 'top' });
  const x = S.x0 + S.thick / 2, end = S.end - S.thick / 2, posts = [first + 0.05, S.top, 148.55, end];
  for (const z of posts) upright(x, z, 0.045, Math.max(0, stairHeight(z) - rise), stairHeight(z) + top + 0.02);
  for (let z = first + 0.2; z < end - 0.1; z += 0.15) {
    if (posts.every((p) => Math.abs(p - z) > 0.07)) upright(x, z, 0.018, Math.max(0, stairHeight(z) - rise), stairHeight(z) + top + 0.01);
  }
  for (let px = x + 0.15; px < S.x1 - 0.12; px += 0.15) upright(px, end, 0.018, S.y, S.y + top + 0.01);
  upright(S.x1 - 0.05, end, 0.045, S.y, S.y + top + 0.01);
}

// ---------- roofs ----------
function roofs(b) {
  const at = ([x, z], y) => [x, y, z];
  ROOF.forEach(([corner, ridge], i) => {
    const j = (i + 1) % ROOF.length, [next, nextRidge] = ROOF[j], e0 = EAVES[i], e1 = EAVES[j];
    b.quad(TILE, at(e0, EAVE_LOW), at(e1, EAVE_LOW), at(nextRidge, RIDGE), at(ridge, RIDGE), [0, 1, 0]); // a triangle where both climb to one point
    b.quad(BRICK, at(e0, EAVE_LOW - EDGE), at(e1, EAVE_LOW - EDGE), at(next, EAVE - EDGE), at(corner, EAVE - EDGE), [0, -1, 0]);
    b.quad(METAL, at(e0, EAVE_LOW - EDGE), at(e1, EAVE_LOW - EDGE), at(e1, EAVE_LOW), at(e0, EAVE_LOW), [e1[1] - e0[1], 0, e0[0] - e1[0]]);
  });
}

// ---------- walking ----------
// Closed blocks at the outer face of the walls; the court's open slot stays open.
// The tiled roofs are blocked in three steps each.
function collision(b) {
  const I = INFILL, W = FRONT_WALL, P = PEDESTAL, S = STAIR, A = AWNING;
  const box = (x0, x1, z0, z1, y1, y0) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const mix = (from, to, i) => from + ((to - from) * i) / 3;
  const hips = [ // [low, high] corners at the eaves, then at the ridge
    [[SOUTH, W0], [NORTH, W1], SW, NW], [[SOUTH, E0], [NORTH, E1], SE, NE], [[COURT, W0], [NORTH, E1], NW, NE], [[COURT, BAY_W], [BAY, BAY_E], BW, BE],
  ];
  const part = (S.top - FIRST_STEP) / 4; // the sloping rail, in four pieces
  const slope = (z0, z1) => box(S.x0, S.x0 + S.thick, z0, z1, stairHeight(z1) + S.rail);
  return [
    ringSolid(b, PLAN, -Infinity, EAVE),
    box(I.x0, I.x1, I.z0, I.z1, I.top),
    ...hips.flatMap(([low, high, r0, r1]) => [0, 1, 2].map((i) =>
      box(mix(low[0], r0[0], i), mix(high[0], r1[0], i), mix(low[1], r0[1], i), mix(high[1], r1[1], i), mix(EAVE, RIDGE, i + 1), mix(EAVE, RIDGE, i)))),
    // The portal and its balcony, five meters up
    box(BAY, BAY + PORTAL.out, MIDDLE - PORTAL.half, MIDDLE + PORTAL.half, PORTAL.slab[0]),
    box(BAY, BAY + PORTAL.deep, MIDDLE - PORTAL.half, MIDDLE + PORTAL.half, PORTAL.rail, PORTAL.slab[0]),
    // The terrace's walls, pedestals and urns
    box(W.x0, W.x1, MIDDLE - W.half, MIDDLE + W.half, WALL_TOP),
    ...[-1, 1].flatMap((side) => [
      ...CHEEKS.map((c) => box(c.x0, c.x1, ...across(side, c.d0, c.d1), WALL_TOP)),
      ...P.across.flatMap((ends) => [
        box(P.x0, P.x1, ...across(side, ...ends), P.top),
        ringSolid(b, circle(...urnAt(side, ends), 0.44, 10), P.top, URN.at(-1)[0]),
      ]),
    ]),
    box(A.x0, A.x1, A.z - A.half, A.z + A.half, A.crown),
    // The wooden stair's rails
    ...[0, 1, 2, 3].map((i) => slope(FIRST_STEP + part * i, FIRST_STEP + part * (i + 1))),
    box(S.x0, S.x0 + S.thick, S.top, S.end, S.y + S.rail),
    box(S.x0 + S.thick, S.x1, S.end - S.thick, S.end, S.y + S.rail),
  ];
}

// A flight is given in two overlapping halves: each names one height, within half a meter of both its ends
function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Hubbard Hall, ${name}`, from, to, y, kind);
  const F = FLIGHT, middle = (F.d0 + F.d1) / 2, stair = (STAIR.x0 + STAIR.thick + STAIR.x1) / 2, court = (W1 + INFILL.z0) / 2;
  return [
    ...[['west', -1, END_DOORS[0]], ['east', 1, END_DOORS[1]]].flatMap(([name, side, door]) => {
      const z = MIDDLE + side * middle;
      return [
        go(`${name} terrace steps, lower half`, [F.foot + 0.9, z], [-34.3, z], 0.38),
        go(`${name} terrace steps, upper half`, [-33.7, z], [-35.9, z], 0.75),
        go(`${name} end of the terrace, to the door`, [-36.2, door], [NORTH + 0.6, door], FLOOR),
        go(`${name} end door`, [NORTH + 1.0, door], [NORTH - 1.5, door], FLOOR, 'blocked'),
      ];
    }),
    go('terrace, end to end', [-36.4, MIDDLE - 11], [-36.4, MIDDLE + 11], FLOOR),
    go('portal door', [-36.8, MIDDLE], [BAY - 1.5, MIDDLE], FLOOR, 'blocked'),
    go('terrace front wall', [-34.2, MIDDLE], [-31.6, MIDDLE], FLOOR, 'blocked'),
    go('wooden stair, lower half', [stair, STAIR.foot - 0.6], [stair, 145.8], 0.38),
    go('wooden stair, upper half', [stair, 145.2], [stair, SOUTH_DOOR], 0.8),
    go('south door', [stair, SOUTH_DOOR], [SOUTH + 1.5, SOUTH_DOOR], STAIR.y, 'blocked'),
    go('court', [SOUTH - 1.4, court], [COURT - 0.7, court]),
    go('back of the court', [COURT - 1.2, court], [COURT + 1.5, court], 0, 'blocked'),
  ];
}

// The whole building's edge, with the court's open slot left out of it
const OUTLINE = [
  ...PLAN.slice(0, 7), [SOUTH, E0], [INFILL.x0, E0], [INFILL.x0, INFILL.z0], [COURT, INFILL.z0], ...PLAN.slice(9),
];

export function buildHubbard({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  northFront(b);
  terrace(b);
  awning(b);
  otherSides(b);
  woodenStair(b);
  roofs(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (x0, x1, z0, z1) => scene(rectangle(x0, x1, z0, z1));
  const F = FLIGHT, S = STAIR, W = FRONT_WALL, P = PEDESTAL, A = AWNING, seam = 0.05; // neighboring surfaces overlap, so no seam is left
  const outline = scene(OUTLINE), far = P.across[1][1];
  return {
    height: RIDGE,
    collision: collision(b),
    walk: [
      { ring: scene(TERRACE), y: FLOOR },
      // Each slope touches the front edge of every step
      ...[-1, 1].map((side) => ({
        ring: box(F.top - seam, F.foot, ...across(side, F.d0 - seam, F.d1 + seam)),
        ramp: { from: b.toScene(F.foot, MIDDLE), to: b.toScene(F.top, MIDDLE), y0: 0, y1: FLOOR },
      })),
      { ring: box(S.x0, S.x1, S.top, S.end), y: S.y },
      { ring: box(S.x0, S.x1, S.foot, S.top + seam), ramp: { from: b.toScene(S.x0, S.foot), to: b.toScene(S.x0, S.top), y0: 0, y1: S.y } },
    ],
    // The whole footprint, so no surveyed tree stands inside it, however short (first entry). The court is not in it.
    roofs: [
      { height: 0.1, ring: outline },
      { height: EAVE, ring: scene(PLAN) },
      { height: INFILL.top, ring: box(INFILL.x0, INFILL.x1, INFILL.z0, INFILL.z1) },
      { height: A.crown, ring: box(A.x0, A.x1, A.z - A.half, A.z + A.half) },
    ],
    paved: [ // no grass or trees through the terrace and the stair
      scene([
        [NORTH, MIDDLE - far], [P.x1, MIDDLE - far], [P.x1, MIDDLE - W.half], [W.x1, MIDDLE - W.half], [W.x1, MIDDLE + W.half], [P.x1, MIDDLE + W.half],
        [P.x1, MIDDLE + far], [NORTH, MIDDLE + far], [NORTH, BAY_E], [BAY, BAY_E], [BAY, BAY_W], [NORTH, BAY_W],
      ]),
      box(S.x0, S.x1, S.foot, S.end),
    ],
    passages: passages(b),
    minimap: [outline],
  };
}
