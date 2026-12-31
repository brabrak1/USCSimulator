// Ronald Tutor Campus Center (USC code TCC). Sample Hall (SKS), which closes
// the south end of its plaza, is in sample-hall.js.
// Built from photographs (see LANDMARKS.md): a long five-story bar with a
// two-story limestone base striped with brick, brick upper floors striped
// with stone, tall window bays with dark green marble panels, and a flat roof
// that overhangs, edged with clay tile on the plaza and the south end. The west
// side's northern half is red panels. Facing the plaza: a brick arcade one floor
// up. The stair, fountain wall, porch, and paving of the plaza are in tutor-plaza.js.
// A glass bridge crosses the passage to Sample Hall.
// Ground measurements come from the USC footprints; heights are estimates.
import { Builder, rectangle, spread } from './kit.js';
import { wall, banded, row, stripes } from './kit-walls.js';
import { TUTOR_PLACE, TUTOR_TERRACE, buildTutorPlaza, stairSurfaces, porchPassages } from './tutor-plaza.js';
import { wallSolids, boxSolid, openingPassages, passage } from './kit-solids.js';

// Local (0, 0): middle of the long bar's length, level with the front of the
// north block. x runs north along the bar; z points east into the plaza.
const PLACE = TUTOR_PLACE;
const BRICK = 'sampleBrick'; // the soft mixed brick shared with Sample Hall across the passage

const BAR = { south: -42.4, north: 27.7, front: -5.8, back: -25 };
const HEAD = { south: 27.7, north: 42.4, front: -0.3, back: -22 }; // block at the north end
const H = { base: 8.4, roof: 20.4, terrace: 4.2 };
const TERRACE = { south: -14 }; // the arcade walkway starts here, north of the passage
// The arcade one floor up: ten arches in a wall 0.7 m thick, a walkway 3.2 m deep behind them
const ARCADE = { deep: 3.2, wall: 0.7, arch: 3.0, ceiling: 9.8, arches: Array.from({ length: 10 }, (_, i) => 0.5 + ((BAR.north - TERRACE.south - 1) / 10) * (i + 0.5)) };

// The arcade's ten arches; those looking out over the plaza or the stair have a rail 1 m high across them
const arcadeArches = () => row(10, 0.5, BAR.north - TERRACE.south - 0.5, { y: H.terrace, w: ARCADE.arch, h: 5.2, arch: 'round', depth: ARCADE.wall, fill: null, reveal: BRICK, frame: 0.25, frameLayer: 'castStone' })
  .map((o) => (TERRACE.south + o.at - ARCADE.arch / 2 < TUTOR_TERRACE.from ? { ...o, rail: 1.0 } : o));

const START = -0.02; // walls start 2 cm down, so doors reach the ground

// The south end and the walls either side of it: stone striped with brick,
// brick striped with stone, and a stone top floor. Heights by eye, about 0.5 m.
function sideWall(b, from, to, openings) {
  banded(b, [[START, H.base, 'stone'], [H.base, 15.5, BRICK], [15.5, H.roof, 'stone']], from, to, openings);
  stripes(b, BRICK, from, to, [2.5, 5.2, 7.8], 0.3, openings);
  stripes(b, 'stone', from, to, [11.2, 13.9], 0.3, openings);
}

// The north block's walls: a taller plain stone base (from a photo taken square on, about 0.4 m)
function headWall(b, from, to, openings = []) {
  banded(b, [[START, 7, 'stone'], [7, 15.5, BRICK], [15.5, H.roof, 'stone']], from, to, openings);
  stripes(b, 'stone', from, to, [8.6, 11.2, 13.9], 0.3, openings);
}

// Window glass and metal bars
const glazed = (across, up) => ({ fill: 'glassLight', bars: { across, up }, barLayer: 'darkFrame' });
const PLAIN_DOOR = { fill: 'paleGranite', depth: 0.15 };

