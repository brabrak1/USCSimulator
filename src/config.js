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

// Colors used so far
export const CARDINAL = '#990000';
export const GOLD = '#FFCC00';
