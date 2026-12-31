// Every attribution: the line always on screen (CREDITS: the HUD, the intro, the starting map) and the
// Credits page (CREDIT_SECTIONS, shown from the intro menu: ui/credits-panel.js). Add a line for every
// outside model, data set or asset. Where a creator or license is not known, say so: nothing is invented.
// The reference photographs and documents (looked at, never drawn or shipped) are listed per image in
// credits-references.js, made from LANDMARKS.md and the packs' own records (npm run credits).
import { SURVEY_HEIGHTS, SURVEY_ROOFS } from './config.js';

// On screen at all times. mapText: the shorter form on the starting map's corner
export const CREDITS = [
  { text: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright', mapText: '© OpenStreetMap contributors' },
  { text: 'Building data: USC Facilities Planning & Management', mapText: 'USC Facilities Planning & Management' },
  // Shown only while some building actually uses the survey's roofs (see config.js)
  ...(SURVEY_HEIGHTS.length || SURVEY_ROOFS.length ? [{ text: 'Roof heights: USGS 3DEP LiDAR' }] : []),
];

export const AUTHOR = "Built and developed by Brady K '30";

// The Credits page. Each section: title, what kind of use (shown: drawn in the game; reference: looked at or
// compared, never drawn), a sentence, and entries { name, by, url, license, licenseUrl, used, links, unknown }.
// unknown: the creator, source or license is not recorded (marked as such on the page).
export const CREDIT_SECTIONS = [
  {
    id: 'data', title: 'Map and survey data', kind: 'shown',
    about: 'The campus is built from these. Everything here is drawn in the game, or decided the shape of what is.',
    entries: [
      {
        name: 'OpenStreetMap', by: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright',
        license: 'Open Database License (ODbL)', licenseUrl: 'https://opendatacommons.org/licenses/odbl/',
        used: 'Streets, paths, lawns, plazas and water; building outlines, heights and names where USC\'s own data has none; the names and shapes on the corner map and the starting map. Downloaded through the Overpass API.',
      },
      {
        name: 'USC Facilities Planning & Management GIS', by: 'USC Facilities Planning & Management', url: 'https://fpmgis.usc.edu/',
        license: 'Not recorded: the terms of these public GIS layers were not noted when they were downloaded', unknown: true,
        used: 'Building footprints and codes, door locations (where students go in and out), trees, fountains and landscape areas.',
      },
      {
        name: 'USGS 3D Elevation Program (3DEP) LiDAR', by: 'U.S. Geological Survey, The National Map',
        url: 'https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/metadata/CA_LosAngeles_B23/USGS_CA_LosAngeles_B23_Project_Report.pdf',
        license: 'Public domain (U.S. Government work); USGS asks to be credited',
        used: 'The 2023–24 Los Angeles survey (point cloud work unit CA_LosAngeles_1_B23, bare-earth terrain CA_LosAngeles_B23). Its measurements give the heights of 109 buildings, the USC Village courtyards and clock tower, the Coliseum bowl, and the houses along West 28th Street; it was also used to check positions.',
        links: [
          { text: 'Point cloud (public Entwine index)', url: 'https://usgs-lidar-public.s3.us-west-2.amazonaws.com/CA_LosAngeles_1_B23/ept.json' },
          { text: 'Terrain metadata', url: 'https://www.fisheries.noaa.gov/inport/item/80274' },
        ],
      },
      {
        name: 'USDA National Agriculture Imagery Program (NAIP), 2024', by: 'U.S. Department of Agriculture, through Microsoft Planetary Computer',
        url: 'https://catalog.data.gov/dataset/national-agriculture-imagery-program-naip-imagery',
        license: 'Public domain (U.S. Government work); USDA NAIP asks to be credited',
        used: 'One aerial photograph (tile ca_m_3411862_se_11_060_20240506, 6 May 2024) used to line the map data up and check the model. It ships with the game but is drawn only when asked for (the ?aerial inspection view).',
        links: [{ text: 'Source tile', url: 'https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/ca_m_3411862_se_11_060_20240506' }],
      },
    ],
  },
  {
    id: 'assets', title: '3D models and outside code in the game', kind: 'shown',
    about: 'Everything else you see (buildings, landmarks, trees, students, the scooter, the drone, every surface) is made in this project\'s own code. Apart from the music (below), no photographs, textures, sounds or fonts from elsewhere are used: text is in your device\'s own fonts.',
    entries: [
      {
        name: 'Statue figures', by: 'Creator not recorded', unknown: true,
        license: 'Not stated: the source file came with no author, source or license information',
        used: 'Tommy Trojan, Hecuba, Neil Armstrong, Traveler, George Tirebiter and Douglas Fairbanks: six figures taken from a supplied 3D file (usc-models.glb), cleaned up, scaled and placed on bases built here. Its provenance is recorded as unknown (LANDMARKS.md, "Statue models").',
      },
      {
        name: 'USC Village clock tower and Coliseum crowd', by: 'Author not recorded', unknown: true,
        license: 'Not stated in the package',
        used: 'Supplied as the "Village Tower Package" (trailer version 4): the clock tower\'s detailed model installed unchanged, and the Coliseum\'s first spectators and warm-up players (since redrawn; where people sit and the warm-up lanes are kept). The tower\'s proportions were estimated from photographs; the package names no photographer.',
      },
    ],
  },
  {
    id: 'music', title: 'Music', kind: 'shown',
    about: 'The opening screen\'s song, and what the marching band plays on Hahn Plaza. The band\'s music is arranged for this game from the written notes: no recording of the band or of these songs is used.',
    entries: [
      {
        name: 'It Never Rains in Southern California', by: 'Albert Hammond',
        license: 'Commercial recording; no license recorded',
        used: 'Looped on the opening screen until you press Explore campus.',
      },
      {
        name: 'Fight On; All Hail; The Cardinal and Gold', by: 'Milo Sweet and Glen Grant; Al Wesson',
        url: 'https://ark.colorado.edu/ark:/47540/t8399j4732tn',
        license: 'Published in 1928 (Melrose Bros., Chicago): out of copyright in the United States since 2024. The library\'s page carries a general rights notice',
        used: 'The notes of the band\'s songs, read from the orchestra parts scanned by the American Music Research Center, University of Colorado Boulder. The fanfare before Fight On is from the Destroy UCLA project\'s notes on the band\'s trumpet part.',
      },
      {
        name: 'Tusk', by: 'Lindsey Buckingham, 1979; arranged by Mike Story, 2009',
        license: 'Copyright NOW SOUNDS MUSIC, 1979; arrangement copyright 2009. User-supplied score; user states they have the right to use it',
        used: 'Melody from the supplied Tusk-Parts.pdf (Alfred 31650), page 1, flute/piccolo: two-bar buildup 27-28, main tune 53-60, printed repeat 53-59 and second ending 61-62. Down one octave, ties joined; game tempo 144 BPM for the printed "Very bright". Simple game harmony derived from the supplied lines.',
      },
      {
        name: 'Conquest', by: 'Alfred Newman, 1947; arranged by Robert Linn, adapted by Ken Dye and Tony Fox; revisions by Jacob Vogel, 2020 part',
        license: 'Score marked © USC Trojan Marching Band. User-supplied score; user states they have the right to use it',
        used: 'Melody from the supplied Conquest - 2020 - Flute.pdf, pages 1-2: lead-in 5, opening 6-9, build 19-23, full fortissimo theme return 25-32 and ending 37-38. Down one octave at the printed quarter = 90, ties joined. The synth guide rises from the mf opening through the f build to the ff return. Simple game harmony derived from the flute melody; accompaniment parts were not supplied.',
      },
      {
        name: 'VSCO 2 Community Edition', by: 'Versilian Studios',
        url: 'https://versilian-studios.com/vsco-community/', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        used: 'The recorded instruments that play the band\'s songs.',
      },
    ],
  },
  {
    id: 'compared', title: 'Compared and consulted, not drawn', kind: 'reference',
    about: 'Used to check or decide things. Nothing from these is copied into the game.',
    entries: [
      {
        name: 'LARIAC building outlines, 2020 release', by: 'Building data from LARIAC, County of Los Angeles, Pictometry and EagleView',
        url: 'https://www.arcgis.com/home/item.html?id=e6a1e375e12a4fe6849d896a26ec028a',
        license: 'County of Los Angeles GIS terms of use', licenseUrl: 'https://egis-lacounty.hub.arcgis.com/pages/terms-of-use',
        used: 'Compared with the campus\'s own outlines and heights to flag conflicts. No county outline is copied into the game.',
      },
      {
        name: 'Los Angeles County Assessor parcels', by: 'County of Los Angeles, Office of the Assessor',
        license: 'Read as public records; no license recorded', unknown: true,
        used: 'Addresses and years built, to tell which house on West 28th Street is which (with the county address points and LADBS permits).',
      },
      {
        name: 'Facts read as text', by: 'Various',
        used: 'Heights, dates, architects and descriptions from Wikipedia, USC Today, USC Libraries\' "Trojan iconography" guide, the Coliseum\'s venue technical guide, architects\', sculptors\' and chapter websites. Each is cited where it is used, in LANDMARKS.md.',
      },
    ],
  },
  {
    id: 'imagery', title: 'Street-level imagery (reference only)', kind: 'reference',
    about: 'Looked at to get facades, steps, arches and the lie of the ground right. None of it is in the game or published with it.',
    entries: [
      {
        name: 'Apple Maps Look Around', by: '© Apple',
        used: '368 panoramas captured on 2 December 2026 for an accuracy pass across the campus (facade colors and windows, stairs, arches, walkways, fountains, statues and benches). Kept privately.',
      },
      {
        name: 'Google Street View', by: '© Google (attribution kept in each image)',
        used: '58 screenshots from 29 stops along West 28th Street (imagery March 2025 to October 2026) and five captures round the Coliseum (March 2022 to January 2025).',
      },
    ],
  },
  {
    id: 'photos', title: 'Reference photographs and documents', kind: 'reference', references: true,
    about: 'Photographs and documents studied to model the landmarks, listed one by one with their creators, licenses and pages as recorded when they were collected. They are reference only. None is drawn in the game or published with it, whatever its license allows, and every right stays with its owner.',
  },
  {
    id: 'software', title: 'Software', kind: 'code',
    about: 'Open-source software the game runs on or was built with.',
    entries: [
      { name: 'three.js', by: 'mrdoob and three.js contributors', url: 'https://threejs.org/', license: 'MIT License', used: 'Draws the 3D campus in the browser (with its GLTF loader for the statues).' },
      { name: 'ws', by: 'Einar Otto Stangvik and contributors', url: 'https://github.com/websockets/ws', license: 'MIT License', used: 'The shared campus server\'s connections.' },
      { name: 'Vite', by: 'Evan You and Vite contributors', url: 'https://vite.dev/', license: 'MIT License', used: 'Builds the site (not shipped).' },
      { name: 'osmtogeojson', by: 'Martin Raifer', url: 'https://github.com/tyrasd/osmtogeojson', license: 'MIT License', used: 'Converts the OpenStreetMap download to map files (not shipped).' },
      {
        name: 'Survey tools', by: 'NumPy, SciPy, Shapely, pyproj, rasterio, GDAL/PROJ, laspy and lazrs developers',
        license: 'BSD (NumPy, SciPy, Shapely, rasterio, laspy) and MIT (pyproj, lazrs) licenses; GDAL and PROJ under their own open-source licenses',
        used: 'Processed the LiDAR, terrain and aerial photograph into measurements (not shipped).',
      },
    ],
  },
  {
    id: 'project', title: 'This project', kind: 'project',
    about: 'No license has been chosen for this project\'s own code and models yet.',
  },
];