// A flat upright rectangle on a wall, s0 to s1 along it, `proud` meters out from
// its face (negative: inside a recess)
function patch(b, layer, from, to, s0, s1, y0, y1, proud) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const p = (s, y) => [from[0] + dx * s - dz * proud, y, from[1] + dz * s + dx * proud, s, y];
  b.quad(layer, p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), [-dz, 0, dx]);
}

// Dark green marble across tall windows, between the panes of two floors: just in front of glass and bars
function marblePanels(b, from, to, windows, y0, y1) {
  for (const o of windows) patch(b, 'verdeMarble', from, to, o.at - o.w / 2, o.at + o.w / 2, y0, y1, 0.06 - o.depth);
}

// Small dark squares in a row under the north block's eave
function eaveSquares(b, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (const s of spread(Math.round(length / 0.75), 0, length)) patch(b, 'darkFrame', from, to, s - 0.125, s + 0.125, 19.75, 20.0, 0.02);
}

// Stone balustrade across an arch of the plaza side, x0 to x1, standing inside
// the 0.7 m wall. Its top is the 1 m rail that blocks walking.
function balustrade(b, x0, x1) {
  const back = BAR.front - 0.5, front = BAR.front - 0.1, y = H.terrace;
  b.box('limestone', x0, x1, y, y + 0.15, back, front, { skip: 'left right' });
  for (const x of spread(5, x0, x1)) b.box('limestone', x - 0.1, x + 0.1, y + 0.15, y + 0.8, back + 0.05, front - 0.05, { skip: 'top' });
  b.box('limestone', x0, x1, y + 0.8, y + 1.0, back, front, { skip: 'left right', bottom: true });
}

// The pierced stone panel under a balustrade; its holes are flat dark squares
function lattice(b, x0, x1) {
  const z = BAR.front + 0.03, half = 0.035;
  b.box('castStone', x0, x1, 3.55, 4.15, BAR.front, z, { skip: 'back', bottom: true });
  for (const x of spread(Math.round((x1 - x0 - 0.2) / 0.15), x0 + 0.1, x1 - 0.1)) {
    for (const y of [3.7, 3.85, 4.0]) patch(b, 'darkFrame', [0, z], [1, z], x - half, x + half, y - half, y + half, 0.015);
  }
}

// Openings the plaza side shares with the wall along the passage
const SHOPFRONT = { y: 0.3, h: 3.2, depth: 0.3, ...glazed(3, 1) };
const PAIRED = { y: 11.4, h: 2.6, depth: 0.25, bars: { across: 2, up: 2 } };
const LOGGIA = { y: 15.9, w: 1.5, h: 3.0, depth: 0.8, fill: 'travertine', reveal: 'castStone' }; // pale behind the short columns

// Flat roof with a dark edge that sticks out past the walls
function roofSlab(b, x0, x1, z0, z1) {
  b.box('darkFrame', x0 - 1.1, x1 + 1.1, H.roof, H.roof + 0.45, z0 - 1.1, z1 + 1.1, { bottom: true, topLayer: 'gravel' });
}

// South end: five bays, with the building's name (heights by eye, about 0.5 m)
function southEnd(b) {
  const { south, front, back } = BAR;
  const from = [south, back], to = [south, front];
  const bays = (opening) => row(5, 0.6, front - back - 0.6, opening);
  const tall = bays({ y: 9.2, w: 2.1, h: 6.0, depth: 0.3, ...glazed(2, 4) });
  sideWall(b, from, to, [
    ...tall,
    ...bays({ y: 16.6, w: 1.9, h: 2.2, depth: 0.25, ...glazed(2, 2) }),
    ...bays({ y: 3.1, w: 2.1, h: 1.7, depth: 0.25, ...glazed(2, 2) }),
    ...bays({ y: 0, w: 2.1, h: 2.9, ...PLAIN_DOOR }).filter((_, i) => i === 1 || i === 4), // USC's entrance points are at 5.6 and 17.0
  ]);
  marblePanels(b, from, to, tall, 11.6, 12.6);
  b.sign('RONALD TUTOR CAMPUS CENTER', [south, -20.4], [south, -10.4], 5.9, 7.1, '#40372F', true);
  for (const s of [4.2, 15.0]) b.box('darkFrame', south - 0.18, south - 0.04, 0, H.roof, back + s - 0.07, back + s + 0.07, { skip: 'right top' }); // downspouts
}

