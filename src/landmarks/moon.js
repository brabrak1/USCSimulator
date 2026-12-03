// The Moon apartments, 738 W 27th St (county parcel 5123016010; listings say
// 738-742): two two-story buildings of 1959 facing each other across a pool,
// their narrow ends on 27th Street. Built from the operator's listing
// photographs (see LANDMARKS.md) and the county footprints and LiDAR heights:
//   * on the street ends, the upper floor is clad in blue ribbed metal with
//     darker blue vertical panels, over a mid-grey plastered ground floor;
//     a carport opens under the west building's street end, "The Moon" in
//     white letters above it;
//   * between the buildings, a grey metal gate lettered 738 - 742;
//   * round the pool, light grey walls with doors and windows on both floors,
//     an upper walkway with horizontal rails along each courtyard face, and a
//     thin flat roof reaching out over it;
//   * the long outer sides are pale grey-beige plaster with plain windows.
// Campus-grid meters: x runs north toward 27th Street, z east.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { boxSolid, solid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const WEST = { x0: 958, x1: 1003, z0: -9, z1: 3, top: 5.8 }; // the corner building
const WING = { x0: 958, x1: 970.5, z0: 3, z1: 6.5, top: 5.8 }; // its short wing at the back of the court
const EAST = { x0: 961, x1: 1003, z0: 12, z1: 24.5, top: 5.7 };
const STORY = 2.9; // the upper walkway's level
const WALK = 1.5; // its depth
const POOL = { x0: 976, x1: 992, z0: 5.3, z1: 9.7 };

