// Dr. Verna and Peter Dauterive Hall (USC code VPD). Built from the images
// in "Additional Source Imagery/VPD Images" (two photographs and two
// architect's renderings; see LANDMARKS.md), USC's footprint, the aerial
// photo, and LiDAR heights.
//   * A brick block about 40 x 48 m and 23.5 m to the eaves, with a band of
//     clay tile roof round a flat top (aerial photo).
//   * Three bands, as in the photographs: a two-story base of round-arched
//     openings under paired windows in brick striped with pale stone; a tall
//     middle of giant arches and slim arched windows, each a pale stone field
//     holding small windows and a panel; a top floor of small arched windows
//     in groups. Stone cornices divide them.
//   * South front: a pale stone tower (survey: 30.9 m). The arch at its foot
//     and the two arches east of it open into a covered porch, with the main
//     doors at its back (USC's footprint and doors 1510-1512).
//   * North side: a courtyard open to the north (survey: 11 m wide), with a
//     glazed bay of three tall arches at the back, a stone entrance block
//     lettered with the hall's name, a stair up each side of it, and a
//     terrace block either side (14.4 m).
//   * East side: a one-story arcade with a tile roof (survey: 5.3 m),
//     which OpenStreetMap maps as a separate building.
// Guesses: the porch's ceiling height and the east part of its back wall, the
// paired windows on the north wing ends, five arches in every top-floor
// group, seven slim windows on the west wall (at least five show in the
// photograph), and the tower's north side. The carving on the panels, the
// pergolas on the terraces, and the railings are not modeled.
import { Builder, rectangle } from './kit.js';
import { wall, banded, row, stripes } from './kit-walls.js';
import { addRoof } from '../roofs.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { boxSolid, openingPassages, passage, wallSolids } from './kit-solids.js';
import { signedArea } from './village.js';

const S = -108.5, N = -68.2, W = 199.8, E = 247.8; // the block (x south-north, z west-east)
const COURT = { south: -78, z0: 218.5, z1: 229.5 }; // open to the north
const TERRACE = { z0: 212, z1: 236, top: 14.4 }; // lower blocks either side of the courtyard
const BASE = 10.0, MAIN = 19.6, EAVE = 23.5, RISE = 2.9; // BASE: top of the lower cornice (LiDAR: the terrace deck at this cornice is at 9.7 m; photographs: 10 to 10.3)
const BAND = 0.9; // the lower cornice's stone band
const TOWER = { x0: -109.3, x1: -102.2, z0: 230.0, z1: 237.1, shaft: 27.6, top: 31 };
const ARCADE_TOP = 4.7; // survey: 5.3 m with its roof
// Walls with openings down to the ground are drawn from 10 cm below it, or the
// sliver wall() leaves under an opening would show as a line across the arch
const SUNK = 0.1, START = -SUNK - 0.02;
const sunk = (o) => (o.y > 0 ? o : { ...o, y: o.y - SUNK, h: o.h + SUNK });

