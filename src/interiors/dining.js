// What the dining halls are furnished with: tables and their chairs, serving
// counters, the machines along the walls, lamps, arched windows, sloped
// ceilings. Shapes follow photographs of USC's three residential dining halls.
//
// const d = createDining(kit) gives the pieces below. Most stand at a spot
// (x, z) turned by `angle` (radians): its own direction a points along
// (cos angle, sin angle) and b along (-sin angle, cos angle), so with angle 0
// a is x and b is z. Heights are from the floor, y = 0.
import { rect, DARK, STEEL, LIGHT } from './kit.js';

export const CARDINAL = '#990000', FLAME = '#ffc862';
const BLACK = '#232427', PALE_STEEL = '#cdd1d4', GUARD = '#bcd8d2', PLATE = '#f4f3ee';
const OVER = 2.8; // counters stop people up to here, so that nobody jumps over one into the kitchen
const FOOD = ['#c9502e', '#e2a93b', '#6f9a3f', '#d8c89a', '#8a4b2a', '#b9372f', '#e9dfc4', '#4f7d3a'];

export function createDining(kit) {
  const { b } = kit;

  // ---------- drawing at an angle ----------
  // -> put(material, a0, a1, y0, y1, b0, b1, color, options), put.block(...), put.spot(a, b) -> [x, z], put.dir(a, b)
  function at(x, z, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle), spot = (a, e) => [x + a * c - e * s, z + a * s + e * c];
    const ring = (a0, a1, e0, e1) => [spot(a0, e0), spot(a0, e1), spot(a1, e1), spot(a1, e0)];
    const put = (material, a0, a1, y0, y1, e0, e1, color, options) => b.prism(material, ring(Math.min(a0, a1), Math.max(a0, a1), Math.min(e0, e1), Math.max(e0, e1)), y0, y1, color, options);
    put.block = (a0, a1, y0, y1, e0, e1) => b.block(ring(a0, a1, e0, e1), y0, y1);
    put.spot = spot; put.dir = (a, e) => [a * c - e * s, a * s + e * c];
    return put;
  }
  // A bar from one point [x, y, z] to another, w wide and h high: roof beams, rods, braces
  function beam(from, to, w, h, color, material = 'plain') {
    const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), u = d.map((v) => v / l);
    let side = Math.hypot(u[0], u[2]) < 1e-3 ? [1, 0, 0] : [-u[2], 0, u[0]]; const n = Math.hypot(...side); side = side.map((v) => (v / n) * (w / 2));
    const up = [side[1] * u[2] - side[2] * u[1], side[2] * u[0] - side[0] * u[2], side[0] * u[1] - side[1] * u[0]].map((v) => (v / (w / 2)) * (h / 2));
    const p = (end, i, j) => end.map((v, k) => v + side[k] * i + up[k] * j);
    const face = (i0, j0, i1, j1, shade) => b.quad(material, [p(from, i0, j0), p(to, i0, j0), p(to, i1, j1), p(from, i1, j1)], [[0, 0], [l, 0], [l, h], [0, h]], color, shade);
    face(-1, -1, 1, -1, 0.72); face(1, -1, 1, 1, 0.88); face(1, 1, -1, 1, 1); face(-1, 1, -1, -1, 0.88);
  }
  // A flat face seen from both sides. points: [x, y, z] in order round it
  const sheet = (material, points, uvs, color, shade = 1) => { b.quad(material, points, uvs, color, shade); b.quad(material, [...points].reverse(), [...uvs].reverse(), color, shade); };

  // ---------- chairs and tables ----------
  // facing: 1 looks toward +a. style 'bent': one bent-wood shell on black legs; 'shell': a colored seat and back on pale legs
  function chair(put, a, e, { facing = 1, style = 'bent', color = style === 'bent' ? '#b9783f' : '#c3262b', leg = style === 'bent' ? BLACK : PALE_STEEL, seat = 0.45 } = {}) {
    const f = facing, m = style === 'bent' ? 'wood' : 'plain', open = { top: false, under: false };
    put(m, a - 0.2, a + 0.2, seat - 0.03, seat, e - 0.21, e + 0.21, color);
    put(m, a - f * 0.22, a - f * 0.19, seat + 0.1, seat + 0.4, e - 0.2, e + 0.2, color);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put('plain', a + i * 0.18 - 0.014, a + i * 0.18 + 0.014, 0, i === -f ? seat + 0.12 : seat - 0.03, e + j * 0.19 - 0.014, e + j * 0.19 + 0.014, leg, open);
  }
  // A long table running along b, `length` long, with `seats` chairs down each side (sides: which: [-1, 1], one of them, or
  // none) looking at it. It blocks with its chairs as one piece, so leave 1.2 m between the chairs' backs of two tables:
  // the whole is width + 1.15 m across. room: the name in layout.rooms its seats belong to; napkins: a steel dispenser on it
  function longTable(x, z, { angle = 0, length = 2.4, width = 0.76, seats = 4, sides = [-1, 1], top = '#3a322d', base = BLACK, chairs = {}, room = 'Dining hall', height = 0.75, napkins = true } = {}) {
    const put = at(x, z, angle), l = length / 2, w = width / 2, out = w + 0.23, pitch = length / seats;
    put('wood', -w, w, height - 0.04, height, -l, l, top);
    const legs = Math.max(2, Math.round(length / 2.4) + 1);
    for (let i = 0; i < legs; i++) { const e = -l + 0.3 + (i * (length - 0.6)) / (legs - 1); put('plain', -0.035, 0.035, 0.04, height - 0.04, e - 0.035, e + 0.035, base, { top: false, under: false }); put('plain', -w + 0.08, w - 0.08, 0, 0.04, e - 0.035, e + 0.035, base, { under: false }); }
    for (const side of sides) for (let i = 0; i < seats; i++) {
      const e = -l + (i + 0.5) * pitch, a = side * out;
      chair(put, a, e, { facing: -side, ...chairs });
      const [sx, sz] = put.spot(a, e), [dx, dz] = put.dir(-side, 0);
      kit.seat(sx, sz, dx, dz, { height: chairs.seat ?? 0.45, room, via: [put.spot(side * (out + 0.65), e)] });
    }
    if (napkins) for (let i = 0; i < Math.max(1, Math.round(length / 2.4)); i++) { const e = -l + ((i + 0.5) * length) / Math.max(1, Math.round(length / 2.4)); put('plain', -0.06, 0.06, height, height + 0.12, e - 0.08, e + 0.08, STEEL, { under: false }); }
    put.block(sides.includes(-1) ? -out - 0.08 : -w, sides.includes(1) ? out + 0.08 : w, 0, 0.85, -l, l);
  }
  // A round table with chairs round it, `seats` of them from `turn` on. 2.4 m across with its chairs
  function roundTable(x, z, { radius = 0.55, seats = 4, turn = 0, top = '#d9ab6b', base = BLACK, chairs = {}, room = 'Dining hall', height = 0.75, napkins = true } = {}) {
    const out = radius + 0.23;
    b.cylinder('wood', x, z, radius, height - 0.04, height, top).cylinder('plain', x, z, 0.05, 0.04, height - 0.04, base, { segments: 8, top: false, under: false }).cylinder('plain', x, z, 0.3, 0, 0.04, base, { segments: 10, under: false });
    for (let i = 0; i < seats; i++) {
      const angle = turn + (i * Math.PI * 2) / seats, put = at(x, z, angle);
      chair(put, out, 0, { facing: -1, ...chairs });
      const [sx, sz] = put.spot(out, 0), [dx, dz] = put.dir(-1, 0);
      kit.seat(sx, sz, dx, dz, { height: chairs.seat ?? 0.45, room, via: [put.spot(out + 0.65, 0)] });
    }
    if (napkins) at(x, z, turn + 0.4)('plain', -0.06, 0.06, height, height + 0.12, -0.08, 0.08, STEEL, { under: false });
    b.block(Array.from({ length: 12 }, (_, i) => [x + (out + 0.08) * Math.cos((i * Math.PI) / 6), z + (out + 0.08) * Math.sin((i * Math.PI) / 6)]), 0, 0.85);
  }
  // A high table along b with stools; as longTable
  function highTable(x, z, { angle = 0, length = 2.4, width = 0.6, seats = 4, sides = [-1, 1], top = '#3a322d', base = BLACK, stool = BLACK, room = 'Dining hall' } = {}) {
    const put = at(x, z, angle), l = length / 2, w = width / 2, out = w + 0.2, pitch = length / seats;
    put('wood', -w, w, 1.0, 1.05, -l, l, top);
    for (const e of [-l + 0.2, l - 0.2]) { put('plain', -0.04, 0.04, 0.04, 1.0, e - 0.04, e + 0.04, base, { top: false, under: false }); put('plain', -w + 0.05, w - 0.05, 0, 0.04, e - 0.04, e + 0.04, base, { under: false }); }
    for (const side of sides) for (let i = 0; i < seats; i++) {
      const e = -l + (i + 0.5) * pitch, a = side * out;
      put('plain', a - 0.17, a + 0.17, 0.68, 0.72, e - 0.18, e + 0.18, stool); put('plain', a + side * 0.15, a + side * 0.18, 0.78, 1.0, e - 0.17, e + 0.17, stool);
      for (const p of [-1, 1]) for (const q of [-1, 1]) put('plain', a + p * 0.15 - 0.013, a + p * 0.15 + 0.013, 0, p === side ? 0.8 : 0.68, e + q * 0.15 - 0.013, e + q * 0.15 + 0.013, PALE_STEEL, { top: false, under: false });
      const [sx, sz] = put.spot(a, e), [dx, dz] = put.dir(-side, 0);
      kit.seat(sx, sz, dx, dz, { height: 0.72, room, via: [put.spot(side * (out + 0.65), e)] });
    }
    put.block(sides.includes(-1) ? -out - 0.08 : -w, sides.includes(1) ? out + 0.08 : w, 0, 1.05, -l, l);
  }

  // ---------- serving counters ----------
  // What stands on a counter's top, laid along b from e0 to e1, customers on the +a side; a0, a1: the top's two edges
  function served(put, a0, a1, e0, e1, { height, guard, pans, menu }) {
    const n = Math.floor((e1 - e0 - 0.2) / 0.46), start = (e0 + e1) / 2 - (n * 0.46) / 2, mid = (a0 + a1) / 2;
    if (pans && n > 0) {
      put('plain', a0 + 0.12, a1 - 0.3, height, height + 0.012, start - 0.04, start + n * 0.46 + 0.04, STEEL, { under: false });
      for (let i = 0; i < n; i++) put('carpet', a0 + 0.17, a1 - 0.35, height + 0.012, height + 0.03, start + i * 0.46 + 0.03, start + i * 0.46 + 0.43, FOOD[(i * 5 + n) % FOOD.length], { under: false });
    }
    if (guard) { // steel posts, a glass shelf over the food (seen as its green edge) and one lamp strip under it
      for (let i = 0, m = Math.max(1, Math.round((e1 - e0) / 1.6)); i <= m; i++) { const e = e0 + 0.06 + (i * (e1 - e0 - 0.12)) / m; put('plain', mid - 0.015, mid + 0.015, height, height + 0.5, e - 0.015, e + 0.015, STEEL, { top: false, under: false }); }
      put('plain', a0 + 0.1, a1 - 0.12, height + 0.5, height + 0.515, e0 + 0.03, e1 - 0.03, GUARD);
      put('plain', mid - 0.05, mid + 0.05, height + 0.47, height + 0.5, e0 + 0.1, e1 - 0.1, LIGHT, { glow: true, top: false });
    }
    if (menu) put('plain', a1 - 0.16, a1 - 0.14, height + 0.515, height + 0.62, (e0 + e1) / 2 - 0.12, (e0 + e1) / 2 + 0.12, PLATE);
  }
  // A straight counter along b, its middle at (x, z), served from its +a side. front: { color, material, stripe }
  function counter(x, z, { angle = 0, length = 4, depth = 0.9, height = 0.92, front = {}, top = '#6d675f', kick = '#2b2a29', guard = true, pans = true, menu = false } = {}) {
    const put = at(x, z, angle), l = length / 2, d = depth / 2, { color = '#a8683a', material = 'wood', stripe = null } = front;
    put('plain', -d + 0.02, d - 0.08, 0, 0.1, -l + 0.02, l - 0.02, kick, { top: false, under: false });
    put(material, -d, d, 0.1, height - 0.06, -l, l, color, { top: false });
    if (stripe) put('plain', d, d + 0.012, 0.42, 0.6, -l, l, stripe);
    put('plain', -d - 0.02, d + 0.06, height - 0.06, height, -l - 0.03, l + 0.03, top);
    served(put, -d, d, -l, l, { height, guard, pans, menu });
    put.block(-d - 0.02, d + 0.06, 0, OVER, -l - 0.03, l + 0.03);
  }
  // A counter along an arc round (x, z): from radius r0 to r1, between angles from and to; served from inside it (or outside: serve 'out')
  function curvedCounter(x, z, r0, r1, from, to, { serve = 'in', steps = null, height = 0.92, front = {}, top = '#6d675f', guard = true, pans = true } = {}) {
    const n = steps ?? Math.max(2, Math.ceil((Math.abs(to - from) * r1) / 1.5)), { color = '#a8683a', material = 'wood' } = front;
    const p = (r, t) => [x + r * Math.cos(t), z + r * Math.sin(t)];
    for (let i = 0; i < n; i++) {
      const t0 = from + ((to - from) * i) / n, t1 = from + ((to - from) * (i + 1)) / n, tm = (t0 + t1) / 2, ring = (u, v) => [p(u, t0), p(u, t1), p(v, t1), p(v, t0)];
      b.prism('plain', ring(r0 + 0.06, r1 - 0.06), 0, 0.1, '#2b2a29', { top: false, under: false }).prism(material, ring(r0, r1), 0.1, height - 0.06, color, { top: false }).prism('plain', ring(r0 - 0.05, r1 + 0.05), height - 0.06, height, top);
      const rm = ((r0 + r1) / 2) * Math.cos((t1 - t0) / 2), wide = 2 * r0 * Math.sin(Math.abs(t1 - t0) / 2), [cx, cz] = p(rm, tm);
      served(at(cx, cz, serve === 'in' ? tm + Math.PI : tm), -(r1 - r0) / 2, (r1 - r0) / 2, -wide / 2, wide / 2, { height, guard, pans });
      b.block(ring(r0 - 0.05, r1 + 0.05), 0, OVER);
    }
  }
  // A curved wall of height y1 (a low one round seats, or up to a ceiling), or with y0 a dropped ring; solid when it stands on the floor
  function curvedWall(x, z, r0, r1, from, to, y0, y1, color, { material = 'plain', cap = null, steps = null, glow = false } = {}) {
    const n = steps ?? Math.max(3, Math.ceil((Math.abs(to - from) * r1) / 1.2)), p = (r, t) => [x + r * Math.cos(t), z + r * Math.sin(t)];
    for (let i = 0; i < n; i++) {
      const t0 = from + ((to - from) * i) / n, t1 = from + ((to - from) * (i + 1)) / n, ring = (u, v) => [p(u, t0), p(u, t1), p(v, t1), p(v, t0)];
      b.prism(material, ring(r0, r1), y0, y1, color, { solid: y0 < 2, glow });
      if (cap) b.prism('wood', ring(r0 - 0.04, r1 + 0.04), y1, y1 + 0.04, cap);
    }
  }

  // ---------- machines, set with their backs on -a, facing +a. Each blocks ----------
  const standing = (x, z, angle, w, depth, h) => { const put = at(x, z, angle); put.block(-depth / 2, depth / 2, 0, h, -w / 2, w / 2); return put; };
  // A side counter with cupboards, for drinks and cereal: along b, its front on +a. tiles: a splash wall behind it of that color
  function sideCounter(x, z, { angle = 0, length = 4, depth = 0.7, color = '#a8683a', top = '#6d675f', tiles = null } = {}) {
    const put = standing(x, z, angle, length, depth, 1.4), l = length / 2, d = depth / 2;
    put('wood', -d, d, 0.08, 0.86, -l, l, color, { top: false }); put('plain', -d, d + 0.03, 0.86, 0.91, -l, l, top);
    for (let i = 1, n = Math.round(length / 0.6); i < n; i++) put('plain', d, d + 0.006, 0.12, 0.84, -l + (i * length) / n - 0.008, -l + (i * length) / n + 0.008, '#4a3524');
    if (tiles) put('tile', -d - 0.02, -d, 0.91, 2.2, -l, l, tiles);
    return put; // a and b for what stands on it, at height 0.91
  }
  // These stand on a side counter: put, from sideCounter; e: where along it
  function sodaMachine(put, e, { color = '#b3121d' } = {}) { put('plain', -0.3, 0.12, 0.91, 1.75, e - 0.38, e + 0.38, '#26272a'); put('plain', 0.12, 0.13, 1.35, 1.7, e - 0.36, e + 0.36, color, { glow: true }); for (let i = 0; i < 5; i++) put('plain', 0.12, 0.2, 1.2, 1.28, e - 0.3 + i * 0.14, e - 0.24 + i * 0.14, STEEL); }
  function juiceMachine(put, e, { color = '#f0a020' } = {}) { put('plain', -0.28, 0.14, 0.91, 1.6, e - 0.24, e + 0.24, '#e6e6e2'); put('plain', 0.14, 0.15, 1.25, 1.56, e - 0.21, e + 0.21, color, { glow: true }); }
  function coffeeUrns(put, e) { for (const s of [-0.18, 0.18]) { put('plain', -0.18, 0.14, 0.91, 1.45, e + s - 0.14, e + s + 0.14, STEEL); put('plain', -0.14, 0.1, 1.45, 1.5, e + s - 0.1, e + s + 0.1, BLACK); } }
  function cereal(put, e, count = 5) { for (let i = 0; i < count; i++) { const c = e + (i - (count - 1) / 2) * 0.22; put('carpet', -0.12, 0.08, 1.12, 1.55, c - 0.08, c + 0.08, ['#d9a650', '#c4482f', '#e3c98a', '#8a5a34', '#c9824a'][i % 5]); put('plain', -0.13, 0.09, 1.55, 1.6, c - 0.09, c + 0.09, BLACK); put('plain', -0.03, 0.12, 0.98, 1.12, c - 0.03, c + 0.03, BLACK); } put('wood', -0.16, 0.12, 0.91, 0.94, e - count * 0.12, e + count * 0.12, '#b98a55'); }
  function plates(put, e, a = 0, stacks = 3) { for (let i = 0; i < stacks; i++) { const [x, z] = put.spot(a, e + (i - (stacks - 1) / 2) * 0.3); b.cylinder('plain', x, z, 0.13, 0.92, 1.12 + 0.05 * (i % 2), PLATE, { segments: 10, under: false }); } }
  // These stand on the floor
  function softServe(x, z, angle = 0) { const put = standing(x, z, angle, 0.65, 0.8, 1.6); put('plain', -0.4, 0.36, 0, 1.6, -0.32, 0.32, STEEL); put('plain', 0.36, 0.38, 1.2, 1.55, -0.3, 0.3, '#1d2430'); for (const e of [-0.16, 0, 0.16]) put('plain', 0.36, 0.46, 1.0, 1.15, e - 0.03, e + 0.03, BLACK); put('plain', 0.36, 0.5, 0.78, 0.82, -0.25, 0.25, BLACK); }
  // The round Mongolian grill, open all round, with a hood over it
  function roundGrill(x, z, { hood = 2.4, ceiling = 3.6 } = {}) {
    b.cylinder('plain', x, z, 0.85, 0.08, 0.8, STEEL, { segments: 20 }).cylinder('plain', x, z, 1.0, 0.8, 0.84, PALE_STEEL, { segments: 20 }).cylinder('plain', x, z, 0.86, 0.84, 0.92, '#1b1b1c', { segments: 20 });
    if (hood) b.cylinder('plain', x, z, 1.05, hood, hood + 0.45, STEEL, { segments: 20 }).cylinder('plain', x, z, 0.35, hood + 0.45, ceiling, STEEL, { segments: 12, top: false });
    b.block(Array.from({ length: 12 }, (_, i) => [x + 1.02 * Math.cos((i * Math.PI) / 6), z + 1.02 * Math.sin((i * Math.PI) / 6)]), 0, 1);
  }
  // A brick or tiled oven with a glowing mouth, facing +a
  function pizzaOven(x, z, angle = 0, { w = 2, depth = 1.4, h = 2.3, color = '#9c4a30' } = {}) {
    const put = standing(x, z, angle, w, depth, h), d = depth / 2;
    put('tile', -d, d, 0, h, -w / 2, w / 2, color); put('plain', d, d + 0.02, 1.0, 1.42, -0.48, 0.48, '#1a0f0a'); put('plain', d + 0.02, d + 0.025, 1.02, 1.14, -0.4, 0.4, '#ff9a3a', { glow: true }); put('plain', d, d + 0.3, 0.92, 0.98, -0.65, 0.65, '#6d675f');
  }
  // A kitchen's back wall seen over the counters, along b facing +a: steel hood, shelf, ovens. Put it against a real wall
  function kitchenLine(x, z, { angle = 0, length = 5, hood = 2.1 } = {}) {
    const put = standing(x, z, angle, length, 0.8, 1.6), l = length / 2;
    put('plain', -0.4, 0.35, 0, 0.9, -l, l, STEEL); put('plain', -0.4, 0.4, 0.9, 0.94, -l, l, PALE_STEEL); put('plain', -0.4, 0.45, hood, hood + 0.5, -l, l, STEEL);
    for (let i = 0, n = Math.max(1, Math.round(length / 1.7)); i < n; i++) { const e = -l + ((i + 0.5) * length) / n; if (i % 2) { put('plain', -0.4, 0.3, 0.94, 1.7, e - 0.5, e + 0.5, '#8f9498'); for (const y of [1.0, 1.36]) put('plain', 0.3, 0.32, y, y + 0.28, e - 0.42, e + 0.42, '#3a3d42'); } else put('plain', -0.25, 0.2, 0.94, 1.0, e - 0.5, e + 0.5, '#1f2022'); }
  }
  // Where dishes go back: a lit steel hatch in a wall, facing +a
  function dishReturn(x, z, angle = 0, w = 2.4) { const put = at(x, z, angle); put('plain', 0, 0.05, 0.8, 2.0, -w / 2 - 0.08, w / 2 + 0.08, STEEL); put('plain', 0.05, 0.06, 0.95, 1.85, -w / 2, w / 2, '#50565c'); put('plain', 0.06, 0.07, 1.7, 1.76, -w / 2, w / 2, LIGHT, { glow: true }); put('plain', 0, 0.35, 0.86, 0.91, -w / 2, w / 2, PALE_STEEL); }
  // The desk where one is let in, the cashier behind it on -a
  function cashier(x, z, angle = 0, { length = 1.6, color = '#a8683a', top = '#6d675f' } = {}) { const put = standing(x, z, angle, length, 0.7, 1.1), l = length / 2; put('wood', -0.33, 0.33, 0, 1.0, -l, l, color, { top: false }); put('plain', -0.35, 0.37, 1.0, 1.05, -l - 0.02, l + 0.02, top); put('plain', -0.1, -0.06, 1.12, 1.42, -0.2, 0.2, BLACK); put('plain', -0.12, -0.04, 1.05, 1.12, -0.04, 0.04, BLACK); put('plain', 0.12, 0.26, 1.05, 1.12, 0.35, 0.45, BLACK); }
  // Queue posts with belts between them, at each [x, z] in turn. The belts block
  function queue(points) { points.forEach(([x, z], i) => { b.cylinder('plain', x, z, 0.16, 0, 0.03, BLACK, { segments: 10, under: false }).cylinder('plain', x, z, 0.03, 0.03, 0.98, BLACK, { segments: 6 }); const q = points[i + 1]; if (!q) return; const l = Math.hypot(q[0] - x, q[1] - z), put = at(x, z, Math.atan2(q[1] - z, q[0] - x)); put('plain', 0, l, 0.86, 0.91, -0.004, 0.004, '#1d1e22'); put.block(-0.1, l + 0.1, 0, 0.98, -0.1, 0.1); }); }
  function plant(x, z, { tall = 1.9, pot = '#8a8378' } = {}) { b.cylinder('plain', x, z, 0.24, 0, 0.45, pot, { segments: 10, under: false }).cylinder('wood', x, z, 0.03, 0.45, tall * 0.6, '#6b5138', { segments: 5, top: false, under: false }); [[0, 0, 0.36, 0.55, 0.85], [0.16, 0.1, 0.26, 0.72, 1], [-0.14, -0.12, 0.28, 0.66, 0.94]].forEach(([dx, dz, r, y0, y1], i) => b.cylinder('carpet', x + dx, z + dz, r, tall * y0, tall * y1, ['#4f7a42', '#5f8c4b', '#446e3a'][i], { segments: 7 })); b.blockBox(x - 0.26, x + 0.26, 0, tall, z - 0.26, z + 0.26); }
  // A round column of the building
  const column = (x, z, r, y1, color = '#ece6d8') => b.cylinder('plain', x, z, r, 0, y1, color, { segments: 18, solid: true, top: false, under: false });

  // ---------- on walls and overhead ----------
  // A lit menu screen hung from the ceiling, facing +a (and dark behind)
  function screen(x, z, angle, { y = 2.35, w = 1.0, h = 0.56, ceiling = 3.6, color = '#2f74c9' } = {}) { const put = at(x, z, angle); put('plain', -0.04, 0.02, y, y + h, -w / 2, w / 2, BLACK); put('plain', 0.02, 0.025, y + 0.04, y + h - 0.04, -w / 2 + 0.04, w / 2 - 0.04, color, { glow: true }); put('plain', 0.025, 0.028, y + h - 0.16, y + h - 0.1, -w / 2 + 0.1, w * 0.1, '#e8f1fb', { glow: true }); for (let i = 0; i < 3; i++) put('plain', 0.025, 0.028, y + 0.1 + i * 0.09, y + 0.13 + i * 0.09, -w / 2 + 0.1, w * (0.3 - i * 0.08), '#bcd4f1', { glow: true }); if (ceiling > y + h) put('plain', -0.03, 0, y + h, ceiling, -0.015, 0.015, BLACK, { top: false, under: false }); }
  // An arched window drawn on a wall that faces (nx, nz), (x, z) the middle of its foot on the wall's face. arch: 'round', 'pointed'
  // or null; rise: how much of its height the arch takes; material: 'view' (outdoors) or 'glass' (stained glass). bars: { across, up }
  function archWindow(x, z, nx, nz, w, y0, y1, { arch = 'round', rise = null, material = 'view', across = 2, up = 2, frame = '#ece6d8', bar = '#6d7278', thick = 0.05, border = 0.12 } = {}) {
    const tx = nz, tz = -nx, top = arch ? Math.min(y1 - y0, rise ?? (arch === 'round' ? w / 2 : w * 0.8)) : 0, spring = y1 - top; // (tx, tz): toward the viewer's right
    const half = (u, k) => { const t = k / 8; if (arch === 'round') return [u * Math.cos((t * Math.PI) / 2), Math.sin((t * Math.PI) / 2)]; return [u * (1 - t), Math.sqrt(Math.max(0, 1 - (1 - t) ** 2 * 0) ) * (1 - (1 - t) ** 1.8)]; };
    const line = [[-1, y0], [1, y0]]; // the outline, counterclockwise as the viewer sees it: [-1..1 across, y]
    if (arch) { for (let k = 0; k <= 8; k++) { const [u, v] = half(1, k); line.push([u, spring + v * top]); } for (let k = 7; k >= 0; k--) { const [u, v] = half(-1, k); line.push([u, spring + v * top]); } } else line.push([1, y1], [-1, y1]);
    const p = (u, y, out) => [x + tx * u + nx * out, y, z + tz * u + nz * out], along = Math.abs(nx) > Math.abs(nz) ? z : x;
    b.quad(material, line.map(([u, y]) => p((u * w) / 2, y, 0.02)), line.map(([u, y]) => (material === 'glass' ? [(u + 1) / 2, (y - y0) / (y1 - y0)] : [(along + (u * w) / 2) / 7, Math.min(1, (y - y0) / Math.max(3, y1 - y0))])), '#ffffff', 1);
    const strip = (u0, h0, u1, h1, wide, color, out) => { const dx = u1 - u0, dy = h1 - h0, l = Math.hypot(dx, dy) || 1, ox = (-dy / l) * (wide / 2), oy = (dx / l) * (wide / 2); b.quad('plain', [p(u0 - ox, h0 - oy, out), p(u1 - ox, h1 - oy, out), p(u1 + ox, h1 + oy, out), p(u0 + ox, h0 + oy, out)], [[0, 0], [1, 0], [1, 1], [0, 1]], color, 1); };
    line.forEach(([u, y], i) => { const [v, h] = line[(i + 1) % line.length]; strip((u * w) / 2, y, (v * w) / 2, h, border, frame, 0.04); });
    const edge = (u) => { if (!arch) return y1; for (let k = 8; k > 0; k--) { const [a, v] = half(1, k), [c, o] = half(1, k - 1); if (Math.abs(u) <= c + 1e-6 && Math.abs(u) >= a - 1e-6) return spring + top * (v + ((o - v) * (Math.abs(u) - a)) / (c - a || 1)); } return y1; };
    for (let i = 1; i < across; i++) { const u = -1 + (2 * i) / across; strip((u * w) / 2, y0, (u * w) / 2, edge(u), thick, bar, 0.03); }
    for (let i = 1; i <= up; i++) { const y = y0 + ((spring - y0) * i) / (up + (arch ? 0 : 1)); strip(-w / 2, y, w / 2, y, thick, bar, 0.03); }
  }
  // One word on a square sign or down a hanging banner. index: into the plan's `rooms`, which must hold the word
  const word = (index) => [(index % 16) / 16, 1 - (4 + Math.floor(index / 16) / 2 + 0.5) / 8, (index % 16) / 16 + 1 / 16, 1 - (4 + Math.floor(index / 16) / 2) / 8];
  // A cardinal banner on a wall face, from y1 down to y0, the word reading upward
  function banner(x, z, nx, nz, index, { y0 = 3.6, y1 = 5.8, w = 0.7 } = {}) {
    const put = at(x, z, Math.atan2(nz, nx)), h = y1 - y0, l = Math.min(h, w * 2.4), m = (y0 + y1) / 2, [u0, v0, u1, v1] = word(index), tx = nz * (w / 2), tz = -nx * (w / 2), o = 0.13;
    put('plain', 0.08, 0.11, y0, y1, -w / 2, w / 2, CARDINAL); put('plain', 0, 0.12, y1, y1 + 0.04, -w / 2 - 0.08, w / 2 + 0.08, BLACK);
    const v = (v0 + v1) / 2, e = (v1 - v0) * 0.24, k = (u1 - u0) * 0.03; // only the band the word stands in, turned a quarter
    b.quad('pictures', [[x - tx + nx * o, m - l / 2, z - tz + nz * o], [x + tx + nx * o, m - l / 2, z + tz + nz * o], [x + tx + nx * o, m + l / 2, z + tz + nz * o], [x - tx + nx * o, m + l / 2, z - tz + nz * o]], [[u0 + k, v + e], [u0 + k, v - e], [u1 - k, v - e], [u1 - k, v + e]], '#ffffff', 1);
  }
  // The same word level, w wide: a station's sign, white on cardinal
  function sign(x, y, z, nx, nz, index, w = 1) { const [u0, v0, u1, v1] = word(index), v = (v0 + v1) / 2, e = (v1 - v0) * 0.24; b.picture([u0, v - e, u1, v + e], x + nx * 0.03, y, z + nz * 0.03, nx, nz, w, w * 0.48); }
  // The black iron ring with candle lamps, its rim at height y, hung from the ceiling at `top`
  function ringLamp(x, z, y, { radius = 1.0, lamps = 12, top = y + 1.5 } = {}) {
    const n = 16, p = (r, t) => [x + r * Math.cos(t), z + r * Math.sin(t)];
    for (let i = 0; i < n; i++) { const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2; b.prism('plain', [p(radius - 0.09, t0), p(radius - 0.09, t1), p(radius, t1), p(radius, t0)], y, y + 0.2, '#2a2725'); b.prism('plain', [p(radius - 0.075, t0), p(radius - 0.075, t1), p(radius - 0.015, t1), p(radius - 0.015, t0)], y - 0.004, y, '#ffe9b8', { glow: true, sides: false, top: false }); }
    for (let i = 0; i < lamps; i++) { const [u, w] = p(radius - 0.045, (i / lamps) * Math.PI * 2); b.cylinder('plain', u, w, 0.055, y + 0.2, y + 0.46, FLAME, { segments: 5, glow: true, under: false }); }
    for (let i = 0; i < 4; i++) { const [u, w] = p(radius - 0.05, (i / 4) * Math.PI * 2 + 0.4); beam([u, y + 0.2, w], [x, Math.min(top, y + 1.2), z], 0.02, 0.02, '#2a2725'); }
    if (top > y + 1.2) beam([x, y + 1.2, z], [x, top, z], 0.03, 0.03, '#2a2725');
  }
  // The big red lamp of folded petals, its middle at height y
  function petalLamp(x, z, y, { radius = 0.5, top = y + 1, color = '#d3171c' } = {}) {
    for (const [n, r, y0, y1, turn, c] of [[9, radius, 0.02, 0.3, 0, color], [8, radius * 0.72, -0.16, 0.26, 0.35, '#b90f16'], [6, radius * 0.42, -0.26, 0.1, 0.1, '#e8402c']]) for (let i = 0; i < n; i++) {
      const t = turn + (i / n) * Math.PI * 2, s = (Math.PI / n) * 1.15, p = (rr, tt, h) => [x + rr * Math.cos(tt), y + h, z + rr * Math.sin(tt)];
      sheet('plain', [p(r * 0.3, t - s, y1), p(r * 0.3, t + s, y1), p(r, t + s, (y0 + y1) / 2), p(r * 0.92, t + s * 0.4, y0), p(r * 0.92, t - s * 0.4, y0), p(r, t - s, (y0 + y1) / 2)], Array(6).fill([0, 0]), c, i % 2 ? 1 : 0.86);
    }
    b.cylinder('plain', x, z, radius * 0.22, y - 0.12, y + 0.1, '#ffb04a', { segments: 8, glow: true }); beam([x, y + 0.28, z], [x, top, z], 0.02, 0.02, BLACK);
  }
  // A dropped ring of ceiling, or (r0 0) a disc, its underside at y; edge: a line of hidden light round its rim
  function ceilingRing(x, z, r0, r1, y0, y1, { color = '#eee8db', edge = false } = {}) { const n = 28, p = (r, i) => [x + r * Math.cos((i / n) * Math.PI * 2), z + r * Math.sin((i / n) * Math.PI * 2)]; for (let i = 0; i < n; i++) { b.prism('plain', r0 ? [p(r0, i), p(r0, i + 1), p(r1, i + 1), p(r1, i)] : [[x, z], p(r1, i), p(r1, i + 1)], y0, y1, color, { glow: true }); if (edge) b.prism('plain', [p(r1, i), p(r1, i + 1), p(r1 + 0.05, i + 1), p(r1 + 0.05, i)], y1 - 0.06, y1, LIGHT, { glow: true }); } }
  const SKY = [0.05, 0.86, 0.45, 0.99]; // the part of the outdoors picture that is only sky
  // A flat skylight in a ceiling, its underside at y
  function skylight(x0, x1, z0, z1, y, { across = 2, color = '#e9e4d8' } = {}) {
    const [u0, v0, u1, v1] = SKY; b.quad('view', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], '#ffffff', 1);
    for (let i = 0; i <= across; i++) { const z = z0 + ((z1 - z0) * i) / across; b.box('plain', x0, x1, y - 0.05, y, z - 0.03, z + 0.03, color); } for (const x of [x0, x1]) b.box('plain', x - 0.03, x + 0.03, y - 0.05, y, z0, z1, color);
  }
  // A round skylight with spokes, in a ceiling whose underside is at y
  function roundSkylight(x, z, r, y, { spokes = 10, color = '#e9e4d8', hub = 0.18 } = {}) {
    const n = spokes * 2, p = (rr, i) => [x + rr * Math.cos((i / n) * Math.PI * 2), y, z + rr * Math.sin((i / n) * Math.PI * 2)], [u0, v0, u1, v1] = SKY, uv = ([u, , w]) => [u0 + ((u - x + r) / (2 * r)) * (u1 - u0), v0 + ((w - z + r) / (2 * r)) * (v1 - v0)];
    const ring = Array.from({ length: n }, (_, i) => p(r, i)); b.quad('view', ring, ring.map(uv), '#ffffff', 1);
    for (let i = 0; i < n; i += 2) { const q = p(r, i); beam([x, y - 0.05, z], [q[0], y - 0.05, q[2]], 0.14, 0.08, color); }
    ceilingRing(x, z, 0, r * hub, y - 0.1, y - 0.02, { color }); ceilingRing(x, z, r, r + 0.18, y - 0.18, y, { color });
  }
  // One slope of a roof seen from below: from the eave line (z = zEave, height yEave) to the ridge (z = zRidge, height yRidge), along x.
  // skylights: [[x0, x1, s0, s1], ...], s from 0 at the eave to 1 at the ridge
  function slope(x0, x1, zEave, yEave, zRidge, yRidge, { material = 'wood', color = '#b27a45', shade = 0.95, skylights = [] } = {}) {
    const p = (x, s, drop = 0) => [x, yEave + (yRidge - yEave) * s - drop, zEave + (zRidge - zEave) * s], long = Math.hypot(yRidge - yEave, zRidge - zEave);
    const down = (points) => (zRidge > zEave ? points : [...points].reverse()); // seen from below
    b.quad(material, down([p(x0, 0), p(x1, 0), p(x1, 1), p(x0, 1)]), down([[0, x0 / 1.6], [0, x1 / 1.6], [long / 1.6, x1 / 1.6], [long / 1.6, x0 / 1.6]]), color, shade);
    const [u0, v0, u1, v1] = SKY;
    for (const [a, c, s0, s1] of skylights) { b.quad('view', down([p(a, s0, 0.02), p(c, s0, 0.02), p(c, s1, 0.02), p(a, s1, 0.02)]), down([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), '#ffffff', 1); for (const [q, r] of [[p(a, s0, 0.03), p(c, s0, 0.03)], [p(a, s1, 0.03), p(c, s1, 0.03)], [p(a, s0, 0.03), p(a, s1, 0.03)], [p(c, s0, 0.03), p(c, s1, 0.03)]]) beam(q, r, 0.08, 0.06, '#7a5230', 'wood'); }
  }
  // A triangle of wall under a roof, at x, facing nx (1 or -1): from the eaves (z0, z1 at height y) to the ridge
  function gable(x, nx, z0, z1, y, ridgeY, color = '#f1ede4') { const q = [[x, y, z0], [x, y, z1], [x, ridgeY, (z0 + z1) / 2]]; b.quad('plain', nx > 0 ? [q[1], q[0], q[2]] : q, [[0, 0], [1, 0], [0.5, 1]], color, 0.92); }
  // An arched opening's head in a wall along x, whose faces are z0 and z1: the wall over a round or pointed arch between
  // x0 and x1, from the arch's foot (spring) up to y1. The opening is walked through, so spring at 2.2 m or more
  function archHead(x0, x1, z0, z1, spring, crown, y1, { arch = 'pointed', color = '#f1ede4', lattice = null, steps = 10 } = {}) {
    const m = (x0 + x1) / 2, w = (x1 - x0) / 2, h = (x) => { const u = Math.abs(x - m) / w; return spring + (crown - spring) * (arch === 'round' ? Math.sqrt(Math.max(0, 1 - u * u)) : 1 - u ** 1.8); };
    for (let i = 0; i < steps; i++) {
      const a = x0 + ((x1 - x0) * i) / steps, c = x0 + ((x1 - x0) * (i + 1)) / steps, ya = h(a), yc = h(c), t = [[0, 0], [1, 0], [1, 1], [0, 1]];
      b.quad('plain', [[a, ya, z1], [c, yc, z1], [c, y1, z1], [a, y1, z1]], t, color, 0.95); b.quad('plain', [[c, yc, z0], [a, ya, z0], [a, y1, z0], [c, y1, z0]], t, color, 0.92);
      b.quad('plain', [[a, ya, z0], [c, yc, z0], [c, yc, z1], [a, ya, z1]], t, color, 0.78);
      if (lattice) { const zm = (z0 + z1) / 2; sheet('plain', [[a, spring, zm], [c, spring, zm], [c, yc, zm], [a, ya, zm]], t, lattice, 0.9); }
    }
    if (lattice) for (let i = 1; i < 6; i++) { const x = x0 + ((x1 - x0) * i) / 6; for (const z of [z0 + 0.02, z1 - 0.02]) b.box('plain', x - 0.03, x + 0.03, spring, h(x), Math.min(z, (z0 + z1) / 2), Math.max(z, (z0 + z1) / 2), '#3a2a1f', { top: false }); }
  }
  // A floor laid over another as a pattern: pale tile with dark strips scattered in it, by a fixed rule
  function strips(x0, x1, z0, z1, { color = '#4d4f52', w = 1.2, d = 0.3, step = 2.4 } = {}) { for (let i = 0, x = x0 + step / 2; x < x1 - w; x += step, i++) for (let j = 0, z = z0 + step / 2; z < z1 - d; z += step * 0.75, j++) if ((i * 7 + j * 5) % 3) { const o = ((i * 13 + j * 29) % 10) / 10; b.box('tile', x + o * 0.8, Math.min(x1, x + o * 0.8 + w), 0, 0.004, z + o * 0.4, z + o * 0.4 + d, color, { sides: false, under: false }); } }

  return { at, beam, sheet, chair, longTable, roundTable, highTable, counter, curvedCounter, curvedWall, sideCounter, sodaMachine, juiceMachine, coffeeUrns, cereal, plates, softServe, roundGrill, pizzaOven, kitchenLine, dishReturn, cashier, queue, plant, column, screen, archWindow, banner, sign, ringLamp, petalLamp, ceilingRing, skylight, roundSkylight, slope, gable, archHead, strips };
}

// The walkable ceiling over a room that is not a rectangle: rings for kit.ceilings
export const ceilingOver = (kit, ring, height) => kit.ceilings.push({ ring: ring.map(([x, z]) => ({ x, z })), height });
export { rect, DARK };
