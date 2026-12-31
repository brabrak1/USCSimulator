// Scooter bowling's rules: what a hit is worth, how long a streak lasts, and
// its tiers. No drawing, sound or page code, so the checks run it as it is.
export const STREAK = {
  window: 10, // seconds to find the next student before the streak ends
  points: 100, // a plain hit, before the tier's multiplier
  airborne: 150, // extra for hitting someone who is already down or running back
};
// at: how many hits in one streak it takes; times: what every hit is then multiplied by
export const TIERS = [
  { at: 1, name: 'Walk-On', line: 'Everyone starts somewhere', times: 1, color: '#D8D2C4' },
  { at: 3, name: 'Undeclared Menace', line: 'No major. No brakes.', times: 1.5, color: '#A9D8B8' },
  { at: 5, name: 'Wanted by DPS', line: 'A Trojans Alert has been issued', times: 2, color: '#F0A35E' }, // starts the chase (chase.js)
  { at: 9, name: 'Trousdale Terror', line: 'Bike lane? What bike lane?', times: 3, color: '#E9CB8F' },
  { at: 15, name: 'Heisman Contender', line: 'Stiff-arming the student body', times: 4, color: '#FFCC00' },
  { at: 21, name: 'Traveler Unleashed', line: 'The horse is taking notes', times: 5, color: '#FF8A3D' },
  { at: 28, name: 'Tommy Trojan Himself', line: 'They will bronze your scooter', times: 7, color: '#FF5148' },
];
export const tierFor = (hits) => TIERS.findLastIndex((t) => hits >= t.at);

export function createStreak(settings = STREAK) {
  let hits = 0, score = 0, left = 0;
  return {
    // One student sent flying. again: they had not got away from the last time. -> { hits, points, tier, up }
    hit({ again = false } = {}) {
      const before = tierFor(hits);
      hits++;
      left = settings.window;
      const tier = tierFor(hits);
      const points = Math.round((settings.points + (again ? settings.airborne : 0)) * TIERS[tier].times);
      score += points;
      return { hits, points, tier, up: tier > before };
    },
    // Time passes. -> { hits, score, tier } in the frame the streak ends, else null
    update(dt) {
      if (!hits) return null;
      left -= dt;
      if (left > 0) return null;
      const over = { hits, score, tier: tierFor(hits) };
      hits = 0; score = 0; left = 0;
      return over;
    },
    get hits() { return hits; },
    get score() { return score; },
    get left() { return Math.max(0, left / settings.window); }, // 1 just hit .. 0 over
    get tier() { return tierFor(hits); },
  };
}
