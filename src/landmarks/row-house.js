// The houses along West 28th Street: one builder, given each house's own
// exterior (row-houses.js) and its measured boxes (row-house-blocks.js, from
// the footprint and the LiDAR survey). Works in campus-grid meters: x runs
// north (away from campus), z runs east along the street. A house on the
// north side faces down x; one on the south side faces up x.
//
// Each box is a closed block: walls with recessed windows on every exposed
// face, then a flat roof inside a cornice, or a hipped or gabled roof with
// closed eaves, so boxes meet cleanly where they touch. The front is then
// dressed from the photographs (row-house-parts.js). Walking is blocked by the
// boxes, columns, posts, and fences; porch floors and steps can be stood on.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { ROW_HOUSE_BLOCKS } from './row-house-blocks.js';
import { portico, rotunda, gallery, canopy, panel, dormers, frontGable, lettering, stacked, fence, rail } from './row-house-parts.js';

const STREET_28TH = 889; // grid x of West 28th Street's center line
const FLOOR = 3.2; // one story, meters

// spec: see row-houses.js. Returns a landmark builder.
export function rowHouse(spec) {
  return function build({ layers, record, index }) {
    const g = new Builder(layers, CAMPUS_GRID, index);
    const raw = (ROW_HOUSE_BLOCKS[record.id] ?? []).filter((b) => b.mid > 1.8 && !(spec.skipBoxes ?? []).includes(ROW_HOUSE_BLOCKS[record.id].indexOf(b))); // boxes measured at ground level are yards
    const boxes = snap(raw, spec.snapEdges ?? 0.75);
    const cx = (Math.min(...boxes.map((b) => b.x0)) + Math.max(...boxes.map((b) => b.x1))) / 2;
    const facing = spec.facing ?? (cx > STREET_28TH ? -1 : 1); // -1: the front looks down x (the north side)
    const solids = shape(boxes, spec);
    const front = mainFront(solids, facing);
    const face = facing < 0 ? front.x0 : front.x1;
    const doorZ = spec.doorAt ?? (front.z0 + front.z1) / 2;
    const walk = [], collision = solids.map((s) => scene(g, rectangle(s.x0, s.x1, s.z0, s.z1)));

    for (const s of solids) {
      const others = solids.filter((o) => o !== s);
      for (const [from, to, side] of faces(s)) {
        if (covered(s, side, others)) continue; // against an equal or taller box: inside the house
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const isFront = s === front && side === (facing < 0 ? 'x0' : 'x1');
        const doorAlong = isFront && spec.door !== false ? (side === 'x0' ? doorZ - s.z0 : s.z1 - doorZ) : null;
        const openings = windows(spec, s, length, doorAlong, isFront);
        banded(g, spec, from, to, s.top, openings);
        details(g, spec, from, to, s, openings, isFront);
      }
      cap(g, spec, s);
      if (spec.roofRail && s === front) roofRail(g, spec, s);
    }

    // The front, dressed from the photographs
    const add = (r) => { if (!r) return; collision.push(...(r.blocks ?? [])); walk.push(...(r.walk ?? [])); };
    for (const p of [].concat(spec.porch ?? [])) {
      const w = p.w ?? Math.min(front.z1 - front.z0 - 1, 7);
      const z0 = p.z0 ?? (p.at ?? doorZ) - w / 2, z1 = p.z1 ?? (p.at ?? doorZ) + w / 2;
      add(p.kind === 'rotunda' ? rotunda(g, spec, face, facing, { ...p, at: p.at ?? doorZ }) : portico(g, spec, face, facing, { height: Math.min(front.top - 0.4, 3.0), ...p, z0, z1 }));
    }
    if (spec.gallery) add(gallery(g, spec, front, facing, spec.gallery));
    for (const c of [].concat(spec.canopy ?? [])) canopy(g, spec, face, facing, { at: doorZ, ...c });
    for (const p of [].concat(spec.panel ?? [])) panel(g, spec, face, facing, { at: doorZ, ...p });
    if (spec.dormers && front.roof !== 'flat') dormers(g, spec, front, facing, spec.dormers);
    if (spec.frontGable && front.roof !== 'flat') frontGable(g, spec, front, facing, { at: doorZ, ...spec.frontGable });
    // Where letters go along the front: over the door, offset from it, or near the east end ('east')
    const along = (v) => (v === 'east' ? front.z1 - 3 : v === 'west' ? front.z0 + 3 : doorZ + (v ?? 0));
    if (spec.letters) lettering(g, spec.letters, face + facing * (spec.lettersOut ?? 0.06), along(spec.lettersZ), Math.min(front.z1 - front.z0 - 1, spec.letters.length * (spec.lettersSize ?? 0.8) * 1.15), spec.lettersAt, spec.lettersAt + (spec.lettersSize ?? 0.8), facing, spec.lettersColor, spec.lettersFont);
    if (spec.stacked) stacked(g, face, facing, { ...spec.stacked, at: along(spec.stacked.at) }, spec.lettersColor, spec.lettersFont);
    if (spec.balconettes) balconettes(g, spec, front, facing);
    if (spec.fence) {
      const z0 = Math.min(...solids.map((s) => s.z0)) - (spec.fence.extend ?? 0.5), z1 = Math.max(...solids.map((s) => s.z1)) + (spec.fence.extend ?? 0.5);
      const lot = facing < 0 ? Math.min(...solids.map((s) => s.x0)) : Math.max(...solids.map((s) => s.x1));
      const line = spec.fence.x ?? (facing < 0 ? 895 : 883); // the lot line, a little back from the sidewalk
      collision.push(...fence(g, lot, facing, spec.fence.z0 ?? z0, spec.fence.z1 ?? z1, { at: doorZ, ...spec.fence, offset: facing * (line - lot) }));
    }
    if (spec.chimney) { const c = spec.chimney, s = front; g.box(c.layer ?? 'brick', c.x - 0.5, c.x + 0.5, s.top - 0.5, s.top + s.rise + 1.0, c.z - 0.7, c.z + 0.7, { topLayer: 'darkStone' }); }
    return { height: Math.max(...solids.map((s) => s.top + s.rise)), collision, walk };
  };
}

