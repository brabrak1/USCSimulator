// Davidson Continuing Education Center, home of the USC International Academy
// (USC code DCC): two low tan-pink brick wings with a blank bay at each end,
// tall slot windows and a thin white roof reaching out all round; a raised
// middle; a porch of three round arches on the west, and a row of brick piers
// carrying five more on the east. Built from USC's footprint and entrance
// points, the LiDAR heights and street photographs from five directions (see
// LANDMARKS.md).
// Measured: the outline, the slots' and the doors' places, the wing roofs'
// height (LiDAR, 9.1 to 11.6 m), the raised middle's tops (13.1 and 13.8 m).
// Read from photographs, +/-0.5 m: the roof's 1.5 m overhang, both rows of
// arches, the slots' heights, the lettering's size and place.
// Guesses:
//   * the wing roofs as one plane falling east (LiDAR shows several shallow ones);
//   * the 0.4 m roof edge (by eye); the white eave carried across the west arches;
//   * the raised middle over the west porch, its brick sides and white cap;
//   * the west porch's ceiling height;
//   * the east arcade's five equal bays: one arch and three piers are plain to
//     see. No photograph shows the court behind it from above, so only a narrow
//     roof stands over the piers and the court is open to the sky;
//   * the lower row of lights beside the east doors, and which of them open;
//   * the blank face of the north bay, the dark panel's height in the slots;
//   * the looks of every door but the main west ones.
// The ground is flat at y = 0: the real building stands 1.5 to 2.5 m above the
// street, on steps and planted banks. Every door is shut.
// The brick shaft in the east court is a record of its own (way/406923985).
// Left out: the steps, banks, planters, plaques, and the roof equipment.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, wallSolids, openingPassages, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lettersBrick', PALE = 'offWhite', INNER = 'limestone', BAR = 'darkFrame', ROOFING = 'gravel';
const SLOT_GLASS = 'glassLight', LOW_GLASS = 'glassLight', PLAIN_DOOR = 'bronze';

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const SUNK = 0.1; // walls one can see through start 10 cm down, or a sliver would show under the arches
const EDGE = 0.4; // the roof slab's thickness
const FALL = 0.05; // the wing roofs fall this much per meter toward the east
const topAt = (z) => 10.9 - FALL * (z - 320);
const underAt = (z) => topAt(z) - EDGE;
const WALL_TOP = 8.9; // the slab's underside over the lowest walls (z 352)
const RAISED = { base: 10.2, cap: 12.7, top: 13.1, middle: 13.8 }; // base: just under the slab's top along its east side
const PORCH_CEILING = 8.4;

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
// Every ring runs with the outside on its right, the way wall() wants its ends.
const W = 321.95, E = 352; // the wings' west and east faces
const ARCH_FACE = 322.7, ARCH_BACK = 323.6; // the west arches' wall
const PORCH = { x0: 307.9, x1: 322.5, z0: ARCH_BACK, z1: 325.65 }; // the room behind it, 0.35 m wider each way (as surveyed)
const ARCH_ENDS = { x0: 308.25, x1: 322.1 };
const COURT = { x0: 303.5, x1: 327, z: 342.1 };
const around = (porch) => [
  [342.4, 320.2], [336.85, 320.2], [336.85, W], [ARCH_ENDS.x1, W],
  ...porch,
  [ARCH_ENDS.x0, W], [288.05, W], [288.05, 332.7], [285.15, 332.7], [285.15, 341.2], [288.05, 341.2],
  [288.05, E], [COURT.x0, E], [COURT.x0, COURT.z], [COURT.x1, COURT.z], [COURT.x1, E], [342.4, E],
  [342.4, 341.2], [345.25, 341.2], [345.25, 332.7], [342.4, 332.7],
];
// The solid building, with the porch cut out of it; and the walls the roof rests on, arches included
const BODY = around([[322.1, ARCH_BACK], [PORCH.x1, ARCH_BACK], [PORCH.x1, PORCH.z1], [PORCH.x0, PORCH.z1], [PORCH.x0, ARCH_BACK], [308.25, ARCH_BACK]]);
const FRONTS = around([[322.1, ARCH_FACE], [308.25, ARCH_FACE]]);

