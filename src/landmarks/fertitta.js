// Jill and Frank Fertitta Hall (USC code JFF), at Figueroa Street and
// Exposition Boulevard. Built from the two photographs in "Additional Source
// Imagery/JFF images" (see LANDMARKS.md), USC's footprint, and LiDAR heights.
//   * The main hall: brick, under a steep pale tile roof (eaves 19.3 m,
//     ridge 29.5 m). Its street side is a row of tall pointed windows
//     between buttresses; the footprint marks the ten buttresses.
//   * The north gable end: a pale stone frontispiece with a deep pointed
//     doorway, the building's name, and a bay window above.
//   * A square corner tower with a spire (survey: about 40 m).
//   * A lower wing running diagonally south-west from the tower along the
//     street corner (eaves 11.2 m, ridge 17.8 m), with five pointed windows.
//   * A lower flat-roofed block on the west side (15.6 m).
// The west and south walls are in neither photograph: they get plain rows
// of windows. Roof dormers are simplified to small gables.
import { Builder, rectangle, circle } from './kit.js';
import { wall, banded, row } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { wallSolids, boxSolid, openingPassages } from './kit-solids.js';

const HALL = { x0: -73.5, x1: -29.4, z0: 329.3, z1: 353.7 };
const EAVE = 19.3, RIDGE = 29.5;
const ROOF_Z0 = 333.3; // the steep roof starts here; a flat strip lies west of it
const LOW = { x0: -53.5, x1: -29.4, z0: 323.6, top: 15.6 };
const TOWER = { x0: -80.4, x1: -72.2, z0: 340.3, z1: 348.5, shaft: 31, top: 41 };
const DOOR = 343.7; // middle of the north doorway (the notch in the footprint)
const BAY = 4.36; // spacing of the buttresses
const MARKS = Array.from({ length: 10 }, (_, k) => -32.6 - BAY * k); // where the footprint marks them
// The diagonal wing has its own axes: x along it (toward the tower), z out toward the street corner
const WING = { center: [-84, 324], turn: -0.8727, x0: -14.8, x1: 17, half: 8, eave: 11.2, ridge: 17.8 };

// The stone frontispiece on the north gable end, and its deep pointed doorway (the door is 0.8 m in)
const FRONT = { x: HALL.x1 + 1.2, z0: DOOR - 4.5, z1: DOOR + 4.5, top: 19.4, door: 0.8 };
const frontDoorway = () => ({ at: 4.5, y: 0, w: 5.2, h: 7.6, arch: 'pointed', depth: 1.0, fill: null, reveal: 'castStone' });
const BUTTRESS = { half: 0.45, out: 0.7, top: 18.9 }; // up to just under the roof's overhanging edge (18.95)

const zones = (top) => [[0, 1.3, 'stone'], [1.3, top - 0.5, 'brick'], [top - 0.5, top, 'stone']];
const lancet = (at, y, w, h) => ({ at, y, w, h, arch: 'pointed', depth: 0.35, reveal: 'castStone', bars: { across: 2, up: Math.max(1, Math.round(h / 2.5)) }, barLayer: 'frame' });
const plainRows = (length, top) => {
  const n = Math.max(1, Math.floor(length / 4)), floors = Math.floor((top - 2) / 4.2);
  return Array.from({ length: floors }, (_, f) => row(n, 0.8, length - 0.8, { y: 2 + f * 4.2, w: 1.5, h: 2.3, depth: 0.25, reveal: 'castStone' })).flat();
};

function buttress(b, x0, x1, z0, z1, height) {
  b.box('castStone', x0, x1, 0, 4.6, z0, z1);
  b.box('brick', x0, x1, 4.6, height, z0, z1);
  b.box('castStone', x0 - 0.05, x1 + 0.05, height, height + 0.6, z0 - 0.05, z1 + 0.05);
}

