// The Bloom Football Performance Center (record usc/BFC), the three-storey
// football building at the south end of the practice fields, opened 2026.
// Sources (see LANDMARKS.md): USC's footprint, the supplied photograph and
// renderings, four exterior photographs on usctrojans.com/bloom, and Look
// Around stops 51 (from the west, under construction), 68 (east) and 272
// (south-east, nearly finished).
//   * One level, thin roof slab over the whole building.
//   * East block: a brick base two storeys high with an open roof deck on the
//     third level; one brick pier beside the lobby rises to the roof.
//   * Glass lobby at the south-east corner, beside the cream panel carved
//     with SC and the building's name. A second panel on the south wall.
//   * Field side: a tall glass wall in a brick frame, then two levels of
//     balconies behind slender white columns.
//   * South range: low brick with glazing above it up to the roof.
//   * West block: two storeys of brick (tall slots between fins at the
//     south-west), tall glass to the turf field, and an open third level on
//     white columns round an enclosed core.
// The 2024 survey and aerial photo predate the building, so heights are
// triangulated from stops 51 and 272, good to about 0.7 m.
// Guesses: the roof's north overhang; the west and north column spacing; how
// far the third-level core reaches and its windows; the number of slots; the
// depth of the room on the east deck; nearly all of the west end, which only
// shows at its south corner.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';

// Campus grid: x = north, z = east
const S = -4.5, N = 48.8, W = -489.2, E = -382.8; // outside walls
const MID = -431; // where the tall east block meets the lower west block
const LOBBY = { x0: -0.75, x1: 20.2, west: -398.35, east: -385.2 };
const SLOT = { x1: 8, west: -402.25 }; // the narrow recess between lobby and south wall
const DECK = 10.6; // top of the brick base = floor of the roof deck
const L2 = 5.0;
const HALL_X = 22; // the enclosed third floor lies south of this line; north of it is open deck
const WEST_TOP = 11.8; // top of the west block's brick = floor of its open third level
const SOUTH_TOP = 7.4; // top of the south range's brick; glazing above
const RECESS = { z0: -458.5, z1: -448.9, x: 1.35 }; // the south entrance recess, from USC's outline
const NOTCH = { x0: 20.3, x1: 28.5, z: -485.1 }; // the recess in the west end, from USC's outline
const CORE_X = 42.8; // north side of the enclosed core on the west block's third level (a guess)
const PIER = { x1: 31, back: -386 }; // the brick pier beside the lobby (edge at x 30.7 from stop 272)
const ROOM = { x1: 40.5, back: -396 }; // the room behind it on the deck (its depth is a guess)
// The roof slab: level, over the whole building (rays from stops 51 and 272
// give its top as 15.2 to 15.6 m). Its south edge jogs at the lobby.
const UNDER = 14.9;
const SLAB = 0.55;
const CANOPY = [[52.3, -495], [52.3, -379.5], [-6.8, -379.5], [-6.8, SLOT.west], [-8.1, SLOT.west], [-8.1, -495]];

const glass = (o) => ({ fill: 'glassLight', reveal: 'limestone', depth: 0.3, barLayer: 'darkFrame', barWidth: 0.06, ...o });
const slit = (at) => glass({ at, y: 1.5, w: 1.7, h: 7.6, depth: 0.45, bars: { across: 1, up: 3 }, frame: 0.22, frameLayer: 'limestone' });
const lowSlit = (at) => ({ ...slit(at), h: 5.2 }); // under the south range's glazing

// A wall of glass divided by dark metal bars (no brick around it)
function curtain(b, from, to, y0, y1, across, up) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  wall(b, 'darkFrame', from, to, y0, y1, [glass({ at: length / 2, y: y0 + 0.12, w: length - 0.24, h: y1 - y0 - 0.24, depth: 0.1, reveal: 'darkFrame', bars: { across, up } })]);
}

function roofSlab(b) {
  b.flat('canopy', CANOPY, UNDER + SLAB);
  b.flat('soffit', CANOPY, UNDER, -1);
  b.prism('darkFrame', CANOPY, UNDER, UNDER + SLAB, { cap: false }); // the thin bronze edge
}

