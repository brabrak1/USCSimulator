// Harold E. and Lillian M. Moulton Organic Chemistry Wing (USC code OCW): a long
// two-story brick bar with two strips of windows along its north front, a
// slatted band over them, and an upper-floor link to Zumberge Hall over a
// passage one can walk through. What the numbers rest on:
//   * measured: the plan (USC's footprint turned onto the campus grid), the
//     doors' places, the roof heights (LiDAR: 6.7 m, the roof box 10.2 m);
//   * read off photographs (reference/building-photos/usc-OCW, usc-CEM), good to
//     about 0.2 m: the north front, the passage's mouth, the link's south window.
//     The number of window bays is a fit, good to one bay.
// Guesses:
//   * the south and west walls, which no photo shows: plain brick, no windows;
//   * the windowed wall standing 0.15 m behind the pier and the west bay;
//   * which bays have louvers, beyond the first few at the east end;
//   * the slatted screen's lean (0.3 m), thickness, back and ends;
//   * the passage running open from north to south, 4 m wide behind the pier, and
//     its plain walls and soffit;
//   * the roof box's walls and color, the gravel, all doors' sizes and color;
//   * all colors, by eye; the mixed bricks were only seen in shade.
// Left out: the ramp, its curb and rails by the passage, the fence at the west
// bay, a small dark panel on the passage's wall, the upright brick courses over
// the windows, whatever stands on the link's south edge. Every door is shut.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const MIXED = 'moultonBrick', RED = 'brick', STONE = 'castStone', GREY = 'stuccoGrey';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. The two long
// walls run 0.4 degrees off the grid; the Electron Microscopy Center's walls end
// on the south one.
const WEST = { north: -71.4, south: -71.32 }; // z of the west wall's two ends
const northX = (z) => -126.18 + ((z + 71.4) * 0.32) / 44.68;
const southX = (z) => -140.07 + ((z + 71.32) * 0.31) / 44.6;
const MOUTH = -30.71; // the ground floor ends here; the link goes on over the passage
const RECESS = { x0: -135.59, x1: -133.61, z: -31.65 }; // in the passage's west wall
// Zumberge Hall's west side (zumberge.js): its wall, the stretch set further back, and the porch in front of that
const ZUMBERGE = { z: -26.7, corner: -136.41, back: -26.17, porch: -139.44, porchZ: -26.6, porchTop: 3.6 };
const MICROSCOPY = { z0: -50.83, z1: -36.6, top: 6.5 }; // where the Electron Microscopy Center stands against the south wall
const STABLER = [-126.99, -136.3]; // and Stabler Hall, taller than this building, against the west wall

// ---------- heights ----------
const START = -0.02; // walls on the ground start 2 cm down
const SOFFIT = 2.4, ROOF = 6.7;
const SEAM = 3.0; // between the windowed wall's two storeys
const FASCIA = { y0: 6.45, y1: 6.8, out: 0.08 };
const TUCK = 0.02; // walls run this far up behind the fascia
const BOX = { x0: -139.9, x1: -131.9, z0: -62.9, z1: -58.1, top: 10.2 };

// ---------- the north front: meters from its east end, at Zumberge's wall ----------
const s = (z) => ZUMBERGE.z - z;
const SETBACK = 0.15; // the windowed wall, behind the pier and the west bay
const END = s(WEST.north), BAY_EDGE = s(-66.75); // the plain west bay
const PIER = { s1: s(-28.2), deep: 0.6 };
const CANOPY = { s0: s(-28.1), s1: s(-31.5), y0: 2.43, y1: 2.65, out: 0.6 };
const JAMB = { s0: s(MOUTH), s1: CANOPY.s1 }; // the passage's west wall, carried out as far as the canopy
const HIDDEN = 0.05; // walls run this far behind the pier, the jamb and the west bay

