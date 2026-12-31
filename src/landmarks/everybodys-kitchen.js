// Everybody's Kitchen (EVK), the dining hall between Birnkrant and New North.
// USC's records draw it as part of Birnkrant's outline and give it no code of
// its own, so its record is an outline of ours (public/data/building-overrides.geojson),
// and its two surveyed doors are given to it in src/door-owners.js. Sources:
//   * USC Hospitality's 2025 photograph of the way in: the covered walk from
//     McCarthy Way (dark posts with curved brackets, close rafters, a low
//     peaked roof of pale sheets), double doors with glass on both sides
//     between pale ribs, New North's blank end wall close on the right;
//   * a 2012 Daily Trojan photograph of the north patio, looking toward
//     Birnkrant: tall glass, then pebbled panels, under three thick concrete
//     hoods with a bowed front edge;
//   * the 2024 aerial photograph: the flat roof and its units, the walk's
//     roof, red umbrellas on the north side;
//   * the survey: 4.5 m high, 3.3 m at the end toward Harris Hall.
// Guessed: that the 2012 photograph shows the north side (Birnkrant's hoods at
// its far end and the umbrellas say so), how the walls divide into bays, how far
// the hoods stick out, the south side's hoods beyond the one that shows, the
// panels at the low end, the units' heights, the tables, and all colors. No
// photo shows the end wall.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const HALL = { x0: 215.3, x1: 235.6, z0: 212.7, step: 236.6, z1: 245.0, high: 4.5, low: 3.3 };
const BIRNKRANT = 216.6; // up to here Birnkrant's own overhang blocks the way
const DOOR = 229.4, BAY = 4; // the doors' middle on both long sides; the bays run out from it
const SOUTH = { glass: [-3, -2, -1, 1], panels: [], hoods: [-2, -1] }, NORTH = { glass: [-1, 1], panels: [-3, -2], hoods: [-3, -2, -1] }; // bays, counted from the doors
const LOW_PANELS = [238.8, 242.8]; // middles of the pebbled panels at the low end
const HOOD = { y0: 3.3, y1: 3.75, corner: 1.5, middle: 2.1, steps: 6 };
const WALK = { x0: 195.4, x1: 214.8, post: 1.9, eave: 2.75, beam: 2.88, ridge: 3.55, pairs: 6 }; // the covered walk; eave: how far its rafters reach
// Rooftop units (aerial photograph): x, z, half length, half width, height
const UNITS = [[234.0, 233.8, 1.3, 1.2, 0.9], [219.0, 232.0, 0.9, 1.3, 1.1], [227.4, 240.9, 0.8, 0.9, 1.0], [226.2, 242.6, 0.7, 0.9, 0.9], [225.0, 238.1, 1.1, 0.6, 0.8], [220.8, 241.0, 0.8, 1.0, 1.0], [216.7, 241.2, 0.7, 1.4, 0.8]];
const UMBRELLAS = [[247.0, 228.1], [244.1, 228.1], [238.7, 228.6], [240.4, 231.1], [239.7, 233.6], [239.7, 237.1], [240.4, 239.4]]; // (aerial photograph)

const glass = { depth: 0.18, reveal: 'white', fill: 'glass', barLayer: 'white', barWidth: 0.07 };

// The openings of one long side, as places along z
function openings(side, low) {
  const pebbled = (places) => places.map((z) => ({ z, y: 0.15, w: 3.2, h: 2.75, depth: 0.08, reveal: 'travertine', fill: 'birnkrantPanel' }));
  if (low) return pebbled(LOW_PANELS);
  const bays = side.glass.map((i) => DOOR + i * BAY).flatMap((z) => [
    { ...glass, z, y: 0.1, w: 3.1, h: 2.05, bars: { across: 2, up: 1 } }, { ...glass, z, y: 2.27, w: 3.1, h: 0.62, bars: { across: 2, up: 1 } },
  ]);
  return [...bays, ...pebbled(side.panels.map((i) => DOOR + i * BAY)), { ...glass, z: DOOR, y: 0, w: 1.9, h: 2.15, bars: { across: 2, up: 2 }, barWidth: 0.16 }, { ...glass, z: DOOR, y: 2.27, w: 1.9, h: 0.62 }];
}

