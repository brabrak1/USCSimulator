// The band game's rules: which notes the player is given, and how each key
// press is judged. No sound or drawing (band.js and band-ui.js), so the checks run it as it is.
export const LEVELS = [
  { id: 'walk-on', name: 'Walk-on', keys: ['A', 'S', 'D'], beatsOnly: true },
  { id: 'section-leader', name: 'Section leader', keys: ['A', 'S', 'D', 'F'], beatsOnly: false },
];
export const TIMING = { perfect: 0.06, good: 0.14 }; // seconds either side of the note
export const GRADES = [
  { from: 0.97, name: 'Drum Major', line: 'They are handing you the sword' },
  { from: 0.88, name: 'Section Leader', line: 'You may now yell at freshmen' },
  { from: 0.72, name: 'Marching Trojan', line: 'You made the bus to the Weekender' },
  { from: 0.5, name: 'Cardinal and Off-Key', line: 'Spirited. Technically music.' },
  { from: 0, name: 'Suspected Bruin', line: 'Security would like a word' },
];

// Higher notes to the right: the song's pitches shared out evenly between the lanes
export function makeChart(melody, level) {
  const notes = melody.filter((n) => !level.beatsOnly || n.beat);
  const pitches = [...new Set(notes.map((n) => n.pitch))].sort((a, b) => a - b);
  return notes.map((n) => ({ t: n.t, length: n.length, pitch: n.pitch, lane: Math.min(level.keys.length - 1, Math.floor((pitches.indexOf(n.pitch) / pitches.length) * level.keys.length)), result: null }));
}

export function createPerformance(chart) {
  let combo = 0, best = 0, score = 0;
  const counts = { perfect: 0, good: 0, missed: 0, wrong: 0 };
  const lose = () => { combo = 0; };
  return {
    // A lane's key at song time t. -> { result: 'perfect' | 'good' | 'wrong', note }
    press(lane, t) {
      let note = null;
      for (const n of chart) {
        if (n.t - t > TIMING.good) break;
        if (n.lane === lane && !n.result && Math.abs(n.t - t) <= TIMING.good) { note = n; break; }
      }
      if (!note) { counts.wrong++; lose(); return { result: 'wrong', note: null }; }
      note.result = Math.abs(note.t - t) <= TIMING.perfect ? 'perfect' : 'good';
      counts[note.result]++;
      combo++; best = Math.max(best, combo);
      score += (note.result === 'perfect' ? 100 : 60) * (1 + Math.min(3, Math.floor(combo / 10)));
      return { result: note.result, note };
    },
    // Notes that went by unplayed. -> how many this time
    pass(t) {
      let n = 0;
      for (const note of chart) {
        if (note.t > t - TIMING.good) break;
        if (!note.result) { note.result = 'missed'; counts.missed++; n++; }
      }
      if (n) lose();
      return n;
    },
    // 0..1: a good note counts for 0.7 of a perfect one, a wrong key takes off a quarter of a note
    get accuracy() { return chart.length ? Math.max(0, (counts.perfect + counts.good * 0.7 - counts.wrong * 0.25) / chart.length) : 0; },
    get grade() { const a = this.accuracy; return GRADES.find((g) => a >= g.from); },
    get combo() { return combo; }, get best() { return best; }, get score() { return score; }, counts,
  };
}