// West side, on the service alley. North part: ribbed red panels on a concrete
// base, small windows in pairs. South part: like the south end, single windows.
// Guesses: the first four window places and the single windows' exact places in
// the north part (no photo shows it north of about x = 6); the south part's
// upper windows are placed by eye.
const PANELS_END = -12.1;
function westSide(b) {
  const { south, north, back } = BAR;
  const from = [north, back], corner = [PANELS_END, back], to = [south, back];
  const small = { depth: 0.2, ...glazed(1, 2) };
  const panels = [
    ...[4.75, 7.45, 12.65, 15.35, 20.55, 23.25, 28.45, 31.15, 36.35, 39.05].map((at) => ({ at, y: 15.6, w: 1.0, h: 1.6, ...small })),
    ...[20.55, 31.15].map((at) => ({ at, y: 10.3, w: 1.0, h: 1.7, ...small })),
  ];
  banded(b, [[START, 3.2, 'lawConcrete'], [3.2, H.roof, 'stablerRed']], from, corner, panels);
  stripes(b, 'castStone', from, corner, [10.0, 12.1, 15.3, 17.4], 0.25, panels);
  stripes(b, 'stablerGroove', from, corner, [5.5, 7.8, 13.7, 18.9], 0.04, panels);

  sideWall(b, corner, to, [
    ...[1.5, 6.2].map((at) => ({ at, y: 5.7, w: 1.0, h: 2.0, ...small })),
    ...[10.9, 14.6, 18.3, 25.9].flatMap((at) => [[9.4, 1.9], [12.9, 1.9], [16.6, 2.0]].map(([y, h]) => ({ at, y, w: 1.2, h, ...small }))),
  ]);
}

// East side along the passage to Sample Hall: a plain striped end, then the
// plaza side's shopfronts and arches carried on (closed here: the walkway starts
// further north). Places from the recesses in USC's footprint. Between 6.9 and
// 12.9 m along the second part the glass bridge lands, from 5.4 to 13.6 m up,
// so there are no arches or paired windows there.
const PASSAGE = { split: -34.5, shops: [1.9, 5.54, 9.19, 12.83, 16.7], arches: [1.9, 5.54, 16.7], arch: 2.3 };
function passageSide(b) {
  const { south, front } = BAR;
  const from = [PASSAGE.split, front], to = [TERRACE.south, front], length = TERRACE.south - PASSAGE.split;
  sideWall(b, [south, front], from, [{ at: 7.0, y: 0, w: 1.1, h: 2.2, ...PLAIN_DOOR }]);
  const openings = [
    ...PASSAGE.shops.map((at) => ({ at, w: 2.5, ...SHOPFRONT })),
    ...PASSAGE.arches.map((at) => ({ at, y: H.terrace, w: PASSAGE.arch, h: 4.9, arch: 'round', depth: ARCADE.wall, fill: 'castStone', reveal: BRICK, frame: 0.2, frameLayer: 'castStone' })),
    ...PASSAGE.arches.flatMap((at) => [-0.7, 0.7].map((dx) => ({ at: at + dx, w: 1.1, ...PAIRED }))),
    ...row(10, 0.5, length - 0.5, LOGGIA), // above the bridge's roof
  ];
  banded(b, [[START, H.terrace, 'stone'], [H.terrace, 15.5, BRICK], [15.5, H.roof, 'stone']], from, to, openings);
  stripes(b, 'stone', from, to, [10.4, 14.6], 0.3, openings);
  for (const at of PASSAGE.arches) {
    const x0 = PASSAGE.split + at - PASSAGE.arch / 2, x1 = x0 + PASSAGE.arch;
    b.flat('castStone', rectangle(x0, x1, front - ARCADE.wall, front), H.terrace + 0.02); // the recess's floor, where wall() starts the opening
    balustrade(b, x0, x1);
    lattice(b, x0, x1);
  }
}