function longSide(b, south) {
  const x = south ? HALL.x0 : HALL.x1, out = south ? -1 : 1, side = south ? SOUTH : NORTH;
  for (const [z0, z1, top, low] of [[HALL.z0, HALL.step, HALL.high, false], [HALL.step, HALL.z1, HALL.low, true]]) {
    const from = south ? [x, z0] : [x, z1], to = south ? [x, z1] : [x, z0];
    wall(b, 'travertine', from, to, 0, top, openings(side, low).map(({ z, ...o }) => ({ ...o, at: south ? z - z0 : z1 - z })));
  }
  // Pale ribs either side of every bay, and the roof's pale edge
  const face = (d) => [Math.min(x, x + out * d), Math.max(x, x + out * d)], inner = south ? 'right' : 'left';
  for (const z of [...[-2.5, -1.5, -0.5, 0.5, 1.5].map((i) => DOOR + i * BAY), HALL.step + 0.25, 240.8, HALL.z1 - 0.2]) for (const off of [-0.17, 0.17]) {
    b.box('limestone', ...face(0.14), 0, z > HALL.step ? HALL.low - 0.2 : HALL.high - 0.3, z + off - 0.09, z + off + 0.09, { skip: inner });
  }
  b.box('white', ...face(0.22), HALL.high - 0.3, HALL.high + 0.12, BIRNKRANT, HALL.step, { bottom: true });
  b.box('white', ...face(0.22), HALL.low - 0.2, HALL.low + 0.12, HALL.step, HALL.z1 + 0.22, { bottom: true });
  // Thick hoods with a bowed front edge, one to a bay
  for (const i of side.hoods) {
    const z0 = Math.max(DOOR + (i - 0.5) * BAY + 0.04, BIRNKRANT + 0.1), z1 = DOOR + (i + 0.5) * BAY - 0.04, plan = [[x, z0]];
    for (let k = 0; k <= HOOD.steps; k++) {
      const t = k / HOOD.steps, bow = 1 - (2 * t - 1) ** 2;
      plan.push([x + out * (HOOD.corner + (HOOD.middle - HOOD.corner) * bow), z0 + (z1 - z0) * t]);
    }
    plan.push([x, z1]);
    b.prism('white', plan, HOOD.y0, HOOD.y1);
    b.flat('white', plan, HOOD.y0, -1);
  }
}

// A rafter in the plane x = const, from [z, y] to [z, y], `deep` tall and `wide` thick
function rafter(b, x, [za, ya], [zc, yc], wide, deep) {
  const x0 = x - wide / 2, x1 = x + wide / 2, layer = 'canopyPost';
  for (const [at, n] of [[x0, -1], [x1, 1]]) b.quad(layer, [at, ya, za], [at, yc, zc], [at, yc + deep, zc], [at, ya + deep, za], [n, 0, 0]);
  b.quad(layer, [x0, ya, za], [x1, ya, za], [x1, yc, zc], [x0, yc, zc], [0, -1, 0]);
  b.quad(layer, [x0, ya + deep, za], [x1, ya + deep, za], [x1, yc + deep, zc], [x0, yc + deep, zc], [0, 1, 0]);
  b.quad(layer, [x0, ya, za], [x1, ya, za], [x1, ya + deep, za], [x0, ya + deep, za], [0, 0, Math.sign(za - zc)]);
}

function coveredWalk(b, solids) {
  const { x0, x1, post, eave, beam, ridge, pairs } = WALK, step = (x1 - x0 - 0.6) / (pairs - 1), wood = 'canopyPost';
  const rise = (ridge - beam - 0.16) / eave; // how fast the rafters climb
  for (let i = 0; i < pairs; i++) {
    const x = x0 + 0.3 + i * step;
    for (const side of [-1, 1]) {
      const z = DOOR + side * post;
      b.box(wood, x - 0.09, x + 0.09, 0, beam, z - 0.09, z + 0.09, { skip: 'top' });
      solids.push(boxSolid(b, x - 0.09, x + 0.09, z - 0.09, z + 0.09, -Infinity, beam));
      // Curved brackets along the walk, each a fan of three short pieces
      for (const way of [-1, 1]) {
        if ((i === 0 && way < 0) || (i === pairs - 1 && way > 0)) continue;
        const arc = [0, 1, 2, 3].map((k) => { const t = (k / 3) * (Math.PI / 2); return [x + way * (0.09 + 0.55 * (1 - Math.cos(t))), beam - 0.75 + 0.75 * Math.sin(t)]; });
        const corner = [x + way * 0.09, beam];
        for (let k = 0; k < 3; k++) for (const n of [-1, 1]) b.tri(wood, [arc[k][0], arc[k][1], z + n * 0.04], [arc[k + 1][0], arc[k + 1][1], z + n * 0.04], [corner[0], corner[1], z + n * 0.04], [0, 0, n]);
      }
    }
    b.box(wood, x - 0.05, x + 0.05, beam, beam + 0.12, DOOR - post, DOOR + post, { bottom: true }); // tie across
  }
  for (const side of [-1, 1]) b.box(wood, x0, x1, beam, beam + 0.2, DOOR + side * post - 0.07, DOOR + side * post + 0.07, { bottom: true });
  b.box(wood, x0, x1, ridge - 0.16, ridge, DOOR - 0.04, DOOR + 0.04, { bottom: true });
  const count = Math.round((x1 - x0) / 0.5);
  for (let i = 0; i <= count; i++) {
    const x = x0 + 0.05 + (i * (x1 - x0 - 0.1)) / count;
    for (const side of [-1, 1]) rafter(b, x, [DOOR + side * eave, ridge - 0.16 - rise * eave], [DOOR, ridge - 0.16], 0.07, 0.14);
  }
  // The pale sheets on top, seen from both sides
  for (const side of [-1, 1]) {
    const z = DOOR + side * (eave - 0.12), low = ridge - rise * (eave - 0.12) + 0.01, top = ridge + 0.01;
    for (const up of [1, -1]) b.quad(up > 0 ? 'canopyGlass' : 'white', [x0 - 0.1, low, z], [x1, low, z], [x1, top, DOOR], [x0 - 0.1, top, DOOR], [0, up, 0]);
  }
}