// Bays are counted from the west bay's edge, so the bars of both strips line up. louvers: bays from the east end
const MODULE = 1.41;
const strip = (bays, y0, y1, louvers) => ({ s0: BAY_EDGE - bays * MODULE, bays, y0, y1, louvers });
const LOWER = strip(25, 0.8, 2.4, [3, 7, 10, 14, 17, 21, 24]);
const UPPER = strip(27, 4.1, 5.8, [1, 4, 5, 9, 12, 16, 19, 23, 26]);
const GLASS_BACK = 0.1; // the glass, behind the brick
const stripOpening = ({ s0, y0, y1 }) => ({ at: (s0 + BAY_EDGE) / 2, y: y0, w: BAY_EDGE - s0, h: y1 - y0, depth: GLASS_BACK, fill: 'glassLight', reveal: STONE });

// The slatted screen: its foot's place out from the front, over the windows and over the west bay
const SCREEN = { y0: 6.8, y1: 8.1, lean: 0.3, thick: 0.5, slats: 9, slat: 0.1, proud: 0.035 };
const SCREENS = [
  { s0: 0, s1: BAY_EDGE - 0.02, foot: 0 },
  { s0: BAY_EDGE - 0.45, s1: END, foot: -0.5 }, // starts behind the other one, so no gap shows
];

const door = (at) => ({ at, y: 0, w: 0.9, h: 2.1, depth: 0.1, fill: GREY, reveal: STONE });
const DOORS = { south: -63.38, west: -138.74, recess: -134.6 }; // USC's entrance points
const LINK_WINDOW = { z0: -31.0, z1: -28.4, y: 4.15, h: 1.65, depth: 0.1, fill: 'glassLight', reveal: STONE, bars: { across: 3, up: 2 }, barLayer: STONE, barWidth: 0.035 };

// ---------- outlines ----------
const recessRing = rectangle(RECESS.x0, RECESS.x1, RECESS.z, MOUTH);
const GROUND = [
  [northX(WEST.north), WEST.north], [northX(MOUTH), MOUTH], [RECESS.x1, MOUTH], [RECESS.x1, RECESS.z],
  [RECESS.x0, RECESS.z], [RECESS.x0, MOUTH], [southX(MOUTH), MOUTH], [southX(WEST.south), WEST.south],
];
const linkSouthEast = [southX(ZUMBERGE.back), ZUMBERGE.back];
const WHOLE = [
  [northX(WEST.north), WEST.north], [northX(ZUMBERGE.z), ZUMBERGE.z], [ZUMBERGE.corner, ZUMBERGE.z],
  [ZUMBERGE.corner, ZUMBERGE.back], linkSouthEast, [southX(WEST.south), WEST.south],
];
// The link from below, up to Zumberge's wall and round its porch. inset: from the front's line
const link = (inset) => [
  [northX(ZUMBERGE.z) - inset, ZUMBERGE.z], [northX(MOUTH) - inset, MOUTH], [southX(MOUTH), MOUTH], linkSouthEast,
  [ZUMBERGE.porch, ZUMBERGE.back], [ZUMBERGE.porch, ZUMBERGE.porchZ], [ZUMBERGE.corner, ZUMBERGE.porchZ], [ZUMBERGE.corner, ZUMBERGE.z],
];

// ---------- helpers ----------
// A wall's own axes: x along it from `from`, z out of it
const face = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const frontOf = (b) => face(b, [northX(ZUMBERGE.z), ZUMBERGE.z], [northX(WEST.north), WEST.north]);

// A stretch of wall in such axes, `inset` behind the line; its bricks and openings are placed from the line's start
const stretch = (f, layer, a, c, y0, y1, openings = [], inset = 0) => wall(f, layer, [a, 0], [c, 0], y0, y1, openings.map((o) => ({ ...o, at: o.at - a })), { uStart: a, inset });

