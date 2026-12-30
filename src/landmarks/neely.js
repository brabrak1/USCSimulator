// Jerry & Nancy Neely Petroleum & Chemical Engineering Building (USC code PCE):
// a pale three-story block, six wide windows to a floor between flat piers, with
// a taller brick stair wing at its east end. Built from USC's footprint and
// entrance points, LiDAR roof heights, an aerial and street photographs from
// three directions only: south, west-southwest and southeast (see LANDMARKS.md).
// Measured: the outline, the end slabs, the west recess's plan, the doors'
// places, the roof deck (12.9 m), the wing's top (16.1 m).
// Read from photographs, about 0.4 m in height and 0.5 m along the walls: the
// coping (13.7 to 14.2 m), the three window rows, the wing's glass strip, its
// rails and the entrance below it, the lettering, the louver.
// Guesses:
//   * the whole north side: its windows copy the south's, and the wing's north
//     face mirrors the south's brick, glass strip and door;
//   * the wing's blank east face below about 8 m;
//   * the west wall north of x -198, the recess's height (3 m) and its door's size;
//   * how far piers, coping, the wing's white frame, glass and doors stand out or
//     back; the parapets' thickness and backs; the box on the main roof (edges
//     good to 1 m) and its plain walls; all colors.
// Everything stands at y = 0 and all doors are shut. Left out: two flues and the
// small equipment on the roof, two blue strips across it, and two thin screen walls
// off the northwest corner. The ampersand in the wing's lettering cannot be read
// in the photograph and comes from the building's name.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'parksideBrick', WALL = 'castStone', PALE = 'offWhite', BAR = 'granite', GLASS = 'glassLight', DARK = 'darkFrame', METAL = 'steel', FLAT = 'gravel';
const LETTERS = '#3A3F45', NUMBER = '#ECE9E2';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // walls standing on a roof start this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const MAIN = { x0: -200.93, x1: -184.4, z0: -269.16, z1: -231.92 };
const SLAB = { x0: -201.24, x1: -184.1, west: -268.95, east: -232.12 }; // the end walls: how far they stick out, and their inner faces
const WING = { x0: -195.95, x1: -185.0, z0: MAIN.z1, z1: -226.35 };
const BOX = { x0: WING.x0, x1: -190.0, z0: -238.0, z1: MAIN.z1 }; // on the main roof, against the wing
const RECESS = { x0: -192.73, x1: -190.3, z0: MAIN.z0, z1: -268.24 };

const RECESS_EDGE = [[RECESS.x1, RECESS.z0], [RECESS.x1, RECESS.z1], [RECESS.x0, RECESS.z1], [RECESS.x0, RECESS.z0]];
const SOUTH_EDGE = [ // west to east
  [SLAB.x0, MAIN.z0], [SLAB.x0, SLAB.west], [MAIN.x0, SLAB.west], [MAIN.x0, SLAB.east], [SLAB.x0, SLAB.east], [SLAB.x0, MAIN.z1],
];
const NORTH_EDGE = [ // east to west
  [SLAB.x1, MAIN.z1], [SLAB.x1, SLAB.east], [MAIN.x1, SLAB.east], [MAIN.x1, SLAB.west], [SLAB.x1, SLAB.west], [SLAB.x1, MAIN.z0],
];
const MAIN_PLAN = [...SOUTH_EDGE, ...NORTH_EDGE, ...RECESS_EDGE];
const PLAN = [ // with the wing
  ...SOUTH_EDGE, [WING.x0, WING.z0], [WING.x0, WING.z1], [WING.x1, WING.z1], [WING.x1, WING.z0], ...NORTH_EDGE, ...RECESS_EDGE,
];

// ---------- heights ----------
const DECK = 12.9, COPING = 13.7, TOP = 14.2; // the main block's roof, and its coping's foot and top
const WING_TOP = 16.1, FASCIA = 14.9; // FASCIA: the white band's foot
const RECESS_TOP = 3.0;

