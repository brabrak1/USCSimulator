// The Bloom Football Performance Center (record usc/BFC), the three-storey
// football building at the south end of the practice fields, opened 2026.
// Sources (see LANDMARKS.md): USC's footprint, the supplied photograph and
// renderings, and four exterior photographs on usctrojans.com/bloom.
//   * East block: a brick base two storeys high, an open roof deck on the
//     third level, and one thin tilted roof slab floating over everything,
//     running out to sharp points beyond the east end.
//   * Glass lobby at the south-east corner, beside the cream panel carved
//     with SC and the building's name. A second panel on the south wall.
//   * Field side: a tall glass wall in a brick frame, then two levels of
//     balconies behind slender white columns.
//   * West block: lower, with its own flat roof slab and tall glass doors
//     to the turf field.
// The 2024 survey and aerial photo predate the building, so every height is
// estimated from the photographs (three storeys; USC gives the lobby as 30 ft).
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
const WEST_TOP = 11.8;
// The main roof slab's underside: tilted, rising toward the east
const under = (z) => 14.6 + ((z - MID) / 58) * 2.4;
const SLAB = 0.55;
const CANOPY = [[N + 3.5, MID], [N + 8, E + 9.5], [S - 9, E + 8.5], [S - 4.5, MID]];

const glass = (o) => ({ fill: 'glassLight', reveal: 'limestone', depth: 0.3, barLayer: 'darkFrame', barWidth: 0.06, ...o });
const slit = (at) => glass({ at, y: 1.5, w: 1.7, h: 7.6, depth: 0.45, bars: { across: 1, up: 3 }, frame: 0.22, frameLayer: 'limestone' });

// A wall of glass divided by dark metal bars (no brick around it)
function curtain(b, from, to, y0, y1, across, up) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  wall(b, 'darkFrame', from, to, y0, y1, [glass({ at: length / 2, y: y0 + 0.12, w: length - 0.24, h: y1 - y0 - 0.24, depth: 0.1, reveal: 'darkFrame', bars: { across, up } })]);
}

// A dark sliver closing the gap between a level wall top and the tilted roof
function gapUnderRoof(b, from, to, y) {
  const out = [-(to[1] - from[1]), 0, to[0] - from[0]];
  b.quad('shadow', [from[0], y, from[1]], [to[0], y, to[1]], [to[0], under(to[1]), to[1]], [from[0], under(from[1]), from[1]], out);
}

function roofSlab(b) {
  const top = CANOPY.map(([x, z]) => [x, under(z) + SLAB, z]);
  const bottom = CANOPY.map(([x, z]) => [x, under(z), z]);
  b.quad('canopy', top[0], top[3], top[2], top[1], [0, 1, 0]);
  b.quad('soffit', bottom[0], bottom[1], bottom[2], bottom[3], [0, -1, 0]);
  b.loft('darkFrame', bottom, top); // the thin bronze edge
}

