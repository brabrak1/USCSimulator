// Most of the campus is laid out on a grid turned about 62 degrees from the
// map's axes. A Builder placed here works in "campus grid" meters measured
// from the scene's origin: x runs toward campus north (Jefferson Boulevard),
// z toward campus east (Figueroa Street). Building corners in these numbers
// come straight from USC's footprints, turned onto the grid.
export const CAMPUS_GRID = { x: 0, z: 0, angle: 1.0814 };