function buildBar(b) {
  const { south, north, front, back } = BAR;
  southEnd(b);
  westSide(b);
  passageSide(b);

  // Plaza side, four levels: glazed shopfronts, the arcade walkway, a floor
  // of paired windows, and an open row of short columns under the eave
  const from = [TERRACE.south, front], to = [north, front];
  const length = north - TERRACE.south;
  const arches = arcadeArches();
  const openings = [
    ...arches,
    ...row(10, 0.5, length - 0.5, { w: 3.0, ...SHOPFRONT }),
    ...row(10, 0.5, length - 0.5, {}).flatMap((o) => [-0.8, 0.8].map((dx) => ({ at: o.at + dx, w: 1.2, ...PAIRED }))),
    ...row(20, 0.5, length - 0.5, LOGGIA),
  ];
  banded(b, [[0, H.terrace, 'stone'], [H.terrace, 15.5, BRICK], [15.5, H.roof, 'stone']], from, to, openings);
  stripes(b, 'stone', from, to, [10.4, 14.6], 0.3, openings);
  // Downspouts on the brick between arches: beside the porch, then behind the stair and the terrace
  for (const x of [-5.36, 2.78, 10.92, 19.06]) b.box('darkFrame', x - 0.07, x + 0.07, 0, H.roof, front + 0.04, front + 0.18, { skip: 'back top' });
  // Inside the arcade: glazed wall, ceiling, floor, ends, and the balustrades
  wall(b, 'stone', from, to, H.terrace, 9.8, row(10, 0.5, length - 0.5, { y: H.terrace, w: 2.6, h: 4.4, arch: 'round', depth: 0.2, fill: 'glassLight', bars: { across: 2, up: 3 }, barLayer: 'darkFrame' }), { inset: 3.2 });
  b.flat('castStone', rectangle(TERRACE.south, north, front - 3.2, front - 0.7), 9.8, -1);
  b.flat('paving', rectangle(TERRACE.south, north, front - 3.2, front), H.terrace);
  wall(b, BRICK, [TERRACE.south, front - 0.7], [TERRACE.south, front - 3.2], H.terrace, 9.8);
  wall(b, BRICK, [north, front - 3.2], [north, front - 0.7], H.terrace, 9.8);
  // A balustrade across each arch, except the three that open onto the terrace at the top of the grand stair
  const span = (o) => [TERRACE.south + o.at - ARCADE.arch / 2, TERRACE.south + o.at + ARCADE.arch / 2];
  for (const o of arches) if (o.rail) balustrade(b, ...span(o));
  for (const o of arches.slice(2, 6)) lattice(b, ...span(o)); // the first two are behind the porch, the rest behind the stair and terrace

  tileStrip(b);
  roofSlab(b, south, north, back, front);
}

// Narrow strip of clay tile along the eave: the plaza side, turning the corner
// onto the south end. 'outer' is the slab's edge, 'inner' the strip's top.
function tileStrip(b) {
  const { south, north, front, back } = BAR;
  const y0 = H.roof + 0.45, y1 = H.roof + 1.5, slope = 2.9;
  const outer = { x: south - 1.1, z: front + 1.1 }, inner = { x: south + 1.6, z: front - 1.6 }, end = back - 1.1;
  b.quad('roof', [outer.x, y0, outer.z, outer.x, 0], [north, y0, outer.z, north, 0], [north, y1, inner.z, north, slope], [inner.x, y1, inner.z, inner.x, slope], [0, 1, 1]);
  b.quad('roof', [outer.x, y0, end, end, 0], [outer.x, y0, outer.z, outer.z, 0], [inner.x, y1, inner.z, inner.z, slope], [inner.x, y1, end, end, slope], [-1, 1, 0]);
  // Their upright backs, and the west end
  b.quad('darkFrame', [north, y0, inner.z], [inner.x, y0, inner.z], [inner.x, y1, inner.z], [north, y1, inner.z], [0, 0, -1]);
  b.quad('darkFrame', [inner.x, y0, inner.z], [inner.x, y0, end], [inner.x, y1, end], [inner.x, y1, inner.z], [1, 0, 0]);
  b.tri('darkFrame', [inner.x, y0, end], [outer.x, y0, end], [inner.x, y1, end], [0, 0, -1]);
}

