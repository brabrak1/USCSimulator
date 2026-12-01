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

// Building data (SPEC section 3)
// true: use USC Facilities footprints on campus, OSM everywhere else.
// false: OSM only.
export const USE_USC_BUILDINGS = true;
// The LiDAR survey (survey/README.md) is reference material, not the default
// source of building shapes. A building uses it only when its record id
// (for example 'usc/LVL') is listed below, after someone has looked at the
// result. The two permissions are separate:
//   SURVEY_HEIGHTS: use the measured height. The building's shape, roof, and
//                   any towers or parts drawn on it stay exactly as they are.
//   SURVEY_ROOFS:   draw the measured roof levels instead of the plain block
//                   (this also replaces towers and parts on that building).
// A height set in heights.json or building-overrides.geojson, and every
// hand-built landmark, always wins over the survey. Never fill these lists
// from the survey's own confidence labels.
export const SURVEY_HEIGHTS = [];
export const SURVEY_ROOFS = [];
export const REPLACE_OVERLAP = 0.25; // a building is replaced when this share of it lies under a higher-priority footprint
export const SAME_BUILDING_OVERLAP = 0.7; // USC and OSM outlines count as the same building above this share, both ways
export const OUTLINE_TOLERANCE = 0.25; // meters; smaller wiggles in outlines are smoothed away
export const USC_MIN_PART_AREA = 4; // square meters; smaller pieces of a USC footprint (columns) are left out
export const TOWER_MIN_INSIDE = 0.7; // an OSM building with at least this share inside one USC footprint, and taller than it, is drawn as a tower
export const USC_SKIP_CODES = []; // USC building codes to ignore, e.g. ['BKS'], so OSM's outline is used there instead

// Building height rules (SPEC section 3)
export const METERS_PER_LEVEL = 3.5;
export const DEFAULT_BUILDING_HEIGHT = 10;

// Map view (SPEC Phase 3)
export const MAP_MIN_ALTITUDE = 10; // meters above the ground
export const MAP_MAX_ALTITUDE = 2000;
export const MAP_FLY_SPEED = 0.9; // flying speed, as a multiple of altitude per second
export const MAP_FAST_MULTIPLIER = 3; // how much faster Shift makes you fly

export const MAP_NEAR_PER_ALTITUDE = 0.05; // camera near plane in map view = altitude x this (0.5 m to 100 m)

// Walk mode (SPEC Phase 3)
export const WALK_NEAR = 0.1; // camera near plane in walk mode, meters
export const WALK_SPEED = 3; // meters per second
export const RUN_SPEED = 8; // sprint (hold Shift)
export const EYE_HEIGHT = 1.7;
export const PLAYER_RADIUS = 0.3;
// How a character moves (used by src/player/mover.js; the same numbers will serve other characters later)
export const PLAYER = {
  radius: PLAYER_RADIUS,
  height: 1.75, // used for bumping the head on things overhead
  gravity: 24, // meters per second, per second
  jumpHeight: 1.05, // how high a jump lifts the feet, meters
  stepUp: 0.4, // tallest ledge climbed without jumping
  stepDown: 0.45, // deepest drop walked down without falling
  maxSlope: 40, // steepest walkable ramp or stair, degrees
  coyoteTime: 0.12, // seconds after walking off an edge when a jump still works
  jumpBuffer: 0.12, // seconds a slightly-early jump press is remembered before landing
  airControl: 0.6, // how much steering is kept in the air (1 = same as on the ground)
};
export const CAMERA_BACK = 4; // third-person camera: meters behind the character
export const CAMERA_UP = 2; // ...and meters above the ground

// "You are here" starting spot: on Trousdale Parkway, about 20 m east of
// Tommy Trojan. yaw is the direction faced, in radians (0 = north, turning
// counterclockwise); this value looks south-west down Trousdale.
export const START = { x: 20, z: 8, yaw: 2.65 };

// Ground layers (SPEC Phase 4): small height offsets stop flickering
export const LAYER_HEIGHT = { grass: 0, plazas: 0.02, landscape: 0.03, roads: 0.04, paths: 0.06, water: 0.08 };

// Strip widths in meters, by OSM highway type
export const WAY_WIDTH = {
  primary: 14, secondary: 11, tertiary: 9, residential: 7, service: 4,
  footway: 3, path: 3, cycleway: 3, steps: 3, pedestrian: 6,
};

// Palette (SPEC section 5)
export const COLORS = {
  brick: '#B5563C',
  mortar: '#C9B7A2', // between the bricks
  stone: '#E8DCC4', // trim bands and window frames
  roof: '#8C4A32',
  concreteWall: '#CFC8BA', // stadiums, parking structures
  grass: '#7FAF5F',
  asphalt: '#4A4A4E',
  paving: '#D8CFC0', // paths and plazas
  water: '#5FA8D3',
  baseGround: '#B9B2A4', // plain ground wherever OSM has nothing mapped
};

export const CARDINAL = '#990000';
export const GOLD = '#FFCC00';

