// Dr. Verna and Peter Dauterive Hall (USC code VPD). Built from the images
// in "Additional Source Imagery/VPD Images" (two photographs and two
// architect's renderings; see LANDMARKS.md), USC's footprint, the aerial
// photo, and LiDAR heights.
//   * A brick block about 40 x 48 m and 23.5 m to the eaves, with a band of
//     clay tile roof round a flat top (aerial photo).
//   * Three bands, as in the photographs: a two-story base of brick striped
//     with pale stone, over round-arched openings; a tall middle of giant
//     arched windows in pale stone surrounds; a top floor that is a row of
//     small arched windows. Stone cornices divide them.
//   * South front: a pale stone tower (survey: 30.9 m) with the arched main
//     door at its foot.
//   * North side: a courtyard open to the north (survey: 11 m wide), with a
//     glazed bay of three tall arches at the back, a stone entrance block
//     lettered with the hall's name, a stair up each side of it, and a
//     terrace block either side (14.4 m).
//   * East side: a one-story arcade with a tile roof (survey: 5.3 m),
//     which OpenStreetMap maps as a separate building.
// The west wall is not in any image and repeats the east wall. Carved
// panels, pergolas on the terraces, and railings are not modeled.
import { Builder, rectangle } from './kit.js';
import { wall, banded, row, stripes } from './kit-walls.js';
import { addRoof } from '../roofs.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { boxSolid, openingPassages, passage } from './kit-solids.js';
import { signedArea } from './village.js';

const S = -108.5, N = -68.2, W = 199.8, E = 247.8; // the block (x south-north, z west-east)
const COURT = { south: -78, z0: 218.5, z1: 229.5 }; // open to the north
const TERRACE = { z0: 212, z1: 236, top: 14.4 }; // lower blocks either side of the courtyard
const BASE = 7.6, MAIN = 19.6, EAVE = 23.5, RISE = 2.9;
const TOWER = { x0: -109.3, x1: -102.2, z0: 230.0, z1: 237.1, shaft: 27.6, top: 31 };
const ARCADE_TOP = 4.7; // survey: 5.3 m with its roof

const zonesTo = (top) => [[0, 0.8, 'stone'], [0.8, BASE - 0.5, 'brick'], [BASE - 0.5, BASE, 'stone'], [BASE, MAIN - 0.5, 'brick'], [MAIN - 0.5, MAIN, 'stone'], [MAIN, top - 0.4, 'brick'], [top - 0.4, top, 'stone']];
const giant = (at, w = 4.0) => ({ at, y: BASE + 0.9, w, h: MAIN - BASE - 2.1, arch: 'round', depth: 0.45, reveal: 'castStone', frame: 0.5, frameLayer: 'castStone', fill: 'glass', bars: { across: 3, up: 4 }, barLayer: 'castStone', barWidth: 0.14 });
const groundArch = (at) => ({ at, y: 0, w: 2.7, h: 4.3, arch: 'round', depth: 0.5, reveal: 'castStone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' });
const topRow = (length, top) => (top > MAIN + 2 ? row(Math.max(2, Math.floor(length / 2.1)), 0.7, length - 0.7, { y: MAIN + 0.9, w: 0.95, h: 2.1, arch: 'round', depth: 0.3, reveal: 'castStone', frame: 0.14, frameLayer: 'castStone' }) : []);

// One wall in the building's three bands. giants: where the giant arches stand; skip: [s0, s1] left plain.
function facade(b, from, to, top, giants, { ground = giants, width } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const openings = [...giants.map((at) => giant(at, width)), ...ground.map(groundArch), ...topRow(length, top)];
  banded(b, zonesTo(top), from, to, openings);
  stripes(b, 'castStone', from, to, [4.9, 5.8, 6.6], 0.42, openings); // the striped upper part of the base
}