// Heights and roofs for each box. A pitched roof's average height is about
// its eave plus half its rise, so the LiDAR's middle height over the box
// gives the eave once the rise is known (its percentiles would put the eave
// too high on a steep roof).
function shape(boxes, spec) {
  const out = boxes.map((b) => {
    const low = b.part === 'low';
    const roof = low ? (spec.lowRoof ?? 'flat') : spec.roof === 'auto' ? (b.sloping > 0.5 ? 'hipped' : 'flat') : spec.roof;
    const half = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2;
    const rise = roof === 'flat' || low ? 0 : Math.max(0.8, Math.min(half * (spec.pitch ?? 0.6), spec.maxRise ?? 4));
    const top = low ? (spec.lowWall ?? Math.max(2.8, Math.min(4.2, b.mid))) : roof === 'flat' ? b.mid : b.mid - rise / 2;
    return { ...b, roof, rise, top };
  });
  // Main boxes within a story of each other share one eave height (or the one the spec gives)
  const mains = out.filter((b) => b.part === 'main');
  const eave = spec.wall ?? median(mains.map((b) => b.top));
  for (const b of mains) if (spec.wall !== undefined || Math.abs(b.top - eave) < (spec.snap ?? 1.4)) b.top = eave;
  for (const b of out) if (b.roof !== 'flat') {
    const across = b.part === 'main' && spec.ridge ? (spec.ridge === 'z' ? b.x1 - b.x0 : b.z1 - b.z0) : Math.min(b.x1 - b.x0, b.z1 - b.z0);
    b.rise = Math.max(0.8, Math.min((across / 2) * (spec.pitch ?? 0.6), spec.maxRise ?? 4));
  }
  return out;
}

