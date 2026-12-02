// The player's bearings while exploring (SPEC Phase 14): the corner map and
// the names of places as they are reached. This file only connects them to
// the game; the map is ui/minimap.js and the naming rules are discovery.js.
import { createMinimap } from './ui/minimap.js';
import { buildMinimapFeatures } from './minimap-features.js';
import { createPlaceTitle } from './ui/place-title.js';
import { createDiscovery } from './discovery.js';
import { buildPlaces } from './discovery-places.js';
import { GOLD } from './config.js';

const FILES = ['green.geojson', 'plazas.geojson', 'water.geojson', 'roads.geojson', 'paths.geojson', 'usc-entrances.geojson'];
const CHECK_EVERY = 0.2; // seconds between looks at where the player is (a sprint covers 1.6 m in that time)

export function createSurroundings({ hud }) {
  const title = createPlaceTitle(hud.root);
  let minimap = null, discovery = null, latest = null, sinceCheck = 0, wasWalking = false;

  // Called each time a campus has loaded. The map files were just used to
  // build the ground, so the browser already has them. If they cannot be
  // read, the campus is explored without the map and the names.
  async function start(campus) {
    latest = campus;
    try {
      const loaded = await Promise.all(FILES.map((file) => fetch(`/data/${file}`).then((r) => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.json(); }).then((d) => d.features)));
      if (latest !== campus) return;
      const mapFiles = Object.fromEntries(FILES.map((file, i) => [file, loaded[i]]));
      minimap?.element.remove();
      minimap = createMinimap(buildMinimapFeatures({ mapFiles, outlines: campus.buildingOutlines }));
      hud.mountMap(minimap.element);
      discovery = createDiscovery(buildPlaces({ buildingList: campus.buildingList, outlines: campus.buildingOutlines, entrances: mapFiles['usc-entrances.geojson'], mapFiles }));
    } catch (error) {
      console.warn('The corner map and place names are off: the map files could not be read. The campus itself is unaffected.', error);
    }
  }

  // Once a frame while exploring.
  //   walking: on foot (true) or in map view (false)
  //   player: { x, z }, heading: the way the player faces; view: { x, z }, viewHeading: the map camera
  //   quiet: true while help is open (nothing is announced, and a title on screen is put away)
  function update(dt, { walking, player, heading, view, viewHeading, quiet }) {
    if (minimap) {
      if (walking) minimap.update(player, heading);
      else minimap.update(view, viewHeading);
      if (walking !== wasWalking) minimap.setMarkers(walking ? [] : [{ x: player.x, z: player.z, color: GOLD, label: 'You are here' }]);
    }
    wasWalking = walking;
    if (quiet) { title.hide(); return; }
    // Names are for arriving on foot. From map view, the place is announced once the player has dropped in.
    sinceCheck += dt;
    if (!walking || !discovery || sinceCheck < CHECK_EVERY) return;
    sinceCheck = 0;
    const place = discovery.update({ x: player.x, z: player.z, heading }, performance.now() / 1000);
    if (place) title.show(place);
  }

  return {
    start, update,
    // Leaving exploration (back to a menu): nothing left on screen
    clear() { title.hide(); },
    get minimap() { return minimap; }, get discovery() { return discovery; }, get title() { return title; },
  };
}
