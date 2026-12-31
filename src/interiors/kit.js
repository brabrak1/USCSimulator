// What every interior is built with: walls with doorways, windows, lights,
// signs, and the last step, which turns a finished plan into scene meters.
// Everything here draws through InteriorBuilder (builder.js), in the
// building's own meters: x and z along its walls, y = 0 at the ground.
import { InteriorBuilder } from './builder.js';
import { PICTURES } from './textures.js';

export const WHITE = '#f1eee6', CEILING = '#dcd8ce', HONEY = '#cf8a45', DARK = '#33353a', STEEL = '#aeb3b8', LIGHT = '#fffaf0', LAMP = '#ffe3a8';

export const rect = (x0, x1, z0, z1) => [{ x: x0, z: z0 }, { x: x0, z: z1 }, { x: x1, z: z1 }, { x: x1, z: z0 }];

// levels: [[floor, ceiling], ...] in meters, for the baseboards and the line under the ceiling
export function createKit({ levels }) {
  const b = new InteriorBuilder(), walk = [], ceilings = [], seats = [];

  function wall(x0, x1, y0, y1, z0, z1, color = WHITE, material = 'plain') {
    b.box(material, x0, x1, y0, y1, z0, z1, color, { solid: true });
    // A baseboard on each floor it stands on, and a shaded line where it meets the ceiling
    if (material === 'plain') for (const [y, top] of levels) if (y0 <= y && y1 >= y + 2.5) {
      b.box('plain', x0 - 0.015, x1 + 0.015, y, y + 0.1, z0 - 0.015, z1 + 0.015, '#6b655d', { under: false });
      b.box('plain', x0 - 0.01, x1 + 0.01, top - 0.05, top, z0 - 0.01, z1 + 0.01, '#c9c3b6', { top: false });
    }
  }
  // A wall with doorways. axis: the way it runs, 'x' or 'z'; t0, t1: its two faces, across that;
  // from, to: its ends; doors: [{ at, w, h, frame }], `at` the middle of each along the wall
  function wallRun(axis, t0, t1, y0, y1, from, to, doors = [], color = WHITE) {
    const lay = (fn, a0, a1, h0, h1, grow, ...rest) => (axis === 'z' ? fn(t0 - grow, t1 + grow, h0, h1, a0, a1, ...rest) : fn(a0, a1, h0, h1, t0 - grow, t1 + grow, ...rest));
    let at = from;
    for (const d of [...doors].sort((a, c) => a.at - c.at)) {
      if (d.at - d.w / 2 > at + 0.001) lay(wall, at, d.at - d.w / 2, y0, y1, 0, color);
      if (y0 + d.h < y1) lay(wall, d.at - d.w / 2, d.at + d.w / 2, y0 + d.h, y1, 0, color);
      for (const side of [-1, 1]) lay(b.box.bind(b, 'wood'), d.at + side * (d.w / 2) - 0.03, d.at + side * (d.w / 2) + 0.03, y0, y0 + d.h, 0.02, d.frame ?? '#8f6a42');
      at = d.at + d.w / 2;
    }
    if (to > at + 0.001) lay(wall, at, to, y0, y1, 0, color);
  }
  // The inside walls of a floor of rooms that share them. rects: [[x0, x1, z0, z1], ...], measured to the middle of each wall;
  // doors: [{ axis, t, at, w, h }], in the wall line at x = t (axis 'z') or z = t (axis 'x'), `at` along it;
  // skip(axis, t, from, to): true for a stretch that is not to be built (it is open, or an outside wall stands there)
  function partitions(rects, doors, { y0 = 0, y1 = 3, thick = 0.12, skip = null } = {}) {
    const lines = new Map();
    const add = (axis, t, from, to) => { if (skip?.(axis, t, from, to)) return; const key = `${axis}${t.toFixed(2)}`; if (!lines.has(key)) lines.set(key, { axis, t, spans: [] }); lines.get(key).spans.push([from, to]); };
    for (const [x0, x1, z0, z1] of rects) { add('z', x0, z0, z1); add('z', x1, z0, z1); add('x', z0, x0, x1); add('x', z1, x0, x1); }
    for (const { axis, t, spans } of lines.values()) {
      spans.sort((p, q) => p[0] - q[0]);
      const runs = [];
      for (const [from, to] of spans) { const last = runs[runs.length - 1]; if (last && from <= last[1] + 0.02) last[1] = Math.max(last[1], to); else runs.push([from, to]); }
      for (const [from, to] of runs) wallRun(axis, t - thick / 2, t + thick / 2, y0, y1, from - thick / 2, to + thick / 2, doors.filter((d) => d.axis === axis && Math.abs(d.t - t) < 0.02 && d.at > from && d.at < to).map((d) => ({ w: 1, h: 2.1, ...d })));
    }
  }
  // A picture of outdoors on a wall that faces (nx, nz), with a frame round it and bars across it
  function windowOn(x, z, nx, nz, w, y0, y1, { across = 2, up = 0, color = '#6d7278' } = {}) {
    const along = nx ? z : x;
    b.picture([along / 7, 0, (along + w) / 7, 1], x + nx * 0.02, (y0 + y1) / 2, z + nz * 0.02, nx, nz, w, y1 - y0, 'view');
    const bar = (a0, a1, h0, h1) => (nx ? b.box('plain', x, x + nx * 0.07, h0, h1, z + a0, z + a1, color) : b.box('plain', x + a0, x + a1, h0, h1, z, z + nz * 0.07, color));
    for (let i = 0; i <= across; i++) { const a = -w / 2 + (i * w) / across; bar(a - 0.035, a + 0.035, y0, y1); }
    for (const h of [y0, ...Array.from({ length: up }, (_, i) => y0 + ((i + 1) * (y1 - y0)) / (up + 1)), y1]) bar(-w / 2, w / 2, h - 0.035, h + 0.035);
  }
  // Places furniture by its own directions: a and b are turned into x and z by `map`; base: the floor it stands on
  function placer(map, base = 0) {
    const put = (material, a0, a1, y0, y1, b0, b1, color, options) => { const [x0, z0] = map(a0, b0), [x1, z1] = map(a1, b1); b.box(material, x0, x1, base + y0, base + y1, z0, z1, color, options); };
    put.block = (a0, a1, y0, y1, b0, b1) => { const [x0, z0] = map(a0, b0), [x1, z1] = map(a1, b1); b.blockBox(Math.min(x0, x1), Math.max(x0, x1), base + y0, base + y1, Math.min(z0, z1), Math.max(z0, z1)); };
    return put;
  }
  const facingX = (base) => placer((a, c) => [a, c], base), facingZ = (base) => placer((a, c) => [c, a], base);

  // A floor and the ceiling over it (either may be left out with null)
  function room(x0, x1, z0, z1, { y = 0, ceiling = 3, floor = 'carpet', color = '#7f7a74', ceilingColor = CEILING } = {}) {
    if (floor) b.box(floor, x0, x1, y - 0.05, y, z0, z1, color, { sides: false, under: false });
    if (ceiling !== null) {
      b.box('plain', x0, x1, y + ceiling, y + ceiling + 0.02, z0, z1, ceilingColor, { sides: false, top: false, glow: true });
      ceilings.push({ ring: rect(x0, x1, z0, z1), height: y + ceiling });
    }
  }
  // A lit panel in a ceiling whose underside is at y
  const light = (x, z, y, w = 0.6, d = 0.6) => b.box('plain', x - w / 2, x + w / 2, y - 0.015, y, z - d / 2, z + d / 2, LIGHT, { glow: true });
  // A door that stays shut, on a wall face at (x, z) looking toward (nx, nz). It is only drawn: the wall behind it blocks
  function shutDoor(x, z, nx, nz, { y = 0, w = 0.95, h = 2.1, color = '#8d6a45', sign = null } = {}) {
    const slab = (a0, a1, h0, h1, out, c) => (nx ? b.box('wood', x, x + nx * out, y + h0, y + h1, z + a0, z + a1, c) : b.box('wood', x + a0, x + a1, y + h0, y + h1, z, z + nz * out, c));
    slab(-w / 2 - 0.06, w / 2 + 0.06, 0, h + 0.06, 0.02, '#5f4a34'); slab(-w / 2, w / 2, 0, h, 0.035, color);
    const knob = (a0, a1) => (nx ? b.box('plain', x, x + nx * 0.09, y + 0.98, y + 1.04, z + a0, z + a1, STEEL) : b.box('plain', x + a0, x + a1, y + 0.98, y + 1.04, z, z + nz * 0.09, STEEL));
    knob(w / 2 - 0.17, w / 2 - 0.05);
    if (sign) b.picture(sign, x + nx * 0.045, y + 1.6, z + nz * 0.045, nx, nz, 0.5, 0.25);
  }
  // A room's number beside its door: index into the plan's `rooms`
  const roomSign = (index, x, z, nx, nz, y = 0) => b.picture(PICTURES.room(index), x + nx * 0.02, y + 1.55, z + nz * 0.02, nx, nz, 0.3, 0.3);

  // A chalkboard on a wall face at (x, z) that faces (nx, nz), and a lit screen in front of it (screens: how many)
  function board(x, z, nx, nz, w, { y = 0, screens = 1, screenWidth = 2 } = {}) {
    const slab = (a0, a1, h0, h1, out0, out1, color, options) => (nx ? b.box('plain', x + nx * out0, x + nx * out1, y + h0, y + h1, z + a0, z + a1, color, options) : b.box('plain', x + a0, x + a1, y + h0, y + h1, z + nz * out0, z + nz * out1, color, options));
    slab(-w / 2 - 0.05, w / 2 + 0.05, 0.85, 2.15, 0, 0.03, '#b9bcbd'); slab(-w / 2, w / 2, 0.9, 2.1, 0.03, 0.04, '#22282a'); slab(-w / 2, w / 2, 0.84, 0.88, 0, 0.1, '#b9bcbd');
    for (let i = 0; i < screens; i++) {
      const at = (i - (screens - 1) / 2) * (screenWidth + 0.25), h = screenWidth * 0.62;
      slab(at - screenWidth / 2 - 0.06, at + screenWidth / 2 + 0.06, 2.62, 2.72, 0.05, 0.15, '#e6e4de'); slab(at - screenWidth / 2 - 0.04, at + screenWidth / 2 + 0.04, 2.62 - h - 0.04, 2.62, 0.09, 0.1, '#1b1b1d');
      b.picture(PICTURES.screen, x + nx * 0.105 + (nx ? 0 : at), y + 2.62 - h / 2, z + nz * 0.105 + (nx ? at : 0), nx, nz, screenWidth, h);
    }
  }
  // Somewhere a student can sit: (x, z) the middle of the seat, looking toward (dx, dz); y: the floor; seat: height of the
  // cushion above it; room: a name in layout.rooms; via: [[x, z], ...] the way in from open floor, when it is not straight
  const seat = (x, z, dx, dz, { y = 0, height = 0.45, room = null, via = [] } = {}) => { seats.push({ x, z, dx, dz, y, height, room, via }); };

  return { b, walk, ceilings, seats, partitions, board, seat, wall, wallRun, windowOn, placer, facingX, facingZ, room, light, shutDoor, roomSign };
}