// Box edges closer than `within` meters are lined up, so half-meter jogs in
// the footprint do not show as slivers of wall
function snap(boxes, within) {
  const out = boxes.map((b) => ({ ...b }));
  for (const [lo, hi] of [['x0', 'x1'], ['z0', 'z1']]) {
    const edges = out.flatMap((b) => [{ b, k: lo }, { b, k: hi }]).sort((a, c) => a.b[a.k] - c.b[c.k]);
    let group = [];
    const flush = () => { if (group.length > 1) { const v = group.reduce((t, e) => t + e.b[e.k], 0) / group.length; for (const e of group) e.b[e.k] = +v.toFixed(2); } group = []; };
    for (const e of edges) { if (group.length && e.b[e.k] - group[0].b[group[0].k] > within) flush(); group.push(e); }
    flush();
  }
  return out.filter((b) => b.x1 - b.x0 > 1 && b.z1 - b.z0 > 1);
}

const median = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 6; };
const scene = (g, ring) => ring.map(([x, z]) => g.toScene(x, z));

// The four faces of a box, each from -> to with the outside on the right (as
// the kit wants: a wall from -> to faces [-dz, dx])
function faces(s) {
  return [
    [[s.x0, s.z0], [s.x0, s.z1], 'x0'], [[s.x1, s.z1], [s.x1, s.z0], 'x1'],
    [[s.x1, s.z0], [s.x0, s.z0], 'z0'], [[s.x0, s.z1], [s.x1, s.z1], 'z1'],
  ];
}

// True when another box at least as tall touches this face along its whole length
function covered(s, side, others) {
  const along = side[0] === 'x' ? ['z0', 'z1'] : ['x0', 'x1'];
  const at = s[side], opposite = side.endsWith('0') ? side[0] + '1' : side[0] + '0';
  return others.some((o) => Math.abs(o[opposite] - at) < 0.05 && o.top >= s.top - 0.05 && o[along[0]] <= s[along[0]] + 0.05 && o[along[1]] >= s[along[1]] - 0.05);
}

// The street front: the widest main box whose face is within 6 m of the one
// reaching furthest toward the street (a narrow bay or porch box standing a
// little forward is not the front)
function mainFront(solids, facing) {
  const mains = solids.filter((s) => s.part === 'main');
  const faceOf = (s) => (facing < 0 ? -s.x0 : s.x1);
  const furthest = Math.max(...mains.map(faceOf));
  return mains.filter((s) => faceOf(s) > furthest - 6).reduce((best, s) => (s.z1 - s.z0 > best.z1 - best.z0 ? s : best));
}

// Windows by story, evenly spaced; the door at `doorAt` along the street face
function windows(spec, s, length, doorAt, isFront) {
  const w = { ...(spec.windows ?? {}), ...(isFront ? spec.frontWindows ?? {} : {}) };
  const width = w.w ?? 1.2, height = w.h ?? 1.6, every = w.every ?? 3.4;
  const n = Math.floor((length - 0.8) / every);
  const stories = Math.max(1, Math.round(s.top / FLOOR));
  const out = [];
  const style = { w: width, depth: w.depth ?? 0.22, reveal: w.reveal ?? spec.trim ?? 'white', frame: w.frame ?? 0.1, frameLayer: w.frameLayer ?? spec.trim ?? 'white', bars: w.bars ?? { across: 2, up: 2 }, barLayer: w.barLayer ?? spec.trim ?? 'white', fill: w.fill };
  const door = spec.door ?? {};
  if (n >= 1) for (let f = 0; f < stories; f++) {
    const y = f * (s.top / stories) + (w.sill ?? 0.95);
    const h = Math.min(f === 0 && w.groundH ? w.groundH : height, s.top / stories - (w.sill ?? 0.95) - 0.3);
    if (h < 0.6) continue;
    for (const o of row(n, 0.4, length - 0.4, { ...style, y, h, arch: f === stories - 1 ? w.topArch ?? w.arch : f === 0 ? w.groundArch ?? w.arch : w.arch })) {
      if (doorAt !== null && f === 0 && Math.abs(o.at - doorAt) < (door.w ?? 1.8) / 2 + width / 2 + 0.3) continue;
      if (f === 0 && w.groundW) { out.push({ ...o, w: w.groundW, y: w.groundY ?? 0.05, h: w.groundH ?? h, bars: w.groundBars ?? o.bars }); continue; }
      out.push(o);
    }
  }
  if (doorAt !== null) out.push({ at: doorAt, y: 0.02, w: door.w ?? 1.8, h: door.h ?? 2.6, depth: door.depth ?? 0.35, arch: door.arch, fill: door.fill ?? 'door', reveal: door.reveal ?? spec.trim ?? 'white', frame: door.frame ?? 0.18, frameLayer: door.frameLayer ?? spec.trim ?? 'white', bars: door.bars, barLayer: door.barLayer ?? spec.trim ?? 'white' });
  return out;
}

