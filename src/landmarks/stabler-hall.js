// Laird J. Stabler Memorial Hall (USC code LJS): a long three-story bar. A plain
// cream ground floor with an open drive-through and two recesses in its south
// side; over it two storeys of ribbed dark red panels that run unbroken across
// the drive-through, with hooded precast window units (precast-panels.js, the
// system of Stauffer Hall next door). What the numbers rest on:
//   * measured: the plan (USC's footprint turned onto the campus grid), the
//     passage, its piers, the recesses, the doors' places, the height (LiDAR: 12.0 m);
//   * read off photographs (reference/building-photos/usc-LJS, usc-SHS, usc-OCW,
//     usc-RRB): places along the walls to about 0.2 m, heights to about 0.3 m.
// Guesses:
//   * the east end above the Organic Chemistry Wing (red panels, no windows), and
//     the number of panels on both ends;
//   * the south front's upper window at E -82.9 and its panel counts east of the
//     passage; its three western windows were read through leaves;
//   * the upper floors covering the slot and the whole southeast recess;
//   * the passage's flat soffit and plain walls; doors in there and in the recesses;
//   * how far bands, pilasters and window units stand out, and the ribs' waviness;
//   * the roof's level, the drum's place north to south, all other equipment;
//   * all colors, by eye. What the red panels are made of is unknown.
// Left out: planting, dumpsters, the storage container and its fence, small vents
// and thin roof stacks. Every door is shut.
import { Builder, spread } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { precastFace } from './precast-panels.js';

const CREAM = 'stuccoStone', RED = 'stablerRed', GROOVE = 'stablerGroove', LINE = 'gravel';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. The fronts run
// a third of a degree off the grid. The southeast corner is 6 cm further east than
// the footprint's, so that no slit is left beside the Organic Chemistry Wing.
const NE = [-126.98, -71.38], NW = [-127.26, -119.06], SW = [-138.62, -119.06], SE = [-138.42, -71.32];
const WHOLE = [NE, NW, SW, SE];
const lineX = (p, q) => (z) => p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]);
const northX = lineX(NE, NW), southX = lineX(SE, SW);

const PASSAGE = { west: -99.04, east: -91.31 }; // z of its two walls
// Its piers: `edge` the wall they stand against, `inner` their face in the passage,
// `outer` where the pilaster on the front ends; x0, x1: the one halfway in
const PIERS = [
  { edge: PASSAGE.west, inner: -98.62, outer: -99.245, x0: -134.1, x1: -133.49 },
  { edge: PASSAGE.east, inner: -91.64, outer: -91.035, x0: -134.04, x1: -133.43 },
];
const PIER_DEEP = { north: 0.53, south: 0.6 }; // of the outer piers, behind the front
const SLOT = { z0: -83.84, z1: -82.34, x: -134.0 }; // x: the back wall
const CORNER = { z0: -75.9, z1: -71.3, x: -136.3 }; // its east side is the Organic Chemistry Wing's own wall

const WEST_BLOCK = [[northX(NW[1]), NW[1]], [northX(PASSAGE.west), PASSAGE.west], [southX(PASSAGE.west), PASSAGE.west], SW];
const EAST_BLOCK = [
  [northX(PASSAGE.east), PASSAGE.east], NE, [CORNER.x, NE[1]], [CORNER.x, CORNER.z0], [southX(CORNER.z0), CORNER.z0],
  [southX(SLOT.z1), SLOT.z1], [SLOT.x, SLOT.z1], [SLOT.x, SLOT.z0], [southX(SLOT.z0), SLOT.z0], [southX(PASSAGE.east), PASSAGE.east],
];
const passageRing = [[northX(PASSAGE.west), PASSAGE.west], [northX(PASSAGE.east), PASSAGE.east], [southX(PASSAGE.east), PASSAGE.east], [southX(PASSAGE.west), PASSAGE.west]];
const slotRing = [[SLOT.x, SLOT.z0], [SLOT.x, SLOT.z1], [southX(SLOT.z1), SLOT.z1], [southX(SLOT.z0), SLOT.z0]];
const cornerRing = [[CORNER.x, CORNER.z0], [CORNER.x, CORNER.z1], SE, [southX(CORNER.z0), CORNER.z0]];
const COVERED = [passageRing, slotRing, cornerRing];

