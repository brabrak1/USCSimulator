// What the band plays. Only notes are kept here: the recordings are made from
// them by scripts/make-band-music.py, and sfx.js can play them by itself.
//
// "Fight On", "All Hail" and "The Cardinal and Gold" follow the 1st trumpet,
// 1st violin and string bass parts of "Songs of the University of Southern
// California" (Melrose Bros., Chicago, copyright 1928; scan: American Music
// Research Center, ark.colorado.edu/ark:/47540/t8399j4732tn). The chords are
// worked out from the bass and violin lines, simplified. The fanfare before
// "Fight On" comes from the Destroy UCLA project (local-audio/title-music/).
//
// Notes are [beat, steps from the key note, beats held]. In 6/8 a beat is three
// eighths (split 3); in cut time it is a half note (split 2).
const T = 1 / 3;
const from = (beat, notes) => notes.map(([b, step, held]) => [beat + b, step, held]);
// Notes one after another: "step:beats", r for a rest -> as above
const line = (text) => { let at = 0; const out = []; for (const w of text.trim().split(/[\s|]+/)) { const [p, d] = w.split(':'); if (p !== 'r') out.push([at, Number(p), Number(d) * (d >= 1 ? 0.95 : 0.88)]); at += Number(d); } return out; };

// ---------- Fight On ----------
const call = (b) => [[b, 7, 2.5], [b + 8 * T, 4, T], [b + 3, 5, 0.6], [b + 11 * T, 2, T], [b + 4, 4, 2.5]]; // "(Fight) on ... for ol' S-C"
const LINE = [...call(0), [20 * T, 0, T], [7, -1, 0.6], [23 * T, -3, T], [8, -5, 2.5]]; // and "Our men fight on ..."
const STRAIN = [[-1, -5, 0.9], ...LINE, [32 * T, 4, T], [11, 5, 0.6], [35 * T, -1, T], [12, 0, 2.6]]; // "... to victory"
const AGAIN = [[-1, 7, 0.8], ...LINE]; // "Our alma mater dear ..." is the same tune, and runs straight into the ending
const ENDING = [[-4 * T, 4, T], [-1, 5, 0.6], [-T, -1, T], [0, 0, 0.6], [2 * T, -5, T], [1, 0, 0.6], [5 * T, 4, T], [2, 7, 0.8], [3, -1, 0.9], // "Fight on and win for ol' S-C"
  [4, 0, 0.6], [14 * T, -5, T], [5, 0, 0.6], [17 * T, 4, T], [6, 7, 0.8], [7, -1, 0.9], [8, 0, 3.4]]; // "Fight on to victory, fight on!"
// The fanfare: four chords leaping up in minor thirds, each held, then tongued on into the next (its top line)
const FANFARE = [0, 3, 6, 7].flatMap((up, i) => [[i * 4, up, i < 3 ? 2.5 : 2.9], ...(i < 3 ? [8, 9, 10, 11].map((e, k) => [i * 4 + e * T, up + (i < 2 ? [0, 0, 1, 2][k] : 0), T]) : [])]);

