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
export const CATALOG_VERSION = 1;
export const SCHEMA_VERSION = 1; // the layout of a student's appearance record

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
  ],
  bottom: [
    { id: 'jeans', recipe: 'jeans', weight: 4, colors: ['denim', 'dark'] },
    { id: 'trousers', recipe: 'trousers', weight: 2.5, colors: ['chino', 'dark'] },
    { id: 'shorts', recipe: 'shorts', weight: 2, colors: ['chino', 'athletic'] },
    { id: 'joggers', recipe: 'joggers', weight: 2, colors: ['athletic', 'dark'] },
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
  ],
  shoes: [
    { id: 'sneaker', recipe: 'sneaker', weight: 4 },
    { id: 'high-top', recipe: 'high-top', weight: 2 },
    { id: 'slip-on', recipe: 'slip-on', weight: 2 },
    { id: 'boot', recipe: 'boot', weight: 1.5, colors: ['leather'], notWith: { bottom: ['shorts'] } },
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
    // A cap does not fit over big curls or a bun
    { id: 'cap-cardinal', recipe: 'cap', weight: 0.7, color: CARDINAL, notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] } },
    { id: 'cap-black', recipe: 'cap', weight: 0.7, color: BLACK, notWith: { hairstyle: ['curly-volume', 'top-bun', 'medium-wavy'] } },
    // Headphones sit where a hood or a long ponytail would be
    { id: 'headphones', recipe: 'headphones', weight: 1, color: '#2B2B2E', notWith: { top: ['hoodie', 'vest-layer'] } },
  ],
};

// The order a record's options are listed and chosen in
export const SLOTS = ['presentation', 'height', 'build', 'skin', 'hairColor', 'hairstyle', 'top', 'topColors', 'bottom', 'bottomColors', 'shoes', 'shoeColors', 'backpack', 'backpackColors', 'accessory'];
export const find = (slot, id) => CATALOG[slot]?.find((entry) => entry.id === id);