// ---------- heights ----------
const START = -0.02; // walls on the ground start 2 cm down
const SOFFIT = 2.95; // top of the ground floor's walls, and the ceiling of every covered place
const PANELS = 3.4, EAVE = 11.0, TOP = 12.0, ROOF = 11.7;
const MIDDLE = [7.1, 7.3]; // the thin cream band between the two red storeys
const ORGANIC = 6.6; // the east end starts just under the Organic Chemistry Wing's roof (6.7)
const OUT = 0.08; // how far pilasters, lower band and parapet stand out
const PARAPET = 0.25; // its thickness behind the wall's face

// ---------- the red panels ----------
const RIBS = { pitch: 0.109, width: 0.03, sway: 0.012, pieces: 3 }; // about 14 to a panel
const JOINT = 0.05; // cream, between panels

// ---------- window units ----------
const MODULE = 1.52, UNIT_OUT = 0.12;
const UNIT = {
  module: MODULE, clear: 1.27, start: 0, rows: [PANELS, 7.2], rowHeight: 3.8, ground: PANELS,
  coping: EAVE, top: EAVE, setback: 0, windows: () => true, cell: { head: 2.05, back: 1.1 },
  layers: { rib: CREAM, plinth: CREAM, panel: CREAM, joint: 'granite', glass: 'glass', frame: 'steel' },
};

// ---------- the two fronts ----------
// Places are z on the campus grid. units: [center, bays]; panels: how many between
// two units, or the places of the joints, from the left as seen from outside
const window_ = (z0, z1, y0, y1, across) => ({ z: (z0 + z1) / 2, y: y0, w: z1 - z0, h: y1 - y0, depth: 0.08, fill: 'glassLight', reveal: 'steel', bars: { across }, barLayer: 'steel', barWidth: 0.025 });
const door = (z, w = 0.9, fill = 'stuccoGrey') => ({ z, y: 0, w, h: 2.1, depth: 0.08, fill, reveal: 'steel' });
const louver = (z0, z1, y0, y1) => ({ ...window_(z0, z1, y0, y1), fill: 'darkFrame', bars: { up: 6 }, barLayer: 'stuccoGrey', barWidth: 0.03 });
const pilaster = (z) => [z - 0.305, z + 0.305];

const NORTH = {
  from: NE, to: NW,
  units: [[-73.71, 1], [-76.76, 1], [-84.36, 1], [-91.96, 1], [-101.775, 2], [-107.925, 2], [-114.76, 1]],
  panels: [1, 1, 4, 4, 5, 2, 3, 2],
  walls: [[NE[1], PASSAGE.east], [PASSAGE.west, NW[1]]],
  openings: [
    window_(-74.5, -73.2, 1.85, 2.35, 2), window_(-85.4, -84.2, 1.85, 2.35, 2), window_(-103.5, -101.7, 1.85, 2.35, 2),
    window_(-109.3, -107.0, 1.85, 2.35, 3), window_(-115.7, -114.6, 1.85, 2.35, 2), door(-112.75, 1.9, 'white'),
  ],
  pilasters: [-76.13, -83.73, -106.54, -114.05].map(pilaster),
  pierDeep: PIER_DEEP.north,
  hoods: [-116.7, -118.2],
  signs: [['STABLER HALL', -93.5, -95.4], ['840', -118.1, -118.6]],
};
const SOUTH = {
  from: SW, to: SE,
  units: [[-111.45, 1], [-108.5, 1], [-105.55, 1], [-97.425, 2], [-90.45, 1], [-82.85, 1], [-75.45, 1]],
  panels: [[-118.2, -116.7, -115.2, -113.7], 1, 1, 4, 3, 4, 4, 2],
  walls: [[SW[1], PASSAGE.west], [PASSAGE.east, SLOT.z0], [SLOT.z1, CORNER.z0]],
  openings: [
    window_(-117.3, -114.4, 1.7, 2.25, 3), window_(-110.2, -109.0, 1.7, 2.25, 2), window_(-101.3, -99.9, 1.7, 2.25, 2),
    window_(-90.0, -86.5, 1.7, 2.25, 4), louver(-80.9, -79.4, 1.9, 2.6), door(-112.65),
  ],
  // The last two end at the recesses' edges: on the 7.6 m rhythm they would stand across the openings
  pilasters: [...[-114.05, -106.54].map(pilaster), [SLOT.z0 - 0.61, SLOT.z0], [CORNER.z0 - 0.61, CORNER.z0]],
  pierDeep: PIER_DEEP.south,
  hoods: [-117.5, -116.1],
  signs: [['STABLER HALL', -96.2, -94.3]],
};
const PLAQUE = { z: -115.1, y: 1.45, w: 0.5, h: 0.3 };

