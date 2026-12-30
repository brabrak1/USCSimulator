// The precast concrete panel wall shared by the Ahmanson Center's two blocks
// (ahmanson.js) and Stauffer Hall of Science: a grid of ribs one bay wide and
// one storey high, in which plain recessed panels alternate with small windows
// under bulging concrete hoods, like a checkerboard.
//
//   precastFace(b, from, to, options)
//     Draws one wall, ground to coping. from, to: [x, z] in the Builder's
//     meters, the wall's two OUTER CORNERS at the outer face of the ribs, left
//     to right as seen from outside (as wall() in kit-walls.js takes them).
//     Rows count from 1 at the bottom, bays from 1 at the left.
//   options (all may be left out; the defaults are Ahmanson's):
//     bays 11, module 1.523   number of bays and their width
//     clear 1.27              opening between two ribs (rib = module - clear)
//     start                   distance from `from` to the first bay's left edge;
//                             default: bays centered on the wall. What is left
//                             over at each end is a plain corner pier
//     rows [0.8, 4.8, ...]    height of each row's base, bottom row first
//     rowHeight 4.0           base of a row to the base of the next
//     plinth rows[0]          top of the plain plinth, where the panels begin
//     coping                  bottom of the plain top band; default: the last
//                             row's base + rowHeight
//     top 21.2                top of that band
//     ground -0.02            bottom of the corner piers and plinth; equal to
//                             rows[0] and plinth for panels hanging in the air
//     setback 0.25            how far the corner piers and the plinth stand
//                             behind the ribs, which makes each corner a notch;
//                             0 = flush with the ribs, and no notch
//     windows (row, bay) => true for a hooded window, false for a plain panel;
//                             default: odd bays in odd rows, even bays in even
//     doors [{ row, bay, foot }]  a plain recess with a shut door in place of
//                             that cell. foot: height of its floor, default the
//                             row's base; 0 (bottom row only) cuts the door
//                             down through the plinth to the ground
//     cell { ... }            sizes within a cell, see CELL
//     layers { ... }          PALETTE colors, see LAYERS
//   Left to the caller: the roof (precastRoof), collision (one closed solid on
//   the outer corners is enough: the lowest hood hangs 2.9 m up).
//   Neighboring walls that meet at a square corner close each other's notch, so
//   draw all four with the same setback and heights.
//   About 74 triangles per window and 12 per plain panel.
//
//   precastRoof(b, { x0, x1, z0, z1 }, { roof, top, thickness, layer, floor })
//     The flat roof of a rectangular block, with the top and back of the parapet.
//
// Measured on Ahmanson: module, ribs and setback from the survey outline. Read
// from photographs, to about 0.15 m: heights and panel depth. By eye: the
// hoods' bulge and crease, the round corners, the slots' and aprons' depth.
// Guess: the doors.
import { Builder } from './kit.js';

const GROUND = -0.02; // walls start 2 cm down

const LAYERS = {
  rib: 'limestone', // ribs, hoods, sides of the recesses, coping, piers
  plinth: 'limestone',
  panel: 'castStone', // the flat backs
  joint: 'paleGranite', // thin lines between the panels
  glass: 'glass', frame: 'darkFrame', door: 'door',
};

// Heights are above the row's base, depths behind the outer face of the ribs
const CELL = {
  ledge: 0.1, // top of the level rib at the row's base
  sill: 1.25, head: 2.1, // the glass, bottom and top
  hoodTop: 3.3, // the hood runs from `head` to here, the open slot from here up
  lintel: 0.12, // the level rib under the next row's base
  back: 1.0, // width of the panel or glass at the back (its sides splay)
  depth: 0.5, apron: 0.45, slot: 0.35, // the back, the panel under the glass, the slot
  round: 0.3, slotRound: 0.18, // corner radii: over the window, and at the bottom of the slot
  proud: 0.12, bulge: 0.2, crease: 0.02, // how far the hood stands out, how far in from its sides, its middle crease
  surround: 0.05, // the dark frame round the glass
  doorWidth: 1.0, doorHeight: 2.15, doorDepth: 0.25,
};
const JOINT = 0.02; // width

const checkerboard = (row, bay) => (row + bay) % 2 === 0;

