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
export const SURVEY_HEIGHTS = ['usc/HED', 'usc/HRH'];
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

// Drone mode (src/drone/, Phase 17d; it replaced the free-flying map view): Tab turns the player into
// a drone. Speeds in meters a second; heights in meters.
export const DRONE = {
  speed: 9, fast: 24, // level flight, and with Shift held
  climb: 4, climbFast: 9, // up (E) and down (Q)
  accel: 2.4, brake: 4, climbAccel: 4, // how quickly the velocity follows the keys (per second; braking is quicker)
  radius: 0.4, half: 0.15, // the body: meters across from its middle, and above and below its middle
  clearance: 0.25, // the least air kept under it
  ceiling: 120, // the highest it flies, above the ground (about 400 feet, the usual limit for drones)
  takeOff: 2.6, // meters above the player's feet it rises to when the player turns into it
  landingReach: 3, // meters from straight below it that a landing spot may be looked for
};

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
// The electric scooter (src/scooter/): summoned with B, ridden with the movement keys (W throttle,
// S brake and then reverse, A / D steer), R to change mode. Speeds in meters per second.
export const SCOOTER = {
  modes: [ // slowest to fastest; the first ride starts in Eco, and the choice is kept
    { name: 'Eco', top: 12, accel: 5 }, // (Phase 17c: 6, 10, 14 m/s; raised in Phase 17d)
    { name: 'Sport', top: 20, accel: 7.5 },
    { name: 'Sports +', top: 30, accel: 10.5 },
  ],
  brake: 10, // slowing with S held, m/s each second (30 m/s to a stop in about 3 seconds)
  coast: 1.4, // slowing with nothing held
  rollOut: 5, // slowing with nobody on it (after jumping off)
  overTop: 5, // slowing to a lower mode's top speed after changing down
  reverse: 1.6, reverseAccel: 1.2, reverseAfter: 0.35, // backing up: S held after a moment at rest
  turn: 3.4, // steering: radians a second at low speed, less the faster it goes (see ride.js)
  turnFade: 8, // m/s at which the turning rate has halved
  pivot: 1.2, // turning on the spot when stopped (the rider shuffles it round)
  radius: 0.35, height: 1.95, // the rider and scooter together, for walls and overhead
  stepUp: 0.15, // a curb, not a flight of stairs (stairs are also too steep: see ride.js)
  stepDown: 0.3,
  deck: 0.145, // top of the deck above the ground: where the rider stands
  reach: 1.8, // meters from the scooter at which E gets on
  summonAt: [1.6, 2.2, 3, 4, 5.5, 7, 8], // meters from the player tried in turn for open ground
  announce: 10, // real seconds the "Press B" message shows after exploring begins
};
export const CAMERA_BACK = 4; // third-person camera: meters behind the character
export const CAMERA_UP = 2; // ...and meters above the ground

