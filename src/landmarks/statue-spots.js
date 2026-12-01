// Where each statue stands, and the model file it loads.
// The model files are made by scripts/build-statues.mjs from the scene in
// source-assets/usc-models.glb. Every file's front points along +z, so
// `facing` here is the only thing that decides which way a statue (and the
// pedestal built for it) faces.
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
    // Faces campus north, up Hahn Plaza, with Bovard on his left and Trousdale
    // on his right. Evidence (text, not photos I could view): a 1937 photo
    // caption puts the torch, which USC says is on the back of the pedestal,
    // on its south side, and usc.edu describes Bovard to his left and
    // Trousdale to his right. Until Phase 8g this was 1.0814 (campus east).
    facing: 1.0814 + Math.PI / 2,
    height: 2.75, // about 8 ft figure plus its bronze rock base
    modelFront: 0,
  },
  hecuba: {
    name: 'Hecuba',
    file: '/models/hecuba.glb',
    x: 65.37, z: -499.74, // OpenStreetMap node 5237417648
    top: 2.74 + 0.45, // 9 ft drum on its steps
    facing: -0.488, // toward the main campus, judged from photos (not confirmed)
    height: 3.66, // 12 ft
    modelFront: 0,
  },
  armstrong: {
    name: 'Neil Armstrong',
    file: '/models/neil-armstrong.glb',
    x: -289.02, z: 46.23, // coordinates given by Wikipedia; not in OpenStreetMap
    top: 0.3,
    facing: -2.05, // toward the plaza (not confirmed)
    height: 2.44, // about 8 ft
    modelFront: 0,
  },
  // The three below take their positions and base heights from the source scene
  traveler: {
    name: 'Traveler',
    file: '/models/traveler.glb',
    x: 25.66, z: 56.04, // Hahn Plaza
    top: 0.9,
    facing: -2.71, modelFront: 0, // toward Tommy Trojan across the plaza (USC: the two face each other)
    height: 2.9, // USC Museums lists 114 in; the source figure was 2.17 m and is scaled up
  },
  tirebiter: {
    name: 'George Tirebiter',
    file: '/models/george-tirebiter.glb',
    x: -70.83, z: 188.52, // beside Trousdale Parkway near Zumberge Hall
    top: 0.54,
    facing: -0.489, height: 0.68, modelFront: 0, // campus south, toward Exposition Park (USC News); the source scene had 2.2
  },
  fairbanks: {
    name: 'Douglas Fairbanks',
    file: '/models/douglas-fairbanks.glb',
    x: -93.3, z: -315.0, // middle of the Cinematic Arts courtyard fountain (USC's fountain outline)
    top: 1.43, // on the fountain's pedestal (fountains.js)
    facing: 1.0814 + Math.PI / 2, height: 2.54, modelFront: 0, // north, toward the pavilion (supplied photos); the source scene had 0.6
  },
};
