// The appearance catalog: every option a student's look can be made from.
// Plain data with stable ids. A student's record (appearance.js) only names
// ids from here, so records stay small and can be saved and reloaded.
//   * `recipe` names the shape recipe an entry uses (recipes-*.js).
//   * `weight` is how common an option is when students are generated.
//   * Compatibility: `colors` lists which color sets an item can take;
//     `notWith` lists options that cannot be combined with it.
// Presentation changes only body proportions. It never decides skin tone,
// hair, clothes, colors, or accessories, and says nothing about identity.
// Changing or removing an id is a breaking change: raise CATALOG_VERSION.
//
// Versions (Phase 17). Records remember which generator made them, and the
// generator only ever chooses from the entries of its own version:
//   `since: 2`  an entry added in catalog version 2 (never chosen by generator 1)
//   `until: 1`  an entry generator 2 no longer chooses (it stays valid in saved records)
// So adding options never changes a student made before them: the original
// forty students (generator 1) keep exactly their outfits, and students 41 and
// up (generator 2) can wear everything. Slots added in version 2 (headwear, bag)
// are 'none' for older records.
export const CATALOG_VERSION = 2;
export const SCHEMA_VERSION = 2; // the layout of a student's appearance record (1 had no headwear or bag)
export const GENERATOR_VERSION = 2; // the newest generator; generateAppearance(seed, overrides, { version: 1 }) gives the old one

const CARDINAL = '#990000', GOLD = '#FFCC00', WHITE = '#F2F0EA', BLACK = '#1E1E21', GRAY = '#A7AAB0';