// "You are here" starting spot: on Trousdale Parkway, about 20 m east of
// Tommy Trojan. yaw is the direction faced, in radians (0 = north, turning
// counterclockwise); this value looks south-west down Trousdale.
// The first campus students (src/npc/, SPEC Phase 16c). Development switches:
// add ?npc=0 to the address for none, or ?npc=5 for another number (0 to 12).
export const NPC = {
  count: 400,
  // ?npc=light (or medium, default, stress) picks one of these; ?npc=17 gives exactly that many.
  // 600 is a stress setting: it runs, but 400 is what the drawing and thinking budgets are tuned for.
  presets: { off: 0, light: 100, medium: 200, default: 400, stress: 600 },
  maxCount: 600, // the most ?npc= will make
  seed: 'trojans-2026', // the same seed always gives the same students
  rate: 8, // campus seconds per real second, as TIME.rate (the students' timetables are worked out with it)
  startHour: 16, // the campus time students start at when none is given
  // Where they go: every verified place and building door joined to `hub` by the
  // walking network, within `radius` meters of `center` (the University Park campus and
  // the Village; Exposition Park to the south is left out)
  center: { x: 0, z: -120 }, radius: 760, hub: 'place/hahn-plaza',
  minTrip: 45, maxTrip: 950, // meters; shorter or longer trips are not chosen
  localTrip: 210, // most trips are up to about this long; the rest go farther (each student has their own share)
  memory: 6, // destinations a student remembers having just visited
  routeVariety: 0.3, // how much students differ over routes of nearly the same length (0 = everyone takes the shortest; no route is more than this share longer)
  linger: 240, // campus seconds at most a student takes to pack up and go when a block ends with time to spare (each their own; 30 real seconds)
  tries: 4, // candidate destinations checked per request
  otherDoor: 0.35, // how often a student heads for a door of the building other than the nearest one
  spawnSpread: 110, // meters apart students start, where the campus has room
  // Walking pace, meters per second; each student has their own, for life. 1.6 times Phase 17b's 1.7 to 2.5 m/s, in step
  // with the faster clock (8x instead of 5x), so a walk takes the same campus time as before and every timetable still fits.
  speed: [2.72, 4.0],
  // How paces are spread: most students between 3.2 and 3.52 m/s, fewer toward either end
  // (a bell round `typical` of width `spread`, with a share `even` spread evenly over the whole range)
  paceShape: { typical: 3.36, spread: 0.192, even: 0.14 },
  pause: [6, 24], // seconds spent at a destination (Phase 16c roaming; kept for the destination chooser's checks)
  firstPause: [0.5, 25],
  routeInterval: 0.08, // seconds between route searches across the whole population
  searchBudget: 1.5, // milliseconds of route searching a frame may take (a second search runs only if the first was quick)
  routeCache: 4000, // routes remembered (per student, start and end): every day repeats, so day two finds most of them
  slots: 6, // the most waiting spots at one arrival point (see src/npc/waiting.js)
  space: 0.9, // meters kept from other people when passing (between body centers)
  patience: 4, // seconds without progress before a student counts as blocked
  cooldown: [2, 4], // seconds stood still before each recovery attempt
  retries: 3, // recovery attempts per blockage: carry on, turn back the way they came, carry on
  rest: 30, // seconds stood still after those are used up, before starting over
  noRouteCooldown: [5, 9], // seconds before asking again after no destination could be routed
  spawnClearance: { player: 12, student: 6 }, // meters
  // Drawing cost. mergedFigures: each student is one drawn object with a skeleton (1 draw call, plus
  // 1 per shadow range when near) instead of about 14 separate parts. false = the old way, for comparison.
  mergedFigures: true,
  shadowRange: 45, // meters from the player within which a student casts a shadow (the near band)
  fullShadowRange: 12, // nearer than this the shadow is the figure's own; farther, a plain stand-in of one box per body part
  fullShadows: 6, // at most this many students cast their own full shadow (the nearest)
  shadowBudget: 30, // and at most this many cast a shadow at all
  // Distance bands (src/npc/visuals.js), in meters. Each band is entered at its distance and left only
  // `out` meters farther on, so nobody flickers between two bands at a boundary.
  //   near: the full figure, posed every frame, with shadows; thinking every frame (avoidance and all)
  //   mid:  the same figure without lettering or shadow, posed every other frame (and not while out of view)
  //   far:  one plain figure among all distant students in a single drawn object (crowd.js), fading in and out
  //   beyond: nothing drawn; the student's day and walk still go on, cheaply (see `sim`)
  detail: {
    walk: { near: 45, mid: 100, far: 180, out: [5, 10, 12], prepare: 125, maxNear: 40, maxFigures: 90 }, // measured from the player
    map: { near: 30, mid: 75, far: 650, out: [5, 10, 40], prepare: 95, maxNear: 16, maxFigures: 40 }, // measured from the camera
    tour: { near: 45, mid: 110, far: 650, out: [5, 10, 40], prepare: 125, maxNear: 30, maxFigures: 60 }, // behind the menu: from the camera, along the ground
  },
  // Thinking cost: students within `full` meters of the player (or the map camera) walk with the full
  // mover, collision and avoidance; they leave it only beyond `fullOut`. Everyone else glides along their
  // checked route (the same line, at their own pace) and is checked against their day less often.
  sim: { full: 115, fullOut: 130, nearEvery: 1, midEvery: 2, farEvery: 3, beyondEvery: 6, insideEvery: 8 },
  figureCache: 110, // figures kept (hidden) for students who walked out of range, so coming back costs nothing
  buildBudget: 1.6, // milliseconds a frame may spend making figures (a few parts at a time)
  firstShows: 2, // figures that may be drawn for the first time in one frame (each is set up on the graphics card then)
  jumpBuildBudget: 8, // ...for a moment after the player jumps across campus (a start chosen on the map, a drone landing)
  fadeTime: 0.6, // seconds a distant figure takes to fade in or out at the edge of the far band
  midPoseEvery: 2, // frames between poses for figures in the middle band
  // Students brought into each stop of the menu's tour (src/npc/gathering.js): `least` plus `perNode` for each walking-network
  // point in sight, up to `most`, between `nearest` and `reach` meters from the camera and `apart` from each other, on
  // walks to buildings `trip` meters away. budget: milliseconds a frame may spend on it (the view is dark meanwhile).
  tour: { least: 14, perNode: 1, most: 45, nearest: 7, reach: 170, apart: 1.6, trip: [40, 260], budget: 10 },
  // Asking a student where they are going (src/npc/conversation.js)
  talk: { reach: 2.5, cone: 0.85, bubble: 5, walkAway: 4, longest: 8, again: 4, safeSearch: 6 },
};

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
  grass: '#62994E',
  asphalt: '#4A4A4E',
  paving: '#D8CFC0', // paths and plazas
  water: '#5FA8D3',
  baseGround: '#B9B2A4', // plain ground wherever OSM has nothing mapped
};