// USC's entrance points: x in the passage's west wall and in the southeast recess
const PASSAGE_DOORS = [-128.42, -132.69, -134.72];
const STORAGE_DOOR = -137.4, PALE_DOOR = { z: -73.7, w: 1.6 };

// ---------- the roof ----------
const DRUM = { x: -134, z: -97.7, r: 0.45, top: 13.4 };
// Low equipment, none above the parapet: [x0, x1, z0, z1, height]
const EQUIPMENT = [
  [-131.6, -129.4, -80.6, -77.2, 0.28], [-136.0, -134.2, -87.6, -84.6, 0.25], [-131.0, -129.6, -93.4, -91.0, 0.28],
  [-135.6, -133.0, -107.4, -104.6, 0.28], [-131.2, -129.8, -113.6, -110.6, 0.25],
];

// ---------- helpers ----------
// A wall's own axes: x along it from `from`, z out of it. at: a place on the grid's z -> meters along
function face(b, from, to) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { f, length, at: (z) => ((z - from[1]) / (to[1] - from[1])) * length };
}
const rect = (f, layer, s0, s1, y0, y1, z) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, 1]);
const range = (p, q) => [Math.min(p, q), Math.max(p, q)];

// ---------- red walls ----------
// One stretch of red wall. edges: its left end, its joints, its right end
function redWall(f, edges, bottom = PANELS) {
  const a = edges[0], c = edges.at(-1), half = RIBS.width / 2;
  rect(f, RED, a, c, bottom, EAVE, 0);
  for (const s of edges.slice(1, -1)) rect(f, CREAM, s - JOINT / 2, s + JOINT / 2, bottom, EAVE, 0.015);
  rect(f, CREAM, a, c, ...MIDDLE, 0.02);
  for (let i = 1; i < edges.length; i++) {
    const p = edges[i - 1], q = edges[i];
    for (const s of spread(Math.round((q - p) / RIBS.pitch), p + JOINT / 2, q - JOINT / 2)) {
      for (const [y0, y1] of [[bottom, MIDDLE[0]], [MIDDLE[1], EAVE]]) {
        // Slightly wavy, as in the photographs
        const bend = (k) => s + RIBS.sway * Math.sin(s * 37 + y0 + k * 2.1), y = (k) => y0 + ((y1 - y0) * k) / RIBS.pieces;
        for (let k = 0; k < RIBS.pieces; k++) {
          const low = bend(k), high = bend(k + 1);
          f.quad(GROOVE, [low - half, y(k), 0.01], [low + half, y(k), 0.01], [high + half, y(k + 1), 0.01], [high - half, y(k + 1), 0.01], [0, 0, 1]);
        }
      }
    }
  }
}
const evenly = (n, a, c) => Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n);

// A window unit, two storeys high, and its edges back to the red panels
function windowUnit(f, s0, bays) {
  const s1 = s0 + bays * MODULE, Z = UNIT_OUT;
  precastFace(f, [s0, Z], [s1, Z], { ...UNIT, bays });
  f.quad(CREAM, [s0, PANELS, 0], [s0, PANELS, Z], [s0, EAVE, Z], [s0, EAVE, 0], [-1, 0, 0]);
  f.quad(CREAM, [s1, PANELS, 0], [s1, PANELS, Z], [s1, EAVE, Z], [s1, EAVE, 0], [1, 0, 0]);
  f.quad(CREAM, [s0, PANELS, 0], [s1, PANELS, 0], [s1, PANELS, Z], [s0, PANELS, Z], [0, -1, 0]);
  f.quad(CREAM, [s0, EAVE, 0], [s1, EAVE, 0], [s1, EAVE, Z], [s0, EAVE, Z], [0, 1, 0]);
}