// A building's own meters and the scene's. place: { x, z, angle }, as CAMPUS_GRID (landmarks/campus-grid.js)
export function createFrame(place) {
  const cos = Math.cos(place.angle), sin = Math.sin(place.angle);
  const toScene = ({ x, z }) => ({ x: place.x + x * cos + z * sin, z: place.z - x * sin + z * cos });
  const facing = (dx, dz) => { const o = toScene({ x: 0, z: 0 }), p = toScene({ x: dx, z: dz }); return Math.atan2(-(p.x - o.x), -(p.z - o.z)); }; // a yaw, as walk-controls.js
  return {
    toScene,
    fromScene: (x, z) => { const u = x - place.x, w = z - place.z; return [u * cos - w * sin, u * sin + w * cos]; },
    spot: (x, z, y, dx, dz = 0) => ({ ...toScene({ x, z }), y, yaw: facing(dx, dz) }), // somewhere to stand, looking toward (dx, dz)
  };
}

// Doors from outside. doors: [{ x, z, in: [dx, dz], out?, inside?, y? }], (x, z) the middle of the doorway and `in` the
// way in. A visitor asks at `out` meters outside it (1) and is put `inside` meters in (1.4)
export function outsideDoors(place, name, doors) {
  const frame = createFrame(place);
  return doors.map(({ x, z, in: [dx, dz], out = 1, inside = 1.4, y = 0 }) => ({
    at: { ...frame.toScene({ x: x - dx * out, z: z - dz * out }), y }, radius: 1.7, say: `Enter ${name}`, to: frame.spot(x + dx * inside, z + dz * inside, y, dx, dz),
  }));
}
// ...and the same doors from inside
export function insideDoors(place, name, doors) {
  const frame = createFrame(place);
  return doors.map(({ x, z, in: [dx, dz], out = 1, y = 0 }) => ({
    at: frame.spot(x + dx * 0.7, z + dz * 0.7, y, dx, dz), radius: 1.2, say: `Leave ${name}`, out: frame.spot(x - dx * (out + 0.3), z - dz * (out + 0.3), y, -dx, -dz),
  }));
}

