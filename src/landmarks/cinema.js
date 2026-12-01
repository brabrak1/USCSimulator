// The School of Cinematic Arts complex: six buildings (USC codes SCA, SCB,
// SCC, SCE, SCI, SCX) in one Mediterranean style. Built from the photographs
// and site plan in "Additional Source Imagery/SCA images" (see LANDMARKS.md),
// USC's footprints, the 2024 aerial photo, and LiDAR heights.
//   * Every building: creamy-beige plaster over a pale stone ground floor
//     and a red stone base course, round-arched openings at ground level,
//     rectangular windows above, small arched windows under the eaves, and a
//     hipped clay tile roof (the aerial photo shows tile hips on all six).
//   * The main building (SCA) is two blocks either side of a courtyard about
//     26 x 22 m. In the courtyard: paving with ring-shaped bands, a ring of
//     flowers, and the round fountain that carries the Douglas Fairbanks
//     statue (fountains.js and statues.js). An open three-arch pavilion
//     closes the courtyard's north side; a square tower rises at its
//     south-west corner (survey: 27.7 m).
// Window counts and floor heights are estimates. Only the main courtyard is
// in the photographs; the other five buildings get the shared treatment and
// nothing else. Balconies, the upper loggias, and the pergolas are not modeled.
import { Builder, rectangle, circle } from './kit.js';
import { banded, row } from './kit-walls.js';
import { addRoof } from '../roofs.js';
import { wallsAround } from './village.js';
import { CAMPUS_GRID } from './campus-grid.js';

// Height of the eaves (survey: main roof level, less the roof's own rise)
const EAVES = { 'usc/SCA': 20.2, 'usc/SCB': 15.6, 'usc/SCC': 12.4, 'usc/SCE': 12.2, 'usc/SCI': 17.2, 'usc/SCX': 10.4 };
const RISE = 3.6, GROUND = 4.8, FLOOR = 4.0;