// Half-round hood of a downspout, over the parapet's lower part, with a red tip
function downspout(f, s) {
  const half = (r, out) => Array.from({ length: 7 }, (_, i) => [s + Math.cos((i / 6) * Math.PI) * r, Math.sin((i / 6) * Math.PI) * out]);
  const lift = (points, y) => points.map(([x, z]) => [x, y, z]);
  const tip = half(0.1, 0.2), full = half(0.15, 0.3);
  f.flat(RED, tip, 10.4, -1);
  f.loft(RED, lift(tip, 10.4), lift(full, 10.75));
  f.prism(CREAM, full, 10.75, 11.6);
}

// ---------- the fronts ----------
function front(b, side) {
  const { f, length, at } = face(b, side.from, side.to);

  // Two storeys of units and red panels. joints: every panel joint, for the plaster below
  const joints = [];
  let left = 0;
  side.panels.forEach((split, i) => {
    const unit = side.units[i], right = unit ? at(unit[0]) - (unit[1] * MODULE) / 2 : length;
    const edges = Array.isArray(split) ? [left, ...split.map(at), right] : evenly(split, left, right);
    redWall(f, edges);
    joints.push(...edges.slice(1, -1));
    if (!unit) return;
    windowUnit(f, right, unit[1]);
    left = right + unit[1] * MODULE;
  });

  // Ground floor
  const openings = side.openings.map(({ z, ...o }) => ({ ...o, at: at(z) }));
  const pilasters = side.pilasters.map(([p, q]) => range(at(p), at(q)));
  const taken = [...openings.map((o) => [o.at - o.w / 2, o.at + o.w / 2]), ...pilasters, ...PIERS.map((p) => range(at(p.outer), at(p.edge)))];
  for (const [p, q] of side.walls) {
    const a = at(p), c = at(q);
    wall(f, CREAM, [a, 0], [c, 0], START, SOFFIT, openings.filter((o) => o.at > a && o.at < c).map((o) => ({ ...o, at: o.at - a })));
    for (const s of joints) {
      if (s < a + 0.1 || s > c - 0.1 || taken.some(([s0, s1]) => s > s0 - 0.05 && s < s1 + 0.05)) continue;
      rect(f, LINE, s - 0.01, s + 0.01, START, SOFFIT, 0.01);
    }
  }
  for (const [s0, s1] of pilasters) f.box(CREAM, s0, s1, START, SOFFIT, 0, OUT, { skip: 'back top' });

  // The passage's outer piers, each one with the pilaster beside it
  for (const { edge, inner, outer } of PIERS) {
    const onRight = at(inner) > at(edge); // the pier stands to the right of its wall's end
    f.box(CREAM, ...range(at(outer), at(edge)), START, SOFFIT, 0, OUT, { skip: `back top ${onRight ? 'right' : 'left'}` });
    f.box(CREAM, ...range(at(edge), at(inner)), START, SOFFIT, -side.pierDeep, OUT, { skip: `top ${onRight ? 'left' : 'right'}` });
  }

  for (const z of side.hoods) downspout(f, at(z));
  for (const [text, z0, z1] of side.signs) f.sign(text, [at(z0), OUT], [at(z1), OUT], 3.05, 3.3, '#2B2622', true, 'sans');
  return { f, at };
}

// On the north front only: the white double door's panes, and the plaque
function northDetails({ f, at }) {
  const s = at(-112.75), z = -0.065, p = at(PLAQUE.z), { y, w, h } = PLAQUE;
  rect(f, 'darkFrame', s - 0.01, s + 0.01, 0, 2.08, z);
  for (const x of [s - 0.475, s + 0.475]) rect(f, 'glass', x - 0.2, x + 0.2, 1.2, 1.85, z);
  f.box('bronze', p - w / 2, p + w / 2, y - h / 2, y + h / 2, 0, 0.03, { skip: 'back', bottom: true });
}

