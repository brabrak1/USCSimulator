// How one student decides where to go next. Each student has lasting
// tastes (which kinds of place they favor, how often they wander far, which
// side of a path they keep to), made once from their own seed, and a short
// memory of where they have been. There is no clock and no timetable: this
// only makes choices varied and personal instead of uniformly random.
import { createRandom, hash01 } from './random.js';

export const CATEGORIES = ['academic', 'library', 'dining', 'gathering', 'residential', 'other'];
// How much each kind of place is favored before personal taste: study and
// teaching buildings most, then places to eat, sit, and live
const BASE = { academic: 1.0, library: 1.3, dining: 1.5, gathering: 1.3, residential: 0.8, other: 0.45 };

// seed: this student's own text seed; settings: NPC from config.js
export function createChooser(seed, settings) {
  const taste = createRandom(`${seed}/taste`);
  const weights = Object.fromEntries(CATEGORIES.map((c) => [c, BASE[c] * (0.5 + taste.next() * 1.1)]));
  const traits = {
    weights,
    roam: 0.08 + taste.next() * 0.24, // the share of this student's trips that go far
    lane: -0.2 + taste.next() * 0.95, // meters to the right of a path's middle that they like to walk
    turn: (taste.next() - 0.5) * 2.2, // how they stand when waiting, relative to facing the others there
  };
  const history = []; // destination ids, latest last
  const likes = new Map(); // connection id -> how much this student dislikes it (1 = not at all)

  const local = (d) => (d < settings.minTrip * 0.7 ? 0 : d <= settings.localTrip ? 1 : Math.exp(-(d - settings.localTrip) / 120));
  const far = (d) => (d < settings.localTrip * 0.8 ? 0.1 : d <= settings.maxTrip * 0.75 ? 1 : Math.exp(-(d - settings.maxTrip * 0.75) / 150));

  // Puts up to `count` destinations in the order to try them.
  //   from: { id, x, z }; busy(id): students at or heading there; visits(id): arrivals so far; typical: the average of those
  function rank(pool, from, random, { busy, visits, typical, avoid = [], count = 4 }) {
    const long = random.next() < traits.roam;
    const fit = long ? far : local;
    const last = history.at(-1), before = history.at(-2), lastKind = pool.byId?.get(last)?.category;
    const scored = [];
    for (const d of pool) {
      if (d.id === from.id || avoid.includes(d.id)) continue;
      let score = weights[d.category] * fit(Math.hypot(d.x - from.x, d.z - from.z) * 1.25); // paths run about a quarter longer than the straight line
      if (score <= 0) continue;
      if (d.id === before) score *= 0.04; // there and straight back again: almost never
      const seen = history.lastIndexOf(d.id);
      if (seen >= 0) score *= 0.25 + 0.12 * (history.length - 1 - seen); // been there lately: less keen, fading with time
      if (d.category === lastKind) score *= 0.6; // a change of scene
      score /= 1 + busy(d.id) * busy(d.id); // somewhere several people are already going
      score /= 1 + visits(d.id) / (typical + 1); // somewhere the whole campus keeps going
      scored.push([score, d]);
    }
    const order = [];
    for (let n = 0; n < count && scored.length; n++) {
      let roll = random.next() * scored.reduce((sum, [score]) => sum + score, 0), i = 0;
      while (i < scored.length - 1 && (roll -= scored[i][0]) > 0) i++;
      order.push(scored[i][1]);
      scored.splice(i, 1);
    }
    return { order, long };
  }

  return {
    traits, history, rank,
    remember(id) { history.push(id); while (history.length > settings.memory) history.shift(); },
    // This student's own leaning between routes of nearly the same length (for the router)
    weight(edge) {
      let w = likes.get(edge.id);
      if (w === undefined) { w = 1 + hash01(`${seed}|${edge.way ?? edge.id}`) * settings.routeVariety; likes.set(edge.id, w); }
      return w;
    },
  };
}
