// Pieces the 28th Street houses are dressed with (used by row-house.js):
// porticoes, verandas, round porches, upper galleries, entrance canopies,
// dormers, front gables, fences, rails, and lettering. All in campus-grid
// meters on a Builder; `facing` is -1 for a front that looks down x (the
// north side of the street), +1 for one that looks up x. Each returns the
// outlines that should block walking, if any, and walk surfaces where you can
// stand on it.
import { rectangle, circle } from './kit.js';

const scene = (g, ring) => ring.map(([x, z]) => g.toScene(x, z));
const between = (a, b) => [Math.min(a, b), Math.max(a, b)];

// A low railing round three sides of a raised floor at height y (outer edge at `outer`)
export function rail(g, layer, xa, xb, z0, z1, y, outer, h = 1.0) {
  const t = 0.06;
  g.box(layer, outer - t, outer + t, y + h - 0.08, y + h, z0, z1, { bottom: true });
  for (const z of [z0 + t, z1 - t]) g.box(layer, xa, xb, y + h - 0.08, y + h, z - t, z + t, { bottom: true });
  const bars = Math.max(2, Math.round((z1 - z0) / 0.4));
  for (let i = 0; i <= bars; i++) { const z = z0 + t + ((z1 - z0 - 2 * t) * i) / bars; g.box(layer, outer - 0.025, outer + 0.025, y, y + h - 0.08, z - 0.025, z + 0.025); }
}

// The raised porch floor and its steps down to the walk, with walk surfaces
function deck(g, layer, xa, xb, z0, z1, height, facing, stepW) {
  const out = facing < 0 ? xa : xb, mid = (z0 + z1) / 2, steps = Math.max(1, Math.round(height / 0.16)), run = 0.3;
  g.box(layer, xa, xb, 0, height, z0, z1);
  for (let i = 0; i < steps; i++) {
    const [s0, s1] = between(out + facing * i * run, out + facing * (i + 1) * run);
    g.box(layer, s0, s1, 0, height - (i + 1) * (height / steps) + height / steps / 2, mid - stepW / 2, mid + stepW / 2);
  }
  const foot = out + facing * steps * run;
  const [r0, r1] = between(out, foot);
  return [
    { ring: scene(g, rectangle(xa, xb, z0, z1)), y: height },
    { ring: scene(g, rectangle(r0, r1, mid - stepW / 2, mid + stepW / 2)), ramp: { from: g.toScene(foot, mid), to: g.toScene(out, mid), y0: 0, y1: height } },
  ];
}

// A column: round (a 12-sided drum with a square cap) or square
function column(g, layer, x, z, r, y0, y1, round) {
  if (round) { g.cylinder(layer, x, z, r, y0 + 0.25, y1 - 0.2, { sides: 12, cap: false }); g.box(layer, x - r * 1.3, x + r * 1.3, y0, y0 + 0.25, z - r * 1.3, z + r * 1.3); g.box(layer, x - r * 1.3, x + r * 1.3, y1 - 0.2, y1, z - r * 1.3, z + r * 1.3, { bottom: true }); }
  else g.box(layer, x - r, x + r, y0, y1, z - r, z + r);
  return scene(g, rectangle(x - r, x + r, z - r, z + r));
}