export function buildDauterive({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  // The tall part: a C open to the north. Roof first; it sets the wall height.
  const tall = [[S, W], [S, E], [N, E], [N, TERRACE.z1], [COURT.south, TERRACE.z1], [COURT.south, TERRACE.z0], [N, TERRACE.z0], [N, W]];
  const roofed = addRoof(layers.roof, layers.brick, tall.map(([x, z]) => b.toScene(x, z)), [], 'hipped', EAVE, RISE, index);
  const top = roofed.wallTop;
  const long = E - W, deep = N - S;
  // South front: three giant arches west of the tower, one east of it
  facade(b, [S, W], [S, E], top, [5.4, 15, 24.6, 43.2], { ground: [5.4, 10.2, 15, 19.8, 24.6, 40.6, 45.4] });
  // East and west sides: narrower arched windows (the west side is a guess)
  const side = [0, 1, 2, 3, 4, 5, 6].map((i) => 4.2 + i * 5.3);
  facade(b, [S, E], [N, E], top, side, { width: 2.3, ground: [] });
  facade(b, [N, W], [S, W], top, side, { width: 2.3 });
  // North: the two wing ends, then the walls round the courtyard
  facade(b, [N, E], [N, TERRACE.z1], top, [(E - TERRACE.z1) / 2]);
  facade(b, [N, TERRACE.z0], [N, W], top, [(TERRACE.z0 - W) / 2]);
  wall(b, 'brick', [N, TERRACE.z1], [COURT.south, TERRACE.z1], TERRACE.top, top);
  wall(b, 'brick', [COURT.south, TERRACE.z0], [N, TERRACE.z0], TERRACE.top, top);
  const back = TERRACE.z1 - TERRACE.z0;
  banded(b, zonesTo(top), [COURT.south, TERRACE.z1], [COURT.south, TERRACE.z0], [
    ...row(3, back / 2 - 5.4, back / 2 + 5.4, { y: 5.4, w: 3.0, h: 12.6, arch: 'round', depth: 0.4, reveal: 'castStone', frame: 0.3, frameLayer: 'castStone', fill: 'glassLight', bars: { across: 2, up: 5 }, barLayer: 'darkFrame' }),
    ...row(5, back / 2 - 5.4, back / 2 + 5.4, { y: MAIN + 0.9, w: 1.2, h: 2.1, arch: 'round', depth: 0.3, reveal: 'castStone', frame: 0.14, frameLayer: 'castStone' }),
  ]);
  b.sign('Dr. VERNA and PETER DAUTERIVE HALL', [COURT.south, COURT.z1 - 0.6], [COURT.south, COURT.z0 + 0.6], 18.55, 19.05, '#B08A3C');

  // Terrace blocks either side of the courtyard: striped base, pale parapet
  for (const [z0, z1] of [[TERRACE.z0, COURT.z0], [COURT.z1, TERRACE.z1]]) {
    const zones = [[0, 0.8, 'stone'], [0.8, BASE - 0.5, 'brick'], [BASE - 0.5, BASE, 'stone'], [BASE, TERRACE.top - 1.2, 'castStone'], [TERRACE.top - 1.2, TERRACE.top, 'limestone']];
    const faces = [[[N, z1], [N, z0]], [[COURT.south, z1 === COURT.z0 ? z1 : z0], [N, z1 === COURT.z0 ? z1 : z0]]];
    banded(b, zones, faces[0][0], faces[0][1], [groundArch((z1 - z0) / 2), { at: (z1 - z0) / 2, y: BASE + 0.8, w: 3.2, h: 3.2, depth: 0.6, fill: 'shadow', reveal: 'castStone' }]);
    stripes(b, 'castStone', faces[0][0], faces[0][1], [4.9, 5.8, 6.6], 0.42, [groundArch((z1 - z0) / 2)]);
    // The side facing into the courtyard (outside is toward the courtyard's middle)
    const inner = z1 === COURT.z0 ? [[COURT.south, z1], [N, z1]] : [[N, z0], [COURT.south, z0]];
    banded(b, zones, inner[0], inner[1], []);
    stripes(b, 'castStone', inner[0], inner[1], [4.9, 5.8, 6.6], 0.42);
    b.flat('paving', rectangle(COURT.south, N, z0, z1), TERRACE.top - 1.0);
  }

  // Entrance block in the courtyard, lettered with the name, and a stair up each side of it
  const e = { x0: COURT.south, x1: -70.2, z0: COURT.z0 + 1.8, z1: COURT.z1 - 1.8, top: 5.0 };
  wall(b, 'limestone', [e.x1, e.z1], [e.x1, e.z0], 0, e.top, [{ at: (e.z1 - e.z0) / 2, y: 0, w: 2.6, h: 3.1, depth: 0.5, fill: 'gold', reveal: 'limestone', bars: { across: 2, up: 2 }, barLayer: 'door' }]);
  wall(b, 'limestone', [e.x0, e.z1], [e.x1, e.z1], 0, e.top);
  wall(b, 'limestone', [e.x1, e.z0], [e.x0, e.z0], 0, e.top);
  b.flat('paving', rectangle(e.x0, e.x1, e.z0, e.z1), e.top);
  b.sign('Dr. VERNA and PETER DAUTERIVE HALL', [e.x1, e.z1 - 0.5], [e.x1, e.z0 + 0.5], 3.75, 4.2, '#5A5248');
  const steps = 28, run = (N - 0.6 - e.x0 - 1.2) / steps;
  for (const [z0, z1] of [[COURT.z0, e.z0], [e.z1, COURT.z1]]) {
    for (let i = 0; i < steps; i++) b.box('limestone', N - 0.6 - (i + 1) * run, N - 0.6 - i * run, 0, ((i + 1) * e.top) / steps, z0, z1, { skip: 'left' });
    b.box('limestone', e.x0, e.x0 + 1.2, 0, e.top, z0, z1, { skip: 'left' });
  }
  // A guard rail along the front of the deck over the entrance (not in the
  // images, which do not show the deck's edge; a rail is assumed)
  b.box('darkFrame', e.x1 - 0.12, e.x1 - 0.04, e.top + 0.95, e.top + 1.03, e.z0, e.z1, { bottom: true });
  for (let z = e.z0; z <= e.z1 + 0.01; z += (e.z1 - e.z0) / 6) b.box('darkFrame', e.x1 - 0.11, e.x1 - 0.05, e.top, e.top + 0.95, z - 0.03, z + 0.03);

  // The tower on the south front: pale stone, arched door at its foot, open arched top, tile cap
  const t = TOWER, tw = t.z1 - t.z0;
  const towerFaces = [[[t.x0, t.z0], [t.x0, t.z1]], [[t.x0, t.z1], [t.x1, t.z1]], [[t.x1, t.z1], [t.x1, t.z0]], [[t.x1, t.z0], [t.x0, t.z0]]];
  towerFaces.forEach(([from, to], i) => {
    wall(b, 'limestone', from, to, i === 0 ? 0 : EAVE - 4, t.shaft, [
      ...(i === 0 ? [{ at: tw / 2, y: 0, w: 3.4, h: 6.2, arch: 'round', depth: 1.2, fill: 'shadow', reveal: 'castStone' }, { at: tw / 2, y: 9, w: 3.2, h: 8.6, arch: 'round', depth: 0.4, reveal: 'castStone', bars: { across: 3, up: 4 }, barLayer: 'castStone', barWidth: 0.12 }] : []),
      ...row(4, 0.7, tw - 0.7, { y: t.shaft - 3.6, w: 0.9, h: 2.5, arch: 'round', depth: 0.5, fill: 'shadow', reveal: 'castStone' }),
    ]);
  });
  b.hipRoof(t.x0, t.x1, t.z0, t.z1, t.shaft, t.top - t.shaft - 0.3, { overhang: 0.8, soffit: 'castStone', fascia: 0.3 });

  // Walking, from the drawing's own measurements (USC's footprint, used
  // before, lies about 2 m north of the drawn south front, so it blocked a
  // strip of open ground in front of the hall and let a body into the
  // facade). The block is solid except the courtyard, which is open; the
  // tower stands out from the south front. Each stair is a slope touching
  // the front edge of every step; the stairs meet on the deck over the
  // entrance block. The deck's front rail stops a body on the deck (it can
  // be jumped, to drop 5 m to the courtyard), and the block itself cannot be
  // entered from the ground because its deck stands 5 m above it.
  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const collision = [
    boxSolid(b, S, N, W, COURT.z0), boxSolid(b, S, N, COURT.z1, E), boxSolid(b, S, COURT.south, COURT.z0, COURT.z1),
    boxSolid(b, t.x0, t.x1, t.z0, t.z1),
    boxSolid(b, e.x1 - 0.12, e.x1 - 0.04, e.z0, e.z1, e.top, e.top + 1.03),
  ];
  const foot = N - 0.6, head = foot - steps * run; // where each stair starts and where it reaches the deck
  const walk = [
    { ring: scene(rectangle(e.x0, e.x1, e.z0, e.z1)), y: e.top },
    ...[[COURT.z0, e.z0], [e.z1, COURT.z1]].flatMap(([z0, z1]) => [
      { ring: scene(rectangle(head, foot + run, z0, z1)), ramp: { from: b.toScene(foot + run, (z0 + z1) / 2), to: b.toScene(head + run, (z0 + z1) / 2), y0: 0, y1: e.top } },
      { ring: scene(rectangle(e.x0, head + run, z0, z1)), y: e.top },
    ]),
  ];
  // Crossings to check: along the open ground in front of the south front (blocked before, by USC's
  // footprint), past the tower; and into the front itself, which stays solid
  const passages = [
    passage(b, 'Dauterive south front, along the hall to the tower', [S - 1.4, W + 1], [S - 1.4, t.z0 - 1.5]),
    passage(b, 'Dauterive south front, past the tower', [t.x0 - 1.4, t.z0 - 1.5], [t.x0 - 1.4, t.z1 + 1.5]),
    passage(b, 'Dauterive south front wall', [S - 2, W + 10], [S + 2, W + 10], 0, 'blocked'),
    passage(b, 'Dauterive tower', [t.x0 - 2, (t.z0 + t.z1) / 2 + 2.5], [t.x0 + 2, (t.z0 + t.z1) / 2 + 2.5], 0, 'blocked'),
  ];
  return { height: top + (roofed.pitched ? RISE : 0), collision, walk, passages };
}

// The one-story arcade along the east side. OpenStreetMap maps it as its
// own long building (way/442277392) and gives it 16.4 m; the survey shows
// about 5.3 m, and the photograph shows brick arches under a tile roof.
export function buildDauteriveArcade({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // straight in scene meters
  const THICK = 0.5, ARCH = 3.6, collision = [], ceilings = [], passages = [];
  // Where the mapped footpath along the arcade passes through its two end walls (scene meters):
  // the opening in each is placed there instead of in the wall's middle
  const GATES = [[170.22, 212.91], [207.2, 143.85]];
  for (const [outer, ...holes] of record.polygons) {
    const roofed = addRoof(layers.roof, layers.brick, outer, holes, 'hipped', ARCADE_TOP, 1.2, index);
    const zones = [[0, roofed.wallTop, 'brick']]; // the stone base is added between the arches, below
    const arch = { y: 0, w: ARCH, h: 3.5, arch: 'round', fill: null, reveal: 'brick' };
    // Open arches: the walk under the roof is a real passage (photograph
    // "VPD Images/images.jpg"; the map draws a footpath along its length).
    // Each wall is drawn from outside and from inside, half a meter apart.
    const clockwise = signedArea(outer) > 0, ring = clockwise ? [...outer].reverse() : outer;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], from = [p.x, p.z], to = [q.x, q.z];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (length < 0.05) continue;
      const bays = Math.floor(length / 5.2);
      const ux = (to[0] - from[0]) / length, uz = (to[1] - from[1]) / length;
      let openings = bays < 1 ? [] : row(bays, 0.6, length - 0.6, { ...arch, depth: THICK });
      for (const [gx, gz] of GATES) {
        const along = (gx - from[0]) * ux + (gz - from[1]) * uz, off = Math.abs((gx - from[0]) * uz - (gz - from[1]) * ux);
        if (off > 0.8 || along < ARCH / 2 + 0.3 || along > length - ARCH / 2 - 0.3) continue;
        openings = [...openings.filter((o) => Math.abs(o.at - along) >= ARCH + 0.4), { ...arch, depth: THICK, at: along }].sort((p, q) => p.at - q.at);
      }
      banded(b, zones, from, to, openings);
      passages.push(...openingPassages(b, from, to, openings, THICK, { name: `Dauterive arcade, side ${i + 1}, arch`, inner: 0.9 }));
      banded(b, zones, to, from, openings.map((o) => ({ ...o, at: length - o.at, depth: 0.02 })), { inset: -THICK });
      // Walking: the wall between the arches blocks; the arches are open
      const inx = uz, inz = -ux; // inward: the left of from -> to
      const piece = (s0, s1) => { if (s1 - s0 > 0.05) collision.push([[s0, 0], [s1, 0], [s1, THICK], [s0, THICK]].map(([s, t]) => ({ x: from[0] + ux * s + inx * t, z: from[1] + uz * s + inz * t }))); };
      // ...and carries the stone base, outside and inside
      const base = (s0, s1) => {
        if (s1 - s0 < 0.05) return;
        const p0 = [from[0] + ux * s0, from[1] + uz * s0], p1 = [from[0] + ux * s1, from[1] + uz * s1];
        wall(b, 'stone', p0, p1, 0, 0.8, [], { inset: -0.03 });
        wall(b, 'stone', p1, p0, 0, 0.8, [], { inset: -THICK - 0.03 });
      };
      let s = 0;
      for (const o of openings) { piece(s, o.at - ARCH / 2); base(s, o.at - ARCH / 2); s = o.at + ARCH / 2; }
      piece(s, length); base(s, length);
    }
    // The underside of the roof, seen from the walk
    b.flat('castStone', outer.map((p) => [p.x, p.z]), roofed.wallTop - 0.02, -1);
    ceilings.push({ ring: outer, height: roofed.wallTop });
  }
  // roofs: so no tree stands under the roof
  return { height: ARCADE_TOP + 1.2, collision, ceilings, roofs: ceilings, passages };
}
