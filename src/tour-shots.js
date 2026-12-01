// The intro's camera tour: a short list of slow moves past well-modeled
// places. Edit freely. Positions are scene meters [x, y, z]: x east, y up,
// z south, measured from Tommy Trojan. For each shot the camera glides in a
// straight line from `from` to `to` while turning from `look` to `lookTo`
// (or holding `look`), over `seconds`. `place` is the caption shown.
// To test that no path passes through a building or tree, open the page
// with ?debug and run __debug.checkTour() in the browser console.
export const TOUR_SHOTS = [
  { place: 'Bovard Administration Building', seconds: 11, from: [36, 22, 54], to: [27, 19, 36], look: [6.8, 18, -35.2] },
  { place: 'Doheny Memorial Library · Alumni Park', seconds: 11, from: [38, 26, -34], to: [50, 23, -16], look: [128, 8, 28] },
  { place: 'Ronald Tutor Campus Center', seconds: 10, from: [-20.5, 30, 17.7], to: [-22.6, 27, 30.2], look: [-78.5, 11, 54.9] },
  { place: 'Medicine Crow Center · McCarthy Quad', seconds: 11, from: [212, 14, -18], to: [204, 16, -34], look: [128, 20, -66] },
  { place: 'USC Village', seconds: 12, from: [72, 21, -494], to: [60, 17, -502], look: [17.6, 20, -544] },
];
