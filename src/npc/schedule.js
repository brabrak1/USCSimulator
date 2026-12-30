// Each campus student's day (Phase 17): where they live or arrive, their
// classes, a meal, study, breaks, and the evening, as a timetable of blocks.
// Made once from the student's own seed, so the same student has the same
// day on every reload; nothing here moves anyone (agent.js follows it).
//
//   block: { kind, start, end, where, activity }
//     kind      'home' | 'class' | 'meal' | 'study' | 'break' | 'evening'
//     start/end campus seconds after midnight
//     where     { type: 'building', id }            inside a building (through a verified door)
//               { type: 'seats', group }             a seat at the tables or benches of one group
//               { type: 'place', id }                standing about at an outdoor place
//     activity  'inside' | 'eat' | 'study' | 'sit' | 'sit-phone' | 'phone' | 'stand'
//
// Feasibility. Walking happens in real time while the campus clock runs
// faster (5 campus minutes a real minute), so a walk across campus takes a good
// part of a campus hour. Every gap between two blocks leaves at least the
// estimated walk between them (straight-line distance times 1.6, at the
// student's own pace, on the campus clock) plus the student's own margin.
// Between two buildings or places the real route counts where it is longer: some
// doors are reached only the long way round.
// (The factor is 1.6: checked against real routes in scripts/check-npc.mjs.)
// The real route is measured when the student sets off (agent.js), and the
// departure time is worked out from it then.
import { createRandom } from './random.js';

const MIN = 60, HOUR = 3600, DAY = 86400;
const ROUTE_FACTOR = 1.6; // walking routes on campus run up to about 60% longer than the straight line
export const SCHEDULE_VERSION = 1;

// Class times as at USC: on the hour for 50 minutes (Monday, Wednesday,
// Friday style) or at the half hours for 80 minutes (Tuesday, Thursday style);
// a few labs run 110 minutes
const HOURLY = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((h) => ({ start: h * HOUR, length: 50 * MIN }));
const LONG = [8, 9.5, 11, 12.5, 14, 15.5, 17, 18.5].map((h) => ({ start: h * HOUR, length: 80 * MIN }));
const LABS = [9, 13, 14, 15].map((h) => ({ start: h * HOUR, length: 110 * MIN }));

// The kinds of place a schedule is made from (see createCampusPlaces)
//   { academic, residential, library, dining, gym, parking, gathering: [{ id, x, z, name }], seats: { group: { x, z, count } } }
// navigation: measures the real walk between two of them, each pair once; without it only the estimate counts
export function createCampusPlaces(pool, seatGroups = new Map(), navigation = null) {
  const of = (test) => pool.filter(test).map((d) => ({ id: d.id, x: d.x, z: d.z, name: d.name }));
  const named = (re) => (d) => d.kind === 'building' && re.test(d.name ?? '');
  const seats = {}, walks = new Map();
  const walk = (a, b) => {
    const key = `${a}|${b}`;
    if (!walks.has(key)) { const route = navigation?.route(a, b); walks.set(key, route?.ok ? route.distance : 0); }
    return walks.get(key);
  };
  for (const [group, list] of seatGroups) seats[group] = { x: list.reduce((s, x) => s + x.x, 0) / list.length, z: list.reduce((s, x) => s + x.z, 0) / list.length, count: list.length };
  return {
    academic: of((d) => d.category === 'academic'),
    residential: of((d) => d.category === 'residential'),
    library: of((d) => d.category === 'library'),
    dining: of((d) => d.category === 'dining'),
    gym: of(named(/recreation center|aquatics/i)),
    parking: of(named(/parking structure|flower street structure/i)),
    gathering: of((d) => d.kind === 'place'),
    seats,
    walk,
  };
}

