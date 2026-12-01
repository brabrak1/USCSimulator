// Hand-made corrections and additions to the navigation data, kept apart
// from the map data they correct. Every entry says why it exists and what it
// rests on. Coordinates are scene meters (x east, z south, origin at Tommy
// Trojan), as shown by the development overlay (?nav).
// The generator (npm run nav) applies these; nothing here runs in the game.

// Connections the map shows that must not be used. { way: 'way/123' or edge 'way/123#0', why, source }
export const BLOCKED = [];

// Connections the map lacks but that are confirmed to exist. Each is still
// walked by the generator and dropped (with a report line) if a character cannot.
// { id, points: [[x, z], ...], why, source }
export const LINKS = [];

// Corrections to surveyed doors, by access point id ('usc/BuildingEntrance/123').
//   { disable: true, why }              not an arrival door after all
//   { approach: [[x, z], ...], why }    the route from the door to a path, when a straight line will not do
//   { primary: true, why }              the door visitors mainly use, when evidence shows which
export const ACCESS_POINTS = {};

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