const zonesTo = (top) => [[START, BASE - BAND, 'brick'], [BASE - BAND, BASE, 'stone'], [BASE, MAIN - 0.5, 'brick'], [MAIN - 0.5, MAIN, 'stone'], [MAIN, top - 0.4, 'brick'], [top - 0.4, top, 'stone']]; // the stone base is added between the arches (stoneBase)
const PANE = { depth: 0.2, reveal: 'castStone', fill: 'glassLight', bars: { across: 2, up: 2 }, barLayer: 'darkFrame', barWidth: 0.04 };
const groundArch = (at) => ({ at, y: 0, w: 2.7, h: 4.3, arch: 'round', depth: 0.5, reveal: 'castStone', frame: 0.3, frameLayer: 'castStone', fill: 'glassLight', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' });
const pair = (at) => [-0.65, 0.65].map((d) => ({ at: at + d, y: 5.4, w: 0.95, h: 2.4, depth: 0.3, reveal: 'castStone', fill: 'glassLight', bars: { across: 2, up: 3 }, barLayer: 'darkFrame' }));
const topGroup = (at) => row(5, at - 3.75, at + 3.75, { y: MAIN + 0.9, w: 0.95, h: 2.1, arch: 'round', depth: 0.3, reveal: 'castStone', frame: 0.14, frameLayer: 'castStone' });

// The tall openings of the middle band. Each is a recess holding a flat pale
// stone field with small windows cut in it and a pale panel standing out
// across the middle. The sizes of the windows are estimates from images.jpg.
const GIANT = { // two arched windows over a panel over two flat windows
  opening: { y: BASE + 0.9, w: 4.0, h: MAIN - BASE - 2.1, arch: 'round', depth: 0.45, reveal: 'castStone', frame: 0.5, frameLayer: 'castStone', fill: null },
  panel: [13.4, 14.6], panelInset: 0.38,
  windows: [-0.8, 0.8].flatMap((at) => [{ ...PANE, at, y: 14.8, w: 1.1, h: 2.6, arch: 'round' }, { ...PANE, at, y: 11.0, w: 1.2, h: 2.2 }]),
};
const SLIM = { // one arched window over a panel over a flat window
  opening: { y: 10.4, w: 1.3, h: 6.5, arch: 'round', depth: 0.3, reveal: 'castStone', frame: 0.3, frameLayer: 'castStone', fill: null },
  panel: [13.0, 14.2], panelInset: 0.2,
  windows: [{ ...PANE, at: 0, y: 14.4, w: 0.9, h: 2.3, arch: 'round' }, { ...PANE, at: 0, y: 10.7, w: 0.9, h: 2.1 }],
};

// A point `s` meters along the wall from -> to
const along = (from, to, s) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [from[0] + ((to[0] - from[0]) * s) / length, from[1] + ((to[1] - from[1]) * s) / length];
};

// What stands in one tall opening. The field runs 5 cm on behind the wall all
// round, so the wall's own arched edge trims it. The panel is limestone, a
// shade lighter: in the field's own color it would not show.
function tallWindow(b, from, to, { opening: o, panel, panelInset, windows }, at) {
  const half = o.w / 2 + 0.05;
  wall(b, 'castStone', along(from, to, at - half), along(from, to, at + half), o.y - 0.05, o.y + o.h + 0.05, windows.map((w) => ({ ...w, at: half + w.at })), { inset: o.depth });
  wall(b, 'limestone', along(from, to, at - o.w / 2), along(from, to, at + o.w / 2), ...panel, [], { inset: panelInset });
}

// The striped upper part of the base: two courses beside the paired windows and one under their sills
function courses(b, from, to, openings = []) {
  stripes(b, 'castStone', from, to, [6.1, 7.2], 0.5, openings);
  stripes(b, 'castStone', from, to, [5.05], 0.3, openings);
}

// The stone foot of a wall, stopping at every opening that reaches the ground
function stoneBase(b, from, to, openings = []) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const stops = [0, ...openings.filter((o) => o.y <= 0).sort((p, q) => p.at - q.at).flatMap((o) => [o.at - o.w / 2, o.at + o.w / 2]), length];
  for (let i = 0; i < stops.length; i += 2) {
    if (stops[i + 1] - stops[i] > 0.05) wall(b, 'stone', along(from, to, stops[i]), along(from, to, stops[i + 1]), START, 0.8, [], { inset: -0.03 });
  }
}

// One wall in the building's three bands. Each list holds places along the
// wall: giant arches, slim windows, glazed ground arches, paired windows, and
// top-floor groups. open: whole openings, for the ways into the porch.
function facade(b, from, to, top, { giants = [], slims = [], ground = [], pairs = [], groups = [], open = [] }) {
  const low = [...ground.map(groundArch), ...open, ...pairs.flatMap(pair)];
  const tall = [...giants.map((at) => ({ ...GIANT.opening, at })), ...slims.map((at) => ({ ...SLIM.opening, at }))];
  banded(b, zonesTo(top), from, to, [...low.map(sunk), ...tall, ...groups.flatMap(topGroup)]);
  for (const at of giants) tallWindow(b, from, to, GIANT, at);
  for (const at of slims) tallWindow(b, from, to, SLIM, at);
  stoneBase(b, from, to, low);
  courses(b, from, to, low);
}

