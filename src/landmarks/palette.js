// Flat colors used by landmark details (glass, doors, metal, signs).
// These all share one material, so adding a color costs nothing.
import * as THREE from 'three';

const color = (hex) => new THREE.Color(hex);

// Bricks in a color of their own, drawn with courses and mortar by the facade
// shader. Used by name like any other layer.
export const BRICKS = {
  muddBrick: '#937867', // Mudd Hall's and Harris Hall's brown brick (by eye from a sunlit photo)
  phillipsBrick: '#B36A4A', // Waite Phillips Hall's tan-orange brick
  hubbardBrick: '#B98370', // Hubbard Hall's dark red-brown brick (by eye, Look Around 2026)
  powellBrick: '#CB9F8B', // Powell Hall's muted pinkish-brown brick (by eye, Look Around 2026)
  salvatoriBrick: '#C07E68', // Salvatori Computer Science Center's salmon brick (by eye from sunlit photos)
  parksideBrick: '#B4664B', // Parkside Apartments' orange-red brick (by eye)
  lokerBrick: '#B8705A', // Loker Hydrocarbon Institute's and Stauffer Lecture Hall's red brick (by eye)
  moultonBrick: '#9E7468', // Moulton Organic Chemistry Wing's mixed red, grey and brown brick (by eye, in shade)
  hancockBrick: '#BC7C5C', // Allan Hancock Foundation's tan-orange brick (by eye)
  pardeeBrick: '#BE6A4A', // Pardee Tower's orange-red brick (by eye from sunlit photos)
  vivianBrick: '#B5614B', // Vivian Hall of Engineering's red shafts (by eye)
  hughesBrick: '#B4705C', // Hughes Electrical Engineering Center's pinkish-brown brick (by eye)
  sampleBrick: '#B07D69', // Sample Hall's and Ronald Tutor Hall's soft pinkish-brown brick mix (by eye)
  physedBrick: '#A86E58', // the Physical Education Building's mixed red-brown brick
  iraniBrick: '#A7523D', // Irani Hall's red brick
  ginsburgBrick: '#B4654F', // Ginsburg Hall's warm red brick
  heritageHallBrick: '#C38D78', // Heritage Hall's salmon brick
  scoringBrick: '#8C4A39', // the Scoring Stage's dark red-brown brick (by eye)
  lettersBrick: '#C38A68', // Grace Ford Salvatori Hall's tan-pink brick
  marksBrick: '#A9614E', // David X. Marks Tower's red-brown brick (by eye)
  andrusBrick: '#D69E88', // Andrus Gerontology Center's tan-pink brick (by eye from sunlit photos)
};

