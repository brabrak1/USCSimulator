// Bovard Administration Building and Auditorium (USC code ADM).
// Built from photographs (see LANDMARKS.md): a square brick bell tower with a
// big stone doorway, corner statues, an open arcade at the top and a low tile
// roof, standing in the middle of a three-story range with a ground-floor
// arcade, arched top-floor windows, and red tile roofs.
// Ground measurements come from the USC footprint. The tower's 34.1 m top is
// OpenStreetMap's measured height; other heights are estimated from photos.
import { Builder, rectangle } from './kit.js';
import { wall, banded, mirrorWall, row } from './kit-walls.js';
import { wallSolids, boxSolid, openingPassages } from './kit-solids.js';

// Local (0, 0) is the middle of the front, level with the end wings
const PLACE = { x: 10.35, z: -33.3, angle: 1.0814 };

const HALF = 38.8;
const HEAD = { inner: 26.2, back: -12.6 }; // the end wings step forward at the front
const SIDE = { outer: 37.5, inner: 17.9, back: -47.5 }; // ranges running back along each side
const FRONT = -0.6; // front wall between the tower and the end wings
const GROUND_WALL = -10.8; // back of the open ground-floor arcade
const RANGE_BACK = -22.7;
const HALL = { x: 14.1, back: -50.1 }; // the auditorium
const TOWER = { x: 6.2, front: 0.5, back: -11.9 };
const H = { arcade: 5.2, eave: 15.5, hall: 15.5, belfry: 25.4, towerEave: 31.4, towerTop: 34.1 };
const PITCH = 0.38;

const zones = [[0, 0.6, 'stone'], [0.6, 5.4, 'brick'], [5.4, 5.8, 'stone'], [5.8, 10.2, 'brick'], [10.2, 10.5, 'stone'], [10.5, 14.5, 'brick'], [14.5, H.eave, 'stone']];
const cream = { frame: 0.16, frameLayer: 'castStone' };
// Windows for a wall of the given length: plain below, arched on the top floor
const upperWindows = (length, bays = Math.round(length / 3.33)) => [
  ...row(bays * 2, 0.4, length - 0.4, { y: 6.7, w: 1.05, h: 2.5, depth: 0.2, bars: { across: 2, up: 3 } }),
  ...row(bays * 2, 0.4, length - 0.4, { y: 11.0, w: 1.1, h: 2.9, arch: 'round', depth: 0.25, bars: { across: 2, up: 3 }, ...cream }),
];
const groundWindows = (length, bays = Math.round(length / 3.33)) =>
  row(bays, 0.4, length - 0.4, { y: 1.2, w: 1.8, h: 3.4, arch: 'round', depth: 0.25, bars: { across: 2, up: 2 }, ...cream });
const allWindows = (length) => [...groundWindows(length), ...upperWindows(length)];

// The six open arches of the ground-floor arcade on each side of the tower (drawn and walked through)
const ARCADE_DEPTH = 0.8; // the arcade's front wall: arches cut right through it
const arcadeArches = () => row(6, 0, HEAD.inner - TOWER.x, { y: 0, w: 2.35, h: 4.4, arch: 'round', depth: ARCADE_DEPTH, fill: null, reveal: 'brick', ...cream, frame: 0.22 });
// The tower's open doorway and the arches in its sides into the arcades
const TOWER_WALL = 1.2;
const towerDoor = () => ({ at: TOWER.x, y: 0, w: 5.6, h: 7.6, arch: 'round', depth: TOWER_WALL, fill: null, reveal: 'castStone', frame: 0.75, frameLayer: 'castStone' });
const towerSideArch = () => ({ at: TOWER.x, y: 0, w: 4.6, h: 4.6, arch: 'round', depth: TOWER_WALL, fill: null, reveal: 'brick' });

