// Hand-made corrections and additions to the navigation data, kept apart
// from the map data they correct. Every entry says why it exists and what it
// rests on. Coordinates are scene meters (x east, z south, origin at Tommy
// Trojan), as shown by the development overlay (?nav).
// The generator (npm run nav) applies these; nothing here runs in the game.

// Standing rules for reading the map.
//   levelSteps: 'walkable'. The map marks about forty short flights of steps
//   in places where the game's ground is level and nothing is drawn (the
//   whole campus is modeled flat, apart from the stairs listed in SPEC.md).
//   Each is walked both ways by the generator; where the walker crosses on
//   level, open ground, the connection counts as an ordinary path. Nothing is
//   climbed and no stair is claimed. Set to 'unsupported' to leave them out.
export const RULES = { levelSteps: 'walkable' };

// Connections the map shows that must not be used. { way: 'way/123' or edge 'way/123#0', why, source }
export const BLOCKED = [];

// Connections the map lacks but that are confirmed to exist. Each is still
// walked by the generator and dropped (with a report line) if a character cannot.
// { id, points: [[x, z], ...], why, source, freeEnd?: ['a' | 'b'] }
//   An end joins the junction or mapped connection within 1.5 m of it. An
//   end listed in freeEnd may stand alone (a stair top that serves one door).
export const LINKS = [
  {
    id: 'tcc-stair-approach',
    // In the Tutor plaza's own meters (x north along the building, z east): from the plaza walk
    // at (-5, 8), between two tables, to the paving in front of the stair foot at (-5, -3.6)
    points: [[-68.83, 40.84], [-79.1, 35.43]],
    freeEnd: ['b'],
    why: 'Level paving from the plaza walk to the foot of the grand stair.',
    source: 'the hand-built plaza (src/landmarks/tutor-plaza.js)',
  },
  {
    id: 'tcc-grand-stair',
    // From there to the stair foot (0, -3.6), up both flights and the landing to the terrace
    // (12.6, -3.6), and along the terrace to the arch in front of the upper door (25.2, -3.6).
    points: [[-79.1, 35.43], [-76.76, 31.01], [-70.89, 19.87], [-65.01, 8.72]],
    freeEnd: ['b'],
    why: 'The grand stair of the Tutor Campus Center, as the game models it: two flights and a landing along the building front, then the terrace. The map draws the same stair (way/1061160629) about 9 m further north and on a diagonal, where the game has the stair wall and a table; that mapped line stays blocked.',
    source: 'the hand-built model (src/landmarks/tutor-plaza.js; photographs in "TCC images", LANDMARKS.md) and OpenStreetMap way/1061160629, which confirms a public stair here',
  },
  {
    id: 'moulton-passage',
    points: [[-83.18, 89.16], [-84.01, 95.18], [-89.76, 106.84], [-90.12, 108.36]],
    freeEnd: ['b'],
    why: "Through the passage under Moulton Organic Chemistry Wing to Zumberge Hall's northwest door.",
    source: 'src/landmarks/organic-chemistry.js; reference/building-photos/usc-OCW/1-from-E.jpg',
  },
  {
    id: 'vivian-platform-north',
    points: [[-239.08, 53.94], [-248.65, 48.85], [-245.21, 40.26], [-250.06, 37.67]],
    freeEnd: ['b'],
    why: "Up the east steps of Vivian Hall and under its tower to the doors on the north side.",
    source: 'src/landmarks/vivian-hall.js; reference/building-photos/usc-VHE/',
  },
  {
    id: 'vivian-platform-south',
    points: [[-240.96, 57.47], [-250.53, 52.38], [-256.11, 60.73], [-260.97, 58.15]],
    freeEnd: ['b'],
    why: "Up the east steps of Vivian Hall and under its tower to the doors on the south side.",
    source: 'src/landmarks/vivian-hall.js; reference/building-photos/usc-VHE/',
  },
  {
    id: 'stauffer-lecture-porch',
    points: [[-171.24, 98.80], [-181.02, 100.56], [-185.17, 98.35], [-187.63, 99.36]],
    freeEnd: ['b'],
    why: "Into the corner porch of Stauffer Lecture Hall, past the stair, to its east door.",
    source: 'src/landmarks/stauffer-lecture.js; reference/building-photos/usc-SLH/1-from-E.jpg',
  },
  {
    id: 'ahmanson-south-steps',
    points: [[-161.83, 152.06], [-148.91, 127.80]],
    freeEnd: ['b'],
    why: 'From the mapped path south of the Ahmanson Center, up the south steps and along the raised walk to the platform under the walkways.',
    source: 'the hand-built model (src/landmarks/ahmanson-tower.js; street and aerial photographs, LANDMARKS.md). The map has no path here.',
  },
  {
    id: 'ahmanson-west-walkway',
    points: [[-148.91, 127.80], [-144.18, 118.93]],
    freeEnd: ['b'],
    why: "Along the platform to the red tower's west door and the head of the west steps.",
    source: 'the hand-built model (src/landmarks/ahmanson-tower.js; street and aerial photographs, LANDMARKS.md). The map has no path here.',
  },
  {
    id: 'ahmanson-stauffer-walkway',
    points: [[-144.18, 118.93], [-140.68, 112.36]],
    freeEnd: ['b'],
    why: "On from there to Stauffer Hall's south door.",
    source: 'the hand-built model (src/landmarks/ahmanson-tower.js; street and aerial photographs, LANDMARKS.md). The map has no path here.',
  },
  {
    id: 'ahmanson-south-walkway-west',
    points: [[-148.91, 127.80], [-155.66, 124.20]],
    freeEnd: ['b'],
    why: "Along the platform to the west block's door.",
    source: 'the hand-built model (src/landmarks/ahmanson-tower.js; street and aerial photographs, LANDMARKS.md). The map has no path here.',
  },
  {
    id: 'ahmanson-south-walkway-east',
    points: [[-148.91, 127.80], [-138.01, 133.61], [-138.85, 135.20]],
    freeEnd: ['b'],
    why: "Along the platform past the red tower's south door to the east block's door.",
    source: 'the hand-built model (src/landmarks/ahmanson-tower.js; street and aerial photographs, LANDMARKS.md). The map has no path here.',
  },
  {
    id: 'ahmanson-west-steps',
    points: [[-144.18, 118.93], [-173.71, 103.21]],
    why: "From the platform down the west steps and across the open court to the mapped path west of it.",
    source: 'the hand-built model (src/landmarks/ahmanson-tower.js): a street photograph from the northwest shows the steps, their exact place is a guess. The map has no path here.',
  },
];