// A portico or veranda: columns along the outer edge carrying a beam, then a
// pediment, a flat roof, or a balcony. p: { z0, z1, depth, height, columns,
// round, column, roof, layer, floor, deck, beam, rise, letters, lettersColor }
export function portico(g, spec, face, facing, p) {
  const layer = p.layer ?? spec.trim ?? 'white';
  const depth = p.depth ?? 2.8, height = p.height, z0 = p.z0, z1 = p.z1;
  const out = face + facing * depth;
  const [xa, xb] = between(face, out);
  const decks = p.deck === 0 ? [] : deck(g, p.floor ?? 'castStone', xa, xb, z0, z1, p.deck ?? 0.45, facing, Math.min(3.2, (z1 - z0) * 0.5));
  const base = p.deck === 0 ? 0 : p.deck ?? 0.45;
  if (p.columns === 0) return { blocks: [], walk: decks }; // steps and a landing only
  const r = (p.column ?? 0.5) / 2, n = p.columns ?? 4, xc = out - facing * (r + 0.12);
  const blocks = [];
  for (let i = 0; i < n; i++) {
    const z = z0 + r + 0.12 + ((z1 - z0 - 2 * r - 0.24) * i) / Math.max(1, n - 1);
    blocks.push(column(g, layer, xc, z, r, base, height, p.round));
  }
  const beam = p.beam ?? 0.6;
  g.box(layer, xa - 0.1, xb + 0.1, height, height + beam, z0 - 0.1, z1 + 0.1, { bottom: true });
  if (p.roof === 'pediment') {
    const rise = p.rise ?? Math.min(2.4, (z1 - z0) * 0.24);
    g.gableRoof(xa - 0.1, xb + 0.1, z0 - 0.1, z1 + 0.1, height + beam, rise, { overhang: 0.3, layer: spec.roofLayer ?? 'roof', ridge: 'x', gable: layer });
    if (p.letters) lettering(g, p.letters, out + facing * 0.15, (z0 + z1) / 2, Math.min(z1 - z0 - 2, p.letters.length * 1.0), height + beam + rise * 0.18, height + beam + rise * 0.62, facing, p.lettersColor ?? spec.lettersColor, p.font);
  } else if (p.roof === 'balcony') {
    g.box(layer, xa - 0.15, xb + 0.15, height + beam, height + beam + 0.12, z0 - 0.15, z1 + 0.15, { bottom: true, topLayer: 'castStone' });
    rail(g, p.railLayer ?? 'black', xa, xb, z0 - 0.1, z1 + 0.1, height + beam + 0.12, out + facing * 0.05);
  } else {
    g.box(layer, xa - 0.2, xb + 0.2, height + beam, height + beam + 0.15, z0 - 0.2, z1 + 0.2, { bottom: true, topLayer: 'gravel' });
  }
  if (p.frieze) lettering(g, p.frieze, out + facing * 0.16, (z0 + z1) / 2, Math.min(z1 - z0 - 1, p.frieze.length * 0.42), height + 0.12, height + beam - 0.12, facing, p.lettersColor ?? spec.lettersColor ?? '#2B2622', 'serif');
  return { blocks, walk: decks };
}

// A round porch: columns on a half circle in front of the door, carrying a
// curved band (lettered across its front) under a flat top. p: { at, radius, height, band, columns, letters }
export function rotunda(g, spec, face, facing, p) {
  const layer = p.layer ?? spec.trim ?? 'white';
  const R = p.radius ?? 2.4, h = p.height ?? 3.2, band = p.band ?? 1.4, cz = p.at;
  const half = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [face - facing * 0.05 + facing * Math.sin(a) * R, cz + Math.cos(a) * R]; });
  const ring = facing < 0 ? half : [...half].reverse();
  const walk = deck(g, p.floor ?? 'castStone', ...between(face, face + facing * (R + 0.3)), cz - R - 0.3, cz + R + 0.3, 0.3, facing, 2.6);
  g.prism(layer, ring, h, h + band, { cap: true, capLayer: 'gravel' });
  g.flat(layer, ring, h, -1);
  const blocks = [];
  const n = p.columns ?? 4;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI;
    blocks.push(column(g, layer, face + facing * Math.sin(a) * (R - 0.35), cz + Math.cos(a) * (R - 0.35), 0.24, 0.3, h, true));
  }
  if (p.letters) lettering(g, p.letters, face + facing * (R + 0.04), cz, Math.min(2 * R - 0.8, p.letters.length * 1.25), h + 0.15, h + band - 0.15, facing, p.lettersColor ?? spec.lettersColor, p.font);
  return { blocks, walk };
}