// A wall in the house's materials: a base course, the body (or a lower and an
// upper body, e.g. brick under half-timbered plaster), a band at the top
function banded(g, spec, from, to, top, openings) {
  const base = spec.base ?? 0.5, band = spec.band ?? 0.3;
  const split = spec.upper ? Math.min(spec.upper.from, top - band - 0.1) : null;
  const zones = [[0, base, spec.baseLayer ?? spec.body], ...(split ? [[base, split, spec.body], [split, top - band, spec.upper.layer]] : [[base, top - band, spec.body]]), [top - band, top, spec.bandLayer ?? spec.trim ?? 'white']];
  for (const [y0, y1, layer] of zones) {
    if (y1 - y0 < 0.02) continue;
    wall(g, layer, from, to, y0, y1, openings.filter((o) => o.y + o.h / 2 >= y0 && o.y + o.h / 2 < y1));
  }
}

// Things laid on a wall: shutters beside the windows, pilaster strips, half-timbering
function details(g, spec, from, to, s, openings, isFront) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length, out = [-dz, 0, dx];
  const at = (u, y, t) => [from[0] + dx * u + out[0] * t, y, from[1] + dz * u + out[2] * t];
  const strip = (layer, u0, u1, y0, y1, t = 0.05) => g.quad(layer, at(u0, y0, t), at(u1, y0, t), at(u1, y1, t), at(u0, y1, t), out);
  const isDoor = (o) => o.y < 0.1;
  if (spec.shutters && (isFront || !spec.shuttersFrontOnly)) for (const o of openings) if (!isDoor(o) && o.h > 1.1) {
    const w = o.w * 0.48;
    strip(spec.shutters, o.at - o.w / 2 - (o.frame ?? 0) - w - 0.05, o.at - o.w / 2 - (o.frame ?? 0) - 0.05, o.y, o.y + o.h);
    strip(spec.shutters, o.at + o.w / 2 + (o.frame ?? 0) + 0.05, o.at + o.w / 2 + (o.frame ?? 0) + w + 0.05, o.y, o.y + o.h);
  }
  const clear = (u0, u1, y0, y1) => !openings.some((o) => u1 > o.at - o.w / 2 - 0.25 && u0 < o.at + o.w / 2 + 0.25 && y1 > o.y - 0.25 && y0 < o.y + o.h + 0.25);
  if (spec.pilasters && (isFront || !spec.pilasters.frontOnly)) for (let u = spec.pilasters.every; u < length - 0.5; u += spec.pilasters.every) {
    const w = spec.pilasters.w ?? 0.3;
    if (clear(u - w / 2, u + w / 2, spec.base ?? 0.5, s.top - 0.4)) strip(spec.pilasters.layer ?? spec.trim, u - w / 2, u + w / 2, spec.base ?? 0.5, s.top - (spec.band ?? 0.3), spec.pilasters.proud ?? 0.08);
  }
  if (spec.upper?.timber && s.top > spec.upper.from + 1) {
    const T = spec.upper.timber, y0 = spec.upper.from, y1 = s.top - (spec.band ?? 0.3);
    strip(T, 0, length, y0, y0 + 0.22); strip(T, 0, length, y1 - 0.2, y1);
    for (let u = 0.1; u < length; u += 1.25) if (clear(u - 0.1, u + 0.1, y0, y1)) strip(T, u - 0.1, Math.min(length, u + 0.1), y0, y1);
    for (let u = 0.6; u < length - 1; u += 2.5) if (clear(u, u + 1.1, y0 + 0.5, y0 + 0.9)) strip(T, u, u + 1.1, y0 + 0.62, y0 + 0.82);
  }
}

