// The list of hand-built landmarks. buildings.js asks this file which
// building records to hand over instead of drawing them automatically.
import { buildDoheny } from './doheny.js';
import { buildBovard } from './bovard.js';
import { buildTutor } from './tutor.js';
import { buildHeritage } from './heritage.js';
import { MONUMENTS } from './monuments.js';
import { buildDmc } from './dmc.js';
import { buildBirnkrant } from './birnkrant.js';
import { buildLeavey } from './leavey.js';
import { buildNewNorth } from './newnorth.js';
import { buildFertitta } from './fertitta.js';
import { buildAlumniHouse } from './alumni-house.js';
import { buildDauterive, buildDauteriveArcade } from './dauterive.js';
import { buildMichelson } from './michelson.js';
import { buildAnnenbergHall } from './annenberg-hall.js';
import { buildAnnenbergSchool } from './annenberg-school.js';
import { buildWaitePhillips } from './waite-phillips.js';
import { buildLaw } from './law.js';
import { buildIovineYoung } from './iovine-young.js';
import { buildMcCarthyStructure } from './mccarthy-structure.js';
import { buildStudentUnion } from './student-union.js';
import { buildGerontology } from './gerontology.js';
import { buildStonier } from './stonier.js';
import { buildTutorHall } from './tutor-hall.js';
import { buildSampleHall } from './sample-hall.js';
import { buildRappEngineering } from './rapp-engineering.js';
import { buildVivianHall } from './vivian-hall.js';
import { buildInteractiveMedia } from './interactive-media.js';
import { buildCinemaSca } from './cinema-sca.js';
import { buildCinemaScb } from './cinema-scb.js';
import { buildCinemaScc } from './cinema-scc.js';
import { buildMcKayCenter } from './mckay-center.js';
import { buildReligiousCenter } from './religious-center.js';
import { buildCinemaScx } from './cinema-scx.js';
import { buildRedstoneStages } from './redstone-stages.js';
import { buildSchoenfeldHall } from './schoenfeld-hall.js';
import { buildMusicComplex } from './music-complex.js';
import { buildUniversityClub } from './university-club.js';
import { buildRamoHall } from './ramo-hall.js';
import { buildRaubenheimer } from './raubenheimer.js';
import { buildScoringStage } from './scoring-stage.js';
import { buildBingTheatre } from './bing-theatre.js';
import { buildKaprielian } from './kaprielian.js';
import { buildBoothFerris } from './booth-ferris.js';
import { buildSocialWorkCenter } from './social-work-center.js';
import { buildMontgomeryRossFisher } from './montgomery-ross-fisher.js';
import { buildIraniHall } from './irani-hall.js';
import { buildRoyalStructure } from './royal-structure.js';
import { buildTaperHall } from './taper-hall.js';
import { buildNorrisCinema } from './norris-cinema.js';
import { buildGinsburg } from './ginsburg.js';
import { buildSeeleyMudd } from './seeley-mudd.js';
import { buildPhysicalEducation } from './physical-education.js';
import { buildDavidson } from './davidson.js';
import { buildDowneyStructure } from './downey-structure.js';
import { buildSalvatoriLetters } from './salvatori-letters.js';
import { buildDenney } from './denney.js';
import { buildBookstore } from './bookstore.js';
import { buildHedcoNeurosciences } from './hedco-neurosciences.js';
import { buildOlinHall } from './olin-hall.js';
import { buildPardeeTower } from './pardee-tower.js';
import { buildStablerHall } from './stabler-hall.js';
import { buildNeely } from './neely.js';
import { buildFigueroa } from './figueroa.js';
import { buildLokerHydrocarbon } from './loker-hydrocarbon.js';
import { buildHancock } from './hancock.js';
import { buildStaufferLecture } from './stauffer-lecture.js';
import { buildSeaverLibrary } from './seaver-library.js';
import { buildSeaverCenter } from './seaver-center.js';
import { buildOrganicChemistry } from './organic-chemistry.js';
import { buildMarksTower } from './marks-tower.js';
import { buildHughesEeb } from './hughes-eeb.js';
import { buildAhmansonTower } from './ahmanson-tower.js';
import { buildParksideApartments } from './parkside-apartments.js';
import { buildElectronMicroscopy } from './electron-microscopy.js';
import { buildStaufferHall } from './stauffer-hall.js';
import { buildSalvatoriCS } from './salvatori-cs.js';
import { buildAhmanson } from './ahmanson.js';
import { buildParksideInternational } from './parkside-international.js';
import { buildZumberge } from './zumberge.js';
import { buildTownGown } from './town-gown.js';
import { buildHubbard } from './hubbard.js';
import { buildAccounting } from './accounting.js';
import { buildWatt } from './watt.js';
import { buildLewisHall } from './lewis-hall.js';
import { buildPowellHall } from './powell-hall.js';
import { buildHarris } from './harris.js';
import { buildBridgeHall } from './bridge-hall.js';
import { buildPopovich } from './popovich.js';
import { buildMuddHall } from './mudd-hall.js';
import { buildParksideResidential } from './parkside-residential.js';
import { buildHoffman } from './hoffman.js';
import { buildBloom } from './bloom.js';
import { CAMPUS_FENCE_SITES } from './campus-fence.js';
import { DMC_GLOBE_SITES } from './dmc-globe.js';
import { CINEMA_BUILDINGS, CINEMA_SITES } from './cinema.js';
import { ATHLETICS_BUILDINGS, ATHLETICS_SITES } from './athletics.js';
import { VILLAGE_BUILDINGS, VILLAGE_SITES } from './village.js';
import { ROW_HOUSES } from './row-houses.js';
import { buildColiseum } from './coliseum.js';
import { SUNKEN_SITES } from './sunken.js';
import { buildBmo } from './bmo.js';
import { PERGOLA_SITES } from './pergola.js';
import { buildEverybodysKitchen } from './everybodys-kitchen.js';
import { PHILLIPS_ARCADE_SITES } from './phillips-arcade.js';
import { GARDEN_SCULPTURE_SITES } from './garden-sculptures.js';