// The roof's edge: the walls' outline moved out. All its sides run along x or z.
const OVERHANG = 1.5;
const EAVES = FRONTS.map((p, i) => {
  const before = FRONTS.at(i - 1), after = FRONTS[(i + 1) % FRONTS.length];
  const out = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; };
  const m = out(before, p), n = out(p, after);
  return [p[0] + OVERHANG * (m[0] + n[0]), p[1] + OVERHANG * (m[1] + n[1])];
});

const CENTRE = { x0: 303.5, x1: 327.4, z0: ARCH_FACE, z1: 333.5 };
const MIDDLE = { x0: 309, x1: 325, z0: 325.7, z1: 332.5 };

// ---------- arches ----------
const archOf = (at, w, h) => ({ at, y: 0, w, h, arch: 'round', fill: null, reveal: INNER });
// West: three, 4.8 m apart, listed from the wall's left end as seen from outside
const WEST = { from: [ARCH_ENDS.x1, ARCH_FACE], to: [ARCH_ENDS.x0, ARCH_FACE], thick: ARCH_BACK - ARCH_FACE, arches: [320.0, 315.2, 310.4].map((x) => archOf(ARCH_ENDS.x1 - x, 3.9, 7.9)) };
// East: five equal bays between piers at x 303.5, 308.2, 312.9, 317.6, 322.3 and
// 327 (the end ones half inside the wings)
const EAST_FACE = 351.7, EAST_THICK = 0.9, EAST_PIER = 0.9, BAYS = 5;
const PITCH = (COURT.x1 - COURT.x0) / BAYS;
const EAST = { from: [COURT.x0, EAST_FACE], to: [COURT.x1, EAST_FACE], thick: EAST_THICK, arches: Array.from({ length: BAYS }, (_, i) => archOf(PITCH * (i + 0.5), PITCH - EAST_PIER, 7.0)) };
// The narrow roof over them, between the eaves of the two wings
const STRIP = { x0: COURT.x0 + OVERHANG, x1: COURT.x1 - OVERHANG, z0: EAST_FACE - EAST_THICK - 0.1, z1: EAST_FACE + 0.1 };