function openingsFor(top) {
  const floors = Math.max(1, Math.floor((top - GROUND - 0.6) / FLOOR));
  return (length) => {
    const bays = Math.floor(length / 4.4);
    if (bays < 1) return [];
    const list = row(bays, 0.5, length - 0.5, { y: 0, w: 2.3, h: 3.7, arch: 'round', depth: 0.45, reveal: 'stuccoStone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' });
    for (let floor = 0; floor < floors; floor++) {
      const last = floor === floors - 1 && floors > 1;
      list.push(...row(bays, 0.5, length - 0.5, last
        ? { y: GROUND + floor * FLOOR + 1.0, w: 1.2, h: 1.9, arch: 'round', depth: 0.25, reveal: 'stucco' }
        : { y: GROUND + floor * FLOOR + 0.9, w: 1.4, h: 2.2, depth: 0.25, reveal: 'stucco', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' }));
    }
    return list;
  };
}

export function buildCinema({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // straight in scene meters
  const eave = EAVES[record.id] ?? record.height - RISE;
  let height = eave + RISE;
  for (const [outer, ...holes] of record.polygons) {
    // The roof first: it decides how high the walls must reach
    const roofed = addRoof(layers.roof, layers.brick, outer, holes, 'hipped', eave, RISE, index);
    const top = roofed.wallTop;
    height = Math.max(height, top + (roofed.pitched ? RISE : 0));
    const zones = [[0, 0.9, 'redStone'], [0.9, GROUND, 'stuccoStone'], [GROUND, top - 0.5, 'stucco'], [top - 0.5, top, 'stuccoStone']];
    wallsAround(b, zones, outer, false, openingsFor(top));
    for (const hole of holes) wallsAround(b, zones, hole, true, openingsFor(top));
  }
  return { height };
}

// ----- The main courtyard (campus grid meters: x north, z east) -----
export const SCA_FOUNTAIN = { x: 234.2, z: -230.4 }; // middle of USC's fountain outline
const PAVILION = { x0: 250.2, x1: 256.2, z0: -236.4, z1: -222.4, top: 6.0 }; // survey: 7.4-8.2 m with its roof
const TOWER = { x0: 218.6, x1: 224.4, z0: -245.6, z1: -239.8, from: 18, shaft: 24.6, top: 27.7 };
const YARD = { x0: 225.2, x1: 250.2, z0: -241.6, z1: -218.6 };

function buildCourtyard({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const { x: cx, z: cz } = SCA_FOUNTAIN;
  // Paving: pale stone with two red rings around the fountain (rings do not overlap, so nothing flickers)
  const ring = (layer, r0, r1) => {
    const inner = circle(cx, cz, r0, 32), outer = circle(cx, cz, r1, 32);
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32;
      b.quad(layer, [inner[i][0], 0.03, inner[i][1]], [outer[i][0], 0.03, outer[i][1]], [outer[j][0], 0.03, outer[j][1]], [inner[j][0], 0.03, inner[j][1]], [0, 1, 0]);
    }
  };
  ring('paving', 4.3, 6.2); ring('redStone', 6.2, 6.7); ring('paving', 6.7, 9.3); ring('redStone', 9.3, 9.8); ring('paving', 9.8, 10.8);
  // The ring of flowers around the basin, behind a low kerb: red and gold by turns
  const petals = circle(cx, cz, 4.1, 24), stems = circle(cx, cz, 2.9, 24);
  for (let i = 0; i < 24; i++) {
    const j = (i + 1) % 24;
    b.quad(i % 3 === 0 ? 'gold' : 'cardinal', [stems[i][0], 0.34, stems[i][1]], [petals[i][0], 0.22, petals[i][1]], [petals[j][0], 0.22, petals[j][1]], [stems[j][0], 0.34, stems[j][1]], [0, 1, 0]);
  }
  b.loft('redStone', circle(cx, cz, 4.3, 24).map(([x, z]) => [x, 0, z]), circle(cx, cz, 4.1, 24).map(([x, z]) => [x, 0.28, z]));

  // The open pavilion on the north side: three arches each way under a tile roof
  const p = PAVILION, width = p.z1 - p.z0;
  const arches = (depth) => row(3, 0.7, width - 0.7, { y: 0, w: 3.2, h: 4.6, arch: 'round', depth, fill: null, reveal: 'stuccoStone' });
  const zones = [[0, 0.9, 'redStone'], [0.9, p.top, 'stucco']];
  banded(b, zones, [p.x1, p.z1], [p.x1, p.z0], arches(p.x1 - p.x0)); // north face; its arches run right through
  banded(b, zones, [p.x0, p.z0], [p.x0, p.z1], arches(0.01));
  banded(b, zones, [p.x0, p.z1], [p.x1, p.z1], []);
  banded(b, zones, [p.x1, p.z0], [p.x0, p.z0], []);
  // Closed eaves: the roof is seen from underneath by anyone walking through
  b.hipRoof(p.x0, p.x1, p.z0, p.z1, p.top, 1.7, { overhang: 0.9, soffit: 'stuccoStone', fascia: 0.3 });
  const piers = [0, 1, 2, 3].map((i) => {
    const z = p.z0 + (i === 0 ? 0 : i === 3 ? width - 1.25 : 0.7 + ((width - 1.4) / 3) * i - 0.62);
    return rectangle(p.x0, p.x1, z, z + 1.25).map(([x, zz]) => b.toScene(x, zz));
  });

  // The tower at the south-west corner: plaster shaft above the roofs, an open arched top, tile cap
  const t = TOWER, side = t.x1 - t.x0;
  const faces = [[[t.x0, t.z1], [t.x1, t.z1]], [[t.x1, t.z1], [t.x1, t.z0]], [[t.x1, t.z0], [t.x0, t.z0]], [[t.x0, t.z0], [t.x0, t.z1]]];
  for (const [from, to] of faces) {
    banded(b, [[t.from, t.shaft - 0.4, 'stucco'], [t.shaft - 0.4, t.shaft, 'stuccoStone']], from, to, row(3, 0.6, side - 0.6, { y: t.shaft - 3.4, w: 1.0, h: 2.4, arch: 'round', depth: 0.6, fill: 'shadow', reveal: 'stuccoStone' }));
  }
  b.hipRoof(t.x0, t.x1, t.z0, t.z1, t.shaft, t.top - t.shaft - 0.25, { overhang: 0.7, soffit: 'stuccoStone' });
  return { height: t.top, collision: piers, roofs: [{ height: p.top, ring: rectangle(p.x0, p.x1, p.z0, p.z1).map(([x, z]) => b.toScene(x, z)) }] };
}

export const CINEMA_BUILDINGS = Object.fromEntries(Object.keys(EAVES).map((id) => [id, buildCinema]));
export const CINEMA_SITES = [{ id: 'landmark/sca-courtyard', name: 'School of Cinematic Arts courtyard', build: buildCourtyard }];
export { YARD as SCA_COURTYARD };