// Buildings rebuilt by hand, keyed by the id of the record they replace.
// Each builder receives { layers, record, index } and may return
// { height, collision } to correct the height or the walk-blocking outline.
export const LANDMARK_BUILDINGS = {
  'usc/DML': buildDoheny,
  'usc/ADM': buildBovard,
  'usc/TCC': buildTutor,
  'usc/HER': buildHeritage,
  'usc/DMC': buildDmc,
  'usc/BSR': buildBirnkrant,
  'usc/LVL': buildLeavey,
  'usc/EVK': buildNewNorth,
  'usc/EVK/dining': buildEverybodysKitchen,
  'usc/JFF': buildFertitta,
  'usc/ALM': buildAlumniHouse,
  'usc/VPD': buildDauterive,
  'way/442277392': buildDauteriveArcade,
  'usc/BFC': buildBloom,
  'usc/MCB': buildMichelson,
  'usc/ANN': buildAnnenbergHall,
  'usc/ASC': buildAnnenbergSchool,
  'usc/WPH': buildWaitePhillips,
  'usc/LAW': buildLaw,
  'usc/IYH': buildIovineYoung,
  'usc/PSX': buildMcCarthyStructure,
  'usc/STU': buildStudentUnion,
  'usc/GER': buildGerontology,
  'usc/STO': buildStonier,
  'usc/RTH': buildTutorHall,
  'usc/SKS': buildSampleHall,
  'usc/RRB': buildRappEngineering,
  'usc/VHE': buildVivianHall,
  'usc/JMC': buildMcKayCenter,
  'usc/URC': buildReligiousCenter,
  'usc/AES': buildSchoenfeldHall,
  'usc/TMC': buildMusicComplex,
  'usc/KSH': buildUniversityClub,
  'usc/RHM': buildRamoHall,
  'usc/MUS': buildRaubenheimer,
  'usc/JWS': buildScoringStage,
  'usc/BIT': buildBingTheatre,
  'usc/KAP': buildKaprielian,
  'usc/BMH': buildBoothFerris,
  'usc/SWC': buildSocialWorkCenter,
  'usc/MRF': buildMontgomeryRossFisher,
  'usc/RRI': buildIraniHall,
  'usc/PSD': buildRoyalStructure,
  'usc/THH': buildTaperHall,
  'usc/NCT': buildNorrisCinema,
  'usc/GCS': buildGinsburg,
  'usc/SGM': buildSeeleyMudd,
  'usc/PED': buildPhysicalEducation,
  'usc/DCC': buildDavidson,
  'usc/PSA': buildDowneyStructure,
  'usc/GFS': buildSalvatoriLetters,
  'usc/DRB': buildDenney,
  'usc/BKS': buildBookstore,
  'usc/HNB': buildHedcoNeurosciences,
  'usc/OHE': buildOlinHall,
  'usc/PTD': buildPardeeTower,
  'usc/LJS': buildStablerHall,
  'usc/PCE': buildNeely,
  'usc/FIG': buildFigueroa,
  'usc/LHI': buildLokerHydrocarbon,
  'usc/AHF': buildHancock,
  'usc/SLH': buildStaufferLecture,
  'usc/SSL': buildSeaverLibrary,
  'usc/SSC': buildSeaverCenter,
  'usc/OCW': buildOrganicChemistry,
  'usc/DMT': buildMarksTower,
  'usc/EEB': buildHughesEeb,
  'usc/ACX': buildAhmansonTower,
  'usc/PKS': buildParksideApartments,
  'usc/CEM': buildElectronMicroscopy,
  'usc/SHS': buildStaufferHall,
  'usc/SAL': buildSalvatoriCS,
  'usc/ACB': buildAhmanson,
  'usc/IRC': buildParksideInternational,
  'usc/ZHS': buildZumberge,
  'usc/TGF': buildTownGown,
  'usc/JHH': buildHubbard,
  'usc/ACC': buildAccounting,
  'usc/WAH': buildWatt,
  'usc/RGL': buildLewisHall,
  'usc/PHE': buildPowellHall,
  'usc/HAR': buildHarris,
  'usc/BRI': buildBridgeHall,
  'usc/JKP': buildPopovich,
  'usc/MHP': buildMuddHall,
  'usc/PRB': buildParksideResidential,
  'usc/HOH': buildHoffman,
  ...VILLAGE_BUILDINGS,
  ...CINEMA_BUILDINGS,
  // After CINEMA_BUILDINGS, which also lists these
  'usc/SCE': buildRedstoneStages,
  'usc/SCX': buildCinemaScx,
  'usc/SCA': buildCinemaSca,
  'usc/SCB': buildCinemaScb,
  'usc/SCC': buildCinemaScc,
  'usc/SCI': buildInteractiveMedia,
  ...ATHLETICS_BUILDINGS,
  ...ROW_HOUSES,
  'usc/CLS': buildColiseum,
  'relation/10070751': buildBmo,
};