// ---------- long walls ----------
// A face looks south (s -1) or north (s 1); depths (d) run from x into the building
const SOUTH = { s: -1, x: MAIN.x0 }, NORTH = { s: 1, x: MAIN.x1 };
const WING_SOUTH = { s: -1, x: WING.x0 }, WING_NORTH = { s: 1, x: WING.x1 };
const BAYS = [-265.88, -259.74, -253.6, -247.47, -241.33, -235.19]; // the windows' middles
const PIERS = [-262.81, -256.67, -250.54, -244.4, -238.26];
const PIER = 0.5, PIER_PROUD = 0.05; // half a pier's width
const WINDOW = { w: 5.0, h: 2.45, d: 0.2, sills: [1.55, 5.65, 9.75], panes: 4 }; // panes: each way
const OVERHANG = 0.4, PARAPET = 0.35; // the coping beyond the long walls, and the parapets' thickness
const INNER = { x0: MAIN.x0 + PARAPET, x1: MAIN.x1 - PARAPET, z0: MAIN.z0 + PARAPET, z1: MAIN.z1 - PARAPET }; // inside them

// ---------- stair wing ----------
const STRIP = { z0: -229.2, z1: -226.65, foot: 4.4, d: 0.1, rails: [6.5, 8.7, 10.6, 12.7] }; // brick west of it, a white upright east
const PROUD = 0.13; // the white frame's
const DOOR = { mid: -227.9, half: 1.1, top: 2.4, d: 0.3 };
const RECESS_DOOR = { mid: -191.36, w: 0.95, h: 2.15, depth: 0.1 };

// ---------- helpers ----------
const at = (f, z, y, d) => [f.x - f.s * d, y, z];

// An upright piece of a face at depth d
const panel = (b, layer, f, z0, z1, y0, y1, d = 0) => b.quad(layer, at(f, z0, y0, d), at(f, z1, y0, d), at(f, z1, y1, d), at(f, z0, y1, d), [f.s, 0, 0]);
// An upright piece running into the building at z, looking east (out 1) or west (-1)
const side = (b, layer, f, z, out, d0, d1, y0, y1) => b.quad(layer, at(f, z, y0, d0), at(f, z, y0, d1), at(f, z, y1, d1), at(f, z, y1, d0), [0, 0, out]);
// A level piece looking down
const under = (b, layer, f, z0, z1, d0, d1, y) => b.quad(layer, at(f, z0, y, d0), at(f, z1, y, d0), at(f, z1, y, d1), at(f, z0, y, d1), [0, -1, 0]);
// Upright pieces looking along z (out 1 east, -1 west) and along x (1 north, -1 south)
const across = (b, layer, z, x0, x1, y0, y1, out) => b.quad(layer, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, out]);
const along = (b, layer, x, z0, z1, y0, y1, out) => b.quad(layer, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [out, 0, 0]);
const top = (b, layer, x0, x1, z0, z1, y) => b.flat(layer, rectangle(x0, x1, z0, z1), y);

// A flat frame round a pane
function frame(b, layer, f, z0, z1, y0, y1, d, width = 0.06) {
  panel(b, layer, f, z0, z0 + width, y0, y1, d);
  panel(b, layer, f, z1 - width, z1, y0, y1, d);
  panel(b, layer, f, z0 + width, z1 - width, y0, y0 + width, d);
  panel(b, layer, f, z0 + width, z1 - width, y1 - width, y1, d);
}

// ---------- the main block ----------
function windowBars(b, f, mid, sill) {
  const { w, h, d, panes } = WINDOW, z0 = mid - w / 2, z1 = mid + w / 2;
  frame(b, BAR, f, z0, z1, sill, sill + h, d - 0.04);
  for (let i = 1; i < panes; i++) { // broad uprights, with thinner level bars just behind them
    const z = z0 + (w * i) / panes, y = sill + (h * i) / panes;
    panel(b, BAR, f, z - 0.05, z + 0.05, sill + 0.06, sill + h - 0.06, d - 0.04);
    panel(b, BAR, f, z0, z1, y - 0.025, y + 0.025, d - 0.025);
  }
}

