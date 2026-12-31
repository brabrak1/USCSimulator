// Facade profiles read from the 2 December 2026 street-level panoramas
// (Apple Look Around, reference only; see LANDMARKS.md "Look Around pass").
// One entry per building record id. Fields and their defaults are listed in
// facades.js (FACADE_DEFAULTS); a preset supplies a family of values and the
// entry overrides what differs. Colors are as they read in daylight in the
// photographs, not paint codes. Buildings with no entry keep the generic
// brick walls.

export const FACADE_PRESETS = {
  // USC's brick-and-cast-stone buildings (1920s to today's revival): warm
  // red-orange brick, cream cast stone base, cornice and sills, multi-pane windows
  revival: { wall: '#B9684B', trim: '#E0D2B6', frame: '#ECE6D8', glass: '#4F5D6C', style: 'sash', floor: 4.0, bay: 3.4, win: [1.3, 2.2], sill: 0.95, panes: [2, 3], base: 0.9, cornice: 0.9, lintel: 0.2 },
  // Mid-century campus brick: flat brick planes, long window bands
  midBrick: { wall: '#B56A4E', trim: '#D9D2C4', frame: '#5E5F60', glass: '#46535F', style: 'ribbon', floor: 3.9, bay: 3.0, win: [3.0, 1.7], sill: 0.95, panes: [1, 1], base: 0.3, cornice: 0.6, lintel: 0 },
  // 1960s and 1970s concrete
  concrete: { material: 'concrete', wall: '#CFC8BA', trim: '#D8D2C6', frame: '#4A4C4E', glass: '#434D58', style: 'square', floor: 3.9, bay: 3.0, win: [2.2, 1.9], sill: 0.9, panes: [2, 1], base: 0.2, cornice: 0.8, lintel: 0, recess: 0.8 },
  // Plaster houses and apartments around campus
  stucco: { material: 'stucco', wall: '#E6DCC8', trim: '#F1EDE4', frame: '#F4F2EC', glass: '#3A4450', style: 'sash', floor: 3.0, bay: 3.2, win: [1.2, 1.5], sill: 0.9, panes: [2, 2], base: 0.25, cornice: 0.35, lintel: 0, recess: 0.35 },
  // Glass and metal offices
  glassBox: { material: 'glass', wall: '#9AA3AA', trim: '#C9CDD0', frame: '#6F767C', glass: '#4A5B6B', style: 'curtain', floor: 4.0, bay: 1.6, win: [1.6, 3.0], sill: 1.0, panes: [1, 1], base: 0.2, cornice: 0.6, lintel: 0, recess: 0.2 },
};

