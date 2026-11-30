// Shared settings. Later phases add colors, speeds, and landmark camera spots.

// Area to download from OpenStreetMap (degrees).
// Changing this never moves anything in the scene; see ORIGIN below.
export const BBOX = {
  north: 34.0290, // just north of USC Village (30th St)
  south: 34.0125, // south side of the Coliseum
  west: -118.2920, // Vermont Ave
  east: -118.2800, // Figueroa St
};

// Fixed projection origin: the Tommy Trojan statue (OSM node 2305853438).
// This point is (0, 0, 0) in the scene.
export const ORIGIN = { lat: 34.0205678, lon: -118.2854346 };

// Building height rules (SPEC section 3)
export const METERS_PER_LEVEL = 3.5;
export const DEFAULT_BUILDING_HEIGHT = 10;
