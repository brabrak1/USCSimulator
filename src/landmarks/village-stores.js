// USC Village's shop signs, after street photographs (Look Around, 2026):
// lettering on a bar across the shop's arch or along the edge of a thin metal
// canopy, and a round or square sign hanging from an iron bracket beside it.
// The artwork is in village-sign-art.js; Trader Joe's, Target and Live Lagree
// have their fronts in village-markets.js.
//
// Tenants come and go: to change one, edit STORES and its artwork.
//   suite, name, art (its entry in ART), at: [x, z] on the shop's front in scene
//   meters, style ('bar', 'canopy' or 'gable'), size: [width, height] of the
//   lettering in meters, square: true for a square hanging sign.
// Tenants: the Village's directory, winter 2026-27. Places: its directory map
// (uscvillage.com/directorymap), fitted to USC's footprints to about 3 m.
// Seen in photographs: every sign except the ones marked `guess`. Left out:
// FedEx Office (1670) and Terra Mia Pizzeria (1740), both gone, the empty
// suites, and Big Way Hot Pot (1870), planned for February 2027.
import { Builder } from './kit.js';
import { ART } from './village-sign-art.js';

export const STORES = {
  'usc/MHC': [
    { suite: 1410, name: 'Shiekh', art: 'shiekh', at: [12.1, -537.4], style: 'bar', size: [1.7, 0.42], guess: 'front' },
    { suite: 1415, name: 'Amazon', art: 'amazon', at: [18.3, -548.8], style: 'bar', size: [1.9, 0.5], square: true, guess: 'blade' },
    { suite: 1420, name: 'Cafe Dulce', art: 'dulce', at: [5.7, -525.8], style: 'bar', size: [1.6, 0.4] },
    { suite: 1430, name: 'USC Credit Union', art: 'credit', at: [24.1, -562.2], style: 'bar', size: [2.2, 0.34], square: true },
  ],
  'usc/CIC': [
    { suite: 1610, name: 'Gogobop', art: 'gogobop', at: [8.6, -492.2], style: 'bar', size: [1.9, 0.42], guess: 'front' },
    { suite: 1620, name: 'Insomnia Cookies', art: 'insomnia', at: [14.5, -489.0], style: 'bar', size: [2.3, 0.42] },
    { suite: 1630, name: 'Ramen Kenjo', art: 'kenjo', at: [20.7, -485.6], style: 'bar', size: [2.1, 0.42] },
    { suite: 1640, name: 'SunLife Organics', art: 'sunlife', at: [28.3, -481.4], style: 'bar', size: [2.2, 0.32], square: true, guess: 'front' },
    { suite: 1650, name: 'Sweetgreen', art: 'sweetgreen', at: [22.4, -461.5], style: 'canopy', size: [2.1, 0.45], square: true, guess: 'all' },
    { suite: 1660, name: 'Mac EZPC', art: 'mac', at: [9.8, -439.6], style: 'canopy', size: [1.9, 0.42], square: true, guess: 'all' },
  ],
  'usc/MRC': [
    { suite: 1710, name: 'Softies', art: 'softies', at: [73.2, -457.5], style: 'canopy', size: [1.7, 0.72], square: true },
    { suite: 1715, name: 'Yoboseyo! Superette', art: 'yoboseyo', at: [82.2, -442.2], style: 'canopy', size: [1.9, 0.72] },
    { suite: 1720, name: 'USC Roski Eye Institute', art: 'roski', at: [86.5, -433.1], style: 'canopy', size: [2.5, 0.3], square: true },
    { suite: 1730, name: 'Sephora', art: 'sephora', at: [97.6, -410.1], style: 'canopy', size: [2.2, 0.4], square: true, guess: 'all' },
    { suite: 1750, name: 'The Salon', art: 'salon', at: [47.4, -412.2], style: 'canopy', size: [1.8, 0.28] },
  ],
  'usc/NBC': [
    { suite: 1810, name: "Rock & Reilly's", art: 'rock', at: [112.6, -409.6], style: 'gable', size: [2.0, 1.45] },
    { suite: 1815, name: 'GNC', art: 'gnc', at: [106.0, -423.0], style: 'canopy', size: [1.4, 0.55], square: true },
    { suite: 1820, name: 'Starbucks', art: 'starbucks', at: [100.1, -435.6], style: 'canopy', size: [2.2, 0.42] },
    { suite: 1824, name: 'Simply Nail Bar +', art: 'nailPlus', at: [92.2, -454.4], style: 'canopy', size: [2.1, 0.36], square: true },
    { suite: 1830, name: 'Simply Nail Bar', art: 'nail', at: [89.1, -461.2], style: 'canopy', size: [2.0, 0.36], square: true },
    { suite: 1835, name: "Jimmy John's", art: 'jimmy', at: [85.2, -468.3], style: 'canopy', size: [2.0, 0.8] },
    { suite: 1840, name: 'CAVA', art: 'cava', at: [80.6, -492.0], style: 'canopy', size: [1.3, 0.45], square: true },
    { suite: 1845, name: 'Bruxie', art: 'bruxie', at: [87.6, -504.8], style: 'canopy', size: [1.7, 0.45], guess: 'all' },
    { suite: 1850, name: 'Il Giardino', art: 'giardino', at: [94.2, -515.6], style: 'canopy', size: [1.9, 0.6], guess: 'front' },
    { suite: 1860, name: 'Bank of America', art: 'bank', at: [122.9, -510.8], style: 'canopy', size: [2.2, 0.26], square: true, guess: 'all' },
    { suite: 1865, name: 'Village Cobbler', art: 'cobbler', at: [129.1, -464.7], style: 'canopy', size: [2.0, 0.34], square: true, guess: 'all' },
  ],
  'usc/CRC': [
    { suite: 1940, name: 'CorePower Yoga', art: 'corepower', at: [39.3, -595.0], style: 'canopy', size: [2.1, 0.66], square: true, guess: 'blade' },
  ],
};

