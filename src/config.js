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

// Map view (SPEC Phase 3)
export const MAP_MIN_DISTANCE = 20;
export const MAP_MAX_DISTANCE = 2000;

// Walk mode (SPEC Phase 3)
export const WALK_SPEED = 3; // meters per second
export const RUN_SPEED = 8; // sprint (hold Shift)
export const EYE_HEIGHT = 1.7;
export const PLAYER_RADIUS = 0.3;
export const CAMERA_BACK = 4; // third-person camera: meters behind the character
export const CAMERA_UP = 2; // ...and meters above the ground

// "You are here" starting spot: on Trousdale Parkway, about 20 m east of
// Tommy Trojan. yaw is the direction faced, in radians (0 = north, turning
// counterclockwise); this value looks south-west down Trousdale.
export const START = { x: 20, z: 8, yaw: 2.65 };

// Ground layers (SPEC Phase 4): small height offsets stop flickering
export const LAYER_HEIGHT = { grass: 0, plazas: 0.02, roads: 0.04, paths: 0.06, water: 0.08 };

// Strip widths in meters, by OSM highway type
export const WAY_WIDTH = {
  primary: 14, secondary: 11, tertiary: 9, residential: 7, service: 4,
  footway: 3, path: 3, cycleway: 3, steps: 3, pedestrian: 6,
};

// Palette (SPEC section 5)
export const COLORS = {
  grass: '#7FAF5F',
  asphalt: '#4A4A4E',
  paving: '#D8CFC0', // paths and plazas
  water: '#5FA8D3',
  sky: '#BFD9F2',
  baseGround: '#B9B2A4', // plain ground wherever OSM has nothing mapped
};

export const CARDINAL = '#990000';
export const GOLD = '#FFCC00';
