// Ronald Tutor Campus Center (USC code TCC) and the stone front of Sample
// Hall (SKS) that closes the south end of its plaza.
// Built from photographs (see LANDMARKS.md): a long five-story bar with a
// two-story limestone base striped with brick, brick upper floors striped
// with stone, tall window bays with green stone panels, and a flat roof that
// overhangs. Facing the plaza: a brick arcade one floor up. The stair,
// fountain wall, porch, and paving of the plaza are in tutor-plaza.js.
// A glass bridge crosses the passage to Sample Hall.
// Ground measurements come from the USC footprints; heights are estimates.
import { Builder, rectangle, circle } from './kit.js';
import { wall, banded, row, stripes } from './kit-walls.js';
import { TUTOR_PLACE, TUTOR_TERRACE, buildTutorPlaza, stairSurfaces, porchPassages } from './tutor-plaza.js';
import { wallSolids, boxSolid, openingPassages, passage } from './kit-solids.js';

// Local (0, 0): middle of the long bar's length, level with the front of the
// north block. x runs north along the bar; z points east into the plaza.
const PLACE = TUTOR_PLACE;

const BAR = { south: -42.4, north: 27.7, front: -5.8, back: -25 };
const HEAD = { south: 27.7, north: 42.4, front: -0.3, back: -22 }; // block at the north end
const SAMPLE = { face: -14.75, z0: 1.35, z1: 20.2 }; // Sample Hall's north front
const H = { base: 8.4, roof: 20.4, terrace: 4.2 };
const TERRACE = { south: -14 }; // the arcade walkway starts here, north of the passage
// The arcade one floor up: ten arches in a wall 0.7 m thick, a walkway 3.2 m deep behind them
const ARCADE = { deep: 3.2, wall: 0.7, arch: 3.0, ceiling: 9.8, arches: Array.from({ length: 10 }, (_, i) => 0.5 + ((BAR.north - TERRACE.south - 1) / 10) * (i + 0.5)) };

// The arcade's ten arches; those looking out over the plaza or the stair have a rail 1 m high across them
const arcadeArches = () => row(10, 0.5, BAR.north - TERRACE.south - 0.5, { y: H.terrace, w: ARCADE.arch, h: 5.2, arch: 'round', depth: ARCADE.wall, fill: null, reveal: 'brick', frame: 0.25, frameLayer: 'castStone' })
  .map((o) => (TERRACE.south + o.at - ARCADE.arch / 2 < TUTOR_TERRACE.from ? { ...o, rail: 1.0 } : o));

const zones = [[0, H.base, 'stone'], [H.base, H.roof - 0.6, 'brick'], [H.roof - 0.6, H.roof, 'stone']];
const brickCourses = [2.5, 5.2, 7.8];
const stoneCourses = [11.2, 13.9, 16.6];

// Street-side wall: small windows in the base, one tall glazed bay per 4 m above
function streetWall(b, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const bays = Math.max(1, Math.round(length / 4.2));
  const tall = row(bays, 0.6, length - 0.6, { y: 9.2, w: 2.1, h: 10, depth: 0.3, fill: 'glassLight', bars: { across: 2, up: 7 }, barLayer: 'darkFrame' });
  const low = row(bays, 0.6, length - 0.6, { y: 5.6, w: 2.1, h: 1.9, depth: 0.25, bars: { across: 3, up: 1 }, barLayer: 'darkFrame' });
  const ground = row(bays, 0.6, length - 0.6, { y: 1.0, w: 2.1, h: 2.4, depth: 0.25, bars: { across: 3, up: 1 }, barLayer: 'darkFrame' });
  const openings = [...tall, ...low, ...ground];
  banded(b, zones, from, to, openings);
  stripes(b, 'brick', from, to, brickCourses, 0.3, openings);
  stripes(b, 'stone', from, to, stoneCourses, 0.3, openings);
  // Green stone panels between the stacked windows of each tall bay
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  for (const o of tall) {
    for (const y of [12.1, 15.6]) {
      const p = (s, yy) => [from[0] + dx * s + dz * 0.24, yy, from[1] + dz * s - dx * 0.24];
      b.quad('copper', p(o.at - 1.05, y), p(o.at + 1.05, y), p(o.at + 1.05, y + 1.1), p(o.at - 1.05, y + 1.1), [-dz, 0, dx]);
    }
  }
}

// Flat roof with a dark edge that sticks out past the walls
function roofSlab(b, x0, x1, z0, z1) {
  b.box('darkFrame', x0 - 1.1, x1 + 1.1, H.roof, H.roof + 0.45, z0 - 1.1, z1 + 1.1, { bottom: true, topLayer: 'gravel' });
}