function buildSide(b, side) {
  const W = (z, from, to, openings, options) => banded(b, z, ...mirrorWall(side, from, to, openings), options);
  const X = (x0, x1) => (side > 0 ? [x0, x1] : [-x1, -x0]);

  // End wing at the front, then the long side and the back
  W(zones, [HEAD.inner, 0], [HALF, 0], allWindows(HALF - HEAD.inner));
  W(zones, [HEAD.inner, FRONT], [HEAD.inner, 0], []);
  W(zones, [HALF, 0], [HALF, HEAD.back], allWindows(-HEAD.back));
  W(zones, [HALF, HEAD.back], [SIDE.outer, HEAD.back], []);
  W(zones, [SIDE.outer, HEAD.back], [SIDE.outer, SIDE.back], allWindows(HEAD.back - SIDE.back));
  W(zones, [SIDE.outer, SIDE.back], [SIDE.inner, SIDE.back], allWindows(SIDE.outer - SIDE.inner));
  W(zones, [SIDE.inner, SIDE.back], [SIDE.inner, RANGE_BACK], upperWindows(RANGE_BACK - SIDE.back));
  W(zones, [SIDE.inner, RANGE_BACK], [HALL.x, RANGE_BACK], []);

  // Front between the tower and the end wing: open arcade below, windows above
  const length = HEAD.inner - TOWER.x;
  const arches = arcadeArches();
  const arcadeZones = [[0, 5.4, 'brick'], ...zones.slice(2)];
  W(arcadeZones, [TOWER.x, FRONT], [HEAD.inner, FRONT], [...arches, ...upperWindows(length, 6)]);
  // Inside the arcade: the back of the arches, the far wall with its doors, end wall, ceiling, floor
  const thin = arches.map((o) => ({ ...o, depth: 0.01, frame: 0 }));
  W([[0, H.arcade, 'brick']], [HEAD.inner, FRONT - 0.8], [TOWER.x, FRONT - 0.8], thin);
  W([[0, H.arcade, 'brick']], [TOWER.x, GROUND_WALL], [HEAD.inner, GROUND_WALL],
    row(6, 0, length, { y: 0, w: 2.0, h: 3.6, arch: 'round', depth: 0.3, fill: 'door', ...cream }).map((o, i) => (i % 2 ? { ...o, y: 1.1, h: 2.6, fill: 'glass', bars: { across: 2, up: 2 } } : o)));
  W([[0, H.arcade, 'brick']], [HEAD.inner, GROUND_WALL], [HEAD.inner, FRONT - 0.8], []);
  const [x0, x1] = X(TOWER.x, HEAD.inner);
  b.flat('castStone', rectangle(x0, x1, GROUND_WALL, FRONT - 0.8), H.arcade, -1);
  b.flat('paving', rectangle(x0, x1, GROUND_WALL, FRONT), 0.03);

  // Tile roofs
  const [h0, h1] = X(HEAD.inner, HALF);
  b.hipRoof(h0, h1, RANGE_BACK, 0, H.eave, PITCH * (HALF - HEAD.inner) / 2, { overhang: 0.8, ridge: 'z' });
  const [s0, s1] = X(SIDE.inner, SIDE.outer);
  b.hipRoof(s0, s1, SIDE.back, RANGE_BACK + 6, H.eave, PITCH * (SIDE.outer - SIDE.inner) / 2, { overhang: 0.8, ridge: 'z' });
}

function buildHall(b) {
  const { x, back } = HALL;
  const hallZones = [[0, 0.6, 'stone'], [0.6, H.hall - 1, 'brick'], [H.hall - 1, H.hall, 'stone']];
  const tall = (length) => row(Math.round(length / 4.5), 1, length - 1, { y: 7, w: 1.6, h: 6, arch: 'round', depth: 0.3, bars: { across: 2, up: 4 }, ...cream });
  banded(b, hallZones, [x, RANGE_BACK], [x, back], tall(RANGE_BACK - back));
  banded(b, hallZones, [-x, back], [-x, RANGE_BACK], tall(RANGE_BACK - back));
  banded(b, hallZones, [x, back], [-x, back], row(5, 2, x * 2 - 2, { y: 1.2, w: 1.5, h: 2.6, depth: 0.2 }));
  b.flat('gravel', rectangle(-x, x, back, RANGE_BACK), H.hall); // the auditorium's roof is flat (seen in aerial photos)
  // Roof over the front range, running across behind the tower
  b.hipRoof(-HEAD.inner - 2, HEAD.inner + 2, RANGE_BACK, FRONT, H.eave, PITCH * (FRONT - RANGE_BACK) / 2, { overhang: 0.8, ridge: 'x' });
}

