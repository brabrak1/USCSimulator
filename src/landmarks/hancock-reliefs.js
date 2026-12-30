// The animal reliefs on the Allan Hancock Foundation's auditorium (hancock.js).
// All are original, much simplified flat shapes, not copies of the carvings.
// What a photograph shows: the bison, the mammoth's tusks and the prowling cat.
// Guesses: the mammoth's body and legs (a tree hides them), and the plain hump
// behind it and the two on the east wall, whose animals cannot be made out.
// Two more east panels are left blank for the same reason.
import * as THREE from 'three';

const FIGURE = 'castStone', PALE = 'limestone';

// ---------- the north wall: [z, y], campus-grid z and height ----------
const BISON = [
  [118.9, 5.6], [118.5, 6.4], [117.9, 7.2], [117.2, 7.5], [116.3, 7.0], [115.3, 6.8], [114.9, 6.2], [114.8, 4.5],
  [115.3, 4.5], [115.5, 5.5], [116.6, 5.4], [116.7, 4.5], [117.2, 4.5], [117.4, 5.3], [118.2, 5.0], [118.7, 5.1],
];
const MAMMOTH = [
  [113.4, 8.3], [112.9, 9.2], [112.2, 9.0], [111.3, 9.3], [110.0, 8.6], [109.0, 7.6], [108.6, 6.2], [108.8, 4.4], [109.6, 4.4], [109.8, 5.7],
  [111.2, 5.6], [111.3, 4.4], [112.2, 4.4], [112.4, 6.0], [113.0, 6.5], [113.2, 4.9], [113.5, 4.7], [113.8, 5.0], [113.7, 7.0],
];
const HUMP = [[108.1, 4.8], [108.1, 5.9], [107.8, 6.8], [107.3, 7.4], [106.8, 7.6], [106.3, 7.35], [105.9, 6.6], [105.7, 5.6], [105.7, 4.8]];
const TUSK = [[113.7, 6.2], [113.9, 7.2], [114.4, 8.1], [115.2, 8.3], [116.2, 7.9]];
const TUSK_WIDTH = [0.22, 0.08], TUSK_DROP = 0.35; // from root to tip; how much lower the second one lies

// ---------- the east panels: [u, v] from a panel's lower left corner ----------
const CAT = [
  [0.1, 0.2], [0.35, 0.6], [0.6, 1.0], [1.0, 1.25], [1.6, 1.2], [2.1, 1.3], [2.5, 1.25], [2.75, 1.0], [2.7, 0.75], [2.35, 0.75], [2.1, 0.6], [2.3, 0.3],
  [2.65, 0.25], [2.6, 0.12], [2.05, 0.12], [1.75, 0.5], [1.25, 0.5], [1.1, 0.3], [1.2, 0.12], [0.75, 0.12], [0.75, 0.45], [0.45, 0.35], [0.2, 0.1],
];
// Two animals' backs, side by side. They run down to the panel's sill, behind the lobby's parapet
const BACKS = [0.2, 1.5].map((u) => [[0, 0], [0, 0.5], [0.2, 0.9], [0.5, 1.1], [0.8, 1.0], [1.05, 0.6], [1.1, 0]].map(([s, v]) => [u + s, v]));

// A flat shape with closed edges. f: a wall's own axes (x along it, y up, z out
// of it); points: [[along, y], ...]; it stands from t0 to t1 in front of the wall.
function plate(f, layer, points, t0, t1) {
  const contour = points.map(([s, y]) => new THREE.Vector2(s, y));
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, [])) f.tri(layer, [...points[i], t1], [...points[j], t1], [...points[k], t1], [0, 0, 1]);
  const turn = THREE.ShapeUtils.area(contour) > 0 ? 1 : -1;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    f.quad(layer, [...p, t0], [...q, t0], [...q, t1], [...p, t1], [(q[1] - p[1]) * turn, (p[0] - q[0]) * turn, 0]);
  });
}

// A line of points widened into a tapering strip
function ribbon(points, [w0, w1]) {
  const last = points.length - 1;
  const edge = (side) => points.map(([s, y], i) => {
    const a = points[Math.max(0, i - 1)], c = points[Math.min(last, i + 1)], length = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const half = ((w0 + ((w1 - w0) * i) / last) / 2) * side;
    return [s - ((c[1] - a[1]) / length) * half, y + ((c[0] - a[0]) / length) * half];
  });
  return [...edge(1), ...edge(-1).reverse()];
}

// f: the north wall's axes; left: the campus-grid z of its left end
export function northReliefs(f, left) {
  const place = (points, drop = 0) => points.map(([z, y]) => [left - z, y - drop]);
  for (const shape of [BISON, MAMMOTH, HUMP]) plate(f, FIGURE, place(shape), 0, 0.06);
  // The tusks stand further out, as they pass over the bison
  plate(f, FIGURE, ribbon(place(TUSK), TUSK_WIDTH), 0, 0.12);
  plate(f, FIGURE, ribbon(place(TUSK, TUSK_DROP), TUSK_WIDTH), 0, 0.105);
}

// f: the east wall's axes; cat and backs: where those panels start along it;
// sill: their lower edge; back: how deep they are. The figures are paler than
// the stone behind them, as in the photograph.
export function eastReliefs(f, { cat, backs, sill, back }) {
  const place = (points, s) => points.map(([u, v]) => [s + u, sill + v]);
  plate(f, PALE, place(CAT, cat), -back, -back + 0.08);
  for (const shape of BACKS) plate(f, PALE, place(shape, backs), -back, -back + 0.08);
}