// The south porch: USC's footprint gives its back and side walls, and piers
// that leave gaps at the two arches. Its ceiling height is a guess that clears
// the tower's door arch.
const FRONT = 1.18; // thickness of the wall in front of it
const PORCH = { x0: S + FRONT, x1: -103.1, z0: 231.1, z1: 246.6, top: 6.3 };
const TOWER_DOOR = { y: 0, w: 3.4, h: 6.2, arch: 'round', fill: null, reveal: 'castStone' };
// The ways in, measured along the south front from its west corner: behind the tower's door, then two arches
const PORCH_WAYS = [
  { ...TOWER_DOOR, at: (TOWER.z0 + TOWER.z1) / 2 - W },
  ...[40.6, 45.4].map((at) => ({ ...groundArch(at), fill: null })),
].map((o) => ({ ...o, depth: FRONT - 0.01 })); // the inner face's openings cover the last centimeter
const PORCH_OPENINGS = PORCH_WAYS.map((o) => ({ ...o, at: o.at - (PORCH.z0 - W) })); // the same, from the porch's west side

function porch(b) {
  const { x0, x1, z0, z1, top } = PORCH, length = z1 - z0;
  wall(b, 'brick', [x0, z1], [x0, z0], START, top, PORCH_OPENINGS.map((o) => ({ ...sunk(o), at: length - o.at, depth: 0.01, frame: 0 })));
  wall(b, 'brick', [x0, z0], [x1, z0], START, top);
  wall(b, 'brick', [x1, z1], [x0, z1], START, top);
  wall(b, 'brick', [x1, z0], [x1, z1], START, top, [
    { ...PANE, at: 2.3, y: 0, w: 3.6, h: 3.2, bars: { across: 3, up: 1 }, barLayer: 'door' }, // the main doors, shut
    { ...PANE, at: 13.4, y: 0, w: 2.2, h: 4.0, arch: 'round' },
  ].map(sunk));
  b.flat('castStone', rectangle(x0, x1, z0, z1), top, -1);
}