function buildBar(b) {
  const { south, north, front, back } = BAR;
  streetWall(b, [south, back], [south, front]); // south end, with the name on it
  b.box('darkStone', south - 0.06, south, 6.2, 6.7, back + 3, front - 3, { skip: 'right' }); // lettering band
  streetWall(b, [north, back], [south, back]); // west side
  streetWall(b, [south, front], [TERRACE.south, front]); // east side along the passage

  // Plaza side, four levels: glazed shopfronts, the arcade walkway, a floor
  // of paired windows, and an open row of short columns under the eave
  const from = [TERRACE.south, front], to = [north, front];
  const length = north - TERRACE.south;
  const arches = arcadeArches();
  const openings = [
    ...arches,
    ...row(10, 0.5, length - 0.5, { y: 0.3, w: 3.0, h: 3.2, depth: 0.3, fill: 'glassLight', bars: { across: 3, up: 1 }, barLayer: 'darkFrame' }),
    ...row(10, 0.5, length - 0.5, {}).flatMap((o) => [-0.8, 0.8].map((dx) => ({ at: o.at + dx, y: 11.4, w: 1.2, h: 2.6, depth: 0.25, bars: { across: 2, up: 2 } }))),
    ...row(20, 0.5, length - 0.5, { y: 15.9, w: 1.5, h: 3.0, depth: 0.8, fill: 'shadow', reveal: 'castStone' }),
  ];
  banded(b, [[0, H.terrace, 'stone'], [H.terrace, 15.5, 'brick'], [15.5, H.roof, 'stone']], from, to, openings);
  stripes(b, 'stone', from, to, [10.4, 14.6], 0.3, openings);
  // Inside the arcade: glazed wall, ceiling, floor, ends, and a low rail
  wall(b, 'stone', from, to, H.terrace, 9.8, row(10, 0.5, length - 0.5, { y: H.terrace, w: 2.6, h: 4.4, arch: 'round', depth: 0.2, fill: 'glassLight', bars: { across: 2, up: 3 }, barLayer: 'darkFrame' }), { inset: 3.2 });
  b.flat('castStone', rectangle(TERRACE.south, north, front - 3.2, front - 0.7), 9.8, -1);
  b.flat('paving', rectangle(TERRACE.south, north, front - 3.2, front), H.terrace);
  wall(b, 'brick', [TERRACE.south, front - 3.2], [TERRACE.south, front - 0.7], H.terrace, 9.8);
  wall(b, 'brick', [north, front - 0.7], [north, front - 3.2], H.terrace, 9.8);
  // A rail across each arch, except the three that open onto the terrace at the top of the grand stair
  for (const o of arches) if (o.rail) b.box('darkFrame', TERRACE.south + o.at - 1.5, TERRACE.south + o.at + 1.5, H.terrace + o.rail - 0.1, H.terrace + o.rail, front - 0.4, front - 0.3, { bottom: true });

  // Narrow strip of clay tile along the plaza-side eave
  b.quad('roof', [south, H.roof + 0.45, front + 1.1, south, 0], [north, H.roof + 0.45, front + 1.1, north, 0], [north, H.roof + 1.5, front - 1.6, north, 2.9], [south, H.roof + 1.5, front - 1.6, south, 2.9], [0, 1, 1]);
  b.quad('darkFrame', [north, H.roof + 0.45, front - 1.6], [south, H.roof + 0.45, front - 1.6], [south, H.roof + 1.5, front - 1.6], [north, H.roof + 1.5, front - 1.6], [0, 0, -1]);
  roofSlab(b, south, north, back, front);
}

// Square pavilion at the north end: stone base with three glazed arches, a
// brick middle with one large arched window, a stone top floor with four
// arched windows, and a shallow tile roof with wide dark eaves
function buildHead(b) {
  const { south, north, front, back } = HEAD;
  const width = north - south;
  banded(b, [[0, 7, 'stone'], [7, 15.5, 'brick'], [15.5, H.roof, 'stone']], [south, front], [north, front], [
    ...row(3, 0.8, width - 0.8, { y: 0, w: 3.2, h: 5.6, arch: 'round', depth: 0.5, fill: 'glassLight', reveal: 'castStone', bars: { across: 3, up: 3 }, barLayer: 'darkFrame' }),
    { at: width / 2, y: 8.6, w: 3.6, h: 5.6, arch: 'round', depth: 0.4, fill: 'glassLight', frame: 0.3, frameLayer: 'castStone', bars: { across: 3, up: 4 }, barLayer: 'darkFrame' },
    ...row(4, 1, width - 1, { y: 16.3, w: 1.7, h: 3.0, arch: 'round', depth: 0.35, bars: { across: 2, up: 2 }, barLayer: 'darkFrame' }),
  ]);
  b.box('limestone', south, north, 7, 8, front, front + 0.5, { skip: 'back', bottom: true }); // balustraded terrace edge
  streetWall(b, [north, front], [north, back]);
  streetWall(b, [north, back], [south, back]);
  streetWall(b, [south, BAR.front], [south, front]);
  streetWall(b, [south, back], [south, BAR.back]); // the short face where the bar's west wall meets this block's
  b.box('darkFrame', south - 1.5, north + 1.5, H.roof, H.roof + 0.35, back - 1.5, front + 1.5, { bottom: true });
  b.hipRoof(south, north, back, front, H.roof + 0.35, 2.6, { overhang: 1.4 });
}