// ---------- windows and doors ----------
const STEP = 0.1, RECESS = 0.13, GLASS_BACK = 0.28; // one step in the brick either side of the glass: its width, its depth, the glass's depth
const SILL = 0.8, HEAD = 8.6, PANEL = [3.7, 4.5];
const LOW_HEAD = 2.4, HIGH_SILL = 3.0; // where a door or glazed panel stands under a shorter slot
const DOOR = { w: 0.95, h: 2.2, depth: 0.12 }; // the plain doors in the blank bays
const nineLights = (first) => Array.from({ length: 9 }, (_, i) => first + i * 1.6275);
// One stretch of wall. slots: the glass's middles, as x or z along the wall;
// w: its width; split: every slot is short, over a glazed light; doors: { id, at,
// plain }, in the slot at the same place or, where there is none, in the brick
const face = (from, to, look = {}) => ({ from, to, slots: [], w: 0.86, head: HEAD, doors: [], ...look });
const FACES = [
  // West front, north to south
  face([342.4, 320.2], [336.85, 320.2]),
  face([336.85, 320.2], [336.85, W]),
  face([336.85, W], [322.1, W], { slots: [336.25, 334.6, 333.01, 331.39, 329.76, 328.12], doors: [{ id: 848, at: 334.6, plain: true }] }),
  face([322.1, W], [322.1, ARCH_FACE]),
  face([308.25, ARCH_FACE], [308.25, W]),
  face([308.25, W], [288.05, W], { slots: [302.29, 300.55, 299.0, 297.41, 295.84, 294.3], doors: [{ id: 1712, at: 299.0, plain: true }, { id: 1711, at: 294.3, plain: true }] }),
  // South end
  face([288.05, W], [288.05, 332.7], { slots: [325.55, 327.4, 329.2], w: 1.05 }),
  face([288.05, 332.7], [285.15, 332.7]),
  face([285.15, 332.7], [285.15, 341.2], { doors: [{ id: 536, at: 335.3, plain: true }] }),
  face([285.15, 341.2], [288.05, 341.2]),
  face([288.05, 341.2], [288.05, E], { slots: [344.6, 346.4, 348.3], w: 1.05 }),
  // East front, with its court
  face([288.05, E], [303.5, E], { slots: [294.21, 295.83, 297.45] }),
  face([303.5, E], [303.5, 342.1], { slots: [349.12, 347.47, 345.84, 344.23] }),
  face([303.5, 342.1], [327, 342.1], { slots: nineLights(308.67), split: true, doors: [{ id: 1706, at: 310.3 }, { id: 1705, at: 320.07 }] }),
  face([327, 342.1], [327, E], { slots: [344.3, 345.85, 347.48, 349.14] }),
  face([327, E], [342.4, E], { slots: [333.0, 334.63, 336.24] }),
  // North end
  face([342.4, E], [342.4, 341.2], { slots: [348.3, 346.4, 344.6], w: 1.05 }),
  face([342.4, 341.2], [345.25, 341.2]),
  face([345.25, 341.2], [345.25, 332.7], { doors: [{ id: 1710, at: 337.0, plain: true }] }),
  face([345.25, 332.7], [342.4, 332.7], { doors: [{ id: 1707, at: 343.0, plain: true }] }),
  face([342.4, 332.7], [342.4, 320.2], { slots: [329.2, 327.4, 325.55], w: 1.05 }),
  // Inside the west porch
  face([322.1, ARCH_BACK], [PORCH.x1, ARCH_BACK], { top: PORCH_CEILING }),
  face([PORCH.x1, ARCH_BACK], [PORCH.x1, PORCH.z1], { top: PORCH_CEILING }),
  face([PORCH.x1, PORCH.z1], [PORCH.x0, PORCH.z1], { top: PORCH_CEILING, slots: nineLights(308.66), split: true, head: 7.9, doors: [{ id: 134, at: 316.8 }, { id: 1708, at: 315.18 }, { id: 1709, at: 313.55 }] }),
  face([PORCH.x0, PORCH.z1], [PORCH.x0, ARCH_BACK], { top: PORCH_CEILING }),
  face([PORCH.x0, ARCH_BACK], [308.25, ARCH_BACK], { top: PORCH_CEILING }),
];

// ---------- helpers ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// A wall's own coordinates: s along it from `from` (left, seen from outside), y up, o out from its face
function facing(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const spot = (s, o = 0) => [from[0] + dx * s - dz * o, from[1] + dz * s + dx * o];
  return { length, n: [-dz, 0, dx], along: [dx, 0, dz], spot, at: (s, y, o = 0) => { const [x, z] = spot(s, o); return [x, y, z]; } };
}
const rect = (b, layer, f, s0, s1, y0, y1, o) => b.quad(layer, f.at(s0, y0, o), f.at(s1, y0, o), f.at(s1, y1, o), f.at(s0, y1, o), f.n);

// A surface lying in the roof's plane: heightAt gives its height at z
function sloping(b, layer, ring, holes, heightAt, up) {
  const flat = (points) => points.map(([x, z]) => new THREE.Vector2(x, z));
  const all = [ring, ...holes].flat(), p = (i) => [all[i][0], heightAt(all[i][1]), all[i][1]];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat(ring), holes.map(flat))) b.tri(layer, p(i), p(j), p(k), [0, up, up * FALL]);
}

// A slab in that plane. over: the ring of the walls under it, left out of its underside
function slab(b, ring, over = []) {
  sloping(b, ROOFING, ring, [], topAt, 1);
  sloping(b, PALE, ring, over, underAt, -1);
  const at = (height) => ring.map(([x, z]) => [x, height(z), z]);
  b.loft(PALE, at(underAt), at(topAt));
}

