// Flat colors used by landmark details (glass, doors, metal, signs).
// These all share one material, so adding a color costs nothing.
import * as THREE from 'three';

const color = (hex) => new THREE.Color(hex);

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
  castStone: color('#D5CBB8'),
  granite: color('#8E8A86'),
  darkStone: color('#6E6A66'),
  white: color('#F2EEE6'),
  cardinal: color('#990000'),
  gold: color('#FFCC00'),
  shadow: color('#2A2622'), // deep recesses: open doorways, arcades
  copper: color('#6FA08E'), // green copper roofs and caps
  tile: color('#B0563A'), // clay tile as a plain color (small caps and hoods)
  brickPlain: color('#B5563C'),
  water: color('#5FA8D3'),
  steel: color('#B9BEC4'),
  black: color('#1E1E20'),
  gravel: color('#A8A090'), // flat roofs
  louver: color('#3F6B5C'), // green metal louvers and shutters
  paving: color('#D8CFC0'),
  villageTile: color('#C9B5A0'), // USC Village's pale flat roof tile
  slate: color('#77838F'), // blue-grey spire
};