function umbrella(b, x, z, solids) {
  b.cylinder('steel', x, z, 0.03, 0, 2.35, { sides: 6, cap: false });
  const ring = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; });
  const edge = ring(1.25, 2.1);
  edge.forEach((p, i) => {
    const q = edge[(i + 1) % 8], n = [(p[0] + q[0]) / 2 - x, 0, (p[2] + q[2]) / 2 - z];
    b.tri('cardinal', p, q, [x, 2.55, z], [n[0], 1.5, n[2]]);
    b.tri('cardinal', p, q, [x, 2.55, z], [-n[0], -1.5, -n[2]]);
  });
  const table = Array.from({ length: 10 }, (_, i) => [x + Math.cos((i / 10) * Math.PI * 2) * 0.5, z - Math.sin((i / 10) * Math.PI * 2) * 0.5]);
  b.prism('steel', table, 0.7, 0.74); b.flat('steel', table, 0.7, -1);
  solids.push(boxSolid(b, x - 0.36, x + 0.36, z - 0.36, z + 0.36, -Infinity, 0.74));
}

export function buildEverybodysKitchen({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index), h = HALL;
  longSide(b, true);
  longSide(b, false);
  wall(b, 'travertine', [h.x0, h.z1], [h.x1, h.z1], 0, h.low); // the end toward Harris Hall
  b.box('white', h.x0, h.x1, h.low - 0.2, h.low + 0.12, h.z1, h.z1 + 0.22, { bottom: true });
  wall(b, 'travertine', [h.x0, h.step], [h.x1, h.step], h.low, h.high); // where the roof steps down
  b.flat('gravel', rectangle(h.x0, h.x1, h.z0, h.step), h.high);
  b.flat('gravel', rectangle(h.x0, h.x1, h.step, h.z1), h.low);
  for (const [x, z, along, across, tall] of UNITS) {
    const y = z > h.step ? h.low : h.high;
    b.box('offWhite', x - along, x + along, y, y + tall, z - across, z + across);
  }

  const hood = (south) => { const x = south ? h.x0 : h.x1, far = x + (south ? -1 : 1) * HOOD.middle; return [Math.min(x, far), Math.max(x, far), Math.max(BIRNKRANT, DOOR + ((south ? SOUTH : NORTH).hoods[0] - 0.5) * BAY), DOOR - 0.5 * BAY]; };
  const solids = [
    boxSolid(b, h.x0, h.x1, BIRNKRANT, h.step, -Infinity, h.high), boxSolid(b, h.x0, h.x1, h.step, h.z1, -Infinity, h.low),
    ...[true, false].map((south) => boxSolid(b, ...hood(south), HOOD.y0, HOOD.y1)),
  ];
  coveredWalk(b, solids);
  for (const [x, z] of UMBRELLAS) umbrella(b, x, z, solids);

  // Where no surveyed tree may stand or reach through
  const over = [WALK.x0, WALK.x1, DOOR - WALK.eave, DOOR + WALK.eave];
  return {
    height: h.high,
    collision: solids,
    minimap: [rectangle(h.x0, h.x1, BIRNKRANT, h.z1).map(([x, z]) => b.toScene(x, z))],
    roofs: [{ height: 0.1, ring: boxSolid(b, h.x0, h.x1, h.z0, h.z1) }, { height: 0.1, ring: boxSolid(b, ...over) }],
    ceilings: [{ height: WALK.beam, ring: boxSolid(b, ...over) }],
  };
}