export const CARDINAL = '#990000';
export const GOLD = '#FFCC00';

// Campus time (SPEC Phase 12; src/clock.js, src/daylight.js).
// Development switches: ?time=21.5 starts at 9:30 p.m.; ?timescale=600 runs ten times faster.
export const TIME = {
  startHour: 16, // campus time when exploring begins: 4:00 p.m., the afternoon the campus was first lit for
  rate: 8, // campus seconds per real second: one real minute is eight campus minutes, a day is three real hours (5 in Phase 17, 60 before)
  // The sun's path: true for the campus's latitude, set so that 4:00 p.m. is exactly the
  // sun of SUN below (southwest, 35 degrees up). That makes it the sun of late March or
  // September (sunrise about 6:45 a.m., sunset about 6:50 p.m.), not of midsummer.
  latitude: 34.0206, declination: 1.95, solarNoon: 12.8,
  lampsOn: 0.4, lampsOff: 0.3, // how dark (0 to 1) before lamps should come on, and how light before they go off
};

// Sky and sun (SPEC Phase 5): a sunny LA afternoon around 4 p.m. These are
// the daytime values; daylight.js blends from them through sunset to night.
// Shadows are kept a little deeper than plain daylight and the shade a little
// cooler than the warm sun, for some contrast without losing detail in shade.
export const SKY = {
  horizon: '#DCEAF7', // hazy near the horizon; also the fog color
  zenith: '#86B7EB', // deeper blue overhead (palette sky #BFD9F2 sits in between)
  fill: '#DCE7F7', // soft light from the whole sky, brightens shadows (a cool blue)
  groundBounce: '#C6B49A', // warm light bouncing up off the ground
};
export const SUN = {
  azimuth: 245, // compass direction of the sun: southwest
  elevation: 35, // degrees above the horizon
  color: '#FFDFB8', // warm afternoon light
  intensity: 3.25,
  fillIntensity: 1.6, // hemisphere light that brightens the shadows (lower = deeper shadows)
  exposure: 1.0,
};

// Lighting looks (src/lighting-looks.js): how dramatic the light is. Players choose one in the help panel's
// settings; ?look=cinematic picks one for this visit only.
export const LOOK = {
  standard: 'golden', // what a new player sees; 'cinematic' and 'sunset' look richer and cost more to draw
  welcome: 'sunset', // the opening screen's look, whatever the player has chosen for the game
  sunRadius: 1.6, // degrees: the sun's disc in the sky (six times the real one, so it reads)
  hazeReach: 260, // meters over which the sun's haze thickens
  moon: 1.7, nightFill: 0.78, // night: stronger moonlight over less fill, never too dark to read
};