function hall(b) {
  const h = HALL, length = h.x1 - h.x0;
  // Street side: buttresses on the footprint's marks, a tall pointed window in each bay between them
  const marks = MARKS;
  const tall = marks.slice(0, 8).map((x) => lancet(x - BAY / 2 - h.x0, 5.4, 1.8, 12.2));
  const low = marks.slice(0, 8).map((x) => ({ at: x - BAY / 2 - h.x0, y: 1.6, w: 1.4, h: 2.2, depth: 0.25, reveal: 'castStone' }));
  const nearTower = [6.4, 10.6, 14.8].map((y) => ({ at: 3.4, y, w: 1.5, h: 2.4, depth: 0.25, reveal: 'castStone' }));
  banded(b, zones(EAVE), [h.x0, h.z1], [h.x1, h.z1], [...tall, ...low, ...nearTower]);
  for (const x of marks) buttress(b, x - BUTTRESS.half, x + BUTTRESS.half, h.z1, h.z1 + BUTTRESS.out, BUTTRESS.top - 0.6);
  // West and south: not in the photographs
  banded(b, zones(EAVE), [h.x1, h.z0], [h.x0, h.z0], plainRows(length, EAVE));
  banded(b, zones(EAVE), [h.x0, h.z0], [h.x0, h.z1], []);

  // North gable end: narrow pointed windows either side of the stone frontispiece
  const across = h.z1 - h.z0, mid = h.z1 - DOOR;
  const flank = [-7.6, 7.6].flatMap((d) => [4.6, 9.8, 15].map((y) => lancet(mid + d, y, 1.0, 2.9)));
  banded(b, zones(EAVE), [h.x1, h.z1], [h.x1, h.z0], flank);
  const f = FRONT;
  const lights = (y, hgt) => row(3, 2.3, 6.7, { y, w: 1.15, h: hgt, depth: 0.2, reveal: 'limestone' });
  wall(b, 'limestone', [f.x, f.z1], [f.x, f.z0], 0, f.top, [frontDoorway()]);
  wall(b, 'limestone', [f.x, f.z1], [f.x, f.z0], 0, 7.8, [{ at: 4.5, y: 0, w: 2.6, h: 5.3, arch: 'pointed', depth: 0.12, fill: 'black', reveal: 'castStone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' }], { inset: 0.8 });
  wall(b, 'limestone', [h.x1, f.z1], [f.x, f.z1], 0, f.top);
  wall(b, 'limestone', [f.x, f.z0], [h.x1, f.z0], 0, f.top);
  b.flat('limestone', rectangle(h.x1, f.x, f.z0, f.z1), f.top);
  b.sign('JILL AND FRANK FERTITTA HALL', [f.x, DOOR + 3.3], [f.x, DOOR - 3.3], 8.5, 8.95, '#4A4038');
  // The bay window above the name
  const o = { x: f.x + 0.8, z0: DOOR - 2.6, z1: DOOR + 2.6, y0: 10.4, y1: 17.4 };
  wall(b, 'limestone', [o.x, o.z1], [o.x, o.z0], o.y0, o.y1, [...lights(o.y0 + 0.7, 2.4), ...lights(o.y0 + 3.9, 2.6)].map((w) => ({ ...w, at: w.at - 1.9 })));
  wall(b, 'limestone', [f.x, o.z1], [o.x, o.z1], o.y0, o.y1);
  wall(b, 'limestone', [o.x, o.z0], [f.x, o.z0], o.y0, o.y1);
  b.flat('limestone', rectangle(f.x, o.x, o.z0, o.z1), o.y1);
  b.flat('limestone', rectangle(f.x, o.x, o.z0, o.z1), o.y0, -1);

  // Roof: steep pale tile over the hall, a flat strip along the west side
  b.gableRoof(h.x0, h.x1, ROOF_Z0, h.z1, EAVE, RIDGE - EAVE, { ridge: 'x', layer: 'fertittaTile', gable: 'brick', overhang: 0.35 });
  b.flat('gravel', rectangle(h.x0, h.x1, h.z0, ROOF_Z0), EAVE);
  wall(b, 'brick', [h.x0, ROOF_Z0], [h.x1, ROOF_Z0], EAVE, EAVE + 0.01);
  // Four small gabled dormers on the street side
  for (const x of [-38, -47, -56, -65]) {
    const face = h.z1 - 2.6, back = h.z1 - 5.0, y = EAVE + 2.6, apex = EAVE + 5.0;
    b.tri('louver', [x - 1.3, y, face], [x + 1.3, y, face], [x, apex, face], [0, 0, 1]);
    b.tri('fertittaTile', [x + 1.3, y, face], [x, apex, back], [x, apex, face], [1, 1, 0]);
    b.tri('fertittaTile', [x - 1.3, y, face], [x, apex, face], [x, apex, back], [-1, 1, 0]);
  }

  // The lower block on the west side
  const l = LOW;
  banded(b, zones(l.top), [l.x1, l.z0], [l.x0, l.z0], plainRows(l.x1 - l.x0, l.top));
  banded(b, zones(l.top), [l.x1, h.z0], [l.x1, l.z0], []);
  banded(b, zones(l.top), [l.x0, l.z0], [l.x0, h.z0], []);
  b.flat('gravel', rectangle(l.x0, l.x1, l.z0, h.z0), l.top);
}