function buildTower(b) {
  const { x, front, back } = TOWER;
  const width = x * 2;
  const faces = [
    [[-x, front], [x, front]], [[x, front], [x, back]], [[x, back], [-x, back]], [[-x, back], [-x, front]],
  ];
  const towerZones = [[0, H.belfry, 'brick'], [H.belfry, 29.4, 'brick'], [29.4, H.towerEave, 'stone']];
  const belfry = row(5, x - 4.4, x + 4.4, { y: H.belfry + 0.5, w: 1.2, h: 3.1, arch: 'round', depth: 0.9, fill: 'shadow', reveal: 'castStone', ...cream });
  const bigWindow = { at: x, y: 16.6, w: 4.6, h: 7.2, arch: 'round', depth: 0.35, fill: null, reveal: 'castStone', frame: 0.4, frameLayer: 'castStone' };
  const pair = [-1.05, 1.05].map((dx) => ({ at: x + dx, y: 10.6, w: 1.5, h: 3.5, arch: 'round', depth: 0.3, bars: { across: 2, up: 3 }, ...cream }));

  faces.forEach(([from, to], face) => {
    const isFront = face === 0;
    const isBack = face === 2;
    const openings = [...belfry, bigWindow];
    if (isFront) openings.push(...pair, towerDoor());
    // The sides open into the arcade through lower arches
    if (!isFront && !isBack) openings.push(towerSideArch());
    banded(b, towerZones, from, to, openings);
    // Behind the big window: stone panel with two tall lights and a round one
    wall(b, 'castStone', from, to, 16.6, 23.8, [
      ...[-1.0, 1.0].map((dx) => ({ at: x + dx, y: 17.2, w: 1.35, h: 4.4, arch: 'round', depth: 0.2, bars: { across: 2, up: 4 } })),
      { at: x, y: 22.2, w: 1.0, h: 1.0, arch: 'round', depth: 0.15 },
    ], { inset: 0.35 });
  });
  // Name panel above the doorway
  b.box('castStone', -2.3, 2.3, 8.7, 9.7, front, front + 0.08, { skip: 'back' });

  // Slim corner piers with a statue near the top of each face's corners
  for (const cx of [-x, x]) {
    for (const cz of [front, back]) {
      b.box('brick', cx - 0.75, cx + 0.75, 0, H.belfry, cz - 0.75, cz + 0.75, { topLayer: 'castStone' });
      const sx = Math.sign(cx), sz = cz === front ? 1 : -1;
      b.box('limestone', cx - 0.3, cx + 0.3, H.belfry + 0.3, H.belfry + 2.4, cz + sz * 0.8, cz + sz * 1.2);
      b.box('limestone', cx + sx * 0.8, cx + sx * 1.2, H.belfry + 0.3, H.belfry + 2.4, cz - 0.3, cz + 0.3);
      b.box('castStone', cx - 0.9 + (sx > 0 ? 0 : -0.5), cx + 0.9 + (sx > 0 ? 0.5 : 0), H.belfry - 0.3, H.belfry + 0.3, cz - 0.9 + (sz > 0 ? 0 : -0.5), cz + 0.9 + (sz > 0 ? 0.5 : 0), { bottom: true });
    }
  }
  // Cornice and the low tile roof
  b.box('castStone', -x - 0.45, x + 0.45, 30.3, H.towerEave, back - 0.45, front + 0.45, { bottom: true, skip: 'top' });
  const eave = rectangle(-x - 1.2, x + 1.2, back - 1.2, front + 1.2);
  b.flat('castStone', eave, H.towerEave - 0.02, -1);
  b.pyramid('roof', eave, H.towerEave, [0, H.towerTop, (front + back) / 2]);

  // Open entrance hall in the tower's base: inside faces, ceiling, doors at the back
  const inner = x - 1.2;
  wall(b, 'brick', [inner, front - 1.2], [-inner, front - 1.2], 0, 8.4, [{ at: inner, y: 0, w: 5.6, h: 7.6, arch: 'round', depth: 0.01, fill: null }]);
  wall(b, 'brick', [inner, GROUND_WALL], [inner, front - 1.2], 0, 8.4, [{ at: (front - 1.2 - GROUND_WALL) / 2 + 0, y: 0, w: 4.6, h: 4.6, arch: 'round', depth: 0.01, fill: null }]);
  wall(b, 'brick', [-inner, front - 1.2], [-inner, GROUND_WALL], 0, 8.4, [{ at: (front - 1.2 - GROUND_WALL) / 2, y: 0, w: 4.6, h: 4.6, arch: 'round', depth: 0.01, fill: null }]);
  wall(b, 'castStone', [-inner, GROUND_WALL], [inner, GROUND_WALL], 0, 8.4, [{ at: inner, y: 0, w: 3.6, h: 5.2, arch: 'round', depth: 0.5, fill: 'door', frame: 0.4, frameLayer: 'limestone' }]);
  b.flat('castStone', rectangle(-inner, inner, GROUND_WALL, front - 1.2), 8.4, -1);
  b.flat('paving', rectangle(-x, x, GROUND_WALL, front), 0.03);
}