// ---------- walls ----------
// The lights of one face, in its own coordinates: { at, w, y, top, fill, panel, door }
function lightsOf({ from, to, slots, w, split, head, doors }) {
  const axis = from[0] === to[0] ? 1 : 0, along = (v) => Math.abs(v - from[axis]);
  const near = (v) => doors.find((d) => Math.abs(d.at - v) < 0.2);
  return slots.flatMap((v) => {
    const door = near(v), at = along(door ? door.at : v);
    if (!split && !door) return [{ at, w, y: SILL, top: head, fill: SLOT_GLASS, panel: true }];
    return [
      { at, w, y: 0, top: LOW_HEAD, fill: door?.plain ? PLAIN_DOOR : LOW_GLASS, door },
      { at, w, y: HIGH_SILL, top: head, fill: SLOT_GLASS },
    ];
  });
}

// What stands inside a light's opening: the brick's step, the glass, its dark frame
function light(b, f, { at, w, y, top, fill, panel, door }) {
  const s0 = at - w / 2, s1 = at + w / 2, back = -GLASS_BACK, bar = 0.05;
  const [dx, , dz] = f.along;
  rect(b, BRICK, f, s0 - STEP, s0, y, top, -RECESS);
  rect(b, BRICK, f, s1, s1 + STEP, y, top, -RECESS);
  for (const [s, n] of [[s0, 1], [s1, -1]]) b.quad(BRICK, f.at(s, y, -RECESS), f.at(s, y, back), f.at(s, top, back), f.at(s, top, -RECESS), [dx * n, 0, dz * n]);
  const level = (h, up) => b.quad(BRICK, f.at(s0, h, -RECESS), f.at(s1, h, -RECESS), f.at(s1, h, back), f.at(s0, h, back), [0, up, 0]);
  level(top, -1);
  if (y > 0) level(y, 1);
  rect(b, fill, f, s0, s1, y, top, back);
  const side = door ? 0.08 : bar, o = back + 0.03;
  rect(b, BAR, f, s0, s0 + side, y, top, o);
  rect(b, BAR, f, s1 - side, s1, y, top, o);
  rect(b, BAR, f, s0 + side, s1 - side, top - side, top, o);
  rect(b, BAR, f, s0 + side, s1 - side, y, y + (door && !door.plain ? 0.22 : side), o);
  if (door && !door.plain) rect(b, BAR, f, s0 + side, s1 - side, 1.0, 1.08, o);
  if (panel) rect(b, BAR, f, s0 + side, s1 - side, ...PANEL, o);
}

const DOORS = []; // { id, inside, outside }: filled in here, for the passages
const WALLS = FACES.map((e) => {
  const f = facing(e.from, e.to), lights = lightsOf(e), axis = e.from[0] === e.to[0] ? 1 : 0;
  const doors = e.doors.map((d) => ({ ...d, s: Math.abs(d.at - e.from[axis]) }));
  for (const { id, s } of doors) DOORS.push({ id, outside: f.spot(s, 1.0), inside: f.spot(s, -0.8) });
  return { ...e, f, lights, inBrick: doors.filter((d) => !lights.some((l) => l.door?.id === d.id)) };
});

function walls(b) {
  for (const { from, to, f, lights, inBrick, top } of WALLS) {
    const ends = [underAt(from[1]), underAt(to[1])], flat = top ?? Math.min(...ends);
    wall(b, BRICK, from, to, GROUND, flat, [
      ...lights.map((l) => ({ at: l.at, y: l.y, w: l.w + 2 * STEP, h: l.top - l.y, depth: RECESS, fill: null, reveal: BRICK })),
      ...inBrick.map((d) => ({ at: d.s, y: 0, w: DOOR.w, h: DOOR.h, depth: DOOR.depth, fill: PLAIN_DOOR, reveal: BAR })),
    ]);
    // Walls that run with the slope have a long thin triangle over them, up to the slab
    if (top === undefined && Math.abs(ends[0] - ends[1]) > 1e-4) {
      const p = (s, y) => [...f.at(s, y), s, y], high = ends[0] > ends[1] ? 0 : 1;
      b.tri(BRICK, p(0, flat), p(f.length, flat), p(high * f.length, ends[high]), f.n);
    }
    for (const l of lights) light(b, f, l);
    for (const { s } of inBrick) { // a dark frame, 3 cm proud of the door
      const s0 = s - DOOR.w / 2, s1 = s + DOOR.w / 2, o = 0.03 - DOOR.depth;
      rect(b, BAR, f, s0, s0 + 0.07, 0, DOOR.h, o);
      rect(b, BAR, f, s1 - 0.07, s1, 0, DOOR.h, o);
      rect(b, BAR, f, s0 + 0.07, s1 - 0.07, DOOR.h - 0.07, DOOR.h, o);
    }
  }
  // The name, just south of the arches (y: the whole line's height, capitals about half of it)
  b.sign('USC International Academy', [307.85, W], [304.65, W], 3.9, 4.4, '#0E0C0B', true);
  b.sign('at Davidson Continuing Education Center', [307.85, W], [302.95, W], 3.4, 3.9, '#0E0C0B', true);
}