function tower(b) {
  const t = TOWER, cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, w = t.x1 - t.x0;
  const faces = [[[t.x0, t.z1], [t.x1, t.z1]], [[t.x1, t.z1], [t.x1, t.z0]], [[t.x1, t.z0], [t.x0, t.z0]], [[t.x0, t.z0], [t.x0, t.z1]]];
  for (const [from, to] of faces) {
    banded(b, [[0, 4.6, 'stone'], [4.6, t.shaft - 0.6, 'brick'], [t.shaft - 0.6, t.shaft, 'stone']], from, to, [
      ...row(3, 1.2, w - 1.2, lancet(0, 21, 1.1, 7.2)),
      ...[7, 11.5, 16].flatMap((y) => row(2, 1.6, w - 1.6, { y, w: 1.0, h: 1.9, depth: 0.25, reveal: 'castStone' })),
    ]);
  }
  // Stone corner piers ending in small dark metal pinnacles, then the eight-sided tile spire
  for (const x of [t.x0, t.x1]) for (const z of [t.z0, t.z1]) {
    b.box('castStone', x - 0.55, x + 0.55, 19, t.shaft + 2, z - 0.55, z + 0.55);
    b.pyramid('darkFrame', rectangle(x - 0.35, x + 0.35, z - 0.35, z + 0.35), t.shaft + 2, [x, t.shaft + 3.6, z]);
  }
  b.flat('gravel', rectangle(t.x0, t.x1, t.z0, t.z1), t.shaft);
  b.pyramid('fertittaTile', circle(cx, cz, w / 2 + 0.2, 8, Math.PI / 8), t.shaft, [cx, t.top, cz]);
}

const wingBuilder = (layers, index) => new Builder(layers, { ...new Builder(layers, CAMPUS_GRID, index).toScene(...WING.center), angle: CAMPUS_GRID.angle + WING.turn }, index);

function wing(layers, index) {
  const b = wingBuilder(layers, index);
  const { x0, x1, half, eave, ridge } = WING;
  const length = x1 - x0;
  // Street side: five pointed windows between buttresses
  const centers = [0, 1, 2, 3, 4].map((i) => 3.2 + i * 4.5);
  banded(b, zones(eave), [x0, half], [x1, half], centers.map((at) => lancet(at, 2.4, 1.9, 7.4)));
  for (let i = 0; i <= 5; i++) buttress(b, x0 + 0.95 + i * 4.5 - 0.4, x0 + 0.95 + i * 4.5 + 0.4, half, half + 0.65, 10.25); // capped at 10.85, just under the roof edge
  banded(b, zones(eave), [x1, -half], [x0, -half], plainRows(length, eave)); // courtyard side: not photographed
  banded(b, zones(eave), [x0, -half], [x0, half], [lancet(half, 3, 1.4, 6)]); // south-west end
  b.gableRoof(x0, x1, -half, half, eave, ridge - eave, { ridge: 'x', layer: 'fertittaTile', gable: 'brick', overhang: 0.35 });
}

// What blocks walking, from the drawing's own measurements (USC's
// footprint, used before, left strips beside the drawn walls blocked and
// closed the doorway recess): the hall, the low block, the tower, the
// diagonal wing, the buttresses along both street sides, and the
// frontispiece, whose pointed doorway can be stepped into as far as the door.
function collision(layers, index, b) {
  const h = HALL, f = FRONT, l = LOW, t = TOWER, w = WING;
  const wb = wingBuilder(layers, index);
  return [
    boxSolid(b, h.x0, h.x1, h.z0, h.z1), boxSolid(b, l.x0, l.x1, l.z0, h.z0), boxSolid(b, t.x0, t.x1, t.z0, t.z1),
    boxSolid(b, h.x1, f.x - f.door, f.z0, f.z1), ...wallSolids(b, [f.x, f.z1], [f.x, f.z0], 0, f.top, [frontDoorway()], f.door),
    ...MARKS.map((x) => boxSolid(b, x - BUTTRESS.half, x + BUTTRESS.half, h.z1, h.z1 + BUTTRESS.out, -Infinity, BUTTRESS.top)),
    boxSolid(wb, w.x0, w.x1, -w.half, w.half),
    ...Array.from({ length: 6 }, (_, i) => boxSolid(wb, w.x0 + 0.95 + i * 4.5 - 0.4, w.x0 + 0.95 + i * 4.5 + 0.4, w.half, w.half + 0.65, -Infinity, 10.85)),
  ];
}

export function buildFertitta({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  hall(b);
  tower(b);
  wing(layers, index);
  // Crossing to check: into the doorway recess, as far as the doors
  const passages = openingPassages(b, [FRONT.x, FRONT.z1], [FRONT.x, FRONT.z0], [frontDoorway()], FRONT.door, { name: 'Fertitta doorway recess', inner: -0.4 });
  return { height: RIDGE, collision: collision(layers, index, b), passages };
}
