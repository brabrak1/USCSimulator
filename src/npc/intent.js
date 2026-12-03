// What a campus student says when the player asks where they are going: one
// short sentence made from what the simulation has them doing at that moment,
// with the readable name of the real place (never an internal id, never a
// place they are not going to). Fixed sentence patterns, no outside service.
//
//   on the way somewhere      "I'm going to Leavey Library."
//   turned back to try again  "I'm finding another way to Taper Hall."
//   held up on the way        "I'm trying to get to Taper Hall."
//   about to plan a trip      "I'm about to head to the Tutor Campus Center plaza."
//   doing a block of their day "I'm studying here." / "I'm eating here." / "I'm taking a break."

// The seat groups (furniture.js) by the names people use for them
const SEAT_GROUPS = {
  'tutor-plaza': 'the Tutor Campus Center plaza',
  'village-plaza': 'the USC Village plaza',
  'fertitta-terrace': 'the Fertitta Hall terrace',
  'hecuba-benches': 'the benches by Hecuba',
};

// A building or place name as it reads in a sentence: survey names tidied (no codes, no
// second names after a semicolon, "USC" spelled as such), and "the" where English wants it
export function readableName(raw) {
  if (!raw) return null;
  let name = String(raw).split(';')[0].trim();
  name = name.replace(/\s*\([A-Z0-9]{2,5}\)$/, '') // "Hall Building (HSH)"
    .replace(/\s*-\s*S?C[A-Z]$/, '') // "School of Cinematic Arts - SCA"
    .replace(/-Servic\w* by .*$/i, '') // "Pisa-Serviced by It"
    .replace(/\bUsc\b/g, 'USC')
    .replace(/\s{2,}/g, ' ').trim();
  if (!name) return null;
  if (/^the\s/i.test(name)) return `the ${name.slice(4)}`;
  const proper = /\b(Hall|Library|House|Tower|College)$/.test(name) || /^Parking Structure\b/.test(name);
  if (!proper && (/^(USC|University|School|Los Angeles)\b/.test(name) || /\b(Center|Centre|Complex|Building|Annex|Coliseum|Structure|Stadium|Pavilion|Union|Auditorium|Foundation|Institute|Academy|Bookstores|plaza)\b[^,]*$/.test(name))) return `the ${name}`;
  return name;
}

// names of every place a student can be going: from the walking network's buildings and places
export function createPlaceNames(navigation) {
  const buildings = new Map(), places = new Map();
  for (const b of navigation.buildings ?? navigation.data?.buildings ?? []) buildings.set(b.id, readableName(b.name ?? null));
  for (const p of navigation.places ?? []) places.set(p.id, readableName(p.name ?? null));
  return {
    building: (id) => buildings.get(id) ?? null,
    place: (id) => places.get(id) ?? null,
    seats: (group) => SEAT_GROUPS[group] ?? null,
    // Where a block of the day is, by name (or null when it has none worth saying)
    of(where) {
      if (!where) return null;
      if (where.type === 'seats') return SEAT_GROUPS[where.group] ?? null;
      if (where.type === 'place') return places.get(where.id) ?? null;
      return buildings.get(where.building ?? where.id) ?? null;
    },
  };
}

// The end of a planned trip, by name
function endName(trip, names) {
  const end = trip.end;
  if (end.type === 'door') return names.building(end.building);
  if (end.type === 'seat') return names.seats(end.seat.group);
  if (end.type === 'spot') return names.place(end.place);
  return null;
}
// When a place has no usable name: what kind of trip it is, which is still true
function fallback(block) {
  const kind = block?.kind;
  if (kind === 'class') return 'class';
  if (kind === 'home') return 'head home';
  if (kind === 'meal') return 'get something to eat';
  if (kind === 'study') return 'study';
  return 'my next thing';
}
const going = (name, block) => (name ? `I'm going to ${name}.` : `I'm going to ${fallback(block)}.`);

// -> { text, kind } where kind is 'going', 'rerouting', 'held-up', 'planning' or 'doing'
export function describeIntent(agent, names) {
  const state = agent.state, trip = agent.trip;
  const travelling = ['walking', 'leaving', 'rising', 'blocked', 'resting', 'stumbling'].includes(state) && trip;
  if (travelling) {
    const name = endName(trip, names), block = trip.original ?? trip.block;
    if (trip.returning) return { text: name ? `I'm finding another way to ${name}.` : `I'm finding another way.`, kind: 'rerouting' };
    if (state === 'blocked' || state === 'resting') return { text: name ? `I'm trying to get to ${name}.` : `I'm trying to get past.`, kind: 'held-up' };
    return { text: going(name, block), kind: 'going' };
  }
  // Doing a block of their day where they are
  const here = agent.here, doing = agent.doing?.block, activity = agent.activity;
  if (here && here.type !== 'loose' && doing && (state === 'seated' || state === 'standing' || state === 'sitting')) {
    if (activity === 'study') return { text: "I'm studying here.", kind: 'doing' };
    if (activity === 'eat') return { text: "I'm eating here.", kind: 'doing' };
    if (doing.kind === 'study') return { text: "I'm studying here.", kind: 'doing' };
    if (doing.kind === 'evening') return { text: "I'm hanging out here.", kind: 'doing' };
    return { text: "I'm taking a break.", kind: 'doing' };
  }
  // Between plans: say where the route being worked out goes, if anywhere yet
  const pending = agent.pending?.block;
  if (pending) { const name = names.of(pending.where); return { text: name ? `I'm about to head to ${name}.` : "I'm working out where to go next.", kind: 'planning' }; }
  return { text: "I'm working out where to go next.", kind: 'planning' };
}