// Sky and sun (SPEC Phase 5): a sunny LA afternoon around 4 p.m.
export const SKY = {
  horizon: '#DCEAF7', // hazy near the horizon; also the fog color
  zenith: '#86B7EB', // deeper blue overhead (palette sky #BFD9F2 sits in between)
  fill: '#E9F0F8', // soft light from the whole sky, brightens shadows
  groundBounce: '#CDBBA0', // warm light bouncing up off the ground
};
export const SUN = {
  azimuth: 245, // compass direction of the sun: southwest
  elevation: 35, // degrees above the horizon
  color: '#FFE6C2', // warm afternoon light
  intensity: 3.0,
  fillIntensity: 1.9, // hemisphere light that brightens the shadows
  exposure: 1.0,
};

// Textures and walls (SPEC Phase 6). All sizes are real meters, so bricks
// and windows are the same size on every building.
export const TILE = {
  wall: { width: 4, height: 3.5 }, // one window bay: 4 m wide, one floor (3.5 m) tall
  window: { width: 1.4, height: 2, sill: 0.9 }, // sill = height above the floor
  brickLength: 0.4, // stylized: bigger than real bricks so they read from a distance
  brickHeight: 0.125,
  stone: { width: 2, height: 1 },
  roof: { width: 2, height: 2 },
  ground: { width: 4, height: 4 },
  grass: { width: 6, height: 6 },
  villagePaving: { width: 9, height: 9 },
  minWindowWall: 3, // walls shorter than this (meters) get plain brick, no windows
};
export const TRIM = { base: 0.5, top: 0.5 }; // height of the stone bands, meters

// OSM building types drawn as plain concrete without windows
export const PLAIN_BUILDING_TYPES = [
  'stadium', 'grandstand', 'parking', 'garage', 'garages', 'roof', 'shed', 'industrial', 'warehouse', 'hangar',
];

export const ROOF = {
  defaultRise: 3, // height of a pitched roof when roof:height isn't tagged, meters
  rectangleFill: 0.8, // an outline filling this share of its bounding rectangle counts as a rectangle
  insetDistance: 3, // hipped roofs on irregular outlines slope inward this far, meters
  pitch: 0.6, // rise per meter of inset for those roofs
};

// Trees and greenery (SPEC Phase 7)
export const VEGETATION = {
  // An OSM tree closer than this (meters) to a USC inventory tree is treated
  // as the same tree and not drawn twice
  osmDedupeDistance: 5,
  // Two inventory records of the same species closer than this are one tree entered twice
  stackedDistance: 0.05,
  // A tree whose trunk is this far (meters) or more inside a building outline is left out
  insideBuildingMargin: 1,
  // Trees nearer than detailDistance to the camera use the detailed shapes and
  // cast real shadows; beyond detailDistance + detailHysteresis they switch to
  // simple shapes with a soft painted shadow. The gap stops flip-flopping.
  detailDistance: 170,
  detailHysteresis: 30,
  // The near/far split is recomputed only after the camera moves this far (meters)
  regroupDistance: 20,
  // 3D plants inside USC "Shrubs" and "Flowers" beds: one per this many square meters
  shrubSpacing: 2.2, // meters between shrubs
  flowerSpacing: 0.9,
  shrubEdgeMargin: 0.45, // plants stay this far inside the bed edge
  flowerEdgeMargin: 0.15,
  maxPlants: 12000, // safety cap on shrub + flower instances
};

// Season shown: early summer (June). Deciduous trees are in full leaf and the
// jacarandas are in bloom, the one flowering display the campus is known for.
// Set to {} for plain green.
export const SEASON_BLOOM = { jacaranda: '#9382C9' };

// Flat planting surfaces from USC's landscape layer
export const LANDSCAPE_COLORS = {
  Turf: '#7FAF5F', // same as the palette grass
  'Artificial Turf': '#6FA868', // a little cooler and more even than real lawn
  'Ground Cover': '#5F8F4E', // low leafy planting, darker than mown grass
  Shrubs: '#5A7F48', // the bed under the shrubs
  Flowers: '#6B5A45', // soil showing between flowers
  Mulch: '#7A5C42',
  Dirt: '#A08A6C',
};
export const FLOWER_COLORS = ['#B3262B', '#F2C230', '#F4F1E6']; // cardinal, gold, white

// Grass blades drawn near the camera on real lawns (src/grass.js). The lawn
// texture underneath is unchanged and is all that shows from far away.
export const GRASS = {
  height: 0.13, // meters: a mown campus lawn seen from walking height, not a meadow
  heightVariation: 0.4, // each tuft is up to this share shorter or taller
  bladeWidth: 0.03, // meters, at the base
  tuftsPerSquareMeter: 22, // six blades per tuft
  near: 10, // meters from the camera: full density inside this distance
  far: 28, // blades have shrunk to nothing by this distance
  margin: 0.7, // meters kept clear along paths, plazas, beds, water, and walls
  maxTufts: 32000, // hard limit on tufts drawn at once
  wind: 0.012, // meters of sway at the tip; 0 turns it off
};
