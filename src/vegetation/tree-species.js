// Which tree shape ("family") each species uses, and how big each family grows.
// Positions, species, and size classes come from the data; everything in this
// file is a visual approximation.

// Size rules per family.
//   openEndedFt: assumed range for USC's open-ended "60+" height class
//   minFt:       floor for the lowest class ("01-15"), so nothing is 1 ft tall
//   defaultFt:   used when a tree has no recorded height (OSM-only trees)
//   crown:       crown width as a share of height [min, max]
//   maxCrown:    cap on crown width, meters
//   forms:       shared shapes to choose from (see tree-forms.js)
export const FAMILIES = {
  fanPalm: { label: 'Tall fan palm', forms: ['fanPalm'], openEndedFt: [60, 95], minFt: 12, defaultFt: [45, 75], crownRadius: [1.6, 2.2], trunk: [0.35, 0.6], color: '#6C8F45' },
  featherPalm: { label: 'Feather / date palm', forms: ['featherPalm'], openEndedFt: [60, 75], minFt: 10, defaultFt: [25, 45], crownRadius: [2.6, 3.6], trunk: [0.3, 0.9], color: '#587F3C' },
  broadSpreading: { label: 'Spreading broadleaf', forms: ['spreadingA', 'spreadingB'], openEndedFt: [60, 80], minFt: 8, defaultFt: [25, 45], crown: [0.85, 1.15], maxCrown: 22, color: '#55833E' },
  broadUpright: { label: 'Upright / oval broadleaf', forms: ['uprightA', 'uprightB'], openEndedFt: [60, 80], minFt: 8, defaultFt: [25, 45], crown: [0.5, 0.68], maxCrown: 15, color: '#4C7A3A' },
  gum: { label: 'Gum / eucalyptus', forms: ['gum'], openEndedFt: [60, 90], minFt: 10, defaultFt: [40, 70], crown: [0.42, 0.6], maxCrown: 16, color: '#6E8E68' },
  pine: { label: 'Pine', forms: ['pine'], openEndedFt: [60, 90], minFt: 8, defaultFt: [40, 70], crown: [0.38, 0.52], maxCrown: 13, color: '#44704A' },
  conical: { label: 'Cedar / redwood (conical conifer)', forms: ['conical'], openEndedFt: [60, 85], minFt: 8, defaultFt: [40, 70], crown: [0.36, 0.48], maxCrown: 12, color: '#3F6B50' },
  cypress: { label: 'Narrow cypress-like', forms: ['cypress'], openEndedFt: [60, 70], minFt: 8, defaultFt: [20, 40], crown: [0.14, 0.2], maxCrown: 3.2, color: '#33583A' },
  ornamental: { label: 'Small ornamental', forms: ['ornamentalA', 'ornamentalB'], openEndedFt: [60, 65], minFt: 6, defaultFt: [10, 20], crown: [0.8, 1.05], maxCrown: 9, color: '#5E8C45' },
  rosette: { label: 'Shrub-like / succulent', forms: ['rosette'], openEndedFt: [60, 60], minFt: 3, defaultFt: [4, 8], crown: [0.9, 1.3], maxCrown: 4, maxHeight: 5, color: '#6A8F5C' },
};

// Used when neither the scientific nor the common name is recognized
export const FALLBACK_FAMILY = 'broadUpright';

// Scientific name -> family, by genus (first word, lower case)
const GENUS = {
  // palms
  washingtonia: 'fanPalm',
  phoenix: 'featherPalm', syagrus: 'featherPalm', archontophoenix: 'featherPalm', howea: 'featherPalm',
  // broad, spreading crowns
  jacaranda: 'broadSpreading', platanus: 'broadSpreading', cinnamomum: 'broadSpreading', ficus: 'broadSpreading',
  quercus: 'broadSpreading', olea: 'broadSpreading', schinus: 'broadSpreading', tipuana: 'broadSpreading',
  erythrina: 'broadSpreading', ulmus: 'broadSpreading', albizia: 'broadSpreading', ceiba: 'broadSpreading',
  koelreuteria: 'broadSpreading', cassia: 'broadSpreading', morus: 'broadSpreading', zelkova: 'broadSpreading',
  pistacia: 'broadSpreading', persea: 'broadSpreading', calodendrum: 'broadSpreading', spathodea: 'broadSpreading',
  metrosideros: 'broadSpreading', acacia: 'broadSpreading',
  // upright or oval crowns
  magnolia: 'broadUpright', cupaniopsis: 'broadUpright', liquidambar: 'broadUpright', lophostemon: 'broadUpright',
  pyrus: 'broadUpright', liriodendron: 'broadUpright', ginkgo: 'broadUpright', fraxinus: 'broadUpright',
  arbutus: 'broadUpright', pittosporum: 'broadUpright', laurus: 'broadUpright', tristaniopsis: 'broadUpright',
  triadica: 'broadUpright', acer: 'broadUpright', betula: 'broadUpright', ailanthus: 'broadUpright',
  robinia: 'broadUpright', brachychiton: 'broadUpright', heptapleurum: 'broadUpright', tupidanthus: 'broadUpright',
  syzygium: 'broadUpright', eugenia: 'broadUpright', ligustrum: 'broadUpright', cocculus: 'broadUpright',
  grevillea: 'broadUpright', melaleuca: 'broadUpright', handroanthus: 'broadUpright', geijera: 'broadUpright',
  afrocarpus: 'broadUpright', podocarpus: 'broadUpright', agonis: 'broadUpright', populus: 'broadUpright',
  // gums
  corymbia: 'gum', eucalyptus: 'gum',
  // conifers
  pinus: 'pine', casuarina: 'pine',
  cedrus: 'conical', sequoia: 'conical', araucaria: 'conical',
  cupressus: 'cypress', juniperus: 'cypress', taxus: 'cypress', platycladus: 'cypress',
  // small ornamentals
  lagerstroemia: 'ornamental', cercis: 'ornamental', citrus: 'ornamental', prunus: 'ornamental',
  callistemon: 'ornamental', nerium: 'ornamental', bauhinia: 'ornamental', chitalpa: 'ornamental',
  acca: 'ornamental', chionanthus: 'ornamental', parkinsonia: 'ornamental', cercidium: 'ornamental',
  cotinus: 'ornamental', dodonaea: 'ornamental', caesalpinia: 'ornamental',
  // shrub-like and succulent
  agave: 'rosette', yucca: 'rosette', strelitzia: 'rosette', cycas: 'rosette', dracaena: 'rosette',
};