export function buildDauterive({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  // The tall part: a C open to the north. Roof first; it sets the wall height.
  const tall = [[S, W], [S, E], [N, E], [N, TERRACE.z1], [COURT.south, TERRACE.z1], [COURT.south, TERRACE.z0], [N, TERRACE.z0], [N, W]];
  const roofed = addRoof(layers.roof, layers.brick, tall.map(([x, z]) => b.toScene(x, z)), [], 'hipped', EAVE, RISE, index);
  const top = roofed.wallTop;
  const deep = N - S, name = 'Dr. VERNA and PETER DAUTERIVE HALL';
  // South front: three giant arches west of the tower, one east of it, over
  // six glazed ground arches and the two open ones of the porch
  const south = [5.4, 15, 24.6, 43.2], arches = [2.5, 7.5, 12.6, 17.6, 22.6, 27.7];
  facade(b, [S, W], [S, E], top, { giants: south, ground: arches, open: PORCH_WAYS, pairs: [...arches, 40.6, 45.4], groups: south });
  porch(b);
  // East and west sides, in meters from the south corner: seven slim windows,
  // then one giant arch near the north end. The west wall runs the other way.
  const slims = [10.0, 13.3, 16.6, 19.9, 23.2, 26.5, 29.8], giants = [35.9], groups = [5.2, 15.5, 25.8, 35.9];
  const bays = [0, 1, 2, 3, 4, 5, 6].map((i) => 4.2 + i * 5.3), back40 = (list) => list.map((s) => deep - s);
  facade(b, [S, E], [N, E], top, { slims, giants, groups, pairs: bays }); // no ground arches: the arcade stands there
  facade(b, [N, W], [S, W], top, { slims: back40(slims), giants: back40(giants), groups: back40(groups), pairs: bays, ground: bays });
  b.sign(name, [-95.2, E], [-81.7, E], 18.0, 18.6, '#D8C9A8');
  b.sign(name, [-81.7, W], [-95.2, W], 18.0, 18.6, '#D8C9A8');
  // North: the two wing ends (their paired windows are a guess), then the walls round the courtyard
  for (const [z0, z1] of [[E, TERRACE.z1], [TERRACE.z0, W]]) {
    const middle = [(z0 - z1) / 2];
    facade(b, [N, z0], [N, z1], top, { giants: middle, ground: middle, groups: middle, pairs: [3.4, 8.7] });
  }
  wall(b, 'brick', [N, TERRACE.z1], [COURT.south, TERRACE.z1], TERRACE.top, top);
  wall(b, 'brick', [COURT.south, TERRACE.z0], [N, TERRACE.z0], TERRACE.top, top);
  const back = TERRACE.z1 - TERRACE.z0;
  // Its own zones, so the glazing is not cut off at the lower cornice (images-1.jpg: it runs down to the deck)
  const backZones = [[0, 5.0, 'castStone'], [5.0, MAIN - 0.5, 'brick'], [MAIN - 0.5, MAIN, 'stone'], [MAIN, top - 0.4, 'brick'], [top - 0.4, top, 'stone']];
  banded(b, backZones, [COURT.south, TERRACE.z1], [COURT.south, TERRACE.z0], [
    ...row(3, back / 2 - 5.4, back / 2 + 5.4, { y: 5.4, w: 3.0, h: 12.6, arch: 'round', depth: 0.4, reveal: 'castStone', frame: 0.3, frameLayer: 'castStone', fill: 'glassLight', bars: { across: 2, up: 5 }, barLayer: 'darkFrame' }),
    ...row(5, back / 2 - 5.4, back / 2 + 5.4, { y: MAIN + 0.9, w: 1.2, h: 2.1, arch: 'round', depth: 0.3, reveal: 'castStone', frame: 0.14, frameLayer: 'castStone' }),
  ]);
  b.sign('Dr. VERNA and PETER DAUTERIVE HALL', [COURT.south, COURT.z1 - 0.6], [COURT.south, COURT.z0 + 0.6], 18.55, 19.05, '#B08A3C');

  // Terrace blocks either side of the courtyard: striped base, pale parapet
  for (const [z0, z1] of [[TERRACE.z0, COURT.z0], [COURT.z1, TERRACE.z1]]) {
    const zones = [[START, BASE - BAND, 'brick'], [BASE - BAND, BASE, 'stone'], [BASE, TERRACE.top - 1.2, 'castStone'], [TERRACE.top - 1.2, TERRACE.top, 'limestone']];
    const front = [[N, z1], [N, z0]], middle = (z1 - z0) / 2, low = [groundArch(middle), ...pair(middle)];
    banded(b, zones, ...front, [...low.map(sunk), { at: middle, y: BASE + 0.8, w: 3.2, h: 2.2, depth: 0.6, fill: 'shadow', reveal: 'castStone' }]);
    stoneBase(b, ...front, low);
    courses(b, ...front, low);
    // The side facing into the courtyard (outside is toward the courtyard's middle)
    const inner = z1 === COURT.z0 ? [[COURT.south, z1], [N, z1]] : [[N, z0], [COURT.south, z0]];
    banded(b, zones, ...inner);
    stoneBase(b, ...inner);
    courses(b, ...inner);
    b.flat('paving', rectangle(COURT.south, N, z0, z1), TERRACE.top - 1.0);
  }

  // Entrance block in the courtyard, lettered with the name, and a stair up each side of it
  const e = { x0: COURT.south, x1: -70.2, z0: COURT.z0 + 1.8, z1: COURT.z1 - 1.8, top: 5.0 };
  wall(b, 'limestone', [e.x1, e.z1], [e.x1, e.z0], 0, e.top, [{ at: (e.z1 - e.z0) / 2, y: 0, w: 2.6, h: 3.1, depth: 0.5, fill: 'gold', reveal: 'limestone', bars: { across: 2, up: 2 }, barLayer: 'door' }]);
  wall(b, 'limestone', [e.x0, e.z1], [e.x1, e.z1], 0, e.top);
  wall(b, 'limestone', [e.x1, e.z0], [e.x0, e.z0], 0, e.top);
  b.flat('paving', rectangle(e.x0, e.x1, e.z0, e.z1), e.top);
  b.sign('Dr. VERNA and PETER DAUTERIVE HALL', [e.x1, e.z1 - 0.5], [e.x1, e.z0 + 0.5], 3.75, 4.2, '#5A5248');
  const steps = 28, run = (N - 0.6 - e.x0 - 1.2) / steps;
  for (const [z0, z1] of [[COURT.z0, e.z0], [e.z1, COURT.z1]]) {
    for (let i = 0; i < steps; i++) b.box('limestone', N - 0.6 - (i + 1) * run, N - 0.6 - i * run, 0, ((i + 1) * e.top) / steps, z0, z1, { skip: 'left' });
    b.box('limestone', e.x0, e.x0 + 1.2, 0, e.top, z0, z1, { skip: 'left' });
  }
  // A guard rail along the front of the deck over the entrance (not in the
  // images, which do not show the deck's edge; a rail is assumed)
  b.box('darkFrame', e.x1 - 0.12, e.x1 - 0.04, e.top + 0.95, e.top + 1.03, e.z0, e.z1, { bottom: true });
  for (let z = e.z0; z <= e.z1 + 0.01; z += (e.z1 - e.z0) / 6) b.box('darkFrame', e.x1 - 0.11, e.x1 - 0.05, e.top, e.top + 0.95, z - 0.03, z + 0.03);

  // The tower on the south front: pale stone, an open arch into the porch at
  // its foot, open arched top, tile cap. Its front has three tall arched
  // windows over a panel over three columns of flat windows, which a second
  // panel divides, all cut straight into the stone (images.jpg; the sizes and
  // heights are estimates).
  const t = TOWER, tw = t.z1 - t.z0, tz = (t.z0 + t.z1) / 2;
  const door = { ...TOWER_DOOR, at: tw / 2, depth: S - t.x0 };
  const towerWindows = [-1.25, 0, 1.25].flatMap((d) => [
    { ...PANE, at: tw / 2 + d, y: 18.4, w: 0.95, h: 2.6, arch: 'round', depth: 0.3 },
    { ...PANE, at: tw / 2 + d, y: 14.5, w: 0.95, h: 2.4, depth: 0.3 },
    { ...PANE, at: tw / 2 + d, y: 10.7, w: 0.95, h: 2.3, depth: 0.3 },
  ]);
  const towerFaces = [[[t.x0, t.z0], [t.x0, t.z1]], [[t.x0, t.z1], [t.x1, t.z1]], [[t.x1, t.z1], [t.x1, t.z0]], [[t.x1, t.z0], [t.x0, t.z0]]];
  towerFaces.forEach(([from, to], i) => {
    wall(b, 'limestone', from, to, i === 0 ? START : EAVE - 4, t.shaft, [
      ...(i === 0 ? [sunk(door), ...towerWindows] : []),
      ...row(i % 2 === 0 ? 5 : 1, 0.7, tw - 0.7, { y: t.shaft - 3.6, w: 0.9, h: 2.5, arch: 'round', depth: 0.5, fill: 'shadow', reveal: 'castStone' }), // five south and north (north is a guess), one east and west
    ]);
  });
  // Its sides below that, where it stands out from the front
  wall(b, 'limestone', [t.x0, t.z1], [S, t.z1], START, EAVE - 4);
  wall(b, 'limestone', [S, t.z0], [t.x0, t.z0], START, EAVE - 4);
  // Pale panels between the rows of windows, and the lower cornice carried round it
  for (const [y0, y1] of [[13.2, 14.2], [17.2, 18.2]]) wall(b, 'castStone', [t.x0, tz - 1.9], [t.x0, tz + 1.9], y0, y1, [], { inset: -0.04 });
  b.box('castStone', t.x0 - 0.35, S, BASE - BAND, BASE, t.z0 - 0.35, t.z1 + 0.35, { skip: 'right', bottom: true });
  b.sign(name, [t.x0, 230.5], [t.x0, 236.6], 8.3, 8.75, '#5A5248');
  b.sign('635', [t.x0, 232.8], [t.x0, 234.3], 7.2, 7.8, '#5A5248');
  b.hipRoof(t.x0, t.x1, t.z0, t.z1, t.shaft, t.top - t.shaft - 0.3, { overhang: 0.8, soffit: 'castStone', fascia: 0.3 });

  // Walking, from the drawing's own measurements (USC's footprint, used
  // before, lies about 2 m north of the drawn south front, so it blocked a
  // strip of open ground in front of the hall and let a body into the
  // facade). The block is solid except the courtyard, which is open, and the
  // south porch, open under its ceiling through three arches cut by the lists
  // that draw them; the tower stands out from the south front. Each stair is
  // a slope touching the front edge of every step; the stairs meet on the
  // deck over the entrance block. The deck's front rail stops a body on the deck (it can
  // be jumped, to drop 5 m to the courtyard), and the block itself cannot be
  // entered from the ground because its deck stands 5 m above it.
  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const collision = [
    boxSolid(b, S, N, W, COURT.z0), boxSolid(b, S, COURT.south, COURT.z0, COURT.z1),
    // East of the courtyard: behind the porch, either side of it, and over it
    boxSolid(b, PORCH.x1, N, COURT.z1, E), boxSolid(b, S, PORCH.x1, COURT.z1, PORCH.z0), boxSolid(b, S, PORCH.x1, PORCH.z1, E),
    boxSolid(b, PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1, PORCH.top),
    // The porch's front wall and the tower in front of it, solid all the way up
    // but for the arches (no piece overlaps another: tree planting counts overlaps as open ground)
    ...wallSolids(b, [S, PORCH.z0], [S, PORCH.z1], 0, Infinity, PORCH_OPENINGS, FRONT),
    ...wallSolids(b, [t.x0, t.z0], [t.x0, t.z1], 0, Infinity, [door], S - t.x0),
    boxSolid(b, e.x1 - 0.12, e.x1 - 0.04, e.z0, e.z1, e.top, e.top + 1.03),
  ];
  const foot = N - 0.6, head = foot - steps * run; // where each stair starts and where it reaches the deck
  const walk = [
    { ring: scene(rectangle(e.x0, e.x1, e.z0, e.z1)), y: e.top },
    ...[[COURT.z0, e.z0], [e.z1, COURT.z1]].flatMap(([z0, z1]) => [
      { ring: scene(rectangle(head, foot + run, z0, z1)), ramp: { from: b.toScene(foot + run, (z0 + z1) / 2), to: b.toScene(head + run, (z0 + z1) / 2), y0: 0, y1: e.top } },
      { ring: scene(rectangle(e.x0, head + run, z0, z1)), y: e.top },
    ]),
  ];
  // Crossings to check: along the open ground in front of the south front (blocked before, by USC's
  // footprint), past the tower; into the front itself, which stays solid; and through the porch's three arches
  const porchRing = scene(rectangle(PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1));
  const passages = [
    ...PORCH_WAYS.map((o, i) => passage(b, `Dauterive south porch, ${['tower door', 'west arch', 'east arch'][i]}`, [(i === 0 ? t.x0 : S) - 1.4, W + o.at], [PORCH.x0 + 1.4, W + o.at])),
    passage(b, 'Dauterive south porch, pier between the arches', [S - 1.4, W + 43], [PORCH.x0 + 1.4, W + 43], 0, 'blocked'),
    passage(b, 'Dauterive south porch, main doors', [PORCH.x1 - 1.4, PORCH.z0 + 2.3], [PORCH.x1 + 1.4, PORCH.z0 + 2.3], 0, 'blocked'),
    passage(b, 'Dauterive south front, along the hall to the tower', [S - 1.4, W + 1], [S - 1.4, t.z0 - 1.5]),
    passage(b, 'Dauterive south front, past the tower', [t.x0 - 1.4, t.z0 - 1.5], [t.x0 - 1.4, t.z1 + 1.5]),
    passage(b, 'Dauterive south front wall', [S - 2, W + 10], [S + 2, W + 10], 0, 'blocked'),
    passage(b, 'Dauterive tower', [t.x0 - 2, (t.z0 + t.z1) / 2 + 2.5], [t.x0 + 2, (t.z0 + t.z1) / 2 + 2.5], 0, 'blocked'),
  ];
  // roofs: so no tree stands in the porch
  const ceilings = [{ ring: porchRing, height: PORCH.top }];
  return { height: top + (roofed.pitched ? RISE : 0), collision, walk, ceilings, roofs: ceilings, passages };
}

// The one-story arcade along the east side. OpenStreetMap maps it as its
// own long building (way/442277392) and gives it 16.4 m; the survey shows
// about 5.3 m, and the photograph shows brick arches under a tile roof.
export function buildDauteriveArcade({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // straight in scene meters
  const THICK = 0.5, ARCH = 3.6, collision = [], ceilings = [], passages = [];
  // Where the mapped footpath along the arcade passes through its two end walls (scene meters):
  // the opening in each is placed there instead of in the wall's middle. The third is the second arch of
  // the south end (images.jpg shows two), 7.45 m along that wall, with a 0.75 m pier between them
  const GATES = [[170.22, 212.91], [207.2, 143.85], [173.99, 215.07]];
  const HALL_SIDE = 8; // this side stands against the hall: 0.6 m out is inside the hall's wall, further would be in its porch
  for (const [outer, ...holes] of record.polygons) {
    const roofed = addRoof(layers.roof, layers.brick, outer, holes, 'hipped', ARCADE_TOP, 1.2, index);
    const zones = [[0, roofed.wallTop, 'brick']]; // the stone base is added between the arches, below
    const arch = { y: 0, w: ARCH, h: 3.5, arch: 'round', fill: null, reveal: 'brick' };
    // Open arches: the walk under the roof is a real passage (photograph
    // "VPD Images/images.jpg"; the map draws a footpath along its length).
    // Each wall is drawn from outside and from inside, half a meter apart.
    const clockwise = signedArea(outer) > 0, ring = clockwise ? [...outer].reverse() : outer;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], from = [p.x, p.z], to = [q.x, q.z];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (length < 0.05) continue;
      const bays = Math.floor(length / 5.2);
      const ux = (to[0] - from[0]) / length, uz = (to[1] - from[1]) / length;
      let openings = bays < 1 ? [] : row(bays, 0.6, length - 0.6, { ...arch, depth: THICK });
      for (const [gx, gz] of GATES) {
        const along = (gx - from[0]) * ux + (gz - from[1]) * uz, off = Math.abs((gx - from[0]) * uz - (gz - from[1]) * ux);
        if (off > 0.8 || along < ARCH / 2 + 0.3 || along > length - ARCH / 2 - 0.3) continue;
        openings = [...openings.filter((o) => Math.abs(o.at - along) >= ARCH + 0.4), { ...arch, depth: THICK, at: along }].sort((p, q) => p.at - q.at);
      }
      banded(b, zones, from, to, openings);
      passages.push(...openingPassages(b, from, to, openings, THICK, { name: `Dauterive arcade, side ${i + 1}, arch`, inner: 0.9, reach: i === HALL_SIDE ? 0.6 : 1.2 }));
      banded(b, zones, to, from, openings.map((o) => ({ ...o, at: length - o.at, depth: 0.02 })), { inset: -THICK });
      // Walking: the wall between the arches blocks; the arches are open
      const inx = uz, inz = -ux; // inward: the left of from -> to
      const piece = (s0, s1) => { if (s1 - s0 > 0.05) collision.push([[s0, 0], [s1, 0], [s1, THICK], [s0, THICK]].map(([s, t]) => ({ x: from[0] + ux * s + inx * t, z: from[1] + uz * s + inz * t }))); };
      // ...and carries the stone base, outside and inside
      const base = (s0, s1) => {
        if (s1 - s0 < 0.05) return;
        const p0 = [from[0] + ux * s0, from[1] + uz * s0], p1 = [from[0] + ux * s1, from[1] + uz * s1];
        wall(b, 'stone', p0, p1, 0, 0.8, [], { inset: -0.03 });
        wall(b, 'stone', p1, p0, 0, 0.8, [], { inset: -THICK - 0.03 });
      };
      let s = 0;
      for (const o of openings) { piece(s, o.at - ARCH / 2); base(s, o.at - ARCH / 2); s = o.at + ARCH / 2; }
      piece(s, length); base(s, length);
    }
    // The underside of the roof, seen from the walk
    b.flat('castStone', outer.map((p) => [p.x, p.z]), roofed.wallTop - 0.02, -1);
    ceilings.push({ ring: outer, height: roofed.wallTop });
  }
  // roofs: so no tree stands under the roof
  return { height: ARCADE_TOP + 1.2, collision, ceilings, roofs: ceilings, passages };
}
