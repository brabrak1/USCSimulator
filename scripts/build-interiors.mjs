// Finds where a generic interior fits inside each classroom, laboratory and office building and
// residence hall, and writes src/interiors/sites.js. For every building: the
// largest plain rectangle inside its real walls that reaches one of its doors,
// and that door: the same verified doors the students walk to (public/data
// navigation), so players and students go in and out at the same places.
// Run after the buildings or the walking network change:
//   node scripts/build-interiors.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { loadWorld } from './nav/world.mjs';
import { readNavigationData } from '../server/campus-data.mjs';

const CLASSROOMS = 'LAW SOS WPH RTH DMC KAP BRI SGM KDC LVL ANN ASC JFF JKP HOH ACC GFS OHE VHE SAL EEB PHE SLH WAH HAR AHF MHP IYH VPD RGL SCA SCB SCI TMC ZHS SSL GER MRF SWC PED RRI MCB DRB RRB LHI BHE SCX SCC SCE PCE OCW HED SHS SSC HNB STO MUS JHH CAS MCC JEF ACB CEM RHM DCC DEN ESH HUC SKS TYL UGB KOH CTV SCS LJS TTL BMH DNI URC FIG HSH CUB STU ALM'.split(' ');
const HALLS = 'BSR DMT PTD IRC PRB MHC WTO PKS CAR CIC NBC CRC MRC TRH HRH COL URH CAP LAB HHR MCO MCK HAP BAA SUN RGA USH'.split(' ');
const STEP = 0.5, INSET = 0.35; // meters: the search grid; the gap kept inside the outside walls
const SIZE = { classrooms: { width: [8, 21], length: [16, 58] }, hall: { width: [9, 15], length: [20, 46] } }; // a hallway runs the length

const world = await loadWorld(), nav = readNavigationData();
const { createMover } = await import('../src/player/mover.js');
const inside = (ring, x, z) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd; } return odd; };
const toEdge = (rings, x, z) => { let best = Infinity; for (const ring of rings) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(a.x + t * dx - x, a.z + t * dz - z)); }); return best; };

const verified = (id) => nav.accessPoints.filter((a) => a.building === id && a.status === 'verified' && a.arrive && LEVELS.includes(a.level)), LEVELS = [null, '1', 'G', '1st'];