// A student's lasting habits and preferences, from their own seed
function traitsFor(random) {
  const pickOne = (options) => { let roll = random.next() * options.reduce((s, [, w]) => s + w, 0); for (const [v, w] of options) if ((roll -= w) < 0) return v; return options.at(-1)[0]; };
  return {
    commuter: random.next() < 0.3, // arrives and leaves by a parking structure instead of living on campus
    rhythm: pickOne([['early', 0.25], ['typical', 0.5], ['late', 0.25]]),
    classes: pickOne([[2, 0.25], [3, 0.45], [4, 0.3]]),
    meal: pickOne([['tables', 0.5], ['dining', 0.35], ['home', 0.15]]), // outdoor tables, a dining hall, or back home (residents)
    study: pickOne([['library', 0.4], ['tables', 0.35], ['benches', 0.1], ['home', 0.15]]),
    studies: random.next() < 0.45 ? 2 : 1,
    breakSpot: pickOne([['benches', 0.3], ['place', 0.4], ['tables', 0.3]]),
    evening: pickOne([['dinner', 0.35], ['gym', 0.2], ['library', 0.2], ['social', 0.25]]),
    company: random.next() < 0.45, // likes to sit at a table others are already at
    phone: random.next(), // how much of their sitting and standing is on their phone
    plaza: random.next() < 0.5 ? 'tutor-plaza' : 'village-plaza', // where they like to eat or sit outside
    margin: (2 + random.next() * 6) * MIN, // how early they like to arrive
    majorSpread: 180 + random.next() * 260, // meters: how far apart their classes tend to be
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Student number n's day. places: from createCampusPlaces; pace: walking pace
// in meters a second; rate: campus seconds a real second.
export function makeSchedule(n, seed, places, { pace = 1.7, rate = 5 } = {}) {
  const random = createRandom(`${seed}/schedule/${n}`);
  const traits = traitsFor(random);
  const weighted = (list, weight) => { const scored = list.map((p) => [Math.max(0, weight(p)), p]); let roll = random.next() * scored.reduce((s, [w]) => s + w, 0); for (const [w, p] of scored) if ((roll -= w) < 0) return p; return scored.at(-1)?.[1]; };
  const any = (list) => list[Math.floor(random.next() * list.length)];

  // Where they live, or where they arrive from off campus
  if (!places.residential.length) traits.commuter = true;
  if (!places.parking.length && !places.gathering.length) traits.commuter = false;
  const home = traits.commuter
    ? (places.parking.length ? any(places.parking) : any(places.gathering))
    : any(places.residential.length ? places.residential : places.gathering);
  const homeWhere = home.id.startsWith('place/') ? { type: 'place', id: home.id } : { type: 'building', id: home.id };
  if (!traits.commuter && traits.meal === 'home') traits.meal = 'home';
  else if (traits.meal === 'home') traits.meal = 'tables';
  if (traits.commuter && traits.study === 'home') traits.study = 'library';

  // Positions of the kinds of place, for estimating walks
  const posOf = (where) => {
    if (where.type === 'seats') return places.seats[where.group];
    for (const list of [places.academic, places.residential, places.library, places.dining, places.gym, places.parking, places.gathering]) { const p = list.find((x) => x.id === where.id); if (p) return p; }
    return home;
  };
  // The walk between two places on the campus clock, with this student's margin
  const travel = (a, b) => ((dist(posOf(a), posOf(b)) * ROUTE_FACTOR + 15) / pace) * rate + traits.margin;

  // Whether a gap is long enough: by the estimate, then by the real route
  const time = (a, b, gap) => {
    if (gap < travel(a, b)) return false;
    if (!places.walk || a.type === 'seats' || b.type === 'seats' || a.id === b.id) return true;
    return gap >= ((places.walk(a.id, b.id) + 15) / pace) * rate;
  };

  // ---------- classes ----------
  const academic = places.academic.length ? places.academic : places.gathering;
  const anchor = any(academic); // the part of campus their major is in
  const earliest = { early: 8, typical: 9, late: 10.5 }[traits.rhythm] * HOUR, latest = 20 * HOUR;
  const blocks = [];
  const fits = (start, end, where, limit = latest, from = earliest) => {
    if (start < from - HOUR * 0.01 || end > limit) return false;
    for (const b of blocks) {
      if (start < b.end && end > b.start) return false;
      if (b.end <= start && !time(b.where, where, start - b.end)) return false; // after b
      if (end <= b.start && !time(where, b.where, b.start - end)) return false; // before b
    }
    return true;
  };
  const slots = [...HOURLY, ...HOURLY, ...LONG, ...LONG, ...LABS.slice(0, 1)];
  for (let tries = 0; blocks.length < traits.classes && tries < 80; tries++) {
    const slot = random.next() < 0.06 ? any(LABS) : any(slots);
    const building = weighted(academic, (p) => Math.exp(-dist(p, anchor) / traits.majorSpread) + 0.05);
    const where = places.academic.length ? { type: 'building', id: building.id } : { type: 'place', id: building.id };
    const offset = random.next() < 0.15 ? 10 * MIN : 0; // some sections start ten minutes past
    const start = slot.start + offset, end = start + slot.length;
    if (fits(start, end, where)) blocks.push({ kind: 'class', start, end, where, activity: places.academic.length ? 'inside' : 'stand' });
  }
  blocks.sort((a, b) => a.start - b.start);

  // ---------- the rest of the day goes into the gaps ----------
  // Tries starts from `from` to `to` (every 5 minutes, beginning at a random one) for a block of `length`.
  // apart: no other block of the same kind within this many seconds (two breaks are not back to back)
  const place = (kind, where, activity, length, from, to, { apart = 0 } = {}) => {
    const options = [];
    for (let t = from; t + length <= to; t += 5 * MIN) options.push(t);
    const first = Math.floor(random.next() * options.length);
    for (let k = 0; k < options.length; k++) {
      const start = options[(first + k) % options.length], end = start + length;
      if (apart && blocks.some((b) => b.kind === kind && start < b.end + apart && end > b.start - apart)) continue;
      if (fits(start, end, where, Math.max(latest, to), Math.min(earliest, from))) { const block = { kind, start, end, where, activity }; blocks.push(block); blocks.sort((a, b) => a.start - b.start); return block; }
    }
    return null;
  };
  // Makes room when the day is too full for something every student does: the last class goes (never below two)
  const makeRoom = () => {
    const classes = blocks.filter((b) => b.kind === 'class');
    if (classes.length <= 2) return false;
    blocks.splice(blocks.indexOf(classes.at(-1)), 1);
    return true;
  };
  const seatsFor = (preferred) => (places.seats[preferred] ? preferred : Object.keys(places.seats)[0]);
  const near = (list, to = anchor) => weighted(list, (p) => Math.exp(-dist(p, to) / 300) + 0.02);

  // A meal around lunch time
  const mealWhere = () => {
    if (traits.meal === 'home' && homeWhere.type === 'building') return [homeWhere, 'inside'];
    if (traits.meal === 'dining' && places.dining.length) return [{ type: 'building', id: near(places.dining).id }, 'inside'];
    if (Object.keys(places.seats).length) return [{ type: 'seats', group: seatsFor(random.next() < 0.75 ? traits.plaza : any(['tutor-plaza', 'village-plaza', 'fertitta-terrace'])) }, 'eat'];
    return [{ type: 'place', id: any(places.gathering).id }, 'stand'];
  };
  {
    const [where, activity] = mealWhere();
    const length = (30 + Math.floor(random.next() * 7) * 5) * MIN;
    let made = place('meal', where, activity, length, 11 * HOUR, 14.25 * HOUR) ?? place('meal', where, activity, length, 10.25 * HOUR, 16 * HOUR) ?? place('meal', where, activity, 25 * MIN, 10 * HOUR, 19 * HOUR);
    // Somewhere nearer the classes, then a dining hall, before giving up a class for it
    const fallbacks = [...Object.keys(places.seats).filter((g) => g !== 'hecuba-benches').map((group) => [{ type: 'seats', group }, 'eat']), ...places.dining.map((p) => [{ type: 'building', id: p.id }, 'inside'])];
    for (const [w, a] of fallbacks) made ??= place('meal', w, a, 25 * MIN, 10 * HOUR, 20 * HOUR);
    while (!made && makeRoom()) made = place('meal', where, activity, 30 * MIN, 10.5 * HOUR, 16 * HOUR);
  }

  // Study, once or twice
  const studyWhere = () => {
    if (traits.study === 'home' && homeWhere.type === 'building') return [homeWhere, 'inside'];
    if (traits.study === 'library' && places.library.length) return [{ type: 'building', id: near(places.library).id }, 'inside'];
    if (traits.study === 'benches' && places.seats['hecuba-benches']) return [{ type: 'seats', group: 'hecuba-benches' }, 'sit-phone'];
    if (Object.keys(places.seats).length) return [{ type: 'seats', group: seatsFor(random.next() < 0.6 ? traits.plaza : any(['tutor-plaza', 'village-plaza', 'fertitta-terrace'])) }, 'study'];
    return [{ type: 'place', id: any(places.gathering).id }, 'phone'];
  };
  for (let s = 0; s < traits.studies; s++) {
    const [where, activity] = studyWhere();
    const length = (45 + Math.floor(random.next() * 16) * 5) * MIN;
    let made = place('study', where, activity, length, earliest, 19 * HOUR, { apart: 30 * MIN }) ?? place('study', where, activity, 40 * MIN, earliest, 21 * HOUR, { apart: 20 * MIN });
    while (!made && s === 0 && makeRoom()) made = place('study', where, activity, 45 * MIN, earliest, 21 * HOUR);
  }

  // At least one break of their own choosing
  const breakWhere = () => {
    const phone = random.next() < traits.phone;
    if (traits.breakSpot === 'benches' && places.seats['hecuba-benches']) return [{ type: 'seats', group: 'hecuba-benches' }, phone ? 'sit-phone' : 'sit'];
    if (traits.breakSpot === 'tables' && Object.keys(places.seats).length) return [{ type: 'seats', group: seatsFor(traits.plaza) }, phone ? 'sit-phone' : 'sit'];
    return [{ type: 'place', id: near(places.gathering, posOf(blocks[0]?.where ?? homeWhere)).id }, phone ? 'phone' : 'stand'];
  };
  let breaks = 0;
  for (let k = 0; k < 4 && (breaks < 1 || (breaks < 2 && random.next() < 0.5)); k++) {
    const [where, activity] = breakWhere();
    const length = (15 + Math.floor(random.next() * 7) * 5) * MIN;
    if (place('break', where, activity, length, earliest, 20 * HOUR, { apart: 2 * HOUR }) ?? place('break', where, activity, 12 * MIN, earliest - HOUR, 21.5 * HOUR, { apart: HOUR })) breaks++;
  }
  while (!breaks && makeRoom()) { const [where, activity] = breakWhere(); if (place('break', where, activity, 15 * MIN, earliest - HOUR, 21.5 * HOUR)) breaks++; }

  // The evening, before going home (or leaving campus)
  {
    const after = Math.max(17 * HOUR, (blocks.at(-1)?.end ?? 17 * HOUR) + 10 * MIN);
    let where, activity, length;
    if (traits.commuter && random.next() < 0.5) { where = null; } // straight back to the car
    else if (traits.evening === 'gym' && places.gym.length) { where = { type: 'building', id: any(places.gym).id }; activity = 'inside'; length = (60 + Math.floor(random.next() * 5) * 10) * MIN; }
    else if (traits.evening === 'library' && places.library.length) { where = { type: 'building', id: near(places.library).id }; activity = 'inside'; length = (75 + Math.floor(random.next() * 7) * 15) * MIN; }
    else if (traits.evening === 'dinner') { [where, activity] = places.dining.length && random.next() < 0.5 ? [{ type: 'building', id: near(places.dining).id }, 'inside'] : [{ type: 'seats', group: seatsFor(traits.plaza) }, 'eat']; length = (35 + Math.floor(random.next() * 6) * 5) * MIN; }
    else { where = Object.keys(places.seats).length ? { type: 'seats', group: seatsFor(traits.plaza) } : { type: 'place', id: any(places.gathering).id }; activity = Object.keys(places.seats).length ? (random.next() < 0.5 ? 'sit-phone' : 'sit') : 'stand'; length = (40 + Math.floor(random.next() * 7) * 10) * MIN; }
    if (where) place('evening', where, activity, length, after, 23 * HOUR) ?? place('evening', where, activity, 30 * MIN, 16 * HOUR, 23.5 * HOUR) ?? (makeRoom() && place('evening', where, activity, 30 * MIN, 16 * HOUR, 23.5 * HOUR));
  }

  // Long empty stretches between two blocks: some time outside, sitting or standing about
  for (let i = 0; i + 1 < blocks.length; i++) {
    const a = blocks[i], b = blocks[i + 1], spare = b.start - a.end;
    if (spare < 100 * MIN) continue;
    const [where, activity] = breakWhere();
    const length = Math.min(60 * MIN, Math.round((spare * (0.3 + random.next() * 0.25)) / (5 * MIN)) * 5 * MIN);
    if (place('break', where, activity, length, a.end, b.start, { apart: 75 * MIN })) i++;
  }

  // Home before the first block and after the last
  const first = blocks[0], last = blocks.at(-1);
  const leave = first ? Math.max(0, first.start - travel(homeWhere, first.where)) : 9 * HOUR;
  const back = last ? Math.min(DAY - MIN, last.end + travel(last.where, homeWhere)) : 18 * HOUR;
  blocks.unshift({ kind: 'home', start: 0, end: leave, where: homeWhere, activity: 'inside' });
  blocks.push({ kind: 'home', start: back, end: DAY, where: homeWhere, activity: 'inside' });

  return { version: SCHEDULE_VERSION, number: n, home: homeWhere, commuter: traits.commuter, traits, blocks: blocks.map((b, i) => { const p = posOf(b.where); return { ...b, index: i, at: p ? { x: p.x, z: p.z } : null }; }) };
}

// ---------- reading a schedule ----------
// Campus time is counted from the first midnight; every day repeats the same timetable.
export const dayOf = (seconds) => Math.floor(seconds / DAY);
export const timeOfDay = (seconds) => ((seconds % DAY) + DAY) % DAY;
// The block that covers a moment (blocks cover each day from end to end, gaps included:
// a gap belongs to the block before it, which is when the student is on the way)
export function blockAt(schedule, seconds) {
  const t = timeOfDay(seconds), blocks = schedule.blocks;
  for (let i = blocks.length - 1; i >= 0; i--) if (blocks[i].start <= t) return blocks[i];
  return blocks[0];
}
// The block after this one (the morning's home block after the night's)
export const blockAfter = (schedule, block) => schedule.blocks[(block.index + 1) % schedule.blocks.length];
// The absolute campus time a block of the day containing `seconds` starts or ends
export const absolute = (seconds, offset) => dayOf(seconds) * DAY + offset;
// A plain description of one block, for the console and checks
export const describe = (b) => `${clock(b.start)}-${clock(b.end)} ${b.kind} ${b.activity} at ${b.where.type === 'seats' ? `${b.where.group} seats` : b.where.id}`;
export const clock = (s) => { const m = Math.round(s / 60), h = Math.floor(m / 60) % 24; return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
// What makes two days the same: every block's kind, times, place and activity
export const fingerprint = (schedule) => schedule.blocks.map((b) => `${b.kind}|${b.start}|${b.end}|${b.where.type}:${b.where.id ?? b.where.group}|${b.activity}`).join(';');
export { DAY, HOUR, MIN };
