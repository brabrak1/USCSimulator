// USC Village: the residential colleges around the central plaza.
// Built from photographs (see LANDMARKS.md): five-story red brick over a
// brick ground floor of broad pointed arches with cast-stone surrounds, one
// white-framed window to a bay above, pointed windows on the second and top
// floors facing the plaza, a low band of tile above the cornice, a clock
// tower with a blue-grey spire over the plaza, and a bridge over an archway
// beside it. Each block keeps its USC footprint at ground level (the shops).
// Above the shops, the 2023-24 LiDAR survey shows open courtyard decks about
// 6 m up inside every block; those outlines (village-courtyards.js) decide
// where the upper floors stand, and how high each wing's roof is: most are
// flat at 19-20 m, a few wings stop a floor lower at about 16 m.
// McCarthy's dining hall is the one low building: a gabled brick hall with
// tall traceried windows (Look Around, 2026). Gables on the upper roofs, bay
// windows and stair towers are not modeled.
import { Builder, rectangle, circle } from './kit.js';
import { banded, row } from './kit-walls.js';
import { addFlatRoof } from '../roofs.js';
import { addWalls } from '../walls.js';
import { PALETTE } from './palette.js';
import { VILLAGE_TOWER } from './village-tower.js';
import { VILLAGE_COURTYARDS } from './village-courtyards.js';

const GROUND = 5; // height of the stone arcade on the ground floor
const DECK = 6.2; // height of the courtyard decks above the shops (measured: 5.8-6.8 m)
const FLOOR = 3.3; // nominal; each wing divides its own height into whole floors
const ROOF_INSET = 1.4; // the band of tile above the cornice slopes inward this far...
const ROOF_RISE = 1.2; // ...and rises this much, a little above the measured flat roof
const CORNICE = 0.3; // the cornice stands this far below the measured roof height
const TOP = 19.5; // a wing the survey has no height for

const PLAZA = { x: 29.9, z: -521.2, reach: 80 }; // the central plaza, around its fountain

const toPoints = (ring) => ring.map(([x, z]) => ({ x, z }));

export function signedArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return sum / 2;
}