// A convex profile [[out, y], ...] drawn out along a wall from s0 to s1, ends closed. open: leave out its last side
function extrude(f, layer, s0, s1, profile, open = false) {
  const n = profile.length, mean = (k) => profile.reduce((sum, p) => sum + p[k], 0) / n, middle = [mean(0), mean(1)];
  for (let i = 0; i < (open ? n - 1 : n); i++) {
    const p = profile[i], q = profile[(i + 1) % n];
    const side = [q[1] - p[1], p[0] - q[0]];
    const way = Math.sign(side[0] * ((p[0] + q[0]) / 2 - middle[0]) + side[1] * ((p[1] + q[1]) / 2 - middle[1]));
    f.quad(layer, [s0, p[1], p[0]], [s1, p[1], p[0]], [s1, q[1], q[0]], [s0, q[1], q[0]], [0, side[1] * way, side[0] * way]);
  }
  for (const [at, way] of [[s0, -1], [s1, 1]]) {
    const p = ([out, y]) => [at, y, out];
    for (let i = 1; i < n - 1; i++) f.tri(layer, p(profile[0]), p(profile[i]), p(profile[i + 1]), [way, 0, 0]);
  }
}

// ---------- the north front ----------
// Bars and louvers of one strip of windows, in front of its glass
function glazing(f, { s0, bays, y0, y1, louvers }) {
  const h = y1 - y0, s1 = BAY_EDGE, half = 0.05;
  const flat = (layer, a, c, low, high, back) => {
    const z = -SETBACK - back;
    f.quad(layer, [a, low, z], [c, low, z], [c, high, z], [a, high, z], [0, 0, 1]);
  };
  for (let i = 0; i <= bays; i++) {
    const at = s0 + i * MODULE;
    flat(STONE, Math.max(s0, at - half), Math.min(s1, at + half), y0, y1, 0.03);
  }
  for (const y of [y0 + 0.02, y0 + h / 3, y0 + (h * 2) / 3, y1 - 0.02]) flat(STONE, s0, s1, y - 0.02, y + 0.02, 0.075);
  for (const k of louvers) {
    const a = s0 + (k - 1) * MODULE + half, c = a + MODULE - half * 2, low = y1 - h / 4, lines = 5;
    flat(GREY, a, c, low, y1, 0.06);
    for (let i = 0; i < lines; i++) flat('darkFrame', a, c, low + (h / 4 / lines) * (i + 0.3), low + (h / 4 / lines) * (i + 0.75), 0.045);
  }
}

function northFront(b) {
  const f = frontOf(b), top = FASCIA.y0 + TUCK, C = CANOPY, east = PIER.s1 - HIDDEN, west = BAY_EDGE + HIDDEN, jamb = JAMB.s1 - HIDDEN;
  // The windowed wall
  stretch(f, MIXED, jamb, west, START, SEAM, [stripOpening(LOWER)], SETBACK);
  stretch(f, MIXED, east, west, SEAM, top, [stripOpening(UPPER)], SETBACK);
  stretch(f, MIXED, east, jamb, C.y0 + TUCK, SEAM, [], SETBACK); // over the passage's mouth
  stretch(f, STONE, east, jamb, SOFFIT, C.y0 + TUCK, [], SETBACK); // the soffit's edge, just below the canopy
  glazing(f, LOWER);
  glazing(f, UPPER);

  // The pier: deep at the ground, a shallow strip of brick above
  stretch(f, RED, 0, PIER.s1, START, top);
  wall(f, RED, [PIER.s1, 0], [PIER.s1, -PIER.deep], START, SOFFIT);
  wall(f, RED, [PIER.s1, 0], [PIER.s1, -SETBACK], SOFFIT, top);
  wall(f, RED, [PIER.s1, -PIER.deep], [0, -PIER.deep], START, SOFFIT);

  // The plain west bay
  stretch(f, RED, BAY_EDGE, END, START, ROOF);
  wall(f, RED, [BAY_EDGE, -SETBACK], [BAY_EDGE, 0], START, ROOF);

  // Canopy and jamb
  f.box(STONE, C.s0, C.s1, C.y0, C.y1, -SETBACK, C.out, { skip: 'back', bottom: true });
  f.box(STONE, JAMB.s0, JAMB.s1, START, C.y0, -SETBACK, C.out, { skip: 'back top' });

  // Fascia and slats
  f.box(STONE, 0, BAY_EDGE, FASCIA.y0, FASCIA.y1, -SETBACK, FASCIA.out, { skip: 'back', bottom: true });
  for (const { s0, s1, foot } of SCREENS) {
    const { y0, y1, lean, thick, slats, slat, proud } = SCREEN, at = (y) => foot - (lean * (y - y0)) / (y1 - y0), pitch = (y1 - y0) / slats;
    extrude(f, GREY, s0, s1, [[foot, ROOF], [foot, y0], [foot - lean, y1], [foot - thick, y1], [foot - thick, ROOF]]);
    for (let i = 0; i < slats; i++) {
      const low = y0 + pitch * i + (pitch - slat) / 2, high = low + slat;
      extrude(f, 'paleGranite', s0, s1, [[at(low), low], [at(low) + proud, low], [at(high) + proud, high], [at(high), high]], true);
    }
  }

  // The name
  const name = (text, z0, z1, y0, y1) => f.sign(text, [s(z0), -SETBACK], [s(z1), -SETBACK], y0, y1, '#2B2622', true, 'sans');
  name('HAROLD E. AND LILLIAN M. MOULTON', -32.6, -36.4, 3.4, 3.6);
  name('ORGANIC CHEMISTRY WING', -33.2, -36.0, 3.05, 3.25);
}