// Records that a hand-built landmark draws itself, though they are not its
// parts: OpenStreetMap's BMO Stadium grandstands, which repeat the stadium's
// own outline (bmo.js builds the stands), and "Mail Stop and Card Services",
// which is only entrance canopies on the McCarthy Way Structure's west face
// (mccarthy-structure.js draws them), and the Social Work Center's west
// balcony (social-work-center.js draws it)
export const LANDMARK_ABSORBED = new Set(['relation/9106167', 'way/540931883', 'way/406924019']);
// Hand-built landmarks whose towers are still drawn from their own records,
// untouched (the Medicine Crow Center's 51 m tower)
export const LANDMARK_KEEPS_TOWERS = new Set(['usc/DMC']);

// Landmarks that are not buildings (statue pedestals, fountains, plaza
// features): [{ id, name, build({ layers, index }) }]
export const LANDMARK_SITES = [
  ...MONUMENTS,
  ...VILLAGE_SITES,
  ...CINEMA_SITES,
  ...ATHLETICS_SITES,
  ...SUNKEN_SITES,
  ...PERGOLA_SITES,
  ...PHILLIPS_ARCADE_SITES,
  ...GARDEN_SCULPTURE_SITES,
  ...DMC_GLOBE_SITES,
  ...CAMPUS_FENCE_SITES,
];