// Corrections to surveyed doors, by access point id ('usc/BuildingEntrance/123').
//   { disable: true, why }              not an arrival door after all
//   { arrive: [x, z], why }             where someone stands outside the door, when the survey point
//                                       and the walls as modeled do not give a usable spot
//   { approach: [[x, z], ...], why }    the route from the door to a path, when a straight line will not do
//   { primary: true, why }              the door visitors mainly use, when evidence shows which
export const ACCESS_POINTS = {
  // The Music Complex: a sunken garden lies in front of its north doors, so the way out is along
  // the gallery to the entrance, then over the footbridge to the walk at its north end.
  ...Object.fromEntries([3699, 3702, 3703, 3704, 3709, 3710, 3711, 3712, 3713].map((n) => [`usc/BuildingEntrance/${n}`, {
    approach: [[-44.08, -253.87], [-37.635, -266.501]],
    why: "A door on the Music Complex's north gallery. The garden court in front of it is 3.2 m below the street, so the route runs along the gallery and over the footbridge (src/landmarks/music-complex.js).",
  }])),
  'usc/BuildingEntrance/3700': {
    approach: [[-37.635, -266.501]],
    why: "The Music Complex's main entrance, straight across the gallery from the footbridge, the only level way over the garden court (src/landmarks/music-complex.js).",
  },
  'usc/BuildingEntrance/3708': {
    approach: [[-27.27, -244.92], [-44.08, -253.87], [-37.635, -266.501]],
    why: "The door on the north side of the Music Complex's link, just past the gallery's east end. The route goes round the wall's corner onto the gallery, then over the footbridge (src/landmarks/music-complex.js).",
  },
  'usc/BuildingEntrance/3697': {
    approach: [[-48.42, -236.47], [-51.59, -230.51]],
    why: "The Music Complex's south door, behind a balcony parapet that is open only at its east end; the route leaves by that opening and turns to the path (src/landmarks/music-complex.js).",
  },
  'usc/BuildingEntrance/209': {
    arrive: [236.83, 124.46],
    why: "Alumni House front door. USC's footprint has a recess at this door; the game draws the front wall flush with the door on it, so the arrival spot is the doorstep at the top of the brick steps, in front of the drawn door.",
  },
  // Dauterive Hall's south entrance. USC surveys three doors about 6 m behind the tower's south face:
  // they stand at the back of a covered porch, reached through the open arch at the tower's foot and two
  // arches east of it (src/landmarks/dauterive.js). The arrival spot is kept outside, in front of the tower's arch.
  ...Object.fromEntries([1510, 1511, 1512].map((n) => [`usc/BuildingEntrance/${n}`, {
    arrive: [154.4, 206.92],
    why: "Dauterive Hall's south entrance, at the back of the porch behind the open arch at the foot of the tower; arrival is in front of that arch, outside the south front.",
  }])),
  'usc/BuildingEntrance/159': {
    approach: [[-121.67, -212.51], [-116.38, -209.68]],
    why: "Heritage Hall's glass entrance doors, in the loggia behind the arcade. The arcade's middle arch stands in front of the doors, so the route out of the loggia goes straight through it (src/landmarks/heritage.js).",
  },
  'usc/BuildingEntrance/210': {
    arrive: [-40.71, -40.22],
    why: "Bovard's door in the inner corner where the west side range meets the auditorium. The nearest drawn wall to the survey point is the end of the range, so the spot worked out from it lands in the corner; this is the doorstep in front of the door.",
  },
};

// What a building is for, where the map data does not say. Sources are named.
export const CATEGORIES = {
  'usc/TCC': [{ category: 'dining', source: 'curated: the campus center with food venues and a dining court (reference photo "Twilight court", LANDMARKS.md)', confidence: 'medium' }],
};

// Outdoor gathering places. `outline` names a saved map outline; people
// arrive at mapped path junctions on or inside it. `point` places have no
// outline and arrive at the nearest usable junction.
export const PLACES = [
  { id: 'place/mccarthy-quad', name: 'McCarthy Quad', outline: 'way/154906727', file: 'green.geojson' },
  { id: 'place/alumni-park', name: 'Alumni Park', outline: 'way/154906676', file: 'green.geojson' },
  { id: 'place/hahn-plaza', name: 'Hahn Plaza', outline: 'way/442277347', file: 'plazas.geojson' },
  { id: 'place/associates-park', name: 'Associates Park', outline: 'way/154906798', file: 'green.geojson' },
  { id: 'place/pardee-plaza', name: 'Pardee Plaza', outline: 'way/175666298', file: 'plazas.geojson' },
  { id: 'place/village-fountain', name: 'USC Village fountain plaza', outline: 'way/642008252', file: 'water.geojson', around: 30 } // the paved plaza around the fountain; its paths run 24 m and more from the water,
];