const win = (at, y, w = 1.4, h = 1.5) => ({ at, y, w, h, depth: 0.15, reveal: 'white', frame: 0.06, frameLayer: 'darkFrame', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' });
const door = (at) => ({ at, y: 0, w: 0.95, h: 2.15, depth: 0.12, fill: 'darkFrame', reveal: 'white' });
const doorUp = (at) => ({ at, y: STORY, w: 0.95, h: 2.15, depth: 0.12, fill: 'darkFrame', reveal: 'white' });

// The four faces of a box, from -> to with the outside on the right
const face = (s, side) => ({
  x0: [[s.x0, s.z0], [s.x0, s.z1]], x1: [[s.x1, s.z1], [s.x1, s.z0]],
  z0: [[s.x1, s.z0], [s.x0, s.z0]], z1: [[s.x0, s.z1], [s.x1, s.z1]],
})[side];
const len = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Plain plastered face with windows on both floors
function plain(g, s, side, layer) {
  const f = face(s, side), n = Math.floor((len(f) - 1) / 3.6);
  wall(g, layer, ...f, 0, s.top, n < 1 ? [] : [...row(n, 0.5, len(f) - 0.5, {}).map((o) => win(o.at, 0.9)), ...row(n, 0.5, len(f) - 0.5, {}).map((o) => win(o.at, STORY + 0.9))]);
}

// A courtyard face: doors and windows in turn on both floors
function court(g, s, side) {
  const f = face(s, side), n = Math.floor((len(f) - 1) / 4.2), openings = [];
  row(n, 0.5, len(f) - 0.5, {}).forEach((o, i) => {
    openings.push(i % 2 ? win(o.at, 0.9, 1.8) : door(o.at));
    openings.push(i % 2 ? win(o.at, STORY + 0.9, 1.8) : doorUp(o.at));
  });
  wall(g, 'courtGrey', ...f, 0, s.top, openings);
}

// A street end: grey plaster below, blue ribbed metal above with darker panels
function streetEnd(g, s, { carport = null, windows = [] } = {}) {
  const f = face(s, 'x1'), l = len(f);
  wall(g, 'stuccoGrey', ...f, 0, STORY, [...(carport ? [{ at: carport.at, y: 0, w: carport.w, h: 2.5, depth: carport.depth, fill: 'shadow', reveal: 'stuccoGrey' }] : []), ...windows.map((at) => win(at, 0.9))]);
  const upper = windows.map((at) => ({ ...win(at, STORY + 0.5, 1.0, 2.0), reveal: 'moonBlueDeep' }));
  wall(g, 'moonBlue', ...f, STORY, s.top, upper);
  // Darker panels and the metal's ribs, standing a little proud
  const x = s.x1 + 0.03;
  for (const [a, b] of [[0.15, 0.3], [0.55, 0.68]]) g.quad('moonBlueDeep', [x, STORY + 0.05, s.z1 - a * l], [x, STORY + 0.05, s.z1 - b * l], [x, s.top - 0.05, s.z1 - b * l], [x, s.top - 0.05, s.z1 - a * l], [1, 0, 0]);
  for (let z = s.z0 + 0.35; z < s.z1; z += 0.35) g.quad('moonBlueDeep', [x + 0.01, STORY + 0.05, z - 0.03], [x + 0.01, STORY + 0.05, z + 0.03], [x + 0.01, s.top - 0.05, z + 0.03], [x + 0.01, s.top - 0.05, z - 0.03], [1, 0, 0]);
}

// Flat roof: a thin white slab reaching out a little, and over the walkway on the court side
function roof(g, s, { courtSide = null } = {}) {
  const o = 0.5;
  const z0 = s.z0 - (courtSide === 'z0' ? WALK + 0.2 : o), z1 = s.z1 + (courtSide === 'z1' ? WALK + 0.2 : o);
  g.box('white', s.x0 - o, s.x1 + o, s.top - 0.1, s.top + 0.25, z0, z1, { bottom: true, topLayer: 'gravel' });
}

// The upper walkway along a courtyard face: slab, slim posts, horizontal rails
function walkway(g, x0, x1, za, zb) {
  const zo = Math.abs(za - zb) > 0 ? zb : za; // the outer edge
  g.box('courtGrey', x0, x1, STORY - 0.25, STORY, Math.min(za, zb), Math.max(za, zb), { bottom: true });
  for (let x = x0 + 0.3; x <= x1 - 0.2; x += 4.5) g.box('steel', x - 0.06, x + 0.06, 0, STORY - 0.25, zo - 0.12, zo);
  for (const [y, t] of [[STORY + 1.05, 0.05], [STORY + 0.75, 0.025], [STORY + 0.45, 0.025], [STORY + 0.15, 0.025]]) g.box('steel', x0, x1, y - t, y + t, zo - 0.04, zo + 0.0);
  for (let x = x0 + 0.1; x <= x1; x += 1.8) g.box('steel', x - 0.03, x + 0.03, STORY, STORY + 1.1, zo - 0.05, zo);
}

const ring = (g, s) => rectangle(s.x0, s.x1, s.z0, s.z1).map(([x, z]) => g.toScene(x, z));

export function buildMoonWest({ layers, index }) {
  const g = new Builder(layers, CAMPUS_GRID, index);
  plain(g, WEST, 'z0', 'stuccoPale'); // the long outer side
  plain(g, WEST, 'x0', 'stuccoPale');
  court(g, { ...WEST, x0: WING.x1 }, 'z1');
  streetEnd(g, WEST, { carport: { at: 3.5, w: 4.4, depth: 4.5 }, windows: [9.6] });
  // "The Moon" over the carport, as seen from the street
  g.sign('The Moon', [WEST.x1 + 0.08, WEST.z1 - 0.8], [WEST.x1 + 0.08, WEST.z1 - 5.0], STORY + 0.6, STORY + 1.35, '#F4F4F2', true, 'sans');
  roof(g, WEST, { courtSide: 'z1' });
  // The wing at the back of the court
  plain(g, WING, 'x0', 'stuccoPale');
  court(g, WING, 'z1');
  court(g, WING, 'x1');
  roof(g, WING);
  walkway(g, WING.x1, WEST.x1, WEST.z1, WEST.z1 + WALK);

  // The pool and its paved deck
  const deck = { x0: WING.x1, x1: WEST.x1 - 0.5, z0: WEST.z1 + 0.01, z1: EAST.z0 - 0.01 };
  for (const [a, b, c, d] of [[deck.x0, POOL.x0, deck.z0, deck.z1], [POOL.x1, deck.x1, deck.z0, deck.z1], [POOL.x0, POOL.x1, deck.z0, POOL.z0], [POOL.x0, POOL.x1, POOL.z1, deck.z1]]) g.flat('paving', rectangle(a, b, c, d), 0.04);
  g.flat('water', rectangle(POOL.x0, POOL.x1, POOL.z0, POOL.z1), 0.02);
  for (const [a, b, c, d] of [[POOL.x0 - 0.3, POOL.x1 + 0.3, POOL.z0 - 0.3, POOL.z0], [POOL.x0 - 0.3, POOL.x1 + 0.3, POOL.z1, POOL.z1 + 0.3], [POOL.x0 - 0.3, POOL.x0, POOL.z0, POOL.z1], [POOL.x1, POOL.x1 + 0.3, POOL.z0, POOL.z1]]) g.box('castStone', a, b, 0, 0.08, c, d);

  // The gate between the buildings, at the street
  const gx = WEST.x1 - 0.3, gz0 = WEST.z1, gz1 = EAST.z0, gh = 3.2;
  for (const z of [gz0 + 0.06, gz1 - 0.06]) g.box('darkFrame', gx - 0.06, gx + 0.06, 0, gh, z - 0.06, z + 0.06);
  for (const y of [0.1, 2.15, gh - 0.05]) g.box('darkFrame', gx - 0.04, gx + 0.04, y - 0.05, y + 0.05, gz0, gz1);
  for (let z = gz0 + 0.2; z < gz1 - 0.1; z += 0.22) g.box('darkFrame', gx - 0.015, gx + 0.015, 0.1, gh - 0.05, z - 0.012, z + 0.012);
  g.sign('738 - 742', [gx + 0.07, gz1 - 2.2], [gx + 0.07, gz1 - 5.6], 2.3, 2.85, '#F4F4F2', true, 'sans');
  const gate = rectangle(gx - 0.1, gx + 0.1, gz0, gz1).map(([x, z]) => g.toScene(x, z));
  // The big grey moon in its planter in front of the gate, by "The Moon" sign
  const m = { x: WEST.x1 + 1.3, z: WEST.z1 + 1.7, r: 1.25 };
  g.box('stuccoGrey', m.x - 1.1, m.x + 1.1, 0, 0.35, m.z - 1.1, m.z + 1.1, { topLayer: 'gravel' });
  g.dome('moonGrey', m.x, m.z, m.r, 1.6, { sides: 16, rings: 5 });
  g.dome('moonGrey', m.x, m.z, m.r, 1.6, { sides: 16, rings: 5, squash: -1 });
  const planter = rectangle(m.x - 1.1, m.x + 1.1, m.z - 1.1, m.z + 1.1).map(([x, z]) => g.toScene(x, z));
  // The carport is open under the street end, 4.5 m deep and 2.5 m high
  const c = { x0: WEST.x1 - 4.5, z0: WEST.z1 - 3.5 - 2.2, z1: WEST.z1 - 3.5 + 2.2 };
  const west = [
    boxSolid(g, WEST.x0, c.x0, WEST.z0, WEST.z1), boxSolid(g, c.x0, WEST.x1, WEST.z0, c.z0), boxSolid(g, c.x0, WEST.x1, c.z1, WEST.z1),
    boxSolid(g, c.x0, WEST.x1, c.z0, c.z1, 2.5, WEST.top + 0.25),
  ];
  const passages = [passage(g, 'Moon carport, in from the street', [WEST.x1 + 1.2, (c.z0 + c.z1) / 2], [c.x0 + 0.6, (c.z0 + c.z1) / 2])];
  return { height: WEST.top + 0.25, passages, collision: [...west, ring(g, WING), gate, solid(planter, -Infinity, 0.35), boxSolid(g, m.x - 0.9, m.x + 0.9, m.z - 0.9, m.z + 0.9, 0.35, 3.2)] }; // the planter can be stood on, the moon cannot be walked through
}

export function buildMoonEast({ layers, index }) {
  const g = new Builder(layers, CAMPUS_GRID, index);
  plain(g, EAST, 'z1', 'stuccoPale');
  plain(g, EAST, 'x0', 'stuccoPale');
  court(g, EAST, 'z0');
  streetEnd(g, EAST, { windows: [2.5, 8.6] });
  roof(g, EAST, { courtSide: 'z0' });
  walkway(g, EAST.x0, EAST.x1, EAST.z0, EAST.z0 - WALK);
  return { height: EAST.top + 0.25, collision: [ring(g, EAST)] };
}