export const PIXELS = 220; // per meter of sign
const MIN_WALL = 1.9; // shorter pieces of wall are piers, not shopfronts

// The wall piece nearest to a point, with `along` running left to right as seen from outside
function frontAt([x, z], rings, clockwise) {
  let best = null;
  rings.forEach((ring, r) => ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const dx = q.x - p.x, dz = q.z - p.z, length = Math.hypot(dx, dz);
    if (length < MIN_WALL) return;
    const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / length ** 2));
    const distance = Math.hypot(x - p.x - dx * t, z - p.z - dz * t);
    if (best && distance >= best.distance) return;
    const left = clockwise[r] ? q : p, sign = clockwise[r] ? -1 : 1;
    best = { distance, length, left, along: [(dx / length) * sign, (dz / length) * sign], at: clockwise[r] ? length * (1 - t) : length * t };
  }));
  return best;
}

// A painted panel standing upright from local [x, z] `from` to `to` (left to right as read)
export function paintedSign(b, art, paint, from, to, y0, y1) {
  const wide = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const corner = (p, y) => b.corner([p[0], y, p[1]]).slice(0, 3);
  b.layers.signs.push({ art, paint, size: [Math.round(wide * PIXELS), Math.round((y1 - y0) * PIXELS)], corners: [corner(from, y0), corner(to, y0), corner(to, y1), corner(from, y1)] });
}

// A sign hanging from a bracket, square to the wall, read from both sides.
// x: along the wall; wall: the wall's z; y: the sign's middle
export function hangingSign(b, name, x, y, { square = false, size = 0.85, wall = 0 } = {}) {
  const r = size / 2, z = wall + 0.35 + r, T = 0.04;
  for (const side of [-1, 1]) paintedSign(b, `${name} blade`, ART[name].blade, [x + side * (T + 0.005), z + side * r], [x + side * (T + 0.005), z - side * r], y - r, y + r);
  const edge = square ? [[-r, -r], [r, -r], [r, r], [-r, r]] : Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8) * r * 0.97, Math.sin((i * Math.PI) / 8) * r * 0.97]);
  edge.forEach(([p, h], i) => {
    const [q, k] = edge[(i + 1) % edge.length];
    b.quad('darkFrame', [x - T, y + h, z + p], [x + T, y + h, z + p], [x + T, y + k, z + q], [x - T, y + k, z + q], [0, h + k, p + q]);
  });
  const top = y + r + 0.1;
  b.box('darkFrame', x - 0.02, x + 0.02, top, top + 0.04, wall, z + r, { bottom: true });
  b.box('darkFrame', x - 0.05, x + 0.05, top - 0.3, top + 0.2, wall, wall + 0.03, { skip: 'back', bottom: true });
  for (const dz of [-0.6, 0.6]) b.box('darkFrame', x - 0.008, x + 0.008, y + (square ? r : r * 0.78), top, z + dz * r - 0.008, z + dz * r + 0.008, { skip: 'top' });
}

// bayCount(length): how many arches the ground floor has on a wall that long
export function addStores({ layers, index }, id, rings, signedArea, bayCount) {
  const clockwise = rings.map((ring) => signedArea(ring) > 0);
  for (const { name, art, at, style, size: [w, h], square } of STORES[id] ?? []) {
    const front = frontAt(at, rings, clockwise);
    if (!front) throw new Error(`No wall for ${name}`);
    const { length, left, along } = front;
    // Center on the nearest arch, or on the wall piece where there is only one
    const bays = Math.max(1, bayCount(length)), pitch = (length - 0.6) / bays;
    const bay = Math.max(0, Math.min(bays - 1, Math.floor((front.at - 0.3) / pitch)));
    const center = 0.3 + (bay + 0.5) * pitch, reach = Math.min(1.5, length / 2 - 0.05);
    const b = new Builder(layers, { x: left.x + along[0] * center, z: left.z + along[1] * center, angle: Math.atan2(-along[1], along[0]) }, index);
    const paint = ART[art].front, fit = Math.min(w, reach * 2 - 0.15), tall = (h * fit) / w;
    if (style === 'gable') paintedSign(b, art, paint, [-fit / 2, 0.08], [fit / 2, 0.08], 2.75, 2.75 + tall);
    else if (style === 'bar') { // letters standing on a bar across the arch, a little inside it
      b.box('darkFrame', -1.42, 1.42, 2.62, 2.76, -0.42, -0.22, { skip: 'back', bottom: true });
      paintedSign(b, art, paint, [-fit / 2, -0.2], [fit / 2, -0.2], 2.79, 2.79 + tall);
    } else { // a thin metal canopy on two rods, with the letters along its edge
      const y = 2.8, out = 1.15;
      b.box('charcoal', -reach, reach, y, y + 0.14, 0, out, { skip: 'back', bottom: true });
      paintedSign(b, art, paint, [-fit / 2, out - 0.06], [fit / 2, out - 0.06], y + 0.16, y + 0.16 + tall);
      for (const s of [-1, 1]) {
        const x = s * (reach - 0.12), rod = [[x - 0.015, y + 0.14, out - 0.2], [x + 0.015, y + 0.14, out - 0.2], [x + 0.015, y + 1.05, 0], [x - 0.015, y + 1.05, 0]];
        b.quad('darkFrame', ...rod, [0, 1, 1]);
        b.quad('darkFrame', ...rod, [0, -1, -1]);
      }
    }
    hangingSign(b, art, Math.min(pitch / 2, length / 2 - 0.12), 3.95, { square });
  }
}