// A wall of open arches, front and back. Each side draws half the depth of the openings.
function arcade(b, { from, to, thick, arches }, frontTop, backTop) {
  const f = facing(from, to), sunk = arches.map((o) => ({ ...o, y: -SUNK, h: o.h + SUNK, depth: thick / 2 }));
  wall(b, BRICK, from, to, -SUNK, frontTop, sunk);
  wall(b, BRICK, f.spot(f.length, -thick), f.spot(0, -thick), -SUNK, backTop, sunk.map((o) => ({ ...o, at: f.length - o.at })));
}

// ---------- roofs ----------
function roofs(b) {
  slab(b, EAVES, [FRONTS]);
  slab(b, plan(STRIP));
  b.flat(PALE, plan(PORCH), PORCH_CEILING, -1);
  // The raised middle. Its west side goes on up from the arches' wall.
  const c = CENTRE, m = MIDDLE, lip = 0.1;
  b.box(BRICK, c.x0, c.x1, RAISED.base, RAISED.cap, c.z0, c.z1, { skip: 'top' });
  b.box(PALE, c.x0 - lip, c.x1 + lip, RAISED.cap, RAISED.top, c.z0 - lip, c.z1 + lip, { bottom: true, topLayer: ROOFING });
  b.box(PALE, m.x0, m.x1, RAISED.top, RAISED.middle, m.z0, m.z1, { topLayer: ROOFING });
}

// ---------- walking ----------
const FLOORS = [{ ...ARCH_ENDS, z0: ARCH_FACE, z1: ARCH_BACK }, PORCH, { x0: COURT.x0, x1: COURT.x1, z0: EAST_FACE - EAST_THICK, z1: EAST_FACE }];