export const SONGS = [
  {
    id: 'fight-on', title: 'Fight On', by: 'Milo Sweet and Glen Grant, 1922', about: 'The fight song. No pressure.',
    beat: 120, key: 70, split: 3, beats: 56, // beats a minute; the key note (B flat, as the band has it)
    melody: [...from(0, FANFARE), ...from(16, STRAIN), ...from(32, AGAIN), ...from(44, ENDING)],
    chords: [['', 0, 4], ['', 3, 4], ['', 6, 4], ['', 7, 4], ['', 0, 8], ['7', 7, 4], ['', 0, 4], ['', 0, 8], ['7', 7, 4], ['', 0, 3], ['7', 7, 1], ['', 0, 3], ['7', 7, 1], ['', 0, 4]],
    parts: [0, 16, 32, 44], // where its sections begin
  },
  {
    id: 'cardinal-and-gold', title: 'The Cardinal and Gold', by: 'Al Wesson, 1928', about: 'A deep cut. Your grandpa cries at this one.',
    beat: 104, key: 72, split: 2, beats: 64,
    melody: line(`0:1 -1:1 | -3:1 -8:1 | -5:.5 -4:.5 -3:2 -3:.5 -1:.5 | 0:.5 -1:.5 0:.5 -1:.5 | 0:1 -1:.5 0:.5 | 2:2.5 -5:.5 -1:.5 0:.5 |
      2:1 -1:1 | -3:1 -5:1 | 2:.5 1:.5 2:2 -5:.5 -1:.5 | 2:.5 1:.5 2:.5 1:.5 | 2:1 3:1 | 4:2.5 -5:.5 -3:.5 -1:.5 |
      0:1 -1:1 | -3:1 -8:1 | -5:.5 -4:.5 -3:2 -3:.5 -1:.5 | 0:.75 -1:.25 0:.5 2:.5 | 4:1 0:1 | -3:2.5 r:.5 -3:.5 -1:.5 |
      0:.5 -1:.5 0:.5 -1:.5 | 0:1 2:.5 3:.5 | 4:.5 3:.5 4:.5 -1:.5 | -3:1 -5:.5 -4:.5 | -3:1 -1:.5 0:.5 | 2:.5 4:.5 2:.5 -5:.5 | 0:3 0:1`),
    chords: [['', 0, 11], ['7', 7, 17], ['', 0, 3], ['7', 7, 1], ['', 0, 10], ['7', 0, 2], ['', 5, 7], ['dim', 6, 1], ['', 0, 2], ['7', 9, 2], ['7', 2, 2], ['7', 7, 2], ['', 0, 4]],
    parts: [0, 16, 32, 48],
  },
  {
    id: 'all-hail', title: 'All Hail', by: 'Al Wesson, 1923', about: 'The alma mater. Slow, solemn, nowhere to hide.',
    beat: 84, key: 63, split: 2, beats: 64, hymn: true,
    melody: line(`0:1.5 0:.5 | 4:1 7:1 | 9:2 | 4:2 | 5:1 4:1 | 2:1 4:.5 0:.5 | 7:2.5 r:.5 4:.5 2:.5 |
      0:1.5 0:.5 | 4:.5 0:.5 4:.5 7:.5 | 9:2 | 12:2 | 11:1 10:.5 11:.5 | 9:1 2:1 | 7:2.5 r:.5 7:1 |
      9:1.5 5:.5 | 2:1 4:.5 2:.5 | 0:1.5 4:.5 | 7:1 7:1 | 9:1.5 5:.5 | 2:.5 2:.5 4:.5 2:.5 | 7:2.5 r:.5 4:.5 2:.5 |
      0:1.5 0:.5 | 4:1 7:1 | 9:2 | 12:2 | 12:1.5 12:.5 | 12:1 12:1 | 0:4`),
    chords: [['', 0, 3], ['', 7, 1], ['m', 9, 4], ['m', 2, 1], ['', 0, 1], ['m', 2, 1], ['7', 2, 1], ['7', 7, 4], ['', 0, 4], ['m', 9, 2], ['', 5, 2], ['', 7, 2], ['7', 2, 2], ['7', 7, 4],
      ['m', 2, 2], ['7', 7, 2], ['', 0, 4], ['m', 2, 2], ['7', 7, 2], ['', 0, 2], ['7', 7, 2], ['', 0, 3], ['', 7, 1], ['m', 9, 2], ['dim', 6, 2], ['', 0, 2], ['', 5, 2], ['', 0, 4]],
    parts: [0, 16, 32, 48],
  },
];
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], dim: [0, 3, 6] };

// A song in seconds: melody [{ t, length, pitch, beat }] (beat: starts on a beat), beats [{ t, bar, strong, chord }],
// off: seconds from a beat to the off-beat
export function readSong(song = SONGS[0]) {
  const beat = 60 / song.beat;
  const melody = song.melody.map(([b, step, held]) => ({ t: b * beat, length: held * beat, pitch: song.key + step, beat: Math.abs(b - Math.round(b)) < 1e-6 }));
  const beats = [];
  for (const [quality, step, count] of song.chords) {
    const root = 48 + ((song.key + step) % 12); // in the octave below middle C
    for (let i = 0; i < count; i++) beats.push({ t: beats.length * beat, bar: Math.floor(beats.length / 2), strong: beats.length % 2 === 0, chord: QUALITY[quality].map((n) => root + n) });
  }
  return { melody, beats, beat, off: song.split === 3 ? (beat * 2) / 3 : beat / 2, duration: song.beats * beat };
}
