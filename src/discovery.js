// Decides when to announce the name of a place the player has reached
// (SPEC Phase 14). Pure logic: it is told where the player is and what time
// it is, and answers with a place to announce, or nothing. No drawing.
//
// Rules:
//   * A building is "reached" near one of its surveyed doors or its walls,
//     never by its middle. An area (a quad, a plaza) is reached by walking into it.
//   * Inside an area, the area is announced first; a building then needs the
//     player closer to it.
//   * Between buildings, the nearest wins, with a little in favor of what is
//     ahead of the player and of landmarks.
//   * One title at a time, with a pause between titles.
//   * No repeats: a place announced once is not announced again until the
//     player has gone well away from it AND some time has passed. So standing
//     between two buildings shows each once, and never flickers.
export const DISCOVERY = {
  enter: 14, // meters from a door or wall at which a building is reached
  enterInsideArea: 8, // ...when already standing in an announced area
  leave: 30, // meters away before a building can be announced again
  leaveArea: 12, // meters outside an area's edge before it can be announced again
  cooldown: 90, // seconds before the same place can be announced again
  gap: 5.2, // seconds from one title starting to the next being allowed
  ahead: 3, landmark: 4, // meters of advantage for a place ahead of the player, and for a landmark
};
const CELL = 30;

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
};
const toRing = (ring, x, z) => {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j], dx = b.x - a.x, dz = b.z - a.z, len = dx * dx + dz * dz;
    const t = len ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len)) : 0;
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
};

// places: [{ id, name, code?, landmark?, points: [{x, z}] }   a building: its doors and points along its walls
//          | { id, name, ring: [{x, z}] } | { id, name, circle: { x, z, radius } }]   an area
export function createDiscovery(places, settings = DISCOVERY) {
  const buildings = places.filter((p) => p.points), areas = places.filter((p) => !p.points);
  const grid = new Map();
  buildings.forEach((place) => {
    for (const point of place.points) {
      const key = `${Math.floor(point.x / CELL)},${Math.floor(point.z / CELL)}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push({ place, x: point.x, z: point.z });
    }
  });
  for (const area of areas) {
    const xs = area.ring ? area.ring.map((p) => p.x) : [area.circle.x - area.circle.radius, area.circle.x + area.circle.radius];
    const zs = area.ring ? area.ring.map((p) => p.z) : [area.circle.z - area.circle.radius, area.circle.z + area.circle.radius];
    area.box = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    area.size = (area.box.x1 - area.box.x0) * (area.box.z1 - area.box.z0);
  }
  areas.sort((a, b) => a.size - b.size); // a courtyard inside a park is announced as the courtyard

  // How far outside an area the point is (0 or less = inside)
  const outsideArea = (area, x, z) => (area.circle ? Math.hypot(x - area.circle.x, z - area.circle.z) - area.circle.radius : inside(area.ring, x, z) ? 0 : toRing(area.ring, x, z));
  // Each building near the point, with its distance (to its nearest door or wall point)
  function near(x, z, reach) {
    const found = new Map();
    for (let cx = Math.floor((x - reach) / CELL); cx <= Math.floor((x + reach) / CELL); cx++) {
      for (let cz = Math.floor((z - reach) / CELL); cz <= Math.floor((z + reach) / CELL); cz++) {
        for (const point of grid.get(`${cx},${cz}`) ?? []) {
          const d = Math.hypot(point.x - x, point.z - z);
          if (d <= reach && d < (found.get(point.place)?.d ?? Infinity)) found.set(point.place, { d, x: point.x, z: point.z });
        }
      }
    }
    return found;
  }

  const shown = new Map(); // place id -> { at: seconds, away: has the player left since? }
  let current = null, nextAllowed = -Infinity;
  // May this place be announced? Not if it was, until the player has gone well away and time has passed.
  const ready = (place, now) => { const before = shown.get(place.id); return !before || (before.away && now - before.at >= settings.cooldown); };

  // player: { x, z, heading } (heading as walk-controls gives it: 0 = north, turning counterclockwise)
  // now: seconds on any steady clock. -> the place to announce now, or null
  function update(player, now) {
    const { x, z } = player, faceX = -Math.sin(player.heading ?? 0), faceZ = -Math.cos(player.heading ?? 0);
    const area = areas.find((a) => x >= a.box.x0 && x <= a.box.x1 && z >= a.box.z0 && z <= a.box.z1 && outsideArea(a, x, z) <= 0) ?? null;
    const close = near(x, z, settings.leave);

    // Places announced earlier become announceable again once the player has gone well away
    for (const [id, record] of shown) {
      if (record.away) continue;
      const place = record.place;
      record.away = place.points ? !close.has(place) : outsideArea(place, x, z) > settings.leaveArea;
      if (record.away && current === place) current = null;
    }

    // Who is the candidate right now?
    let candidate = null;
    const areaPending = area && ready(area, now);
    if (areaPending) candidate = area; // walking into an area: the area first
    else {
      const reach = area ? settings.enterInsideArea : settings.enter;
      let best = Infinity;
      for (const [place, hit] of close) {
        if (hit.d > reach || !ready(place, now)) continue; // already named, and not yet left behind
        const isAhead = (hit.x - x) * faceX + (hit.z - z) * faceZ > 0;
        const score = hit.d - (isAhead ? settings.ahead : 0) - (place.landmark ? settings.landmark : 0);
        if (score < best) { best = score; candidate = place; }
      }
    }
    if (!candidate || now < nextAllowed || !ready(candidate, now)) return null;
    shown.set(candidate.id, { at: now, away: false, place: candidate });
    current = candidate;
    nextAllowed = now + settings.gap;
    return candidate;
  }

  return {
    update,
    // Forget everything (a new campus, or starting over)
    reset() { shown.clear(); current = null; nextAllowed = -Infinity; },
    get current() { return current; },
    counts: { buildings: buildings.length, areas: areas.length },
  };
}