function longWall(b, f) {
  const from = f.s < 0 ? SLAB.west : SLAB.east, to = f.s < 0 ? SLAB.east : SLAB.west;
  wall(b, WALL, [f.x, from], [f.x, to], GROUND, COPING, WINDOW.sills.flatMap((y) => BAYS.map((mid) => (
    { at: Math.abs(mid - from), y, w: WINDOW.w, h: WINDOW.h, depth: WINDOW.d, fill: GLASS, reveal: WALL }
  ))));
  for (const y of WINDOW.sills) for (const mid of BAYS) windowBars(b, f, mid, y);
  for (const z of PIERS) {
    panel(b, PALE, f, z - PIER, z + PIER, GROUND, COPING, -PIER_PROUD);
    side(b, PALE, f, z - PIER, -1, -PIER_PROUD, 0, GROUND, COPING);
    side(b, PALE, f, z + PIER, 1, -PIER_PROUD, 0, GROUND, COPING);
  }
  // The end slabs' blades: their edges and inner sides
  const blade = Math.abs((f.s < 0 ? SLAB.x0 : SLAB.x1) - f.x);
  panel(b, PALE, f, MAIN.z0, SLAB.west, GROUND, COPING, -blade);
  side(b, PALE, f, SLAB.west, 1, -blade, 0, GROUND, COPING);
  panel(b, PALE, f, SLAB.east, MAIN.z1, GROUND, COPING, -blade);
  side(b, PALE, f, SLAB.east, -1, -blade, 0, GROUND, COPING);
  // The coping: front, underside and the parapet's back
  panel(b, PALE, f, MAIN.z0, MAIN.z1, COPING, TOP, -OVERHANG);
  under(b, PALE, f, MAIN.z0, MAIN.z1, -OVERHANG, 0, COPING);
  along(b, PALE, f.x - f.s * PARAPET, INNER.z0, INNER.z1, DECK - LAP, TOP, -f.s);
}

function endWalls(b) {
  const low = MAIN.x0 - OVERHANG, high = MAIN.x1 + OVERHANG, r = RECESS;
  // East: only what the wing leaves in view
  for (const [slab, coping, edge] of [[SLAB.x0, low, WING.x0], [SLAB.x1, high, WING.x1]]) {
    across(b, PALE, MAIN.z1, slab, edge, GROUND, COPING, 1);
    across(b, PALE, MAIN.z1, coping, edge, COPING, TOP, 1);
  }
  // West: blank, round the recess
  across(b, PALE, MAIN.z0, SLAB.x0, r.x0, GROUND, COPING, -1);
  across(b, PALE, MAIN.z0, r.x0, r.x1, RECESS_TOP, COPING, -1);
  across(b, PALE, MAIN.z0, r.x1, SLAB.x1, GROUND, COPING, -1);
  across(b, PALE, MAIN.z0, low, high, COPING, TOP, -1);
  along(b, PALE, r.x0, r.z0, r.z1, GROUND, RECESS_TOP, 1);
  along(b, PALE, r.x1, r.z0, r.z1, GROUND, RECESS_TOP, -1);
  b.flat(PALE, rectangle(r.x0, r.x1, r.z0, r.z1), RECESS_TOP, -1);
  const { mid, ...door } = RECESS_DOOR;
  wall(b, PALE, [r.x1, r.z1], [r.x0, r.z1], GROUND, RECESS_TOP, [{ ...door, at: r.x1 - mid, y: 0, fill: METAL, reveal: PALE }]);
}

function roof(b) {
  const n = INNER, low = DECK - LAP;
  top(b, FLAT, n.x0, n.x1, n.z0, n.z1, DECK);
  // The coping's top, open where the roof box stands, and the end parapets' backs
  top(b, PALE, MAIN.x0 - OVERHANG, n.x0, MAIN.z0, MAIN.z1, TOP);
  top(b, PALE, n.x1, MAIN.x1 + OVERHANG, MAIN.z0, MAIN.z1, TOP);
  top(b, PALE, n.x0, n.x1, MAIN.z0, n.z0, TOP);
  across(b, PALE, n.z0, n.x0, n.x1, low, TOP, 1);
  for (const [x0, x1] of [[n.x0, BOX.x0], [BOX.x1, n.x1]]) {
    top(b, PALE, x0, x1, n.z1, MAIN.z1, TOP);
    across(b, PALE, n.z1, x0, x1, low, TOP, -1);
  }
  b.box(PALE, BOX.x0, BOX.x1, low, WING_TOP, BOX.z0, BOX.z1, { skip: 'front', topLayer: FLAT });
}