// Square pavilion at the north end: stone base with glazed arches, a brick
// middle with tall windows (on the east, a large arched one between two), a
// stone top floor with arched windows, and a shallow tile roof with wide dark
// eaves. The west face has not been seen: plain, like the south return, is a guess.
function buildHead(b) {
  const { south, north, front, back } = HEAD;
  const width = north - south;
  const groundArch = { y: 0, arch: 'round', depth: 0.5, reveal: 'castStone', ...glazed(3, 3) };
  const topWindow = { y: 16.3, w: 1.7, h: 3.0, arch: 'round', depth: 0.35, ...glazed(2, 2) };

  const east = [[south, front], [north, front]];
  const eastTall = [3.45, 11.25].map((at) => ({ at, y: 8.5, w: 1.5, h: 4.9, depth: 0.3, ...glazed(2, 4) }));
  headWall(b, ...east, [
    ...row(3, 0.8, width - 0.8, { ...groundArch, w: 3.2, h: 5.6 }),
    { at: width / 2, y: 8.6, w: 3.6, h: 5.6, arch: 'round', depth: 0.4, frame: 0.3, frameLayer: 'castStone', ...glazed(3, 4) },
    ...eastTall,
    ...row(4, 1, width - 1, topWindow),
  ]);
  marblePanels(b, ...east, eastTall, 10.6, 11.6);
  b.box('limestone', south, north, 7, 8, front, front + 0.5, { skip: 'back', bottom: true }); // balustraded terrace edge

  const northFace = [[north, front], [north, back]], bays = [8.1, 11.1, 14.2, 17.2];
  const northTall = bays.map((at) => ({ at, y: 7.4, w: 1.7, h: 5.1, depth: 0.3, ...glazed(2, 4) }));
  headWall(b, ...northFace, [
    ...[2.1, ...bays].map((at) => ({ at, ...groundArch, w: 1.9, h: 5.1 })),
    ...northTall,
    ...bays.map((at) => ({ at, ...topWindow })),
  ]);
  marblePanels(b, ...northFace, northTall, 9.6, 10.5);
  b.sign('RONALD TUTOR CAMPUS CENTER', [north, -7.8], [north, -18.2], 5.7, 6.9, '#40372F', true);

  const southReturn = [[south, BAR.front], [south, front]];
  headWall(b, ...southReturn);
  headWall(b, [north, back], [south, back]);
  headWall(b, [south, back], [south, BAR.back]); // the short face where the bar's west wall meets this block's
  for (const face of [east, northFace, southReturn]) eaveSquares(b, ...face);
  b.box('darkFrame', south - 1.5, north + 1.5, H.roof, H.roof + 0.35, back - 1.5, front + 1.5, { bottom: true });
  b.hipRoof(south, north, back, front, H.roof + 0.35, 2.6, { overhang: 1.4 });
}