// An upper gallery all along a front: a slab at y with a railing, slim posts
// down to the ground, and the roof reaching out over it on exposed rafters
export function gallery(g, spec, s, facing, p) {
  const face = facing < 0 ? s.x0 : s.x1, depth = p.depth ?? 1.6, out = face + facing * depth;
  const [xa, xb] = between(face, out), layer = p.layer ?? spec.trim ?? 'white';
  g.box(layer, xa, xb, p.y - 0.25, p.y, s.z0, s.z1, { bottom: true });
  rail(g, p.railLayer ?? 'black', xa, xb, s.z0, s.z1, p.y, out - facing * 0.05);
  const blocks = [];
  for (let z = s.z0 + 0.3; z < s.z1; z += p.posts ?? 4.2) { g.box(layer, out - facing * 0.18 - 0.08, out - facing * 0.18 + 0.08, 0, p.y - 0.25, z - 0.08, z + 0.08); blocks.push(scene(g, rectangle(out - facing * 0.18 - 0.08, out - facing * 0.18 + 0.08, z - 0.08, z + 0.08))); }
  const roofOut = face + facing * (depth + 0.4), [ra, rb] = between(face, roofOut);
  g.box(p.roofLayer ?? layer, ra, rb, s.top - 0.05, s.top + 0.25, s.z0 - 0.3, s.z1 + 0.3, { bottom: true, topLayer: 'gravel' });
  for (let z = s.z0 + 0.5; z < s.z1; z += 2.1) g.box(p.roofLayer ?? layer, ra, rb, s.top - 0.32, s.top - 0.05, z - 0.09, z + 0.09, { bottom: true });
  return { blocks, walk: [] };
}

// A flat canopy over an entrance: { at, w, depth, y }
export function canopy(g, spec, face, facing, p) {
  const [xa, xb] = between(face, face + facing * (p.depth ?? 1.4));
  g.box(p.layer ?? spec.trim ?? 'white', xa, xb, p.y, p.y + 0.25, p.at - p.w / 2, p.at + p.w / 2, { bottom: true, topLayer: 'gravel' });
}

// A box standing proud of the front, e.g. a lettered panel: { at, w, y0, y1, depth, layer, letters }
export function panel(g, spec, face, facing, p) {
  const out = face + facing * (p.depth ?? 0.6), [xa, xb] = between(face - facing * 0.05, out);
  g.box(p.layer ?? spec.trim ?? 'white', xa, xb, p.y0, p.y1, p.at - p.w / 2, p.at + p.w / 2, { bottom: true, topLayer: p.layer ?? spec.trim ?? 'white' });
  if (p.letters) lettering(g, p.letters, out, p.at, Math.min(p.w - 0.6, p.letters.length * 1.1), p.y0 + (p.y1 - p.y0) * 0.2, p.y1 - (p.y1 - p.y0) * 0.2, facing, p.lettersColor ?? spec.lettersColor, p.font);
}

// Dormers along the street slope of a pitched roof
export function dormers(g, spec, s, facing, d) {
  const o = spec.overhang ?? 0.35, half = (s.x1 - s.x0) / 2 + o;
  const inset = d.inset ?? 1.0; // from the eave, along the slope's plan
  const base = s.top + (s.rise * inset) / half; // the roof's height where the dormer's front stands
  const front = (facing < 0 ? s.x0 - o : s.x1 + o) - facing * inset;
  const w = d.w ?? 1.6, h = d.h ?? 1.5, n = d.n ?? 3;
  const back = front - facing * (h * half) / s.rise; // where the dormer roof meets the main roof
  const [xa, xb] = between(front, back);
  for (let i = 0; i < n; i++) {
    const z = s.z0 + ((s.z1 - s.z0) * (i + 0.5)) / n;
    const box = d.layer ?? spec.trim ?? 'white';
    const [fa, fb] = facing < 0 ? [[front, z - w / 2], [front, z + w / 2]] : [[front, z + w / 2], [front, z - w / 2]];
    g.box(box, xa, xb, s.top, base + h, z - w / 2, z + w / 2, { skip: facing < 0 ? 'left' : 'right' });
    g.quad(box, [fa[0], s.top, fa[1]], [fb[0], s.top, fb[1]], [fb[0], base + h, fb[1]], [fa[0], base + h, fa[1]], [facing, 0, 0]);
    g.box('glass', front + facing * 0.02, front + facing * 0.03, base + 0.25, base + h - 0.2, z - w / 2 + 0.3, z + w / 2 - 0.3);
    g.gableRoof(xa, xb, z - w / 2, z + w / 2, base + h, 0.7, { overhang: 0.12, layer: spec.roofLayer ?? 'roof', ridge: 'x', gable: box });
  }
}