const area = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
// The building above the arches and the porch, for the solids and roof heights that follow the slope
const BLOCKS = [
  area(336.85, 342.4, 320.2, W), area(288.05, 308.25, W, 332.7), area(322.1, 342.4, W, 332.7), area(308.25, 322.1, ARCH_FACE, 332.7),
  area(285.15, 345.25, 332.7, 341.2), area(288.05, 342.4, 341.2, 342.1), area(288.05, 303.5, 342.1, E), area(327, 342.4, 342.1, E),
];
// The ground under the eaves, round the outside of the walls
const UNDER_EAVES = [
  // west
  area(335.35, 343.9, 318.7, 320.2), area(335.35, 336.85, 320.2, 320.45), area(322.1, 336.85, 320.45, W), area(286.55, 308.25, 320.45, W),
  area(320.6, 322.1, 320.45, 321.2), area(308.25, 309.75, 320.45, 321.2), area(308.25, 322.1, 321.2, ARCH_FACE),
  // north, round its bay
  area(342.4, 343.9, 320.2, 331.2), area(342.4, 346.75, 331.2, 332.7), area(345.25, 346.75, 332.7, 341.2), area(342.4, 346.75, 341.2, 342.7), area(342.4, 343.9, 342.7, 353.5),
  // south, round its bay
  area(286.55, 288.05, W, 331.2), area(283.65, 288.05, 331.2, 332.7), area(283.65, 285.15, 332.7, 341.2), area(283.65, 288.05, 341.2, 342.7), area(286.55, 288.05, 342.7, 353.5),
  // east, and round the court
  area(288.05, 305, E, 353.5), area(325.5, 342.4, E, 353.5), area(303.5, 327, 342.1, 343.6), area(303.5, 305, 343.6, E), area(325.5, 327, 343.6, E),
];
// Cut along the slope, so level pieces can follow it to within 0.25 m
const steps = (r) => {
  const n = Math.ceil((r.z1 - r.z0) / 5), z = (i) => r.z0 + ((r.z1 - r.z0) * i) / n;
  return Array.from({ length: n }, (_, i) => ({ ...r, z0: z(i), z1: z(i + 1) }));
};
const BLOCK_STEPS = BLOCKS.flatMap(steps), OPEN_STEPS = [...UNDER_EAVES, STRIP].flatMap(steps);

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Davidson Center, ${name}`, from, to, 0, kind);
  const arches = (name, { from, to, arches: list, thick }) => openingPassages(b, from, to, list, thick, { name: `Davidson Center, ${name} arch`, reach: 1.2, inner: 1.0 })
    .filter((p) => p.kind === 'open');
  const piers = (name, { from, to, arches: list, thick }) => {
    const f = facing(from, to);
    return list.slice(1).map((o, i) => {
      const s = (o.at + list[i].at) / 2;
      return { ...go(`${name} pier ${i + 1}`, f.spot(s, 1.2), f.spot(s, -thick - 1.0), 'pier'), c: b.toScene(...f.spot(s, -thick / 2)) };
    });
  };
  return [
    ...arches('west', WEST), ...arches('east', EAST), ...piers('west', WEST), ...piers('east', EAST),
    go('west porch, end to end', [308.6, 324.7], [321.8, 324.7]),
    go('east court, behind the piers', [304.6, 349.4], [325.9, 349.4]),
    go('east court, along the doors', [304.6, 343.4], [325.9, 343.4]), // west of the brick shaft (z 345 to 347.7)
    go('east court, to the south door', [310.55, 349.6], [310.3, 342.9]),
    go('east court, to the north door', [317.6, 349.4], [319.6, 343.2]),
    ...DOORS.map(({ id, outside, inside }) => go(`door ${id}`, outside, inside, 'blocked')),
  ];
}

export function buildDavidson({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  walls(b);
  arcade(b, WEST, RAISED.base, PORCH_CEILING);
  arcade(b, EAST, underAt(EAST_FACE), underAt(EAST_FACE - EAST_THICK));
  roofs(b);
  for (const r of FLOORS) b.flat('paving', plan(r), 0.03);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  const at = (height, r) => ({ height, ring: scene(plan(r)) });
  const overhead = [at(PORCH_CEILING, PORCH), ...OPEN_STEPS.map((r) => at(underAt(r.z1), r))];
  return {
    height: RAISED.middle, // the wings' roofs are 9.2 to 11 m
    collision: [
      ringSolid(b, BODY, -Infinity, WALL_TOP),
      ...wallSolids(b, WEST.from, WEST.to, 0, WALL_TOP, WEST.arches, WEST.thick),
      ...wallSolids(b, EAST.from, EAST.to, 0, WALL_TOP, EAST.arches, EAST.thick),
      // Overhead: the rest of the walls up to the roof, the porch's ceiling, the eaves and the raised middle
      ...BLOCK_STEPS.map((r) => box(r, WALL_TOP, topAt(r.z0))),
      box(PORCH, PORCH_CEILING, WALL_TOP),
      ...OPEN_STEPS.map((r) => box(r, underAt(r.z1), topAt(r.z0))),
      box(CENTRE, RAISED.base, RAISED.top),
      box(MIDDLE, RAISED.top, RAISED.middle),
    ],
    // The solid part first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: scene(BODY) },
      ...BLOCK_STEPS.map((r) => at(topAt(r.z0), r)), at(RAISED.top, CENTRE), at(RAISED.middle, MIDDLE),
      ...overhead,
    ],
    ceilings: overhead,
    paved: FLOORS.map((r) => scene(plan(r))), // not the court: photographs show trees in it
    passages: passages(b),
    minimap: [scene(FRONTS), scene(plan(FLOORS[2]))],
  };
}
