// Surveyed doors that belong to another building than the code USC gives them.
// Used by the navigation data (nav/destinations.js) and by the place names (discovery-places.js).
const DINING_HALL = 'usc/EVK/dining'; // Everybody's Kitchen: a building of its own here (landmarks/everybodys-kitchen.js)
export const DOOR_OWNERS = {
  'usc/BuildingEntrance/118': DINING_HALL, // its front doors, at the end of the covered walk (surveyed as Birnkrant's)
  'usc/BuildingEntrance/285': DINING_HALL, // its doors to the north patio (the same)
};
