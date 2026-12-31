// The intro's camera tour: a short list of slow moves past well-modeled
// places. Edit freely. Positions are scene meters [x, y, z]: x east, y up,
// z south, measured from Tommy Trojan. For each shot the camera glides in a
// straight line from `from` to `to` while turning from `look` to `lookTo`
// (or holding `look`), over `seconds`. `place` is the caption shown.
// To test that no path passes through a building or tree, open the page
// with ?debug and run __debug.checkTour() in the browser console.
export const TOUR_SHOTS = [
  { place: 'Bovard Administration Building', seconds: 11, from: [36, 22, 54], to: [27, 19, 36], look: [2.6, 18, -37.4] },
  { place: 'Los Angeles Memorial Coliseum', seconds: 12, from: [-2, 60, 660], to: [-24, 50, 692], look: [-190, 12, 722] },
  { place: 'Doheny Memorial Library · Alumni Park', seconds: 11, from: [38, 26, -34], to: [50, 23, -16], look: [128, 8, 28] },
  { place: 'Tommy Trojan · Hahn Plaza', seconds: 10, from: [8.5, 3.2, 8], to: [4.5, 2.8, 10], look: [0, 5, 0] },
  { place: 'Ronald Tutor Campus Center', seconds: 10, from: [-20.5, 30, 17.7], to: [-22.6, 27, 30.2], look: [-78.5, 11, 54.9] },
  { place: 'Mudd Hall of Philosophy', seconds: 11, from: [-78, 32, 262], to: [-70, 28, 246], look: [-127, 20, 210] },
  { place: 'Medicine Crow Center · McCarthy Quad', seconds: 11, from: [212, 14, -18], to: [204, 16, -34], look: [128, 20, -66] },
  { place: 'School of Cinematic Arts', seconds: 11, from: [-70, 30, -225], to: [-88, 27.5, -232], look: [-92, 10, -300] },
  { place: 'USC Village', seconds: 12, from: [72, 21, -494], to: [60, 17, -502], look: [17.6, 20, -544] },
  { place: 'Inside the Coliseum', seconds: 11, from: [-300, 43, 690], to: [-285, 40.5, 712], look: [-95, 14, 722] },
  { place: 'University Park Campus', seconds: 12, from: [95, 88, 150], to: [70, 76, 135], look: [5, 5, -30] },
];