// What blocks walking, from the same measurements as the drawing: the
// closed building (both ranges behind the arcade, the end wings, the side
// ranges, the auditorium) and, in front, the arcades' front walls with their
// six open arches each, and the tower with its open doorway, side arches and
// corner piers. The arcades and the tower's entrance hall are open ground;
// their doors are shut. (USC's footprint, used before, closed the tower hall
// and left the arcade piers open.)
function collision(b) {
  const solids = [
    boxSolid(b, -HEAD.inner, HEAD.inner, RANGE_BACK, GROUND_WALL), // behind the arcades and the tower hall
    boxSolid(b, -HALL.x, HALL.x, HALL.back, RANGE_BACK), // the auditorium
  ];
  for (const side of [1, -1]) {
    const X = (x) => x * side;
    solids.push(boxSolid(b, X(HEAD.inner), X(HALF), HEAD.back, 0)); // end wing
    solids.push(boxSolid(b, X(SIDE.inner), X(SIDE.outer), SIDE.back, HEAD.back)); // side range
    solids.push(boxSolid(b, X(HEAD.inner), X(HEAD.inner + 0.3), GROUND_WALL, 0)); // the arcade's end wall
    const [from, to, arches] = mirrorWall(side, [TOWER.x, FRONT], [HEAD.inner, FRONT], arcadeArches());
    solids.push(...wallSolids(b, from, to, 0, H.eave, arches, ARCADE_DEPTH));
    // The tower's side wall, with its arch into the arcade
    const [sFrom, sTo, sArch] = side > 0 ? [[TOWER.x, TOWER.front], [TOWER.x, TOWER.back], [towerSideArch()]] : [[-TOWER.x, TOWER.back], [-TOWER.x, TOWER.front], [{ ...towerSideArch(), at: TOWER.front - TOWER.back - TOWER.x }]];
    solids.push(...wallSolids(b, sFrom, sTo, 0, H.towerEave, sArch, TOWER_WALL));
    for (const z of [TOWER.front, TOWER.back]) solids.push(boxSolid(b, X(TOWER.x - 0.75), X(TOWER.x + 0.75), z - 0.75, z + 0.75, -Infinity, H.belfry)); // corner piers
  }
  solids.push(...wallSolids(b, [-TOWER.x, TOWER.front], [TOWER.x, TOWER.front], 0, H.towerEave, [towerDoor()], TOWER_WALL));
  return solids;
}

// The same openings as crossings to check: the arcade arches, the tower's doorway and its side arches
function passages(b) {
  const out = openingPassages(b, [-TOWER.x, TOWER.front], [TOWER.x, TOWER.front], [towerDoor()], TOWER_WALL, { name: 'Bovard tower doorway' });
  for (const side of [1, -1]) {
    const label = side > 0 ? 'east' : 'west';
    out.push(...openingPassages(b, ...mirrorWall(side, [TOWER.x, FRONT], [HEAD.inner, FRONT], arcadeArches()), ARCADE_DEPTH, { name: `Bovard ${label} arcade arch` }));
    const [sFrom, sTo, sArch] = side > 0 ? [[TOWER.x, TOWER.front], [TOWER.x, TOWER.back], [towerSideArch()]] : [[-TOWER.x, TOWER.back], [-TOWER.x, TOWER.front], [{ ...towerSideArch(), at: TOWER.front - TOWER.back - TOWER.x }]];
    out.push(...openingPassages(b, sFrom, sTo, sArch, TOWER_WALL, { name: `Bovard tower ${label} side arch` }).filter((p) => p.kind !== 'blocked'));
  }
  return out;
}

export function buildBovard({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  buildSide(b, 1);
  buildSide(b, -1);
  buildHall(b);
  buildTower(b);
  return { height: H.towerTop, collision: collision(b), passages: passages(b) };
}
