// The navigation service future campus characters will use: load the
// generated data once, then ask for routes. It does not draw, read input,
// or know the time; the game does not load it unless something asks for it.
import { createRouter, WALKER } from './route.js';

let loading = null;

// Fetches public/data/nav.json (made by `npm run nav`) and returns the service
export function loadNavigation(url = '/data/nav.json') {
  loading ??= fetch(url).then((response) => {
    if (!response.ok) throw new Error(`Navigation data is missing (${response.status}). Run "npm run nav".`);
    return response.json();
  }).then(createNavigation);
  return loading;
}

export function createNavigation(nav) {
  const router = createRouter(nav);
  const byCategory = (category) => nav.buildings.filter((b) => b.categories.some((c) => c.category === category));
  return {
    data: nav,
    route: router.route,
    resolve: router.resolve,
    WALKER,
    buildings: nav.buildings,
    places: nav.places,
    // Buildings of one kind: 'academic', 'residential', 'library', 'study', 'dining'
    byCategory,
    // Only those a route can actually reach
    reachable: (category) => (category === 'gathering' ? nav.places.filter((p) => p.status === 'verified') : byCategory(category).filter((b) => b.doors.verified > 0)),
    // A future classroom or dorm room. Rooms are not in the data, so this is
    // only a label attached to the building; routes to it end at a door.
    room: (building, room) => ({ building, room }),
  };
}