export const CATALOG = {
  // Body proportions only (multipliers on shoulder and hip width)
  presentation: [
    { id: 'masculine', weight: 4, shoulders: 1.05, hips: 0.97 },
    { id: 'feminine', weight: 4, shoulders: 0.93, hips: 1.06 },
    { id: 'androgynous', weight: 2, shoulders: 0.99, hips: 1.0 },
  ],
  // Height: the whole figure scaled (1 = 1.75 m). Movement and collision use one common size for everyone.
  height: [
    { id: 'shorter', weight: 1, scale: 0.92 },
    { id: 'short', weight: 3, scale: 0.96 },
    { id: 'medium', weight: 4, scale: 1.0 },
    { id: 'tall', weight: 3, scale: 1.04 },
    { id: 'taller', weight: 1, scale: 1.08 },
  ],
  build: [
    { id: 'slim', weight: 3, width: 0.93 },
    { id: 'average', weight: 5, width: 1.0 },
    { id: 'broad', weight: 2, width: 1.08 },
  ],
  skin: [
    { id: 'skin-1', weight: 2, color: '#F3D3BC' },
    { id: 'skin-2', weight: 3, color: '#E8BE9A' },
    { id: 'skin-3', weight: 3, color: '#D9A77F' },
    { id: 'skin-4', weight: 3, color: '#C9976B' },
    { id: 'skin-5', weight: 3, color: '#B07F56' },
    { id: 'skin-6', weight: 3, color: '#8F6040' },
    { id: 'skin-7', weight: 2, color: '#6F4730' },
    { id: 'skin-8', weight: 2, color: '#4E3224' },
  ],
  hairColor: [
    { id: 'black', weight: 5, color: '#1B1719' },
    { id: 'soft-black', weight: 3, color: '#2B2422' },
    { id: 'dark-brown', weight: 4, color: '#3F2A1E' },
    { id: 'brown', weight: 3, color: '#5C3D27' },
    { id: 'light-brown', weight: 2, color: '#7D5A3A' },
    { id: 'auburn', weight: 1, color: '#7A3B22' },
    { id: 'dark-blonde', weight: 1.5, color: '#A07F4F' },
    { id: 'blonde', weight: 1.5, color: '#CDAA6B' },
    { id: 'gray', weight: 0.5, color: '#9A9794' },
  ],
  hairstyle: [
    { id: 'short-swept', recipe: 'short-swept', weight: 3, length: 'short', texture: 'straight' },
    { id: 'buzz', recipe: 'buzz', weight: 2, length: 'short', texture: 'straight' },
    { id: 'short-curly', recipe: 'short-curly', weight: 2.5, length: 'short', texture: 'curly' },
    { id: 'curly-volume', recipe: 'curly-volume', weight: 2, length: 'medium', texture: 'curly' },
    { id: 'medium-wavy', recipe: 'medium-wavy', weight: 2.5, length: 'medium', texture: 'wavy' },
    { id: 'long-straight', recipe: 'long-straight', weight: 3, length: 'long', texture: 'straight' },
    { id: 'ponytail', recipe: 'ponytail', weight: 2.5, length: 'long', texture: 'straight' },
    { id: 'top-bun', recipe: 'top-bun', weight: 1.5, length: 'long', texture: 'straight' },
  ],
  // Upper body. `colors` = which groups of color sets fit; `logo` = can carry "USC".
  top: [
    { id: 'hoodie', recipe: 'hoodie', weight: 3, colors: ['merch', 'plain'], logo: true },
    { id: 'crewneck', recipe: 'crewneck', weight: 3, colors: ['merch', 'plain'], logo: true },
    { id: 'tee', recipe: 'tee', weight: 3, colors: ['merch', 'plain'], logo: true },
    { id: 'jacket', recipe: 'jacket', weight: 2, colors: ['layered'], logo: false },
    { id: 'vest-layer', recipe: 'vest-layer', weight: 1.5, colors: ['layered'], logo: false },
    // Catalog version 2
    { id: 'polo', recipe: 'polo', weight: 2, colors: ['polo', 'plain'], logo: false, since: 2 },
    { id: 'long-sleeve-tee', recipe: 'long-sleeve-tee', weight: 2, colors: ['merch', 'plain'], logo: true, since: 2 },
    { id: 'oversized-tee', recipe: 'oversized-tee', weight: 2, colors: ['merch', 'plain'], logo: true, since: 2 },
    { id: 'quarter-zip', recipe: 'quarter-zip', weight: 1.6, colors: ['plain', 'polo'], logo: false, since: 2 },
    { id: 'overshirt', recipe: 'overshirt', weight: 1.6, colors: ['overshirt'], logo: false, since: 2 },
    { id: 'varsity', recipe: 'varsity', weight: 1.2, colors: ['varsity'], logo: false, since: 2 },
  ],
  // Color sets for tops. `family` is used to keep outfits from being one color head to toe.
  topColors: [
    // USC merchandise: lettering always contrasts with the garment
    { id: 'usc-cardinal', group: 'merch', weight: 3, family: 'red', main: CARDINAL, lettering: GOLD },
    { id: 'usc-gold', group: 'merch', weight: 1.5, family: 'gold', main: GOLD, lettering: CARDINAL },
    { id: 'usc-white', group: 'merch', weight: 2, family: 'white', main: WHITE, lettering: CARDINAL },
    { id: 'usc-black', group: 'merch', weight: 2, family: 'black', main: BLACK, lettering: GOLD },
    { id: 'usc-gray', group: 'merch', weight: 2, family: 'gray', main: GRAY, lettering: CARDINAL },
    // Ordinary clothes, no lettering
    { id: 'navy', group: 'plain', weight: 2, family: 'blue', main: '#27364F' },
    { id: 'forest', group: 'plain', weight: 1.5, family: 'green', main: '#35513F' },
    { id: 'heather', group: 'plain', weight: 2, family: 'gray', main: '#A9ABB0' },
    { id: 'cream', group: 'plain', weight: 2, family: 'white', main: '#EAE2CF' },
    { id: 'sky', group: 'plain', weight: 1.5, family: 'blue', main: '#8FB3D4' },
    { id: 'sage', group: 'plain', weight: 1.5, family: 'green', main: '#9DAE8E' },
    { id: 'rust', group: 'plain', weight: 1.2, family: 'orange', main: '#B5603A' },
    { id: 'charcoal', group: 'plain', weight: 2, family: 'black', main: '#3A3C42' },
    { id: 'lilac', group: 'plain', weight: 1, family: 'purple', main: '#A898C7' },
    // Two-color sets for the jacket (jacket over shirt) and the vest (vest over sleeves)
    { id: 'olive-over-cream', group: 'layered', weight: 2, family: 'green', main: '#5E6443', second: '#EAE2CF' },
    { id: 'denim-over-white', group: 'layered', weight: 2, family: 'blue', main: '#5F7FA6', second: WHITE },
    { id: 'black-over-gray', group: 'layered', weight: 2, family: 'black', main: '#232327', second: '#B9BBC0' },
    { id: 'tan-over-navy', group: 'layered', weight: 1.5, family: 'tan', main: '#B89A6E', second: '#27364F' },
    { id: 'cardinal-over-gray', group: 'layered', weight: 1.5, family: 'red', main: '#8C1414', second: '#C9CBCF' },
    { id: 'navy-over-sky', group: 'layered', weight: 1.5, family: 'blue', main: '#27364F', second: '#A9C4DD' },
    // Catalog version 2: new palettes (USC colors and ordinary campus clothes)
    { id: 'polo-white', group: 'polo', weight: 2, family: 'white', main: '#F3F1EC', since: 2 },
    { id: 'polo-cardinal', group: 'polo', weight: 1.5, family: 'red', main: CARDINAL, since: 2 },
    { id: 'polo-navy', group: 'polo', weight: 1.5, family: 'blue', main: '#22304A', since: 2 },
    { id: 'polo-gold', group: 'polo', weight: 0.8, family: 'gold', main: '#E8B923', since: 2 },
    { id: 'mustard', group: 'plain', weight: 1, family: 'gold', main: '#C99A2E', since: 2 },
    { id: 'dusty-rose', group: 'plain', weight: 1, family: 'pink', main: '#C99A9A', since: 2 },
    { id: 'flannel-red', group: 'overshirt', weight: 2, family: 'red', main: '#9B2C2C', second: '#F1EEE6', stripe: '#3A1C1C', since: 2 },
    { id: 'flannel-green', group: 'overshirt', weight: 1.5, family: 'green', main: '#3F5A45', second: '#2A2A2E', stripe: '#1F2D24', since: 2 },
    { id: 'chambray', group: 'overshirt', weight: 1.5, family: 'blue', main: '#7C95B5', second: '#F1EEE6', stripe: '#5E7695', since: 2 },
    { id: 'corduroy-tan', group: 'overshirt', weight: 1.2, family: 'tan', main: '#A9875B', second: '#2B2B30', stripe: '#8B6D47', since: 2 },
    { id: 'varsity-cardinal', group: 'varsity', weight: 2, family: 'red', main: CARDINAL, second: '#EFE6D2', trim: GOLD, since: 2 },
    { id: 'varsity-black', group: 'varsity', weight: 1.2, family: 'black', main: '#1E1E21', second: GOLD, trim: GOLD, since: 2 },
    { id: 'varsity-navy', group: 'varsity', weight: 1, family: 'blue', main: '#22304A', second: '#EFE6D2', trim: '#EFE6D2', since: 2 },
  ],
  bottom: [
    { id: 'jeans', recipe: 'jeans', weight: 4, colors: ['denim', 'dark'] },
    { id: 'trousers', recipe: 'trousers', weight: 2.5, colors: ['chino', 'dark'] },
    { id: 'shorts', recipe: 'shorts', weight: 2, colors: ['chino', 'athletic'] },
    { id: 'joggers', recipe: 'joggers', weight: 2, colors: ['athletic', 'dark'] },
    // Catalog version 2
    { id: 'cargo', recipe: 'cargo', weight: 2, colors: ['cargo', 'dark'], since: 2 },
    { id: 'athletic-shorts', recipe: 'athletic-shorts', weight: 1.6, colors: ['athletic'], since: 2 },
    { id: 'pleated-skirt', recipe: 'pleated-skirt', weight: 1.4, colors: ['skirt'], since: 2 },
    { id: 'wide-leg', recipe: 'wide-leg', weight: 1.4, colors: ['denim', 'chino', 'dark'], since: 2 },
  ],
  bottomColors: [
    { id: 'denim-mid', group: 'denim', weight: 3, family: 'denim', main: '#2F4A7C' },
    { id: 'denim-light', group: 'denim', weight: 2, family: 'denim', main: '#6F8FB8' },
    { id: 'denim-dark', group: 'denim', weight: 2, family: 'denim', main: '#1F2D48' },
    { id: 'black', group: 'dark', weight: 2, family: 'black', main: '#232327' },
    { id: 'charcoal', group: 'dark', weight: 1.5, family: 'gray', main: '#474A51' },
    { id: 'khaki', group: 'chino', weight: 3, family: 'tan', main: '#B9A27A' },
    { id: 'olive', group: 'chino', weight: 1.5, family: 'green', main: '#5E6443' },
    { id: 'stone', group: 'chino', weight: 1.5, family: 'white', main: '#CFC8B8' },
    { id: 'navy', group: 'chino', weight: 1.5, family: 'blue', main: '#27364F' },
    { id: 'athletic-gray', group: 'athletic', weight: 3, family: 'gray', main: '#8E9197' },
    { id: 'athletic-black', group: 'athletic', weight: 2, family: 'black', main: '#232327' },
    { id: 'athletic-cardinal', group: 'athletic', weight: 1, family: 'red', main: '#8C1414' },
    // Catalog version 2
    { id: 'cargo-olive', group: 'cargo', weight: 2, family: 'green', main: '#59603F', since: 2 },
    { id: 'cargo-sand', group: 'cargo', weight: 2, family: 'tan', main: '#BCA67F', since: 2 },
    { id: 'cargo-slate', group: 'cargo', weight: 1.2, family: 'gray', main: '#5B6067', since: 2 },
    { id: 'athletic-navy', group: 'athletic', weight: 1, family: 'blue', main: '#24314B', since: 2 },
    { id: 'skirt-navy', group: 'skirt', weight: 2, family: 'blue', main: '#26324D', since: 2 },
    { id: 'skirt-black', group: 'skirt', weight: 2, family: 'black', main: '#202024', since: 2 },
    { id: 'skirt-cardinal', group: 'skirt', weight: 1.2, family: 'red', main: '#8C1414', since: 2 },
    { id: 'skirt-camel', group: 'skirt', weight: 1.2, family: 'tan', main: '#B08A5B', since: 2 },
    { id: 'skirt-gray', group: 'skirt', weight: 1.2, family: 'gray', main: '#8A8C91', since: 2 },
  ],
  shoes: [
    { id: 'sneaker', recipe: 'sneaker', weight: 4 },
    { id: 'high-top', recipe: 'high-top', weight: 2 },
    { id: 'slip-on', recipe: 'slip-on', weight: 2 },
    { id: 'boot', recipe: 'boot', weight: 1.5, colors: ['leather'], notWith: { bottom: ['shorts', 'athletic-shorts'] } },
    // Catalog version 2
    { id: 'runner', recipe: 'runner', weight: 2.5, colors: ['sport'], since: 2 },
    { id: 'chunky', recipe: 'chunky', weight: 1.5, colors: ['canvas', 'sport'], since: 2 },
    { id: 'slides', recipe: 'slides', weight: 1, colors: ['slide'], notWith: { bottom: ['jeans', 'trousers', 'cargo', 'wide-leg'] }, since: 2 },
  ],
  // accent null = picks up the top's color (the original player sneaker does this)
  shoeColors: [
    { id: 'white', group: 'canvas', weight: 4, upper: '#F1EEE8', sole: '#B9B2A4', accent: null },
    { id: 'black-white', group: 'canvas', weight: 3, upper: '#232327', sole: '#ECE8DF', accent: '#ECE8DF' },
    { id: 'gray', group: 'canvas', weight: 2, upper: '#9A9CA1', sole: '#ECE8DF', accent: '#4A4C52' },
    { id: 'cardinal', group: 'canvas', weight: 1.5, upper: '#8C1414', sole: '#ECE8DF', accent: GOLD },
    { id: 'navy', group: 'canvas', weight: 1.5, upper: '#27364F', sole: '#ECE8DF', accent: '#ECE8DF' },
    { id: 'brown-leather', group: 'leather', weight: 2, upper: '#6A4A32', sole: '#2A2320', accent: '#3A2A1E' },
    { id: 'black-leather', group: 'leather', weight: 2, upper: '#26262A', sole: '#151517', accent: '#151517' },
    // Catalog version 2: running and sport colors, and slides (strap, sole, sock)
    { id: 'sport-gray', group: 'sport', weight: 2, upper: '#B8BCC2', sole: '#F4F2EE', accent: '#E0592A', since: 2 },
    { id: 'sport-black', group: 'sport', weight: 2, upper: '#26272B', sole: '#F4F2EE', accent: '#6FB7E8', since: 2 },
    { id: 'sport-white', group: 'sport', weight: 2, upper: '#F4F2EE', sole: '#D9D4CA', accent: CARDINAL, since: 2 },
    { id: 'sport-navy', group: 'sport', weight: 1.2, upper: '#2B3A57', sole: '#F4F2EE', accent: GOLD, since: 2 },
    { id: 'slide-black', group: 'slide', weight: 2, upper: '#202024', sole: '#2E2E33', accent: '#F1EEE8', since: 2 },
    { id: 'slide-cardinal', group: 'slide', weight: 1, upper: CARDINAL, sole: '#2E2E33', accent: '#F1EEE8', since: 2 },
  ],
  backpack: [
    { id: 'none', weight: 3 },
    { id: 'classic', recipe: 'classic', weight: 5 },
    { id: 'slim', recipe: 'slim', weight: 2 },
  ],
  backpackColors: [
    { id: 'charcoal', weight: 3, family: 'gray', color: '#3A3D45' },
    { id: 'black', weight: 3, family: 'black', color: '#202024' },
    { id: 'navy', weight: 2, family: 'blue', color: '#2B3A57' },
    { id: 'cardinal', weight: 1.5, family: 'red', color: '#8C1414' },
    { id: 'olive', weight: 1.5, family: 'green', color: '#5A6142' },
    { id: 'tan', weight: 1.5, family: 'tan', color: '#B49468' },
  ],
  accessory: [
    { id: 'none', weight: 7 },
    { id: 'glasses', recipe: 'glasses', weight: 2, color: '#2B2B2E' },
    // A cap does not fit over big curls or a bun. From version 2 caps are headwear (below), so a cap can go with glasses or headphones
    { id: 'cap-cardinal', recipe: 'cap', weight: 0.7, color: CARDINAL, notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] }, until: 1 },
    { id: 'cap-black', recipe: 'cap', weight: 0.7, color: BLACK, notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] }, until: 1 },
    // Headphones sit where a hood, a stand-up collar or a jacket's ribbed collar would be
    { id: 'headphones', recipe: 'headphones', weight: 1, color: '#2B2B2E', notWith: { top: ['hoodie', 'vest-layer', 'quarter-zip', 'varsity'] } },
  ],
  // Catalog version 2: something on the head, worn with any accessory above.
  // Hats sit over the hair's close layer; hair on top of the head is left out under them.
  headwear: [
    { id: 'none', weight: 8, since: 2 },
    { id: 'cap-cardinal', recipe: 'cap', weight: 0.9, color: CARDINAL, notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] }, since: 2 },
    { id: 'cap-black', recipe: 'cap', weight: 0.8, color: BLACK, notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] }, since: 2 },
    { id: 'cap-gold', recipe: 'cap', weight: 0.4, color: '#E8B923', notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] }, since: 2 },
    { id: 'beanie-cardinal', recipe: 'beanie', weight: 0.6, color: '#8C1414', notWith: { hairstyle: ['curly-volume', 'top-bun'] }, since: 2 },
    { id: 'beanie-charcoal', recipe: 'beanie', weight: 0.6, color: '#3A3C42', notWith: { hairstyle: ['curly-volume', 'top-bun'] }, since: 2 },
    { id: 'beanie-cream', recipe: 'beanie', weight: 0.5, color: '#E6DDC8', notWith: { hairstyle: ['curly-volume', 'top-bun'] }, since: 2 },
    { id: 'bucket-khaki', recipe: 'bucket-hat', weight: 0.5, color: '#B9A27A', notWith: { hairstyle: ['curly-volume', 'top-bun'] }, since: 2 },
    { id: 'bucket-black', recipe: 'bucket-hat', weight: 0.4, color: '#26262A', notWith: { hairstyle: ['curly-volume', 'top-bun'] }, since: 2 },
  ],
  // Catalog version 2: a bag worn across the body. Not with a backpack (the straps would cross)
  bag: [
    { id: 'none', weight: 3, since: 2 },
    { id: 'crossbody-black', recipe: 'crossbody', weight: 1.2, color: '#222226', notWith: { backpack: ['classic', 'slim'] }, since: 2 },
    { id: 'crossbody-tan', recipe: 'crossbody', weight: 1, color: '#A9845A', notWith: { backpack: ['classic', 'slim'] }, since: 2 },
    { id: 'crossbody-cardinal', recipe: 'crossbody', weight: 0.7, color: '#8C1414', notWith: { backpack: ['classic', 'slim'] }, since: 2 },
    { id: 'crossbody-olive', recipe: 'crossbody', weight: 0.7, color: '#5A6142', notWith: { backpack: ['classic', 'slim'] }, since: 2 },
  ],
};

// The order a record's options are listed and chosen in. Version 1 records had
// only the first fifteen; the slots added later come last, so choosing them never
// changes an earlier choice.
export const SLOTS_V1 = ['presentation', 'height', 'build', 'skin', 'hairColor', 'hairstyle', 'top', 'topColors', 'bottom', 'bottomColors', 'shoes', 'shoeColors', 'backpack', 'backpackColors', 'accessory'];
export const SLOTS = [...SLOTS_V1, 'headwear', 'bag'];
export const find = (slot, id) => CATALOG[slot]?.find((entry) => entry.id === id);
// The entries a generator of this version may choose from
export const inVersion = (entry, version) => (entry.since ?? 1) <= version && (entry.until ?? Infinity) >= version;
// The slots a generator of this version fills
export const slotsFor = (version) => (version >= 2 ? SLOTS : SLOTS_V1);
// Everything added in catalog version 2, for the preview and the checks
export const ADDED_IN = (version) => Object.fromEntries(Object.entries(CATALOG).map(([slot, list]) => [slot, list.filter((e) => e.since === version && e.id !== 'none')]).filter(([, list]) => list.length));
