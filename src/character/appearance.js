// Student appearance records: making them from a seed, checking them, and
// turning them into a look the model can build. No drawing happens here and
// nothing here knows about schedules, routes, or who a student is.
//
// A record is plain data that can be saved and loaded:
//   { schema, catalog, generator, id, seed, options: { presentation, height, ..., accessory, headwear, bag } }
// It names catalog ids only. The same record always builds the same student.
// `generator` is the version of the rules that made it (see catalog.js): a
// generator only chooses entries of its own version, so a student made by
// generator 1 is made the same today as before version 2's options existed.
// Version 1 records (schema 1, without headwear or bag) still load: they are
// read as having neither (migrateAppearance).
import { CATALOG, CATALOG_VERSION, SCHEMA_VERSION, GENERATOR_VERSION, SLOTS, find, inVersion, slotsFor } from './catalog.js';

// ---------- repeatable randomness ----------
// Each choice gets its own random number from (seed, slot name), so a choice
// never depends on how many other choices or students were made before it.
function hash(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
// The generator version is part of each roll; version 1's rolls are exactly the rolls made before version 2 existed
const chance = (seed, slot, version) => hash(`${seed}|${slot}|v${version}`) / 4294967296;
function pick(entries, roll) {
  const total = entries.reduce((sum, entry) => sum + (entry.weight ?? 1), 0);
  let at = roll * total;
  for (const entry of entries) { at -= entry.weight ?? 1; if (at < 0) return entry; }
  return entries.at(-1);
}

// ---------- what fits with what ----------
// The entries of a slot that fit the options chosen so far (version: which generator's entries; null = all)
function allowed(slot, chosen, version = null) {
  const top = find('top', chosen.top), bottom = find('bottom', chosen.bottom), shoes = find('shoes', chosen.shoes);
  let list = version === null ? CATALOG[slot] : CATALOG[slot].filter((entry) => inVersion(entry, version));
  if (slot === 'topColors' && top) list = list.filter((c) => top.colors.includes(c.group));
  if (slot === 'bottomColors' && bottom) {
    list = list.filter((c) => bottom.colors.includes(c.group));
    // Not the same color family top and bottom (all-black and gray-on-gray excepted: people do wear those)
    const topFamily = find('topColors', chosen.topColors)?.family;
    const varied = list.filter((c) => c.family !== topFamily || ['black', 'gray'].includes(c.family));
    if (varied.length) list = varied;
  }
  if (slot === 'shoeColors' && shoes) list = list.filter((c) => (shoes.colors ?? ['canvas']).includes(c.group));
  if (slot === 'backpackColors' && chosen.backpack === 'none') return [];
  // Anything that cannot be worn with what is already chosen is left out
  return list.filter((entry) => !clash(entry, chosen));
}
const clash = (entry, chosen) => Object.entries(entry.notWith ?? {}).find(([slot, ids]) => ids.includes(chosen[slot]));

// ---------- making a record ----------
// seed: any number or text. overrides: { slot: id } to fix particular choices.
// version: the generator to use (default the newest). The same seed, version and
// overrides always give the same record, whatever else the catalog has gained.
export function generateAppearance(seed, overrides = {}, { version = GENERATOR_VERSION } = {}) {
  const unknown = Object.keys(overrides).filter((slot) => !SLOTS.includes(slot));
  if (unknown.length) throw new Error(`Unknown appearance option${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}`);
  const options = {};
  for (const slot of slotsFor(version)) {
    if (overrides[slot] !== undefined) { options[slot] = overrides[slot]; continue; }
    const choices = allowed(slot, { ...options, ...overrides }, version);
    options[slot] = choices.length ? pick(choices, chance(seed, slot, version)).id : null;
  }
  // Slots this generator does not fill are empty (a version 1 student has no headwear or bag)
  for (const slot of SLOTS) if (!(slot in options)) options[slot] = overrides[slot] ?? 'none';
  const record = { schema: SCHEMA_VERSION, catalog: CATALOG_VERSION, generator: version, id: `student-${seed}`, seed, options };
  const problems = validateAppearance(record);
  if (problems.length) throw new Error(`These choices do not go together: ${problems.join('; ')}`);
  return record;
}

// A group of students from one seed. Each student's own seed is derived from
// the group seed and its number, so student 7 is the same whether 8 or 80 are made.
export const generateGroup = (seed, count, options) => Array.from({ length: count }, (_, i) => generateAppearance(`${seed}-${i + 1}`, {}, options));

// A saved record of an older layout, brought up to date without changing the
// student: schema 1 had no headwear or bag, so it has none of either.
export function migrateAppearance(record) {
  if (!record || typeof record !== 'object' || !record.options || record.schema !== 1) return record;
  return { ...record, schema: SCHEMA_VERSION, generator: record.generator ?? 1, options: { ...record.options, headwear: 'none', bag: 'none' } };
}

// ---------- checking a record ----------
// Returns a list of problems in plain words (empty = valid)
// (a schema 1 record is checked as it migrates)
export function validateAppearance(input) {
  const problems = [];
  if (!input || typeof input !== 'object' || !input.options) return ['not an appearance record'];
  const record = migrateAppearance(input);
  if (record.schema !== SCHEMA_VERSION) problems.push(`record layout ${record.schema} is not a supported layout (1 or ${SCHEMA_VERSION})`);
  const o = record.options;
  for (const slot of SLOTS) {
    if (slot === 'backpackColors' && o.backpack === 'none') { if (o[slot] != null) problems.push('a backpack color is set but there is no backpack'); continue; }
    if (o[slot] == null) problems.push(`${slot} is missing`);
    else if (!find(slot, o[slot])) problems.push(`${slot} "${o[slot]}" is not in the catalog`);
  }
  if (problems.length) return problems;
  const top = find('top', o.top), bottom = find('bottom', o.bottom), shoes = find('shoes', o.shoes);
  if (!top.colors.includes(find('topColors', o.topColors).group)) problems.push(`top "${o.top}" cannot use colors "${o.topColors}"`);
  if (!bottom.colors.includes(find('bottomColors', o.bottomColors).group)) problems.push(`bottom "${o.bottom}" cannot use colors "${o.bottomColors}"`);
  if (!(shoes.colors ?? ['canvas']).includes(find('shoeColors', o.shoeColors).group)) problems.push(`shoes "${o.shoes}" cannot use colors "${o.shoeColors}"`);
  for (const slot of SLOTS) {
    const entry = find(slot, o[slot]), bad = entry && clash(entry, o);
    if (bad) problems.push(`${slot} "${o[slot]}" cannot be worn with ${bad[0]} "${o[bad[0]]}"`);
  }
  return problems;
}

// ---------- from a record to something buildable ----------
// Returns { look, issues }. `look` goes to createCharacter(look).
// A saved record may name options that no longer exist (an older or newer
// catalog). By default each such slot falls back to the catalog's first
// entry for it and the substitution is listed in `issues`; with
// { strict: true } any problem throws instead.
export function resolveAppearance(input, { strict = false } = {}) {
  const issues = validateAppearance(input);
  if (issues.length && (strict || !input?.options)) throw new Error(`Invalid appearance record: ${issues.join('; ')}`);
  const record = migrateAppearance(input);
  const o = { ...record.options };
  for (const slot of SLOTS) {
    if (slot === 'backpackColors' && (o.backpack === 'none' || !find('backpack', o.backpack))) continue;
    if (!find(slot, o[slot])) o[slot] = CATALOG[slot][0].id;
  }
  // After substitutions the set must still fit together; fix colors that no longer fit
  for (const [slot, colors] of [['top', 'topColors'], ['bottom', 'bottomColors'], ['shoes', 'shoeColors']]) {
    const fits = allowed(colors, o);
    if (!fits.some((c) => c.id === o[colors])) o[colors] = fits[0].id;
  }
  if (clash(find('accessory', o.accessory), o)) o.accessory = 'none';
  if (clash(find('headwear', o.headwear), o)) o.headwear = 'none';
  if (clash(find('bag', o.bag), o)) o.bag = 'none';
  if (clash(find('shoes', o.shoes), o)) o.shoes = CATALOG.shoes[0].id;

  const get = (slot) => find(slot, o[slot]);
  const top = get('top'), topColors = get('topColors'), shoeColors = get('shoeColors'), accessory = get('accessory'), pack = get('backpack');
  const headwear = get('headwear'), bag = get('bag');
  const look = {
    skin: get('skin').color,
    hair: get('hairColor').color,
    hairstyle: get('hairstyle').recipe,
    topShape: top.recipe,
    top: topColors.main,
    topSecond: topColors.second ?? null,
    topTrim: topColors.trim ?? null,
    topStripe: topColors.stripe ?? null,
    lettering: top.logo && topColors.lettering ? topColors.lettering : null,
    bottomShape: get('bottom').recipe,
    pants: get('bottomColors').main,
    shoeShape: get('shoes').recipe,
    shoes: shoeColors.upper, soles: shoeColors.sole, shoeAccent: shoeColors.accent,
    backpack: pack.recipe ? find('backpackColors', o.backpackColors)?.color ?? CATALOG.backpackColors[0].color : null,
    backpackShape: pack.recipe ?? 'classic',
    accessory: accessory.recipe ?? null,
    accessoryColor: accessory.color ?? '#2B2B2E',
    headwear: headwear.recipe ?? null,
    headwearColor: headwear.color ?? null,
    bag: bag.recipe ?? null,
    bagColor: bag.color ?? null,
    scale: get('height').scale,
    build: get('build').width,
    shoulders: get('presentation').shoulders,
    hips: get('presentation').hips,
  };
  return { look, issues };
}

// Saving and loading: a record is already plain data
export const exportAppearance = (record) => JSON.stringify(record);
export function importAppearance(text) {
  const record = migrateAppearance(typeof text === 'string' ? JSON.parse(text) : text);
  const problems = validateAppearance(record);
  return { record, problems };
}