// Moves every wall of a ring sideways by `amount`: toward the ring's inside
// for the outer wall, away from a courtyard for a courtyard ring. Returns
// null if the ring is too tight for that (walls would cross).
export function offsetRing(ring, amount, isHole) {
  const n = ring.length;
  const sign = (signedArea(ring) > 0 ? 1 : -1) * (isHole ? -1 : 1);
  const moved = ring.map((here, i) => {
    const prev = ring[(i + n - 1) % n], next = ring[(i + 1) % n];
    const l1 = Math.hypot(here.x - prev.x, here.z - prev.z) || 1, l2 = Math.hypot(next.x - here.x, next.z - here.z) || 1;
    const n1x = (-(here.z - prev.z) / l1) * sign, n1z = ((here.x - prev.x) / l1) * sign;
    const n2x = (-(next.z - here.z) / l2) * sign, n2z = ((next.x - here.x) / l2) * sign;
    const scale = amount / Math.max(0.35, 1 + n1x * n2x + n1z * n2z);
    return { x: here.x + (n1x + n2x) * scale, z: here.z + (n1z + n2z) * scale };
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if ((moved[j].x - moved[i].x) * (ring[j].x - ring[i].x) + (moved[j].z - moved[i].z) * (ring[j].z - ring[i].z) <= 0) return null;
  }
  return moved;
}

function distanceToRing(x, z, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c.x - a.x, dz = c.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}

// Walls around one ring with the outside on the correct side.
// skip: optional test (edge start, edge end) => true to leave that wall out.
export function wallsAround(b, zones, ring, isHole, openingsFor, skip) {
  const clockwise = signedArea(ring) > 0;
  // kit walls expect the outside on the right of the direction of travel
  const ordered = clockwise !== isHole ? [...ring].reverse() : ring;
  for (let i = 0; i < ordered.length; i++) {
    const from = [ordered[i].x, ordered[i].z], to = [ordered[(i + 1) % ordered.length].x, ordered[(i + 1) % ordered.length].z];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (length < 0.05 || skip?.(ordered[i], ordered[(i + 1) % ordered.length])) continue;
    banded(b, zones, from, to, openingsFor(length, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2));
  }
}

function buildBlock({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // works straight in scene meters
  // USC reports these buildings as 70 ft (21.3 m) tall, but that counts the
  // roof gables; the LiDAR finds the flat roofs at 19-20 m (16 m on a few
  // wings), and five stories fit under that. Cowlings and Ilium is recorded
  // as 7 floors because two are the retail garage below the street.
  const measured = VILLAGE_COURTYARDS[record.id];
  const hall = record.id === HALL.id ? diningHall(b, layers, index) : null;

  // Ground floor: the whole footprint, with pointed-arch shopfronts
  for (const [outer] of record.polygons) {
    if (Math.abs(signedArea(outer)) < 30) {
      b.prism('stone', outer.map((p) => [p.x, p.z]).reverse(), 0, GROUND, { cap: true }); // free-standing arcade piers
      continue;
    }
    // Brick, on a low stone plinth, with a stone belt course over the arches
    const groundZones = [[0, 0.6, 'castStone'], [0.6, GROUND + 0.2, 'brick'], [GROUND + 0.2, GROUND + 0.55, 'castStone'], [GROUND + 0.55, DECK, 'brick']];
    wallsAround(b, groundZones, outer, false, (length) => {
      const bays = Math.floor(length / 4.0);
      return bays < 1 ? [] : row(bays, 0.3, length - 0.3, { y: 0, w: 3.0, h: 4.4, arch: 'pointed', depth: 0.6, reveal: 'castStone', frame: 0.3, frameLayer: 'castStone', bars: { across: 3, up: 1 }, barLayer: 'darkFrame' });
    }, hall?.covers);
    if (!measured) { layers.detail.color = PALETTE.gravel; addFlatRoof(layers.detail, outer, [], DECK, index); }
  }
  if (!measured) { record.height = DECK; return { height: DECK }; }

  // Courtyard decks on top of the shops
  layers.detail.color = PALETTE.paving;
  for (const rings of measured.decks) {
    const [outer, ...holes] = rings.map(toPoints);
    addFlatRoof(layers.detail, outer, holes, DECK, index);
  }

  // Upper floors: brick with one window to a bay on every floor, facing
  // streets and courtyards alike, between a stone sill course and the cornice
  const windowsFor = (floors, height) => (length, x, z) => {
    const onPlaza = Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.reach;
    const bays = Math.floor(length / 3.6);
    if (bays < 1) return [];
    const openings = [];
    for (let floor = 0; floor < floors; floor++) {
      // Facing the plaza, the second floor and the top floor have pointed windows
      const arched = onPlaza && (floor === 0 || floor === floors - 1) ? { arch: 'pointed', h: 2.0 } : {};
      openings.push(...row(bays, 0.3, length - 0.3, { y: DECK + 0.7 + floor * height, w: 1.45, h: 1.8, depth: 0.2, reveal: 'castStone', frame: 0.14, frameLayer: 'castStone', bars: { across: 2, up: 2 }, ...arched }));
    }
    return openings;
  };
  // Walls on the street side get real recessed windows. Walls that face a
  // courtyard deck are mostly hidden, so they use the ordinary painted-window
  // brick, which costs far fewer triangles.
  const streetRings = record.polygons.map(([outer]) => outer);
  const onStreet = (a, c) => Math.min(...streetRings.map((ring) => distanceToRing((a.x + c.x) / 2, (a.z + c.z) / 2, ring))) < 0.8;
  let highest = DECK;
  measured.upper.forEach((polygon, p) => {
    const roofTop = measured.tops?.[p] ?? TOP;
    const top = roofTop - CORNICE; // the cornice
    highest = Math.max(highest, top + ROOF_RISE);
    const floors = Math.max(1, Math.round((top - DECK) / FLOOR));
    const upperZones = [[DECK, DECK + 0.3, 'castStone'], [DECK + 0.3, top - 0.5, 'brick'], [top - 0.5, top, 'castStone']];
    const windows = windowsFor(floors, (top - DECK) / floors);
    const rings = polygon.map(toPoints);
    rings.forEach((ring, i) => {
      wallsAround(b, upperZones, ring, i > 0, windows, (a, c) => !onStreet(a, c));
      const courtyardSide = ring.map((p, k) => (onStreet(p, ring[(k + 1) % ring.length]) ? '0' : '1')).join('');
      addWalls(layers, ring, i > 0, top, false, index, DECK, courtyardSide);
    });

    // Roof: a low band of tile sloping in from the cornice, around a flat top
    let inset = ROOF_INSET, inner = null;
    for (; inset >= 0.6 && !inner; inset /= 2) {
      const tried = rings.map((ring, i) => offsetRing(ring, inset, i > 0));
      if (tried.every(Boolean)) inner = tried; else continue;
      break;
    }
    if (!inner) {
      layers.detail.color = PALETTE.gravel;
      addFlatRoof(layers.detail, rings[0], rings.slice(1), top, index);
      return;
    }
    const rise = ROOF_RISE * (inset / ROOF_INSET);
    const slope = Math.hypot(inset, rise);
    rings.forEach((ring, r) => {
      let along = 0;
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const length = Math.hypot(ring[j].x - ring[i].x, ring[j].z - ring[i].z);
        layers.detail.color = PALETTE.villageTile; // brownish-red tile, as in the photographs
        layers.detail.quad(
          [ring[i].x, top, ring[i].z, along, 0], [ring[j].x, top, ring[j].z, along + length, 0],
          [inner[r][j].x, top + rise, inner[r][j].z, along + length, slope], [inner[r][i].x, top + rise, inner[r][i].z, along, slope],
          ring[i].x - inner[r][i].x, 1, ring[i].z - inner[r][i].z, index
        );
        along += length;
      }
    });
    layers.detail.color = PALETTE.gravel;
    addFlatRoof(layers.detail, inner[0], inner.slice(1), top + rise, index);
  });
  record.height = highest;
  return { height: highest, walk: hall?.walk };
}

// McCarthy Honors College's dining hall, the one low building in the Village:
// a brick hall under a steep slate-grey roof, with tall traceried pointed
// windows, a great window in each gable end between pinnacled buttresses, and
// a lower aisle along each side. Measured from the LiDAR (eaves 7.6 m, ridge
// 11.7 m, aisle parapets 7.5 m) and matched to the footprint; the windows
// and pinnacles are from Look Around photographs (stops 78 and 167).
const HALL = {
  id: 'usc/MHC',
  x: -59.0, z: -586.5, angle: (-29.5 * Math.PI) / 180, // local x runs along the ridge, toward the plaza
  nave: { x0: -15.7, x1: 16.0, half: 7.8 },
  aisles: { x0: -12.8, x1: 13.6, half: 14.2, open: -2.2 }, // beyond x = open the aisles run under a taller wing
  parapet: 7.5, eave: 7.6, ridge: 11.7,
};
function diningHall(_, layers, index) {
  const b = new Builder(layers, { x: HALL.x, z: HALL.z, angle: HALL.angle }, index);
  const { nave: n, aisles: a, parapet, eave, ridge } = HALL;
  const outline = [
    [n.x0, -n.half], [a.x0, -n.half], [a.x0, -a.half], [a.open, -a.half], [a.x1, -a.half], [a.x1, -n.half], [n.x1, -n.half],
    [n.x1, n.half], [a.x1, n.half], [a.x1, a.half], [a.open, a.half], [a.x0, a.half], [a.x0, n.half], [n.x0, n.half],
  ].map(([x, z]) => ({ x, z })); // in the hall's own axes, like everything this builder draws
  const local = (p) => { const dx = p.x - HALL.x, dz = p.z - HALL.z; return [dx * b.cos - dz * b.sin, dx * b.sin + dz * b.cos]; };
  const zones = [[0, 0.8, 'castStone'], [0.8, parapet - 0.45, 'brick'], [parapet - 0.45, parapet, 'castStone']];
  const tall = { y: 0.9, w: 1.6, h: 5.2, arch: 'pointed', depth: 0.3, reveal: 'castStone', frame: 0.2, frameLayer: 'castStone', bars: { across: 3, up: 4 }, barLayer: 'castStone' };
  wallsAround(b, zones, outline, false, (length, x, z) => {
    if (Math.abs(z) < 1) return [{ ...tall, at: length / 2, y: 1.2, w: 3.2, h: 8.4, bars: { across: 4, up: 5 } }]; // the great gable window
    if (length < 5) return [];
    return row(Math.max(1, Math.floor(length / 4.4)), 0.4, length - 0.4, tall);
  }, (p, c) => Math.min(p.x, c.x) >= a.open - 0.05 && Math.abs(p.z) > a.half - 0.1 && Math.abs(c.z) > a.half - 0.1);
  // The nave: its walls rise a little over the aisle parapets to the eaves, then the gables and roof
  b.box('brick', n.x0, n.x1, parapet, eave, -n.half, n.half, { skip: 'top' });
  b.gableRoof(n.x0, n.x1, -n.half, n.half, eave, ridge - eave, { ridge: 'x', layer: 'slateRoof', gable: 'brick', overhang: 0.3 });
  for (const x of [n.x0, n.x1]) { // stone coping along each gable's rake
    const out = x === n.x0 ? -0.05 : 0.05;
    for (const side of [-1, 1]) b.quad('castStone', [x + out, eave, side * n.half], [x + out, eave + 0.45, side * n.half], [x + out, ridge + 0.4, 0], [x + out, ridge, 0], [Math.sign(out), 0, 0]);
  }
  // The aisles' flat roofs, just under their parapets
  for (const side of [-1, 1]) b.flat('gravel', rectangle(a.x0, a.x1, side < 0 ? -a.half : n.half, side < 0 ? -n.half : a.half), parapet - 0.3);
  // Pinnacled buttresses at the corners of each gable end
  for (const x of [n.x0, n.x1]) for (const z of [-n.half, n.half]) {
    const bx = x + (x < 0 ? -0.35 : 0.35);
    b.box('castStone', bx - 0.45, bx + 0.45, 0, ridge - 2.4, z - 0.45, z + 0.45);
    b.pyramid('castStone', rectangle(bx - 0.45, bx + 0.45, z - 0.45, z + 0.45), ridge - 2.4, [bx, ridge - 0.4, z]);
  }
  layers.detail.color = PALETTE.gravel;
  // Ground-floor walls of the block that the hall replaces
  const covers = (p, c) => {
    const [x, z] = local({ x: (p.x + c.x) / 2, z: (p.z + c.z) / 2 });
    return (x > n.x0 - 0.6 && x < n.x1 + 0.6 && Math.abs(z) < n.half + 0.6) || (x > a.x0 - 0.6 && x < a.x1 + 0.6 && Math.abs(z) < a.half + 0.6);
  };
  return { covers };
}

// The clock tower: square brick shaft, a clock on each face, an open belfry
// of pointed arches, corner pinnacles, and a tall spire.
function buildTower({ layers, index }) {
  const t = VILLAGE_TOWER;
  const b = new Builder(layers, { x: t.x, z: t.z, angle: t.facing }, index);
  const h = t.half, n = t.half * 0.7; // shaft and the narrower belfry above it
  const square = (r) => [[[-r, r], [r, r]], [[r, r], [r, -r]], [[r, -r], [-r, -r]], [[-r, -r], [-r, r]]];
  const zones = [[0, GROUND, 'stone'], [GROUND, t.eave, 'brick'], [t.eave, t.belfry, 'stone']];
  for (const [from, to] of square(h)) {
    banded(b, zones, from, to, [
      { at: h, y: 0, w: 2.6, h: 4.2, arch: 'pointed', depth: 0.5, fill: 'door' },
      { at: h, y: 10.5, w: 2.4, h: 7.5, arch: 'pointed', depth: 0.35, frame: 0.25, frameLayer: 'castStone', bars: { across: 3, up: 3 } }, // big traceried window
    ]);
  }
  // Clock faces just above the roofs of the buildings: a pale disc with a dark rim
  const middle = (t.eave + t.belfry) / 2;
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    for (const [layer, r, off] of [['darkFrame', 1.75, h + 0.06], ['white', 1.5, h + 0.09]]) {
      const points = circle(0, 0, r, 16).map(([u, v]) => [nx * off + nz * u, middle + v, nz * off + nx * u]);
      const center = [nx * off, middle, nz * off];
      points.forEach((p, i) => b.tri(layer, center, p, points[(i + 1) % points.length], [nx, 0, nz]));
    }
  }
  // Corner pinnacles around the foot of the belfry
  for (const cx of [-h, h]) for (const cz of [-h, h]) {
    b.box('castStone', cx - 0.45, cx + 0.45, t.belfry, t.belfry + 1.8, cz - 0.45, cz + 0.45);
    b.pyramid('castStone', rectangle(cx - 0.45, cx + 0.45, cz - 0.45, cz + 0.45), t.belfry + 1.8, [cx, t.belfry + 4, cz]);
  }
  b.flat('gravel', rectangle(-h, h, -h, h), t.belfry);
  // Belfry: narrower, one tall pointed opening per face, then the slender spire
  for (const [from, to] of square(n)) {
    banded(b, [[t.belfry, t.spire - 0.5, 'brick'], [t.spire - 0.5, t.spire, 'stone']], from, to, [
      { at: n, y: t.belfry + 1, w: 1.5, h: t.spire - t.belfry - 2.2, arch: 'pointed', depth: 0.5, fill: 'shadow', reveal: 'castStone', frame: 0.15, frameLayer: 'castStone' },
    ]);
  }
  b.pyramid('slate', circle(0, 0, n * 1.05, 8, Math.PI / 8), t.spire, [0, t.top, 0]);
  return { height: t.top, collision: [rectangle(-h, h, -h, h).map(([x, z]) => b.toScene(x, z))] };
}