// loose: for a building where nothing fits right at a door: a smaller room, a few meters in from it
function fit(id, kind, loose = false) {
  const record = world.records.find((r) => r.id === id);
  if (!record) return { why: 'no such building' };
  const polygons = record.polygons ?? record.rings?.map((r) => [r]) ?? [];
  const rings = polygons.flat().map((r) => r.map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)));
  const doors = verified(id).map((a) => {
    const mover = createMover(world); mover.teleport(a.arrive[0], a.arrive[1], 3);
    return { id: a.id, x: a.x, z: a.z, out: a.arrive, y: world.surfaces.heightAt(a.arrive[0], a.arrive[1], 2.5, 0) };
  });
  if (!rings.length || !doors.length) return { why: rings.length ? 'no verified door' : 'no outline' };
  // A building drawn beside this one, on part of its outline (Everybody's Kitchen on Birnkrant's), keeps its own ground
  const taken = world.records.filter((r) => r.beside && r.id !== id).flatMap((r) => r.polygons.flat());
  const covered = (x, z) => rings.reduce((odd, r) => odd !== inside(r, x, z), false) && !taken.some((r) => inside(r, x, z) || toEdge([r], x, z) < INSET);
  let edge = [0, 0]; for (const r of rings) r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b.x - a.x, b.z - a.z); if (l > edge[0]) edge = [l, Math.atan2(b.x - a.x, b.z - a.z)]; }); // the direction of the longest wall
  let best = null;
  for (const quarter of [0, 1]) {
    const angle = edge[1] + (quarter * Math.PI) / 2, cos = Math.cos(angle), sin = Math.sin(angle), o = rings[0][0];
    const local = (p) => ({ x: (p.x - o.x) * cos - (p.z - o.z) * sin, z: (p.x - o.x) * sin + (p.z - o.z) * cos }), scene = (x, z) => [o.x + x * cos + z * sin, o.z - x * sin + z * cos];
    const all = rings.flat().map(local), X = Math.min(...all.map((p) => p.x)), Z = Math.min(...all.map((p) => p.z)), W = Math.ceil((Math.max(...all.map((p) => p.x)) - X) / STEP), H = Math.ceil((Math.max(...all.map((p) => p.z)) - Z) / STEP);
    // how many outside cells there are in every corner rectangle, to test any rectangle at once
    const sum = new Int32Array((W + 1) * (H + 1));
    for (let j = 0; j < H; j++) for (let i = 0, row = 0; i < W; i++) { const [x, z] = scene(X + (i + 0.5) * STEP, Z + (j + 0.5) * STEP); if (!covered(x, z) || toEdge(rings, x, z) < INSET) row++; sum[(j + 1) * (W + 1) + i + 1] = sum[j * (W + 1) + i + 1] + row; }
    const outside = (i0, i1, j0, j1) => sum[j1 * (W + 1) + i1] - sum[j0 * (W + 1) + i1] - sum[j1 * (W + 1) + i0] + sum[j0 * (W + 1) + i0];
    const size = loose ? { width: [7.5, SIZE[kind].width[1]], length: [14, SIZE[kind].length[1]] } : SIZE[kind], gaps = loose ? [1, 3, 5, 8, 12, 16, 20] : [1, 2, 3, 4], cells = (m) => Math.round(m / STEP), at = doors.map((d) => ({ door: d, ...local(d) }));
    for (let w = cells(size.width[0]); w <= Math.min(W, cells(size.width[1])); w++) for (let h = cells(size.length[0]); h <= Math.min(H, cells(size.length[1])); h++) {
      const score = w * h * STEP * STEP - (kind === 'hall' ? 0 : 2 * Math.abs(w * STEP - 17));
      if (best && score <= best.score) continue;
      for (const d of at) { // the rectangle's edge is at the door: try the four sides against it
        const di = (d.x - X) / STEP, dj = (d.z - Z) / STEP;
        const tries = [];
        for (let k = 0; k < 4; k++) { const slack = Math.floor((k < 2 ? h : w) - 4); for (let s = 2; s <= slack + 2; s += 2) for (const gap of gaps) tries.push(k === 0 ? [Math.round(di) + gap, Math.round(dj) - s, 'x0'] : k === 1 ? [Math.round(di) - gap - w, Math.round(dj) - s, 'x1'] : k === 2 ? [Math.round(di) - s, Math.round(dj) + gap, 'z0'] : [Math.round(di) - s, Math.round(dj) - gap - h, 'z1']); }
        for (const [i, j, side] of tries) {
          if (i < 0 || j < 0 || i + w > W || j + h > H || outside(i, i + w, j, j + h)) continue;
          if (!best || score > best.score) best = { score, angle, o, X: X + i * STEP, Z: Z + j * STEP, w: w * STEP, h: h * STEP, side, door: d, local };
          break;
        }
      }
    }
  }
  if (!best && !loose) return fit(id, kind, true);
  if (!best) return { why: 'no room big enough beside a door' };
  // The interior's own meters: x across, z along, (0, 0) its low corner
  const { angle, o, X: bx, Z: bz, w, h, side, door } = best, cos = Math.cos(angle), sin = Math.sin(angle), round = (v) => Math.round(v * 100) / 100;
  const along = side[0] === 'x' ? door.z - bz : door.x - bx;
  const others = doors.filter((d) => d !== door.door).map((d) => ({ d, p: best.local(d) })).map(({ d, p }) => ({ d, x: p.x - bx, z: p.z - bz })).map((q) => {
    const sides = [['x0', -q.x, q.z, h], ['x1', q.x - w, q.z, h], ['z0', -q.z, q.x, w], ['z1', q.z - h, q.x, w]].filter(([, off, a, l]) => off > -0.2 && off < 2.4 && a > 1 && a < l - 1);
    return sides.length ? { side: sides[0][0], at: round(sides[0][2]), out: q.d.out.map(round), y: round(q.d.y), id: q.d.id } : null;
  }).filter(Boolean);
  return { id, kind, x: round(o.x + bx * cos + bz * sin), z: round(o.z - bx * sin + bz * cos), angle: Math.round(angle * 1e4) / 1e4, width: w, length: h, doors: [{ side, at: round(along), out: door.door.out.map(round), y: round(door.door.y), id: door.door.id }, ...others] };
}

const sites = [];
for (const [codes, kind] of [[CLASSROOMS, 'classrooms'], [HALLS, 'hall']]) for (const code of codes) {
  const site = fit(`usc/${code}`, kind);
  if (site.why) { console.log(`${code}: left out (${site.why})`); continue; }
  sites.push(site);
  console.log(`${code}: ${site.width} x ${site.length} m, ${site.doors.length} door(s)`);
}
await writeFile(new URL('../src/interiors/sites.js', import.meta.url), `// Made by scripts/build-interiors.mjs: where each generic interior stands (buildings.js furnishes it).
// (x, z, angle): its low corner and turn in the scene; width runs across, length along the hallway; doors: the building's real
// ones on the interior's edge: which side, how far along it, where one stands outside, and the ground's height there.
export const SITES = [
${sites.map((s) => `  ${JSON.stringify(s)},`).join('\n')}
];
`);
console.log(`${sites.length} interiors`);