// Exceptions to the genus rule, by "genus species" (lower case)
const SPECIES = {
  'acer palmatum': 'ornamental', // Japanese maple is small
  'arbutus unedo': 'ornamental', // strawberry tree is small
  'populus nigra': 'cypress', // Lombardy poplar is a narrow column
  'melaleuca nesophila': 'ornamental',
  'prunus caroliniana': 'broadUpright', // Carolina laurel cherry grows as a tree
  'pinus pinea': 'broadSpreading', // Italian stone pine has an umbrella crown
};

// Leaf color per genus where it differs clearly from the family color
const GENUS_COLOR = {
  magnolia: '#3D6A35', // dark and glossy
  platanus: '#6C9A4B', // light, yellowish green
  olea: '#7D9070', // silvery
  eucalyptus: '#718F6E', corymbia: '#6F9166',
  cinnamomum: '#5E9144', // fresh light green
  liquidambar: '#4F8440',
  cedrus: '#4A7262', // blue-green
  quercus: '#476F38',
  ficus: '#3F6E36',
  pinus: '#44704A',
};

// Common-name fallbacks, tried in order when the scientific name isn't known
const COMMON_NAME = [
  [/fan palm/, 'fanPalm'],
  [/palm/, 'featherPalm'],
  [/cypress|juniper|arborvitae|yew/, 'cypress'],
  [/cedar|redwood|sequoia|fir|spruce/, 'conical'],
  [/pine/, 'pine'],
  [/gum|eucalypt|ironbark/, 'gum'],
  [/oak|fig|elm|sycamore|plane|jacaranda|pepper|camphor/, 'broadSpreading'],
  [/magnolia|ash|pear|maple|sweetgum|laurel|ginkgo|box/, 'broadUpright'],
  [/myrtle|redbud|citrus|orange|lemon|lime|plum|cherry|apricot|bottlebrush|oleander/, 'ornamental'],
  [/agave|yucca|aloe|bird of paradise/, 'rosette'],
];

const tidy = (text) => String(text ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// "x Chitalpa tashkentensis" and "Platanus X hispanica" are hybrids; drop the x
function scientificParts(species) {
  const words = tidy(species).split(' ').filter((word) => word !== 'x' && word !== '×');
  return { genus: words[0] ?? '', pair: words.slice(0, 2).join(' ') };
}

// Picks the family for one tree. Always gives the same answer for the same
// names. matchedBy says how sure we are: species > genus > common > fallback.
export function classify(species, commonName, leafType) {
  const { genus, pair } = scientificParts(species);
  const withColor = (family, matchedBy) => ({
    family,
    matchedBy,
    genus,
    color: SEASON_BLOOM_KEYS.has(genus) ? null : GENUS_COLOR[genus] ?? FAMILIES[family].color,
    bloom: SEASON_BLOOM_KEYS.has(genus) ? genus : null,
  });
  if (SPECIES[pair]) return withColor(SPECIES[pair], 'species');
  if (GENUS[genus]) return withColor(GENUS[genus], 'genus');
  const common = tidy(commonName);
  for (const [pattern, family] of COMMON_NAME) if (pattern.test(common)) return withColor(family, 'common');
  if (tidy(leafType) === 'needleleaved') return withColor('pine', 'common'); // OSM leaf_type tag
  return withColor(FALLBACK_FAMILY, 'fallback');
}

// Genera that get a bloom color this season (filled in by tree-data.js from config)
const SEASON_BLOOM_KEYS = new Set();
export function setBloomGenera(genera) {
  SEASON_BLOOM_KEYS.clear();
  for (const genus of genera) SEASON_BLOOM_KEYS.add(genus);
}