export const PALETTE = {
  glass: color('#33404F'), // window glass seen from outside in daylight
  glassLight: color('#6F8496'), // large modern glazing reflecting the sky
  frame: color('#E4D9C2'), // window bars and frames
  darkFrame: color('#3A3F45'), // metal window bars
  door: color('#5A3B26'), // wooden doors
  bronze: color('#6B5237'), // bronze statues and plaques
  bronzeGreen: color('#5E6B55'), // weathered bronze
  limestone: color('#E6DBC6'), // smooth pale stone
  travertine: color('#D9C7A6'), // warmer stone
  birnkrantPanel: color('#B7A58F'), // Birnkrant's pebbled tan-grey wall panels (by eye, between sunlit and shaded photos)
  castStone: color('#D5CBB8'),
  granite: color('#8E8A86'),
  paleGranite: color('#B8B5AE'), // light grey granite (Tommy Trojan's pedestal)
  darkStone: color('#6E6A66'),
  white: color('#F2EEE6'),
  cardinal: color('#990000'),
  gold: color('#FFCC00'),
  shadow: color('#2A2622'), // deep recesses: open doorways, arcades
  copper: color('#6FA08E'), // green copper roofs and caps
  globeCopper: color('#8F5A41'), // the globe on the Medicine Crow Center's tower (by eye)
  tile: color('#B0563A'), // clay tile as a plain color (small caps and hoods)
  ahmansonRed: color('#AE6250'), // the Ahmanson tower's red panels (by eye)
  microscopyRed: color('#BC6E4E'), // the Electron Microscopy Center's rust-red panels (by eye)
  stablerRed: color('#B86E58'), // Stabler Hall's ribbed panels (by eye, against sunlit and shaded photos)
  stablerGroove: color('#A05C49'), // and the grooves between their ribs
  verdeMarble: color('#58776F'), // Sample Hall's dark green veined marble (by eye)
  roseMarble: color('#C9A596'), // and its portal's pink columns
  brickPlain: color('#B5563C'),
  heritageBrick: color('#C38D78'), // Heritage Hall's salmon brick (Look Around, 2026)
  brownBrick: color('#9C7D69'), // flat brown for Zumberge Hall's carving (by eye)
  darkBrick: color('#885747'), // Town & Gown's dark brown brick bands (by eye, Look Around 2026)
  fisherMarble: color('#626C68'), // the dark mottled marble behind the Fisher Museum's columns (by eye, for shade)
  lawConcrete: color('#C6BFB4'), // the Law Building's warm grey exposed-aggregate concrete
  bmoConcrete: color('#9D9B95'), // BMO Stadium's grey board-formed concrete
  charcoal: color('#34363A'), // dark panels and seating
  water: color('#5FA8D3'),
  steel: color('#B9BEC4'),
  black: color('#1E1E20'),
  gravel: color('#A8A090'), // flat roofs
  louver: color('#3F6B5C'), // green metal louvers and shutters
  paving: color('#D8CFC0'),
  villageTile: color('#9C6450'), // USC Village's brownish-red roof tile (Look Around, 2026)
  fertittaTile: color('#A8937E'), // Fertitta Hall's pale tan-grey roof tile (Look Around, 2026)
  coneSteel: color('#8C9492'), // sculptures east of Iovine and Young Hall: the brushed cone
  sculptureStone: color('#66686C'), // and the tall dark stone
  colRim: color('#6B2430'), // the dark maroon rim round the top of the Coliseum's outer wall
  slate: color('#77838F'), // blue-grey spire
  slatePaving: color('#7B7F84'), // dark stone pavers (Tutor Campus Center plaza)
  hedge: color('#4C7440'), // clipped hedges
  stucco: color('#E4CFA2'), // creamy-beige plaster (School of Cinematic Arts)
  stuccoStone: color('#D6C6A4'), // honed pale limestone on its lower walls
  redStone: color('#9C5B48'), // red sandstone base course and paving bands
  plazaPale: color('#D3D2CC'), // pale grey concrete slabs (Cinematic Arts entrance plaza, Look Around 2026)
  plazaBand: color('#9D9890'), // its darker grey bands
  starPink: color('#D9A0A2'), // coral-pink terrazzo of a Walk of Fame star
  brass: color('#B8954F'), // brass inlay
  lanternGlass: color('#C8AB6E'), // amber glass of iron lanterns
  clapboard: color('#F1F0EA'), // white painted wood siding (Widney Alumni House)
  slateRoof: color('#8A8E93'), // grey shingle roof
  trackRed: color('#B4503C'), // running track
  canopyPost: color('#5F5A53'), // the dark grey-brown posts and rafters of the walk to Everybody's Kitchen (by eye)
  canopyGlass: color('#A9C2BF'), // the pale sheets over the walk to Everybody's Kitchen (aerial photograph)
  canopy: color('#E7E1D3'), // pale roof slab (Bloom Football Performance Center)
  soffit: color('#E6D6B4'), // tan panelling under that roof
  palmTrunk: color('#8B6B4A'),
  palmGreen: color('#5C8442'),
  bleacher: color('#B9BDC1'), // aluminium seating
  // West 28th Street and the Moon apartments
  moonBlue: color('#3A72CF'), // blue ribbed metal cladding (The Moon)
  moonBlueDeep: color('#2A55B0'), // its darker vertical panels
  stuccoGrey: color('#8D9094'), // mid-grey painted plaster
  stuccoPale: color('#D2CFC7'), // pale grey-beige plaster
  courtGrey: color('#C8CCCE'), // light grey courtyard walls
  moonGrey: color('#BDBCB6'), // the grey moon sculpture
  shingleDark: color('#45474C'), // charcoal asphalt shingles
  shingleBrown: color('#5C4A3E'), // brown shingles
  shingleGrey: color('#6E7278'), // mid-grey shingles
  sage: color('#A8AD95'), // grey-green plaster
  cream: color('#EEE6D3'), // cream plaster
  offWhite: color('#E8E5DE'),
  navyGrey: color('#454C5A'), // dark slate-grey paint
  cedar: color('#9C6B47'), // natural cedar boards
  tanStucco: color('#C8A98C'), // warm tan plaster
  trimGreen: color('#2E4A3B'), // dark green trim and shutters
  timberBrown: color('#4A3A30'), // dark half-timbering
  // Los Angeles Memorial Coliseum
  seatRed: color('#B9262E'), // the red seats (their backs)
  seatRedDark: color('#8C1D24'), // seat rows seen from above
  aisleGrey: color('#B7B4AC'), // concrete aisles and walkways
  colFacade: color('#D8C8A8'), // warm beige concrete outer walls
  peristyle: color('#E9DEC9'), // the peristyle's pale stone
  turf: color('#5C9A3B'), // the playing field
  clay: color('#A86E4C'), // the red-brown apron round the field
  ringBlue: color('#2F6DB5'), ringYellow: color('#F2B632'), ringBlack: color('#202022'), ringGreen: color('#2E8B57'), ringRed: color('#D6303A'), // Olympic rings
};
