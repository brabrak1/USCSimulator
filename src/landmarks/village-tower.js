// The USC Village clock tower, on the plaza side of McCarthy Honors College.
// Position: the middle of the LiDAR survey's highest returns over that
// building (a 5 m wide cluster reaching 44.3 m; see village-courtyards.js).
// Heights: USC gives the buildings as 70 ft and the spire top as 145 ft
// (44 m), which the survey's 44.3 m confirms; the stages in between are
// estimated from photos.
export const VILLAGE_TOWER = {
  x: 17.6, z: -544.3, // scene meters (measured)
  facing: 1.19, // the front looks across the plaza
  half: 3.6, // half the width of the square shaft
  eave: 21.3, // roof line of the buildings; the clock sits just above
  belfry: 26.5, // where the narrower belfry starts
  spire: 35, // where the spire starts
  top: 44.3,
};
