// Every building one can go into. doors: where E goes in, at every
// entrance, known from the start; build: makes the inside, the first time one of its doors is used; of: the building it
// is in, when that has another interior too.
import { buildNewNorth, NEW_NORTH_DOORS } from './new-north.js';
import { buildBovard, BOVARD_DOORS } from './bovard.js';
import { buildTutor, TUTOR_DOORS } from './tutor-center.js';
import { buildDoheny, DOHENY_DOORS } from './doheny.js';
import { buildNorris, NORRIS_DOORS } from './norris-cinema.js';
import { buildLyon, LYON_DOORS } from './lyon.js';
import { buildHeritage, HERITAGE_DOORS } from './heritage.js';
import { buildDiningEvk, DINING_EVK_DOORS } from './dining-evk.js';
import { buildDiningVillage, DINING_VILLAGE_DOORS } from './dining-village.js';
import { buildDiningParkside, DINING_PARKSIDE_DOORS } from './dining-parkside.js';
import { buildTaper, TAPER_DOORS } from './taper.js';
import { buildClassrooms, buildHall, siteDoors } from './generic.js';
import { SITES } from './sites.js';
import { LOOKS } from './looks.js';
import { ENTRANCES } from './entrances.js';

// With only the doors the interior itself has
export const OWN_DOORS = [
  // Built one by one, from plans and photographs
  { id: 'usc/EVK', doors: NEW_NORTH_DOORS, build: buildNewNorth },
  { id: 'usc/EVK/dining', of: 'usc/EVK', doors: DINING_EVK_DOORS, build: buildDiningEvk },
  { id: 'usc/ADM', doors: BOVARD_DOORS, build: buildBovard },
  { id: 'usc/TCC', doors: TUTOR_DOORS, build: buildTutor },
  { id: 'usc/DML', doors: DOHENY_DOORS, build: buildDoheny },
  { id: 'usc/NCT', doors: NORRIS_DOORS, build: buildNorris },
  { id: 'usc/LRC', doors: LYON_DOORS, build: buildLyon },
  { id: 'usc/HER', doors: HERITAGE_DOORS, build: buildHeritage },
  { id: 'usc/MHC/dining', of: 'usc/MHC', doors: DINING_VILLAGE_DOORS, build: buildDiningVillage },
  { id: 'usc/IRC/dining', of: 'usc/IRC', doors: DINING_PARKSIDE_DOORS, build: buildDiningParkside },
  { id: 'usc/THH', doors: TAPER_DOORS, build: buildTaper },
  // The generic ones
  ...SITES.filter((site) => LOOKS[site.id]).map((site) => ({
    id: site.id, doors: siteDoors(site, LOOKS[site.id].name).map((d) => d.enter),
    build: () => (site.kind === 'hall' ? buildHall : buildClassrooms)(site, LOOKS[site.id]),
  })),
];

// An interior is smaller than its building, so most of the building's entrances (entrances.js) are not at one
// of its own doors. Those lead to its nearest door, and going out by that door leads back to them (out).
export const BUILDINGS = OWN_DOORS.map((building) => ({
  ...building,
  doors: [...building.doors, ...(ENTRANCES[building.id] ?? []).map(({ at: [x, z, y, yaw], door }) => ({ ...building.doors[door], at: { x, z, y }, out: { x, z, y, yaw } }))],
}));
