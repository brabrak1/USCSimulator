// Checks the navigation foundation: small made-up maps for the rules, then
// the real campus. Run with: node scripts/check-nav.mjs   (part of npm run check)
import { readFile } from 'node:fs/promises';
import { buildNetwork, components } from '../src/nav/network.js';
import { footAccess } from '../src/nav/tags.js';
import { validateNetwork, usable } from '../src/nav/validate.js';
import { createWalkTester } from '../src/nav/walk-test.js';
import { doorFront, createApproachFinder } from '../src/nav/approach.js';
import { createNavigation } from '../src/nav/navigation.js';
import { createCollision } from '../src/controls/collision.js';
import { createWalkSurfaces } from '../src/player/walk-surfaces.js';
import { generate } from './build-nav.mjs';
import { dataPath } from './nav/world.mjs';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

// ---------- rules, on made-up maps ----------
const flat = (lon, lat) => ({ x: lon * 1000, z: lat * 1000 }); // 0.001 degree = 1 m, for easy reading
const way = (id, coordinates, properties = {}) => ({ id, properties: { highway: 'footway', ...properties }, geometry: { type: 'LineString', coordinates } });
{
  // Two paths sharing a point join; a path that only crosses another (no shared point) does not
  const net = buildNetwork([{ name: 'paths', features: [
    way('way/1', [[0, 0], [0.01, 0], [0.02, 0]]),
    way('way/2', [[0.01, 0], [0.01, 0.01]]),
    way('way/3', [[0.005, -0.01], [0.005, 0.01]]), // crosses way/1 between its points
    way('way/4', [[0, 0.0005], [0.02, 0.0005]]), // runs beside way/1, half a meter away
  ] }], flat);
  const groups = components(net.nodes, net.edges);
  check('shared point joins ways', groups.some((g) => g.length === 4), `groups ${groups.map((g) => g.length)}`);
  check('crossing without a shared point stays apart', groups.length === 3);
  check('a way is cut at a junction in its middle', net.edges.filter((e) => e.way === 'way/1').length === 2);
  check('source ids and tags are kept', net.edges.every((e) => e.way.startsWith('way/') && e.tags.highway === 'footway'));
}
{
  // A bridge passing over a path: even with a shared middle point the levels stay apart
  const net = buildNetwork([{ name: 'paths', features: [
    way('way/1', [[0, 0], [0.01, 0], [0.02, 0]]),
    way('way/2', [[0.01, -0.01], [0.01, 0], [0.01, 0.01]], { bridge: 'yes', layer: '1' }),
  ] }], flat);
  check('different levels stay separate', components(net.nodes, net.edges).length === 2 && net.report.layerSeparated.length === 1);
  // ...but a bridge that ends at a ground path is joined there
  const joined = buildNetwork([{ name: 'paths', features: [
    way('way/1', [[0, 0], [0.01, 0]]),
    way('way/2', [[0.01, 0], [0.02, 0]], { bridge: 'yes', layer: '1' }),
  ] }], flat);
  check('a bridge is joined where it ends', components(joined.nodes, joined.edges).length === 1);
  const world = { collision: createCollision([]), surfaces: createWalkSurfaces([], []) };
  validateNetwork(joined, world);
  check('a bridge the game has no surface for is unsupported', joined.edges.find((e) => e.way === 'way/2').world === 'unsupported' && !usable(joined.edges.find((e) => e.way === 'way/2')));
}
{
  // Access
  check('foot=designated outranks access=private', footAccess({ highway: 'cycleway', access: 'private', foot: 'designated' }).foot === 'yes');
  check('access=private is restricted', footAccess({ highway: 'footway', access: 'private' }).foot === 'restricted');
  check('access=no is left out', footAccess({ highway: 'footway', access: 'no' }).foot === 'no');
  check('a vehicle road without a foot tag is left out', footAccess({ highway: 'service' }, true).foot === 'no');
  check('a service road with foot=yes is used', footAccess({ highway: 'service', foot: 'yes', motor_vehicle: 'private' }, true).foot === 'yes');
  const net = buildNetwork([{ name: 'paths', features: [way('way/1', [[0, 0], [0.01, 0]]), way('way/2', [[0.01, 0], [0.02, 0]], { access: 'private' })] }, { name: 'roads', features: [way('way/3', [[0.02, 0], [0.03, 0]], { highway: 'primary' })] }], flat);
  validateNetwork(net, { collision: createCollision([]), surfaces: createWalkSurfaces([], []) });
  const restricted = net.edges.find((e) => e.way === 'way/2');
  check('restricted ways are kept but not used by default', restricted && !usable(restricted) && usable(restricted, { allowRestricted: true }) && !net.edges.some((e) => e.way === 'way/3'));
}
{
  // Walls, steps, and doors, in a small yard: a wall across one path, a solid building with a door
  const rect = (x0, x1, z0, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
  const building = rect(20, 30, 5, 15);
  const outlines = [{ id: 'wall', rings: [rect(9, 10, -5, 5)] }, { id: 'hall', rings: [building] }];
  const world = { collision: createCollision(outlines), outlines, surfaces: createWalkSurfaces([{ ring: rect(40, 44, -2, 2), ramp: { from: { x: 40, z: 0 }, to: { x: 44, z: 0 }, y0: 0, y1: 1.6 } }, { ring: rect(44, 50, -2, 2), y: 1.6 }], []) };
  const net = buildNetwork([{ name: 'paths', features: [
    way('way/1', [[0, 0], [0.008, 0]]), way('way/2', [[0.008, 0], [0.012, 0]]), // way/2 goes through the wall
    way('way/3', [[0.012, 0], [0.04, 0]]),
    way('way/4', [[0.04, 0], [0.047, 0]], { highway: 'steps' }), // steps with a stair surface
    way('way/5', [[0.012, 0], [0.012, -0.01]], { highway: 'steps' }), // steps the game has nothing for
  ] }], flat);
  const report = validateNetwork(net, world);
  const of = (id) => net.edges.find((e) => e.way === id);
  check('a path through a wall is blocked', of('way/2').world === 'blocked' && /wall/.test(of('way/2').worldWhy), of('way/2').worldWhy);
  check('a clear path is usable', of('way/1').world === 'ok' && of('way/3').world === 'ok');
  check('steps with a stair surface are usable', of('way/4').world === 'ok' && of('way/4').climbs > 1.5, JSON.stringify(of('way/4')));
  check('steps without a stair surface are unsupported', of('way/5').world === 'unsupported' && report.flatSteps.length === 1);
  const tester = createWalkTester(world);
  check('a walker cannot cross the wall', !tester.walk([[5, 0], [15, 0]]).ok);
  // Doors: the arrival spot is outside the wall, and the approach must be walkable
  const front = doorFront([building], 25, 5.1);
  check('the arrival spot stands outside the door', front.ok && front.z < 5 && Math.abs(front.x - 25) < 0.01, JSON.stringify(front));
  check('a door far from any wall is refused', !doorFront([building], 25, -20).ok);
  const finder = createApproachFinder(net.edges.filter((e) => usable(e)), tester, []);
  const found = finder.find(front);
  check('a door is joined to the nearest path it can walk to', found.ok && found.edge.way === 'way/3' && Math.abs(found.points[1][1]) < 0.01, JSON.stringify(found.why));
  const back = doorFront([building], 25, 14.9); // the far side: the only path is behind the building
  check('a door is never joined through its own building', !finder.find(back).ok);
  const beds = [{ type: 'shrubs', ring: rect(22, 28, 1, 4) }];
  const through = createApproachFinder(net.edges.filter((e) => usable(e)), tester, beds).find(front);
  check('an approach across planting is only provisional', !through.ok && through.provisional === true);
}

// ---------- the real campus ----------
const { nav, world } = await generate();
const again = (await generate()).nav;
check('generation is repeatable', JSON.stringify(nav) === JSON.stringify(again));
const saved = await readFile(dataPath('nav.json'), 'utf8').catch(() => '');
check('public/data/nav.json is up to date (run "npm run nav")', saved === JSON.stringify(nav));

const service = createNavigation(nav);
const tester = createWalkTester(world, { maxDeviation: 3 });
const door = (id) => nav.accessPoints.find((ap) => ap.id === id);
check('every verified door has a walked approach onto a usable connection', nav.accessPoints.filter((ap) => ap.status === 'verified').every((ap) => ap.node && ap.approach && nav.edges.some((e) => e.id === `approach:${ap.id}` && e.world === 'ok')));
check('no verified door is inside a wall', nav.accessPoints.filter((ap) => ap.status === 'verified').every((ap) => !world.collision.buildingAt(ap.arrive[0], ap.arrive[1])));
check('excluded and provisional doors are never route ends', nav.accessPoints.filter((ap) => ap.status !== 'verified').every((ap) => !ap.node));
check('unsupported and blocked connections are not usable', nav.edges.filter((e) => e.world !== 'ok').every((e) => !usable(e)));
check('every door names its source and confidence', nav.accessPoints.every((ap) => ap.source && ap.confidence && ap.status));
check('the main area holds most of the usable network', nav.report.usable.mainAreaJunctions > 1000);

// Real routes, each walked start to end with the game's mover, both directions
const ROUTES = [
  ['usc/BSR', 'usc/THH', 'residence hall to academic building'],
  ['usc/THH', 'usc/DML', 'academic building to library'],
  ['usc/DML', 'place/mccarthy-quad', 'library to outdoor gathering place'],
  ['usc/EVK', 'usc/SGM', 'residence hall to academic building, across campus'],
  ['usc/MHC', 'usc/THH', 'USC Village residential college to academic building'],
  ['usc/PKS', 'usc/LVL', 'Parkside apartments to Leavey Library'],
  ['usc/LVL', 'place/alumni-park', 'library to outdoor gathering place'],
  ['usc/TCC', 'place/hahn-plaza', 'dining to outdoor gathering place'],
  ['usc/WPH', 'usc/TCC', 'academic building to dining'],
];
export const walked = [];
for (const [from, to, what] of ROUTES) {
  for (const [a, b] of [[from, to], [to, from]]) {
    const route = service.route(a, b);
    if (!route.ok) { check(`route ${a} -> ${b} (${what})`, false, `${route.reason}: ${route.detail}`); continue; }
    const result = tester.walk(route.points);
    const end = route.points.at(-1), goal = nav.nodes.find((n) => n.id === route.to.node);
    const endsRight = Math.hypot(end[0] - goal.x, end[1] - goal.z) < 0.01 && (!route.to.door || door(route.to.door).status === 'verified');
    check(`route ${a} -> ${b} (${what}) is walkable and ends at a verified arrival point`, result.ok && endsRight, result.why ?? '');
    walked.push({ from: a, to: b, what, meters: route.distance, ok: result.ok && endsRight });
  }
}
{
  const out = service.route('usc/BSR', 'usc/THH'), home = service.route('usc/THH', 'usc/BSR');
  check('a route and its return have the same length', Math.abs(out.distance - home.distance) < 0.2, `${out.distance} vs ${home.distance}`);
}
// Failures say why
const fail = (from, to) => service.route(from, to);
check('unknown destination', fail('usc/BSR', 'usc/NOPE').reason === 'unknown-destination');
check('a building with no surveyed doors is unresolved, not guessed', fail('usc/BSR', 'usc/HSR').reason === 'no-door-data');
check('a building with doors but none verified', fail('usc/BSR', 'usc/COL').reason === 'no-verified-door');
const exitOnly = nav.accessPoints.find((ap) => ap.status === 'excluded'), provisional = nav.accessPoints.find((ap) => ap.status === 'provisional');
check('an excluded door cannot be a destination', fail('usc/BSR', exitOnly.id).reason === 'door-not-verified');
check('a provisional door cannot be a destination', fail('usc/BSR', provisional.id).reason === 'door-not-verified');
{
  // A destination cut off from the main area must fail with the reason, not return a partial route
  const island = nav.accessPoints.find((ap) => ap.status === 'verified' && nav.nodes.find((n) => n.id === ap.node)?.area > 0);
  if (island) { const r = fail('usc/THH', island.id); check('a door in a separate area is reported disconnected', !r.ok && r.reason === 'disconnected' && r.detail.length > 20, JSON.stringify(r)); }
}
// Classrooms and dorm rooms: logical only
{
  const room = service.route('usc/BSR', service.room('usc/THH', '101'));
  check('a classroom destination ends at its building door and says the interior is not modeled', room.ok && room.arrival.at === 'door' && room.arrival.room === '101' && /not modeled/.test(room.arrival.interior) && door(room.arrival.door).building === 'usc/THH');
  check('no rooms, floors, or corridors are invented', nav.buildings.every((b) => b.interior.modeled === false && b.interior.rooms === null));
}
check('the initial area has reachable residential, academic, library, dining, and gathering destinations',
  ['residential', 'academic', 'library', 'dining', 'gathering'].every((c) => service.reachable(c).length > 0));

console.log(failed ? `${failed} of ${count} navigation checks FAILED` : `${count} navigation checks passed.`);
if (process.argv.includes('--routes')) for (const r of walked) console.log(`  ${r.ok ? 'walked' : 'FAILED'}  ${r.from} -> ${r.to}  ${r.meters} m  (${r.what})`);
process.exit(failed ? 1 : 0);