export const FACADES = {
  // --- Trousdale, Alumni Park, Hahn Plaza ---
  // Student Union (1928): striped brick and stone toward Trousdale over a stone
  // ground storey with tall round-headed windows; plain brick, sash windows elsewhere
  'usc/STU': { preset: 'revival', wall: '#B06A52', floor: 4.2, bay: 3.3, win: [1.25, 2.0], panes: [2, 3], groundHeight: 5.2,
    faces: [{ facing: 30, within: 50, material: 'striped', stripes: [0.75, 0.28], groundTrim: true, ground: 'arched', groundWin: [2.6, 3.9], style: 'arched', win: [1.1, 1.9], bay: 3.6 }] },
  // Taper Hall: four floors of dark red-brown brick, windows in pairs with dark
  // frames, a ground floor of white piers and glass
  'usc/THH': { preset: 'midBrick', wall: '#A45C45', trim: '#E6E2D8', frame: '#3B3D40', style: 'paired', floor: 3.7, bay: 3.6, win: [2.9, 1.55], sill: 1.0, panes: [2, 1], groundHeight: 4.2, ground: 'storefront', groundTrim: true, base: 0.2, cornice: 0.35 },
  // Waite Phillips Hall: the tower is all full-height brick fins with slots of dark glass
  'usc/WPH': { wall: '#C27E5C', trim: '#E8DCC6', frame: '#3A3633', glass: '#2B2F35', style: 'slot', floor: 3.7, bay: 1.55, win: [0.62, 3.5], sill: 0.1, panes: [1, 1], base: 0.2, cornice: 0.5, lintel: 0, recess: 0.9 },
  // Social Sciences (part of the same complex): slot windows between brick fins
  'usc/SOS': { wall: '#C27E5C', trim: '#C27E5C', frame: '#3A3633', glass: '#2B2F35', style: 'slot', floor: 3.7, bay: 1.2, win: [0.6, 2.8], sill: 0.35, panes: [1, 1], base: 0.2, cornice: 0.6, lintel: 0, recess: 0.9 },
  // Allan Hancock Foundation: buff brick in broad bands between cream stone
  // courses over a smooth stone ground storey; few, tall windows
  'usc/AHF': { wall: '#BF805F', material: 'striped', stripes: [1.25, 0.32], trim: '#E3DAC6', frame: '#5A5650', style: 'sash', floor: 4.6, bay: 5.2, win: [1.2, 2.5], sill: 1.2, panes: [2, 3], groundHeight: 4.6, groundTrim: true, ground: 'tall', base: 0.4, cornice: 0.8, lintel: 0 },
  // Hubbard Hall: dark red brick, six-over-six sash windows, plain stone sills
  'usc/JHH': { wall: '#8F4C3A', trim: '#C9B79E', frame: '#E8E2D6', style: 'sash', floor: 3.3, bay: 3.0, win: [1.05, 1.6], sill: 0.95, panes: [3, 3], base: 0.5, cornice: 0.3, lintel: 0.08 },
  // Lewis Hall: a ground-floor arcade of round arches on brick piers, brick above
  'usc/RGL': { preset: 'revival', wall: '#A85F45', floor: 3.9, bay: 4.6, win: [1.3, 2.0], groundHeight: 5.6, ground: 'arcade', groundWin: [3.3, 4.8], base: 0.6, cornice: 0.5 },
  // Sample Hall: smooth limestone ground storey with tall arched windows, red
  // brick above crossed by thin stone courses, white-framed windows
  'usc/SKS': { preset: 'revival', wall: '#A9583F', material: 'striped', stripes: [1.6, 0.18], trim: '#E4D8C2', frame: '#F0ECE2', floor: 3.9, bay: 3.2, win: [1.2, 2.0], panes: [2, 2], groundHeight: 5.8, groundTrim: true, ground: 'arched', groundWin: [2.4, 4.6], cornice: 0.8 },
  // Zumberge Hall: red brick over a raised stone base, round-headed windows on
  // the raised ground floor, sash windows above
  'usc/ZHS': { preset: 'revival', wall: '#A65A41', floor: 3.9, bay: 3.2, win: [1.3, 2.0], panes: [2, 3], groundHeight: 5.0, ground: 'arched', groundWin: [1.7, 2.6], base: 1.2, cornice: 0.6 },
  // Bookstore: brick upper floors over a deep recessed glass ground floor on white piers
  'usc/BKS': { preset: 'midBrick', wall: '#9C5A44', trim: '#E9E6DF', style: 'none', groundHeight: 5.5, ground: 'storefront', groundTrim: true, base: 0.3, cornice: 1.2 },
  // Physical Education: Romanesque red brick over a raised stone basement, grouped round-headed windows
  'usc/PED': { preset: 'revival', wall: '#9E5442', trim: '#D9CCB2', style: 'arched', floor: 4.4, bay: 2.6, win: [1.0, 2.4], panes: [2, 3], base: 1.6, cornice: 1.0, groundHeight: 4.8, ground: 'tall', groundWin: [1.3, 2.2] },
  // Stonier Hall: older red brick over a painted grey base, sash windows with stone sills
  'usc/STO': { wall: '#A0533F', trim: '#B9B6AF', frame: '#E6E0D2', style: 'sash', floor: 3.5, bay: 3.2, win: [1.5, 1.4], panes: [2, 2], base: 1.8, cornice: 0.3, lintel: 0.1 },
  // Stabler Hall: red brick panels in a cream concrete frame, projecting window boxes, cream ground floor
  'usc/LJS': { wall: '#A3503F', trim: '#E2D6BA', frame: '#E2D6BA', style: 'square', floor: 3.4, bay: 3.4, win: [1.2, 1.4], sill: 1.0, panes: [1, 2], groundHeight: 3.6, groundTrim: true, band: 0.35, base: 0.3, cornice: 0.6, lintel: 0, recess: 0.8 },
  // Hall Financial Services: cream concrete frame, brick panels, narrow full-height windows at their edges
  'usc/HSH': { wall: '#A9614E', trim: '#D6C6A4', frame: '#3A3F45', style: 'slot', floor: 3.75, bay: 4.7, win: [0.9, 2.45], panes: [1, 2], sill: 0.72, base: 0.7, cornice: 0.35, lintel: 0, recess: 0.6 },
  // Leventhal School of Accounting: brown-red brick, round-headed ground floor windows
  'usc/ACC': { preset: 'revival', wall: '#A25A44', floor: 3.8, bay: 3.0, win: [1.2, 1.9], groundHeight: 4.6, ground: 'arched', groundWin: [1.6, 2.8], cornice: 0.5 },
  // Bridge Hall: red-orange brick, cream stone ground storey band, steel sash windows
  'usc/BRI': { preset: 'revival', wall: '#AF5D44', floor: 3.9, bay: 2.9, win: [1.4, 2.0], panes: [3, 4], groundHeight: 4.3, ground: 'tall', groundTrim: true, base: 0.9, cornice: 0.6 },
  // Hoffman Hall: pebble-dash concrete with narrow vertical slots and a top band of glass
  'usc/HOH': { material: 'stucco', wall: '#CBC3B2', trim: '#D8D3C8', frame: '#55595C', glass: '#3F4A54', style: 'slot', floor: 4.0, bay: 2.3, win: [0.42, 1.7], sill: 1.0, base: 0.2, cornice: 0.5, lintel: 0, recess: 0.9 },
  // Law School: exposed-aggregate concrete, deep window bays, glass ground floor between piers
  'usc/LAW': { preset: 'concrete', wall: '#C8BBA7', trim: '#C8BBA7', floor: 3.8, bay: 3.8, win: [3.0, 1.9], panes: [3, 1], groundHeight: 4.5, ground: 'storefront', cornice: 1.0 },
  // Town & Gown: Italianate brick on a cream stone base, round-headed windows
  'usc/TGF': { preset: 'revival', wall: '#A55B42', style: 'arched', floor: 4.0, bay: 3.6, win: [1.4, 2.6], base: 1.0, cornice: 0.8 },
  // Mudd Hall of Philosophy: Romanesque in patterned brown-orange brick, round-headed windows
  'usc/MHP': { preset: 'revival', wall: '#A3613F', trim: '#D8C7A6', style: 'arched', floor: 4.4, bay: 3.4, win: [1.3, 2.6], panes: [2, 4], base: 0.8, cornice: 0.5 },
  // Harris Hall (Fisher Museum): white plaster in broad bands with narrow bands of red brick
  'usc/HAR': { wall: '#A8573E', material: 'striped', trim: '#EEEAE1', stripes: [0.95, 0.62], frame: '#EEEAE1', style: 'sash', floor: 3.8, bay: 3.2, win: [1.3, 1.8], panes: [2, 2], base: 0.4, cornice: 0.8, lintel: 0 },
  // Watt Hall: concrete floor bands and glass walls, glass pavilions at ground level
  'usc/WAH': { preset: 'concrete', wall: '#C9C5BC', style: 'ribbon', floor: 3.7, bay: 3.0, win: [3.0, 2.5], sill: 0.6, panes: [2, 2], groundHeight: 4.2, ground: 'storefront', cornice: 1.1 },
  // Popovich and Hoffman halls (Marshall): red brick over a striped stone and brick base, round arches
  'usc/JKP': { preset: 'revival', wall: '#B05E44', floor: 4.0, bay: 3.4, win: [1.3, 2.1], panes: [2, 3], groundHeight: 5.0, ground: 'arcade', groundWin: [3.0, 4.4], groundTrim: true, cornice: 0.9 },
  // Salvatori Hall of Letters: tan brick piers rising full height between recessed windows, a thin roof slab
  'usc/GFS': { wall: '#C38A68', trim: '#E9E3D6', frame: '#ECE8E0', glass: '#3E4954', style: 'slot', floor: 4.0, bay: 5.6, win: [1.6, 3.6], sill: 0.2, base: 0.2, cornice: 0.8, lintel: 0, recess: 0.9 },
  // Hedco Neurosciences: orange brick, long bands of dark-framed windows, toothed brick piers
  'usc/HNB': { preset: 'midBrick', wall: '#C26A4E', floor: 3.9, bay: 3.2, win: [3.2, 1.6], panes: [3, 1], cornice: 0.4 },
  // University Club (King Stoops): Romanesque brown brick, tall paired windows, tile roof
  'usc/KSH': { preset: 'revival', wall: '#9C5C42', trim: '#CDB898', style: 'paired', floor: 4.2, bay: 3.2, win: [2.0, 2.4], panes: [2, 4], base: 0.6, cornice: 0.4 },
  // College Academic Services: white painted brick, small square windows
  'usc/CAS': { material: 'brick', wall: '#EBE8E2', trim: '#EFEDE8', frame: '#8A7B62', style: 'square', floor: 4.0, bay: 3.6, win: [1.2, 1.3], sill: 1.2, panes: [2, 2], base: 0.2, cornice: 0.15, lintel: 0, recess: 0.4,
    faces: [ // from three street photographs; the south side was not seen
      { facing: 81, within: 20, region: [160, -212, 172, -198], bay: 4.3, win: [1.3, 1.85], sill: 0.4, panes: [3, 2], ground: 'storefront', groundWin: [1.9, 2.0] },
      { facing: 81, within: 20, region: [160, -198, 172, -184], bay: 3.6, win: [1.3, 1.85], sill: 0.4, panes: [3, 2], ground: 'blank' },
      { facing: 27, within: 20, bay: 6, win: [1.4, 1.85], sill: 0.4, panes: [2, 1], ground: 'blank' },
      { facing: 342, within: 20, bay: 1.9, win: [1.25, 2.1], sill: 0.4, panes: [1, 1], ground: 'blank' },
      { facing: 297, within: 20, region: [156, -212, 160, -208], bay: 4.6, win: [2.2, 1.85], sill: 0.4, panes: [2, 1], ground: 'storefront', groundWin: [2.0, 2.2] },
      { facing: 297, within: 20, bay: 5.5, groundBay: 3.6, win: [2.2, 1.85], sill: 0.4, panes: [2, 1], ground: 'storefront', groundWin: [2.3, 2.2] },
    ] },
  // Fisher Building: tan brick ends with a central bay of exposed-aggregate concrete and deep windows
  'usc/MRF': { preset: 'concrete', wall: '#D2C8B8', floor: 3.6, bay: 2.6, win: [2.0, 1.6], panes: [1, 1], groundHeight: 4.0, ground: 'storefront', faces: [{ facing: 45, within: 30, material: 'brick', wall: '#C38463', style: 'slot', win: [0.8, 3.0], bay: 6 }] },
  // Social Work Center: orange-red brick with stone-capped window bays
  'usc/SWC': { preset: 'midBrick', wall: '#C0603F', frame: '#E2DCCF', style: 'square', floor: 3.8, bay: 3.8, win: [1.6, 1.9], panes: [2, 1], cornice: 0.5 },
  // Raubenheimer Music Faculty: tan brick, narrow window slots
  'usc/MUS': { wall: '#C7906E', trim: '#E9E3D6', frame: '#4A4A4A', style: 'slot', floor: 3.9, bay: 6.0, win: [1.0, 3.4], sill: 0.2, base: 0.2, cornice: 0.5, lintel: 0, recess: 0.8 },
  // Ramo Hall: tan brick and cream piers, tall glass slots
  'usc/RHM': { wall: '#C68A68', trim: '#E2DCCD', frame: '#3E4144', style: 'slot', floor: 3.9, bay: 4.8, win: [1.4, 3.6], sill: 0.1, base: 0.3, cornice: 0.5, lintel: 0, recess: 0.8 },
  // Norris Cinema Theatre: speckled travertine-like panels between white piers, green copper fascia
  'usc/NCT': { material: 'stucco', wall: '#D8CDB6', trim: '#7E9F94', frame: '#3C4044', style: 'slot', floor: 12, bay: 4.4, win: [0.9, 8.5], sill: 0.4, base: 0, cornice: 1.0, lintel: 0, recess: 0.7 },
  // Booth Ferris Rehearsal Hall: windowless orange brick framed in cream concrete
  'usc/BMH': { wall: '#B0603F', trim: '#E4DCCB', style: 'none', base: 0.3, cornice: 1.4 },
  // Drama Center (the 1920s-style brick church on 34th Street): plain red-brown brick, a few grouped round-headed windows; north side not seen
  'usc/DAB': { preset: 'revival', wall: '#A65F45', material: 'brick', frame: '#3F3A34', style: 'none', panes: [2, 4], base: 0.3, cornice: 0.6, lintel: 0,
    faces: [
      { facing: 298, within: 20, region: [88, -284, 91, -280], style: 'arched', floor: 17, bay: 6.1, win: [1.1, 2.75], sill: 3.2 },
      { facing: 208, within: 20, region: [88, -270, 92, -266], style: 'arched', groundHeight: 4.2, floor: 13, sill: 2.2, ground: 'arched', groundBay: 1.8, groundWin: [0.7, 1.7], bay: 1.0, win: [0.6, 1.9], panes: [1, 2] },
      { facing: 208, within: 20, region: [95.5, -266, 98, -263], style: 'arched', floor: 17, bay: 5, win: [2.6, 3.8], sill: 1.8, glass: '#2A2622', panes: [1, 1], lintel: 0.2 },
      { facing: 118, within: 20, region: [103, -273, 105.2, -270], style: 'arched', groundHeight: 8, floor: 13, sill: 2.2, ground: 'arched', groundBay: 2.0, groundWin: [1.4, 2.4], bay: 5, win: [1.1, 1.7], glass: '#2A2622', panes: [1, 1] },
      { facing: 208, within: 20, region: [107.3, -276.2, 111.4, -273.9], style: 'arched', groundHeight: 5.2, floor: 13, sill: 2.4, ground: 'arched', groundBay: 2.2, groundWin: [1.1, 2.5], bay: 0.75, win: [0.55, 1.5], panes: [1, 2] },
      { facing: 118, within: 20, region: [115, -284, 119, -279], style: 'none', trim: '#CFC9BD', groundTrim: true, groundHeight: 4.2, floor: 3.4, band: 0.35, cornice: 0.4 },
    ] },
  // Music Complex: dark red brick with cream plaster window boxes, tile roofs
  'usc/TMC': { wall: '#8E4B3B', trim: '#E6DCC4', frame: '#E6DCC4', style: 'square', floor: 4.2, bay: 3.4, win: [1.0, 1.3], sill: 1.6, panes: [1, 1], base: 0.3, cornice: 0.5, lintel: 0.3, recess: 0.6 },
  // Bing Theatre: windowless salmon plaster over a cream lower storey
  'usc/BIT': { material: 'stucco', wall: '#D4A28B', trim: '#E6DFD0', style: 'none', groundHeight: 4.5, groundTrim: true, base: 0.2, cornice: 1.0 },
  // Carson Television Center: cream plaster, dark metal windows
  'usc/CTV': { preset: 'stucco', wall: '#E3DCCB', trim: '#EDE6D6', frame: '#4A4E52', style: 'none', base: 0, cornice: 0.45, faces: [{ region: [-33.5, -271, -29.5, -264.3], style: 'square', groundHeight: 2.7, floor: 8, bay: 1.8, win: [1.2, 1.45], sill: 0.7, panes: [2, 1], recess: 0.8 }] },
  // Scoring Stage: windowless dark red brick under a tile roof
  'usc/JWS': { wall: '#8C4A39', trim: '#E2D8C2', style: 'none', base: 0.2, cornice: 0.4 },
  // Schoenfeld Symphonic Hall: windowless cream plaster under a tile roof
  'usc/AES': { preset: 'stucco', wall: '#E4DAC5', style: 'none', cornice: 0.3 },
  // Craftsman houses on campus: painted wood siding
  'usc/CLH': { preset: 'stucco', material: 'siding', wall: '#D9C49C', trim: '#EFE6CC', frame: '#EFE8D2', floor: 3.2, groundHeight: 3.5, bay: 2.4, win: [1.1, 1.5], sill: 1.05, panes: [1, 2], lintel: 0.12, base: 0, cornice: 0.25, faces: [{ facing: 208, within: 20, region: [76.2, -281.8, 77.3, -280.7], band: 0.3, ground: 'tall', groundWin: [1.4, 1.75] }, { facing: 208, within: 20, band: 0.3 }, { facing: 298, within: 20, bay: 3.2 }, { facing: 118, within: 20, region: [86.2, -288.2, 87.2, -286.9], style: 'none' }] },
  'usc/AHN': { preset: 'stucco', material: 'siding', wall: '#E8DBB8', trim: '#BFC3B0', frame: '#343A38', floor: 3.2, bay: 3.0, win: [1.1, 1.5], groundHeight: 2.95, sill: 1.4, panes: [1, 2], lintel: 0.1, faces: [{ facing: 207, within: 20, region: [120.4, -260, 125, -257], bay: 4.4, win: [0.8, 1.5], ground: 'tall', groundWin: [2.2, 1.25] }, { facing: 207, within: 20, region: [116, -262, 120.4, -259], bay: 4, win: [0.8, 1.5], ground: 'blank' }] },
  'usc/JEP': { preset: 'stucco', material: 'siding', wall: '#6E4C3D', trim: '#6F6259', frame: '#E9E2CF', floor: 3.25, bay: 3.0, win: [1.2, 1.65], sill: 1.3, panes: [1, 2], cornice: 5.1, faces: [{ facing: 298, within: 20, bay: 2.1 }, { facing: 208, within: 20, region: [131, -258.5, 133, -256], bay: 2.0 }] },
  // University Religious Center: cream plaster with tall strips of glass
  'usc/URC': { preset: 'stucco', wall: '#E0D3BF', frame: '#5B6064', style: 'slot', floor: 3.6, bay: 4.4, win: [1.6, 3.1], sill: 0.3, cornice: 0.6 },
  // Kaufman Dance Center: red brick in a diamond pattern, cream stone, tall pointed windows
  'usc/KDC': { preset: 'revival', wall: '#A4513F', style: 'arched', floor: 4.6, bay: 3.4, win: [1.5, 3.2], panes: [2, 5], groundHeight: 5.2, ground: 'arched', groundWin: [2.4, 4.4], base: 1.0, cornice: 1.0 },
  // Norris Dental Science: brown brick and cream concrete, long window bands
  'usc/DEN': { preset: 'midBrick', wall: '#93604A', trim: '#E2D8C4', floor: 3.8, bay: 3.6, win: [3.6, 1.6], panes: [3, 1], groundHeight: 4.2, groundTrim: true, ground: 'storefront', cornice: 0.8 },
  // --- Jefferson Boulevard, McCarthy Way to Vermont ---
  // Lyon Center: a brick base and concrete fascia under a plain concrete box; the south side was not seen
  'usc/LRC': { material: 'brick', wall: '#B4654F', trim: '#D0CDC6', frame: '#3A3C3F', glass: '#4A545E', style: 'none', floor: 30, bay: 6.2, sill: 0.75, panes: [3, 1], base: 0, lintel: 0, recess: 0.6, groundHeight: 3.85, ground: 'blank', band: 1.7, cornice: 10.85, faces: [
    { region: [-236, -425.5, -226, -415.2], band: 0, cornice: 0.3 },
    { region: [-223, -418, -219.5, -415], band: 0, cornice: 0.3 },
    { facing: 118, within: 55, region: [-248, -415, -233, -388], material: 'concrete', wall: '#D0CDC6', trim: '#B4654F', style: 'ribbon', bay: 3.0, win: [3.0, 1.85], sill: 1.15, panes: [1, 1], groundHeight: 5.55, floor: 7.85, band: 1.1, cornice: 0, ground: 'storefront', groundWin: [2.7, 3.2] },
    { facing: 28, within: 10, region: [-241, -426, -238.5, -424], bay: 5.2, ground: 'storefront', groundWin: [4.6, 3.2] },
    { facing: 28, within: 10, region: [-275, -444, -248.5, -429], ground: 'tall', groundWin: [4.9, 2.75] },
    { facing: 298, within: 20, region: [-325, -458, -307, -418], band: 0, cornice: 13.0 },
    { region: [-325, -421, -246.5, -381], band: 0, cornice: 13.0 },
  ] },
  // McKay Center: red brick, cream stone trim, gables
  'usc/JMC': { preset: 'revival', wall: '#AF5A42', floor: 4.6, bay: 4.0, win: [1.4, 2.4], groundHeight: 5.0, ground: 'tall' },
  // Hall of Champions wing: smooth salmon brick, dark ribbon windows
  'usc/KOH': { preset: 'midBrick', wall: '#D1765B', floor: 4.2, bay: 3.4, win: [3.4, 1.6], panes: [3, 1], cornice: 0.8 },
  // McClintock Building and theatre: a low red brick building behind the trees
  'usc/MCC': { preset: 'revival', wall: '#A8573F', floor: 4.2, bay: 3.4, win: [1.2, 2.0], panes: [2, 2], base: 0.5, cornice: 0.5 },
  // Webb Tower: white concrete frame with beige panels, balconies with diagonal braces
  'usc/WTO': { preset: 'concrete', wall: '#D9CDB6', trim: '#EEEBE4', frame: '#EEEBE4', style: 'square', floor: 2.9, bay: 3.0, win: [1.9, 1.6], sill: 0.8, panes: [2, 1], band: 0.35, groundHeight: 4.0, ground: 'storefront', groundTrim: true },
  // Cardinal Gardens: beige plaster apartments with balconies
  'usc/CAR': { preset: 'stucco', wall: '#DCD1C0', floor: 2.9, bay: 3.4, win: [1.6, 1.3], panes: [2, 1] },
  // Jefferson Building: sage green plaster over a charcoal base, dark-framed windows
  'usc/JEF': { preset: 'stucco', wall: '#A3B391', trim: '#666A69', frame: '#3E4144', floor: 3.2, bay: 3.6, win: [1.0, 1.4], base: 1.3, cornice: 0.2 },
  // Engemann Student Health: red brick over a cream base striped with brick, tall round-headed windows
  'usc/ESH': { preset: 'revival', wall: '#A9583F', floor: 3.9, bay: 3.4, win: [1.3, 2.0], groundHeight: 5.5, ground: 'arched', groundWin: [2.3, 4.6], groundTrim: true, material: 'brick' },
  // Uytengsu Aquatics Center: brick gatehouse with cream stone arches
  'usc/UAC': { preset: 'revival', wall: '#AE5B43', style: 'none', groundHeight: 5.4, floor: 8, ground: 'blank', groundTrim: false, band: 0.2, base: 0.8, cornice: 0.55, lintel: 0.18, faces: [{ facing: 118, within: 20, region: [-240.7, -357.4, -236.7, -353.4], ground: 'arched', groundBay: 4.25, groundWin: [2.2, 2.7], panes: [2, 3] }] },
  // Our Savior Parish center: Italianate red brick with cream stone, tile roof
  'usc/OSP': { preset: 'revival', wall: '#AD5A43', floor: 4.0, bay: 3.0, win: [1.1, 2.1], panes: [2, 3], base: 0.9, cornice: 0.7 },
  // Hebrew Union College: tan brick panels between white piers under a white fascia
  'usc/HUC': { wall: '#C1876A', trim: '#EDEAE2', frame: '#EDEAE2', glass: '#46505A', style: 'square', floor: 4.6, bay: 4.4, win: [2.6, 1.2], sill: 2.9, panes: [3, 1], base: 0.3, cornice: 1.4, lintel: 0, recess: 0.5 },
  // Troy Hall: beige and pale pink plaster apartments with deep balconies
  'usc/TRH': { preset: 'stucco', wall: '#DDD0BC', floor: 3.0, bay: 4.2, win: [2.2, 1.4], panes: [3, 1] },
  // Kaprielian Hall: orange-red brick piers and cream concrete window bays, arched entrance
  'usc/KAP': { preset: 'revival', wall: '#C06143', trim: '#E4DBC8', frame: '#E4DBC8', style: 'square', floor: 3.9, bay: 3.2, win: [1.8, 2.0], panes: [2, 2], band: 0.5, base: 0.9, cornice: 1.0 },
  // --- Engineering and the west side ---
  // Irani Hall: red brick with limestone panels, white-framed windows, glass stair bay
  'usc/RRI': { preset: 'revival', wall: '#A7523D', style: 'square', floor: 3.9, bay: 3.0, win: [1.5, 1.8], panes: [2, 2], base: 0.6, cornice: 0.7, lintel: 0 },
  // Marks Tennis Stadium: salmon brick wall with a concrete cap
  'usc/MTS': { wall: '#C67C63', trim: '#A8A291', style: 'none', base: 0.1, cornice: 1.6 },
  'usc/BDF': { material: 'stucco', wall: '#34383B', trim: '#7C8184', style: 'none', base: 0, cornice: 0.1, faces: [{ region: [-473, -327, -410, -280], material: 'concrete', wall: '#CFC8BA', trim: '#D8D2C6', cornice: 0.3 }, { region: [-477, -319, -474.5, -317], material: 'concrete', wall: '#CFC8BA', trim: '#D8D2C6', cornice: 0.3 }] },
  // Ginsburg Hall: orange brick with tall strips of glass and bronze fins
  'usc/GCS': { wall: '#C2694C', trim: '#E2DED5', frame: '#6B5A45', glass: '#46525C', style: 'slot', floor: 4.2, bay: 2.6, win: [1.1, 3.8], sill: 0.2, base: 0.4, cornice: 0.6, lintel: 0, groundHeight: 5.0, ground: 'storefront', groundTrim: true },
  // Olin Hall: red brick ends and long glass walls under a white fascia
  'usc/OHE': { preset: 'midBrick', wall: '#A6523E', trim: '#E8E4DA', style: 'curtain', bay: 1.5, win: [1.5, 3.0], sill: 0.4, floor: 4.2, cornice: 1.0 },
  // Seeley G. Mudd: a windowless salmon brick podium under a tower of window bands
  'usc/SGM': { preset: 'midBrick', wall: '#C7745A', trim: '#E6DED0', frame: '#E6DED0', floor: 3.7, bay: 3.0, win: [3.0, 1.6], panes: [3, 1], groundHeight: 12, ground: 'blank', base: 0.3, cornice: 0.6 },
  // Denney Research Center: white concrete, window bands with louvers, brick infill below
  'usc/DRB': { preset: 'concrete', wall: '#E5E2DA', style: 'ribbon', floor: 3.6, bay: 3.0, win: [3.0, 1.3], sill: 1.1, panes: [4, 1], groundHeight: 3.2, ground: 'blank' },
  // Dornsife Neuroscience Imaging: brown-red brick; its east bay is stone below, one dark window band, brick above.
  // The cream band and grouped windows east of it belong to the pavilion on piers, not to these walls.
  'usc/DNI': { preset: 'midBrick', wall: '#9E553E', trim: '#E2D8C2', frame: '#EEEAE0', style: 'square', floor: 4.0, bay: 3.0, win: [2.5, 1.5], panes: [3, 1], band: 0, cornice: 0.15,
    faces: [
      { region: [-299.6, -91.4, -298.5, -90.3], trim: '#CBC4B6', groundTrim: true, ground: 'blank', groundHeight: 5.1, floor: 3.8, style: 'square', bay: 4.2, win: [3.7, 1.55], sill: 0.35, panes: [4, 1], frame: '#3B3A38' },
      { region: [-298.7, -96.1, -297.0, -94.6], trim: '#CBC4B6', groundTrim: true, ground: 'blank', groundHeight: 5.1, style: 'none' },
      { region: [-306.6, -79.0, -305.5, -78.0], style: 'none' },
    ] },
  // Biegler Hall: red brick bays between white concrete piers, steel windows
  'usc/BHE': { preset: 'midBrick', wall: '#9C4F3B', trim: '#EAE7DF', frame: '#5E5F60', style: 'square', floor: 3.8, bay: 4.5, win: [3.3, 1.5], sill: 0.7, panes: [4, 2], groundHeight: 2.4, ground: 'tall', groundWin: [3.3, 1.2], groundTrim: true, band: 0, lintel: 0.25, base: 0.6, cornice: 0.6, faces: [{ region: [-301.7, -13.1, -300.7, -12.2], style: 'none', material: 'stucco', wall: '#EAE7DF' }] },
  // Vivian Hall: red brick with a tower of window bands
  'usc/VHE': { preset: 'midBrick', wall: '#A85640', floor: 3.8, bay: 3.2, win: [3.2, 1.6], panes: [2, 1], groundHeight: 4.5, ground: 'blank' },
  // Hedco Petroleum and Chemical Engineering: red brick piers, white louvered window bands
  'usc/HED': { preset: 'midBrick', wall: '#B4664B', trim: '#ECE9E2', frame: '#3A3F45', floor: 4.1, bay: 3.6, win: [3.6, 1.95], sill: 1.7, panes: [1, 1], band: 0.7, cornice: 0.8, shades: { depth: 1.5, thick: 0.5 }, faces: [{ region: [-352.2, 38.8, -350.8, 40.2], style: 'none', band: 0, shades: null }, { region: [-335.5, 45, -332.7, 47.7], style: 'curtain', sill: 0.4, win: [3.6, 3.0], shades: null }] },
  // Neely Petroleum Engineering: cream concrete frame, steel windows in tall bands, brick stair end
  'usc/PCE': { preset: 'concrete', wall: '#E2DCCD', frame: '#5E6266', style: 'ribbon', floor: 4.0, bay: 3.2, win: [3.2, 2.4], sill: 0.6, panes: [4, 2], groundHeight: 4.2, ground: 'storefront' },
  // Seaver Science Center: salmon brick and stacked white concrete sunshades over the windows
  'usc/SSC': { preset: 'midBrick', wall: '#C58166', trim: '#EDEAE3', style: 'ribbon', floor: 3.8, bay: 3.0, win: [3.0, 1.9], panes: [2, 1], band: 0.7, cornice: 0.8 },
  // Salvatori Computer Science: salmon brick ends, glass bands under white concrete sunshades
  'usc/SAL': { preset: 'midBrick', wall: '#C88068', trim: '#EDEAE3', style: 'ribbon', floor: 3.8, bay: 3.0, win: [3.0, 2.0], panes: [2, 1], band: 0.7, cornice: 0.8 },
  // Seaver Science Library: the same salmon brick and white sunshades, on a raised terrace
  // Seaver Science Library (Look Around, stops 11, 42 and 82): solid salmon
  // brick masses with no windows at the corners of the plan, and between them
  // recessed bays of glass ribbon under deep white concrete sunshades. The
  // brick masses are the walls on the outline's convex hull (regions below).
  'usc/SSL': {
    preset: 'midBrick', wall: '#C58166', trim: '#EDEAE3', style: 'ribbon', floor: 4.0, bay: 3.0, win: [3.0, 2.4], sill: 0.6, panes: [2, 1], band: 0, groundHeight: 4.5, ground: 'blank', cornice: 0.9,
    shades: { depth: 1.5, thick: 0.45, ledge: true },
    faces: [
      { region: [-302.5, 88, -290, 95.5], style: 'none', shades: null },
      { region: [-292, 113, -284, 126], style: 'none', shades: null },
      { region: [-319, 121.8, -308.5, 127.5], style: 'none', shades: null },
      { region: [-337, 92, -333, 98], style: 'none', shades: null },
    ],
  },
  // Loker Hydrocarbon Institute: red brick with cream stone bands, white-framed windows
  'usc/LHI': { preset: 'revival', wall: '#AC5640', style: 'square', floor: 3.9, bay: 2.6, win: [1.0, 2.0], panes: [1, 2], band: 0.5, cornice: 0.8, lintel: 0 },
  // Stauffer Science Lecture Hall: red brick over a cream stone base striped with brick
  'usc/SLH': { preset: 'revival', wall: '#A0543F', style: 'none', groundHeight: 4.0, groundTrim: true, ground: 'blank', cornice: 0.6 },
  // Rapp Engineering Research: plain red brick, few windows
  'usc/RRB': { preset: 'midBrick', wall: '#A3533E', style: 'square', floor: 3.6, bay: 5.0, win: [1.6, 1.4], panes: [2, 1] },
  // Ahmanson and Stauffer science buildings: cream sculpted concrete fins with round-topped window niches
  'usc/ACB': { preset: 'concrete', wall: '#E4DDCC', trim: '#E4DDCC', frame: '#4B4F53', style: 'arched', floor: 3.6, bay: 2.1, win: [0.75, 1.5], sill: 1.0, panes: [1, 1], cornice: 0.8, recess: 1.0 },
  'usc/ACX': { preset: 'concrete', wall: '#E4DDCC', trim: '#E4DDCC', frame: '#4B4F53', style: 'arched', floor: 3.6, bay: 2.1, win: [0.75, 1.5], sill: 1.0, panes: [1, 1], cornice: 0.8, recess: 1.0 },
  'usc/SHS': { preset: 'concrete', wall: '#E0D7C4', trim: '#E0D7C4', frame: '#4B4F53', style: 'arched', floor: 3.8, bay: 2.4, win: [0.8, 1.5], sill: 1.0, panes: [1, 1], cornice: 0.8, recess: 1.0 },
  // Moulton Organic Chemistry: red brick with a band of steel windows and louvers
  'usc/OCW': { preset: 'midBrick', wall: '#A3533F', frame: '#E7E3DA', floor: 3.8, bay: 1.4, win: [1.4, 1.6], panes: [1, 2] },
  // Electron Microscopy: red brick with dark strip windows
  'usc/CEM': { preset: 'midBrick', wall: '#A3523D', style: 'slot', bay: 2.4, win: [0.9, 2.6], sill: 0.6 },
  // Gerontology Center: tan brick fins and slots over an arcade of round arches, white roof slab
  'usc/GER': { wall: '#C38A68', trim: '#ECE7DC', frame: '#3A3633', glass: '#2B2F35', style: 'slot', floor: 3.9, bay: 1.7, win: [0.6, 3.5], sill: 0.2, base: 0.2, cornice: 0.8, lintel: 0, recess: 0.9, groundHeight: 5.0, ground: 'arcade', groundBay: 3.6, groundWin: [2.9, 4.4] },
  // Hughes Electrical Engineering: red-brown brick piers between dark window bands
  'usc/EEB': { preset: 'midBrick', wall: '#A5543F', floor: 3.9, bay: 3.6, win: [2.6, 1.8], panes: [2, 1] },
  // Tutor Hall of Engineering: red brick with cream stone piers banded in brick
  'usc/RTH': { preset: 'revival', wall: '#9A5544', style: 'square', floor: 4.0, bay: 3.0, win: [1.6, 2.4], panes: [1, 2], groundHeight: 5.0, ground: 'storefront', groundTrim: true, material: 'brick', cornice: 0.8 },
  // Technical Theatre Laboratory and Scene Dock: windowless tan plaster; Scene Dock's roll-up door is painted on its north end
  'usc/TTL': { preset: 'stucco', wall: '#D9C3A4', trim: '#CFC5B6', style: 'none', base: 0.15, faces: [{ facing: 118, within: 20, groundHeight: 4.9, floor: 10, band: 0.04 }] },
  'usc/SCD': { preset: 'stucco', wall: '#D9C3A4', trim: '#CDB694', style: 'none', base: 0, cornice: 0.15, faces: [{ facing: 29, within: 20, ground: 'tall', groundHeight: 4, groundBay: 9, groundWin: [3.6, 3.1], sill: 0, panes: [1, 9], frame: '#B9B9B4', glass: '#D2D2CE' }] },
  // --- Parkside, south and east residence halls, Galen ---
  // Parkside Apartments: white concrete frame with long window bands, brick end walls
  'usc/PKS': { preset: 'concrete', wall: '#E8E6E0', trim: '#EDEBE6', frame: '#5C6166', style: 'ribbon', floor: 3.0, bay: 3.2, win: [3.2, 1.5], sill: 0.9, panes: [3, 1], band: 0.35, faces: [{ facing: 0, within: 30, material: 'brick', wall: '#B4664B', style: 'none' }] },
  // International Residential College: red brick with cream stone bands and piers, arched entrance
  'usc/IRC': { preset: 'revival', wall: '#A9533F', style: 'sash', floor: 3.2, bay: 3.0, win: [1.2, 1.6], panes: [2, 2], band: 0.3, groundHeight: 4.2, ground: 'arcade', groundBay: 4.2, groundWin: [2.8, 3.4], groundTrim: true, cornice: 0.8 },
  // Parkside Residential Building: red brick, cream stone base and bays
  'usc/PRB': { preset: 'revival', wall: '#AC5A43', style: 'sash', floor: 3.1, bay: 3.2, win: [1.4, 1.6], panes: [2, 2], groundHeight: 3.6, groundTrim: true, cornice: 0.8 },
  // Powell Hall: salmon brick and white concrete window bands
  'usc/PHE': { preset: 'midBrick', wall: '#C48266', trim: '#EAE7E0', style: 'ribbon', floor: 3.9, bay: 3.0, win: [3.0, 1.7], panes: [3, 1], band: 0.6, cornice: 0.8 },
  // MacDonald Becket Center: pale concrete block, low, with two bands of red brick on the street corner only
  'usc/MBC': { wall: '#CFC7B6', material: 'stone', trim: '#CFC7B6', frame: '#5C6166', glass: '#6F8496', style: 'square', floor: 3.7, bay: 4.5, win: [0.6, 0.65], sill: 0.85, panes: [1, 1], base: 0, cornice: 0.2, lintel: 0, faces: [{ region: [-283.1, 179.3, -282.3, 180.3], material: 'striped', wall: '#AE5F47', stripes: [1.5, 0.65], bay: 3.0 }, { region: [-284.5, 177.3, -282, 184], material: 'striped', wall: '#AE5F47', stripes: [1.5, 0.65], style: 'none' }, { facing: 28, within: 45, style: 'none' }, { facing: 118, within: 45, style: 'none' }] },
  // The small block beside it, on the same street wall: plain pale concrete block
  'way/406923990': { wall: '#CFC7B6', material: 'stone', trim: '#CFC7B6', style: 'none', floor: 3.4, base: 0, cornice: 0.2 },
  // Iovine and Young Hall: red brick with cream stone, white-framed windows, a projecting bay
  'usc/IYH': { preset: 'revival', wall: '#A2513E', style: 'sash', floor: 3.9, bay: 2.6, win: [1.2, 2.2], panes: [2, 3], groundHeight: 4.6, ground: 'tall', groundWin: [2.0, 3.0], cornice: 0.8 },
  // Harris Residence Hall: three brick floors over a pale stone ground floor, blank pale west end
  'usc/HRH': { preset: 'midBrick', material: 'striped', stripes: [1.6, 0.14], wall: '#B87C60', trim: '#E2D9C6', frame: '#E9E5DC', style: 'square', floor: 3.2, bay: 3.35, win: [2.3, 1.46], sill: 1.34, panes: [3, 1], groundHeight: 3.6, groundTrim: true, ground: 'tall', groundWin: [2.3, 1.3], base: 0.3, cornice: 0.2,
    faces: [{ region: [319, -113, 323.5, -106], style: 'none', ground: 'blank', groundTrim: false, material: 'stucco', wall: '#E2D9C6' }] },
  // College and University residence halls: red brick piers, cream spandrels, steel windows
  'usc/COL': { preset: 'midBrick', wall: '#B87C60', trim: '#E2D9C6', frame: '#EAE6DD', style: 'square', floor: 3.0, bay: 3.6, win: [2.6, 1.75], sill: 1.05, panes: [3, 1], band: 0.7, cornice: 0.2, faces: [
    { region: [403.9, -11.0, 404.9, -9.9], style: 'none' }, // blank brick east end
    { region: [409.1, -15.1, 410.1, -14.0], material: 'concrete', wall: '#A79C8E', style: 'none', band: 0.3 }, // paneled stair tower, glazed on both sides
    { region: [406.4, -12.7, 407.3, -11.7], style: 'curtain', bay: 1.3, win: [1.3, 2.3], sill: 0.4, band: 0.3 },
    { region: [409.5, -18.7, 410.5, -17.7], style: 'curtain', bay: 1.3, win: [1.3, 2.3], sill: 0.4, band: 0.3 },
    { region: [397.1, -29.8, 398.1, -28.8], style: 'none' },
  ] },
  'usc/URH': { preset: 'midBrick', wall: '#B87C60', trim: '#E2D9C6', frame: '#EAE6DD', style: 'square', floor: 2.9, bay: 3.6, win: [2.6, 1.4], panes: [3, 1], band: 0.7, cornice: 0.2, faces: [
    { region: [428.8, -58.4, 429.8, -57.4], style: 'none' }, // blank brick beside the stair tower
    { region: [428.3, -51.9, 429.4, -50.8], material: 'concrete', wall: '#A79C8E', style: 'none', band: 0.3 }, // the paneled tower
    { region: [428.8, -55.5, 429.8, -54.5], style: 'curtain', bay: 1.3, win: [1.3, 2.3], sill: 0.4, band: 0.3 }] }, // its glazed side
  // Davidson Conference Center: tan brick, tall glass slots, white roof overhang
  'usc/DCC': { wall: '#C38E70', trim: '#EAE5D9', frame: '#4A4A4A', style: 'slot', floor: 4.2, bay: 4.0, win: [1.0, 3.8], sill: 0.2, base: 0.3, cornice: 0.8, lintel: 0, recess: 0.8 },
  // Galen Center: red brick with cream stone bands and tall slots
  'usc/GEC': { preset: 'revival', wall: '#B5603F', style: 'slot', floor: 5.0, bay: 3.0, win: [0.8, 4.0], panes: [1, 3], band: 0.8, groundHeight: 4.0, groundTrim: true, base: 1.0, cornice: 1.4 },
  // Galen Athletic Pavilion: board-formed concrete below tan panels
  'usc/GAP': { preset: 'concrete', wall: '#C2B097', style: 'none', groundHeight: 4.0, groundTrim: true, trim: '#B9B6AE' },
  // University Gardens Building: cream plaster, dark awnings and shop windows
  'usc/UGB': { preset: 'stucco', wall: '#EEE7D6', frame: '#55595C', floor: 4.0, bay: 3.4, win: [2.8, 1.6], panes: [2, 1], groundHeight: 4.2, ground: 'storefront' },
  // --- McCarthy Quad edge, Figueroa and the north-east ---
  // Pardee and Marks towers: orange-red brick ends and white concrete window bays
  'usc/PTD': { preset: 'midBrick', wall: '#B9603F', trim: '#ECE9E2', frame: '#ECE9E2', style: 'square', floor: 3.0, bay: 3.2, win: [2.2, 1.6], panes: [2, 1], band: 0.45, groundHeight: 4.0, ground: 'storefront' },
  'usc/DMT': { preset: 'midBrick', wall: '#B9603F', trim: '#ECE9E2', frame: '#ECE9E2', style: 'square', floor: 3.0, bay: 3.2, win: [2.2, 1.6], panes: [2, 1], band: 0.45, groundHeight: 4.0, ground: 'storefront' },
  // Figueroa Building: plain red brick, steel window bands with a concrete ledge
  'usc/FIG': { preset: 'midBrick', wall: '#B0624A', trim: '#B3AFA4', frame: '#CFCFC9', glass: '#74828A', style: 'square', floor: 4.0, bay: 5.5, win: [4.0, 0.9], sill: 0.9, panes: [4, 1], groundHeight: 3.3, ground: 'blank', band: 0.2, base: 0, cornice: 0.1, lintel: 0,
    faces: [
      { facing: 118, within: 30, bay: 6.1, win: [4.8, 0.9] },
      { facing: 298, within: 30, style: 'none', band: 0, ground: 'tall', groundBay: 4.2, groundWin: [0.95, 2.3], sill: 0.1, panes: [2, 3], frame: '#3A3D40', glass: '#2E343B' },
      { facing: 28, within: 30, style: 'none', band: 0 },
    ] },
  // USC restaurant pavilion: tan block and glass under a broad roof
  'usc/UHR': { preset: 'stucco', wall: '#D9C6A8', frame: '#4F5559', style: 'curtain', bay: 2.0, win: [2.0, 2.6], sill: 0.4, floor: 3.8, ground: 'same' },
  // Tyler Building: white plaster with a long low wall of red brick in front
  'usc/TYL': { preset: 'stucco', wall: '#EBE8E1', frame: '#5A5F63', style: 'slot', floor: 3.6, bay: 3.0, win: [0.6, 2.6] },
  // USC Hotel: cream concrete tower with long window bands between white piers
  'usc/USH': { preset: 'concrete', wall: '#E3D8C4', trim: '#EFEBE3', frame: '#5A5F63', style: 'ribbon', floor: 2.9, bay: 3.4, win: [3.4, 1.4], sill: 0.8, panes: [2, 1], groundHeight: 4.4, ground: 'storefront' },
  // Credit Union: red brick over cream stone, with a stone top floor and blue glass
  'usc/CUB': { preset: 'revival', wall: '#A8523E', glass: '#45607A', style: 'square', floor: 3.6, bay: 2.8, win: [1.6, 2.0], panes: [1, 1], groundHeight: 4.0, groundTrim: true, cornice: 2.6 },
  // Tuscany apartments: grey plaster with white bands and arched balconies, a brick base with shops
  'usc/TUS': { preset: 'stucco', wall: '#A4A6A5', trim: '#ECEBE7', frame: '#EEEDE9', style: 'sash', floor: 3.1, bay: 3.2, win: [1.3, 1.7], groundHeight: 4.4, ground: 'storefront', groundTrim: true },
  // Shrine Auditorium: Moorish pink-tan plaster, arcades of round-headed windows
  'usc/SHR': { preset: 'stucco', wall: '#E3C4A8', trim: '#EAD7C2', frame: '#5C4E42', style: 'arched', floor: 6.0, bay: 3.2, win: [1.4, 2.8], panes: [1, 2], groundHeight: 6.5, ground: 'arched', groundWin: [2.8, 4.8], base: 0.6, cornice: 1.4 },
  // University Gateway: brown-red brick with cream bays and blue glass, shops at the walk
  'usc/UGW': { preset: 'revival', wall: '#9C5641', glass: '#4E6378', style: 'square', floor: 3.1, bay: 3.0, win: [1.7, 1.6], panes: [2, 1], groundHeight: 4.6, ground: 'storefront', cornice: 0.8 },
  // --- West of campus: houses, apartments and parking ---
  // Royal Street parking structure: bare concrete decks, open slots between floors
  'usc/PSD': { preset: 'concrete', wall: '#CFCBC2', frame: '#CFCBC2', glass: '#2C2E30', style: 'ribbon', floor: 3.2, bay: 8.0, win: [8.0, 1.3], sill: 1.0, panes: [1, 1], recess: 1.2, cornice: 0.3 },
  // Honors House: cream plaster, small multi-pane windows, steep roofs
  'usc/HHR': { preset: 'stucco', wall: '#E7D7B6', frame: '#EFEBE2', floor: 3.0, bay: 3.6, win: [1.3, 1.4] },
  // Severance Street house: white plaster and dark timbers over a brick base
  'usc/SSH': { preset: 'stucco', wall: '#ECE8DF', trim: '#45403B', frame: '#F2EFE8', floor: 3.0, bay: 3.0, win: [1.1, 1.4], base: 0.9 },
  // Child care centre: single storey cream plaster under a dark brown fascia
  'usc/ABA': { preset: 'stucco', wall: '#E3D4B2', trim: '#6E5442', frame: '#5C4C40', floor: 3.4, bay: 4.0, win: [2.0, 1.2], cornice: 0.5 },
  // McCulloch Townhomes: olive-grey lap siding, white trim, stone chimneys
  'usc/MCT': { preset: 'stucco', material: 'siding', wall: '#9C9A82', trim: '#ECEAE2', frame: '#EFEDE6', floor: 3.0, bay: 3.6, win: [1.0, 1.5], panes: [1, 2] },
  // Hoover Street house: brown shingle Victorian with white trim and awnings
  'usc/HSR': { preset: 'stucco', material: 'siding', wall: '#8E6650', trim: '#EFEDE6', frame: '#F1EFE9', floor: 3.2, bay: 3.0, win: [1.0, 1.7], panes: [1, 2] },
  // Century Apartments: grey-beige plaster and block, small dark windows, garage below
  'usc/CAP': { preset: 'stucco', wall: '#CFC7B5', trim: '#CFC7B5', frame: '#4E4E4E', floor: 2.9, bay: 5.0, win: [0.8, 0.9], panes: [1, 1], groundHeight: 3.2, ground: 'blank' },
  // La Sorbonne: the same grey-beige plaster, few small windows
  'usc/LAB': { preset: 'stucco', wall: '#D3CEC4', trim: '#D3CEC4', frame: '#4E4E4E', floor: 2.9, bay: 5.0, win: [0.8, 1.0], panes: [1, 1] },
  // McClintock apartments: cream plaster, balconies with white rails
  'usc/MCK': { preset: 'stucco', wall: '#E7DFCB', floor: 2.9, bay: 3.4, win: [1.6, 1.3], panes: [2, 1] },
  // University Village shops: red brick, cream stone piers and Gothic gables, tall windows
  'usc/UVO': { preset: 'revival', wall: '#A85B42', floor: 3.7, bay: 3.2, win: [1.6, 2.6], sill: 0.6, panes: [2, 3], base: 0.5, cornice: 0.5 },
  // Terrace Apartments: cream textured plaster over a white garden wall
  'usc/TSA': { preset: 'stucco', wall: '#E5DCC8', floor: 2.9, bay: 3.4, win: [1.4, 1.2], panes: [2, 1] },
  // True Light church building: white plaster, tall black-framed windows
  'usc/GTL': { preset: 'stucco', wall: '#EFEDE8', trim: '#F4F3EF', frame: '#2C2C2C', glass: '#30353B', floor: 4.0, bay: 3.2, win: [1.1, 2.4], panes: [1, 2] },
  // Alpha Delta Chi: craftsman bungalow, olive-tan siding, white sash bands
  'usc/ADX': { preset: 'stucco', material: 'siding', wall: '#8C8464', trim: '#EDEBE3', frame: '#EFEDE6', floor: 3.2, bay: 2.6, win: [1.0, 1.4], panes: [1, 2] },
  // Royal Street cottage: cream plaster and siding behind the fence
  'usc/RYL': { preset: 'stucco', wall: '#ECE5D1', floor: 3.0, bay: 3.2, win: [1.1, 1.4] },
  // Sunset and Regent apartments: white plaster over open carports
  'usc/SUN': { preset: 'stucco', wall: '#EEEDE8', frame: '#E9E7E0', floor: 2.9, bay: 3.6, win: [1.6, 1.2], panes: [2, 1], groundHeight: 2.6, ground: 'storefront', groundWin: [3.2, 2.3] },
  'usc/RGA': { preset: 'stucco', wall: '#EEEDE8', frame: '#E9E7E0', floor: 2.9, bay: 3.6, win: [1.6, 1.2], panes: [2, 1], groundHeight: 2.6, ground: 'storefront', groundWin: [3.2, 2.3] },
  // Belaire Apartments: orange plaster, grey trim bands and window surrounds
  'usc/BAA': { preset: 'stucco', wall: '#D69A5E', trim: '#A6A398', frame: '#F1EFEA', style: 'arched', floor: 3.0, bay: 3.0, win: [1.1, 1.6], panes: [2, 3], band: 0.3, cornice: 0.4 },
  // Thirtieth Street houses: white plaster with black-framed windows; the brick plant room beside the walk
  'usc/TST': { preset: 'stucco', wall: '#F0EFEB', frame: '#2F3133', floor: 3.4, bay: 3.2, win: [1.3, 1.5], panes: [2, 2], base: 0.6 },
  'usc/TSH': { preset: 'midBrick', wall: '#AE5E45', trim: '#C9B79A', frame: '#2E2E2E', glass: '#2A2B2D', style: 'square', floor: 7.3, bay: 5.0, win: [1.6, 1.8], sill: 2.2, panes: [1, 1], base: 0.9, cornice: 0.3 },
  // McClintock apartments: cream plaster and balconies
  'usc/MCO': { preset: 'stucco', wall: '#E7DFCB', floor: 2.9, bay: 3.4, win: [1.6, 1.3], panes: [2, 1] },
  // Gamma Epsilon Omega: red plaster upper storey, white below, white window frames
  'usc/AGO': { preset: 'stucco', wall: '#B5473F', frame: '#F1EFEA', floor: 3.0, bay: 2.6, win: [1.5, 1.3], panes: [3, 1], groundHeight: 3.0, groundTrim: true, trim: '#ECEAE4' },
  // Cardinal 'n' Gold: new light grey plaster and panels, dark window frames
  'usc/CNG': { preset: 'stucco', wall: '#D9D6CF', frame: '#3C3F42', glass: '#3E4954', floor: 3.1, bay: 3.4, win: [1.8, 1.6], panes: [2, 1], groundHeight: 3.2, ground: 'blank', groundTrim: true, trim: '#56595C' },
  // Royal Street House: grey craftsman siding, white trim
  'usc/RYT': { preset: 'stucco', material: 'siding', wall: '#8F918C', trim: '#ECEBE6', frame: '#EFEEE9', floor: 3.2, bay: 2.8, win: [1.0, 1.4], panes: [1, 2] },
  // Habitat, Pisa, Roma, Chez Ronnee, Bungalows: tan and buff plaster apartments with tile roofs
  'usc/HAS': { preset: 'stucco', wall: '#D8C59C', frame: '#EAE4D6', floor: 2.9, bay: 3.4, win: [1.5, 1.3], panes: [2, 1] },
  'usc/PIA': { preset: 'stucco', wall: '#E3DCB4', frame: '#3E3A36', floor: 2.9, bay: 3.4, win: [1.4, 1.3], panes: [2, 1] },
  'usc/ROM': { preset: 'stucco', wall: '#C8A87C', trim: '#5C5650', frame: '#4A4642', floor: 2.9, bay: 3.6, win: [1.4, 1.3], panes: [2, 1], base: 1.0 },
  'usc/CHE': { preset: 'stucco', wall: '#D5BE92', trim: '#8B7A62', frame: '#E8E2D4', floor: 2.9, bay: 3.4, win: [1.5, 1.3], panes: [2, 1], groundHeight: 2.6, ground: 'storefront', groundWin: [3.0, 2.2] },
  'usc/BUN': { preset: 'stucco', wall: '#D2B07C', trim: '#9A5442', frame: '#5A5450', floor: 2.9, bay: 3.2, win: [1.0, 1.4], panes: [1, 2], base: 0.9 },
  // Shrine Place Apartments: cream plaster, round-headed windows
  'usc/SPA': { preset: 'stucco', wall: '#E9DFC9', frame: '#6B5A48', style: 'arched', floor: 3.4, bay: 3.0, win: [0.9, 1.8], panes: [1, 2] },
  // Child care centre (second building): beige plaster, brown fascia
  'usc/ABX': { preset: 'stucco', wall: '#DCCDB0', trim: '#7A6450', frame: '#5C4C40', floor: 3.4, bay: 4.0, win: [2.0, 1.2], cornice: 0.5 },
  // Temporary Research Facility: a cluster of trailers, tan grooved siding, dark brown toward Jefferson; courts and west ends unseen
  'usc/TRF': { material: 'metal', wall: '#C2A083', trim: '#5E534B', frame: '#DAD7CE', glass: '#46525A', style: 'sash', floor: 3.8, groundHeight: 2.9, bay: 6.2, win: [1.2, 1.5], sill: 1.3, panes: [1, 1], base: 0.2, cornice: 0.12, band: 0.15, lintel: 0.1, recess: 0.4, faces: [{ facing: 0, within: 30, region: [-445, -521, -441, -518], wall: '#5A4B44', bay: 12.3, win: [1.1, 1.3], sill: 1.35, band: 0 }, { facing: 0, within: 30, region: [-530, -521, -420, -518], wall: '#5A4B44', style: 'none', band: 0 }, { facing: 180, within: 30, region: [-458, -468, -454, -465], bay: 9.2 }, { facing: 90, within: 45, style: 'none' }, { facing: 270, within: 45, style: 'none' }] },
  // Jefferson Boulevard structure: concrete columns and bands over open decks, brown bars at the walk, ribbed fascia, brick stair corners
  'usc/PSB': { preset: 'concrete', wall: '#D2CFC9', trim: '#BDBAB3', frame: '#5B4A42', glass: '#37383A', style: 'square', floor: 3.1, bay: 5.4, win: [4.85, 1.65], sill: 1.4, panes: [1, 1], recess: 1.0, groundHeight: 3.2, ground: 'storefront', groundWin: [4.85, 2.6], base: 0.2, cornice: 1.5,
    faces: [
      { region: [-428, -460, -423, -451], material: 'brick', wall: '#A9583C', style: 'none', ground: 'same', base: 0, cornice: 0.3 },
      { region: [-317, -483, -311, -476], material: 'brick', wall: '#A9583C', style: 'none', ground: 'same', base: 0, cornice: 0.3 },
      { region: [-395, -521, -388, -516], material: 'brick', wall: '#A9583C', style: 'none', ground: 'same', base: 0, cornice: 0.3 },
      { region: [-352, -418, -344, -412], material: 'brick', wall: '#A9583C', style: 'none', ground: 'same', base: 0, cornice: 0.3 },
      { facing: 298, within: 30, bay: 9.6, win: [8.95, 1.65], groundWin: [8.95, 2.6] },
    ] },
  // Facilities Trailer One: low tan service building with a thin dark roof edge; east and south walls unseen
  'usc/FTO': { material: 'stucco', wall: '#BFA084', trim: '#5E4F42', style: 'none', floor: 5, base: 0, cornice: 0.25, lintel: 0, faces: [{ facing: 270, within: 20, style: 'square', bay: 4, win: [1.2, 1.6], sill: 1.8, panes: [1, 1], frame: '#4A4038', glass: '#3C444B', recess: 0.5 }] },
  // Zone Management Trailer: beige panel trailer with a thin dark eave; only the south wall has been seen
  'usc/ZMT': { material: 'concrete', wall: '#CDBCA6', trim: '#7A6E62', frame: '#4A4642', glass: '#3A4450', style: 'none', floor: 4.0, base: 0, cornice: 0.15, lintel: 0, recess: 0.4, faces: [{ facing: 180, within: 30, style: 'square', bay: 4.6, win: [1.5, 1.2], sill: 1.6, panes: [1, 1] }] },
  // --- Parking structures: open decks read as dark bands ---
  // Shrine structure: red brick and cream stone courses, Gothic arches at the walk
  'usc/SHP': { preset: 'revival', wall: '#A0583F', glass: '#3A3A38', frame: '#C9C6BE', style: 'ribbon', floor: 3.2, bay: 5.2, win: [4.6, 1.5], sill: 1.0, panes: [3, 1], band: 0.35, groundHeight: 6.0, ground: 'arched', groundWin: [2.4, 4.6], groundTrim: true },
  // Downey Way structure: pale concrete decks with brick stair towers
  'usc/PSA': { preset: 'concrete', wall: '#DDD8CD', frame: '#DDD8CD', glass: '#3A3C3E', style: 'ribbon', floor: 3.0, bay: 8.0, win: [8.0, 1.4], sill: 0.9, panes: [1, 1], recess: 1.2 },
  // McCarthy Way structure: orange-red brick with long horizontal slots
  'usc/PSX': { preset: 'midBrick', wall: '#B35A3F', frame: '#B35A3F', glass: '#3C302C', floor: 3.0, bay: 8.0, win: [8.0, 1.25], sill: 1.0, panes: [1, 1], recess: 0.9 },
  // Figueroa and Flower structures: brick piers and cream spandrels over a two-storey cream stone base with vine slots
  'usc/EPS': { preset: 'revival', wall: '#A3604B', frame: '#E6DAC0', glass: '#3C3C3A', style: 'ribbon', floor: 3.2, bay: 6.4, win: [5.4, 1.4], sill: 0.8, panes: [1, 1], groundHeight: 7.0, groundTrim: true, ground: 'tall', groundWin: [1.0, 5.8], groundBay: 3.2, cornice: 0.8 },
  'usc/PSO': { preset: 'revival', wall: '#A3604B', frame: '#E6DAC0', glass: '#3C3C3A', style: 'ribbon', floor: 3.2, bay: 6.4, win: [5.4, 1.4], sill: 0.8, panes: [1, 1], groundHeight: 7.0, groundTrim: true, ground: 'tall', groundWin: [1.0, 5.8], groundBay: 3.2, cornice: 0.8 },
  // --- Exposition Park ---
  // Natural History Museum: white plaster boxes and glass pavilions all round, with
  // the 1913 building at the east end in dark red brick over a rusticated base,
  // cream stone trim and tall round-headed windows
  'way/407373025': { preset: 'stucco', wall: '#EAE6DC', trim: '#F1EEE7', frame: '#5D6266', style: 'none', floor: 6.0, bay: 8.0, base: 0.3, cornice: 0.6,
    faces: [
      { region: [-248, 320, -200, 445], wall: '#9A5D47', material: 'brick', trim: '#D8C7A6', frame: '#E8E1D0', style: 'arched', floor: 5.5, bay: 4.2, win: [1.6, 3.0], panes: [2, 4], groundHeight: 4.6, ground: 'arched', groundWin: [1.4, 1.6], groundTrim: false, base: 1.2, cornice: 1.4, lintel: 0.2 },
      { region: [-345, 355, -320, 366], facing: 0, within: 60, material: 'glass', wall: '#93A0A8', frame: '#C8CCCE', glass: '#5A6B78', style: 'curtain', floor: 4.0, bay: 1.8, win: [1.8, 4.0], sill: 0 },
    ] },
  // California Science Center: salmon plaster panels with grey metal fins; on the
  // north the kept 1912 front of striped brick and stone with an arcade of tall arched windows
  'way/407373715': { preset: 'stucco', wall: '#D9A383', trim: '#9EA2A4', frame: '#8C9195', glass: '#56646F', style: 'slot', floor: 6.0, bay: 6.0, win: [0.9, 5.0], sill: 0.6, base: 0.4, cornice: 0.6,
    faces: [{ facing: 0, within: 40, region: [-115, 460, -5, 480], material: 'striped', wall: '#A26A52', stripes: [1.0, 0.26], trim: '#D8C6A6', frame: '#4B4A48', style: 'none', floor: 14.0, groundHeight: 13.0, ground: 'arched', groundWin: [3.6, 7.6], groundBay: 6.2, groundTrim: false, panes: [3, 5], base: 1.2, cornice: 1.6 }] },
  // IMAX block: salmon terracotta tiles (with a purple diagonal pattern), no windows
  'way/407373313': { material: 'stone', wall: '#C88E6C', trim: '#A9A9A6', style: 'none', floor: 6.0, base: 1.0, cornice: 0.3, stripes: [0.9, 0.6] },
  // Lorsch Family Pavilion: copper steel frame and glass
  'way/79874654': { preset: 'glassBox', wall: '#A9694E', frame: '#A9694E', floor: 6.0, bay: 4.0, win: [3.6, 5.6], sill: 0.2 },
  // Air and Space gallery: grey plaster, blank
  'way/407372905': { preset: 'stucco', wall: '#BFC2C2', trim: '#C9CBCB', style: 'none', floor: 6.0, base: 0.2, cornice: 0.2 },
  // Samuel Oschin Air and Space Center: brushed steel cladding over a glass entrance
  'way/1580039186': { material: 'metal', wall: '#B8BCBF', trim: '#9DA1A4', frame: '#3A3E42', glass: '#4E5D6A', style: 'none', floor: 6.0, groundHeight: 5.0, ground: 'storefront', groundWin: [2.4, 4.4], base: 0, cornice: 0, lintel: 0 },
  // Science Center School: board concrete and aluminium louvres over a planted bank
  'way/407372683': { preset: 'concrete', wall: '#CDCDCB', frame: '#A7ABAE', glass: '#6E767C', style: 'ribbon', floor: 4.2, bay: 4.0, win: [4.0, 2.4], panes: [8, 1] },
  // Wallis Annenberg Building (the 1913 armory): red brick, cream stone base and trim, white sash
  'way/408538433': { preset: 'revival', wall: '#9C5543', frame: '#EFEBE2', floor: 4.2, bay: 3.6, win: [1.2, 2.2], panes: [2, 2], base: 1.5, cornice: 1.0 },
  // California African American Museum: white concrete, a deep portico of square piers
  'way/407373012': { preset: 'concrete', wall: '#E7E4DD', trim: '#EFEDE8', style: 'none', floor: 7.0, groundHeight: 4.6, ground: 'storefront', groundWin: [5.0, 3.6], groundBay: 7.0, cornice: 1.2 },
  // BMO Stadium: grey concrete outer wall and buttresses under the white canopy
  'relation/10070751': { preset: 'concrete', wall: '#B9B7B1', style: 'none', floor: 5.0, base: 0, cornice: 0.4 },
  // --- Named buildings around campus ---
  // Icon Plaza: white plaster with red-brick bays, shops along the street
  'relation/6095457': { preset: 'stucco', wall: '#EEEDEA', trim: '#B5634A', frame: '#4C5054', floor: 3.1, bay: 3.2, win: [1.3, 1.6], panes: [1, 2], groundHeight: 4.6, ground: 'storefront', groundTrim: true },
  // Hillel: cream plaster and a red box, broad glass at the street
  'way/642012574': { preset: 'stucco', wall: '#E6D7B6', frame: '#3E3E3E', floor: 4.0, bay: 4.0, win: [2.6, 2.0], panes: [2, 1] },
  // Fire Station 15: red brick, cream stone trim, red tile roof
  'way/642013507': { preset: 'revival', wall: '#A0523F', floor: 4.0, bay: 3.6, win: [1.3, 1.8], panes: [2, 2], groundHeight: 4.6, ground: 'storefront', groundWin: [3.2, 3.8], groundTrim: true },
  // SSCI building: red-brown brick, square windows in cream frames
  'way/642295733': { preset: 'revival', wall: '#A3624B', style: 'square', floor: 3.6, bay: 3.2, win: [1.6, 1.5], panes: [2, 2], base: 0.4, cornice: 0.6 },
  // Nupac Apartments: light grey plaster, dark window frames
  'way/407613034': { preset: 'stucco', wall: '#D6D4CE', frame: '#3A3D40', floor: 3.0, bay: 3.4, win: [1.8, 1.4], panes: [2, 1] },
  // Jessie L. Terry Manor: red-painted brick between grey plaster stair towers
  'way/407079518': { preset: 'midBrick', wall: '#AE5A42', trim: '#B8B6B0', frame: '#ECEAE4', style: 'square', floor: 2.9, bay: 3.0, win: [1.4, 1.2], panes: [2, 1] },
  // Mail Stop and Card Services: red brick with dark storefronts
  'way/540931883': { preset: 'midBrick', wall: '#A4523C', frame: '#34383C', style: 'square', floor: 3.8, bay: 3.4, win: [1.6, 1.6], groundHeight: 4.2, ground: 'storefront' },
};