// Turns what a building file made into what interiors.js uses.
//   zones: [[x0, x1, z0, z1], ...] everything indoors; rooms: names for the door signs (at most 128);
//   layout.rooms: [{ name, rect: [x0, x1, z0, z1], y }]; routes: [{ name, points: [[x, z], ...], from, to }], for scripts/check-interiors.mjs
export function finishPlan({ id, name, place, kit, zones, rooms, spots, layout, routes }) {
  const { toScene, fromScene } = createFrame(place), ring = (points) => points.map(toScene);
  return {
    id, name, angle: place.angle, origin: { x: place.x, z: place.z }, builder: kit.b, rooms, spots, layout, routes,
    seats: kit.seats.map(({ x, z, dx, dz, via, ...rest }) => { const p = toScene({ x, z }), q = toScene({ x: x + dx, z: z + dz }); return { ...rest, ...p, facing: Math.atan2(q.x - p.x, q.z - p.z), via: via.map(([u, w]) => toScene({ x: u, z: w })) }; }),
    outlines: kit.b.solids.map((s) => ({ ...s, rings: s.rings.map(ring) })),
    walk: kit.walk.map((s) => ({ ...s, ring: ring(s.ring), ...(s.ramp && { ramp: { ...s.ramp, from: toScene(s.ramp.from), to: toScene(s.ramp.to) } }) })),
    ceilings: kit.ceilings.map((c) => ({ ...c, ring: ring(c.ring) })),
    corners: zones.map(([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const p = toScene({ x, z }); return [p.x, p.z]; })),
    contains(x, z) { const [gx, gz] = fromScene(x, z); return zones.some(([x0, x1, z0, z1]) => gx > x0 && gx < x1 && gz > z0 && gz < z1); },
    toScene: (x, z) => toScene({ x, z }), fromScene,
  };
}
