// Who the campus students are: one stable id, one appearance and one walking
// pace per number, whatever the population size. Student 7 is the same person
// with 100, 400 or 600 on campus, on every reload.
//   * Students 1 to 40 are the original students (Phase 16c). Their looks come
//     from appearance generator 1, so the catalog options added since never
//     change them (checked against scripts/fixtures/students-v1.json).
//   * Students 41 and up (Phase 17) use the newest generator, with every option.
// Looks use the seed `<seed>/look/<n>`, as they always have.
import { generateAppearance } from '../character/appearance.js';
import { createRandom } from './random.js';

export const ORIGINAL_STUDENTS = 40;

export const studentId = (n) => `student-${String(n).padStart(2, '0')}`;
export const studentNumber = (id) => Number(String(id).replace(/^student-/, ''));

// The saved appearance record of student n
export function studentLook(seed, n) {
  const version = n <= ORIGINAL_STUDENTS ? 1 : undefined; // undefined: the newest generator
  return { ...generateAppearance(`${seed}/look/${n}`, {}, version ? { version } : {}), id: studentId(n) };
}

// ---------- walking pace ----------
// Each student's pace comes from the first number of their own behavior seed
// (`<seed>/behavior/<n>`), as it always has, so a student who walked faster
// than most before still does. That number is read through the spread in
// NPC.paceShape: a bell round the typical pace, with a small share spread
// evenly over the whole range, so most walk at 3.2 to 3.52 m/s and a few near
// either end. -> { pace, random } (random: the same seed, ready for what follows)
export function studentPace(seed, n, settings) {
  const random = createRandom(`${seed}/behavior/${n}`);
  return { pace: paceFrom(random.next(), settings), random };
}

// The pace at share u (0..1) of the way through the spread
export function paceFrom(u, { speed: [low, high], paceShape: { typical, spread, even } = { typical: (low + high) / 2, spread: (high - low) / 4, even: 0 } }) {
  const bell = (p) => normal((p - typical) / spread);
  const b0 = bell(low), b1 = bell(high);
  const share = (p) => (1 - even) * (bell(p) - b0) / (b1 - b0) + even * (p - low) / (high - low);
  let a = low, b = high;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (share(m) < u) a = m; else b = m; }
  return (a + b) / 2;
}
// The share of a standard bell curve below z
function normal(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}