// The bridge beside the clock tower: two upper floors joining McCarthy
// Honors College to Cowlings and Ilium over a broad pointed archway. It spans
// the 15 m gap between the two footprints; how far along the gap it stands
// is judged from one photograph.
const BRIDGE = { x0: 24.0, x1: 39.35, z0: -577.0, z1: -572.0, top: 11.5, arch: 9.6 };
function buildBridge({ layers, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const { x0, x1, z0, z1, top, arch } = BRIDGE;
  const length = x1 - x0;
  const zones = [[0, 7.7, 'castStone'], [7.7, top - 0.7, 'brick'], [top - 0.7, top, 'castStone']];
  const openings = (depth) => [
    { at: length / 2, y: 0, w: arch, h: 7.2, arch: 'pointed', depth, fill: null, reveal: 'castStone' },
    ...row(6, 1, length - 1, { y: 8.2, w: 1.0, h: 1.9, arch: 'pointed', depth: 0.2, reveal: 'castStone', frame: 0.12, frameLayer: 'castStone' }),
  ];
  banded(b, zones, [x0, z1], [x1, z1], openings(z1 - z0)); // toward the plaza; its arch runs right through
  banded(b, zones, [x1, z0], [x0, z0], openings(0.01));
  b.flat('gravel', rectangle(x0, x1, z0, z1), top);
  // The two feet of the arch block walking; the archway is open
  const foot = (length - arch) / 2;
  const ring = (a, c) => rectangle(a, c, z0, z1).map(([x, z]) => b.toScene(x, z));
  return { height: top, collision: [ring(x0, x0 + foot), ring(x1 - foot, x1)], roofs: [{ height: 7, ring: ring(x0, x1) }] };
}

export const VILLAGE_BUILDINGS = Object.fromEntries(['usc/MHC', 'usc/CIC', 'usc/CRC', 'usc/NBC', 'usc/MRC'].map((id) => [id, buildBlock]));
export const VILLAGE_SITES = [
  { id: 'landmark/village-clock-tower', name: 'USC Village clock tower', build: buildTower },
  { id: 'landmark/village-bridge', name: 'USC Village bridge', build: buildBridge },
];