// Clouds (src/clouds.js): soft low-poly puffs drifting overhead
export const CLOUDS = {
  count: 42, // in one repeating square of sky around the camera
  tile: 7000, // meters across that square
  shapes: 6, // different cloud shapes (each one draw call)
  size: 320, // meters, about how long a cloud is before scaling
  scale: [0.75, 1.5],
  altitude: [600, 950], // meters above the ground
  windFrom: 250, // compass degrees: an onshore breeze from the west-southwest
  speed: 6, // meters per second, real time (the campus clock does not hurry them)
  fadeFrom: 380, fadeTo: 600, // map camera height (meters) over which they fade away
  seed: 11,
  // Shading: how much each light counts on a cloud
  fill: 0.5, sun: 0.17, ambient: 0.72, bounce: 0.25,
  glow: 0.9, // warm light from a low sun at sunset and dawn
  nightDim: 0.35, // how much darker they get at full night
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
  'stadium', 'grandstand', 'parking', 'garage', 'garages', 'shed', 'industrial', 'warehouse', 'hangar',
];

// Open-sided roofs (OSM building=roof; src/canopies.js): a slab on posts, no walls
export const CANOPY = {
  defaultHeight: 3.5, // meters, for a roof with no height in OSM, heights.json, or an override
  thickness: 0.4, // the roof slab
  post: 0.3, // square posts this wide...
  inset: 0.45, // ...standing this far in from the roof's edge
  spacing: 8, // at most this far apart along an edge
  cornerBend: 0.35, // radians; an outline that turns more than this gets a post at that corner
  layer: 'castStone',
  postLayer: 'darkFrame',
  // Canopies whose posts the panoramas show (2 December 2026): by record id
  styles: {
    'way/1041867901': { post: 0.55, round: true, postLayer: 'castStone' }, // Village garage canopy: cream round columns
  },
};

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
  Turf: '#62994E', // same as the palette grass
  'Artificial Turf': '#5C9A5E', // a little cooler and more even than real lawn
  'Ground Cover': '#5F8F4E', // low leafy planting, darker than mown grass
  Shrubs: '#5A7F48', // the bed under the shrubs
  Flowers: '#6B5A45', // soil showing between flowers
  Mulch: '#7A5C42',
  Dirt: '#A08A6C',
};
export const FLOWER_COLORS = ['#B3262B', '#F2C230', '#F4F1E6']; // cardinal, gold, white

// Grass blades drawn near the camera on real lawns (src/grass.js): broad,
// curved blades in overlapping clumps. Farther away only the lawn texture shows.
export const GRASS = {
  quality: 'medium', // 'low', 'medium', or 'high' (see levels below)
  height: 0.18, // meters, typical tallest blade of a clump: above the shoe, well below the knee
  heightVariation: 0.28, // each clump is up to this share shorter or taller
  bladeWidth: 0.068, // meters at the base: broad, stylized blades
  clumpRadius: 0.13, // meters: blades stand scattered within this distance of the clump's middle
  margin: 0.3, // meters of lawn a clump needs around it; keeps blades off paths, beds, and walls
  wind: 0.09, // tip sway as a share of blade height; 0 turns it off
  farWiden: 1.5, // how much wider the remaining clumps grow where the lawn is thinned most
  simpleWiden: 1.45, // the simple (middle-distance) clump has fewer blades, each this much wider
  blend: 7, // meters over which clumps change from detailed to simple, each at its own distance
  patch: 32, // meters: grass is kept in fixed squares of this size (grass-patches.js)
  colors: { base: '#3E7A3C', middle: '#52904A', tip: '#70AB60' }, // dark at the ground, lighter at the tip; no bright tips
  // Quality levels. Distances are meters from the player.
  //   clumpsPerSquareMeter  density nearby
  //   full        every clump is drawn inside this distance
  //   detail      clumps change from detailed to simple around here; by here keepMid of them remain
  //   far         the last clumps (keepFar of them) fade out here; beyond is lawn texture only
  //   blades / simpleBlades   blades in the detailed and the simple clump
  //   maxPatches  how many squares of grass are remembered (memory limit)
  levels: {
    low: { clumpsPerSquareMeter: 13, full: 6, detail: 11, far: 40, keepMid: 0.5, keepFar: 0.12, blades: 6, simpleBlades: 2, maxPatches: 36 },
    medium: { clumpsPerSquareMeter: 20, full: 8, detail: 16, far: 70, keepMid: 0.5, keepFar: 0.1, blades: 7, simpleBlades: 3, maxPatches: 64 },
    high: { clumpsPerSquareMeter: 26, full: 10, detail: 22, far: 90, keepMid: 0.55, keepFar: 0.12, blades: 8, simpleBlades: 3, maxPatches: 96 },
  },
};