// Glass bridge over the passage between the bar and Sample Hall. Its place is
// from an aerial photograph, about 1.5 m either way; its ends run just into
// both buildings' walls.
const BRIDGE = { x0: -27.6, x1: -21.6, z0: BAR.front - 0.3, z1: 0.85, y0: 5.4, y1: 13.6 };
function buildBridge(b) {
  const { x0, x1, z0, z1 } = BRIDGE;
  const glazing = [{ at: (z1 - z0) / 2, y: 6.6, w: z1 - z0 - 1.2, h: 2.6, depth: 0.15, fill: 'glassLight', bars: { across: 3, up: 1 }, barLayer: 'darkFrame' },
    { at: (z1 - z0) / 2, y: 10.2, w: z1 - z0 - 1.2, h: 2.6, depth: 0.15, fill: 'glassLight', bars: { across: 3, up: 1 }, barLayer: 'darkFrame' }];
  wall(b, 'stone', [x0, z0], [x0, z1], 5.4, 13.6, glazing);
  wall(b, 'stone', [x1, z1], [x1, z0], 5.4, 13.6, glazing);
  // Its name on both faces, below the lower windows
  b.sign('TUTOR CENTER', [x0, z0 + 1.2], [x0, z1 - 1.2], 5.6, 6.5, '#40372F', true);
  b.sign('TUTOR CENTER', [x1, z1 - 1.2], [x1, z0 + 1.2], 5.6, 6.5, '#40372F', true);
  b.flat('castStone', rectangle(x0, x1, z0, z1), 5.4, -1);
  b.flat('gravel', rectangle(x0, x1, z0, z1), 13.6);
}

export function buildTutor({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  buildBar(b);
  buildHead(b);
  buildBridge(b);
  // Walking. The grand stair, its landing, the terrace, and the arcade
  // walkway behind the arches can all be walked on. What blocks, all from the
  // drawing's own measurements: the bar and the north block as drawn (USC's
  // footprint, used before, stood 3 m out from the west wall and 5 m behind
  // the north block), the arcade's front wall with its arches (open onto the
  // terrace; elsewhere a 1 m rail across each, open above it), the stair's
  // plaza-side wall to its sloping top, the porch piers and lintel, each
  // seating tier, lamp posts, and bollards. The glass bridge over the passage
  // is overhead only.
  const outdoor = buildTutorPlaza(b);
  const arcade = { x0: TERRACE.south, x1: BAR.north, z0: BAR.front - ARCADE.deep, z1: BAR.front };
  const solids = [
    boxSolid(b, BAR.south, BAR.north, BAR.back, arcade.z0), boxSolid(b, BAR.south, TERRACE.south, arcade.z0, BAR.front), // the bar, behind the arcade walkway
    boxSolid(b, HEAD.south, HEAD.north, HEAD.back, HEAD.front), // the north block
    boxSolid(b, TUTOR_TERRACE.to, TUTOR_TERRACE.to + 0.3, TUTOR_TERRACE.front, TUTOR_TERRACE.edge + 0.4), // the terrace's north end
    ...wallSolids(b, [TERRACE.south, BAR.front], [BAR.north, BAR.front], 0, H.roof, arcadeArches(), ARCADE.wall),
    boxSolid(b, BRIDGE.x0, BRIDGE.x1, BRIDGE.z0, BRIDGE.z1, BRIDGE.y0, BRIDGE.y1), // the glass bridge, overhead
  ];
  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const walk = [
    ...stairSurfaces(),
    { ring: rectangle(arcade.x0, arcade.x1, arcade.z0, arcade.z1), y: H.terrace },
  ].map((surface) => ({ ...surface, ring: scene(surface.ring), ...(surface.ramp ? { ramp: { ...surface.ramp, from: b.toScene(...surface.ramp.from), to: b.toScene(...surface.ramp.to) } } : {}) }));
  const ceilings = [{ ring: scene(rectangle(arcade.x0, arcade.x1, arcade.z0, arcade.z1)), height: ARCADE.ceiling }];
  // Crossings to check: each arch onto the terrace (and the rails across the others)
  const passages = openingPassages(b, [TERRACE.south, BAR.front], [BAR.north, BAR.front], arcadeArches(), ARCADE.wall, { name: 'Tutor arcade arch', y0: H.terrace, reach: 1.0 });
  passages.push(...porchPassages(b));
  passages.push(passage(b, 'Tutor arcade walkway, end to end', [TERRACE.south + 1, BAR.front - ARCADE.wall - (ARCADE.deep - ARCADE.wall) / 2], [BAR.north - 1, BAR.front - ARCADE.wall - (ARCADE.deep - ARCADE.wall) / 2], H.terrace));
  return { height: H.roof, collision: [...solids, ...outdoor], walk, ceilings, passages };
}