function eastBlock(b) {
  // --- East front: brick base with tall narrow windows and the name panel ---
  wall(b, 'brick', [LOBBY.x1, E], [N, E], 0, DECK, [31.5, 35, 38.5, 42, 45.5].map((x) => slit(x - LOBBY.x1)));
  wall(b, 'brick', [LOBBY.x1, LOBBY.east], [LOBBY.x1, E], 0, DECK); // the base's south end, beside the lobby
  b.box('limestone', LOBBY.x1 - 0.1, N + 0.1, 0, 0.8, E, E + 0.1, { skip: 'back' });
  b.box('brick', LOBBY.x1, PIER.x1, DECK, UNDER, PIER.back, E, { skip: 'top back' }); // the pier behind the panel, up to the roof
  b.box('white', PIER.x1, N + 0.15, DECK, DECK + 0.25, LOBBY.east, E + 0.15, { bottom: true });
  panel(b, [21.6, E], [28.6, E]);
  b.box('brick', 21, 29.2, 0, 0.55, E, E + 1.3); // low planter under the donors' wall
  b.flat('hedge', rectangle(21.2, 29, E + 0.2, E + 1.1), 0.6);

  // --- Glass lobby at the south-east corner, up to the roof ---
  curtain(b, [LOBBY.x0, LOBBY.east], [LOBBY.x1, LOBBY.east], 0, UNDER, 9, 5);
  curtain(b, [LOBBY.x0, LOBBY.west], [LOBBY.x0, LOBBY.east], 0, UNDER, 6, 5);
  for (const [x, z, out] of [[4, LOBBY.east, 'z'], [8.2, LOBBY.east, 'z'], [LOBBY.x0, -391.7, 'x']]) { // glass doors
    if (out === 'z') b.box('black', x - 1.1, x + 1.1, 0, 2.6, z, z + 0.12, { skip: 'back' });
    else b.box('black', x - 0.12, x, 0, 2.6, z - 1.1, z + 1.1, { skip: 'right' });
  }
  // The recess west of the lobby, and the cream end wall of the south range
  curtain(b, [SLOT.x1, LOBBY.west], [LOBBY.x0, LOBBY.west], 0, UNDER, 4, 5);
  curtain(b, [SLOT.x1, SLOT.west], [SLOT.x1, LOBBY.west], 0, UNDER, 2, 5);
  wall(b, 'limestone', [S, SLOT.west], [SLOT.x1, SLOT.west], 0, UNDER);

  // --- South wall: low brick bays, the second name panel, glazing above up to the roof ---
  const southLength = SLOT.west - MID;
  wall(b, 'brick', [S, MID], [S, SLOT.west], 0, SOUTH_TOP, [3.2, 6.6, 22, 25.4].map(lowSlit));
  b.box('limestone', S - 0.1, S, 0, 0.8, MID, SLOT.west, { skip: 'right' });
  curtain(b, [S, MID], [S, SLOT.west], SOUTH_TOP, UNDER, 14, 3);
  for (const y of [11.5, 14.3]) b.box('darkFrame', S - 0.7, S, y, y + 0.08, MID + 0.3, SLOT.west - 0.3, { bottom: true }); // sunshades
  b.box('brick', S - 0.35, S, 0, 11.6, MID + southLength / 2 - 4.6, MID + southLength / 2 + 4.6, { skip: 'right' }); // the pier framing the panel
  panel(b, [S - 0.35, MID + southLength / 2 - 3.5], [S - 0.35, MID + southLength / 2 + 3.5]);

  // --- Third floor: enclosed hall on the south side, open deck to the north and east ---
  b.flat('paving', [[HALL_X, MID], [N, MID], [N, E], [LOBBY.x1, E], [LOBBY.x1, LOBBY.east], [HALL_X, LOBBY.east]], DECK);
  curtain(b, [HALL_X, ROOM.back], [HALL_X, MID], DECK, UNDER, 9, 1);
  // The room behind the brick pier: a dark window beside the pier, then pale wall
  wall(b, 'limestone', [PIER.x1, PIER.back], [ROOM.x1, PIER.back], DECK, UNDER, [glass({ at: 2.85, y: DECK + 0.3, w: 4.3, h: 3.2, bars: { across: 3, up: 1 } })]);
  wall(b, 'limestone', [ROOM.x1, PIER.back], [ROOM.x1, ROOM.back], DECK, UNDER);
  wall(b, 'limestone', [ROOM.x1, ROOM.back], [HALL_X, ROOM.back], DECK, UNDER);
  // Where the deck meets the west block's third level: one face each way
  wall(b, 'limestone', [HALL_X, MID], [N, MID], DECK, UNDER);
  wall(b, 'limestone', [N, MID], [CORE_X, MID], WEST_TOP, UNDER);

  // --- Field side ---
  // Tall glass wall in a brick frame at the east end
  const frameWest = -402.5;
  wall(b, 'brick', [N, E], [N, frameWest], 0, DECK, [glass({ at: (E - frameWest) / 2 + 0.6, y: 0.5, w: 14.6, h: 8.6, bars: { across: 8, up: 5 } })]);
  b.box('limestone', N, N + 0.1, 0, 0.8, frameWest, frameWest + 2.4, { skip: 'left' });
  b.box('black', N, N + 0.15, 7.6, 8.9, frameWest + 0.5, frameWest + 2.1, { skip: 'left' }); // the practice clock
  // Ground floor west of it: a glazed band and a roll-up door; the notch in USC's outline is a doorway recess
  wall(b, 'brick', [N, frameWest], [N, -427.4], 0, L2, [glass({ at: 9, y: 0.4, w: 15, h: 3.7, bars: { across: 8, up: 1 } }), { at: 21.4, y: 0, w: 4.4, h: 3.6, fill: 'white', reveal: 'limestone', depth: 0.25 }]);
  wall(b, 'brick', [N, -427.4], [45.1, -427.4], 0, L2);
  wall(b, 'brick', [45.1, -427.4], [45.1, -430.4], 0, L2, [{ at: 1.5, y: 0, w: 1.8, h: 2.5, fill: 'black', reveal: 'limestone', depth: 0.15 }]);
  wall(b, 'brick', [45.1, -430.4], [N, -430.4], 0, L2);
  wall(b, 'brick', [N, -430.4], [N, MID], 0, L2);
  // Second-floor balcony, set back behind the columns
  const back = N - 3.4;
  curtain(b, [back, frameWest], [back, MID], L2, DECK - 0.4, 12, 1);
  wall(b, 'brick', [N, frameWest], [back, frameWest], L2, DECK);
  wall(b, 'brick', [back, MID], [N, MID], L2, DECK); // the balcony's west end, else one looks into the hollow west block
  b.box('white', back, N + 1.3, L2 - 0.35, L2 + 0.05, MID, frameWest, { bottom: true, topLayer: 'paving' });
  b.box('white', back, N + 0.5, DECK - 0.4, DECK + 0.05, MID, frameWest, { bottom: true, topLayer: 'paving' });
  // Railings: second floor, and round the roof deck
  rail(b, [N + 1.2, frameWest], [N + 1.2, MID], L2);
  rail(b, [N + 0.3, E], [N + 0.3, MID], DECK);
  rail(b, [PIER.x1, E - 0.2], [N + 0.3, E - 0.2], DECK);
  // Slender white columns up to the roof
  for (const z of [-385.4, -402.2, -409.4, -416.6, -423.8, MID + 0.4]) {
    b.box('white', N - 0.3, N + 0.3, z > frameWest ? DECK : L2, UNDER, z - 0.3, z + 0.3);
  }
  b.box('white', 39.7, 40.3, DECK, UNDER, E - 2.5, E - 1.9);
  // The cardinal video board on the deck
  b.box('black', HALL_X + 0.2, HALL_X + 0.6, DECK + 1.4, DECK + 3.6, -424, -416, { bottom: true });
  roofSlab(b);
}

