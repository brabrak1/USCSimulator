// The houses along West 28th Street and the Moon apartments on 27th: each
// house's own exterior, from its photographs (sources and what each shows in
// LANDMARKS.md). The shapes and heights come from row-house-blocks.js
// (footprint and LiDAR); this file says what the walls, windows, roof,
// porch, and lettering look like. Where no photograph was found, the house
// keeps a plain treatment and no lettering (nothing is invented).
// Addresses and occupants: LA County Assessor parcels and the chapters'
// council pages (see LANDMARKS.md).
import { rowHouse } from './row-house.js';
import { buildMoonWest, buildMoonEast } from './moon.js';

const GOLD = '#C9A13B', BLACK = '#1E1E20';
const dark = { frameLayer: 'black', barLayer: 'black' };

export const ROW_HOUSE_SPECS = {
  // ---------- south side, west to east ----------
  // 938 W 28th: Phi Sigma Kappa. 1950 modernist block (renovated 2012 and 2025):
  // smooth white plaster, a cedar-boarded middle bay, flat roof with a deep
  // white edge, big red letters stacked by the corner, a glazed entrance.
  'way/426628705': {
    body: 'white', trim: 'white', baseLayer: 'darkStone', roof: 'flat', overhang: 0.9, parapet: 0.3,
    windows: { w: 1.6, h: 1.5, every: 3.6, ...dark, bars: { across: 3, up: 1 } },
    door: { w: 3.0, h: 2.8, fill: 'glassLight', bars: { across: 3, up: 2 }, ...dark, frame: 0.1 },
    panel: [{ w: 9, y0: 0.5, y1: 6.1, depth: 0.12, layer: 'cedar' }],
    canopy: [{ w: 5, depth: 2.2, y: 3.0 }],
    stacked: { letters: 'ΦΣΚ', size: 1.1, y: 6.0, at: 6.5 }, lettersColor: '#B3262B',
  },
  // 928 W 28th: Kappa Sigma (1939). From the Feb 2026 street view (stop 4):
  // cream plaster, a dark grey hipped roof with an arched dormer and a brick
  // chimney, a railed balcony across the upper front, a red timber frame over
  // the entrance, a small-paned bay window, a low brick wall and brick steps.
  // The sign on the front in that view is a banner and is not drawn.
  'way/426628698': {
    body: 'cream', trim: 'white', roof: 'hipped', roofLayer: 'shingleDark', pitch: 0.45,
    windows: { frameLayer: 'white', barLayer: 'white', bars: { across: 2, up: 3 } },
    door: { w: 1.4, h: 2.5, fill: 'door' },
    porch: [{ w: 3.6, depth: 1.8, columns: 2, column: 0.28, roof: 'flat', layer: 'cardinal', height: 2.8, deck: 0.5 }],
    balconettes: { w: 6, depth: 0.9, at: [-224] },
    dormers: { n: 1, w: 1.4, h: 1.4 },
    chimney: { x: 866, z: -222.5 },
    fence: { kind: 'wall', layer: 'brick', cap: 'brickPlain', height: 0.7, gap: 2.2 },
  },
  // 920 W 28th (occupant unconfirmed): white Colonial Revival front, four round
  // two-story columns, a small pediment over a black double door, iron Juliet
  // balconies, sliding glass doors below, a side-gabled dark shingle roof, a low
  // brick-capped wall along the street.
  'usc/DCF': {
    body: 'white', trim: 'white', roof: 'gabled', roofLayer: 'shingleDark', pitch: 0.3, ridge: 'z',
    windows: { frameLayer: 'black', barLayer: 'black', bars: { across: 2, up: 1 } },
    frontWindows: { every: 5.5, groundW: 2.2, groundH: 2.3, groundY: 0.1, groundBars: { across: 2, up: 1 } },
    door: { w: 2.2, h: 2.7, fill: 'black', bars: { across: 2, up: 3 }, barLayer: 'white', frame: 0.3 },
    porch: [{ w: 11, depth: 2.4, columns: 4, round: true, column: 0.75, roof: 'flat', deck: 0.2, height: 5.6 }],
    balconettes: { w: 1.6 },
    fence: { kind: 'wall', layer: 'brick', cap: 'castStone', height: 0.6, gap: 2.0 },
  },
  // 904 W 28th: Sigma Alpha Mu (University Park IFC; its letters are on the
  // building in the Feb 2026 street view, stop 6). A 1965 flat-roofed box in pale
  // grey plaster: dark window strips with black awnings, a dark recessed ground
  // floor behind a low iron fence, dark grey ΣΑΜ high on the front.
  'usc/AEP': {
    body: 'offWhite', trim: 'white', roof: 'flat', parapet: 0.3,
    windows: { w: 1.4, h: 1.5, ...dark, bars: { across: 2, up: 1 } },
    frontWindows: { every: 3.2, groundW: 2.6, groundH: 2.3, groundY: 0.1, groundBars: { across: 2, up: 1 } },
    door: { w: 1.8, h: 2.5, fill: 'glass', ...dark },
    canopy: [{ w: 2.4, depth: 0.8, y: 5.2, layer: 'black', at: -168 }, { w: 2.4, depth: 0.8, y: 5.2, layer: 'black', at: -164 }],
    letters: 'ΣΑΜ', lettersAt: 5.0, lettersSize: 0.8, lettersColor: '#55585C', lettersZ: 'west',
    fence: { kind: 'iron', height: 1.1, gap: 2.0 },
  },
  // 834 W 28th: Delta Delta Delta. White French Norman front (1937): dark green
  // trim, shutters and window surrounds, a steep brown roof with dormers, gold
  // letters over the door, wide steps, a black iron fence between white piers.
  'way/426628684': {
    body: 'white', trim: 'white', bandLayer: 'trimGreen', roof: 'hipped', roofLayer: 'shingleBrown', pitch: 0.95, maxRise: 4.4, wall: 6.6,
    windows: { w: 1.2, h: 1.7, frame: 0.2, frameLayer: 'trimGreen', barLayer: 'white', bars: { across: 2, up: 3 } }, shutters: 'trimGreen', shuttersFrontOnly: true,
    door: { w: 1.7, h: 2.7, fill: 'door', frame: 0.35, frameLayer: 'trimGreen' },
    porch: [{ columns: 0, w: 4.5, depth: 1.2, deck: 0.6 }],
    letters: 'ΔΔΔ', lettersAt: 3.3, lettersSize: 0.55, lettersColor: GOLD,
    dormers: { n: 4, w: 1.3, h: 1.3 },
    fence: { kind: 'iron', height: 0.9, posts: 3.2, gap: 2.4 },
  },
  // 814 W 28th: Alpha Delta Pi. Sage-green plaster, cream trim, a two-story
  // portico of square columns under a pediment lettered ΑΔΠ, a one-story porch
  // across the front with a railed balcony on top, "ALPHA DELTA PI" on its beam,
  // a dark grey hipped roof.
  'way/426628675': {
    body: 'sage', trim: 'cream', roof: 'hipped', roofLayer: 'shingleGrey', pitch: 0.45,
    windows: { frameLayer: 'cream', barLayer: 'cream', bars: { across: 2, up: 2 } },
    door: { w: 1.5, h: 2.6, fill: 'door', frameLayer: 'cream' },
    porch: [
      { w: 15, depth: 2.4, columns: 6, column: 0.32, roof: 'balcony', layer: 'cream', height: 3.0, deck: 0.3, frieze: 'ALPHA DELTA PI', railLayer: 'cream' },
      { w: 6.2, depth: 3.0, columns: 4, column: 0.55, roof: 'pediment', layer: 'cream', height: 6.0, deck: 0.3, letters: 'ΑΔΠ', lettersColor: '#3F4A3A', roofLayer: 'shingleGrey' },
    ],
  },
  // 742 W 28th: Zeta Beta Tau (rededicated 2024). White plaster, dark window
  // frames, a side-gabled charcoal roof, black ZBT letters over a recessed glass
  // entrance, thin canopies over the big windows each side, a low white wall
  // capped in brick across the front.
  'way/408307246': {
    body: 'white', trim: 'white', roof: 'gabled', roofLayer: 'shingleDark', pitch: 0.5, ridge: 'z', lowRoof: 'flat',
    windows: { ...dark, bars: { across: 2, up: 2 } },
    frontWindows: { groundW: 2.6, groundH: 1.9, groundY: 0.7, groundBars: { across: 4, up: 2 } },
    door: { w: 2.4, h: 2.7, fill: 'glassLight', bars: { across: 3, up: 2 }, ...dark, depth: 0.8 },
    letters: 'ZBT', lettersAt: 3.25, lettersSize: 1.0, lettersColor: BLACK,
    fence: { kind: 'wall', layer: 'white', cap: 'brickPlain', height: 0.6, gap: 2.6 },
    // (a black picket fence also runs along University Ave in the Oct 2025 street view; not drawn: that side has no measured line)
  },
  // 728 W 28th (occupant unconfirmed; earlier tenants' letters not drawn).
  // Dark slate-grey motel-style block: a gallery along the whole upper floor,
  // the flat roof reaching out over it on beams, white doors and windows, a
  // grey panel over the entrance.
  'way/408307258': {
    body: 'navyGrey', trim: 'white', bandLayer: 'navyGrey', cornice: 'navyGrey', roof: 'flat', wall: 6.2,
    windows: { frameLayer: 'white', barLayer: 'white', bars: { across: 2, up: 2 }, groundArch: 'segment' },
    door: { w: 1.4, h: 2.5, fill: 'black', arch: 'segment', frameLayer: 'white' },
    gallery: { y: 3.1, depth: 1.6, layer: 'navyGrey', railLayer: 'black', roofLayer: 'navyGrey' },
    panel: [{ w: 4.6, y0: 3.0, y1: 4.6, depth: 1.95, layer: 'stuccoGrey' }],
  },
  // 720 W 28th: Lambda Chi Alpha. 1963 flat-roofed box in pale plaster, ΛΧΑ in
  // dark green over a long metal canopy, sliding glass doors under it, a black
  // picket fence round the court in front.
  'usc/LCA': {
    body: 'offWhite', trim: 'white', roof: 'flat', parapet: 0.5,
    windows: { w: 2.2, h: 1.5, frameLayer: 'white', bars: { across: 3, up: 1 } },
    frontWindows: { every: 4.6, groundW: 2.6, groundH: 2.3, groundY: 0.1, groundBars: { across: 2, up: 1 } },
    door: { w: 1.8, h: 2.5, fill: 'black', bars: { across: 2, up: 2 }, barLayer: 'white' },
    canopy: [{ w: 12, depth: 1.3, y: 2.65, layer: 'steel' }],
    letters: 'ΛΧΑ', lettersAt: 3.15, lettersSize: 0.9, lettersColor: '#2F5A44',
    fence: { kind: 'iron', height: 1.3, gap: 2.0 },
  },
  // 716 W 28th: Beta Theta Pi (built 1987). Cream plaster, a dark grey hipped
  // roof with small vents, a round porch of four white columns under a curved
  // band lettered ΒΘΠ in black, a black-framed glass door.
  'way/408307244': {
    body: 'cream', trim: 'white', roof: 'hipped', roofLayer: 'shingleDark', pitch: 0.45, lowRoof: 'flat',
    windows: { frameLayer: 'stuccoGrey', barLayer: 'stuccoGrey', bars: { across: 2, up: 1 } },
    door: { w: 1.8, h: 2.6, fill: 'glassLight', bars: { across: 1, up: 2 }, ...dark },
    porch: [{ kind: 'rotunda', radius: 2.6, height: 3.0, band: 1.5, letters: 'ΒΘΠ', lettersColor: BLACK }],
    dormers: { n: 3, w: 0.9, h: 0.8 },
  },

  // ---------- north side, west to east ----------
  // 929 W 28th: Kappa Kappa Gamma (1966). Cream Georgian front: four tall
  // pilasters round the door under "KAPPA KAPPA GAMMA", iron balconies under the
  // upper windows, a blue-grey roof with a row of white dormers, a black door.
  'way/426628697': {
    body: 'cream', trim: 'white', roof: 'hipped', roofLayer: 'slateRoof', pitch: 0.5, wall: 7.0,
    windows: { w: 1.3, h: 1.8, frameLayer: 'white', barLayer: 'white', bars: { across: 2, up: 3 } },
    door: { w: 1.4, h: 2.6, fill: 'black', frame: 0.25 },
    porch: [{ w: 9, depth: 0.45, columns: 4, column: 0.6, roof: 'flat', deck: 0, height: 6.2, frieze: 'KAPPA KAPPA GAMMA', lettersColor: '#3A3A3A' }],
    balconettes: { w: 1.7 },
    dormers: { n: 6, w: 1.4, h: 1.4 },
  },
  // 907 W 28th: Sigma Chi (1963). White modern block: flat roof with a thin
  // overhanging edge, the plain street wall divided by grey strips, ΣΧ in blue
  // near its east end, a white brick plinth wall along the front.
  'usc/SCF': {
    body: 'white', trim: 'white', roof: 'flat', overhang: 0.8, parapet: 0.25, door: false,
    frontWindows: { every: 99 },
    windows: { w: 1.4, h: 1.4, bars: { across: 2, up: 1 } },
    pilasters: { every: 2.6, w: 0.12, layer: 'stuccoGrey', proud: 0.03, frontOnly: true },
    letters: 'ΣΧ', lettersAt: 4.4, lettersSize: 1.3, lettersColor: '#2C7BC8', lettersZ: 'east',
    fence: { kind: 'wall', layer: 'white', cap: 'white', height: 0.8, gap: 0.1 },
  },
  // 833 W 28th: Sigma Alpha Epsilon (OpenStreetMap's "Chi Phi" is out of date).
  // Tudor: red brick ground floor, white plaster above with dark half-timbering,
  // a grey roof with a gable over the middle, ΣΑΕ in purple letters stacked
  // between the upper windows.
  'way/426628691': {
    body: 'brick', baseLayer: 'brick', trim: 'timberBrown', roof: 'gabled', roofLayer: 'slateRoof', pitch: 0.7,
    upper: { from: 3.3, layer: 'white', timber: 'timberBrown' }, gableLayer: 'white',
    windows: { w: 1.8, h: 1.5, frameLayer: 'white', barLayer: 'white', bars: { across: 3, up: 1 } },
    door: { w: 1.4, h: 2.4, fill: 'door', frameLayer: 'timberBrown' },
    frontGable: { w: 7, rise: 3.2, layer: 'white' },
    stacked: { letters: 'ΣΑΕ', size: 0.9, y: 6.0, at: -4.8 }, lettersColor: '#7A3FB0',
  },
  // 813 W 28th: Alpha Chi Omega. White plaster, black shutters, a pedimented
  // gable over the middle with gold ΑΧΩ and a round window, a porch of four
  // round columns lettered ALPHA CHI OMEGA, a red door, a dark grey roof.
  'way/426628674': {
    body: 'white', trim: 'white', roof: 'hipped', roofLayer: 'shingleDark', pitch: 0.5, shutters: 'black', shuttersFrontOnly: true,
    windows: { w: 1.2, h: 1.7, frameLayer: 'white', barLayer: 'white', bars: { across: 2, up: 3 } },
    door: { w: 1.3, h: 2.5, fill: 'cardinal', frame: 0.2 },
    frontGable: { w: 9, rise: 2.6, letters: 'ΑΧΩ', lettersColor: GOLD, oculus: true },
    porch: [{ w: 6.5, depth: 2.2, columns: 4, round: true, column: 0.42, roof: 'flat', height: 3.0, deck: 0.3, frieze: 'ALPHA CHI OMEGA' }],
  },
  // 801 W 28th (occupant unconfirmed; no letters). Seen only from a distance in the
  // Oct 2025 and Mar 2025 street views (stops 13 and 14): white plaster, a dark
  // hipped roof with a chimney, round white columns at the front.
  'usc/SAM': {
    body: 'white', trim: 'white', roof: 'hipped', roofLayer: 'shingleDark', pitch: 0.5,
    windows: { frameLayer: 'white', barLayer: 'white', bars: { across: 2, up: 2 } },
    porch: [{ w: 5, depth: 2.0, columns: 2, round: true, column: 0.4, roof: 'flat', height: 3.0, deck: 0.3 }],
  },
  // 737 W 28th: Gamma Phi Beta (1936). Red brick, tall white-framed windows with
  // black shutters, white ΓΦΒ under the parapet, a flat roof with a white
  // railing round a roof deck.
  'way/426628692': {
    body: 'brick', baseLayer: 'brick', trim: 'white', bandLayer: 'brick', cornice: 'castStone', roof: 'flat', parapet: 0.4,
    windows: { w: 1.4, h: 2.1, frame: 0.12, frameLayer: 'white', barLayer: 'white', bars: { across: 2, up: 3 } }, shutters: 'black', shuttersFrontOnly: true,
    door: { w: 1.3, h: 2.5, fill: 'black', frame: 0.25 },
    letters: 'ΓΦΒ', lettersAt: 5.0, lettersSize: 0.75, lettersColor: '#F2EEE6',
    roofRail: true,
  },
  // 729 W 28th: Tusk Villas (a private women's residence, 1972). Warm tan plaster
  // with cast-stone trim, a red tile roof with deep eaves, an arched entrance in
  // a stone surround lettered TUSK, iron balconies.
  'way/426628676': {
    body: 'tanStucco', trim: 'castStone', baseLayer: 'castStone', base: 0.9, roof: 'hipped', roofLayer: 'roof', pitch: 0.28, overhang: 0.8,
    windows: { w: 1.2, h: 1.8, frameLayer: 'castStone', barLayer: 'darkFrame', bars: { across: 2, up: 3 } },
    door: { w: 1.5, h: 3.0, arch: 'round', fill: 'black', frame: 0.55, frameLayer: 'castStone', depth: 0.6 },
    porch: [{ columns: 0, w: 4.5, depth: 1.2, deck: 0.9 }],
    letters: 'TUSK', lettersAt: 3.8, lettersSize: 0.7, lettersColor: '#2E2A26',
    balconettes: { w: 1.6 },
  },
};

export const ROW_HOUSES = {
  ...Object.fromEntries(Object.entries(ROW_HOUSE_SPECS).map(([id, spec]) => [id, rowHouse(spec)])),
  // The Moon, 738 W 27th St
  'way/426628802': buildMoonWest,
  'way/1146410861': buildMoonEast,
};