// ---------- the other walls ----------
function ends(b) {
  const west = face(b, NW, SW), east = face(b, SE, NE);
  rect(west.f, CREAM, 0, west.length, START, SOFFIT, 0); // behind the narrow gap to Rapp Hall
  redWall(west.f, evenly(8, 0, west.length));
  redWall(east.f, evenly(8, 0, east.length), ORGANIC);
}

function coveredPlaces(b) {
  const P = PASSAGE, put = ({ z, ...o }, at) => ({ ...o, at });
  const south = southX(P.west);
  wall(b, CREAM, [south, P.west], [northX(P.west), P.west], START, SOFFIT, PASSAGE_DOORS.map((x) => put(door(0), x - south)));
  wall(b, CREAM, [northX(P.east), P.east], [southX(P.east), P.east], START, SOFFIT);
  PIERS.forEach(({ edge, inner, x0, x1 }) => b.box(CREAM, x0, x1, START, SOFFIT, ...range(edge, inner), { skip: `top ${inner > edge ? 'back' : 'front'}` }));

  wall(b, CREAM, [southX(SLOT.z0), SLOT.z0], [SLOT.x, SLOT.z0], START, SOFFIT);
  wall(b, CREAM, [SLOT.x, SLOT.z0], [SLOT.x, SLOT.z1], START, SOFFIT, [put(door(0), (SLOT.z1 - SLOT.z0) / 2)]);
  wall(b, CREAM, [SLOT.x, SLOT.z1], [southX(SLOT.z1), SLOT.z1], START, SOFFIT);

  const C = CORNER, foot = southX(C.z0), { f, at } = face(b, [C.x, C.z0], [C.x, C.z1]), s = at(PALE_DOOR.z);
  wall(b, CREAM, [foot, C.z0], [C.x, C.z0], START, SOFFIT, [put(door(0), STORAGE_DOOR - foot)]);
  wall(f, CREAM, [0, 0], [C.z1 - C.z0, 0], START, SOFFIT, [put(door(0, PALE_DOOR.w, 'white'), s)]);
  rect(f, 'glass', s - 0.55, s - 0.2, 1.1, 1.85, -0.065); // the leaf's pane
  rect(f, 'glassLight', s + 0.2, s + 0.7, 0.2, 1.95, -0.065); // the glazing beside it

  for (const ring of COVERED) b.flat(CREAM, ring, SOFFIT, -1);
}

// The band over the ground floor: north, west and south. Both ends run into the Organic Chemistry Wing
function lowerBand(b) {
  const outer = [[NE[0] + OUT, NE[1]], [NW[0] + OUT, NW[1] - OUT], [SW[0] - OUT, SW[1] - OUT], [SE[0] - OUT, SE[1]]];
  const normals = [[1, 0, 0], [0, 0, -1], [-1, 0, 0]];
  normals.forEach((n, i) => {
    const p = WHOLE[i], q = WHOLE[i + 1], op = outer[i], oq = outer[i + 1];
    b.quad(CREAM, [op[0], SOFFIT, op[1]], [oq[0], SOFFIT, oq[1]], [oq[0], PANELS, oq[1]], [op[0], PANELS, op[1]], n);
    for (const [y, up] of [[SOFFIT, -1], [PANELS, 1]]) b.quad(CREAM, [p[0], y, p[1]], [q[0], y, q[1]], [oq[0], y, oq[1]], [op[0], y, op[1]], [0, up, 0]);
  });
}