export function precastFace(b, from, to, options = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const { bays = 11, module = 1.523, clear = 1.27, rows = [0.8, 4.8, 8.8, 12.8, 16.8], rowHeight = 4, setback = 0.25, top = 21.2, ground = GROUND, windows = checkerboard } = options;
  const { start = (length - bays * module) / 2, plinth = rows[0], coping = rows.at(-1) + rowHeight } = options;
  const cell = { ...CELL, ...options.cell }, layers = { ...LAYERS, ...options.layers };
  const end = start + bays * module, half = clear / 2, rib = (module - clear) / 2;
  const doors = (options.doors ?? []).map((d) => ({ ...d, foot: d.foot ?? rows[d.row - 1] }));
  const doorAt = (row, bay) => doors.find((d) => d.row === row && d.bay === bay);
  const middle = (bay) => start + (bay - 0.5) * module;

  // The wall's own axes: x along it, z out of it, z = 0 at the outer face of the ribs
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const rect = (layer, x0, x1, y0, y1, z = 0) => {
    if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4) f.quad(layer, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1]);
  };
  const level = (x0, x1, z0, z1, y, up) => {
    if (x1 - x0 > 1e-4 && z1 - z0 > 1e-4) f.quad(layers.rib, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, up, 0]);
  };
  // The stretches of the panel field left between some of the doors
  const between = (cuts) => {
    const edges = cuts.map((d) => [middle(d.bay) - half, middle(d.bay) + half]).sort((p, q) => p[0] - q[0]);
    return [...edges, [end, end]].map(([stop], i) => [i ? edges[i - 1][1] : start, stop]);
  };

  // Corner piers, plinth, and the ledge where the panels overhang it
  const low = doors.filter((d) => d.foot < plinth);
  rect(layers.rib, setback, start, ground, coping, -setback);
  rect(layers.rib, end, length - setback, ground, coping, -setback);
  for (const [x0, x1] of between(low)) {
    rect(layers.plinth, x0, x1, ground, plinth, -setback);
    level(x0, x1, -setback, 0, plinth, -1);
  }
  for (const d of low) rect(layers.plinth, middle(d.bay) - half, middle(d.bay) + half, GROUND, d.foot, -setback);
  if (setback > 0) {
    // The ends of the panel field, facing the corner notches
    f.quad(layers.rib, [start, plinth, -setback], [start, plinth, 0], [start, coping, 0], [start, coping, -setback], [-1, 0, 0]);
    f.quad(layers.rib, [end, plinth, -setback], [end, plinth, 0], [end, coping, 0], [end, coping, -setback], [1, 0, 0]);
    // Under the coping. The corner square itself belongs to the wall on its right
    level(0, start, -setback, 0, coping, -1);
    level(end, length - setback, -setback, 0, coping, -1);
  }
  rect(layers.rib, 0, length, coping, top);

  // Ribs, with a joint down the middle of each and along each row line
  for (let i = 0; i <= bays; i++) {
    const x = start + i * module;
    rect(layers.rib, i ? x - rib : x, i < bays ? x + rib : x, plinth, coping);
    if (i && i < bays) rect(layers.joint, x - JOINT / 2, x + JOINT / 2, plinth, coping, 0.015);
  }
  for (let line = 0; line <= rows.length; line++) {
    const y0 = line ? rows[line - 1] + rowHeight - cell.lintel : plinth;
    for (let bay = 1; bay <= bays; bay++) {
      const door = doorAt(line + 1, bay);
      const y1 = line === rows.length ? coping : door ? door.foot : rows[line] + cell.ledge;
      rect(layers.rib, middle(bay) - half, middle(bay) + half, y0, y1);
    }
    if (!line) continue;
    const y = line < rows.length ? rows[line] : coping;
    for (const [x0, x1] of between(doors.filter((d) => d.row === line + 1))) rect(layers.joint, x0, x1, y - JOINT / 2, y + JOINT / 2, 0.01);
  }

  // The cells
  const kit = { f, rect, cell, layers, half, plinth, setback };
  rows.forEach((base, r) => {
    for (let bay = 1; bay <= bays; bay++) {
      const door = doorAt(r + 1, bay), ceiling = base + rowHeight - cell.lintel;
      if (door) doorCell(kit, middle(bay), door.foot, ceiling);
      else if (windows(r + 1, bay)) windowCell(kit, middle(bay), base, ceiling);
      else blankCell(kit, middle(bay), base, ceiling);
    }
  });
}

// A recess `depth` deep between two heights: its two sides, from the full
// opening at the front to `back` (half a width) behind
function sides({ f, layers, half }, x, y0, y1, depth, back = half) {
  for (const s of [-1, 1]) {
    f.quad(layers.rib, [x + s * half, y0, 0], [x + s * back, y0, -depth], [x + s * back, y1, -depth], [x + s * half, y1, 0], [-s, 0, 0]);
  }
}

// Its floor (up = 1) or its ceiling (up = -1)
function shelf({ f, layers, half }, x, y, depth, up, back = half) {
  f.quad(layers.rib, [x - half, y, 0], [x + half, y, 0], [x + back, y, -depth], [x - back, y, -depth], [0, up, 0]);
}

function blankCell(kit, x, base, ceiling) {
  const { rect, cell, layers } = kit, floor = base + cell.ledge, back = cell.back / 2;
  rect(layers.panel, x - back, x + back, floor, ceiling, -cell.depth);
  sides(kit, x, floor, ceiling, cell.depth, back);
  shelf(kit, x, floor, cell.depth, 1, back);
  shelf(kit, x, ceiling, cell.depth, -1, back);
}