// ---------- the stair wing ----------
function entrance(b, f) {
  const { z0, z1, foot } = STRIP, { mid, half, d } = DOOR, head = DOOR.top + 0.1;
  panel(b, METAL, f, z0, z1, GROUND, head, d); // jambs, leaves and the bar over them
  for (const z of [mid - half, mid, mid + half]) panel(b, DARK, f, z - 0.012, z + 0.012, 0, DOOR.top, d - 0.015);
  panel(b, DARK, f, mid - half + 0.012, mid + half - 0.012, DOOR.top - 0.012, DOOR.top + 0.012, d - 0.015);
  for (const z of [mid - half / 2, mid + half / 2]) { // two panes to a leaf
    panel(b, GLASS, f, z - 0.36, z + 0.36, 0.3, 0.9, d - 0.015);
    panel(b, GLASS, f, z - 0.36, z + 0.36, 1.15, 2.2, d - 0.015);
  }
  for (const z of [mid - 0.1, mid + 0.1]) panel(b, DARK, f, z - 0.015, z + 0.015, 0.9, 1.25, d - 0.03); // handles
  panel(b, GLASS, f, z0, z1, head, foot, d); // the transom
  frame(b, METAL, f, z0, z1, head, foot, d - 0.02);
}

function wingFace(b, f) {
  const { z0, z1, foot, d, rails } = STRIP;
  panel(b, BRICK, f, WING.z0, z0, GROUND, FASCIA);
  side(b, BRICK, f, z0, 1, 0, DOOR.d, GROUND, foot); // the brick's edge beside the entrance, and beside the glass
  side(b, BRICK, f, z0, 1, 0, d, foot, FASCIA);
  entrance(b, f);
  under(b, PALE, f, z0, z1, d, DOOR.d, foot);
  panel(b, GLASS, f, z0, z1, foot, FASCIA, d);
  frame(b, METAL, f, z0, z1, foot, FASCIA, d - 0.03, 0.08);
  for (const y of rails) panel(b, METAL, f, z0 + 0.08, z1 - 0.08, y - 0.05, y + 0.05, d - 0.03);
  // The white frame: an upright at the east corner and the fascia over everything
  panel(b, PALE, f, z1, WING.z1, GROUND, FASCIA, -PROUD);
  side(b, PALE, f, z1, -1, -PROUD, DOOR.d, GROUND, foot);
  side(b, PALE, f, z1, -1, -PROUD, d, foot, FASCIA);
  panel(b, PALE, f, WING.z0, WING.z1, FASCIA, WING_TOP, -PROUD);
  side(b, PALE, f, WING.z0, -1, -PROUD, 0, FASCIA, WING_TOP);
  under(b, PALE, f, WING.z0, z0, -PROUD, 0, FASCIA);
  under(b, PALE, f, z0, z1, -PROUD, d, FASCIA);
}

function wing(b) {
  wingFace(b, WING_SOUTH);
  wingFace(b, WING_NORTH);
  panel(b, DARK, WING_SOUTH, -231.55, -230.85, 14.5, 14.8, -0.015); // the louver
  const x0 = WING.x0 - PROUD, x1 = WING.x1 + PROUD, rim = 0.3, in0 = WING.x0 + rim, in1 = WING.x1 - rim, in2 = WING.z1 - rim;
  across(b, PALE, WING.z1, x0, x1, GROUND, WING_TOP, 1);
  across(b, PALE, WING.z0, BOX.x1, WING.x1, TOP - LAP, WING_TOP, -1); // what shows over the main roof
  top(b, FLAT, in0, in1, WING.z0, in2, WING_TOP);
  top(b, PALE, x0, in0, WING.z0, WING.z1, WING_TOP);
  top(b, PALE, in1, x1, WING.z0, WING.z1, WING_TOP);
  top(b, PALE, in0, in1, in2, WING.z1, WING_TOP);
}

