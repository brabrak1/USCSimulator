// Where each statue stands, and the model file it loads.
// The model files are made by scripts/build-statues.mjs from the scene in
// source-assets/usc-models.glb. They already face the way that scene placed
// them ("turned: true"), so the loader does not turn them again; `facing`
// records the direction for reference.
// x, z: scene meters. top: height of the base the statue stands on.
// facing: the direction the statue's front points, as a turn in radians
// (0 = south, pi/2 = east). height: the statue's own height in meters.
// A statue only appears once its model file exists in public/models/.
export const STATUE_SPOTS = {
  tommyTrojan: {
    name: 'Tommy Trojan',
    file: '/models/tommy-trojan.glb',
    x: 0, z: 0, // OpenStreetMap node 2305853438 (the map's origin)
    top: 3.45,
    facing: 1.0814, // chest toward Trousdale, square to Bovard's front (inferred from photos)
    height: 2.75, // about 8 ft figure plus its bronze rock base
    modelFront: 0,
    turned: true,
  },
  hecuba: {
    name: 'Hecuba',
    file: '/models/hecuba.glb',
    x: 65.37, z: -499.74, // OpenStreetMap node 5237417648
    top: 2.74 + 0.45, // 9 ft drum on its steps
    facing: -0.488, // toward the main campus, judged from photos (not confirmed)
    height: 3.66, // 12 ft
    modelFront: 0,
    turned: true,
  },
  armstrong: {
    name: 'Neil Armstrong',
    file: '/models/neil-armstrong.glb',
    x: -289.02, z: 46.23, // coordinates given by Wikipedia; not in OpenStreetMap
    top: 0.3,
    facing: -2.05, // toward the plaza (not confirmed)
    height: 2.44, // about 8 ft
    modelFront: 0,
    turned: true,
  },
  // The three below take their positions and base heights from the source scene
  traveler: {
    name: 'Traveler',
    file: '/models/traveler.glb',
    x: 25.66, z: 56.04, // Hahn Plaza
    top: 0.9,
    facing: 0, modelFront: 0, turned: true,
    height: 2.9, // USC Museums lists 114 in; the source figure was 2.17 m and is scaled up
  },
  tirebiter: {
    name: 'George Tirebiter',
    file: '/models/george-tirebiter.glb',
    x: -70.83, z: 188.52, // beside Trousdale Parkway near Zumberge Hall
    top: 0.54,
    facing: 0, height: 0.68, modelFront: 0, turned: true,
  },
  fairbanks: {
    name: 'Douglas Fairbanks',
    file: '/models/douglas-fairbanks.glb',
    x: -93.3, z: -315.0, // middle of the Cinematic Arts courtyard fountain (USC's fountain outline)
    top: 1.43, // on the fountain's pedestal (fountains.js)
    facing: 0, height: 2.54, modelFront: 0, turned: true,
  },
};