// A gable over the middle of the front, its triangle facing the street: { at, w, rise, letters }
export function frontGable(g, spec, s, facing, p) {
  const face = facing < 0 ? s.x0 : s.x1, half = (s.x1 - s.x0) / 2;
  const rise = p.rise ?? Math.min(s.rise, p.w * 0.38);
  const depth = Math.min(half, (rise * half) / Math.max(0.1, s.rise) + 0.3); // until it meets the main roof
  const [xa, xb] = between(face + facing * (p.proud ?? 0.15), face - facing * depth);
  g.box(spec.body, xa, xb, s.top - 0.3, s.top, p.at - p.w / 2, p.at + p.w / 2, { bottom: true });
  g.gableRoof(xa, xb, p.at - p.w / 2, p.at + p.w / 2, s.top, rise, { overhang: 0.3, layer: spec.roofLayer ?? 'roof', ridge: 'x', gable: p.layer ?? spec.body });
  if (p.oculus) g.cylinder('white', face + facing * 0.2, p.at, 0.4, s.top + rise * 0.5, s.top + rise * 0.5 + 0.02, { sides: 14 });
  if (p.letters) lettering(g, p.letters, face + facing * (p.proud ?? 0.15) + facing * 0.04, p.at, Math.min(p.w - 1.6, p.letters.length * 0.95), s.top + rise * 0.08, s.top + rise * 0.4, facing, p.lettersColor ?? spec.lettersColor, p.font);
}

// Lettering on a plane facing the street at x, centred on z
export function lettering(g, text, x, z, width, y0, y1, facing, color = '#1F2A44', font = 'serif') {
  const [a, b] = facing < 0 ? [z - width / 2, z + width / 2] : [z + width / 2, z - width / 2];
  g.sign(text, [x, a], [x, b], y0, y1, color, true, font);
}

// Letters stacked one above another (a tall sign near a corner): { at, y, size, letters }
export function stacked(g, face, facing, p, color, font) {
  const chars = [...p.letters];
  chars.forEach((c, i) => {
    const y = p.y - i * p.size * 1.05;
    lettering(g, c, face + facing * 0.08, p.at, p.size * 0.8, y - p.size, y, facing, color, font);
  });
}

// A fence along the front at distance `offset` from the face, from z0 to z1,
// with a gap for the walk: { offset, height, gap, kind: 'iron' | 'wall', at }
export function fence(g, face, facing, z0, z1, f) {
  const x = face + facing * f.offset, h = f.height ?? 1.0, t = f.kind === 'wall' ? 0.3 : 0.06;
  const gap = f.gap ?? 2.4, at = f.at ?? (z0 + z1) / 2;
  const blocks = [];
  for (const [a, b] of [[z0, at - gap / 2], [at + gap / 2, z1]]) {
    if (b - a < 0.3) continue;
    if (f.kind === 'wall') g.box(f.layer ?? 'brick', x - t, x + t, 0, h, a, b, { topLayer: f.cap ?? 'castStone' });
    else {
      g.box(f.layer ?? 'black', x - t, x + t, h - 0.06, h, a, b, { bottom: true });
      g.box(f.layer ?? 'black', x - t, x + t, 0.12, 0.18, a, b, { bottom: true });
      for (let z = a + 0.15; z < b; z += 0.16) g.box(f.layer ?? 'black', x - 0.018, x + 0.018, 0, h, z - 0.018, z + 0.018);
      if (f.posts) for (let z = a; z <= b + 0.01; z += f.posts) g.box(f.postLayer ?? 'white', x - 0.22, x + 0.22, 0, h + 0.25, Math.min(b, z) - 0.22, Math.min(b, z) + 0.22);
    }
    blocks.push(scene(g, rectangle(x - Math.max(t, f.posts ? 0.22 : t), x + Math.max(t, f.posts ? 0.22 : t), a, b)));
  }
  return blocks;
}

export { circle };