function eastBlock(b) {
  // --- East front: brick base with tall narrow windows and the name panel ---
  wall(b, 'brick', [LOBBY.x1, E], [N, E], 0, DECK, [31.5, 35, 38.5, 42, 45.5].map((x) => slit(x - LOBBY.x1)));
  wall(b, 'brick', [LOBBY.x1, LOBBY.east], [LOBBY.x1, E], 0, DECK); // the base's south end, beside the lobby
  b.box('limestone', LOBBY.x1 - 0.1, N + 0.1, 0, 0.8, E, E + 0.1, { skip: 'back' });
  b.box('white', LOBBY.x1 - 0.15, N + 0.15, DECK, DECK + 0.25, LOBBY.east, E + 0.15, { bottom: true });
  panel(b, [21.6, E], [28.6, E]);
  b.box('brick', 21, 29.2, 0, 0.55, E, E + 1.3); // low planter under the donors' wall
  b.flat('hedge', rectangle(21.2, 29, E + 0.2, E + 1.1), 0.6);

  // --- Glass lobby at the south-east corner, up to the roof ---
  const lobbyTop = under(LOBBY.west) - 0.05;
  curtain(b, [LOBBY.x0, LOBBY.east], [LOBBY.x1, LOBBY.east], 0, lobbyTop, 9, 5);
  curtain(b, [LOBBY.x0, LOBBY.west], [LOBBY.x0, LOBBY.east], 0, lobbyTop, 6, 5);
  gapUnderRoof(b, [LOBBY.x0, LOBBY.west], [LOBBY.x0, LOBBY.east], lobbyTop);
  b.quad('shadow', [LOBBY.x0, lobbyTop, LOBBY.east], [LOBBY.x1, lobbyTop, LOBBY.east], [LOBBY.x1, under(LOBBY.east), LOBBY.east], [LOBBY.x0, under(LOBBY.east), LOBBY.east], [0, 0, 1]);
  for (const [x, z, out] of [[4, LOBBY.east, 'z'], [8.2, LOBBY.east, 'z'], [LOBBY.x0, -391.7, 'x']]) { // glass doors
    if (out === 'z') b.box('black', x - 1.1, x + 1.1, 0, 2.6, z, z + 0.12, { skip: 'back' });
    else b.box('black', x - 0.12, x, 0, 2.6, z - 1.1, z + 1.1, { skip: 'right' });
  }
  // The recess west of the lobby, and the cream end wall of the south range
  curtain(b, [SLOT.x1, LOBBY.west], [LOBBY.x0, LOBBY.west], 0, lobbyTop, 4, 5);
  curtain(b, [SLOT.x1, SLOT.west], [SLOT.x1, LOBBY.west], 0, lobbyTop, 2, 5);
  wall(b, 'limestone', [S, SLOT.west], [SLOT.x1, SLOT.west], 0, under(SLOT.west));

  // --- South wall: brick bays, the second name panel, a band of glazing above ---
  const southLength = SLOT.west - MID;
  wall(b, 'brick', [S, MID], [S, SLOT.west], 0, 8.6, [3.2, 6.6, 22, 25.4].map((at) => slit(at)).map((o) => ({ ...o, h: 6.2 })));
  b.box('limestone', S - 0.1, S, 0, 0.8, MID, SLOT.west, { skip: 'right' });
  curtain(b, [S, MID], [S, SLOT.west], 8.6, 14.6, 14, 2);
  for (const y of [11.5, 14.3]) b.box('darkFrame', S - 0.7, S, y, y + 0.08, MID + 0.3, SLOT.west - 0.3, { bottom: true }); // sunshades
  gapUnderRoof(b, [S, MID], [S, SLOT.west], 14.6);
  b.box('brick', S - 0.35, S, 0, 11.6, MID + southLength / 2 - 4.6, MID + southLength / 2 + 4.6, { skip: 'right' }); // the pier framing the panel
  panel(b, [S - 0.35, MID + southLength / 2 - 3.5], [S - 0.35, MID + southLength / 2 + 3.5]);

  // --- Third floor: enclosed hall on the south side, open deck to the north and east ---
  b.flat('paving', [[HALL_X, MID], [N, MID], [N, E], [LOBBY.x1, E], [LOBBY.x1, LOBBY.east], [HALL_X, LOBBY.east]], DECK);
  curtain(b, [HALL_X, LOBBY.east], [HALL_X, MID], DECK, 14.6, 12, 1);
  gapUnderRoof(b, [HALL_X, LOBBY.east], [HALL_X, MID], 14.6);
  wall(b, 'limestone', [N, MID], [S, MID], WEST_TOP, 14.6); // the step down to the west block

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
  b.box('white', back, N + 1.3, L2 - 0.35, L2 + 0.05, MID, frameWest, { bottom: true, topLayer: 'paving' });
  b.box('white', back, N + 0.5, DECK - 0.4, DECK + 0.05, MID, frameWest, { bottom: true, topLayer: 'paving' });
  // Railings: second floor, and round the roof deck
  rail(b, [N + 1.2, frameWest], [N + 1.2, MID], L2);
  rail(b, [N + 0.3, E], [N + 0.3, MID], DECK);
  rail(b, [LOBBY.x1, E - 0.2], [N + 0.3, E - 0.2], DECK);
  // Slender white columns up to the roof
  for (const z of [-385.4, -402.2, -409.4, -416.6, -423.8, MID + 0.4]) {
    b.box('white', N - 0.3, N + 0.3, z > frameWest ? DECK : L2, under(z), z - 0.3, z + 0.3);
  }
  for (const x of [LOBBY.x1 + 1, 31, 40]) b.box('white', x - 0.3, x + 0.3, DECK, under(E - 2.2), E - 2.5, E - 1.9);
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
  // Field side: tall glass doors of the weight room between brick piers
  wall(b, 'brick', [N, MID], [N, W], 0, top, row(6, 2.4, MID - W - 2.4, glass({ y: 0.3, w: 7.4, h: 8.8, bars: { across: 4, up: 4 } })));
  b.box('cardinal', N, N + 0.12, 9.6, 11, MID - 5.2, MID - 1.6, { skip: 'left' });
  b.sign('USC', [N + 0.13, MID - 1.9], [N + 0.13, MID - 4.9], 9.5, 11.1, '#FFCC00', true);
  // South side, with the entrance recess from USC's outline
  const windows = (length) => [1.4, 6.4].flatMap((y) => row(Math.max(1, Math.round(length / 5.2)), 1, length - 1, glass({ y, w: 3, h: y > 5 ? 3.6 : 3.2, bars: { across: 3, up: 1 } })));
  const r = { z0: -458.5, z1: -448.9, x: 1.35 };
  wall(b, 'brick', [S, W], [S, r.z0], 0, top, windows(r.z0 - W));
  wall(b, 'brick', [S, r.z0], [r.x, r.z0], 0, top);
  curtain(b, [r.x, r.z0], [r.x, r.z1], 0, top, 5, 3);
  b.box('black', r.x - 0.12, r.x, 0, 2.6, (r.z0 + r.z1) / 2 - 1.6, (r.z0 + r.z1) / 2 + 1.6, { skip: 'right' });
  wall(b, 'brick', [r.x, r.z1], [S, r.z1], 0, top);
  wall(b, 'brick', [S, r.z1], [S, MID], 0, top, windows(MID - r.z1));
  b.box('limestone', S - 0.1, S, 0, 0.8, W, r.z0, { skip: 'right' });
  b.box('limestone', S - 0.1, S, 0, 0.8, r.z1, MID, { skip: 'right' });
  // West end (not photographed): plain brick with windows, and the recess from USC's outline
  const n = { x0: 20.3, x1: 28.5, z: -485.1 };
  wall(b, 'brick', [N, W], [n.x1, W], 0, top, windows(N - n.x1));
  wall(b, 'brick', [n.x1, W], [n.x1, n.z], 0, top);
  wall(b, 'brick', [n.x1, n.z], [n.x0, n.z], 0, top, [{ at: 4.1, y: 0, w: 2, h: 2.6, fill: 'black', reveal: 'limestone', depth: 0.15 }]);
  wall(b, 'brick', [n.x0, n.z], [n.x0, W], 0, top);
  wall(b, 'brick', [n.x0, W], [S, W], 0, top, windows(n.x0 - S));
  // Its own flat roof slab, overhanging the field and the south walk
  b.box('darkFrame', S - 3, N + 3.5, top, top + 0.5, W - 2, MID, { skip: 'top right', bottom: false });
  b.flat('soffit', rectangle(S - 3, N + 3.5, W - 2, MID), top, -1);
  b.flat('canopy', rectangle(S - 3, N + 3.5, W - 2, MID), top + 0.5);
  for (const z of [-440.5, -450, -459.5, -469, -478.5, W + 0.4]) b.box('white', N + 2.4, N + 2.9, 0, top, z - 0.25, z + 0.25);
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
    height: under(E) + SLAB,
    collision: [...record.polygons.flat(), planter, ...trunks],
    // No inventory trees under the roofs or against the walls (USC's list predates the building)
    roofs: [{ height: 0.1, ring: ring(rectangle(S - 6, N + 6, W - 3, E + 9)) }],
  };
}