// Off-campus streets: buildings with no photo profile of their own get one of
// these by kind, as the 2 December panoramas show the neighbourhood. North and
// west of campus the houses are 1900s to 1920s craftsman and Victorian
// clapboard or plaster bungalows on raised foundations; the apartments are
// plaster boxes from the 1950s on, with aluminium sliders. Each building picks
// a variant from its id, so a street mixes colors the way the real one does.
const HOUSE = { material: 'siding', trim: '#ECEAE3', frame: '#F0EEE8', glass: '#3C4652', style: 'sash', floor: 3.1, bay: 2.8, win: [1.0, 1.5], sill: 0.9, panes: [1, 2], base: 0.7, cornice: 0.25, lintel: 0.12, recess: 0.45 };
const BUNGALOW = { ...HOUSE, material: 'stucco', lintel: 0, base: 0.5 };
const FLATS = { material: 'stucco', trim: '#E9E6DF', frame: '#C9CBCB', glass: '#3E4954', style: 'square', floor: 2.9, bay: 3.4, win: [1.7, 1.2], sill: 1.0, panes: [2, 1], base: 0.3, cornice: 0.3, lintel: 0, recess: 0.35 };
const SHOPS = { material: 'stucco', trim: '#DCD6CA', frame: '#3E4246', glass: '#3E4954', style: 'square', floor: 3.4, bay: 3.6, win: [1.6, 1.4], sill: 1.0, panes: [2, 1], base: 0.3, cornice: 0.6, lintel: 0, recess: 0.4, groundHeight: 4.2, ground: 'storefront' };
export const STREET_FACADES = {
  house: ['#9C9A82', '#8C8464', '#8F918C', '#8E6650', '#E9E4D6', '#7F8C8E', '#B9A47E', '#6E7A6A'].map((wall) => ({ ...HOUSE, wall })),
  bungalow: ['#ECE5D1', '#E7D7B6', '#D8C59C', '#EEEDE8', '#E3C9B4', '#DCD3C0'].map((wall) => ({ ...BUNGALOW, wall })),
  flats: ['#EEEDE8', '#E5DCC8', '#D6D4CE', '#E3D3B0', '#CFC7B5', '#E9DFC9', '#D9C59E'].map((wall) => ({ ...FLATS, wall })),
  shops: ['#E6DFD0', '#D9CDB6', '#CFC8BA', '#E9E4DA'].map((wall) => ({ ...SHOPS, wall })),
};
const RESIDENTIAL = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'residential', 'apartments']);
const COMMERCIAL = new Set(['commercial', 'retail']);

// The street facade for an OSM building with no profile of its own, or null
// (area: the footprint in square meters; a small untagged building is a house)
export function streetFacade(id, tags, area = Infinity) {
  const kind = tags.building;
  let family = null;
  if (COMMERCIAL.has(kind)) family = 'shops';
  else if (RESIDENTIAL.has(kind) || (kind === 'yes' && !tags.name && !tags.amenity && area < 400)) {
    const year = parseInt(tags.start_date, 10);
    const units = parseInt(tags['building:units'], 10) || 1;
    const old = year > 0 ? year < 1940 : units <= 4;
    family = !old || units > 6 ? 'flats' : null;
    if (!family) family = hashOf(id) % 3 === 0 ? 'bungalow' : 'house';
  }
  if (!family) return null;
  const variants = STREET_FACADES[family];
  const k = hashOf(id) % variants.length;
  return { key: `street:${family}:${k}`, profile: variants[k], pitched: family === 'house' || family === 'bungalow', shingle: family === 'house' };
}
function hashOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) % 1000003;
}