// The cream panel: SC cut into it, the name in bronze letters, plaques below
function panel(b, from, to) {
  const along = to[0] !== from[0];
  const box = (layer, a0, a1, y0, y1, d0, d1) => (along ? b.box(layer, a0, a1, y0, y1, from[1] + d0, from[1] + d1, { skip: 'back' }) : b.box(layer, from[0] - d1, from[0] - d0, y0, y1, a0, a1, { skip: 'right' }));
  const a0 = along ? from[0] : from[1], a1 = along ? to[0] : to[1];
  box('limestone', a0, a1, 0.55, 9.8, 0, 0.14);
  box('castStone', a0 + 0.4, a1 - 0.4, 0.55, 2.5, 0.14, 0.2);
  const point = (a, d) => (along ? [a, from[1] + d] : [a, from[0] - d]);
  const sign = (text, lo, hi, y0, y1, color) => (along ? b.sign(text, point(lo, 0.16), point(hi, 0.16), y0, y1, color, true) : b.sign(text, [from[0] - 0.16, lo], [from[0] - 0.16, hi], y0, y1, color, true));
  const mid = (a0 + a1) / 2;
  sign('SC', mid - 1.3, mid + 1.3, 4.6, 9.4, '#B3A68C');
  sign('BLOOM', mid - 1.5, mid + 1.5, 3.7, 4.9, '#8A6B3A');
  sign('FOOTBALL PERFORMANCE CENTER', mid - 2.3, mid + 2.3, 3.05, 3.6, '#8A6B3A');
}