// Can the player walk between a door and the campus round it? Spreads out over the ground from the door
const clear = (x, z, y) => { const at = world.collision.resolve(x, z, 0.3, y + 0.42, y + 1.7); return Math.hypot(at.x - x, at.z - z) < 0.02; };
function reachable([x0, z0]) {
  const cell = 0.4, y0 = world.surfaces.heightAt(x0, z0, 2.5, 0), seen = new Set(['0,0']), queue = [[0, 0, y0]];
  if (!clear(x0, z0, y0)) return false;
  for (let k = 0; k < queue.length; k++) {
    const [i, j, y] = queue[k];
    if (Math.hypot(i, j) * cell > 30) return true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + di},${j + dj}`, x = x0 + (i + di) * cell, z = z0 + (j + dj) * cell;
      if (seen.has(key)) continue;
      seen.add(key);
      const h = world.surfaces.heightAt(x, z, y, 0.3);
      if (Math.abs(h - y) < 0.45 && clear(x, z, h)) queue.push([i + di, j + dj, h]);
    }
  }
  return false;
}
// The doors a player may use: the verified ones, and any other public door USC surveyed that can be walked to. (Many of
// those are not verified only because no mapped path leads to them; students keep to the verified ones.)
// (OPEN: surveyed where our building has no wall within 5 m to put a door in: scripts/build-entrance-doors.mjs)
const OPEN = JSON.parse(await readFile(new URL('./entrances-with-doors.json', import.meta.url), 'utf8')).open;
const usable = (id) => nav.accessPoints.filter((a) => a.building === id && a.arrive && !OPEN.includes(a.id) && LEVELS.includes(a.level) && (a.status === 'verified' || (a.status !== 'excluded' && (reachable(a.arrive) || (shut.push(a.id), false)))));
const shut = [];

// Every other entrance of a building with an interior, and which of the interior's own doors it leads to
const { OWN_DOORS } = await import('../src/interiors/index.js'), entrances = {};
let many = 0;
// (a building may hold two interiors, its lobby and its dining hall: `of` names the building of the second, which
// takes only the entrances near its own doors)
const SECOND = 14; // meters
const inOne = Map.groupBy(OWN_DOORS.flatMap(({ id, of = id, doors }) => doors.map((d, door) => ({ id, of, d, door }))), (e) => e.of);
for (const [of, own] of inOne) for (const a of usable(of)) {
  const [x, z] = a.arrive, far = (p) => Math.hypot(p.x - x, p.z - z);
  if (own.some(({ d }) => far(d.at) < d.radius)) continue; // it is one of them
  const { id, d, door } = own.filter((e) => e.id === of || far(e.d.at) < SECOND).reduce((best, e) => (far(e.d.at) < far(best.d.at) ? e : best)), round = (v) => Math.round(v * 100) / 100;
  (entrances[id] ??= []).push({ id: a.id, at: [x, z, world.surfaces.heightAt(x, z, 2.5, 0), Math.atan2(-(x - a.x), -(z - a.z))].map(round), door, to: [round(d.to.x), round(d.to.z)] });
  many++;
}
await writeFile(new URL('../src/interiors/entrances.js', import.meta.url), `// Made by scripts/build-interiors.mjs: the entrances that are not at a door of the interior itself (index.js).
// at: where one stands outside: x, z, height, and the way one faces coming out; door: which of the interior's own doors
// it leads to; to: where that puts one inside. Only data: the campus server reads it too (server/movement.mjs).
export const ENTRANCES = {
${Object.entries(entrances).map(([id, list]) => `  ${JSON.stringify(id)}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join('\n')}\n  ],`).join('\n')}
};
`);
console.log(`${many} more entrances; ${shut.length} left shut, as they cannot be walked to: ${shut.map((id) => id.split('/').pop()).join(' ')}`);

// Every door and elevator as a pair of spots, and the ground that is indoors (doorways.js)
const list = Object.values(entrances).flat(), links = list.map((e) => [e.at[0], e.at[1], ...e.to]), indoors = [], cm = (v) => Math.round(v * 100) / 100;
for (const building of OWN_DOORS) {
  const plan = building.build();
  for (const { at, to } of building.doors) links.push([at.x, at.z, to.x, to.z]);
  for (const { at, to, out } of plan.spots) { const end = to ?? out; links.push([at.x, at.z, end.x, end.z]); }
  indoors.push(...plan.corners);
}
const lines = [...new Set(links.map((l) => `  [${l.map(cm).join(', ')}],`))];
await writeFile(new URL('../src/interiors/links.js', import.meta.url), `// Made by scripts/build-interiors.mjs. LINKS: every way through a door or by elevator, [x, z, x, z]; INDOORS: the corners
// of each rectangle of every interior, [[x, z] x 4]. Scene meters.
export const LINKS = [\n${lines.join('\n')}\n];
export const INDOORS = [\n${indoors.map((ring) => `  ${JSON.stringify(ring.map((p) => p.map(cm)))},`).join('\n')}\n];
`);
console.log(`${lines.length} ways in, out, up and down`);
