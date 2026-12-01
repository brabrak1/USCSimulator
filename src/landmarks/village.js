// USC Village: the residential colleges around the central plaza.
// Built from photographs (see LANDMARKS.md): five-story red brick over a pale
// stone ground floor of pointed arches, steep red tile roofs, and a clock
// tower with a spire over the plaza. Each building keeps its USC footprint;
// only the outside treatment changes. Upper-floor courtyards, gables and bay
// windows are not modeled.
import { Builder, rectangle, circle } from './kit.js';
import { wall, banded, row } from './kit-walls.js';
import { addInsetRoof } from '../roofs.js';
import { VILLAGE_TOWER } from './village-tower.js';

const GROUND = 5; // height of the stone ground floor
const FLOOR = 3.3;

function signedArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return sum / 2;
}

// Drops corners that barely change the outline, so the roof has clean edges
function simplify(ring, tolerance) {
  const keep = ring.filter((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length];
    const length = Math.hypot(c.x - a.x, c.z - a.z) || 1;
    return Math.abs((p.x - a.x) * (c.z - a.z) - (p.z - a.z) * (c.x - a.x)) / length > tolerance;
  });
  return keep.length >= 4 ? keep : ring;
}

function buildBlock({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // works straight in scene meters
  // USC reports these buildings as 70 ft (21.3 m) tall; the footprint data
  // only gives floors x 12 ft. Cowlings and Ilium keeps its recorded 7 floors.
  const top = record.code === 'CRC' ? record.height : 21.3;
  const floors = Math.max(1, Math.floor((top - GROUND - 0.6) / FLOOR));
  const zones = [[0, GROUND - 0.4, 'stone'], [GROUND - 0.4, GROUND, 'stone'], [GROUND, top - 0.5, 'brick'], [top - 0.5, top, 'stone']];

  for (const [outer] of record.polygons) {
    // Walk the outline so that the outside is on the right of each wall
    const ring = signedArea(outer) > 0 ? [...outer].reverse() : outer;
    if (Math.abs(signedArea(outer)) < 30) {
      // Free-standing piers of the arcades
      b.prism('stone', ring.map((p) => [p.x, p.z]).reverse(), 0, GROUND, { cap: true });
      continue;
    }
    for (let i = 0; i < ring.length; i++) {
      const from = [ring[i].x, ring[i].z], to = [ring[(i + 1) % ring.length].x, ring[(i + 1) % ring.length].z];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const bays = Math.floor(length / 3.6);
      const openings = [];
      if (bays >= 1) {
        // Pointed-arch shopfronts below, plain windows on every floor above
        openings.push(...row(bays, 0.3, length - 0.3, { y: 0, w: 2.5, h: 4.1, arch: 'pointed', depth: 0.35, bars: { across: 2, up: 1 }, barLayer: 'darkFrame' }));
        for (let floor = 0; floor < floors; floor++) {
          openings.push(...row(bays * 2, 0.3, length - 0.3, { y: GROUND + 0.9 + floor * FLOOR, w: 1.15, h: 1.8, depth: 0.2, reveal: 'castStone' }));
        }
      }
      banded(b, [[0, GROUND, 'stone'], ...zones.slice(2)], from, to, openings);
    }
    // Steep tile roof rising from the eaves to a flat top
    const eave = simplify(outer, 1.2);
    if (!addInsetRoof(layers.roof, eave, top, index, 4, 1.0)) b.flat('roof', outer.map((p) => [p.x, p.z]), top);
  }
  return { height: top };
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
  b.pyramid('darkStone', circle(0, 0, n * 1.05, 8, Math.PI / 8), t.spire, [0, t.top, 0]);
  return { height: t.top, collision: [rectangle(-h, h, -h, h).map(([x, z]) => b.toScene(x, z))] };
}

export const VILLAGE_BUILDINGS = Object.fromEntries(['usc/MHC', 'usc/CIC', 'usc/CRC', 'usc/NBC', 'usc/MRC'].map((id) => [id, buildBlock]));
export const VILLAGE_SITES = [{ id: 'landmark/village-clock-tower', name: 'USC Village clock tower', build: buildTower }];