function windowCell(kit, x, base, ceiling) {
  const { f, rect, cell, layers, half } = kit, back = cell.back / 2, splay = back / half;
  const floor = base + cell.ledge, sill = base + cell.sill, head = base + cell.head, hoodTop = base + cell.hoodTop;

  // Under the hood: apron, its level top as a sill, and the glass in its frame
  const apron = half + ((back - half) * cell.apron) / cell.depth; // where the splayed sides are at that depth
  rect(layers.panel, x - apron, x + apron, floor, sill, -cell.apron);
  f.quad(layers.rib, [x - apron, sill, -cell.apron], [x + apron, sill, -cell.apron], [x + back, sill, -cell.depth], [x - back, sill, -cell.depth], [0, 1, 0]);
  rect(layers.frame, x - back, x + back, sill, head, -cell.depth);
  rect(layers.glass, x - back + cell.surround, x + back - cell.surround, sill + cell.surround, head - cell.surround, -cell.depth + 0.02);
  sides(kit, x, floor, head - cell.round, cell.depth, back);
  shelf(kit, x, floor, cell.apron, 1, apron);

  // The hood, in upright strips from its left side to its right. `low` follows
  // the round corners over the window, `high` those at the bottom of the slot
  const edge = [90, 60, 30, 0].map((degrees) => {
    const a = (degrees * Math.PI) / 180, d = cell.round * (1 - Math.sin(a)); // d: in from the side
    const u = Math.max(0, 1 - d / cell.bulge), v = Math.max(0, cell.slotRound - d);
    return {
      d, out: cell.proud * Math.sqrt(1 - u * u),
      low: head - cell.round * (1 - Math.cos(a)),
      high: hoodTop + cell.slotRound - Math.sqrt(cell.slotRound ** 2 - v * v),
    };
  });
  const crest = { s: 0, out: cell.proud - cell.crease, low: head, high: hoodTop };
  const strips = [...edge.map((p) => ({ ...p, s: p.d - half })), crest, ...[...edge].reverse().map((p) => ({ ...p, s: half - p.d }))];
  for (let i = 1; i < strips.length; i++) {
    const p = strips[i - 1], q = strips[i], inward = -(p.s + q.s) / 2;
    f.quad(layers.rib, [x + p.s, p.low, p.out], [x + q.s, q.low, q.out], [x + q.s, q.high, q.out], [x + p.s, p.high, p.out], [0, 0, 1]);
    f.quad(layers.rib, [x + p.s, p.low, p.out], [x + q.s, q.low, q.out], [x + q.s * splay, q.low, -cell.depth], [x + p.s * splay, p.low, -cell.depth], [inward, -1, 0]);
    f.quad(layers.rib, [x + p.s, p.high, p.out], [x + q.s, q.high, q.out], [x + q.s, q.high, -cell.slot], [x + p.s, p.high, -cell.slot], [inward, 1, 0]);
  }
  rect(layers.joint, x - JOINT / 2, x + JOINT / 2, head, hoodTop, crest.out + 0.01);

  // The slot above it, closed at the back
  rect(layers.panel, x - half, x + half, hoodTop, ceiling, -cell.slot);
  sides(kit, x, hoodTop + cell.slotRound, ceiling, cell.slot);
  shelf(kit, x, ceiling, cell.slot, -1);
}

function doorCell(kit, x, foot, ceiling) {
  const { f, rect, cell, layers, half, plinth, setback } = kit, wide = cell.doorWidth / 2;
  const depth = Math.max(cell.doorDepth, setback), floor = foot > 0 ? foot : GROUND, top = foot + cell.doorHeight;
  rect(layers.panel, x - half, x + half, floor, ceiling, -depth);
  rect(layers.frame, x - wide - cell.surround, x + wide + cell.surround, floor, top + cell.surround, -depth + 0.015);
  rect(layers.door, x - wide, x + wide, floor, top, -depth + 0.03);
  sides(kit, x, Math.max(floor, plinth), ceiling, depth);
  shelf(kit, x, ceiling, depth, -1);
  if (foot > 0) shelf(kit, x, foot, depth, 1);
  // Cut through the plinth: only as deep as the recess goes behind it
  if (floor < plinth && depth - setback > 1e-4) for (const s of [-1, 1]) {
    f.quad(layers.plinth, [x + s * half, floor, -setback], [x + s * half, floor, -depth], [x + s * half, plinth, -depth], [x + s * half, plinth, -setback], [-s, 0, 0]);
  }
}

// roof: height of the flat roof; top: of the parapet, as given to precastFace
export function precastRoof(b, { x0, x1, z0, z1 }, { roof = 20.7, top = 21.2, thickness = 0.3, layer = LAYERS.rib, floor = 'gravel' } = {}) {
  const ring = (d) => [[x0 + d, z0 + d], [x0 + d, z1 - d], [x1 - d, z1 - d], [x1 - d, z0 + d]];
  const outer = ring(0), inner = ring(thickness);
  outer.forEach((p, i) => {
    const j = (i + 1) % 4, q = outer[j], ip = inner[i], iq = inner[j];
    b.quad(layer, [p[0], top, p[1]], [q[0], top, q[1]], [iq[0], top, iq[1]], [ip[0], top, ip[1]], [0, 1, 0]);
    b.quad(layer, [ip[0], roof, ip[1]], [iq[0], roof, iq[1]], [iq[0], top, iq[1]], [ip[0], top, ip[1]], [q[1] - p[1], 0, p[0] - q[0]]);
  });
  b.flat(floor, inner, roof);
}