// ---------- the other walls ----------
function southAndWest(b) {
  const start = [southX(WEST.south), WEST.south], f = face(b, start, linkSouthEast);
  const at = (z) => z - WEST.south, end = at(ZUMBERGE.back), M = MICROSCOPY, W = LINK_WINDOW;
  stretch(f, RED, 0, at(M.z0), START, ROOF, [door(at(DOORS.south))]);
  stretch(f, RED, at(M.z0), at(M.z1), M.top - 0.05, ROOF); // above the Electron Microscopy Center's roof
  stretch(f, RED, at(M.z1), at(MOUTH), START, SOFFIT);
  stretch(f, RED, at(M.z1), end, SOFFIT, ROOF, [{ ...W, at: at((W.z0 + W.z1) / 2), w: W.z1 - W.z0 }]);
  f.box(STONE, at(MOUTH) - 0.2, end, SOFFIT, 2.7, 0, 0.03, { skip: 'back', bottom: true }); // lintel over the passage

  // West: only where Stabler Hall leaves it in view
  const north = northX(WEST.north), g = face(b, [north, WEST.north], start), down = (x) => north - x;
  stretch(g, RED, 0, down(STABLER[0]), START, ROOF);
  stretch(g, RED, down(STABLER[1]), Math.hypot(north - start[0], WEST.south - WEST.north), START, ROOF, [door(down(DOORS.west))]);
}

function passageWalls(b) {
  const R = RECESS;
  wall(b, STONE, [southX(MOUTH), MOUTH], [R.x0, MOUTH], START, SOFFIT);
  wall(b, STONE, [R.x0, MOUTH], [R.x0, R.z], START, SOFFIT);
  wall(b, STONE, [R.x0, R.z], [R.x1, R.z], START, SOFFIT, [door(DOORS.recess - R.x0)]);
  wall(b, STONE, [R.x1, R.z], [R.x1, MOUTH], START, SOFFIT);
  wall(b, STONE, [R.x1, MOUTH], [northX(MOUTH) - SETBACK, MOUTH], START, SOFFIT);
  b.flat(STONE, link(SETBACK), SOFFIT, -1);
  b.flat(STONE, recessRing, SOFFIT, -1);
}

function roofs(b) {
  const edge = -66.75; // the west bay reaches further out
  b.flat('gravel', [
    [northX(ZUMBERGE.z) - SETBACK, ZUMBERGE.z], [northX(edge) - SETBACK, edge], [northX(edge), edge], [northX(WEST.north), WEST.north],
    [southX(WEST.south), WEST.south], linkSouthEast, [ZUMBERGE.corner, ZUMBERGE.back], [ZUMBERGE.corner, ZUMBERGE.z],
  ], ROOF);
  b.box(STONE, BOX.x0, BOX.x1, ROOF - 0.02, BOX.top, BOX.z0, BOX.z1);
}