// Lettering, on the south only. Every line is stretched to its given ends, which
// were set so that both lines of a sign have letters of the same shape.
function lettering(b) {
  const line = (text, x, mid, width, y0, y1, color = LETTERS) => b.sign(text, [x, mid - width / 2], [x, mid + width / 2], y0, y1, color, true, 'sans');
  line('PETROLEUM & CHEMICAL', WING.x0, -230.6, 2.2, 3.7, 4.0);
  line('ENGINEERING', WING.x0, -230.6, 1.2, 3.4, 3.7);
  line('THE JERRY W. AND NANCY C. NEELY', MAIN.x0, -265.9, 4.2, 5.05, 5.45);
  line('BUILDING', MAIN.x0, -265.9, 1.11, 4.65, 5.05);
  line('923', WING.x0 + DOOR.d, -227.35, 0.36, 2.6, 2.9, NUMBER); // on the transom
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Neely, ${name}`, from, to, 0, kind);
  return [
    go('alley to Vivian Hall', [-197.0, -224.1], [-184.0, -224.1]),
    go('west recess', [RECESS_DOOR.mid, -270.3], [RECESS_DOOR.mid, -268.7]),
    go('west recess door', [RECESS_DOOR.mid, -268.7], [RECESS_DOOR.mid, -267.2], 'blocked'),
    go('south wing door', [WING.x0 - 1, DOOR.mid], [WING.x0 + 1.4, DOOR.mid], 'blocked'),
    go('north wing door', [WING.x1 + 1, DOOR.mid], [WING.x1 - 1.4, DOOR.mid], 'blocked'),
  ];
}

export function buildNeely({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longWall(b, SOUTH);
  longWall(b, NORTH);
  endWalls(b);
  roof(b);
  wing(b);
  lettering(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const plan = (r) => scene(rectangle(r.x0, r.x1, r.z0, r.z1));
  const outline = scene(PLAN), covered = { height: RECESS_TOP, ring: plan(RECESS) };
  return {
    height: WING_TOP,
    collision: [
      ringSolid(b, MAIN_PLAN, -Infinity, DECK),
      boxSolid(b, WING.x0, WING.x1, WING.z0, WING.z1, -Infinity, WING_TOP),
      boxSolid(b, RECESS.x0, RECESS.x1, RECESS.z0, RECESS.z1, RECESS_TOP, DECK), // over the recess
      // On the roof: the parapets and the box. The coping's overhang starts at its underside.
      boxSolid(b, MAIN.x0, INNER.x0, MAIN.z0, MAIN.z1, DECK, TOP),
      boxSolid(b, INNER.x1, MAIN.x1, MAIN.z0, MAIN.z1, DECK, TOP),
      boxSolid(b, SLAB.x0, SLAB.x1, MAIN.z0, INNER.z0, DECK, TOP),
      boxSolid(b, SLAB.x0, BOX.x0, INNER.z1, MAIN.z1, DECK, TOP),
      boxSolid(b, BOX.x1, SLAB.x1, INNER.z1, MAIN.z1, DECK, TOP),
      boxSolid(b, MAIN.x0 - OVERHANG, MAIN.x0, MAIN.z0, MAIN.z1, COPING, TOP),
      boxSolid(b, MAIN.x1, MAIN.x1 + OVERHANG, MAIN.z0, MAIN.z1, COPING, TOP),
      boxSolid(b, BOX.x0, BOX.x1, BOX.z0, BOX.z1, DECK, WING_TOP),
    ],
    // The whole outline first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: outline }, { height: DECK, ring: scene(MAIN_PLAN) },
      { height: WING_TOP, ring: plan(WING) }, { height: WING_TOP, ring: plan(BOX) },
      covered,
    ],
    ceilings: [covered],
    passages: passages(b),
    minimap: [outline],
  };
}