// A dark metal railing: a top bar over a strip of glass
function rail(b, from, to, y) {
  const x0 = Math.min(from[0], to[0]), x1 = Math.max(from[0], to[0]), z0 = Math.min(from[1], to[1]), z1 = Math.max(from[1], to[1]);
  b.box('darkFrame', x0 - 0.04, x1 + 0.04, y + 1.02, y + 1.1, z0 - 0.04, z1 + 0.04, { bottom: true });
  b.box('darkFrame', x0 - 0.02, x1 + 0.02, y, y + 1.02, z0 - 0.02, z1 + 0.02, { skip: 'top' });
}

function westBlock(b) {
  const top = WEST_TOP;
  // Field side: the weight room's tall glass in one central group, plain brick
  // either side (z -440 to -476 in the photograph from the fields)
  wall(b, 'brick', [N, MID], [N, W], 0, top, row(6, 9.8, 46, glass({ y: 0.3, w: 5.4, h: 8.8, bars: { across: 3, up: 4 } })));
  b.box('cardinal', N, N + 0.12, 9.6, 11, MID - 5.2, MID - 1.6, { skip: 'left' });
  b.sign('USC', [N + 0.13, MID - 1.9], [N + 0.13, MID - 4.9], 9.5, 11.1, '#FFCC00', true);
  const windows = (length) => [1.4, 6.4].flatMap((y) => row(Math.max(1, Math.round(length / 5.2)), 1, length - 1, glass({ y, w: 3, h: y > 5 ? 3.6 : 3.2, bars: { across: 3, up: 1 } })));
  // South-west pavilion: tall slots between thin brick fins (ten slots is a guess)
  const r = RECESS, slots = 10, first = 1, last = r.z0 - W - 1;
  wall(b, 'brick', [S, W], [S, r.z0], 0, top, row(slots, first, last, glass({ y: 1.2, w: 1.1, h: 9.4, bars: { across: 1, up: 4 } })));
  for (let i = 0; i <= slots; i++) {
    const z = W + first + ((last - first) * i) / slots;
    b.box('brick', S - 0.3, S, 0.81, 11.6, z - 0.175, z + 0.175, { skip: 'right', bottom: true });
  }
  // The entrance recess, then the west end of the south range
  wall(b, 'brick', [S, r.z0], [r.x, r.z0], 0, top);
  curtain(b, [r.x, r.z0], [r.x, r.z1], 0, UNDER, 5, 4);
  b.box('black', r.x - 0.12, r.x, 0, 2.6, (r.z0 + r.z1) / 2 - 1.6, (r.z0 + r.z1) / 2 + 1.6, { skip: 'right' });
  wall(b, 'brick', [r.x, r.z1], [S, r.z1], 0, SOUTH_TOP);
  curtain(b, [r.x, r.z1], [S, r.z1], SOUTH_TOP, UNDER, 3, 3);
  wall(b, 'brick', [S, r.z1], [S, MID], 0, SOUTH_TOP, [3.5, 9, 14.5].map(lowSlit));
  curtain(b, [S, r.z1], [S, MID], SOUTH_TOP, UNDER, 9, 3);
  b.box('limestone', S - 0.1, S, 0, 0.8, W, r.z0, { skip: 'right' });
  b.box('limestone', S - 0.1, S, 0, 0.8, r.z1, MID, { skip: 'right' });
  // West end (not photographed): plain brick with windows, and the recess from USC's outline
  const n = NOTCH;
  wall(b, 'brick', [N, W], [n.x1, W], 0, top, windows(N - n.x1));
  wall(b, 'brick', [n.x1, W], [n.x1, n.z], 0, top);
  wall(b, 'brick', [n.x1, n.z], [n.x0, n.z], 0, top, [{ at: 4.1, y: 0, w: 2, h: 2.6, fill: 'black', reveal: 'limestone', depth: 0.15 }]);
  wall(b, 'brick', [n.x0, n.z], [n.x0, W], 0, top);
  wall(b, 'brick', [n.x0, W], [S, W], 0, top, windows(n.x0 - S));
  // Third level: an open terrace under the main roof, round an enclosed core
  b.flat('paving', [[S, W], [n.x0, W], [n.x0, n.z], [n.x1, n.z], [n.x1, W], [N, W], [N, MID], [CORE_X, MID], [CORE_X, r.z0], [S, r.z0]], top);
  wall(b, 'limestone', [CORE_X, r.z0], [r.x, r.z0], top, UNDER, row(5, 1, CORE_X - r.x - 1, glass({ y: 12.2, w: 4, h: 2.2, bars: { across: 3, up: 1 } })));
  curtain(b, [CORE_X, MID], [CORE_X, r.z0], top, UNDER, 9, 1);
  rail(b, [S + 0.2, W + 0.2], [S + 0.2, r.z0], top);
  rail(b, [S + 0.2, W + 0.2], [n.x0, W + 0.2], top);
  rail(b, [n.x1, W + 0.2], [N - 0.2, W + 0.2], top);
  rail(b, [N - 0.2, W + 0.2], [N - 0.2, MID], top);
  // White columns: the south ones at z -488, -478, -469 as in the photograph from the west; the rest guessed
  const column = (x, z) => b.box('white', x - 0.3, x + 0.3, top, UNDER, z - 0.3, z + 0.3);
  for (const z of [-488.5, -478, -469]) column(-4, z);
  for (const z of [-488.5, -478, -469, -459, -450, -440]) column(48.3, z);
  for (const x of [8, 18, 31, 40]) column(x, -488.7);
}