// Glass bridge over the passage between the bar and Sample Hall
function buildBridge(b) {
  const x0 = -37, x1 = -31, z0 = BAR.front, z1 = 0;
  const glazing = [{ at: (z1 - z0) / 2, y: 6.6, w: z1 - z0 - 1.2, h: 2.6, depth: 0.15, fill: 'glassLight', bars: { across: 3, up: 1 }, barLayer: 'darkFrame' },
    { at: (z1 - z0) / 2, y: 10.2, w: z1 - z0 - 1.2, h: 2.6, depth: 0.15, fill: 'glassLight', bars: { across: 3, up: 1 }, barLayer: 'darkFrame' }];
  wall(b, 'stone', [x0, z0], [x0, z1], 5.4, 13.6, glazing);
  wall(b, 'stone', [x1, z1], [x1, z0], 5.4, 13.6, glazing);
  b.flat('castStone', rectangle(x0, x1, z0, z1), 5.4, -1);
  b.flat('gravel', rectangle(x0, x1, z0, z1), 13.6);
}

const sampleColumns = () => { const width = SAMPLE.z1 - SAMPLE.z0; return row(4, 1.5 - width / 6, width - 1.5 + width / 6, {}).map((o) => SAMPLE.z1 - o.at); };

// Sample Hall's north front: three tall arches between green columns, three
// balcony windows, an open colonnade under a flat roof, and a small cupola
function buildSampleFront(b) {
  const x = SAMPLE.face + 1.2; // stands proud of the plain wall behind, so its recesses have room
  const width = SAMPLE.z1 - SAMPLE.z0;
  const from = [x, SAMPLE.z1], to = [x, SAMPLE.z0]; // faces north (+x)
  const top = 18.3;
  wall(b, 'stone', from, to, 0, top, [
    ...row(3, 1.5, width - 1.5, { y: 0, w: 3.9, h: 6.6, arch: 'round', depth: 0.6, fill: 'glassLight', reveal: 'castStone', frame: 0.35, frameLayer: 'castStone', bars: { across: 3, up: 3 }, barLayer: 'darkFrame' }),
    ...row(3, 1.5, width - 1.5, { y: 9.6, w: 1.5, h: 3.0, depth: 0.3, frame: 0.18, frameLayer: 'castStone', bars: { across: 2, up: 3 }, barLayer: 'darkFrame' }),
    ...row(7, 0.8, width - 0.8, { y: 14.6, w: 1.9, h: 2.6, depth: 0.5, fill: 'shadow', reveal: 'castStone' }),
  ]);
  wall(b, 'stone', [x, SAMPLE.z0], [SAMPLE.face, SAMPLE.z0], 0, top);
  wall(b, 'stone', [SAMPLE.face, SAMPLE.z1], [x, SAMPLE.z1], 0, top);
  // Green stone columns between the arches, balconies, cornices
  for (const z of sampleColumns()) b.cylinder('copper', x + 0.35, z, 0.32, 0.6, 4.4, { sides: 10 });
  for (const o of row(3, 1.5, width - 1.5, {})) b.box('darkFrame', x, x + 0.5, 9.4, 10.4, SAMPLE.z1 - o.at - 1.1, SAMPLE.z1 - o.at + 1.1, { skip: 'left', bottom: true });
  b.box('castStone', x, x + 0.35, 7.6, 8.1, SAMPLE.z0, SAMPLE.z1, { skip: 'left', bottom: true });
  b.box('castStone', x, x + 0.35, 13.6, 14.0, SAMPLE.z0, SAMPLE.z1, { skip: 'left', bottom: true });
  b.box('castStone', SAMPLE.face - 1, x + 1.6, top - 0.3, top + 0.3, SAMPLE.z0 - 1.2, SAMPLE.z1 + 1.2, { bottom: true });
  // The round hall behind, seen in aerial photos: a low cone of clay tile
  // about 22 m across with a small glazed lantern on top (position estimated)
  const cx = SAMPLE.face - 14, cz = (SAMPLE.z0 + SAMPLE.z1) / 2 + 2;
  b.pyramid('roof', circle(cx, cz, 11, 20), top, [cx, top + 4.2, cz]);
  b.cylinder('glassLight', cx, cz, 1.3, top + 3.6, top + 5.2, { sides: 8 });
  b.pyramid('copper', circle(cx, cz, 1.6, 8), top + 5.2, [cx, top + 6.4, cz]);
}

export function buildTutor({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  buildBar(b);
  buildHead(b);
  buildBridge(b);
  buildSampleFront(b);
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
    boxSolid(b, -37, -31, BAR.front, 0, 5.4, 13.6), // the glass bridge, overhead
    boxSolid(b, SAMPLE.face, SAMPLE.face + 1.2, SAMPLE.z0, SAMPLE.z1), // Sample Hall's front, drawn proud of Sample Hall's footprint
    ...sampleColumns().map((z) => boxSolid(b, SAMPLE.face + 1.2, SAMPLE.face + 1.2 + 0.67, z - 0.32, z + 0.32, -Infinity, 4.4)),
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
