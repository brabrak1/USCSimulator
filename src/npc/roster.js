// Who the campus students are: one stable id and one appearance per number,
// whatever the population size. Student 7 is the same person with 40, 150 or
// 200 on campus, on every reload.
//   * Students 1 to 40 are the original students (Phase 16c). Their looks come
//     from appearance generator 1, so the catalog options added since never
//     change them (checked against scripts/fixtures/students-v1.json).
//   * Students 41 and up (Phase 17) use the newest generator, with every option.
// Looks use the seed `<seed>/look/<n>`, as they always have.
import { generateAppearance } from '../character/appearance.js';

export const ORIGINAL_STUDENTS = 40;

export const studentId = (n) => `student-${String(n).padStart(2, '0')}`;
export const studentNumber = (id) => Number(String(id).replace(/^student-/, ''));

// The saved appearance record of student n
export function studentLook(seed, n) {
  const version = n <= ORIGINAL_STUDENTS ? 1 : undefined; // undefined: the newest generator
  return { ...generateAppearance(`${seed}/look/${n}`, {}, version ? { version } : {}), id: studentId(n) };
}