// The top of a box: a flat roof inside a cornice, or a hipped/gabled roof with closed eaves
function cap(g, spec, s) {
  const o = s.part === 'low' ? Math.min(0.3, spec.overhang ?? 0.35) : spec.overhang ?? 0.35;
  const layer = spec.cornice ?? spec.trim ?? 'white';
  if (s.roof === 'flat') {
    g.box(layer, s.x0 - o, s.x1 + o, s.top - 0.05, s.top + (spec.parapet ?? 0.35), s.z0 - o, s.z1 + o, { bottom: true, topLayer: 'gravel' });
    return;
  }
  // The ridge runs the long way, unless the photographs say otherwise (spec.ridge, for the main boxes)
  const ridge = s.part === 'main' && spec.ridge ? spec.ridge : s.x1 - s.x0 >= s.z1 - s.z0 ? 'x' : 'z';
  if (s.roof === 'gabled') {
    g.box(layer, s.x0 - o * (ridge === 'x' ? 0 : 1), s.x1 + o * (ridge === 'x' ? 0 : 1), s.top - 0.25, s.top, s.z0 - o * (ridge === 'z' ? 0 : 1), s.z1 + o * (ridge === 'z' ? 0 : 1), { bottom: true });
    g.gableRoof(s.x0, s.x1, s.z0, s.z1, s.top, s.rise, { overhang: o, layer: spec.roofLayer ?? 'roof', ridge, gable: spec.gableLayer ?? (spec.upper?.layer ?? spec.body) });
    return;
  }
  g.hipRoof(s.x0, s.x1, s.z0, s.z1, s.top, s.rise, { overhang: o, layer: spec.roofLayer ?? 'roof', soffit: layer, fascia: 0.2, ridge });
}

// A white railing round the edge of a flat roof (a roof deck)
function roofRail(g, spec, s) {
  const y = s.top + (spec.parapet ?? 0.35), layer = spec.roofRail === true ? 'white' : spec.roofRail;
  rail(g, layer, s.x0 + 0.2, s.x1 - 0.2, s.z0 + 0.2, s.z1 - 0.2, y, s.x0 + 0.2, 1.0);
  rail(g, layer, s.x0 + 0.2, s.x1 - 0.2, s.z0 + 0.2, s.z1 - 0.2, y, s.x1 - 0.2, 1.0);
}

// Little iron balconies under the upper windows of the street face
function balconettes(g, spec, s, facing) {
  const b = spec.balconettes, face = facing < 0 ? s.x0 : s.x1, out = face + facing * (b.depth ?? 0.35);
  const [xa, xb] = facing < 0 ? [out, face] : [face, out];
  const y = (b.y ?? FLOOR + (spec.windows?.sill ?? 0.95)) - 0.05;
  // Under every upper window of the street face (the same spacing as windows())
  const length = s.z1 - s.z0, every = { ...(spec.windows ?? {}), ...(spec.frontWindows ?? {}) }.every ?? 3.4, n = Math.floor((length - 0.8) / every);
  const all = row(n, 0.4, length - 0.4, {}).map((o) => (facing < 0 ? s.z0 + o.at : s.z1 - o.at));
  for (const z of b.at ?? all) {
    g.box(b.layer ?? 'white', xa, xb, y - 0.12, y, z - (b.w ?? 1.6) / 2, z + (b.w ?? 1.6) / 2, { bottom: true });
    rail(g, 'black', xa, xb, z - (b.w ?? 1.6) / 2, z + (b.w ?? 1.6) / 2, y, out - facing * 0.04, 0.9);
  }
}

// For checks and debugging: the boxes a house is built from, and which one is its front
export function describeRowHouse(id, spec) {
  const boxes = snap((ROW_HOUSE_BLOCKS[id] ?? []).filter((b) => b.mid > 1.8), spec.snapEdges ?? 0.75);
  const cx = (Math.min(...boxes.map((b) => b.x0)) + Math.max(...boxes.map((b) => b.x1))) / 2;
  const facing = spec.facing ?? (cx > STREET_28TH ? -1 : 1);
  const solids = shape(boxes, spec);
  return { facing, solids, front: mainFront(solids, facing) };
}

export { STREET_28TH };
