// USC Village: the residential colleges around the central plaza.
// Built from photographs (see LANDMARKS.md): five-story red brick over a pale
// stone ground floor of pointed arches, with arched windows on the second and
// top floors, steep pale tile roofs around flat roof tops, a clock tower with
// a blue-grey spire over the plaza, and a bridge over an archway beside it.
// Each block keeps its USC footprint at ground level (the shops). Above the
// shops, the 2023-24 LiDAR survey shows open courtyard decks about 6 m up
// inside every block; those outlines (village-courtyards.js) decide where the
// upper floors stand. Gables, bay windows, and stair towers are not modeled.
import { Builder, rectangle, circle } from './kit.js';
import { banded, row } from './kit-walls.js';
import { addFlatRoof } from '../roofs.js';
import { addWalls } from '../walls.js';
import { PALETTE } from './palette.js';
import { VILLAGE_TOWER } from './village-tower.js';
import { VILLAGE_COURTYARDS } from './village-courtyards.js';

const GROUND = 5; // height of the stone arcade on the ground floor
const DECK = 6.2; // height of the courtyard decks above the shops (measured: 5.8-6.8 m)
const FLOOR = 3.3;
const ROOF_INSET = 2.5; // the tile roof slopes inward this far from the eaves...
const ROOF_RISE = 2.4; // ...and rises this much to the flat top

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
  // USC reports these buildings as 70 ft (21.3 m) tall; the footprint data
  // only gives floors x 12 ft. Cowlings and Ilium is recorded as 7 floors, but
  // two of them are the retail parking garage under it, below the street
  // (USC's own move-in guides place that garage "under the Cowlings and Ilium
  // Residential College"); above ground it is the same five-story block as its
  // neighbors, so it is drawn at the same height.
  const top = 21.3;
  record.height = top;
  const measured = VILLAGE_COURTYARDS[record.id];
  const floors = Math.max(1, Math.floor((top - DECK - 0.9) / FLOOR));

  // Ground floor: the whole footprint, with pointed-arch shopfronts
  for (const [outer] of record.polygons) {
    if (Math.abs(signedArea(outer)) < 30) {
      b.prism('stone', outer.map((p) => [p.x, p.z]).reverse(), 0, GROUND, { cap: true }); // free-standing arcade piers
      continue;
    }
    wallsAround(b, [[0, GROUND, 'stone'], [GROUND, DECK, 'brick']], outer, false, (length) => {
      const bays = Math.floor(length / 3.6);
      return bays < 1 ? [] : row(bays, 0.3, length - 0.3, { y: 0, w: 2.5, h: 4.1, arch: 'pointed', depth: 0.35, bars: { across: 2, up: 1 }, barLayer: 'darkFrame' });
    });
    if (!measured) { layers.detail.color = PALETTE.gravel; addFlatRoof(layers.detail, outer, [], DECK, index); }
  }
  if (!measured) return { height: DECK };

  // Courtyard decks on top of the shops
  layers.detail.color = PALETTE.paving;
  for (const rings of measured.decks) {
    const [outer, ...holes] = rings.map(toPoints);
    addFlatRoof(layers.detail, outer, holes, DECK, index);
  }

  // Upper floors: brick with a window on every floor, facing streets and courtyards alike
  const upperZones = [[DECK, top - 0.5, 'brick'], [top - 0.5, top, 'stone']];
  const windows = (length, x, z) => {
    const onPlaza = Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.reach;
    const bays = Math.floor(length / 3.6);
    if (bays < 1) return [];
    const openings = [];
    for (let floor = 0; floor < floors; floor++) {
      // Facing the plaza, the second floor and the top floor have pointed windows
      // (the photographs show only those walls)
      const arched = onPlaza && (floor === 0 || floor === floors - 1) ? { arch: 'pointed', h: 2.1 } : {};
      openings.push(...row(bays * 2, 0.3, length - 0.3, { y: DECK + 0.9 + floor * FLOOR, w: 1.15, h: 1.8, depth: 0.2, reveal: 'castStone', ...arched }));
    }
    return openings;
  };
  // Walls on the street side get real recessed windows. Walls that face a
  // courtyard deck are mostly hidden, so they use the ordinary painted-window
  // brick, which costs far fewer triangles.
  const streetRings = record.polygons.map(([outer]) => outer);
  const onStreet = (a, c) => Math.min(...streetRings.map((ring) => distanceToRing((a.x + c.x) / 2, (a.z + c.z) / 2, ring))) < 0.8;
  for (const polygon of measured.upper) {
    const rings = polygon.map(toPoints);
    rings.forEach((ring, i) => {
      wallsAround(b, upperZones, ring, i > 0, windows, (a, c) => !onStreet(a, c));
      const courtyardSide = ring.map((p, k) => (onStreet(p, ring[(k + 1) % ring.length]) ? '0' : '1')).join('');
      addWalls(layers, ring, i > 0, top, false, index, DECK, courtyardSide);
    });

    // Roof: a steep band of tile sloping in from every eave, around a flat top
    let inset = ROOF_INSET, inner = null;
    for (; inset >= 0.6 && !inner; inset /= 2) {
      const tried = rings.map((ring, i) => offsetRing(ring, inset, i > 0));
      if (tried.every(Boolean)) inner = tried; else continue;
      break;
    }
    if (!inner) {
      layers.detail.color = PALETTE.gravel;
      addFlatRoof(layers.detail, rings[0], rings.slice(1), top, index);
      continue;
    }
    const rise = ROOF_RISE * (inset / ROOF_INSET);
    const slope = Math.hypot(inset, rise);
    rings.forEach((ring, r) => {
      let along = 0;
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const length = Math.hypot(ring[j].x - ring[i].x, ring[j].z - ring[i].z);
        layers.detail.color = PALETTE.villageTile; // pale tile, as in the photographs (not the campus's red clay)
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
  }
  return { height: top + ROOF_RISE };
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