// A fan palm: a tapering trunk and a crown of drooping fronds
function palm(b, x, z, height) {
  b.cylinder('palmTrunk', x, z, 0.3, 0, height, { sides: 6, r1: 0.22 });
  b.cylinder('palmTrunk', x, z, 0.5, height - 2.2, height, { sides: 6, r1: 0.42, cap: false }); // the skirt of old fronds
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), side = 0.55;
    const tip = [x + c * 2.3, height + 0.4 - (i % 2) * 0.9, z + s * 2.3];
    const left = [x - s * side + c * 1.1, height + 1.0, z + c * side + s * 1.1], right = [x + s * side + c * 1.1, height + 1.0, z - c * side + s * 1.1];
    for (const up of [1, -1]) {
      b.tri('palmGreen', [x, height, z], up > 0 ? right : left, up > 0 ? left : right, [c * 0.3, up, s * 0.3]);
      b.tri('palmGreen', up > 0 ? right : left, tip, up > 0 ? left : right, [c * 0.3, up, s * 0.3]);
    }
  }
}

export function buildBloom({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  eastBlock(b);
  westBlock(b);
  const palms = [23, 27, 31.2, 35.6, 40, 44.4].map((x, i) => [x + (i === 0 ? -1.6 : 0), E + 3.4]);
  for (const [x, z] of palms) palm(b, x, z, 9.5 + ((x * 7) % 3) * 0.5);
  const ring = (points) => points.map(([x, z]) => b.toScene(x, z));
  const trunks = palms.map(([x, z]) => ring(rectangle(x - 0.35, x + 0.35, z - 0.35, z + 0.35)));
  const planter = ring(rectangle(21, 29.2, E, E + 1.3));
  return {
    height: UNDER + SLAB,
    collision: [...record.polygons.flat(), planter, ...trunks],
    // No inventory trees under the roofs or against the walls (USC's list predates the building)
    roofs: [{ height: 0.1, ring: ring(rectangle(S - 6, N + 6, W - 6, E + 9)) }],
  };
}