// ---------- walking ----------
// Closed blocks at the outer face of the walls. The link blocks only from its soffit up.
function solids(b) {
  const f = frontOf(b), Z = ZUMBERGE, C = CANOPY;
  return [
    ringSolid(b, GROUND, -Infinity, ROOF),
    ringSolid(b, recessRing, SOFFIT, ROOF),
    ringSolid(b, link(0), SOFFIT, ROOF),
    boxSolid(b, Z.porch, Z.corner, Z.porchZ, Z.back, Z.porchTop, ROOF), // over Zumberge's porch
    boxSolid(f, 0.02, PIER.s1, -PIER.deep, 0, -Infinity, SOFFIT),
    boxSolid(f, JAMB.s0, JAMB.s1, 0, C.out, -Infinity, C.y0),
    boxSolid(f, C.s0, C.s1, 0, C.out, C.y0, C.y1),
    boxSolid(b, BOX.x0, BOX.x1, BOX.z0, BOX.z1, ROOF, BOX.top),
    ...SCREENS.map(({ s0, s1, foot }) => boxSolid(f, s0, s1, foot - SCREEN.thick, foot, ROOF, SCREEN.y1)),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Organic Chemistry, ${name}`, from, to, 0, kind);
  const walk = -29.4, D = DOORS, deep = RECESS.z + 0.4, south = southX(D.south);
  return [
    go('passage under the link', [-124.5, walk], [-141.2, walk]),
    go("passage to Zumberge's northwest door", [-131.0, walk], [-137.92, ZUMBERGE.porchZ - 0.45]),
    go('west recess', [D.recess, walk], [D.recess, deep]),
    go('recess door', [D.recess, deep], [D.recess, RECESS.z - 1.2], 'blocked'),
    go('south door', [south - 1.2, D.south], [south + 1.2, D.south], 'blocked'),
    go('storage door', [D.west, WEST.south - 1.2], [D.west, WEST.south + 1.2], 'blocked'),
  ];
}

export function buildOrganicChemistry({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  northFront(b);
  southAndWest(b);
  passageWalls(b);
  roofs(b);

  const f = frontOf(b), scene = (points, frame = b) => points.map(([x, z]) => frame.toScene(x, z));
  const whole = scene(WHOLE), under = scene(link(0)), recess = scene(recessRing);
  const mouth = scene(rectangle(PIER.s1, JAMB.s0, 0, CANOPY.out), f); // under the canopy
  return {
    height: BOX.top,
    collision: solids(b),
    ceilings: [{ ring: under, height: SOFFIT }, { ring: recess, height: SOFFIT }, { ring: mouth, height: CANOPY.y0 }],
    // The solid footprint first, so no surveyed tree stands inside it
    roofs: [
      { height: 0.1, ring: scene(GROUND) },
      { height: 0.1, ring: scene(rectangle(0, PIER.s1, -PIER.deep, 0), f) },
      { height: 0.1, ring: scene(rectangle(JAMB.s0, JAMB.s1, 0, CANOPY.out), f) },
      { height: ROOF, ring: whole },
      { height: BOX.top, ring: scene(rectangle(BOX.x0, BOX.x1, BOX.z0, BOX.z1)) },
      ...SCREENS.map(({ s0, s1, foot }) => ({ height: SCREEN.y1, ring: scene(rectangle(s0, s1, foot - SCREEN.thick, foot), f) })),
      { height: SOFFIT, ring: under }, { height: SOFFIT, ring: recess }, { height: CANOPY.y0, ring: mouth },
    ],
    paved: [under, recess, mouth], // no grass or trees in the passage
    passages: passages(b),
    minimap: [whole],
  };
}