function roof(b) {
  // The outline moved in by d (out, if negative)
  const ring = (d) => [[NE[0] - d, NE[1] - d], [NW[0] - d, NW[1] + d], [SW[0] + d, SW[1] + d], [SE[0] + d, SE[1] - d]];
  const lift = (points, y) => points.map(([x, z]) => [x, y, z]);
  const outer = ring(-OUT), inner = ring(PARAPET), inward = [[-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]];
  const between = (from, to, y, up) => from.forEach((p, i) => {
    const j = (i + 1) % 4, q = from[j], r = to[j], s = to[i];
    b.quad(CREAM, [p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], [s[0], y, s[1]], [0, up, 0]);
  });
  b.loft(CREAM, lift(outer, EAVE), lift(outer, TOP));
  between(outer, WHOLE, EAVE, -1);
  between(outer, inner, TOP, 1);
  inner.forEach((p, i) => {
    const q = inner[(i + 1) % 4];
    b.quad(CREAM, [p[0], ROOF, p[1]], [q[0], ROOF, q[1]], [q[0], TOP, q[1]], [p[0], TOP, p[1]], inward[i]);
  });
  b.flat('gravel', inner, ROOF);
  b.cylinder('offWhite', DRUM.x, DRUM.z, DRUM.r, ROOF, DRUM.top, { sides: 12, r1: DRUM.r * 0.9 });
  for (const [x0, x1, z0, z1, h] of EQUIPMENT) b.box('steel', x0, x1, ROOF, ROOF + h, z0, z1);
}

// ---------- walking ----------
// The passage's six piers, as [frame, s0, s1, z0, z1], pilaster face included
const pierBoxes = (b, fronts) => PIERS.flatMap(({ edge, inner, x0, x1 }) => [
  [b, x0, x1, ...range(edge, inner)],
  ...fronts.map(({ f, at }, i) => [f, ...range(at(edge), at(inner)), -[PIER_DEEP.north, PIER_DEEP.south][i], OUT]),
]);

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Stabler Hall, ${name}`, from, to, 0, kind);
  const drive = -95.1, slot = (SLOT.z0 + SLOT.z1) / 2, corner = -73.6, court = -140;
  const north = northX(-112.75), south = southX(-112.65);
  return [
    go('drive-through', [-125.5, drive], [court, drive]),
    go('slot', [court, slot], [SLOT.x - 0.5, slot]),
    go('southeast recess', [court, corner], [CORNER.x - 0.5, corner]),
    ...PASSAGE_DOORS.map((x, i) => go(`drive-through door ${i + 1}`, [x, PASSAGE.west + 1.2], [x, PASSAGE.west - 1.2], 'blocked')),
    go('slot door', [SLOT.x - 0.5, slot], [SLOT.x + 1.2, slot], 'blocked'),
    go('pale door', [CORNER.x - 0.5, PALE_DOOR.z], [CORNER.x + 1.2, PALE_DOOR.z], 'blocked'),
    go('storage door', [STORAGE_DOOR, CORNER.z0 + 1.2], [STORAGE_DOOR, CORNER.z0 - 1.2], 'blocked'),
    go('north door', [north + 1.2, -112.75], [north - 1.2, -112.75], 'blocked'),
    go('south door', [south - 1.2, -112.65], [south + 1.2, -112.65], 'blocked'),
  ];
}

export function buildStablerHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const north = front(b, NORTH), south = front(b, SOUTH);
  northDetails(north);
  ends(b);
  coveredPlaces(b);
  lowerBand(b);
  roof(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const covered = COVERED.map(scene), whole = scene(WHOLE);
  const piers = () => pierBoxes(b, [north, south]).map(([f, x0, x1, z0, z1]) => boxSolid(f, x0, x1, z0, z1, -Infinity, SOFFIT));
  return {
    height: TOP,
    // Closed blocks and piers on the ground, one block over everything from the soffits up
    collision: [
      ringSolid(b, WEST_BLOCK, -Infinity, SOFFIT),
      ringSolid(b, EAST_BLOCK, -Infinity, SOFFIT),
      ...piers(),
      ringSolid(b, WHOLE, SOFFIT, TOP),
    ],
    ceilings: covered.map((ring) => ({ ring, height: SOFFIT })),
    // The solid footprint first, so no surveyed tree stands inside it
    roofs: [
      { height: 0.1, ring: scene(WEST_BLOCK) },
      { height: 0.1, ring: scene(EAST_BLOCK) },
      ...piers().map((ring) => ({ height: 0.1, ring })),
      { height: TOP, ring: whole },
      ...covered.map((ring) => ({ height: SOFFIT, ring })),
    ],
    paved: covered, // no grass or trees in the drive-through and the recesses
    passages: passages(b),
    minimap: [whole],
  };
}
