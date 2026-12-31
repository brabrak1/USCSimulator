# Landmarks: what was built, from what evidence

This file records which landmarks are hand-built, where each one's shape and
measurements came from, what is still estimated or missing, and the list of
reference photos. The photos themselves live in `reference/` (git-ignored,
never deployed); nothing from them is used as a texture.

## Status

| Landmark | Record replaced | Code file | Status |
|---|---|---|---|
| Doheny Memorial Library | `usc/DML` | `src/landmarks/doheny.js` | Built |
| Bovard Administration Building and tower | `usc/ADM` | `src/landmarks/bovard.js` | Built |
| Ronald Tutor Campus Center | `usc/TCC` | `src/landmarks/tutor.js`, `tutor-plaza.js` | Built; outdoor spaces rebuilt in Phase 8e |
| Heritage Hall | `usc/HER` | `src/landmarks/heritage.js` | Built |
| USC Village, central plaza | `usc/MHC`, `usc/CIC`, `usc/CRC`, `usc/NBC`, `usc/MRC`, plus the clock tower | `src/landmarks/village.js` | Partly built: the five buildings around the plaza and the tower only |
| Medicine Crow Center (DMC) | `usc/DMC` (its tower `way/442277391` is kept as it was) | `src/landmarks/dmc.js` | Built: wings, pavilion, roof, arch screens, deck, sunken garden. Tower unchanged |
| Birnkrant Residence Hall | `usc/BSR` | `src/landmarks/birnkrant.js` | Built |
| Leavey Library | `usc/LVL` | `src/landmarks/leavey.js` | Built; north and west walls from photographs, except the north wall's eastern third |
| Everybody's Kitchen | `usc/EVK/dining` | `src/landmarks/everybodys-kitchen.js` | Built; south front and covered walk from photographs, the end wall and roof units estimated |
| New North Residential College | `usc/EVK` | `src/landmarks/newnorth.js` | South front, its blank ends and the courtyard block's walls from photographs; link wing, lobby wing and the south wing's back are ordinary walls at surveyed heights |
| Jill and Frank Fertitta Hall | `usc/JFF` | `src/landmarks/fertitta.js` | Built; west and south walls are guesses |
| Widney Alumni House | `usc/ALM` | `src/landmarks/alumni-house.js` | Built; south, west and north sides from photographs, east side a guess |
| School of Cinematic Arts (six buildings) | `usc/SCA`, `SCB`, `SCC`, `SCE`, `SCI`, `SCX`, plus `landmark/sca-courtyard`, `landmark/sca-gateways` | `src/landmarks/cinema.js` | Shared style on all six (eaves, bands, blind arches); courtyard, south wing, entrance pavilion, plaza with the Hollywood star, and three lane gateways detailed from Look Around (2026-12-03). SCA is now drawn by cinema-sca.js, SCB by cinema-scb.js, SCE by redstone-stages.js, SCX by cinema-scx.js, SCC by cinema-scc.js, and SCI by interactive-media.js |
| Loker Stadium track, stands, football field | `usc/LTS`, plus `landmark/loker-track`, `landmark/football-practice-field` | `src/landmarks/athletics.js` | Built; field markings, stand windows and curved-aisle positions estimated |
| Bloom Football Performance Center | `usc/BFC` | `src/landmarks/bloom.js` | Built; heights triangulated from two Look Around stops (about 0.7 m either way); the west end is still partly a guess |
| Dr. Verna and Peter Dauterive Hall | `usc/VPD`, and its east arcade `way/442277392` | `src/landmarks/dauterive.js` | Built; all four sides checked against photographs; south porch walkable |
| Wallis Annenberg Hall | `usc/ANN` | `src/landmarks/annenberg-hall.js` | Corrected from five photographs, LiDAR and USC's surveyed doors; the southeast courtyard is a guess |
| Annenberg School for Communication | `usc/ASC` | `src/landmarks/annenberg-school.js` | Rebuilt from Look Around views, two photographs and LiDAR: stepped roofs, tan lower floors, white finned upper part, two lettered entrances; the courtyard, the southeast face and much of the north side are guesses |
| Michelson Hall | `usc/MCB` | `src/landmarks/michelson.js` | Rebuilt from nine photographs, LiDAR and USC's footprint; the wall top (20.6 m) and window heights are estimates |
| Iovine and Young Hall | `usc/IYH` | `src/landmarks/iovine-young.js` | Built; parts of the northeast side, the southwest side and most of the wing are guesses |
| Musick Law Building | `usc/LAW` | `src/landmarks/law.js` | Built; entrance steps left out, top floor partly a guess |
| McCarthy Way Structure | `usc/PSX` | `src/landmarks/mccarthy-structure.js` | Built; also draws the three west entrance canopies that stand for `way/540931883` (absorbed); everything inside, the vehicle recesses' depth, the roof's low walls and west light poles, the northwest stair, the south face's west part, the east ground floor, the west storefronts, the awning's size, the canopies' sizes, posts and exact places, and all doors' looks are guesses; parked cars, bleachers and street hedges left out |
| School of Cinematic Arts, Building I (Interactive Media) | `usc/SCI` | `src/landmarks/interactive-media.js` | Built from USC's footprint, LiDAR and five street photographs; both tower porches, the arcade, the corner porch and the north porch can be walked. The corner tower's height and upper windows, the south block's east ground floor, the yard's inside and which south arcade bays are open are guesses; the steps in front of the west and north porches are left out |
| School of Cinematic Arts, main building (Spielberg and Lucas buildings) | `usc/SCA` | `src/landmarks/cinema-sca.js` | Built from USC's footprint, LiDAR and street, court and air photographs; the whole Watt Way (campus-east) front is a guess, mirrored from the west front; the east lane wall, east gallery, east arm and east roof well are also mirrored; courtyard, south wing, tower and gateways stay in `cinema.js` |
| School of Cinematic Arts, Building B | `usc/SCB` | `src/landmarks/cinema-scb.js` | Built from USC's footprint, LiDAR and five street photographs, plus one from a balcony; the west porch above its plan, the loggia's two eastern bays and back wall, the well in the roof, the depth of every recess and all colors are guesses; the arcade's vaults are a flat ceiling and the north door's steps and ramp are left out |
| School of Cinematic Arts, Building C (Fox Soundstage and Stage 4) | `usc/SCC` | `src/landmarks/cinema-scc.js` | Built from USC's footprint, LiDAR and nine street photographs (four of them of neighbours); all four sides seen, parts of the east and west walls hidden; all doors shut; the west middle door, one northeast arch, the Fox medallion's text and the entrance bay's sides are guesses |
| John McKay Center | `usc/JMC` | `src/landmarks/mckay-center.js` | Built from four photo directions, with the north steps, ramp and landing and the south court open to walk; the south front below its gable, the court's walls and doors, the lower east end, the wings' end windows, the looks of all side doors, the ramp wall's depth, how the ramp meets the landing and the roof tiles are guesses; McClintock's retaining wall, fence and stairs, rooftop equipment and the basement doors are left out |
| University Religious Center | `usc/URC` | `src/landmarks/religious-center.js` | Built from five photo directions, with the court, the galleries, both south entries and the ground under the canopies open to walk; every court-facing wall, the north wing's ends, the south wing's north end, the south half of the east face, the deck's extent, the stair's line, the roof screens' plan, the canopies' slats and most doors' looks are guesses; the low street steps, the sign's second line, hedges and planters are left out |
| School of Cinematic Arts, Building D | `usc/SCX` | `src/landmarks/cinema-scx.js` | Built from four photo directions; the yard's inside, the well in the roof, the eaves' overhang, the depth of every recess, the doors' details and all colors are guesses; the west fence and gates, bollards, carts and planting are left out |
| Redstone Stages 1 and 2 (Cinematic Arts, SCE) | `usc/SCE` | `src/landmarks/redstone-stages.js` | Built from USC's footprint, LiDAR and five street photographs; all four sides seen; stage doors shut, the north wall's east half mirrored |
| Alice and Eleonore Schoenfeld Symphonic Hall | `usc/AES` | `src/landmarks/schoenfeld-hall.js` | Built from four photo directions, with the recess under the steel deck open to walk; the hall's south wall, the link's west wall and their three doors, the terrace's gravel top, the eave's overhang, three of the wall joints, the stair's turning direction and all colors are guesses; the north terrace is 0.8 m shallower than photographed, to clear the drawn sidewalk; the deck and stair cannot be climbed; dumpsters, the planter and rail, globe lamp, bike racks and hedges are left out |
| The Music Complex | `usc/TMC` | `src/landmarks/music-complex.js` | Built from five photo directions, with the galleries, the footbridge and the sunken garden court open to walk; level 1 at street height, the court's outline and depth, both garden stairs' size, the garden wall's doors and windows, the planters, the tops of the two middle south window boxes, the west wall, the wall behind the west gallery, the link's south side, the outside stair's run lengths and solid base, and all colors are guesses; lamps, benches, trees, handrails and the box on the penthouse are left out |
| University Club at King Stoops Hall | `usc/KSH` | `src/landmarks/university-club.js` | Built, with the porch, both flights of steps and the ramp open to walk; every north side, the east end, the northwest wing's window places, most upper windows, the hall's south window's width, the main door, the ramp's exact place and all plain doors are guesses; the arch's carving, the arches inside the porch and a small south window are left out |
| Virginia Ramo Hall of Music | `usc/RHM` | `src/landmarks/ramo-hall.js` | Built from five photo directions, with both open stair wells and the entrance recess open to walk; every stair flight, the floor landings, the east stair above its first landing, the plaster inside the wells, the upstands' thickness, the tower's roof slab and all door sizes and looks are guesses; upper landing doors, rails along the flights, rooftop equipment and the bust, sign, hedges and lamp on the north side are left out |
| Albert S. Raubenheimer Music Faculty Memorial Building | `usc/MUS` | `src/landmarks/raubenheimer.js` | Built from four photo directions, with the south entrance recess and porch doorway open to walk; the line where the tower meets the east wing, the recesses in the tower's ends, the middle of the east and west faces, the entrance canopy and glazed door, the slots' panes and all door sizes are guesses; the steps and rails at the east and west doors, the porch's lettering and rooftop equipment are left out |
| John Williams Scoring Stage | `usc/JWS` | `src/landmarks/scoring-stage.js` | Built from four photo directions; the lower south wall, the southwest door's look, the eave's overhang, the doors' set-back and all colors are guesses; the planters, the lamps and the small lettering over the southwest door are left out |
| Bing Theatre | `usc/BIT` | `src/landmarks/bing-theatre.js` | Built, with both corner recesses open to walk under the overhangs; the lobby front except its north end, the look of every door but the south annex's, the parapets' thickness and the flat tops are guesses; heights at the front are a compromise because the real ground rises; the front ramp, steps, planters, lamps, ladder cage and plaque are left out |
| Kaprielian Hall | `usc/KAP` | `src/landmarks/kaprielian.js` | Built from four photo directions and the floor plan, with the east porch, the west recess and the ground under both canopies open to walk; the south end and southwest corner, the wall above the porch, the west window strips' places, the third terrace's exact corner, all depths, the canopies' lattice and roofs, the porch's glass width, the roof boxes' shape and all doors' looks are guesses; the northwest light well, the higher west ground and planting are left out |
| Booth Ferris Rehearsal Hall | `usc/BMH` | `src/landmarks/booth-ferris.js` | Built, with the floating six-sided roof, the corner piers, the low wing and the covered walk, open to walk; the canopy round the wing's south and west arms and its two posts, the fifth post, the setback in the roof gap, the fascia's projection, the piers' lean and the doors' sizes and looks are guesses; the northwest steps are left out |
| Social Work Center | `usc/SWC` (and its balcony, `way/406924019`) | `src/landmarks/social-work-center.js` | Built from four photo directions, with the ground under the west balcony open to walk; the hall's east and west faces, the wing's south windows, the bow's lower windows, the roof's overhang, the looks of doors 295 and 592 and the balcony's south end are guesses; the entrance court's lamps, low walls, hedges and paving are left out |
| Montgomery Ross Fisher Building | `usc/MRF` | `src/landmarks/montgomery-ross-fisher.js` | Built; the north slot windows, the southeast block's south face, the look of the door in the south recess's side, the ground-floor pane counts and the rooftop flue and vent box are guesses; benches, east planters and the number 669 left out |
| Ray R. Irani Hall | `usc/RRI` | `src/landmarks/irani-hall.js` | Built from four street photographs; the south wing's length over the dock roof, the north wing's west end, the northwest corner's north wall and ground floor, the wall behind the balconies, how far the towers and the brick block reach back over the roof, the three dock slots and all door sizes are guesses; unreadable lettering, the dock's ladder and an opening beside the west recess are left out |
| Royal Street Parking Structure | `usc/PSD` | `src/landmarks/royal-structure.js` | Built from eight street photographs, with no aerial; everything inside, the east ground floor, the south ground floor's ends, the ramps' high ends and low walls, the stairs' exact steps and all but one door's look are guesses; the south patio, the tenant lettering and anything joining the tower to the decks are left out |
| Mark Taper Hall of Humanities | `usc/THH` | `src/landmarks/taper-hall.js` | Built; the lecture block's east front and entrance pockets, the office block's north end and stair tower, the narrow northwest windows and all door looks are guesses; the pergola in the east court is an estimate from one photograph; the basement stairs are left out |
| Eileen L. Norris Cinema Theatre (Norris Cinema Center) | `usc/NCT` | `src/landmarks/norris-cinema.js` | Built; the campus-east end, the roof's overhang, the coffers' and fascia squares' spacing, the slots' width and all door sizes are guesses; planters, rooftop equipment and a possible sunken part of the roof are left out |
| Dr. Allen and Charlotte Ginsburg Human-Centered Computation Hall | `usc/GCS` | `src/landmarks/ginsburg.js` | Built from four photo directions, with a walkable corner porch; the whole northeast side, the east end's window spacing, the fins' spacing and depth, the ground-floor glass, the west bay's panes and the eave's overhang are guesses; the porch's steps and rails, the main door's place and the rooftop boxes are left out |
| Seeley G. Mudd Building, with the Neuroscience Pavilion | `usc/SGM` | `src/landmarks/seeley-mudd.js` | Built, with both slots, five recesses and the pavilion's walk open; the spandrels' depth, the fins' foot, the cross walls' thickness and depth, the core's brick, most recess heads, the southeast block's unseen walls, the pavilion's south end, west face and roof, and all door looks are guesses; the west ramp and low walls, the north slot's steps and fence, and three round columns are left out |
| Physical Education Building | `usc/PED` | `src/landmarks/physical-education.js` | Built from five photo directions, with the east arcade open to walk; the southern half of the west front, the south portal, the west portal's look, the courtyard walls, the arcade's depth and two of its arches, the outside stairs' flights and most window widths are guesses; the steps up to the real doors are left out |
| Davidson Continuing Education Center / USC International Academy | `usc/DCC` | `src/landmarks/davidson.js` | Built, with the west porch, the east arches and the court behind them open to walk; the single roof slope, the west porch's ceiling and the roof over it, the raised middle's finish, the east arcade's five equal bays and narrow roof, the lights beside the east doors, the north bay's blank face and most doors' looks are guesses; the steps, banks and planters are left out |
| Downey Way Parking Structure | `usc/PSA` | `src/landmarks/downey-structure.js` | Built from seven street photographs, with no aerial; everything inside, the south face's columns, the south brick panels, most of the east ground floor, the ramps' high ends and low walls, the stairs' exact steps, the full name over the entrance and all doors' looks are guesses; two unexplained LiDAR peaks and a possible east vehicle entrance are left out |
| Grace Ford Salvatori Hall of Letters, Arts and Sciences | `usc/GFS` | `src/landmarks/salvatori-letters.js` | Built, with both arcades open to walk; the east end and its stair tower, most of the west end, the stair landings, the slab's end overhang, the roof boxes' depth, the notches' side glass and all door sizes are guesses; the steps, ramps, rails, hedges and planters are left out |
| Corwin D. Denney Research Center | `usc/DRB` | `src/landmarks/denney.js` | Built from four photo directions; the south end, the main entrance front, the east block's north side and fin count, the north fins' places, the west wall's flat ends, the middle west tower's height, the piers' height and all door sizes are guesses; whatever the two piers carry is left out |
| Pertusati University Bookstore | `usc/BKS` | `src/landmarks/bookstore.js` | Built; the east tower's height, the west side south of the west tower, the east side south of the east tower, the terrace south of its balustrade and its south rail, the roof, the glazing bars and the canopy's size are guesses; planters, the bench, the clearance sign and the side doors are left out |
| Hedco Neurosciences Building | `usc/HNB` | `src/landmarks/hedco-neurosciences.js` | Built from five photo directions; the depth of the window bands, flutes and recesses, the south tower's full height, the open gap behind the west tower, the towers' plain side crowns, the penthouse's walls and all doors' looks are guesses; the low brick walls, ramps and rails before the entrances are left out |
| Olin Hall of Engineering | `usc/OHE` | `src/landmarks/olin-hall.js` | Built; the east slab's east face and south end, the west slab's gallery depth, the fins' thickness, the gallery posts, the south block's west and north walls, the core's other faces, the bridges' depth, the canopies' far edges and all door sizes are guesses; entrance steps, ramps and low walls left out |
| Gwynn Wilson Student Union | `usc/STU` | `src/landmarks/student-union.js` | Built; the court's walls, the middle of the south wall's upper floors, the northwest pavilion's upper north face, the east steps and doors, the full wording over the portal, the chimneys' depth and flue tops and the roof stubs are guesses; the north areaway and the small structures in the court are left out |
| Ethel Percy Andrus Gerontology Center | `usc/GER` | `src/landmarks/gerontology.js` | Built, with a walkable arcade, breezeway and court; the court's upper walls and rim, the ceilings over the walks, the back walls in unseen bays, door looks, the wells and the roof boxes' walls are guesses; the east steps, hedges and paving pattern are left out |
| Stonier Hall | `usc/STO` | `src/landmarks/stonier.js` | Built; the north court, the north ends, most of the west wall, the tiled edge over the link, the link's windows and main door, the south court's window count, the downpipes' places and the stair's side walls are guesses; rooftop equipment, the carved lettering and the sunken basement door are left out |
| Ronald Tutor Hall of Engineering | `usc/RTH` | `src/landmarks/tutor-hall.js` | Built; the porch's and arcade's piers, the north door recess, the east wall's windows, the stair glass turning the corner, the roof plant and all doors' looks are guesses; the porch's steps and planters are left out |
| Steven and Kathryn Sample Hall | `usc/SKS` | `src/landmarks/sample-hall.js` | Built; the west wall, the corner beside the round tower, the east wall's upper windows, the lantern above 26 m, the tower's upper brick bands, the rooftop boxes' walls and all door sizes are guesses; the fig court is left out |
| Robert Glen Rapp Engineering Research Building | `usc/RRB` | `src/landmarks/rapp-engineering.js` | Built; the south porch's roof and floor, the third window over the overhang, the blank walls below it, the north steps, the west terrace's depth, all doors' looks and the west lettering's wording are guesses; southeast fence and south walk's rails left out |
| Vivian Hall of Engineering | `usc/VHE` | `src/landmarks/vivian-hall.js` | Built from three photo directions; the north block's raised box, the northwest duct, the west face's glass, the windows' depth, most of the penthouse, the lean-to's size, the platform's west part and ramp, the planters' far ends and most doors are guesses |
| Marianne and J. Douglas Pardee Tower | `usc/PTD` | `src/landmarks/pardee-tower.js` | Built, with the link to Marks Tower; the tall shaft's east face, the shafts' blank south faces, the lowest shaft windows, the stair behind its wall, the fins', shelves' and parapets' thickness and most doors are guesses; the entrance steps, planter and roof equipment are left out |
| Laird J. Stabler Memorial Hall | `usc/LJS` | `src/landmarks/stabler-hall.js`, `precast-panels.js` | Built; the east end, one south window and the south panel counts east of the passage, the upper floors over the two recesses, the passage's inside, the doors in there and the roof equipment are guesses |
| Neely Petroleum & Chemical Engineering Building | `usc/PCE` | `src/landmarks/neely.js` | Built from three photo directions; the whole north side, most of the west wall, the wing's lower east face, the recess's height, the roof box's walls and all projections and set-backs are guesses; roof flues and northwest screen walls left out |
| Figueroa Building | `usc/FIG` | `src/landmarks/figueroa.js` | Built from three photo directions; the ledge's depth, the west openings' size, the south ground floor, the middle of the north wall, the lower east side and the rooftop units are guesses |
| Donald P. and Katherine B. Loker Hydrocarbon Institute | `usc/LHI` | `src/landmarks/loker-hydrocarbon.js` | Built; the lab's north wall, the low northeast block, the back block, the tower's north and east faces, the wing's north side, the portico's depth and the rooftop screen are guesses; the portico's inscription is left out |
| Allan Hancock Foundation | `usc/AHF` | `src/landmarks/hancock.js`, `hancock-reliefs.js` | Built; the court walls, the mammoth's body and the terrace and landing heights are guesses; two relief panels are left blank |
| John Stauffer Science Lecture Hall | `usc/SLH` | `src/landmarks/stauffer-lecture.js` | Built from one camera position; the west wall, the upper north wall, two north piers, the porch's west end, the stair's layout and all door sizes are guesses |
| Seaver Science Library | `usc/SSL` | `src/landmarks/seaver-library.js` | Built; the upper west side, the columns and brackets, the pane counts, all door heights, the south lettering and the service yard's south and west walls are guesses |
| Seaver Science Center | `usc/SSC` | `src/landmarks/seaver-center.js` | Built; the towers' tops, the lower east side, the east and west pane and bracket counts, the south notches' glass, the west entrance's heights and the rooftop boxes' walls are guesses |
| Harold E. and Lillian M. Moulton Organic Chemistry Wing | `usc/OCW` | `src/landmarks/organic-chemistry.js` | Built; the south and west walls, most louver places, the slatted screen's lean and back, the passage's inside and the roof box's walls are guesses |
| David X. Marks Tower | `usc/DMT` | `src/landmarks/marks-tower.js` | Built from three photo directions; the southeast corner, the lower east end, the south windows' width, the spandrels' fold, the north canopy's projection, the east slab and all doors are guesses; north terrace and low south wall left out |
| Hughes Aircraft Electrical Engineering Center | `usc/EEB` | `src/landmarks/hughes-eeb.js` | Built; the east end (mirrored from the west), the landings' width and doors, the north entrance's glazing, the north side's east windows, the small towers' height and the roof boxes are guesses; the west door's ramp and the north pool are left out |
| Ahmanson Center, red tower and walkways | `usc/ACX` | `src/landmarks/ahmanson-tower.js` | Built, with the walkways to the Ahmanson blocks and Stauffer Hall; the north and east faces, the link to the east block below its top, the west steps and the platform's extent are guesses |
| Parkside Apartments I | `usc/PKS` | `src/landmarks/parkside-apartments.js` | Built; the east wing's west end, the bridge's south side, the stairs' layout and gates, the repeated braces and the canopy's height are guesses; bins enclosure, ramps and planters left out |
| Center for Electron Microscopy and Microanalysis | `usc/CEM` | `src/landmarks/electron-microscopy.js` | Built; only the south front is in photographs: the west, north and east sides, the round roof's edge and the terrace's extent are guesses |
| John Stauffer Hall of Science | `usc/SHS` | `src/landmarks/stauffer-hall.js`, `precast-panels.js` | Built; the window order on the north, south and east faces, the upper walkway doors, the north door's design and the roof equipment are guesses |
| Henry Salvatori Computer Science Center | `usc/SAL` | `src/landmarks/salvatori-cs.js` | Built; the south and north pane counts, the sunshade beams' depth, the rooftop box's walls, the northwest pier's finish and all door heights are guesses |
| Ahmanson Center for Biological Research, two main blocks | `usc/ACB` | `src/landmarks/ahmanson.js`, `precast-panels.js` | Built; the east block's north face, the walkway doors and the roof equipment are guesses |
| Parkside International Residential College | `usc/IRC` | `src/landmarks/parkside-international.js` | Built; the entrance block's eave, the soffits, the west side and the chimneys' size are guesses; lettering and northeast steps left out |
| Zumberge Hall of Science | `usc/ZHS` | `src/landmarks/zumberge.js` | Built; the west front, the cross wing's walls, the southeast pavilion, the light well and the roof equipment are mostly guesses |
| Town & Gown | `usc/TGF` | `src/landmarks/town-gown.js` | Built; the finish of the court side and east end, the entrance's depth and steps, and the upper window count are guesses |
| John R. Hubbard Hall | `usc/JHH` | `src/landmarks/hubbard.js` | Built; the court, the east wing's south end, the west side's ground floor and the awning's length are guesses |
| Leventhal School of Accounting, with the raised walkway to Bridge Hall | `usc/ACC` | `src/landmarks/accounting.js` | Built; roof edges round the flat strip, most of the upper east front, the steps' depth and the walkway's posts are guesses |
| Watt Hall | `usc/WAH` | `src/landmarks/watt.js` | Built, with its two bridges to Harris Hall; the lower west front, the recesses' walls and doors, the west balconies and the bridges' deck height are guesses |
| Ralph and Goldy Lewis Hall | `usc/RGL` | `src/landmarks/lewis-hall.js` | Built; the south side, most of the north wall east of the portico and the glass behind the portico are guesses |
| Charles Lee Powell Hall | `usc/PHE` | `src/landmarks/powell-hall.js` | Built; the rooftop box's height, the northwest pier's top, the south wall's details and all door sizes are guesses |
| Harris Hall and Fisher Museum of Art | `usc/HAR` | `src/landmarks/harris.js` | Built; the covered walk's roof, the courtyard walls and the north half of the west front are guesses |
| Bridge Memorial Hall | `usc/BRI` | `src/landmarks/bridge-hall.js` | Built; the south side behind the wing, the east front's top floor and gable, and all door and step sizes are guesses |
| Popovich Hall | `usc/JKP` | `src/landmarks/popovich.js` | Built; the east side is mostly a guess, and the arcade's plan is good to about half a meter |
| Mudd Hall of Philosophy | `usc/MHP` | `src/landmarks/mudd-hall.js` | Built; the cloister's arches, the apse's height and the unseen sides are guesses |
| Parkside Arts and Humanities Residential College | `usc/PRB` | `src/landmarks/parkside-residential.js` | Built; the tower's heights and windows, the south faces and the chimneys' size are guesses; doors left out |
| Hoffman Hall | `usc/HOH` | `src/landmarks/hoffman.js` | Built; the lower east side, the north recess and all door sizes are guesses |
| McCarthy Quad | none | none | Checked against photos and map data; no change was needed |
| Tommy Trojan | new `landmark/tommy-trojan-base` | `monuments.js`, `statues.js` | Pedestal built; statue from the supplied model (Phase 8f) |
| Hecuba | new `landmark/hecuba-base` | same | Bronze drum and steps built; statue from the supplied model |
| Neil Armstrong | new `landmark/neil-armstrong-base` | same | Low slab built; statue from the supplied model |
| Traveler, George Tirebiter, Douglas Fairbanks | new bases (`monuments.js`), Fairbanks on the courtyard fountain | same | Statues from the supplied model |
| The Trojan Sword | new `landmark/trojan-sword` | `monuments.js` | Built (arch, column, sword hilt); position partly estimated |

## What the 2023-24 LiDAR survey says (not applied)

The survey (see `survey/REPORT.md`) measured roofs above the ground. These
numbers were briefly written into the models and then taken back out: the
hand-built dimensions come from photographs and published figures, and a
survey number alone is not a reason to change them. They are kept here as
evidence for anyone revisiting a landmark.

| Landmark | Model | Survey |
|---|---|---|
| Doheny | wings 13.5 m, center 16.5 m, shoulders 20 m, stack tower 22.8 m | 12.6, 16.3, 20.8, 22.4 m |
| Heritage Hall | roof top 9.3 m above its floor, which is drawn at street level (really about 1.5 m up) | 11.1 m above the street |
| USC Village | eaves 21.3 m (USC's "70 feet") | main roofs 19.0-19.9 m, roof tops 22.4-24.3 m |
| Tutor Campus Center | main roof 20.4 m | 19.5 m, with a part reaching 26.3 m |
| Bovard | eaves 15.5 m, tower top 34.1 m | main roofs 15.7 m; tower only partly measured, highest returns 32.4 m |

One change from that work was kept because it does not depend on the survey:
all landmark positions moved by up to 3 m. They had been placed using a
slightly different meters-per-degree figure than the app's projection uses,
so each model sat off its own footprint, more so further north (Heritage Hall
1.3 m, Village tower and Hecuba about 3 m). The corrected positions match the
app's footprints to within 0.2 m.

## Later additions (Phase 8c)

**Medicine Crow Center (DMC).** Rebuilt in Phase 8d; see that section below.

**USC Village courtyards.** A reviewed, deliberate use of the LiDAR survey for
five buildings: each block has flat areas 5.8-6.8 m up (the courtyards over
the shops) that USC's solid outlines hide. Upper floors now stand only where
the survey shows roof at full height. Eave height stays 21.3 m (USC's figure).
The clock tower moved 4.7 m to the survey's highest returns (17.6, -544.3),
which reach 44.3 m, matching USC's published 44 m.

**Village plaza.** Brick paving with pale bands and the furniture layout follow
`reference/village/plaza-elevated-from-north-01.jpg` (umbrella rows either side
of the fountain, gold umbrellas toward the tower) and the Hecuba camera photo
(benches around the statue). Exact counts and positions are approximate.

**Fountains.** Fubon Fountain: low rectangular pool with rows of jets, from
photos. Alumni Park fountain: raised round basin from its OpenStreetMap
outline with a stepped center and upper bowl. No local photo of it was
available; the real fountain's bronze figures are not modeled.

## Phase 8d: five buildings from the added reference images

The images are in `Additional Source Imagery/` (git-ignored, like `reference/`).
They were collected online by the project owner. **Source, author, and
license are unknown for every one of them**, so all are reference-only: none
is used as a texture or shipped with the site. Every image was opened and
looked at. Sizes come from USC's footprints and the LiDAR survey, not from
measuring photographs. Local numbers below are "campus grid" meters (see
`src/landmarks/campus-grid.js`).

### What each image shows

| File | Subject and view | Used for |
|---|---|---|
| `DMC Images/DMC-blueprint.jpg` | USC FMS events plan of the "VKC Courtyard", north up, dated 2011, marked **not to scale**. Ground level only: the two long wings, the "Tyler Prize Pavilion" between their north ends, 44 column squares, a four-pointed star (the tower's base), a square with rings (a fountain or sunken court), Hellman Way to the south. Not a roof plan and not a full footprint. | Which rows the columns form; that the open end faces south; tower position (the star is where the tower record already stands) |
| `DMC Images/dmc.jpg` | From the south-west: the west wing's long side (brick fins and slot windows), its blank south end, then the screen of tall arches across the open end; one thin pale roof over everything; tower behind | Roof, arch screens, west wing walls |
| `DMC Images/DMC-2.jpg` | Dusk, from the south looking through the double row of arches into the courtyard; the tower stands inside | Arches are full height and two rows deep; arch linings are pale; the courtyard is open to the sky |
| `DMC Images/DMC-1.jpg` | From the lawn to the north: the east wing's blank north end with the building's name, then the first arches of the north screen with the pavilion's fins behind them; a lower arcade continues to the right | East wing's north end, lettering, pavilion's north wall |
| `Birnkrant Images/birnkrantfront.jpg` | West (front) side from the south-west, Leavey Library at the left | Hood grid, glazed ground floor, banded end wall, penthouse. The dark frame in the foreground is a separate object, not part of the entrance |
| `Birnkrant Images/birnkrantback.jpg` | From the south-east, raised: the south stair tower and the east (back) side. Has a college crest overlaid | Stair tower with pale edges and bands, pale hoods on the back up to the roof, grey panels under its windows |
| `Leavey Images/Leavey_Nick-Entin_WEB.jpg` | South front, square on: entrance porch, gabled stone bay, window pattern, striped walls (photo credit in the filename: Nick Entin) | South wall, bay, porch |
| `Leavey Images/7304641746_6e903d5668_3k.jpg` | Porch and terrace from the west, Birnkrant behind | Porch piers and roof, one-story base |
| `Leavey Images/IMG_4623-scaled-3.jpg` | High view from the west along the reflecting pool to Birnkrant | Massing: main block, flat-roofed base, tiled low wing, pergola; Birnkrant's west side |
| `Leavey Images/images 2.jpg` | From the south-east: east gable end, pergola | Gable roof, east end |
| `New North Images/newnorth facade.jpg` | South front on McCarthy Way, taken from the parking structure opposite; Birnkrant's balconies show behind its left end, which fixes the direction | South wall only |
| `Village Imagers/USC-Village-01.jpg` | Plaza looking north-west: McCarthy Honors College and clock tower, Fubon Fountain, red umbrellas, a bridge over an archway to the right | Pale roofs, pointed windows, spire color, bridge, paving |
| `Village Imagers/village1.jpg` | Architect's rendering of the whole Village from the south-east (not a photograph; its roof color differs from the built one) | Courtyards and roof bands (already modeled) |
| `Village Imagers/images-1.jpg`, `hecubastatue.jpg` | Hecuba from behind and from the front | Confirms the bronze drum and round dark platform already built; a pale roof behind |

### Medicine Crow Center (DMC)

- **Three sections.** Two long wings (15.4 x 49.8 m) and the pavilion
  (10.7 x 39.8 m) between their north ends, all from USC's footprint. The
  plan confirms that layout and that the south end is open.
- **Roof.** The survey shows one flat roof 11.2-11.3 m up over the whole
  group, 3.2-3.4 m past the walls, with one opening over the courtyard
  (about 16.5 x 31.5 m). Built as a 0.9 m pale slab. The recorded height
  drops from 12 m to 11.3 m.
- **Arch screens.** Full-height round arches (9.6 m) on the 44 column
  positions: two rows across the south end, one across the north end, and a
  ring round the courtyard. Brick faces, pale linings.
- **Walls.** Both wings' outer long walls: slot windows between brick fins,
  corner to corner (photos; the 1.22 m spacing is from the plan). The ends are
  plain brick, with the name on the east wing's north end (photo; letter sizes
  estimated, lines set slightly further apart than in the photo). The
  courtyard-facing walls repeat the fins, which is only glimpsed in
  `DMC-2.jpg`. Pavilion: fins on both long walls and plain ends (north wall
  from photos, the south wall and ends from the plan only).
- **Tower.** Untouched: still drawn from `way/442277391` by the ordinary
  code. In the survey the real roof edge meets the tower; here the opening is
  0.5-0.8 m larger on those two sides so nothing touches it. The short brick
  block that used to be drawn inside the tower's base is no longer drawn.
- **Removed:** the one-story arcades and the two "links" from Phase 8c. The
  4 m gaps beside the pavilion are now open passages under the roof (the
  plan marks gates there).
- **Not modeled:** the row of small openings through the roof edge, and the
  low arcade running north from the east wing (its position is not in any
  data).
- One tree (`usc/Tree/13238`, 11.3 m) stands under the 10.4 m roof and is
  left out.
- **Globe on the tower** (`dmc-globe.js`, `landmark/dmc-globe`): an open ball
  of metal rings, 4.6 m across, tilted 23.5 degrees on a short pole. Its size
  against the tower is measured from a CC0 photograph
  (`reference/mccarthy-quad/west-edge-vkc-wph-05.jpg`). *Guessed:* the number
  of rings and the color.

### Everybody's Kitchen (`usc/EVK/dining`)

- The dining hall between Birnkrant and New North
  (`src/landmarks/everybodys-kitchen.js`). USC's records draw it inside
  Birnkrant's outline, so its outline is ours: a feature in
  `public/data/building-overrides.geojson` marked `beside`, which replaces
  no other building. Its two surveyed doors (USC entrances 118 and 285, coded
  BSR) are given to it in `src/door-owners.js`.
- 4.5 m high, 3.3 m at the end toward Harris Hall (survey). Rooftop units,
  the walk's roof and the red umbrellas are placed from the 2024 aerial photo.
- The covered walk from McCarthy Way, the double doors and the glass beside
  them follow USC Hospitality's 2025 photo; the pebbled panels and bowed hoods
  a 2012 Daily Trojan photo of a patio.
- Guessed: that this patio is the north one, the bays, the hoods' size and
  number, the units' heights, the tables, all colors. No photo shows the end
  wall. The street gate and fence are not drawn.

### Birnkrant Residence Hall (BSR)

- Slab roof at 23.6 m, stair towers 25.0 m, penthouse 29.3 m (survey; USC's
  29.3 m is the penthouse). Before, the whole footprint rose to 29.3 m.
- Nine levels: ground floor plus eight upper floors (counted in the back
  photo; USC lists 8 floors). Fourteen bays of 3.94 m: USC's footprint
  outlines 13 of the front columns, and one more bay at each end gives the
  slab's exact length.
- Both long sides are alike above the ground (photos in
  `reference/building-photos/usc-BSR/` and
  `reference/dorm-photos/birnkrant-residential-college/`): a pale column on
  every bay line up to the roof, grey panels under the windows, and one thin
  hood with a bowed front edge to each bay, at every floor and at the roof.
  The ground floor is set back 1.9 m, leaving a covered walk on each side.
- The main entrance is in the sixth bay from the south (USC entrance 1075),
  under the building's name. The dark frame once drawn there is gone: close
  photos of the entrance do not show it.
- End walls and towers are pebbled tan-grey panels (`birnkrantPanel`, by eye)
  with pale bands and edges.
- *Estimated:* how far the hoods project (1.5 m at the columns, 2.0 m at
  mid-bay, by eye from one wide-angle photo), the exact plane of the upper
  walls (from the columns), and the lettering's size.
- The low block behind is Everybody's Kitchen, a building of its own (above).
  The back's ground floor is a plain wall; no photo shows it.
- Left out: the brackets under the hoods, the window bars, and the raised
  front walk with its steps, ramp and rails (it would change the height of
  the front doors).

### Leavey Library (LVL)

- USC's footprint was being raised whole to 25.2 m. The survey separates it
  into the main block (eaves 19.6 m, ridge 24.5 m, gable ends), a one-story
  base (4.3 m), a tiled low wing (ridge 8.3 m), and the stair bay on the
  north side (18.1 m).
- From photos: striped brick and stone, paired windows on two floors and a
  strip of small windows under the eaves, the gabled stone bay with the
  name, the red plant room on the ridge, the porch, the pergola.
- From photos of the north, west and east sides: patterned brick end walls
  between pale strips of slot windows, a diamond window in each gable, the
  striped stair bay with its pale top, the north wall's ground-floor windows
  and service door, and narrow single windows beside both bays. Two small
  alcoves between the base and the main block are open to the sky (footprint;
  a photo shows the west one).
- The new exit and service doors are drawn only. All but the service door's
  exact size are placed from USC's entrance points and sized by eye.
- Guesses: the spacing of the small diamonds, the sill height of the north
  ground-floor windows, the eastern third of the north wall (no photo; it
  repeats the rest), the inside of the east alcove, the alcove doors' size and
  frames, window counts per bay, pergola pier spacing. The canted shape of the
  entrance bay is not modeled: the real bay is angled and looks narrower.

### New North Residential College (EVK in USC's records)

**Inside** (`src/interiors/new-north.js`; Taper Hall and the generic interiors are under [Inside buildings](#inside-buildings)): press E at the front doors. The lobby, a staircase, an elevator, one upstairs hall, a lounge and 16 dorm rooms.
Based on sources: the lobby's materials and furniture (USC Housing's photographs), and the bedrooms' layout and furniture (USC Housing's drawings of this building's double and single).
Made up: where things stand in the lobby, the stairs and elevator, the hall, the lounge, the room numbers, the bedding and posters. No floor plan of the building was found.

- Orientation: the front on McCarthy Way is the south wall (grid x = 194.8,
  z 232.5-271). The recessed entrance is the 11 m notch in USC's footprint.
- Heights from the survey: south wing eaves 13.6 m, ridge 15.2 m; link wing
  12.6 m; lobby wing behind it 3.3 m; courtyard block 9 m.
- From photos: nine window columns on the south front (narrow, seven wide,
  narrow), thin pale bands at sills and heads, blank pale ends with a pale
  strip at each corner; on the courtyard block three rows of wide windows,
  two gray panel walls beside entrances 615 and 616, and a pale flat roof.
- Left out of USC's footprint: a sliver 7 m long at the west corner, which no
  photo shows, and a 0.4 m step on the south wing's back.
- The stone between and beside the entrance openings blocks walking.
- Guesses: window widths and centers, the corner strips' 1.2 m, the bands'
  thickness, all colors. The survey gives about 3.1 m near the two panel
  walls; photos show them close to the main roof, so they stay at 9 m.
- Unseen, so ordinary brick and windows: the south wing's back and the link
  wing. The lobby wing is plain brick, too low for a row of windows. Harris Hall
  (`usc/HRH`) has its own notes under "Smaller corrections".
- Not modeled: the courtyard block's deep roof overhang and its flat entrance
  canopies and doors, whose depths are not known.

### USC Village

- The photo shows McCarthy Honors College (`usc/MHC`), the clock tower, the
  fountain, and the west end of Cowlings and Ilium (`usc/CRC`).
- **Cowlings and Ilium's height, corrected:** USC's record says 7 floors
  (25.6 m), and the block was drawn two floors taller than its neighbors.
  Two of those floors are the retail parking garage under the building,
  below the street (USC's move-in guides place the garage "under the
  Cowlings and Ilium Residential College"; the Village's garage was moved
  underground during approval). Above ground it is the same five-story block
  as the others and is now drawn at the same 21.3 m. Nothing else in the
  Village was changed.
- **The giant gray slabs east of the plaza, and the brick tower above them**
  (2026-12-02; the height correction above had not touched them). Traced by
  casting rays from the reported camera view into the scene:
  - The slabs were OpenStreetMap `way/1041867901`: `building=roof`,
    `layer=1`, no height, a C-shaped outline of 737 m² between the plaza and
    Cowlings and Ilium. OSM uses `building=roof` for a roof with no walls; the
    game drew it as a solid concrete block at the 10 m default. The 2023-24
    LiDAR shows a roof over the same C shape at 6.9 m (median; 7.5 m highest,
    5.3 m lowest) with nothing solid beneath, and the Village's own site puts
    the underground garage's entrance "on the west side of the Hoover St. and
    32nd St. intersection", the driveway just east of it
    (https://uscvillage.com/directions). It is the open roof over the garage
    approach. It is now drawn as a canopy: a 0.4 m slab whose top is at
    6.9 m (`public/data/heights.json`), on posts, walkable underneath. The
    posts are not mapped; they stand at its corners and every 8 m or less
    along its edges.
  - The brick tower was a 49 m² piece of Cowlings and Ilium's footprint at the
    canopy's west end. Two 22 m² pieces stand at the ends of its arms, where
    USC's survey has two of the building's doors (BuildingEntrance 2468,
    2469): the garage's stair and lift kiosks. The LiDAR shows about 7 m over
    all three, the canopy above them. The courtyard export
    (`survey/export_village.py`) drew upper floors wherever a block was not a
    large low deck, and 49 m² was too small to count as a deck, so it became
    five stories. Small pieces that the LiDAR shows are low are now left out
    of the upper floors; the kiosk is one story with a paved top at 6.2 m. Only
    that 48 m² of the generated data changed.
- Roof bands changed from red clay tile to the pale tile in both photos (the
  rendering shows red; the built roofs are pale).
- Pointed windows on the second and top floors, only on walls within 80 m of
  the fountain (the walls the photo shows).
- Spire recolored blue-grey.
- New bridge beside the tower (`landmark/village-bridge`): two floors over a
  9.6 m pointed archway across the 15 m gap between MHC and CRC. Where along
  that gap it stands, and its height (11.5 m), are judged from one photo.
- Plaza paving redrawn: pale squares, brick bands, brick diagonals.
- Not modeled: corner gables and bay windows, pinnacles along the eaves,
  storefront signs, lamp posts, the fountain's arcing jets.

## Phase 8e: Tutor Campus Center outdoor spaces, Fertitta Hall, grass, fountains

Photographs: `Additional Source Imagery/TCC images/` and `JFF images/`
(git-ignored, reference-only, source and license unknown; two filenames
carry what look like photographer or studio names, "joel-zink" and
"Twilight-court"). All six were opened and compared with the scene.

| File | Shows | Used for |
|---|---|---|
| `TCC images/882-1-Twilight-court-MasterXX-Large.jpg` | Dusk, from the plaza's north edge looking south to Sample Hall; Student Union left, Campus Center right | Table rows, lamp posts, bollards, paving bands, stair wall and bowl at right |
| `TCC images/tsc-562-usc-campus-center-03-by-joel-zinkb.jpg` | Mid-plaza looking south; fountain niche and jets under the stair at right; stone steps at left | Fountain, stair direction, seating steps |
| `TCC images/Tcc.jpg` | From the north-east along the Student Union: red umbrellas (closed), newer metal tables, hedge planter, stone ledges | Umbrella color, planter, seating steps |
| `TCC images/348s.jpg` | From the south end looking north along the Campus Center: name on a stone lintel over striped piers; stair in the distance | Porch, lettering |
| `JFF images/images.jpg` | Fertitta Hall from across the street corner, raised: main hall, corner tower with spire, lower diagonal wing | Massing, roofs, street-side windows and buttresses |
| `JFF images/images-1.jpg` | The gable-end entrance: stone frontispiece, pointed doorway, name, bay window; red umbrellas | North entrance, terrace tables |

### Tutor Campus Center plaza (`src/landmarks/tutor-plaza.js`)

The building's massing and facades are unchanged; only the old stair was
removed from `tutor.js`. Later, Sample Hall's front and tile cone moved out of
that file into `sample-hall.js`, and the glass bridge moved 9 m north.

- **Stair.** The old model had it backwards. It now climbs northward along
  the building in two flights with a landing, to a terrace level with the
  arcade. Evidence: the photos show the wall low at the south and high at
  the north, and USC's fountain outline (Brunkow Fountain, 10 x 4 m) sits
  against the wall where the photos show the niche. Step count (26), the
  4.2 m rise, and the landing's place are estimates.
- **Fountain wall.** Arched niche, bowl above it, stone parapet and rail.
- **Porch** with the building's name on striped piers, near the south end.
- **Paving**: dark squares between pale bands; the band spacing is estimated.
- **Student Union side**: three stone seating steps and a hedge planter.
- **Lamp posts and bollards**: rows as in the dusk photo; counts estimated.
- **Tables** (`src/furniture.js`): 34 in four rows following the paving, an
  open aisle down the middle, clear ground at the fountain, stair foot, and
  doors. About half have red umbrellas (the newest photo). Real tables are
  square; the shared round table shape is used.
- **Walking:** the stair, landing, terrace and arcade walkway can be walked on.
  The seating steps and planter along the Student Union are solid.
- Not modeled: balusters on the stair and terrace, the curved flare at the
  stair's foot, banners on the lamp posts, potted planters, the Student Union's
  west terrace stair (its doors are in `student-union.js`).

### Fertitta Hall (`src/landmarks/fertitta.js`)

- Was one flat-roofed block 25.6 m tall. Now: main hall (eaves 19.3 m, ridge
  29.5 m from the survey), corner tower with spire (about 41 m; survey peak
  39 m on a 0.5 m grid), diagonal wing (11.2 / 17.8 m), low west block (15.6 m).
- From the photos: pale tile roofs, eight tall pointed windows between
  buttresses on the street side (the footprint marks ten buttresses), the
  stone entrance on the north gable end (its doorway is the notch in the
  footprint), five pointed windows on the wing.
- Guesses: the west and south walls, window sizes, tower window layout,
  dormers (simplified to four small gables), the wing's exact angle
  (50 degrees to the hall, read from the footprint and survey).
- Not modeled: brick fence piers along the street, the wing's end turret,
  carved detail. Four umbrella tables stand outside the north door.

### Fountains

USC Facilities' fountain layer (`public/data/usc-fountains.geojson`, fetched
earlier by `scripts/fetch-usc-gis.js`) names 39 fountains; OpenStreetMap
maps 22 water features. Supplemental reading: USC News "Everything you
never knew you wanted to know about USC fountains" (today.usc.edu), Daily
Trojan fountain articles, USC's Flickr "Fountains" album titles, OTL
(fountain contractor) project page. The research could read text and
captions only, not view those photos.

| Fountain | Outline from | Modeled as | Evidence |
|---|---|---|---|
| Brunkow Fountain (Tutor Campus Center) | USC layer `usc/Fountain/38` | Pool against the stair wall, ten jets arcing to the niche, water falling from the bowl | Two supplied photos |
| Fubon Fountain (USC Village) | OSM `way/642008252` | Low pool; jets along both long sides arcing inward (was a grid of upright jets) | Supplied photo; USC News ("jets lining its perimeter") |
| Alumni Park / Prentiss fountain | OSM `way/442277318` | Unchanged: raised basin, stepped center, bowl. Figures not modeled | No photo seen |
| Cinematic Arts courtyard fountain | USC layer `usc/Fountain/30` | Round raised basin, tiered pedestal carrying the Fairbanks statue, small jets | Supplied photos (Phase 8f) |
| Shumway Fountain (Hahn Plaza) | OSM `way/1061517961` | Two round steps, a broad bowl, a center jet and twelve around it | **Text only** (USC News, Daily Trojan: raised platform, bowl, "dozen-plus jets", tiered seating). Not checked against a photo |
| Leavey Library reflecting pool | OSM `way/221557202` | Long still pool raised on two stone steps with a pale coping | `Leavey Images/IMG_2676.png`, `IMG_4623-scaled-3.jpg`; USC calls it a reflecting pool |

Their flat blue patches are no longer painted. Each blocks walking.

**Still flat** (OSM water patches or 1.5 m discs): the Pardee Way pools (the
OSM patch does not line up with either of USC's two outlines), 125th
Anniversary, Generations (a 21 ft bronze by A. B. Demetrios), McCarthy Quad /
Franklin garden, Crocker, Queens Courtyard (sunken; the flat ground cannot
show it), SOS courtyard, CAS Trousdale, Harris Hall entrance, Jefferson/Hoover,
Mudd Hall, the Bloom Walk fountains, and the Exposition Park Rose Garden pool.
**Not drawn at all** (only in USC's layer): about twenty small courtyard
fountains. For all of these the missing piece is a clear photograph.

## Phase 8f: Alumni House, Cinematic Arts, track and football, statues

Photographs are in `Additional Source Imagery/` (git-ignored,
reference-only). Source and license are unknown except where an image
carries a visible mark, noted below. All sixteen were opened.

| File | Shows | Used for |
|---|---|---|
| `Alumni House images/images.jpg` | Widney Alumni House, the front: door under a hood lettered ALUMNI HOUSE, five windows above, pediment in the roof, brick steps | Front wall, door, pediment |
| `Alumni House images/images-1.jpg` | The opposite (north) side across a brick plaza and lawn: five windows over five, hipped roof with dormer and railing | Back wall, roof |
| `Alumni House images/images-2.jpg` | Small corner view (Getty Images watermark, credit Barry Winiker): front and one side | Roof only; too small to count the side windows (closer photographs of the west wall fit five) |
| `Bloom Football Images + track images/images-3.jpg` | Aerial: red track with green infield and stands along one side; in front, a football field with a cardinal end zone lettered USC | Track, stands, end-zone style |
| `.../images-4.jpg` | Track level: red lanes, water jump inside the curve, stands on the far side | Lane surface, stands |
| `.../images-1.jpg` | Practice fields from above: grass beside a lined field, cardinal USC end zone, wall with FIGHT ON banners | Yard lines, end-zone style |
| `.../images.jpg`, `images-2.jpg` | **Architect's renderings** of the Bloom Football Performance Center, not photographs | Identification only; the building is not modeled from them |
| `SCA images/images.jpg`, `images.png` | Site plan of the six Cinematic Arts buildings (SCA, SCB, SCC, SCE, SCI, SCX) and the park | Which outline is which; courtyard and fountain position |
| `SCA images/images-1.jpg` | The Fairbanks statue from the front on its round fountain, ring of red and yellow flowers | Fountain, flower ring, statue's facing |
| `SCA images/images-2.jpg` | The courtyard (dreamstime watermark, Chon Kit Leong): cream plaster, ground-floor arches, tower, ring paving | Walls, paving rings |
| `SCA images/images-3.jpg` | A tower with an arched open top and tile roof | Tower |
| `SCA images/images-4.jpg`, `images-5.jpg` | Complex from above and from a balcony: tile hip roofs, lawn | Roofs |
| `SCA images/images-6.jpg` | The statue from behind with the three-arch pavilion beyond | Pavilion, statue's facing |

Also used: the 2024 aerial photo and LiDAR in `source-data/`, USC's
footprints, turf outlines, and fountain layer. Facts read from USC and
other pages are cited in each part.

### Identities

- **Alumni House** is the Widney Alumni House, record `usc/ALM` (not the
  Widney-named buildings elsewhere). Its front faces south onto Childs Way;
  the recess in USC's footprint is the doorway.
- **Track:** Allyson Felix Field at Katherine B. Loker Stadium (formerly
  Cromwell Field), record `usc/LTS`. USC: 8 lanes, 42 in wide, seating on
  one side.
- **Football:** the practice fields west of McClintock Avenue (Howard
  Jones Field; a full-length turf field added in 2024). The Bloom Football
  Performance Center (`usc/BFC`, opened 2026) stands on the former Brian
  Kennedy Field; the 2024 aerial photo still shows that small field.
- **Cinematic Arts:** the plan's six codes match six USC records. The
  photographed courtyard is the main building's (SCA).

### Widney Alumni House (`alumni-house.js`)

White siding down to the ground, with siding lines, a belt course between
the floors, corner boards and two pilasters on each wall; five window bays
on every side. Paneled double door with a glazed transom, the name on two
lines (WIDNEY / ALUMNI HOUSE) on a frieze above it, a raised flat hood on
consoles, brick steps. Bracketed cornice, low grey roof cut off flat with a
balustrade, a narrow pediment with a half-round window over the front's
middle, and eight dormers, two on each slope (glazed at the front, louvered
elsewhere). Wall height 9.6 m and roof top 12.3 m follow the survey (the
record said 13 m). Collision is one closed rectangle at the wall face; the
steps and doorstep are walkable.
Guesses: the whole east side (copied from the others; no photograph shows
it), the louvers in the north and east dormers, and the door's panels.
Estimates: window sizes (about 0.2 m either way), the depths of the hood,
frieze and consoles, dormer sizes, the number of brackets, the balusters'
pattern. The siding lines are 0.45 m apart, wider than the real boards, so
they do not shimmer from far away.
Not modeled: a pale roof projection about 5 m long near the middle of the
east side (seen from above only; its height and depth are unknown), the
brick planter walls beside the front steps, the window hoods' carving, the
steps' handrails, the brick plaza's benches and round planter. USC's data
lists three entrances on the north wall, but the photograph shows no door
there, so none is drawn.

### School of Cinematic Arts (`cinema.js`)

- All six buildings: cream plaster over a pale stone ground floor and red
  stone base (Stone World describes those materials), round ground-floor
  arches, tile hip roofs (the aerial photo shows them on all six). Eave
  heights from the survey; before, they were red brick blocks with flat tops.
- Main courtyard: ring paving, flower ring, the fountain
  (`fountains.js`, USC's outline) with the Fairbanks statue, the open
  three-arch pavilion on the north side (survey: a 7.5 m structure there),
  and the tower at the south-west corner (survey: 27.7 m).
- Passages stay open: the pavilion's arches, the gap in the south link, and
  the courtyard itself.
- Estimates: window counts and floor heights; pavilion and tower details.
- Not modeled: balconies, upper loggias, pergolas, wrought-iron gates, the
  Muybridge statue, the other five buildings' individual features.

### Track, stands, football (`athletics.js`)

(Superseded in part on 2026-12-02: see "Allyson Felix Field, Loker Track Stadium, Colich Center" below.)

- Track geometry measured from the aerial photo and USC's infield outline:
  straights 96 m, inner radius 32.1 m (inside lane 394 m), eight 1.07 m lanes.
- Stands: nine stepped rows on USC's four outlines along the north side.
  Row count and height (to about 7 m, survey 7.5 m) are estimates.
- Football field: a 120 x 53.3 yard field centered in USC's turf outline,
  a line every five yards, cardinal end zones lettered USC, yellow goal
  posts. The photographs show this style on the older fields; the real
  markings and exact place of the 2024 field were not seen.
- Fourteen trees that USC's older tree list still shows on that field are
  left out (`usc/Tree/12063` to `12076`, with gaps).
- The Bloom center was built later (Phase 8h). Not modeled: infield markings, water jump, throwing areas,
  fences, netting, light poles, banners.
- Everything here is flat and walkable except the stands and goal posts.

## Phase 8g: arcade roof, Dauterive Hall, Leavey pool, Tommy Trojan's facing

New references (git-ignored, reference-only, source and license unknown):
`Additional Source Imagery/VPD Images/` (four images) and
`Leavey Images/IMG_2676.png`. A screenshot of the fault in part 1 was also
supplied.

| File | Shows | Used for |
|---|---|---|
| `VPD Images/images.jpg` | Photograph from the south-east: pale stone tower with the arched door at its foot, giant arched windows, striped base, row of small arched windows under the eaves, one-story brick arcade with tile roof at right | South and east walls, tower, arcade |
| `VPD Images/images-1.jpg` | Photograph into the north courtyard: glazed bay of three tall arches, entrance block lettered with the name, a stair each side, terraces | Courtyard |
| `VPD Images/9626270554_2e9fa7b157_b.jpg`, `images-2.jpg` | **Architect's renderings** (courtyard side; south-east corner) | Cross-checks only |
| `Leavey Images/IMG_2676.png` | Leavey from the south-west on an overcast day: pool raised on two stone steps with pale coping, striped piers carrying an open grid of dark beams, stone planters with hedges between the piers, the low tiled wing, the facade | Pool, frame, planters |

### 1. The detached arcade roof

The screenshot shows the three-arch pavilion on the north side of the
Cinematic Arts courtyard (`cinema.js`, added in Phase 8f). Cause: the kit's
hipped roof was only the tile slopes. It had no underside, so from walking
height the near slope was seen from below (invisible) and only a far slope
showed, as a thin wedge; and because the roof starts at the eave line and
overhangs, it passed 0.3 m above the wall tops with nothing closing the gap.
Fix: `hipRoof` in `kit.js` has a `soffit` option that adds a level underside
and an upright edge board, with the tiles starting above it. Applied to the
pavilion, the courtyard tower, New North's deep eaves (same fault), and
Dauterive Hall's tower. Nothing was made double-sided.

### 2. Dauterive Hall (`dauterive.js`)

- Identity: Dr. Verna and Peter Dauterive Hall, record `usc/VPD` (HKS, 2014).
- From the survey: eaves 23.5 m (the record said 21.9 m), a tile band round
  a flat top (aerial photo), tower 30.9 m on the south front, a courtyard
  11 m wide open to the north with 14.4 m terrace blocks either side.
- From the photographs: the three bands of the walls, the stone tower, the
  courtyard's glazed bay, entrance block, twin stairs, and lettering.
- The east arcade is a separate OpenStreetMap building that was being
  drawn 16.4 m tall; the survey shows about 5.3 m. It is now a brick arcade
  with a tile roof.
- Corrected later from street photographs of all four sides and
  `images.jpg`: the lower cornice at 10 m, paired second-floor windows, slim
  windows and one giant arch on each long side, pale stone fields with small
  windows in the tall arches, top-floor arches in groups, the tower's front,
  and the arcade's second south arch. The south porch is open: three arches
  lead to the shut main doors (USC's footprint and doors 1510-1512).
- Guesses: the porch's ceiling height (6.3 m) and the east part of its back
  wall, the paired windows on the north wing ends, five arches in every
  top-floor group, seven slim windows on the west (at least five are
  visible), the tower's north side, window sizes inside the tall arches
  (estimates from one photograph), stair step count. Not modeled: the
  patterns on the mosaic and carved panels, terrace pergolas and railings,
  the atrium skylight.
- The courtyard stairs, entrance block, and terraces are solid.

### 3. "Hollywood sign" at Cinematic Arts: not added

No reference for it could be found. Six differently worded searches of
USC, Cinematic Arts, Daily Trojan, and Annenberg Media pages and USC's
Flickr album for the school turned up no sign in that style at the complex,
permanent or temporary (only a 1987 student prank on the real Hollywood
Sign, off campus). Its wording, place, size, and supports are therefore
unknown, and nothing was modeled. A photograph of the installation is needed.

### 4. Leavey Library front (`leavey.js`, `fountains.js`)

- Pool: raised on two broad stone steps (0.3 m and 0.6 m) with a pale
  coping at 0.9 m and still water just below it. No jets. Outline from
  OpenStreetMap; the step widths (0.75 m each) and heights are estimates
  from the one photograph. The whole stepped block blocks walking.
- The "pergola" is now an open grid of pale beams on broad striped piers,
  not a roof, with stone planters and hedges between the piers. (The beams
  were first drawn dark; sunlit photographs show pale stone.)
- Not done: the herringbone direction of the brick paving, the stepped
  stone blocks along the pool's far side, lamps on the piers, the raised
  terrace level behind the planters (the ground stays flat).

### 5. Tommy Trojan's facing

- **Model:** every statue file made by `npm run statues` now has its front
  along +z (checked by rendering each from the front, side, and back). The
  source scene's own turns are undone in the script, and the loader adds no
  correction (`modelFront` is 0). `facing` in `statue-spots.js` is the only
  setting that turns a statue, and the pedestal uses the same number.
- **Before:** `facing` was 1.0814, campus east, toward Trousdale Parkway.
  That value came from an earlier reading of photographs; the supplied
  scene had simply copied it.
- **Evidence:** a 1937 photo caption (Water and Power Associates) puts the
  torch on the south side of the base, and USC Libraries says the torch is
  on the back of the pedestal; usc.edu describes Bovard to Tommy's left and
  Trousdale to his right. Both mean he faces north.
- **Change (superseded, see below):** `facing` was set to campus north
  (2.652). This was wrong: it turned his back to Hahn Plaza.

#### Tommy Trojan's facing, corrected

The Phase 8g change above read the written sources as "his chest faces
north". The photographs show otherwise, and they are the stronger evidence.

- **Verified direction.** The side of the monument under his chest (the
  long pedestal face with the scholars relief) faces **campus south-east**:
  diagonally across Hahn Plaza toward the crossing of Trousdale Parkway and
  Childs Way, compass bearing about 163 degrees (close to true south). He
  strides, looks, and points his sword and shield to his own left, which is
  **campus north-east** (bearing about 73 degrees, close to true east).
  Bovard's south end is behind him. His chest and his head point different
  ways; `facing` describes the chest side.
- **Evidence (photographs in `reference/tommy-trojan/`).**
  `tommy_sunset_eejcc.jpg`, `tommy_2024_lchung.jpg`,
  `tommy_closeup_jpenate.jpg`, `tommy_2007_bestweekevr.jpg`, and
  `tommy_ducttape_fans_bobak.jpg` all show his chest and the relief face of
  the pedestal square-on, with Bovard's south end wing, its corner
  drainpipe, and the tower behind. Lining up the statue against that corner
  and the tower on the map puts those cameras between 30 and 60 degrees
  east of campus south, so the face they see square-on points south-east.
  A pedestal lined up with the buildings would show a second face in at
  least one of these photos; none does. `tommy_1954_twogood_scale.jpg`
  shows the narrow "THE TROJAN" end under the shield, which is the
  north-east end.
- **How it was checked.** The app was rendered from the photographers'
  positions with the monument facing campus south, south-east, and east.
  Only south-east matches both the near photo and the sunset photo (chest
  and one pedestal face toward the camera, shield on the right).
- **Model axes (inspected, unchanged).** `tommy-trojan.glb` has one node
  with no rotation. Its chest side is +z, the shield and stride are +x, and
  its base runs along x (measured: 0.9 degrees off). The loader's holder is
  the only turn applied; no parent adds another. So `modelFront` stays 0,
  and the model was not the fault: the geographic `facing` was.
- **The one adjustment.** `facing` for Tommy Trojan in
  `src/landmarks/statue-spots.js`: from `1.0814 + Math.PI / 2` (campus
  north) to `1.0814 - Math.PI / 4` (campus south-east), a turn of 135
  degrees. Read back from the running app: the holder's turn is 0.296
  radians, the chest side points campus south-east, the stride points
  campus north-east.
- **Unchanged.** Position (0, 0), scale, height (2.74 m), and contact with
  the pedestal (lowest point at 3.45 m, the pedestal top). The pedestal and
  its brick steps take the same `facing`, as before, because the real
  monument stands diagonally; this was not done to make up for the model.
- **Confidence and open points.** Good that he faces the plaza from the
  south-east quadrant; the exact angle is an estimate, good to about 15
  degrees. The written sources used in Phase 8g (a 1937 caption placing the
  torch on the south side; usc.edu's "Bovard to his left, Trousdale to his
  right") do not fit this neatly and are not explained. The 2024 aerial
  photo is too coarse (0.6 m) to show the pedestal's angle.
- **Verification views.** From Hahn Plaza south-east of the statue (the
  view in the reported screenshot): chest and sword toward the camera,
  shield on the right. From campus east on Trousdale: front three-quarter.
  From campus north-east: the shield faces the camera. Sheets are in
  `reference/screenshots/tommy-facing/` (not published).
- Also corrected from evidence: George Tirebiter now faces campus south
  (USC News: toward Exposition Park) and Douglas Fairbanks faces the north
  pavilion (supplied photos). Traveler already faced Tommy.

## Phase 8h: Bloom Football Performance Center; walkable Doheny steps

### Identity
The Ronald H. Bloom Family Football Performance Center (USC's own record
name), code BFC, record `usc/BFC`. USC Athletics: three storeys and a
basement, about 163,000 sq ft, opened 5 August 2026, architect HNTB, at
Howard Jones Field beside two full-length practice fields
(usctrojans.com/bloom; today.usc.edu). In the scene it stands south of the
practice fields and west of McClintock Avenue, across from the track.

### References
| Source | Shows | Used for |
|---|---|---|
| `Additional Source Imagery/Bloom Football Images + track images/images.jpg` | Architect's rendering from the south-east: glass lobby at the corner under a soaring roof slab, brick base with a cream SC / BLOOM panel, palms, a lower range along the south walk | Overall massing, lobby, south range |
| `.../images-2.jpg` | Small architect's rendering from above | The single large pale roof, entrance side |
| `.../images-1.jpg` | Photograph from the fields while under construction: three levels, balconies, brick ends | Storey count, field side |
| usctrojans.com/bloom, four exterior photographs (viewed, not stored in the project) | Field side with the brick-framed glass wall, balconies, white columns and the roof's sharp corner; both SC / BLOOM panels close up; palms and lamp banners | Field side, panels, roof edge, colors |
| `reference/building-photos/usc-BFC/4-from-W.jpg` (Look Around stop 51, under construction) | South-west corner and the south side: two-storey finned brick, open third level on columns, one long high roof | Roof height, south-west pavilion, south range, third level |
| `reference/building-photos/usc-CTF/2-from-SE.jpg` and `extra-4-stop272.jpg` (stop 272, nearly finished) | South roof edges, glazed south range, brick pier rising to the roof, deck railing with a window and pale wall behind | Roof height, east pier, deck room |
| `reference/building-photos/usc-LTS/4-from-SE.jpg` (stop 68, distant) | East front: level roof, lobby glass, brick pier with the cream panel, shaded deck | Level roof, east front |
| USC's building footprint | The outline, with the lobby corner, the recess beside it, and three smaller recesses | Every wall position |

The 2024 aerial photo and LiDAR survey predate the building and show the
old field, so they gave no heights. Source and license of the supplied
images are unknown; none is used as a texture.

### Modeled (`bloom.js`)
- **East block:** brick base about 10.6 m tall with tall narrow windows in
  cream surrounds; an open roof deck on the third level with a railing and
  a white column; an enclosed glazed third floor on the south side. The
  brick pier behind the SC / BLOOM panel rises to the roof, with a room
  behind it on the deck.
- **Roof:** one thin level slab over the whole building, with a dark edge
  and tan underside (underside 14.9 m, top 15.45 m), overhanging every side.
  Its south edge jogs 1.3 m at the lobby.
- **South range:** brick to 7.4 m with tall narrow windows, and glazing
  above it up to the roof, from the lobby's recess to the south entrance.
- **Lobby:** a glass box at the south-east corner rising to the roof, with
  the narrow recess beside it from USC's outline.
- **Panels:** cream panels with SC, BLOOM and FOOTBALL PERFORMANCE CENTER
  on the east front (with a low brick planter) and on the south wall inside
  a brick pier.
- **Field side:** a two-storey glass wall in a brick frame with a small
  clock, then a glazed ground floor with a roll-up door, a second-floor
  balcony and the roof deck above.
- **West block:** two storeys of brick (11.8 m) under the main roof, with
  six tall glass openings to the turf field in one central group, a cardinal
  USC sign, tall slots between brick fins at the south-west, and an entrance
  recess on the south side. Its third level is an open terrace with railings
  and white columns round an enclosed core.
- Six fan palms along the east front. Inventory trees under the roofs are
  left out (USC's tree list predates the building).
- Collision is USC's footprint plus the planter and palm trunks. The space
  under the roof at the lobby corner and every recess stay open.

### Approximations
- Heights are triangulated by eye from Look Around stops 51 and 272, good
  to about 0.7 m.
- Where the east block meets the west one (taken from a notch in the
  outline), the roof's north overhang, and the palm positions.
- On the west block: the number of slots at the south-west (ten), the west
  and north column spacing, and how far the third-level core reaches and its
  windows. Its third level and field side were seen only under construction.
- The depth of the room behind the brick pier on the east deck.
- Only the south corner of the west end was seen; its windows are a guess.
- The SC monogram is plain lettering, not the interlocking carved one.
- Not modeled: entrance steps and plaza paving, donors' plaques, sunshade
  detail, the deck's video board content and court, lamp posts and banners,
  rooftop equipment. The cardinal FIGHT ON wall in the construction
  photograph is absent from USC's 2026 photographs and was left out.

### Doheny Library steps
The entrance steps and terrace are now real walking surfaces (see SPEC
Phase 8h). The terrace's two front walls still block; the steps count as a
slope touching the front edge of each step.

## How it fits together

- `src/landmarks/index.js` lists the hand-built landmarks. `src/buildings.js`
  hands those building records to their builder instead of drawing automatic
  walls, and skips any tower or building part that belongs to them, so nothing
  is drawn twice. Each building keeps its id, code, name, and place in the
  building list.
- One exception: the Medicine Crow Center keeps its tower record
  (`LANDMARK_KEEPS_TOWERS` in `index.js`), so the tower is drawn exactly as
  before the building was hand-built.
- `kit.js` and `kit-walls.js` are the shared parts: walls with real recessed
  openings (round, pointed, or flat tops), striped walls, boxes, columns,
  domes, spires, hipped and gabled tile roofs, stairs, and lettering.
- Everything goes into the existing building meshes plus one flat-colored
  "landmark details" mesh and one lettering mesh.
- Walking: each landmark keeps its USC footprint as the blocking outline,
  plus anything new that sticks out (Doheny's terrace and steps, the Tutor
  stair, pedestals). Bovard's ground-floor arcade and tower entrance, Heritage
  Hall's arcade, the Tutor passage under the bridge, and the Sword arch stay
  open to walk through.

## Notes per landmark

**Doheny (DML).** Footprint: USC, 53 m across the front, 75 m deep. Heights
are estimates from photos: wings 13.5 m, center block 16.5 m, stack tower
22.8 m (this last one matches OpenStreetMap's `height=22.8`; its corner bays
rise 0.25 m more). The earlier single 29.3 m block came from USC's "8 floors x
12 ft", which counts book-stack levels, not the outside wall. Roofs are flat
(confirmed by an aerial photo). The long sides follow street-level
photographs: 5 m bays either side of a middle pavilion, tall reading-room
windows toward the rear on the south, twin doors in the south pavilion. The
north wing's rear end repeats the front, also from photographs. Photo-read
sizes may be off by about 0.4 m in height and 0.5 m along the wall.
Guesses: the brick color (Hancock's, by eye); the bays nearest the rear (three
or four a side were measured, the rest repeat the spacing); the pavilions'
upper windows; the lantern posts' size; the frieze panels' spacing.
Simplified: the herringbone panels (upright bricks), the terrace wall's stars
(diamonds), the round relief and gold mosaics over the doors (plain shapes),
the Shakespeare and Dante statues (plain blocks).
Not seen: the south wing's rear end (drawn plain), the tower's sides and back,
the courtyard today (USC's outline is used). Known differences: the rear range
is drawn 13.5 m tall, but photographs show a wall and loggia of about 4.5 m
with a gate; the middle pavilions really rise to about 17.3 m; the tower's
lower shoulders are probably wider. The fountain in front is not part of this
model.

**Bovard (ADM).** Footprint: USC, 78 m front. Tower top 34.1 m is
OpenStreetMap's measured height (one photo caption says 116 ft = 35.4 m).
Previously that 34.1 m was applied to the whole building. Corrected December
2026: the tower's face stands 4.3 m behind the end wings' front and the
arcades' piers 7 m behind it, both from USC's outline, which also gives five
arches a side, 3.85 m apart. The arcade is about 3 m deep, with its doors
10.8 m behind the wings' front. Estimates from photo proportions: the wings'
15.5 m eaves, the links' 12.5 m, the tower's 12.4 m width (USC's outline
suggests about 11.4), and all window sizes. The stepped stone doorway narrows
to 3.8 m. Eight round shafts carry eight plain figures (no likenesses); the
seal is only its colors. The auditorium's rear wall is plaster with four
buttresses.
Guesses: the links' roof behind its front slope, and the auditorium's flat
roof running forward to the tower's back (from a coarse aerial photo); the
heights of the links' windows and which top arches are blind; the end wings'
inner side walls, drawn plain; three bays on the wings' long sides; the
auditorium's side walls and the size of its rear windows.
Not modeled: the steps and low walls in front of the doorway and arcades (the
ground is level), the small balconies beside the end wings, the ivy, twisted
columns in the belfry, the rear pavilions' slight projection.

**Tutor Campus Center (TCC).** Footprint: USC. Height 20.4 m is an estimate
(USC gives 5 floors). The plaza side has four levels as in photos: shopfronts,
arcade walkway with stone balustrades over pierced panels, paired windows, open
columns under the eave. The passage side carries the shopfronts and arches on
past the glass bridge, with its arches closed. The south end has five bays and
the building's name; the north block has its name, arches and tall windows on
the north. The west side is red panels in its northern half and striped stone
and brick in its southern half. Clay tile edges the roof on the plaza and the
south end. The brick is the mixed pinkish brown of Sample Hall. The stair (two
flights) and the fountain wall are in `tutor-plaza.js`, the water in
`fountains.js`. The glass bridge to Sample Hall stands where an aerial
photograph shows it (about 1.5 m either way), ends in that building's wall and
reads TUTOR CENTER on both faces.
Read from photographs, about 0.5 m: heights of windows, stripes and lettering.
Guesses: the red panel wall north of about its middle (its first four window
places repeat the visible ones) and its single windows' exact places; the north
block's west face (left blank); window panes, recess depths, the balusters'
thickness and the pierced panels' holes.
Known differences, left as they are: the bar and the north block are both
20.4 m, while photographs suggest eaves of about 17.4 and 21.4 m; the north
block's upper floors really stand about 4 m behind a terrace; a southwest
projection and a north annex on the west side are missing; the real porch is
wider and shallower, with four piers; the real arcade floor is about 5.5 m up
(4.2 here), its arches are 3.64 m apart (4.07 here), and the stair curves.

**Heritage Hall (HER).** Rebuilt 2026-12-31. Walls and piers: USC's survey
footprint, which draws every pier as a square: 12 to a long side, 2.43 m
apart, and 8 in a recess in each short end. Roof plan: OpenStreetMap's rounded
rectangle. Heights are read from four street photographs with known cameras:
brick 7.1 m, glass 6.9 m, arch crowns 7.3 m, soffit 8.4 m, roof top 9.3 m. The
brick corners are round, and the roof's white underside curves up and out from
the brick to a thin lip. Guesses: the exact curve and the lip's thickness, the
plain dark-framed glass behind the short ends' arches, the door panes and
glass bars, and the small west annex (plain salmon brick, 4.7 m). The real
floor stands about 1.5 m above the street behind wide steps; the model keeps
it at street level without them, so its roof ends 1.8 m under the LiDAR
height. Not modeled: the doors in the short ends, planters, flagpoles, the
north annex's lettering, rooftop equipment, "The Wild Bunch" bronze.

**USC Village.** Only the five buildings around the central plaza and the
clock tower are treated; the rest of the Village is unchanged. Each keeps its
USC footprint, which is the whole block at ground level, so upper-floor
courtyards are filled in. Height 21.3 m is USC's published "70 feet"; the
spire top at 44 m is USC's published 145 ft. The tower's stage heights and its
exact spot along McCarthy Honors College's plaza side are estimates. Not
modeled: gables, bay windows, cream stair towers, brick patterning, the plaza's
brick paving pattern, the fountain jets.

**McCarthy Quad.** Photos show open flat lawn with nothing permanent in it, a
row of oaks on the north edge, two rows of trees on the east, and the pool in
front of Leavey Library. The saved data already has the lawn, the X-shaped
paths, the pool, and the recorded trees, so nothing was added.

**Tommy Trojan.** Position: OpenStreetMap node 2305853438 (the map origin).
Pedestal about 3 m tall (published figures disagree: about 2 m and about 3 m;
photos with people favor 3 m). Facing: chest toward Trousdale, square to
Bovard, inferred from photos.

**Hecuba.** Position: OpenStreetMap node 5237417648. Statue 12 ft on a 9 ft
bronze drum (USC Today says 8 ft) on three round dark steps. Facing is not
confirmed.

**Neil Armstrong.** Position from Wikipedia's coordinates (34.02015,
-118.2885667); it is not in OpenStreetMap. It stands on a low slab. Facing is
not confirmed.

**The Trojan Sword.** Identified from the USC Libraries "Trojan Iconography"
guide: a 2012 piece at the John McKay Center, a sword plunged into a white
stone column in front of a brick and stone arch. The arch is placed on two
small piers in USC's McKay Center footprint that match it in size and spacing;
the sword is placed 3 m in front by estimate. Sizes are estimated from two photos.

## Annenberg School, Wallis Annenberg Hall, Michelson Hall (exterior pass)

Three buildings that had the automatic brick-and-window treatment were
given their real exteriors. Their heights, placement, and footprints were
corrected later, see below: OpenStreetMap's 24 m for ANN and 18.7 m for ASC
(which fits only its rooftop units), and MCB's recorded 14.6 m. The
identities were matched by USC code and address: Wallis Annenberg Hall is
`usc/ANN` (3630 Watt Way, the L-shaped footprint west of the bookstore); the
1976-80 school building is `usc/ASC` (3502 Watt Way, the long jagged footprint
south of it, its surveyed main door at the notch on the campus-west side);
Michelson Hall is `usc/MCB` (the 79 by 48 m block at Childs Way and Downey
Way with the entrance court on its campus-east side).

**Wallis Annenberg Hall (ANN), corrected.** Now built from five photographs,
LiDAR, and USC's detailed footprint and surveyed doors. The walls stop at
19.3 m and the roof rises to 22.5 m (LiDAR; the earlier 24 m came only from
OpenStreetMap). Four rows of windows, not five: in each bay one tall pointed
limestone panel holds the two lower rows, with a rectangular panel and a
pointed one above and a single limestone cornice between those two. The west
and north sides each have two gabled brick wings with a limestone bay standing
0.5 m out, and a tile slope between them. The plaza corner is flat-topped,
with one big glazed arch on each of its two faces, centered on surveyed doors
1024 and 2200, and the hall's name over both. Doors 1099 (west) and 425 (south)
are drawn; two drawn doors that are not in the survey were removed. Every door
is shut. Window, panel and arch heights are read off the photographs, good to
about 0.5 m.

Guesses: the wings' apex at 22.5 m (LiDAR's highest value; it may be nearer
24); the plaza corner level with the walls beside it (LiDAR gives 20.5 m);
the north crest as high as the west one (LiDAR gives 20.9 m); the wings' window
sizes; and the whole southeast courtyard, which no photograph shows. It repeats
the street bays, and its surveyed doors (467, 2201, 2202, 2203) are not drawn.
Straightened: the eave between the wings runs in front of the walls' 0.3 m
jogs. Not modeled: the carved tracery, the corner quoins, the small pointed
niches in the gables, the number 3630, the lights over door 1099.

**Annenberg School for Communication (ASC), rebuilt 2026-12-31.** From Look
Around views (west, northwest, south, east, northeast), the two photographs of
the west entrance, LiDAR, and USC's footprint and surveyed doors. The roofs
step: 13.4 m over the west part, 15.2 m over the east wing, 14.3 m at its end,
4.7 m over the low north block and 8.2 m over the link beside it, with rooftop
units at 17.4 and 18.2 m and the southwest tower at 17.3 m. The west part has
two tan floors with gridded windows under one white floor that stands out over
them, with 1 m slot windows between fins and a coffered underside. The east
wing has a plain tan base to 4.7 m under one tall white finned part, which
overhangs at the east end. The west entrance (surveyed door 151) keeps its
lettered white box; its piers are now tan. A second lettered box stands on the
south side over glazed doors (surveyed door 3724), with door 3725 beside it.
The footprint still blocks walking, and the ground under the overhangs is open.

Estimates: window sizes and floor lines are good to about 0.5 m; the east
wing's base to 1 m; the south box to 1.5 m; the overhang (1.6 to 2.2 m) is read
off photographs, not measured. Guesses: the low north block's strip windows,
the courtyard walls, the southeast face, and the tan color of the southwest
tower. Simplified: sloping and irregular roofs are flat boxes, and the white
floor runs straight over the footprint's small jogs and the south stair recess.
Not modeled: the south stair and light wells (the ground stays level), the open
stairs and galleries, the planted balcony, the banners, and the round column
under the east end.

**Michelson Hall (MCB), corrected.** Now built from nine photographs, LiDAR,
and USC's footprint and surveyed doors. The walls rise to 20.6 m, not 14.6,
and carry a dark eave and tile roofs: a hipped roof on each wing with its
ridge at 26.3 m, and tile slopes up to a flat top at 25.2 m between them. The
three arches (3.6 m wide, 8.6 m high) stand back behind the stepped shoulders,
on the piers in USC's footprint, which also block walking; the porch behind
them is open. Over the arches are the hall's name, five large windows and five
pairs of small ones. The wings follow the photographs' rhythm of rectangular
and round-arched windows on the third floor, with pairs of small arches under
the eave. The middle of the west side is a main front, not a service side: five
big pointed windows over three pairs of glazed doors (surveyed doors 759, 757
and 758) and the name again. The porch's glazed doors are centered on door
1062. Every door is shut. Heights read off the photographs are good to about
0.5 m.

Guesses: the 20.6 m wall top (photographs give 19.7-20.6, LiDAR about 21.4);
the center's west eave level with the rest (LiDAR gives 20.6 m there); the
exact spacing of the window columns; the few windows on the shoulders and on
the wings' short west returns; the ground-floor windows on the north part of
the west side, behind a fence. Door 758 is drawn in the middle of its bay, 1.6 m
from its surveyed point. Not modeled: whatever stands on the middle of the roof
(LiDAR finds 27.3 m), the porch's two low steps, vaults and columns, the low
forecourt walls, the window tracery, the northwest service doors, and exit
doors 760 and 761.

### Construction repairs (2026-12-02)

All three looked broken up close: holes, walls missing from some angles,
loose pieces. Found by walking round each at close range, from above, and at
night, and by rays from all round (`scripts/check-exteriors.mjs`). The
causes, and what changed (shapes, heights, and footprints kept):

- **Every landmark, through the kit:** walls round an outline (`prism`,
  `loft` in `kit.js`) were turned to face away from the outline's center. On
  an L-shaped or notched outline the walls on the inner side then faced
  inward and could not be seen from outside. They now face out by the
  outline's direction.
- **Annenberg School:** each glass band was a separate wall moved 0.45 m back,
  with nothing joining it to the white bands, so there were open slits above
  and below every band and open slots at corners and jogs. Each long wall is
  now one white wall with the bands cut into it as real recesses (sill, head,
  ends, glass at the back), 0.3 m of white left at each end so corners stay
  solid; short jogs are plain white. The two 0.4 m blades in USC's footprint
  at the entrance are the piers that carry the box (photograph
  `1280px-USC_Annenberg_School_01.jpg`): they rose the full 18.7 m and now stop
  under it. The box sat 0.9 m above a separate canopy slab with a gap between;
  as in the photograph, its ribbed underside now sits directly over the glazed
  doors' wall, and the doors' wall and notch sides are no longer drawn twice.
- **Wallis Annenberg Hall:** the roof sits 0.6 m below the parapet, and the
  parapet had no inner face, so from above you saw through it. It has one now.
  The string courses and gables used a reversed wall direction and were drawn
  just inside the walls (invisible); fixed. The entrance bay's straight
  faces cut across USC's zigzag footprint, leaving brick and limestone
  crossing; the bay's faces now replace that stretch of the outline for the
  walls, the roof, and walking. The bay rose 2.2 m above the roof with no back
  and carried a pyramid with no underside; the photograph shows no tower
  there, so the bay now stops at the parapet. (It was then given a gable over
  each main face, a misreading since corrected: the gables are on the wings
  beside the corner.)
- **Michelson Hall:** the dark eave overhung with no underside (sky showed
  through it from the street) and, on the notched outline, some of its sides
  faced inward. It has an underside now. The arched screen stood alone at
  the mouth of an open court, one-sided, so from the court or its ends you saw
  through it, and above it the court was open to the sky. The photographs
  show the building whole above the arches with a vaulted porch behind them,
  so the court is roofed over at the top, the screen has its back and ends,
  and the porch has a ceiling at 9.9 m, walls with tall glazed windows, and
  the two small footprint pieces inside it as piers (they had been 14.6 m
  brick boxes with their own eaves). The screen's 1.3 m stone base ran across
  the bottom of every arch; the arches now go to the ground. The piers'
  collision sat 1.3 m in front of the screen; it was moved to where they were
  drawn. (The screen itself stood too far forward and has since been moved back
  to the footprint's piers, which now do the blocking.)

Remaining approximation: Michelson's porch is flat-ceilinged, not vaulted. The
Annenberg School's glass bands described above were replaced when it was
rebuilt on 2026-12-31.

## Open-sided roofs

OpenStreetMap's `building=roof` (a roof with no walls) is drawn by
`src/canopies.js` as a 0.4 m slab on posts, open underneath, at its OSM
height, a `heights.json` value, or 3.5 m. Only the posts block walking; the
slab is a ceiling overhead. Before this, every one was a solid block, 10 m
tall when no height was given. Hand-built landmarks mapped this way (the
Dauterive Hall arcade) draw themselves. Where the posts stand is not mapped.

## Los Angeles Memorial Coliseum (2026-12-02)

`src/landmarks/coliseum.js` (field, bowl, outer wall), `coliseum-parts.js`
(tower, peristyle, end blocks, boards, lights), `coliseum-geometry.js`
(shared positions), `coliseum-shape.js` (generated by
`survey/export_coliseum.py`), and `src/coliseum-ground.js` (the ground
round the bowl). Replaces USC record `usc/CLS`, which was drawn as a 34.9 m
ring of wall round a hole.

### Sources

From **LA Memorial Coliseum Data Pack - 2026-12-02** (supplied), organized
into `Additional Source Imagery/Coliseum references/` (photos, street
views, previews, PDFs, source pages, provenance, the pack's README and
START-HERE with links updated) and `source-data/coliseum-2026-12-02/`
(LiDAR, terrain, derived meshes and grids, aerial, map extracts,
measurements). Both are git-ignored; nothing from the pack ships.

- **2023-24 USGS LiDAR** (3.37 million points, cropped) and the derived
  0.5 m last-return grid: the bowl's shape. Used through
  `surface-grids.npz`, converted with the pack's transform and the
  project's 1 m easting correction. Heights relative to the pack's reference
  street level (55.008 m NAVD88). The GLB/OBJ meshes were not used as game
  geometry (trees, gaps, no walls).
- **Venue technical guide (Draft2024, PDF page 8 / printed 6)**: field 40 ft
  9 in (12.42 m) below street; last row 74 ft 11 in (22.83 m) above street;
  Scholarship Club tower 109 ft 4 in (33.32 m); Olympic cauldron 123 ft 6 in
  (37.64 m); field 53.33 x 120 yd; peristyle 15 arches.
- **Photographs**: contractor and architect (DLR Group) photos of the
  renovated bowl, the tower, and the peristyle from the east (2019-2023,
  sources in `provenance/download-sources.json`); five Google Street View
  captures of the perimeter (Mar 2022 - Jan 2025). Interior club photos were
  not used. The 2015 USC concept renderings and the NPS nomination (which
  predate the renovation) were not used as evidence of the current design.

### What the measurements say, and what was built

- **Field level** measured -12.55 m (median over 50,000 cells); the guide
  says 12.42 m below its street benchmark. The bowl is built at the measured
  level. The pack's warning holds: the ground model alone classifies much of
  the bowl as ground, so the shape was read from the last-return surface.
- **The bowl**: from the field's middle (-231.5, 722.3), long axis 179.1
  degrees (almost exactly east-west), 288 rays round the bowl find the field
  edge, 16 heights up the seating, the top row, and where the surface returns
  to the street, smoothed round the bowl. Field edge 41-100 m from the middle
  (85 m at the ends, 41 m at the sides); top row 21.2 m above the street on
  the sides and the west end (the guide's 22.8 m is to the last row's seat
  backs); down to street level at the east end, where the seats meet the
  peristyle deck; the tower side stops at street level, where the tower
  takes over. The seating is drawn as 36 stepped rows following the
  measured profile, red, with grey aisles every 7 slices and a cross aisle
  with tunnel mouths; a red wall round the field (the sponsor boards in the
  photographs); a red-brown apron and turf with football markings and
  yellow goal posts at the measured level.
- **Outer wall**: warm beige concrete just behind the top row, from the
  street to 1.6 m above the top row, with a row of flat-topped
  openings, two to a panel, under a maroon rim with a thin yellow line (as in
  the street views; their number, size and height are approximate). Its
  top follows the stands down where they drop beside the peristyle and the
  tower, so no crowd shows above it from outside; not the USC record's uniform 47.5 m or 34.9 m.
- **Scholarship Tower** (south side, 236-316 degrees): measured roof 31-32 m,
  lighting rigs to 33.3 m (the guide's figure). Two glazed loge bands over
  the lower bowl, a terrace of seats, the press-box block, a thin roof
  reaching out with lighting rigs, UNITED AIRLINES FIELD and OTIS BOOTH
  PRESS BOX lettering (from the contractor's photograph).
- **Peristyle** (east end): an arcade 4 m deep, 11.5 m high, 14 side arches
  plus the tall middle arch in the gateway (15, the guide's count), the
  gateway 24 m high lettered LOS ANGELES MEMORIAL COLISEUM over the Olympic
  rings, and the cauldron on its white pedestal to 37.64 m (guide). The
  arcade is symmetric about the gateway, so on the south it stops short of
  the end block and a plain wall closes the gap; this puts arches where
  USC's survey has the doors at both ends. Measured: the gateway's highest
  return 35.1 m, the end blocks 29.2 m.
- **End blocks** beside the peristyle (29.2 m, measured), the north-east one
  with narrow vertical slots, the south-east one with a red SC video board
  (photograph); the **west video board** (measured 56 m wide, top 37.4 m; its screen
  stands 0.7 m in front of the housing, so the two never flicker together);
  the **two light towers** on the north rim (measured 46.8 m); four slimmer
  poles and eleven flagpoles where the LiDAR has them.

### The ground round the bowl

The painted ground layers write no depth, so on their own they would not
hide anything below the street. `coliseum-ground.js` adds an invisible
surface just under the street with a hole the shape of the bowl's opening
(where the seats rise through the street); it writes depth only, so from
outside the bowl is seen only through its opening. No flat ground is drawn
over the field: the street-level grass mapped over the stadium is covered by
the bowl, and grass blades and trees are kept out by the stadium's outline.

### Walking (superseded 2026-12-02 by the entrances below)

Before the collision pass the stadium blocked walking everywhere except the
peristyle deck. Now every pedestrian entrance the model draws is walkable;
see the next section.

### Entrances (collision pass, 2026-12-02)

`src/landmarks/coliseum-access.js` defines every entrance once; the
drawing (`coliseum.js`, `coliseum-parts.js`), the walk surface (one
`levels(x, z)` surface for the whole bowl, so tunnels and the seats over
them are separate levels) and the collision (`bowlSolids()`) are all made
from it, so a tunnel is open exactly where it is drawn open.

**Sources.** The **2024 Coliseum Venue Map (USC Football)**
(`documents/2024-Coliseum-Venue-Map-USC-Football-1.pdf`, page 1 preview
1469 x 951 px) numbers the public tunnels T1-T28 round the bowl, mid-way up
the seating at the cross aisle. The **venue technical guide (Draft2024)**:
"Street Level/Concourse: main level of entry to the Coliseum; access to the
Peristyle and Olympic Plaza"; "For access to the concourse area, use Gate 16
(3900 Bill Robertson Lane)"; "For access to the field, use the field tunnel
(3960 Bill Robertson Lane)"; Gate 14 is the media/VIP entry. The **street
views** show the row of arched openings in the lower outer wall. **USC's
BuildingEntrance survey** has five Coliseum doors: 569-572 at the two ends
of the peristyle (reached through its end arches) and 568 on the south side
by the tower (no mapped path within 45 m, unresolved as before).

**Inventory.** Status for every entry: *walkable, checked* (in from the
street, out again, and on along the cross aisle and down the nearest aisle
to the field, `scripts/check-collision.mjs`). "Map" is the tunnel number's
position on the venue map; "map angle" the direction that gives from the
field's middle (degrees from west toward north); "built at" the middle of
the two slices the tunnel takes; "behind" what the tunnel passes under;
"bowl end" the height of the cross aisle where it comes out (m, street = 0).

| Entrance | Map (px) | Map angle | Built at | Behind | Bowl end | Notes |
|---|---|---|---|---|---|---|
| T1 | 1003, 770 | 216.1 | 215.0 | south-east end block | -2.42 | |
| T2 | 920, 812 | 227.0 | 223.8 | outer wall | -1.61 | |
| T3 | 840, 832 | 237.3 | 241.2 | Scholarship Tower | -6.47 | |
| T4 | 773, 840 | 246.5 | 250.0 | tower | -7.84 | |
| T5 | 716, 845 | 255.0 | 258.8 | tower | -7.84 | checked in the browser, both views |
| T6 | 648, 845 | 265.6 | 267.5 | tower | -7.84 | |
| T7 | 583, 845 | 276.1 | 276.3 | tower | -7.84 | |
| T8 | 518, 840 | 286.4 | 285.0 | tower | -7.85 | |
| T9 | 450, 830 | 296.8 | 293.8 | tower | -7.85 | |
| T10 | 378, 812 | 307.1 | 311.3 | tower | -7.09 | |
| T11 | 292, 770 | 319.7 | 320.0 | outer wall | -1.33 | |
| T12 | 218, 708 | 331.7 | 328.8 | outer wall | -1.26 | |
| T13 | 171, 630 | 342.8 | 346.3 | outer wall | -1.31 | |
| T14 | 146, 541 | 354.0 | 355.0 | outer wall | -1.31 | checked in the browser, first person |
| T15 | 148, 440 | 6.2 | 5.0 | outer wall | -1.32 | |
| T16 | 172, 352 | 17.2 | 13.8 | outer wall | -1.31 | |
| T17 | 220, 271 | 28.8 | 31.3 | outer wall | -1.30 | |
| T18 | 291, 210 | 40.4 | 40.0 | outer wall | -1.29 | |
| T19 | 380, 167 | 53.4 | 57.5 | outer wall | -1.27 | |
| T20 | 452, 150 | 63.6 | 66.3 | outer wall | -1.30 | checked in the browser, both views; walked under its seats and along them |
| T21 | 517, 141 | 73.5 | 75.0 | outer wall | -1.30 | |
| T22 | 585, 136 | 84.2 | 83.8 | outer wall | -1.29 | |
| T23 | 647, 136 | 94.2 | 92.5 | outer wall | -1.28 | |
| T24 | 709, 136 | 103.9 | 101.3 | outer wall | -1.27 | |
| T25 | 773, 141 | 113.5 | 110.0 | outer wall | -1.29 | |
| T26 | 840, 150 | 122.7 | 118.8 | outer wall | -1.27 | |
| T27 | 914, 167 | 132.1 | 136.3 | outer wall | -1.27 | |
| T28 | 1002, 208 | 143.4 | 145.0 | north-east end block | -2.53 | checked in the browser |
| Field tunnel | (guide) | west end, on the long axis | 0 | west seats | -12.55 (field) | 3.2 m clear; checked both ways and in the browser, both views |
| Peristyle | (guide, photos) | east end | 147-213 | the deck | 0 | through the gateway or any open arch onto the deck; the deck railing has a gap at every aisle, and the aisles lead down to the field; checked, and in the browser |

**Not entrances** (left closed, on purpose): the row of openings
high in the outer wall (dark recesses well above head height, as in the
street views), the tower's glazed loge bands and press box (premium rooms),
the end blocks' slots and video board, and Gates 14 and 16 as separate
gates (the concourse behind them is not modeled; each tunnel portal stands
in for its gate, concourse and tunnel together).

**How a tunnel is built.** Two of the model's slices wide (about 3 m at
the bowl, wider outside), 2.8 m clear (the field tunnel 3.2 m) under a
0.35 m slab. From the portal in the outside face the floor runs level at
street height, then slopes down at 10 degrees to the cross aisle. Where the
seats above are high enough to pass under, they roof it (a deck: walkable
on top, open underneath); nearer the bowl they are too low and the tunnel is
an open trench between seat blocks with 12 cm walls, as a vomitory is. The
ground mask round the bowl has a notch along each tunnel to its portal, so
the sunken floor is seen through the portal and nowhere else.

**Inside the bowl.** The cross aisle runs all the way round. Aisles (every
seventh slice) are redrawn as steps of a third of a row, walkable; the seat
rows themselves are 0.9 m steps (a jump each, as climbing over seats is).
The field lies 2.3 m below the first row: a body can drop onto it, and
leaves by the field tunnel. Street, cross aisle, seats and field keep their
measured elevations; no flat ground overlaps the bowl.

**Approximations.** Tunnel positions are snapped to the middle of the
nearest seating section (at most 4.2 degrees from the venue map); tunnel
walls follow the slices' radial lines; ramps stand in for the stairs at the
bowl end of each tunnel; the concourses inside the stands are not modeled;
no turnstiles or gates are drawn at the portals; the field tunnel's
position on the long axis is from the guide's description, not a plan.

### Approximations

Seats are stepped surfaces, not individual seats; aisle positions are evenly
spaced, not surveyed; the outer wall's openings are regular; the gateway's detailing
and statues, the Olympic plaza's statues, the field tents seen in the LiDAR,
the north-east end block's interior, and the tower's back (no photograph)
are simplified. The bowl's shape is smoothed round the ring.

## Allyson Felix Field, Loker Track Stadium, Colich Center (2026-12-02)

`src/landmarks/athletics.js` (track, stands, football practice field) and
`src/landmarks/colich.js`. Sources: **USC Track and Rawlinson Data Pack -
2026-12-02**, organized into `Additional Source Imagery/Track and Rawlinson
references/track-and-field/` (USC gallery photographs: the stadium 2017,
2020, 2023; the Colich Center opening 2022; source URLs in
`pack-documents/provenance/download-sources.json`) and
`source-data/track-rawlinson-2026-12-02/track-and-field/` (2023-24 LiDAR,
terrain, surface, May 2024 aerial, map extracts).

- **Track** (corrected): the red surface's edges in the 2024 aerial put the
  oval's middle at (31.65, -271.15) in campus-grid meters (it was 31.3,
  -270), the inner edge of lane 1 at 32.8 m (was 32.1) and the straights at
  93.4 m (was 96). USC publishes eight 42-inch lanes; that is kept. The
  inside lane then measures about 395 m: the 0.6 m photograph cannot settle
  whether the real layout is a standard 400 m, so the measured shape is
  used. Added: the steeplechase water jump inside the west curve and USC
  painted on the lanes (photographs).
- **Grandstand** (corrected 2026-12-31 from photographs,
  `reference/building-photos/usc-LTS`, and processed LiDAR): one unbroken stand
  along the north straight and round the west curve. A plain white front wall
  carries a level deck at 2.2 m, ten rows of benches climb at the LiDAR's slope,
  and a white back parapet leans 1.4 m out over the walk behind. Its top is
  7.6 m (LiDAR 7.5 m, photograph 7.6 m; an earlier reading of 8.4-8.7 m was
  wrong). Six stair aisles have handrails. Four passages run through under the
  stand and can be walked; the seats cannot.
  A cardinal banner lettered TROJANS TRACK & FIELD hangs on the front's far west
  end, and the white tower (15.8 m measured) carries a gold SC shield over
  TRACK & FIELD. Behind the curve stand a brick corner building with a white
  band (roof 4.2 m by LiDAR, top 5.1 m) and, on McClintock, low curved brick
  rooms with maroon doors (roof 2.7 m by LiDAR, top 3.3 m). Six light poles
  stand where the LiDAR finds them (20.6 m).
  Guesses: the row count (fitted to the slope), the curved aisles' places, the
  rails' details, the back wall's windows and all of it west of z -285, the
  passages' insides, one section all along (the LiDAR hints that the far west
  rows start higher), the west end wall's exact plane, the banner's lettering
  size, and the brick color. Left out: the terrace rail before the front wall,
  a white platform beside the tower, the storage door in the east end, and any
  gates in the passages.
- **Colich Track & Field Center** (corrected 2026-12-31 from street
  photographs, `reference/building-photos/usc-CTF`): red-brown brick on a
  cast-stone base, 12.8 m (LiDAR; USC's record was 4.5 m), with stone bands at
  their measured heights (5.1-5.45 m and 9.1-9.8 m). Each street wall has one
  tall window beside the entrance, three columns of narrow windows, then an end
  block with a third row; the red tile eave (11.2-11.55 m) stops at the end
  block. The entrance pavilion at the surveyed main door has brick piers with
  stone caps round a pointed stone arch, its glass set back to the door line, a
  pair of glass doors, a canopy, the building's name and its number, 3564.
  Seven risers between two planters climb to the door, whose floor is at 1.0 m;
  they can be walked, and the doors are shut.
- Unchanged: the football practice field markings beside Bloom.
- *Approximate*: the stand seating is stepped surfaces; the Colich
  Center's curved rear (its windows, its tile edge and its roof, which the
  LiDAR puts lower along the track side), its north end, the ground windows
  behind the street trees, the depth of its steps and canopy and the height of
  its hedges are guesses, and a metal street door on its west wall is left out;
  the field events beyond the water
  jump (jump runways, throwing circles) are not drawn: the photographs show
  them laid out differently from meet to meet.

## Rawlinson Stadium (2026-12-02)

`src/landmarks/rawlinson.js`, replacing USC record `usc/RWS` (drawn as a
5.5 m brick block). Sources: the same pack, organized into `Additional Source
Imagery/Track and Rawlinson references/rawlinson/`: USC photographs from the
opening (August 12 and 17, 2025; USC Today and usctrojans.com), the
women's soccer opener, and the 2026 lacrosse and soccer team notes (opened
August 17, 2025; 2,200 fixed seats, 2,500 game-day capacity; grandstand and
press box, viewing decks, formal entry plaza, LED video board, field lights,
natural grass). **The pack's 2023-24 LiDAR and May 2024 aerial predate the
stadium** (they show the old McAlister Field and construction) and were used
only for the surroundings; no measured height of the finished stadium
exists. Placement is USC's current footprint (three parts: the grandstand
wing, the east building, the small piece by the entrance).

- **Grandstand** on the south side: dark red benches in sections on grey
  steps, a red LED ribbon lettered RAWLINSON STADIUM, a covered concourse on
  dark steel columns, the press box (glass front, dark red ends) under a
  winged roof, white above and sage beneath, lettered with the name, and
  tall red pylons at each end. Heights from the photographs: seating to
  5.6 m, canopy 9.2 m, press box roof 12.6-13.9 m.
- **East building** (USC's short wing): brick, one story, red padded walls
  at field level, the Chad Peets Family Deck on its roof with a black railing
  and red, grey and yellow umbrellas (photographs), its name on the wall.
- **Video board** at the west end on red legs, lettered RAWLINSON STADIUM
  (photograph); **entrance arch**: brick with a cast-stone round arch,
  RAWLINSON STADIUM above it, iron gates, on USC's small footprint piece;
  four light poles; a black fence along the open north side.
- **Field**: natural grass with soccer markings (105 x 68 m, penalty and goal
  areas, centre circle, goals), within the space between the stands and the
  deck building. Lacrosse lines are not drawn (the photographs show the
  soccer layout).
- *Walking*: the grandstand, the east building, the board's legs, the arch's
  piers and gates (shut), the goals, poles and the fence block walking; the
  field is open. The concourse, the deck and the seats are not walkable.
- *Approximate*: every height; the number of seat sections; the
  deck building's windows; where the arch stands relative to the
  grandstand (on USC's small footprint piece; the photographs do not show
  its exact place).

## West 28th Street houses and The Moon (2026-12-02)

The fraternity and sorority houses on both sides of West 28th Street inside
the map, and the Moon apartments behind them on 27th, are hand-built
(`src/landmarks/row-house.js` for the shared construction,
`src/landmarks/row-houses.js` for each house's exterior,
`src/landmarks/row-house-blocks.js` generated by
`survey/export_row_houses.py`). The map's boundaries are unchanged.

### Which building is which

Matched by LA County Assessor parcel (situs address from the assessor's
portal, data effective 2026-11-27, cross-checked with the county
address-points layer and LADBS permits) and current occupant (USC Fraternity
& Sorority Life council pages, modified 2026-11-05; University Park IFC
chapter pages, about 2026-02; chapter websites). OpenStreetMap's names were
out of date at 833 W 28th (it says Chi Phi; Sigma Alpha Epsilon lives there)
and 728 W 28th (it says Delta Tau Delta, who moved to 688 W 28th in 2025).

| Map record (drawn) | Duplicate records not drawn | Address | Occupant now (source) | Built |
|---|---|---|---|---|
| OSM `way/426628705` | — | 938 W 28th St | Phi Sigma Kappa (UPIFC 2026-02; phisigusc.org/house) | 1950 |
| OSM `way/426628698` | — | 928 W 28th St | Kappa Sigma (USC IFC page 2026-11-05; UPIFC) | 1939 |
| USC `usc/DCF` | OSM `way/426628681` "Delta Chi" | 920 W 28th St (parcel split 2018) | **not confirmed** (USC Housing "920 28th Street" 2017-19; a 2024 rental listing) | 1965 |
| USC `usc/AEP` | OSM `relation/6344635` "Sigma Alpha Mu" | 904 W 28th St | Sigma Alpha Mu (UPIFC; ΣΑΜ on the building in the Feb 2026 street view). USC's page for AEPi also gives 904; the letters decide it | 1965 |
| OSM `way/426628684` | — | 834 W 28th St | Delta Delta Delta (USC Panhellenic 2026-11-05) | 1895/1937 |
| OSM `way/426628675` | — | 814 W 28th St | Alpha Delta Pi (Panhellenic) | c.1900/1924 |
| OSM `way/408307246` | — | 742 W 28th St / 2814 S University Ave | Zeta Beta Tau (UPIFC; rededicated 2024; ZBT on the front Oct 2025) | 1903 |
| OSM `way/408307258` | — | 728 W 28th St | **not confirmed** (Delta Tau Delta 2023-25, moved to 688 W 28th) | 1906 |
| USC `usc/LCA` | OSM `relation/6112758` | 720 W 28th St | Lambda Chi Alpha (UPIFC; usclambdachi.org) | 1963 |
| OSM `way/408307244` | — | 716 W 28th St | Beta Theta Pi (USC IFC) | 1987 |
| OSM `way/426628697` | — | 929 W 28th St (parcel now 5123002412) | Kappa Kappa Gamma (Panhellenic) | 1966 |
| USC `usc/SCF` | OSM `way/426628714` | 907 W 28th St | Sigma Chi (UPIFC; uscsigmachi.org) | 1963 |
| OSM `way/426628691` | — | 833 W 28th St | Sigma Alpha Epsilon (USC IFC; uscsae.org). OSM's "Chi Phi" is out of date | 1907 |
| OSM `way/426628674` | — | 813 W 28th St | Alpha Chi Omega (Panhellenic) | 1941 |
| USC `usc/SAM` | OSM `way/426628720` | 801 W 28th St | **not confirmed** (Delta Tau Delta 2001-15; USC still calls it "Delta Tau Delta House") | 1904 |
| OSM `way/426628692` | — | 737 W 28th St | Gamma Phi Beta (Panhellenic) | 1936 |
| OSM `way/426628676` | — | 729 W 28th St | Tusk Villas, a private women's residence (USC off-campus listing; University Living) | 1972 |
| OSM `way/426628802`, `way/1146410861` | — | 738 W 27th St | The Moon apartments (operator Stuho, "The Series") | 1959 |

Where a USC outline and an OSM outline describe the same building, the
game already keeps only one (the USC outline replaces the OSM one); the
county 2020 outlines in the reference pack are alternatives for checking, not
drawn. Where the occupant is unconfirmed no letters are drawn, and the place
name shown on arrival is the street address (`src/discovery-places.js`).

**The Moon.** The two two-story apartment buildings with a pool between them
(OSM `way/426628802` and `way/1146410861`, one parcel, 28 units, built 1959)
are The Moon. Its official address is **738 W 27th St** (county address
points list 738 W 27th St units 1-28 for this parcel; permits 2020-23 use
738 W 27th St and 2712 S University Ave; listings say 738 or 742). No
county record has a 734 W 27th St in 90007; the 734 W 27th St that listing
sites show is in San Pedro (90731). The parcel to the east (lot 21) is two
unaddressed parking lots. So the property modeled is the one at 738.

### Shapes and heights: what the measured data says

- **Footprints.** County footprints (imported into OpenStreetMap with
  `lacounty:bld_id`) for twelve houses and the Moon; USC's outlines for the
  five USC lists (DCF, AEP, SCF, LCA, SAM), each of which matches a county
  outline. Placement comes from these.
- **Heights.** The county heights in OpenStreetMap are 1-2.5 m taller than
  the 2023-24 LiDAR for almost every house (for example Kappa Kappa Gamma
  12.2 m in the county data, 8.8 m main roof and 10.3 m highest in the
  LiDAR; Delta Delta Delta 13.4 m and 10.9 m). The LiDAR measures the roofs
  directly and recently, so its heights are used.
- **Sections.** `survey/export_row_houses.py` fills each footprint with
  half-meter cells, gives each cell the roof height the LiDAR measured
  (highest last return, which reaches a roof under overhanging trees), sorts
  cells into one-story and main parts, and takes the largest rectangles that
  fit each, recording eave, middle and top heights and how much of each
  slopes. Boxes measured at ground level are open yards inside the outline
  (a pool court, a parking slot) and stay open. Half-meter jogs are lined up.
  The boxes were compared with the 2024 aerial photo by eye; the roof forms
  (dark pitched roofs, pale flat roofs) agree. Collision follows the boxes.
- **Roof pitch.** Where a box slopes, the rise is the measured top less the
  eave, capped at a normal pitch for its width (tree crowns over a roof
  otherwise read as a tall ridge).


### References

All reference images are outside the deployed site, under
`Additional Source Imagery/28th Street references/` (git-ignored), one folder
per house (`01-phi-sigma-kappa` ... `18-the-moon`), each with a
`sources.json` (page URL, image URL, owner, license, date, what it shows,
confidence that it is that address). Most are news, chapter, university, or
listing photographs with no stated license; one (Phi Sigma Kappa, 2013) is
public domain on Wikimedia Commons; the Flickr photographs of 834 and 814 are
CC BY-NC-ND 2.0 (Kansas Sebastian, 2011). None is used as a texture.

**Frat Row Reference Pack - 2026-12-02** (supplied): organized into the same
place. Its 58 Google Street View browser screenshots from 29 stops (imagery
dates Mar 2025 to Oct 2026; collected 2026-12-02; Google attribution kept in
each image) are in `00-street-view/` with the pack's `captures.json/csv`. A
`house-index.json` there lists, for each house, which screenshots show it,
worked out from each camera position and heading against the house's
footprint (the address in a screenshot's title does not identify the house
shown: the cameras look diagonally along the street). The pack's
README, manifest, provenance notes and START-HERE.html (links updated) are in
`00-pack-documents/`. Its 60 "existing photographs" were byte-for-byte copies
of the house folders above and were not kept twice. Its map extracts,
cropped aerial, terrain and LiDAR are in `source-data/frat-row-2026-12-02/`
(git-ignored). Stops 18-29 are east of the game boundary; the boundary is
unchanged.

### House by house

Shapes, heights, and roof forms for every house come from the footprint and
LiDAR (above); the details below come from the photographs.

- **938 Phi Sigma Kappa** (photos 2013 and 2025 renovation note; street views Feb 2026, stops 1-3). Flat-roofed 1950 modern block in white plaster with a dark base, a cedar-boarded middle bay, a deep white roof edge, a glazed entrance under a flat canopy, red ΦΣΚ stacked by the corner. *Approximate:* the courtyard gallery and red court behind are not modeled; window rhythm generic.
- **928 Kappa Sigma** (no photographs found; street view Feb 2026, stop 4). Cream plaster, dark hipped roof, an arched dormer and a brick chimney, a railed balcony across the upper front, a red timber frame over the entrance, a low brick wall. *Approximate:* the bay window and the second dormer; the sign seen in the street view is a banner and is not drawn.
- **920** (occupant unconfirmed; 2024 listing photos; street views stops 4-5). White Colonial Revival front with four round two-story columns, a black double door, iron Juliet balconies, large ground-floor glass doors, a side-gabled dark roof running along the street, a low brick wall. *Approximate:* the columns carry a flat entablature, not the small pediment over the door; the east one-story wing is the LiDAR's low box.
- **904 Sigma Alpha Mu** (street view Feb 2026, stop 6). Pale grey flat-roofed 1965 box, dark windows with two black awnings on the upper front, a dark glazed ground floor behind a low iron fence, grey ΣΑΜ high on the west end. *Approximate:* the dark recessed entry is drawn as large glazed openings.
- **834 Delta Delta Delta** (Flickr 2011; film still 1986/2010; street views stops 7-8). White French Norman front with a dark green band, green window surrounds and shutters, a steep brown roof with dormers, gold ΔΔΔ over the door, front steps, a black iron fence between white piers. *Approximate:* the two pointed towers and the 1895 Victorian rear are not modeled; dormers are evenly spaced.
- **814 Alpha Delta Pi** (Flickr 2011; street views stops 8-10). Sage-green plaster, cream trim, a two-story portico of square columns under a pediment lettered ΑΔΠ, a one-story porch across the front with a railed balcony on top and ALPHA DELTA PI on its beam, a grey hipped roof. *Approximate:* the octagonal rear tower is the LiDAR's tall box, not octagonal.
- **742 Zeta Beta Tau** (photos 2010, 2021, 2024; street view Oct 2025, stop 13). White plaster, dark window frames, a charcoal roof with its gable to University Ave, black ZBT over a deep glass entrance, large paned ground-floor windows, a low white wall capped in brick. *Approximate:* the University Ave picket fence, the paver walk with its inlaid letters.
- **728** (occupant unconfirmed; photos 2009, 2022, 2024; street view Mar 2025, stop 14). Slate-grey motel-style block: a gallery along the upper floor with black rails, the roof reaching out over it on beams, white doors and windows with arched heads below, a grey panel over the entrance. No letters (those in the photos belonged to earlier tenants).
- **720 Lambda Chi Alpha** (photos 2019, 2024; street view stop 14-15). Pale flat-roofed 1963 box, dark green ΛΧΑ over a long metal canopy, sliding glass doors below, wide upper windows, a black picket fence round the front court. *Approximate:* the round crest and the basketball hoop.
- **716 Beta Theta Pi** (USC photo 2026; street views stops 15-16). Cream plaster, dark hipped roof with small vents, a round porch of four white columns under a curved band lettered ΒΘΠ in black, a black-framed glass door. *Approximate:* only one direct photograph; the sides repeat the front's windows.
- **929 Kappa Kappa Gamma** (USC photo 2026; street views stops 5-7). Cream Georgian front, four tall pilasters round the door under KAPPA KAPPA GAMMA, iron balconies under the upper windows, a grey roof with six white dormers, a black door. *Approximate:* the dentil cornice; side wings from the LiDAR.
- **907 Sigma Chi** (chapter photos, modern and archival; street views stops 7-8). White modern block with a thin overhanging roof edge, the windowless street wall divided by grey strips, blue ΣΧ near its east end, a white plinth wall. *Approximate:* the floating upper volume is not set back; the breeze-block entry wing is the LiDAR's low boxes.
- **833 Sigma Alpha Epsilon** (USC and chapter photos; street views stops 9-11). Tudor: red brick below, white plaster above with dark half-timbering, a grey roof with a gable over the middle, purple ΣΑΕ stacked on the front. *Approximate:* the square-in-square timber pattern is simplified to posts and rails; the lions and flagpole are not drawn.
- **813 Alpha Chi Omega** (USC photo; street views stops 11-13). White plaster, black shutters, a front gable with gold ΑΧΩ and a round window, a porch of four round columns lettered ALPHA CHI OMEGA, a red door, a dark grey roof. *Approximate:* the brick planter walls at the sidewalk.
- **801** (occupant unconfirmed; seen only at a distance in street views stops 13-14). White plaster, dark hipped roof, round white columns at the front. No letters. *Approximate:* nearly everything beyond the colours and roof.
- **737 Gamma Phi Beta** (USC photo; street views stops 14-15). Red brick, tall white-framed windows with black shutters, white ΓΦΒ high on the front, a flat roof with a white railing round a roof deck. *Approximate:* the domed roof structures and the script name over the door.
- **729 Tusk Villas** (listing photos; street views stops 15-17). Warm tan plaster with cast-stone trim, a red tile roof with deep eaves, an arched entrance in a stone surround lettered TUSK, iron balconettes. *Approximate:* the tall stair windows and the round porthole windows.
- **The Moon, 738 W 27th St** (operator listing photos, undated, c. 2024-25). Blue ribbed metal upper floor with darker panels over grey plaster on both street ends, a carport under the west end with "The Moon" above it, a grey mesh gate lettered 738 - 742 between the buildings with the big grey moon sculpture in front, a pool court with galleries and horizontal rails, pale plaster outer sides. *Approximate:* the moon-printed glass pool fence, the planting, the string lights. The photos were matched to this property by the gate number, the operator's coordinates, the county parcel (two buildings of 1959 round a pool) and the corner at University Ave.

### Checks and cost

`scripts/check-exteriors.mjs` now also casts rays at every box of every house
and of The Moon from all round (222 checks): every ray meets a surface within
a recess's depth (The Moon's carport allowed). Collision follows the boxes,
columns, posts, and fences; porch floors and steps can be stood on. The
navigation data was regenerated; no door changed status. In headless Chrome a
walking view along the street draws in 0.4 ms (Hahn Plaza 0.6 ms, the same
machine), map view over the street 0.4 ms. Pictures before and after from the
same camera positions: `reference/screenshots/28th-street/` (not published).

## Look Around accuracy pass (2026-12-02)

**Sources.** 368 Apple Look Around panoramas captured around campus on
2026-12-02, held privately for reference and measuring only: they are not in
the repository, not published, and never used as textures. Each change below
was made by rendering the model from a panorama's own position and heading
beside the photograph, then checked against the 2023-24 LiDAR (bare earth and
last-return surface) where it reaches. People, vehicles, tents and event
equipment in the photographs were ignored.

**Heights** (`public/data/heights.json`, which always wins). 90 buildings
lowered to the top of their *significant* roof: the highest part covering at
least 40 m² or 8% of the footprint, so a stair head or plant room no longer
sets the height (Seaver Science Library 14.7 m, not 29-34 m; the
north-of-campus houses; the Coliseum gates). 19 raised to the LiDAR main-roof
height (BMO Stadium's outer wall line, Lucas, the Wallis Annenberg Building,
DPSS and others). Skipped: Oschin (under construction in the LiDAR) and
records whose LiDAR coverage is poor.

**Facades** (`src/facade-profiles.js`, shader in `src/facades.js`). About 50
new profiles from the photographs: the west campus and its apartments, the
parking structures, Exposition Park (the Natural History Museum's white
stucco, brick wings and glass; the California Science Center's salmon fins
and arched north front; IMAX, Lorsch, Oschin, the Wallis Annenberg Building,
CAAM) and named buildings off campus. A profile's `faces[]` entry can now
match by `region` (scene metres) as well as by facing. Profiles now win over
the "plain" stadium/parking treatment. Off-campus houses, flats and shops
without a profile get a street facade by kind and age (`streetFacade`):
clapboard or stucco houses with hipped shingle roofs, plainer flats, shops
with storefronts. New `shades` field: deep white sunshades (and sill ledges)
drawn in 3D over every glazed upper floor (`addSunshades` in `walls.js`).
Fixed: ground-floor storefront and tall windows that started inside the base
course did not draw.

**Ground below the street.** Walk surfaces can now be *cuts* (`{ ring, y |
ramp, cut: true }`, the ground replaced, heights below zero allowed), with
`below` surfaces for stairs inside them (`player/walk-surfaces.js`). The
sunken-ground mask (`coliseum-ground.js`) opens a hole in the ground for the
Coliseum and every cut. Used by:
- **Dr. Medicine Crow Center:** the paved deck 0.7 m up with four steps on
  three sides, a paved slope to the north, and the sunken garden 4.0 m down
  with its stair, hedges and planted parapet (LiDAR; no photograph reaches
  into the pit).
- **USC Village garage ramp** (`landmarks/sunken.js`): 13 m wide, falling
  3.1 m westward to a level apron at the garage door, steel railings on three
  sides, under the long open canopy (LiDAR; stop 307).

**Raised ground.** Leavey Library's limestone terrace, 0.8 m up, with the
porch flight, the east-end flight, cheek walls and parapets (LiDAR; stop 245).
The Village canopy's posts are round cream columns.

**USC Village** (`landmarks/village.js`, `survey/export_village.py`). The
exporter now gives each upper-floor outline its measured roof height
(`tops`): most wings are flat at 19-20 m and two (on McCarthy and Nemirovsky
and Bohnett) stop a floor lower at about 16 m. They were all drawn to a
21.3 m eave plus a 2.4 m roof (23.7 m). Each wing now divides its own height
into whole floors under a low brownish-red tile band. From the photographs
(stops 41, 159 and 188): the ground floor is brick, not pale stone, with
broad pointed arches in cast-stone surrounds over a stone plinth and belt
course; above, one white-framed window to a 3.6 m bay, not two. McCarthy's
dining hall (stops 78 and 167), drawn before as a one-story deck, is now its
own building: a brick hall with a steep slate-grey roof (eaves 7.6 m, ridge
11.7 m), tall traceried pointed windows, a great window in each gable end
between pinnacled buttresses, and lower aisles with 7.5 m parapets.

**Heritage Hall** (stops 79 and 315): on the two long sides the arcade runs
only across the recessed glass middle; the end blocks are salmon brick (no
longer red) under the 3-4 m cantilever of the white roof. Later photographs
showed a second pair of arcades, between the brick corners of the two short
ends. The arches stop below a solid band under the roof. The northern annex is
a glass-fronted pavilion between brick end piers under a white fascia band
(top 5.2 m, underside of the band 3.15 m).

**BMO Stadium** (`landmarks/bmo.js`; stops 62, 271, 328): replaces a 23 m
solid block. Grey board-formed concrete podium with pale buttresses and gates
on the north plaza, dark upper concourse, dark seating sloping to the pitch,
and the white canopy sloping from 19 m at its outer edge to 28 m over the
front of the stands (LiDAR 14-23 m outside, 26-30 m inside). OpenStreetMap's
separate grandstand record, which repeated the outline and z-fought with it,
is absorbed (`LANDMARK_ABSORBED`).

**Seaver Science Library** (stops 11, 42, 82): solid salmon brick masses with
no windows on the outline's convex hull; between them, recessed glass ribbon
bays under deep white sunshades and ledges.

**Student Union pergola walk** (`landmarks/pergola.js`; stops 6, 228, 270):
the vine-covered walk between the Union and Sample Hall, missing before.
Brick piers with concrete caps about 3 m apart, grey beams along each side,
arched ribs every 0.85 m up to a 3.95 m crown (LiDAR 3.7-4.0 m), a brick
donor wall on the south side, planters on the north. It follows the mapped
footpath at bearing 118; stop 6's own compass is about 18° off.

**Shumway Fountain** (stop 129), drawn before from written descriptions: a
brim-full round pool behind a 0.45 m rim broken by twelve square planter
piers, a cone of seven shallow cascade steps, a broad bowl on a pedestal, and
jets to about 4.5 m above the paving.

**Tommy Trojan:** the pedestal is light grey granite, not cream limestone
(stop 132). Proportions agree with the photograph.

**School of Cinematic Arts** (`landmarks/cinema.js`; stops 87, 277, 154, 85,
30, 103, 170; 2026-12-03). Also checked against USC's footprints and column
outlines, the 2024 aerial photo and the LiDAR.
- *All six buildings:* deep eaves with dark exposed rafter tails, a fascia
  and a boarded underside; a red-brown frieze under them; pale stone string
  courses at the ground floor's top (and the second floor's on taller
  buildings) and a stone cap on the terracotta base; blind round arches in
  stone surrounds along the ground floor (they were open dark arches); smaller
  upper windows in raised stone surrounds.
- *South wing over a passage* (new): the two blocks of the main building are
  joined across the courtyard's south side (LiDAR roof 15.5-19.7 m over the
  gap in USC's outline). Below it, a vaulted passage three aisles wide on two
  rows of piers, with hanging iron lanterns and dark diamonds in the paving
  (stop 154). It is a covered walk (people walk through; drones cannot land
  under it).
- *Courtyard arcades* (new): one storey along both long sides, three metres
  deep, round arches between piers, a ceiling, and a balustrade on the
  terrace above. Pier positions come from USC's column outlines; the middle
  run, missing from that layer, is spaced evenly. The fountain's outer paving
  rings were drawn in to fit between them.
- *Entrance pavilion:* moved 1 m sideways onto the courtyard's axis and
  about 3 m back from the street, to where USC's four pier outlines and the
  aerial photo's tile roof put it (it stood partly over the plaza). Now an
  open hall: two-sided cast-stone walls, three arches front and back, gates
  standing open against the arch sides, a lantern in each bay, rafter tails
  under a shorter overhang. The old one drew its red base course straight
  across the bottoms of its open arches; that is fixed.
- *Street screens* (new): arched screens either side of the pavilion with
  shut iron gates and fan grilles (stops 87 and 277), so the courtyard opens
  to 34th Street only through the pavilion.
- *Entrance plaza and the Hollywood star* (new): pale grey slabs with darker
  bands on a 3.2 x 3.4 m grid and a circular band about 5.5 m round the star,
  reaching the kerb. The Hollywood Chamber of Commerce gave the school a star
  for its 80th anniversary (unveiled 10 September 2009 in front of the new
  complex; Screen Daily: "the same size as the Hollywood Walk Of Fame stars").
  It is placed where the bearings from stops 87 (289 degrees) and 277
  (209 degrees) cross, which puts it on the courtyard's axis in the middle of
  a paving square: a coral-pink star with a brass edge on a charcoal square
  0.92 m across, a brass emblem toward the street. Its inscription cannot be
  read in the photographs, so it is suggested with two short brass lines.
- *Lane gateways* (new, `landmark/sca-gateways`): at both ends of the lane
  between the main building and SCE/SCX, and between SCX and SCE onto the
  street to the south: a plaster screen 7.85 m high with a 3.4 m round arch
  in a stone surround, a stone transom at its springing with an iron fan
  above, a shut narrow gate either side, stone panels in the spandrels, and a
  stone frieze lettered USC SCHOOL OF CINEMATIC ARTS on the outer face. The
  main gates stand open.
- *Not modeled:* the carved acanthus scrolls and rosettes (flat panels
  instead), the sound stage doors, the paired columns of the street screens,
  the upper loggias on the courtyard, the potted palms, benches and plaques.
  Collision: 14 new walk-through and blocking checks in
  `scripts/check-collision.mjs`. Navigation was rebuilt; nine courtyard doors
  of SCA whose only way out had been a straight line across planting to the
  street are now unresolved (the courtyard now opens only through the
  pavilion). SCA still has 14 verified doors.

**Not done yet:** the Annenberg School entrance stair and light wells, the
Student Union's west seating terrace detail, the Medicine Crow Center's
centre handrail and paving grid, the Watt Hall garden stairs, Hahn Plaza's
red brick paving pattern.

## Collision follows the drawing (2026-12-02)

Collision now has heights (SPEC.md, Phase 8l). For every landmark below,
what blocks walking is built from the same measurements, opening lists and
rails that draw it (`landmarks/kit-solids.js`): a wall's open arches are
cut from its collision by the list that cuts them from the drawn wall,
lintels and arch heads block only above their soffits, rails and parapets
block only up to their drawn tops, and doors and glass stay solid. Each
landmark also names its passages (`passages` in its builder's result),
which the collision check walks and the `?collision` overlay draws.

| Landmark | Before | Now |
|---|---|---|
| **Bovard (ADM)** | USC's footprint closed parts of both arcades and the tower | Both arcades open through their five arches each; the tower's 3.8 m doorway and its side arches into the arcades open, so the covered walk runs from end to end; walls between arches, the tower's shafts that reach the ground, the arcades' back walls (doors and windows shut), the auditorium and the ranges block |
| **Heritage Hall (HER)** | The footprint closed parts of both loggias and left open strips beside the end blocks | Every arch of all four arcades open; each loggia walkable end to end (about 2 m clear), and the strip behind the piers of each short end (about 1.1 m clear); the glass and its shut doors, the pylons, the brick end blocks and the slender piers block; the roof overhead only |
| **Tutor Campus Center (TCC)** | The footprint stood 3 m out from the west wall and 5 m behind the north block | The three arches onto the terrace open; the others keep their 1 m rail (blocks walking, can be jumped from the walkway); the arcade walkway end to end; under the entrance porch between its piers to the front wall; the porch lintel overhead only; the glass bridge overhead only |
| **Fertitta Hall (JFF)** | The footprint left strips beside the drawn walls blocked and closed the doorway recess | Into the pointed doorway as far as the door; buttresses, frontispiece, hall, tower, wing as drawn |
| **Dauterive Hall (VPD)** | The footprint lay about 2 m north of the drawn south front | The strip in front of the south front and past the tower is open; the south porch is open through the tower's arch and the two arches east of it, as far as its shut doors; the rest of the tower and the front block; the deck rail blocks to 1.03 m (jumpable, a 5 m drop to the courtyard). The east arcade's arches are open, two of them in its south end; eleven face the neighboring building's wall |
| **New North (EVK)** | The link wing was collision with no wall drawn | The link wing's walls are drawn where its collision is |
| **Doheny (DML)** | Footprint, off the drawn walls by up to 2 m | Wings, center block, back range as drawn; the pavilion's recess open to its shut doors; the terrace wall 0.95 m above the terrace (jumpable from the terrace, 2.75 m from the street); balconies overhead |
| **The Moon** | Solid west building | The carport under the street end open (2.5 m clear: a jump bumps its ceiling) |
| **Leavey (LVL)** | Footprint | Piers, porch lintel overhead, planters 1.65 m, cheek walls, the terrace parapet 0.45 m above the terrace |
| **Birnkrant (BSR)** | Footprint | Slab at its set-back ground walls, upper floors and hoods overhead (one solid each side from 2.98 m up), penthouse, one solid for each column that reaches the ground, towers as drawn; the dining hall behind has a record of its own |
| **BMO Stadium, Rawlinson Stadium** | Footprints at full height | BMO to its canopy edge; Rawlinson's stand, end building, board, padded wall, fence (2 m, with pickets drawn), goals, arch and gates to their drawn heights |

Remaining footprint stretches with nothing drawn are listed in SPEC.md
(Phase 8l, remaining limitations).

## Waite Phillips Hall (`waite-phillips.js`)

Replaces the automatic facade of `usc/WPH`.

- **Sources:** USC's footprint and entrance points; OpenStreetMap's height
  (way/406923958); `west-edge-vkc-wph-05.jpg`, `north-edge-leavey-oaks-01.jpg`
  and `leavey-pool-looking-west-03.jpg` (McCarthy Quad reference images).
- **Sizes:** 22.70 x 22.72 m on the campus grid, 45.4 m high. 18 slots a side,
  1.216 m apart, 0.42 m wide, 0.3 m deep, each one full-height recess.
  A closed 1.5 m doorway in the middle of the east and west sides.
- **Guesses:** the brick band above the slots (from 44.3 m), the door height
  (2.4 m), the 0.4 m of brick over the doors, the gravel roof.
- **Brick:** drawn with courses and mortar (`BRICKS` in `palette.js`).
- **Simplified:** brick size and color are by eye; the antennas on the roof
  are left out. Walking is blocked at the outer face of the walls, so the
  slots and the shallow door recesses cannot be stepped into.

## Waite Phillips Hall arcade (`phillips-arcade.js`)

The free-standing brick arch walls in a square ring around Waite Phillips
Hall (`landmark/phillips-arcade`), missing before.

- **Sources:** Look Around stops 322, 245, 155, 61, 311 and 127.
- **Sizes, all estimates from those panoramas:** walls 3.2 m high and 0.75 m
  thick; 28 round arches, seven a side, 4.1 m wide and 2.4 m to the crown,
  about 4.85 m apart. The ring is 34.75 x 34.7 m on the campus grid.
- **Least certain:** the south wall between z 67 and 75 (campus grid) is
  inferred, and most of the east wall is behind trees.
- **Adjusted:** the west and east arches stand 2.5 cm south of the reading,
  so that the last one clears the north wall.
- **Brick:** drawn with courses and mortar (`BRICKS` in `palette.js`).
- **Simplified:** brick size and color are by eye, limestone linings flush
  with the brick, a plain flat top. No roof: the ground inside is open.
- **Collision:** the walls block; every arch is open to walk through.
- **Not built:** the connected ring around the Social Sciences Building,
  which shares the south wall. More walls can be added to `LINES`.

## Law Building (`law.js`)

Replaces the automatic facade of `usc/LAW`, the Elvon and Mabel Musick Law
Building.

- **Sources:** USC's footprint, with every pier, and its entrance points; the
  LiDAR survey for the roof levels; five street-level photographs.
- **Sizes:** 87.07 x 43.16 m on the campus grid. The main block is 14.0 m
  high and the set-back fourth storey 18.6 m. The upper floors overhang the
  ground-floor glass by about 3 m, on 29 piers 0.61 m wide and 2.14 m deep,
  6.09 m apart. The middle of the south side is flush, with no colonnade.
- **Estimated from the photographs:** the soffit (3.6 m), window heights and
  depth, the fourth storey's window spacing, the ground-floor sill (0.6 m).
- **Guesses:** the entrance doors' width (1.8 m), the depth of the
  fourth-storey windows (0.3 m), the gravel roof, narrower windows in bays
  shorter than the module, and the bay lines along the middle of the south side.
- **Least certain:** the fourth storey's edges (about 1 m either way) and the
  overhang at the south-east step, where the footprint shows no pier.
- **Simplified:** flat concrete color without a texture. Everything stands at
  y = 0: the raised entrance porch, its steps, ramp and rails are not
  measured. Left out: the curved form and the well on the roof, the south
  doors, the 125-years banner. The fourth storey's north and west sides are
  plain because no photograph shows them.
- **Collision:** the glass line and the piers block at ground level; the
  colonnade and the entrance recess are open as far as the shut doors. The
  upper floors block only above 3.6 m.
- **Trees:** three trees the survey places inside the colonnade are left out.

## Iovine and Young Hall (`iovine-young.js`)

Replaces the automatic facade of `usc/IYH`.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; Look
  Around stops 104 (northeast), 210 (north), 291 (west) and 318 (east).
- **Sizes:** a three-story bar, 52.75 x 22.85 m over its piers on the campus
  grid, roof 14.5 m; a one-story wing square to the map, roof 5.3 m; a
  penthouse to 17.9 m. Brick piers 0.7 m wide and 0.3 m proud, six bays on the
  long sides and four on the ends.
- **Read off the photographs:** window sizes and sills, the stone courses at
  5.0 and 13.7 m, the pier caps around 9.4 m, the named east entrance (its
  arch 4.3 m high), and the parapets (15.3 and 6.3 m, within about half a meter).
- **Guesses:** the northeast bays hidden by trees repeat the wide and narrow
  window of the bay seen clearly; the southwest side and the wing's south
  side use the same plain rhythm, and the wing's short east wall is blank;
  the sizes of all doors but the east entrance's; the narrower ground windows
  beside the two northeast doors; the wing portal's height; the two hidden
  doors on the wing's west front; the brick penthouse and the gravel roofs.
- **Simplified:** the shared brick texture is a little more orange than the
  real mixed brick; the pier caps are flush, without a setback.
- **Collision:** two closed blocks, the bar at the outer face of its piers and
  the wing. The doors are shut and their recesses too shallow to enter.

## Hoffman Hall (`hoffman.js`)

Replaces the automatic facade of `usc/HOH`, the H. Leslie Hoffman Hall of
Business Administration.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights;
  OpenStreetMap's eight levels; Look Around stops 72 (northwest), 97 (north)
  and 296 (southeast); the top of the south block over Bridge Hall in
  `usc-BRI/4-from-W.jpg`.
- **Measured:** 42.43 x 17.65 m on the campus grid. Main roof 29.8 m, south
  block 34.7 m, stair towers 35.3 m. The two side gaps are 3.04 m wide and the
  north notch 1.83 m.
- **Read off the photographs:** the 5.5 m base and its slits (0.36 x 1.2 m,
  1.4 m apart), six balcony levels 3.52 m apart with rail tops from 9.15 to
  26.75 m, the roof edge's top (30.3 m), the upper four notch windows.
- **Inferred or estimated:** the north tower's height (34.7 m; the survey
  misses it, photographs read about 34.4) and its south edge (within about
  half a meter); the glass standing 1.3 m back; the sizes of the rails' posts
  and bars; 14 slits a side, of which seven are seen.
- **Guesses:** the north recess's height (3.2 m) and the two lowest windows
  above it; the neck's windows below the top floor; the size of every door and
  the double doors' middle bars; how deep the ribbon glass sits in its wall
  (0.1 m); the gravel roofs.
- **Unseen:** the south face below about 27 m; the east side below its top two
  floors, copied from the west; the ground level of both gaps and of the north
  recess; the north half of the west base wall.
- **Simplified:** the base's rough, ribbed concrete is flat color. Four small
  fins on the south face (0.46 m wide, 0.71 m proud, height unknown) are left
  out. USC notes stairs at some entrances, but none are measured, so
  everything stands at y = 0.
- **Collision:** closed blocks at the outer face of the walls; the balconies
  count as solid. The two side gaps and the north recess (clear to 3.2 m) can
  be walked into, as dead ends. Every door is shut.
- **Trees:** a tree the survey places under the recess's soffit is left out.

## Parkside Residential Building (`parkside-residential.js`)

Replaces the automatic facade of `usc/PRB`, the Parkside Arts and Humanities
Residential College.

- **Sources:** USC's footprint, with every arcade pier and column; the LiDAR
  survey; OpenStreetMap's four levels; the photographs in
  `reference/building-photos/usc-PRB/`.
- **Measured:** 153.8 x 57.2 m overall. Eaves 13.3 m, ridges 17.4 m, flat tops
  14.4 m, the low west hall's roof 3.7 m. The arcade has 8 piers and 9 columns
  and is 3.14 m deep; the passage through the north wing is 2.0 m wide.
- **Read off the photographs:** the striped ground storey (to 2.7 m, plain
  stone to 4.2 m), three rows of one-over-one sashes above, the cream top
  storey on the bays, the chimneys' places.
- **Estimated, about 1 m:** the tower's eave (17.2 m), top (18.6 m) and arched
  windows. LiDAR gives 18.1 m for the tower as a whole.
- **Guesses:** the arcade's soffit (3.6 m); the hall's parapet (4.0 m); the
  chimneys' size (1.5 m square, to 18.4 m); flat tops at 14.4 m on the east
  wing's and north bays, which LiDAR blurs into the slopes; the unseen south
  faces, which repeat the same windows, the tower's three tall ones included;
  the tower's plain striped ground storey and the link's painted cornice;
  four storeys only over the arcade strip west of the wing; gravel on the
  flat tops and how they run back into the hip roofs. The passage is taken to be open and the tower's ground floor
  closed; no photograph shows either clearly.
- **Left out:** the timber pergola in the southeast garden, a possible patio
  cover west of the hall (OpenStreetMap way/1274300044 reaches about 4 m
  beyond it), a small notch west of the tower's front bay, and all doors.
- **Collision:** the outer face of the walls, each pier and each column. The
  arcade and the passage are open; the floors over them block above 3.6 m.

## Mudd Hall (`mudd-hall.js`)

Replaces the automatic facade of `usc/MHP`, the Seeley Wintersmith Mudd
Memorial Hall of Philosophy, and OpenStreetMap's two tower parts.

- **Sources:** USC's footprint and entrance points; LiDAR roof planes; street
  photographs 1 to 3 and tower-1 to tower-3 (listed in
  `reference/building-specs/usc-MHP.json`); OpenStreetMap for the tower's
  total height and eight-sided roof.
- **Sizes:** 55.57 x 38.99 m on the campus grid. Eaves and ridges: hall 13.65
  and 16.85 m, west wing 10.5 and 14.0 m, its lower end 10.0 and 12.3 m, south
  wing 6.8 and 8.9 m. Cloister walls and walk roofs 8.0 m. The plan is good to
  about 0.1 m.
- **Tower, read from photographs to about 0.5 m:** 6.0 m wide, clock centers
  at 23.4 m, belfry 28.6 to 32.2 m, parapet 34.3 m, roof tip 40.7 m, finial
  42.4 m.
- **Guesses, cloister:** the arches' number, size (2.2 x 3.2 m) and spacing;
  the walks' ceiling (5.0 m) and its color; their flat tile-colored roof.
- **Guesses, tower:** the square plan; the clocks and belfry on the south and
  west faces; the belfry as dark recesses; the corbels' number; the finial's
  color; the time shown.
- **Guesses, hall and wings:** the apse's height (7.6 m) and low roof (to
  8.3 m); the flat gravel roof beside the tower; the north windows repeating
  one visible bay; the north door's height (3.0 m); the courtyard doors
  (1.2 x 2.4 m); the west wing's west windows; where the stone courses start;
  most window bars; the 0.2 m eaves.
- **Adjusted:** the last arch of the inner east cloister wall stands 20 cm
  south of the outer one, to clear the north wall. The west wing is drawn
  10 cm past its measured end, 5 cm into the tower, to close a 5 cm slit.
- **Brick:** courses, mortar and light and dark bricks come from the facade
  shader (`BRICKS` in `palette.js`), a little larger than the real ones.
- **Simplified:** buttresses left out; the
  south wing's round window lies on the wall instead of in it; walls that no
  photograph shows are mostly blank. The metal fire stair on the west end is
  left out.
- **Collision:** the outer faces of the walls. The courtyard, the walks, the
  arches, the four gaps and the north door's recess are open; all doors are
  shut.

## Popovich Hall (`popovich.js`)

Replaces the automatic facade of `usc/JKP`, Jane Hoffman Popovich and
J. Kristoffer Popovich Hall.

- **Sources:** USC's footprint and entrance points for the body; LiDAR for the
  roof heights; OpenStreetMap (way/406923922) for the tower's height and for
  the plan of the arcade and the two pavilions; four street-level photographs
  (from the west, north, southwest and south).
- **Sizes:** the main bar is 65.85 x 17.1 m on the campus grid, eaves 13.4 m,
  ridge 17.75 m; the northeast block's ridge is 16.8 m; the curved bays are flat
  at 8.8 m (north), 13.3 m (east) and 13.4 m (south); the tower is 23.5 m.
- **Arcade and pavilions:** their plan comes from OpenStreetMap, good to about
  half a meter; only their openings and heights are from the photographs. The
  arcade has 13 open arches 5 m apart, each 3.4 m wide and 4.4 m high, with its
  front at campus-grid z 280.0 (one constant, `ARCADE.z`). The pavilions have
  5.5 m eaves and 7.3 m peaks.
- **Read off the photographs:** all windows, the change from brick to stone at
  10.2 m, the loggia, the rotunda's columns and lettering, the tower's stages.
  About 1 m along a wall and 0.5 m in height.
- **Guesses:** the arcade's flat top (5.6 m) and its middle arch no larger than
  the rest; the pavilions' east arch and plain short walls; the repeated
  second-floor windows and the plain brick over the entrance; the spacing of
  the thin brick courses and of the joints in the upper stone; the northeast
  block's window spacing; the north bow's window; the rotunda's lower windows;
  the sizes of all doors but the west entrance's; the gravel roofs; and
  everything on the east side beyond its outline, heights and doors.
- **Adjusted:** the cross gable's eaves run about 0.4 m past the reading, to
  meet the valley between the other two roofs.
- **Simplified:** everything stands at y = 0, and three floors show (USC's
  record says five). Entrances 342, 463 and 1506 are left out: they fall inside
  the outline or against its inner corners.
- **Collision:** the body blocks at its outline, with the west entrance recess
  open to the shut doors. The arcade and the pavilions block only at their
  walls and piers; every arch and the walk behind them are open. The roofs
  over them are not walkable.
- **Trees:** none are planted under the arcade or the pavilions.

## Bridge Hall (`bridge-hall.js`)

Replaces the automatic facade of `usc/BRI`, Bridge Memorial Hall.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; four
  photographs in `reference/building-photos/usc-BRI/` and one of its
  neighbor (`usc-ACC/5-from-SW`). The full spec is
  `reference/building-specs/usc-BRI.json`.
- **Measured:** 35.8 x 36.22 m on the campus grid, made symmetrical (walls move
  by 0.2 m or less, and 0.35 m door jogs are dropped). Main eaves 16.8 m, ridge
  20.4 m; the east block carries the same slopes out to eaves at 16.1 m.
- **Read off the photographs, about 0.5 to 1 m:** all openings, bands and
  steps. The west front's 2.8 m spacing is firmer.
- **Inferred:** both wings as gables, eaves 12.9 m and ridge 15.0 m. LiDAR fits
  one plane on each (12.8 to 14.9 m north, 13.9 m south), but a photograph
  shows a gable on the south wing.
- **Guesses, west front:** the entrance recess's depth (1.0 m), its door (1.8 m
  wide) and the steps' width (6.0 m); the blocks under the two columns; plain
  shapes for the figures on them; flat tops on the third-floor windows.
- **Guesses, sides:** the whole south side behind the south wing, copied from
  the north; the wings' third-floor east windows; the east block's ground-floor
  windows, and none on its fourth floor; plain brick on the main walls above
  the wings and stone on the 2 m west of them; the porches' parapet thickness
  and gravel level.
- **Guesses, east front:** the fourth-floor windows, the plain brick gable, and
  the widths of the doors (4.4 m) and steps (8.0 m).
- **Guesses, details:** the brick lattice's exact pattern (0.9 m diamonds), the
  size and spacing of the small corbels, most window panes.
- **Unseen:** the south side east of the south wing, that wing's east face, the
  east front above the third floor, the roof's edges at the east end.
- **Adjusted:** the wings' east eaves are 0.25 m deep, not 0.5 m, to clear the
  fourth-floor windows beside them.
- **Left out:** a possible chimney on the north slope, the downspouts and the
  handrails; the concrete portico to the east, which stands outside the
  building's outline. The raised walkway to `usc/ACC` is drawn by `accounting.js`.
- **Collision:** closed blocks at the outer face of the walls. The west entrance
  recess is open to its shut doors, 3.0 m clear. Both landings and both flights
  of steps can be walked, the steps as slopes. All doors are shut. The two
  small steps at each porch door are scenery only.
- **Trees and grass:** none on the two flights of steps.

## Harris Hall (`harris.js`)

Replaces the automatic facade of `usc/HAR`, May Ormerod Harris Hall with the
Quinn Wing and the USC Fisher Museum of Art. (New North's Harris Hall is
`usc/HRH`, another building.)

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; the
  street photographs in `reference/building-photos/usc-HAR/`; the full list of
  readings in `reference/building-specs/usc-HAR.json`.
- **Measured:** every wall line, the 14 courtyard columns, the portico's
  columns and piers, the doors' places. Roofs: north wing 8.8 m, west wing 8.1
  (parapet 8.8), auditorium ridge 12.5, link 4.2, museum ridge 10.45, southwest
  wing 7.1, studio block 9.7, east wing 8.3, low brick wing 4.8.
- **Read off the photographs, to about 0.3 m:** the brick bands (0.72 m tall,
  1.4 m apart), the north wing's wall top (10.4 m) and windows, the red frieze
  and cornice, the brick wing's wall top (5.5 m), the round window, both signs,
  the portico's heights (soffit 6.7 m, top 8.45 m, podium 0.5 m).
- **Fitted:** the portico's curve, through the measured columns and piers.
- **Guesses, north and west wings:** LiDAR's 8.8 m is a roof behind the taller
  north wall; the two westernmost north windows; the north wing's blank east
  and west walls; the west wing's upper window count and spacing; its lower
  windows north of the entrance, mirrored from the south; the doors 4.3 m up in
  its two recesses; all recesses open to the sky.
- **Guesses, auditorium and museum:** the auditorium's steps and pilasters; how
  far both cornices stand out; the portico's dark side walls; the end of the
  inscription (the photograph stops at "PERFECTI"); the plain north sides.
- **Guesses, courts:** the covered walk's roof (inferred from the column rows),
  its height (3.0 to 3.3 m) and finish; the plain, windowless courtyard walls,
  studio block and east wing; no gate at the northeast passage.
- **Guesses, elsewhere:** the round window is glass in a solid wall; the
  southwest wing's plain north side; the size of plain doors; most window bars;
  the parapets' thickness (0.24 m); gravel on the flat roofs.
- **Adjusted:** the west entrance bay ends at 4.3 m, under the brick band,
  because two upper windows cross the lines of its sides; the podium runs up to
  4 cm further, to the recess's walls; the covered walk's roof runs 3 cm past
  the north columns; a 5 cm tile edge closes the museum's eaves.
- **Brick:** drawn with courses and mortar (`BRICKS` in `palette.js`).
- **Simplified:** brick size and color are by eye; the link's sloping roof is
  flat; everything stands at y = 0. Left out: the "Becket Center" sign, the
  fountain, the statues and the garden. Watt Hall's bridges are drawn by `watt.js`.
- **Collision:** the outer faces of the walls. The two courts, the covered walk,
  both side passages, the northeast passage, the portico and the auditorium's
  entrance recess are open; all doors are shut.
- **Trees:** none under the covered walk or the portico; the courts keep theirs.

## Powell Hall (`powell-hall.js`)

Replaces the automatic facade of `usc/PHE`, Charles Lee Powell Hall.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs; a 2024 aerial photograph
  (`reference/building-photos/aerial-batch5.png`). The full spec is
  `reference/building-specs/usc-PHE.json`.
- **Measured:** the wall lines, the main roof (22.1 m), the low wing (4.5 m),
  the doors' places. The rooftop box's plan is read off the aerial.
- **Read off the photographs:** five rows of ribbon windows and ledges, 3.3 m
  apart; the northeast and southwest piers' tops (24.6 m); the southeast
  pier's (22.3 to 22.9 m, drawn at 22.9); the lettering; the wing's reddish roof.
- **Sources disagree on height:** LiDAR 22.1 m and USC 21.9 m, against
  OpenStreetMap's 26.6 m and 24.6 m from photographs for the two tall piers.
  LiDAR shows no higher pier.
- **Guesses, tower:** the rooftop box's height (3 m) and plain white finish;
  the northwest pier's top (22.9 m); the west ledges' depth, copied from the
  east; the south wall's plane, 12 panes and 3.6 m brick line; the northeast
  glazed slot, by symmetry; the slots' white surrounds; gravel on the high roofs.
- **Guesses, below:** the wing's white band (3.6 to 4.5 m) and its coping's
  thickness (0.25 m); every door's size; the look of the southwest slot's door
  and the southwest pier's, which no photograph shows; the main entrance recess
  being open to the sky.
- **Left out:** a wall lamp and a small dark panel on the wing's end wall, any
  steps, small roof equipment, and a door at USC entrance point 1284, where
  none is visible.
- **Collision:** closed blocks at the outer face of the walls. The entrance
  recess and the northeast, southeast and southwest slots can be walked into;
  the northwest slot stands on the wing's roof. The ledges do not block. All
  doors are shut.
- **Trees:** none inside the outline, and no tall ones under the ledges.

## Lewis Hall (`lewis-hall.js`)

Replaces the automatic facade of `usc/RGL`, Ralph and Goldy Lewis Hall.

- **Sources:** USC's footprint and entrance points; LiDAR roof planes; four
  street photographs in `reference/building-photos/usc-RGL/`; a 2024 aerial
  photograph for the roof. The full spec is
  `reference/building-specs/usc-RGL.json`.
- **Measured:** 58.2 m long and 26.6 m deep on the campus grid, walls
  straightened by 0.15 m or less; the portico's piers; the doors' places. The
  roof's flat top is 15.9 m, its slopes about 0.49, the front block's roof 8.6 m.
- **Read off the photographs, about 0.3 m:** the eave (12.3 m), the west
  windows, the stone courses, the front block's parapet (9.4 m), the portico's
  underside (7.75 m) and two round columns. The portico's curve (radius 14.1 m)
  is fitted to its slanted pier fronts in the footprint.
- **Guesses, walls:** all windows on the south side and the southeast strip;
  the height of the two small piers at the first south door; the repeat of the
  windows on the north wall east of the portico; the five windows in the stone
  middle part; the east windows, copied from the west (two are confirmed);
  the front block's west half and its second stone course.
- **Guesses, details:** the size of the glass behind the portico and its flat
  back wall; the parapet's thickness (0.3 m) and pale top; the depth of the
  eaves (0.35 m) and the gutter; all plain doors; gravel on the flat roofs.
- **Unseen:** the whole south side and the ground floor behind the Dauterive
  arcade. Trees hide most of the north wall east of the portico.
- **Adjusted:** the roof squares off a small notch at the southeast corner. On
  the east wall the two lower stone courses are flush, because the arcade
  stands 0.1 m away.
- **Left out:** the lettering on the portico, which cannot be read; a stepped
  stone mass behind the columns whose shape is unclear; a brick fin at the
  southeast corner that would reach into the arcade's walk; any steps at the
  west door, which USC's record notes but nothing measures.
- **Collision:** closed blocks at the outer face of the walls, the portico's
  piers and columns, and the two small south door piers. The portico is open to
  its shut doors, 7.75 m clear. Everything stands at y = 0.
- **Trees and grass:** none in the portico.

## Watt Hall (`watt.js`)

Replaces the automatic facade of `usc/WAH`, Ray and Nadine Watt Hall of
Architecture and Fine Arts, and adds its two bridges to Harris Hall.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; the
  street photographs in `reference/building-photos/usc-WAH/` and `usc-HAR/`; a
  2024 aerial photograph for the unbroken roof. All readings are in
  `reference/building-specs/usc-WAH.json`.
- **Measured:** the top floor, 46.03 x 36.98 m on the campus grid; the two east
  recesses; the 9.14 m pier grid; the west wall's line and its four doors; the
  main roof (15.0 m) and the penthouses (17.3 to 18.6 m, and 18.2 m).
- **Read off the photographs, to about 0.3 to 0.4 m:** the overhang's underside
  (9.8 m), the top floor's windows (11.3 to 13.6 m) and front (to 14.6 m), the
  band of fins (3.2 to 5.4 m), the east glass, the south balconies (the east
  ones to about 1 m), the bridges' underside (3.7 m), top (6.0 m) and piers.
- **Inferred:** the 3.2 m overhang is measured on the west and repeated on the
  other three sides; the 1.52 m coffers come from the pier grid.
- **Guesses, lower floors:** the whole west front but its doors' places; how far
  the fins stand out (0.5 m) and that their band turns the west corners; the
  east front's short ends; the recesses' plain walls and doors.
- **Guesses, top floor and roof:** the west balconies and the north ones'
  spacing; the balconies' depth (1.5 m), concrete edges and rails; the number
  of panes; the coffers' depth; the parapet's setback (1.5 m), top (16.0 m)
  and thickness; gravel on the flat roofs.
- **Bridges:** the deck is at 4.3 m to meet Harris Hall's upper doors, but the
  photographs suggest 4.9 to 5.1 m. If Harris Hall is reopened, both should
  probably rise. The parapets' thickness (0.2 m) is a guess.
- **Adjusted:** the 0.2 m ticks in the footprint and the small steps in the
  recesses' back walls are dropped; the south bridge's narrow end runs 6 cm
  further, to the back wall of Harris Hall's recess.
- **Left out:** the balconies' plants and wire screens, the steel stair up to
  the north bridge, that bridge's lettering, a possible dark strip under the
  parapet, the upper penthouse's windows. The glass pavilion to the northeast
  is its own record (`way/406923993`).
- **Collision:** at ground level only the lower floors and the four bridge
  piers block. The strip under the overhang is open on all four sides, as are
  both recesses up to their shut doors and the ground under the bridges. The
  bridge decks cannot be reached.
- **Trees:** none under the overhang or the bridges.

## Leventhal School of Accounting (`accounting.js`)

Replaces the automatic facade of `usc/ACC`, and adds the raised concrete walkway
to Bridge Hall.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; the
  photographs in `reference/building-photos/usc-ACC/` and `usc-BRI/`; an aerial
  photograph (`reference/building-photos/aerial-batch5.png`). The full spec is
  `reference/building-specs/usc-ACC.json`.
- **Measured:** 34.13 x 36.52 m on the campus grid (jogs of 0.15 m or less
  dropped); the arch jambs; both ends of the walkway. Ranges: eaves 14.0 m,
  crests 15.7 m. West link: crest 15.4 m. Center block: eaves 16.0 m, ridge 18.9 m.
- **Read off the photographs, about 0.5 m:** all openings, bands and steps. The
  3.48 m bays on the sides are firmer.
- **Roofs, reconciled:** the flat roof is a U, as in the aerial photograph. The
  wings are full gables only as far back as that roof (z 50.5), as street
  photographs show them; behind it the ranges keep their outer slope only. The
  west link has a short inner slope, which fits both LiDAR and the 7 m of tile
  in the aerial photograph.
- **Southeast corner:** two floors under a lean-to roof (9.1 to 12.3 m), from a
  photograph. LiDAR reads 14 to 16 m there.
- **Guesses, roofs:** the upright stone walls beside the flat roof, the full
  gable at the north range's east end, the overhangs, the gravel.
- **Guesses, west front:** the steps' depth; the doors' width; the panes; the
  lettering after "ELAINE AND KE"; the two outer pairs of windows over it; the
  number of small blind arches (seven); the lattice's exact pattern.
- **Guesses, sides and east:** round heads on the north ground floor and in the
  two western south bays; the center block's second and third floors.
- **Guesses, walkway:** the twin posts and their size, the parapets' thickness,
  the rail.
- **Unseen:** the south face west of about z 51, the upper north face, most of
  the east front's second and third floors, the roof edges round the flat strip.
- **Adjusted:** the steps run the full width between the wings; the cornice and
  the south pier end a few centimeters lower, under the eaves; the walkway runs
  2 cm further, to Bridge Hall's drawn wall.
- **Left out:** the ramp before the south wing, basement windows, a possible
  chimney, the yard and shed to the east.
- **Collision:** closed blocks at the outer face of the walls. The three arch
  recesses are open to their glass, and the landing and steps can be walked, the
  steps as a slope. The ground under the walkway is open but for its four posts;
  its deck cannot be reached. All doors are shut.
- **Trees and grass:** none on the steps; no trees under the walkway.

## Hubbard Hall (`hubbard.js`)

Replaces the automatic facade of `usc/JHH`, John R. Hubbard Hall (Student
Administrative Services).

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; four
  photographs in `reference/building-photos/usc-JHH/`. The full spec is
  `reference/building-specs/usc-JHH.json`.
- **Measured:** the U-shaped plan, 35.75 x 26.23 m on the campus grid, the
  center bay standing 1.25 m out, the doors' places, the ridges at 14.7 m and
  the one-story block in the court at 4.9 m. The tiles are at 11.5 m over the
  wall line.
- **Read off the photographs, about 0.2 to 0.5 m:** the windows of the front,
  the long sides' upper floors and the west wing's south end; the portal; the
  terrace (floor 1.05 m) with its two flights and four urns; the awning; the
  wooden stair; the downspouts.
- **Guesses, front:** the east half, partly mirrored from the west; how far the
  portal, its balcony and the iron rails stand out; plain shapes for carving.
- **Guesses, sides:** the three northernmost windows on each upper floor; the
  west side's whole ground floor, which shrubs hide; the lighter brick sills.
- **Guesses, back:** every window in the court and in the east wing's south
  end; plain courtyard doors; the gravel roof.
- **Guesses, other:** the awning's length (about 1.5 m either way) and all that
  stands under it; a hip on the west wing's south end, where LiDAR would also
  allow a gable; the brick color, by eye.
- **Unseen:** the court, the east wing's south end, the front's east half
  behind trees.
- **Differs from the aerial photo:** it shows a pale square, perhaps an
  equipment well, where the bar meets the east wing, and a small one at the
  west wing. The tiled roofs are drawn unbroken.
- **Adjusted:** the terrace's cheek walls fill the whole width up to the steps,
  so no pocket is left behind the pedestals.
- **Left out:** the stair down under the awning (depth unknown, drawn closed),
  basement windows, the handrail on the terrace steps, a second line of
  lettering on the terrace wall, the bay's corner downspouts.
- **Collision:** closed blocks at the outer face of the walls; the roofs in
  three steps each. The terrace, both flights (2.85 m clear), and the wooden
  stair and deck can be walked, the steps as slopes. The court's 4.41 m slot is
  open from the south. All doors are shut.
- **Trees and grass:** none on the terrace, its steps or the wooden stair.

## Town & Gown (`town-gown.js`)

Replaces the automatic facade of `usc/TGF`.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; the
  photographs in `reference/building-photos/usc-TGF/`; the 2024 aerial
  `aerial-batch5.png`. The full spec is
  `reference/building-specs/usc-TGF.json`.
- **Measured:** every wall line on the campus grid (jogs under about 0.5 m
  dropped), the piers, the arches' centers and widths, the entrance opening.
  Roofs: hall eaves 5.3 m and ridge 8.3; west block ridge 8.9; strip 7.0;
  service wing 4.2 and 5.0 (it slopes a little, drawn flat).
- **Read off the photographs, about 0.3 m:** the dark brick bands, the arches'
  4.16 m crown, the string course at 5.3 m, the upper windows, the tall west
  window, the round window, the corner piers' caps, the cornice under the
  hall's eaves. The chimney's place and height are good to about 0.5 m.
- **Guesses:** the heights and finish of the court side and the east end, copied
  from the south (only their openings' places are measured); the plain east
  gable; nine blocks round each arch; the doors' bars and pale glass; the
  entrance recess's depth, the portal's projection, the door and the step plan;
  three upper windows; the short ridge of the eight-sided room's roof; the
  plain service doors.
- **Simplified:** three entrance steps where a photograph shows five or six, as
  the model's ground is flat. The west block's north wall runs 0.2 m further
  east than the footprint, to keep the block a rectangle.
- **Left out:** the service yard's gate, drainpipes, wall lamps, house numbers,
  steps at the court doors, a half pier where the hall meets the west block on
  the south, and any window not seen.
- **Hubbard Hall:** the service wing's taller leg has no end wall. Its side
  walls and roof run to x -64.75, inside Hubbard Hall's south wall (x -64.98).
  Move `LEG.drawn` if that wall moves.
- **Walking:** closed solids at the outer wall faces, the tiled roofs in three
  steps each. The entrance steps and recess are open as far as the shut door,
  and the court toward Hubbard Hall is open.

## Zumberge Hall (`zumberge.js`)

Replaces the automatic facade of `usc/ZHS`, James H. Zumberge Hall of Science.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; four
  useful photographs in `reference/building-photos/usc-ZHS/` (from the south,
  southwest, northeast and north); a 2024 aerial photograph
  (`reference/building-photos/aerial-batch5.png`). The full spec is
  `reference/building-specs/usc-ZHS.json`.
- **Measured:** 75.0 x 36.85 m on the campus grid, small jogs dropped. LiDAR
  heights, rounded to one set: ranges with eaves at 14.5 m and ridges at
  17.2 m, the cross wing 17.8 and 21.6 m, flat inner roofs 13.2 m (north) and
  13.3 m (south).
- **From the aerial photograph:** the middle east entrance is roofed over; the
  slot in the west front and the light well are open to the sky.
- **Read off the photographs, about 0.5 m:** the bands, the frieze of blind
  arches, and the openings of the north and south fronts, the northeast
  pavilion and the north part of the east front.
- **Inferred:** seven even bays on the north and south fronts and four on each
  half of the east front; every gable but the northeast one.
- **Guesses, fronts:** the southeast pavilion, mirrored from the northeast one;
  the northeast pavilion's northernmost windows; the whole west front except
  where its doors are; the cross wing's walls, windows, portal and plain gables
  (its west windows repeat the east ones).
- **Guesses, doors:** the northeast door's floor at ground level; all door
  sizes; the recesses' finishes and the portal's 4.4 m ceiling; the southeast
  steps' cheek walls; the word EARTH over the southeast door (only SCIENCES can
  be read).
- **Guesses, details:** the light well's plain walls and gravel floor; the roof
  equipment, 13 plain white boxes and ducts placed by eye; the simplified
  carving, plaque and brick patterns; most window panes.
- **Adjusted:** the 0.28 m of wall south of the west slot is drawn as the west
  range's gable end, not as a thin wall as tall as the cross wing.
- **Left out:** the terrace by the south front, the downpipes, the lanterns and
  the cross wing's rooflights.
- **Collision:** closed blocks at the outer face of the walls. The three east
  recesses and the west slot are open as far as their shut doors, and the
  southeast steps are walked as a slope. The light well is open but cannot be
  reached on foot. The interior is closed.
- **Trees:** none are planted inside the outline, in the slot or on the steps.

## Parkside International Residential College (`parkside-international.js`)

Replaces the automatic facade of `usc/IRC` and OpenStreetMap's low part beside it.

- **Sources:** USC's footprint, with every arcade pier and column; the LiDAR
  survey; a 2024 aerial photograph (`reference/building-photos/aerial-irc.png`);
  the street photographs in `reference/building-photos/usc-IRC/`.
- **Measured:** wing eaves 14.5 m and ridges 18.2 m; east hall 4.8 m, round
  south hall 5.6 m, link 4.7 m. The walk through the north wing is 1.87 m wide.
- **From the aerial photograph, about 0.5 m:** ten chimneys, the equipment
  well in the south roof, the two south bays over the link, the unbroken north
  wing roof, and the entrance block's tiled roof reaching over the porch.
- **From the street photographs, about 0.4 to 1 m:** bay tops 15.5 m, cafe
  4.2 m, entrance arch 5.5 m, the striped ground storey, three rows of
  one-over-one sashes, and the arched window on the south wing's courtyard bay.
- **Guesses, heights:** arcade soffits (3.6 m) and walk roofs (4.2 m); the porch
  ceiling (5.8 m); the entrance block's eave (17.3 m) and ridge (19.2 m), with
  LiDAR's 18.5 m taken as the middle of its slopes; the chimneys' size (1.5 m
  square, 1.3 m above the ridge); the well's curb and depth.
- **Guesses, plan and openings:** the reddish ground round the entrance
  block's west end, taken as brick paving and not a low tiled roof; the upper floors over the walk
  through the north wing; the closed west end porch (4.2 m); the round hall's
  window spacing; door sizes; the unseen west side; the columns' capitals.
- **Adjusted:** walls moved 10 cm at most, so that roofs of one pitch meet; the
  porch's north pier made 20 cm wider; the north arcade run 0.5 m further west
  over its last column; the south arcade's east corner roofed.
- **Left out:** the lettering over the entrance, the steps at the northeast
  door, and a round striped shaft that may stand near the east hall. Everything
  is at y = 0.
- **Collision:** the outer face of the walls, each pier and each column. The
  arcades, the porch, the north recess and the walk through the north wing are
  open; the floors over them block from their undersides up. All doors are shut.

## Ahmanson Center, two main blocks (`ahmanson.js`, `precast-panels.js`)

Replaces the automatic facade of `usc/ACB`. The panel wall is in
`precast-panels.js`, written to be shared with Stauffer Hall. The middle tower
and all walkways belong to `usc/ACX`.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from four directions (listed in
  `reference/building-specs/usc-ACB.json`).
- **Sizes:** each block is about 17.8 x 17.7 m on the campus grid, 21.2 m to the
  top of the parapet, with the roof at 20.7 m. Each side has 11 bays of 1.523 m.
- **Read from photographs, to about 0.2 m:** five rows of 4.0 m starting at
  0.8 m; the heights within a panel; panels 0.5 m deep.
- **By eye:** the hoods' bulge (12 cm) and middle crease, the round corners, the
  depth of the slots and of the panels under the windows, all colors.
- **Guesses:** the east block's north face, which no photograph shows, and the
  hidden parts of the west block's east and west faces (the same checkerboard);
  a door at all five walkway levels, and its size, recess and color; the roof
  equipment; the parapet's thickness (0.3 m).
- **Height:** USC's record says 18.3 m. LiDAR says 21.2 m, and the photographs
  support it.
- **Shared levels:** floors at 0.8, 4.8, 8.8, 12.8 and 16.8 m, the same in the
  walkways and in Stauffer Hall.
- **Collision:** one closed solid per block at the outer face of the ribs. The
  panels' recesses, the corner notches and the hoods are left out. All doors are
  shut.

## Salvatori Computer Science Center (`salvatori-cs.js`)

Replaces the automatic facade of `usc/SAL`, Henry Salvatori Computer Science Center.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; five
  street photographs (`reference/building-photos/usc-SAL/`); a 2024 aerial
  photograph (`reference/building-photos/aerial-batch6-SAL.png`). The full spec
  is `reference/building-specs/usc-SAL.json`.
- **Measured:** the wall lines, the main roof (12.3 m), the low wing's deck
  (4.0 m), the rooftop box's top (16.9 m), the doors' places. OpenStreetMap's
  17.4 m fits only the rooftop box.
- **Read off the photographs:** the sunshades' tops (4.6, 8.5 and 12.4 m) and
  1.1 m fascias; the piers' tops (12.7 m) and inner edges; three panes either
  side of a column on the east and west; the entrance fascias (2.9 to 4.5 m);
  the lettering; the brick's color, by eye. The sunshades' depth (about 2.2 m)
  and the rooftop box's plan come from the aerial.
- **Guesses:** the beams' depth at the wall (0.6 m) and their number on the long
  sides; the upper windows' sills; 20 panes a floor on the south and north;
  every door's height, the southwest notch door's width, and the look of every
  door but the louvered one; the northwest pier's finish; the north notches'
  depth and the north window wall's line (mirrored from the south); the
  rooftop box's plain white walls; the wing's roof color, its parapet's inside
  face and the copings' thickness.
- **Unseen sides:** the south front straight on, the northwest pier (under
  netting), most of the northeast pier's north face, the rooftop box's walls,
  the backs of the north notches, and four of the five north doors. Three of the
  photographs show the building under renovation; the finished look of the
  other two is drawn.
- **Left out:** the ramp, low walls and railing along the south side, whose
  size is unknown. The ground is flat and all doors are shut.
- **Walking:** the two south notches, the ground under the sunshades and both
  entrance recesses are open. The sunshades and fascias block only from 2.9 m up.

## Stauffer Hall of Science (`stauffer-hall.js`, `precast-panels.js`)

Replaces the automatic facade of `usc/SHS`. The panel wall is in
`precast-panels.js`, shared with the Ahmanson Center. The walkway that meets
the south wall belongs to `usc/ACX`.

- **Sources:** USC's footprint and entrance points; the LiDAR height; street
  photographs, of which only the west view is good (listed in
  `reference/building-specs/usc-SHS.json`).
- **Sizes:** 24.02 x 17.92 m on the campus grid, 21.1 m to the top of the
  parapet. 15 bays of 1.52 m north and south, 11 east and west; ribs 0.3 m wide,
  panels 0.4 m deep.
- **Read from photographs:** the checkerboard of hooded windows on the west face
  and the heights within a panel. Two photographs put the top at 22.0 to 22.6 m;
  the LiDAR height is used.
- **Shared levels:** floors at 0.8, 4.8, 8.8, 12.8 and 16.8 m, the same in the
  walkways and in the Ahmanson Center.
- **Guesses:** the same checkerboard on the north, south and east faces, which
  photographs show only in part; the south door at the four upper walkway
  levels; the size, recess and color of all doors; the north door reaching the
  ground without steps; the hoods' projection (0.15 m); the roof's level
  (20.5 m), its equipment, and the parapet's thickness (0.45 m).
- **Collision:** one closed solid at the outer face of the ribs. The panels'
  recesses and the hoods are left out. All doors are shut.

## Electron Microscopy (`electron-microscopy.js`)

Replaces the automatic facade of `usc/CEM`, the Center for Electron Microscopy
and Microanalysis.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs of the south front only (`reference/building-photos/usc-CEM/`,
  `usc-OCW/5-from-S`, `usc-SHS/3-from-S`); an aerial photograph
  (`aerial-batch6-science.png`). The full spec is
  `reference/building-specs/usc-CEM.json`.
- **Measured:** the plan, on the campus grid; the places of the plain doors;
  roofs of 7.5 m (south block), 6.5 m (north block and west strip) and about
  4.3 m (middle).
- **Read off the photographs, about 0.2 m along the wall and 0.3 m in height:**
  the upper south front's twelve equal modules with four windows, the band
  (3.0 to 3.3 m) and fascia, the double doors, the glazed screen, two slim
  columns, the open nook, four steps up to 0.6 m, the number 814.
- **Guesses, unseen sides:** everything on the west, north and east but the
  panels at the southeast corner. The red panels and battens are carried round
  the south block without windows; the rest is plain brick with a pale fascia
  and four narrow windows on the north block. The upper floor's overhang runs
  evenly along the west and east walls.
- **Guesses, roofs:** LiDAR gives one level for the whole middle. It is drawn as
  a flat roof at 4.0 m with a 16-sided grey roof on it, 4.2 m at its edge and
  4.5 m in the middle.
- **Guesses, details:** the terrace's extent and paving, and the nook's floor
  being level with it; plain doors' sizes and color; the glazed screen's panes;
  all colors, by eye.
- **Adjusted:** the main doors stand between their places in the photograph and
  in USC's record (0.4 m from the record's). The north wall is not drawn: the
  Organic Chemistry Wing stands against it and is taller. The side walls run
  1 cm into that wing.
- **Left out:** the railing beside the glazed screen (its extent is unknown),
  planting. The interior is closed: every door is shut.
- **Collision:** closed blocks at the outer face of the walls, inside USC's
  footprint; the upper floor blocks only from 3.0 m up. The terrace, the nook,
  the strip under the west overhang and the northeast notch are open. The
  terrace and steps reach 0.9 m past the footprint and are walked on, the steps
  as a slope.
- **Trees and grass:** none on the terrace and steps, and no trees under the
  overhangs.

## Parkside Apartments I (`parkside-apartments.js`)

Replaces the automatic facade of `usc/PKS` and draws the penthouse that
OpenStreetMap lists as a part of it.

- **Sources:** USC's footprint, with every column, middle pier, fin and
  entrance point; the LiDAR survey; an aerial photograph; the street
  photographs listed in `reference/building-specs/usc-PKS.json`.
- **Measured:** two six-storey slabs, 54.8 x 15.2 m and 47.0 x 15.1 m over the
  columns. Roofs 19.8 m, penthouse 23.4 m. Bays about 7.73 m: seven on the west
  wing, six on the east wing.
- **Read off the photographs, about 0.4 m:** arcade soffits 2.9 m, storeys
  3.2 m, the floor bands, windows, fins (20.2 m) and bridge (3.6 to 19.6 m). The
  bridge's, canopy's, penthouse's and vents' places come from the aerial.
- **Guesses:** brick on the east wing's unseen west end; the bridge's south
  side, like its north side; the east wing's ground floor to the south; the
  upper window wall 1.35 m out from the core; the same V of braces on every
  storey, the ground floor's included; the stairs' layout and their shut gates;
  the doors' looks; the canopy's height and posts; the size of the vents; the
  same brick beside the bridge as on the ends.
- **Adjusted to close the building:** the east wing's north core wall is 5 cm
  further south; the bridge reaches both walls; the fins' plan runs back 0.4 to
  0.45 m to the brick; the beam ends are 2 cm deeper than the roof slab. Ground
  windows too near a door are moved or dropped.
- **Left out:** the bins enclosure, ramps, bike racks, planters, banner, the
  plaque on the north fin, and the garden wall. The bridge's glass is opaque.
- **Collision:** the cores, columns, middle piers, braces (in steps under their
  slope), utility block, fins and canopy posts at the ground; the upper floors
  above 2.9 m and the bridge above 3.6 m. The four arcades and the way under
  the bridge are open. All doors and the stair gates are shut.

## Ahmanson Center, red tower and walkways (`ahmanson-tower.js`)

Replaces the automatic facade of `usc/ACX`, the Animal Section, and adds the
walkways joining it to the two main blocks (`usc/ACB`) and Stauffer Hall
(`usc/SHS`).

- **Sources:** USC's footprints and entrance points; LiDAR roof heights; an
  aerial photograph, corrected for its lean, for the walkways' plan; street
  photographs from three directions (`usc-ACX`, `usc-SHS` and `usc-CEM` in
  `reference/building-photos/`). The full spec is
  `reference/building-specs/usc-ACX.json`.
- **Measured:** the tower is 12.15 m square on the campus grid and 26.3 m high,
  21.1 m over its northeast corner. USC's record says 8 floors and 29.3 m, which
  neither the photographs nor LiDAR support.
- **Shared levels:** platform 0.8 m, decks 4.8, 8.8, 12.8 and 16.8 m, roof slab
  19.3 to 20.8 m, the same as the doors of `usc/ACB` and `usc/SHS`. The
  photographs alone put the floors about 0.2 m higher.
- **Read off the photographs:** eight red panels a face with thin pale joints,
  the parapets, the cross-beams, the south and west doors, the south steps' six
  risers (0.133 m each here, about 0.17 m in the photographs).
- **Guesses, tower:** the whole north face and nearly all of the east face; the
  doors' size; the second-level west door (a dark opening shows there); the cap.
- **Guesses, walkways:** the link to the east block on every level (the aerial
  shows only its top); the south walkway's closed east end, about 0.7 m either
  way; the platform under all three walkways; the south walk between x -193 and
  the south walkway; the parapets' thickness (0.15 m); the beams' size and the
  lights' spacing.
- **Guesses, west steps:** their place, width, direction and number of risers.
- **Adjusted:** a parapet closes the south walkway's north edge where it runs
  past the tower. The walkways stop 1 cm short of the neighbors' walls, with
  their ends closed.
- **Left out:** the seven storage doors USC lists on the north and east faces,
  which no photograph shows; stairs between the decks (none show, so the decks
  cannot be reached); the banners; a slight outward bow of the south parapets.
- **Collision:** the tower is closed. The platform is walkable and leaves by the
  south steps, by way of the south walk, and by the west steps; parapets close
  its other edges. Decks, parapets and the roof slab block from their undersides
  up, 3.5 m above the platform.
- **Trees and grass:** none on the platform, the south walk, the steps or under
  the walkways.

## Hughes Electrical Engineering Center (`hughes-eeb.js`)

Replaces the automatic facade of `usc/EEB`, Hughes Aircraft Electrical
Engineering Center.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; seven
  street photographs (`reference/building-photos/usc-EEB/`); an aerial
  photograph (`reference/building-photos/aerial-batch7-EEB.png`). The full spec
  is `reference/building-specs/usc-EEB.json`.
- **Measured:** the plan, with quarter-round corners of 1.07 m; the main roof
  (22.1 m), side towers (25.2 m; LiDAR 25.3 and 24.9 m) and roof core (25.8 m);
  the doors' places, moved up to 0.6 m to fit the flat walls.
- **Read off the photographs:** the parapet (23.0 m; readings run from 22.3 to
  23.5 m); storeys of 4.2 m; the 1.95 m window bands, with the two lights at each
  south end 0.6 m deeper; one four-light window a floor on the west bay; the
  landings' brick bands and four pale rails; the lettering; the brick's color,
  by eye. The roof boxes' places come from the aerial.
- **Guesses, walls:** the east end mirrors the west; the window bands on the
  north side's east half, and where the upper ones end on its west half; the
  west bay's ground-floor window; the entrance's doors, sidelights and upper
  windows, and its 1.1 m recess carried up all floors; every door's size and look.
- **Guesses, landings:** their width (2.7 m), the bands' thickness, one shut door
  on each, and the place of the main west wall's ground door.
- **Guesses, tops:** the small north towers as tall as the side towers (LiDAR
  gives 22.1 m, two photographs put them level); the towers' 0.6 m sunken tops
  and 0.3 m rims; the parapets' thickness; brick on the roof core; the roof
  boxes' plain shapes, and the two at 24.0 m.
- **Unseen sides:** the east bay's face and the wall behind the east tower, the
  north wall of the east half, the entrance's lower part, the tower faces turned
  to the block, the roof core's walls.
- **Adjusted to close the building:** the small towers' corners against the
  entrance are square, and the northeast one's back is 5 cm further south.
- **Left out:** the ramp, steps and rails at the west door (the ground floor
  seems to stand about 1 m above the street), the pool and bamboo on the north,
  and the cream pillars with brick stripes. The ground is flat and all doors are shut.
- **Brick:** `hughesBrick`. The courses run round the curves without a break;
  on the side towers they are stretched slightly so that whole bricks meet.
- **Walking:** the 2.1 m gaps between the side towers and the block, under the
  landings (4.3 m), the niches behind the small towers and the entrance recess
  are open. The landings block only overhead.

## David X. Marks Tower (`marks-tower.js`)

Replaces the automatic facade of `usc/DMT`.

- **Sources:** USC's footprint, with its piers, posts and entrance points; LiDAR
  roof heights; an aerial photograph
  (`reference/building-photos/aerial-batch7-DMT.png`); street photographs from
  the north, northeast and west only. The full spec is
  `reference/building-specs/usc-DMT.json`.
- **Measured:** the outline, 41.25 x 12.6 m on the campus grid; ten piers on
  each long side; the roof deck (22.9 m); the penthouse's top (27.8 m); the
  three posts at the east end.
- **Read off the photographs, about 0.4 m:** the parapet (24.3 m); seven window
  rows 2.8 m apart, the lowest sill at 4.3 m; the canopy (3.0 to 3.25 m) and its
  south edge; the south corner strips' depth (1.95 m); the penthouse's south
  face; the folded spandrels of the three outer bays at either end and the flat
  ones of the middle three, which widen by one bay on the lower four rows.
- **Guesses:** the spandrels' fold (0.3 m) and the windows' depth (0.4 m); the
  window widths on the south; the flat bays' widening on the north; the whole
  southeast corner and the lower east end, copied from the west; the north
  canopy's projection, copied from the south; the slab joining the canopies
  round the east end; most ground-floor glass; every door's size and look, and
  the south doors' places (the surveyed points are up to 2.5 m away); the
  parapets' thickness and backs; the corner railings' bars; all colors.
- **Unseen sides:** the south front straight on, the southeast corner, the lower
  part of the east end, and the corner recesses at ground level.
- **Changed to fit:** the north canopy stops at z 301.3 on the campus grid,
  against Pardee Tower's corner. The east slab runs in to the pointed end wall.
- **Left out:** the north terrace with its steps and ramp, and the low brick
  wall on the south, whose sizes are unknown. The ground is flat and all doors
  are shut.
- **Walking:** both south corner recesses and the ground under the canopies are
  open; the canopies block only from 3.0 m up. The shallow gaps between the
  piers are closed.

## Organic Chemistry Wing (`organic-chemistry.js`)

Replaces the automatic facade of `usc/OCW`, the Harold E. and Lillian M. Moulton
Organic Chemistry Wing, and draws its upper-floor link to Zumberge Hall, which
USC's footprint leaves out.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs of the north front and of the link's south wall
  (`reference/building-photos/usc-OCW/`, `usc-CEM/`, `usc-LJS/`, `usc-SHS/`); an
  aerial photograph (`aerial-batch7-OCW.png`). The full spec is
  `reference/building-specs/usc-OCW.json`.
- **Measured:** the plan, 44.7 x 13.9 m with the link, its long walls 0.4 degrees
  off the campus grid; the doors' places; the roof at 6.7 m and the roof box at
  10.2 m.
- **Read off the photographs, about 0.2 m:** the two window strips (0.8 to 2.4 m
  and 4.1 to 5.8 m), fascia, slats up to 8.1 m, canopy, pier, lettering, and the
  link's south window. Bays of 1.41 m, 25 below and 27 above, are a fit, good to
  one bay.
- **Guesses, unseen sides:** the south and west walls are plain brick without
  windows.
- **Guesses, north front:** the windowed wall's 0.15 m setback; which bays have
  louvers, beyond the first few at the east end; the slatted screen's lean
  (0.3 m), thickness, back and ends.
- **Guesses, the rest:** the passage running open from north to south, 4 m wide
  behind the pier, with plain walls and soffit; the roof box's walls and color;
  all doors' sizes and color; all colors, by eye. The mixed red, grey and brown
  brick is one color varied from light to dark, seen only in shade.
- **Adjusted:** the link reaches Zumberge Hall's wall and porch, so no slit is
  left. Its soffit (2.4 m) hides the top 0.2 m of Zumberge's northwest door. The
  west wall is drawn only where Stabler Hall leaves it in view, and the south wall
  not below the Electron Microscopy Center's roof.
- **Left out:** the ramp, its curb and rails, the fence at the west bay, the
  upright brick courses over the windows, a small dark panel in the passage, and
  whatever stands on the link's south edge.
- **Walking:** the passage and its west recess are open; Zumberge's northwest
  door is reached through it. The link blocks only from 2.4 m up. All doors are
  shut.
- **Trees and grass:** none in the passage.

## Seaver Science Center (`seaver-center.js`)

Replaces the automatic facade of `usc/SSC`, Frank R. Seaver Science Center.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from six directions (`reference/building-photos/usc-SSC/`, and
  three of `usc-SSL/`); a 2024 aerial photograph
  (`reference/building-photos/aerial-batch7-SSL-SSC.png`). The full spec is
  `reference/building-specs/usc-SSC.json`.
- **Measured:** the wall lines, towers, fins, pilasters and brick stub walls; the
  main roof (29.2 m); the rooftop boxes' plans and tops (33.0 and 34.5 m); the
  doors' places. One rooftop box is cut back 0.4 m so that it does not hang over
  the southeast notch.
- **Read off the photographs:** seven sunshades on every side (tops 5.9 to
  29.2 m, fascias 1.1 m); brackets and panes 1.52 m apart on the north and
  south; the white columns and shafts at the notches; the ground floor's lintel
  (4.2 to 4.8 m) and dark panels; the brick's color, by eye. The sunshades'
  depth (2.5 m north and south, 3.3 m east and west) comes from the aerial and
  is good to about 0.3 m.
- **Guesses:** the towers' tops (30.5 m, within 30 to 31); the coffers' depth
  (0.6 m); 7 panes and 8 brackets on the east and west; the narrow end panes on
  the north and south; the east side below the fifth floor, with its lowest
  sunshade; the glass in the south notches and the height of the white bands in
  all of them; the plain backs of the other notches; the west ends of the north
  and south ground floors; the panel between each column and stub wall; the west
  entrance's heights; the southwest notch door's size; the railing's height and
  posts; the rooftop boxes' plain walls and the two fans.
- **Next door:** the low link with the building's name on it belongs to Seaver
  Science Library. This file draws the wall it meets, at z = -250.82.
- **Walking:** all eight notches and the ground under the sunshades are open;
  every door is shut; the ground is flat.
- **Left out:** the railings at the west entrance, the gas tank and its enclosure
  to the north, the planters and benches to the northeast.

## Seaver Science Library (`seaver-library.js`)

Replaces the automatic facade of `usc/SSL`. The one-story link with the Seaver
Science Center's name on it belongs to this file; it ends at z -250.82 on the
campus grid, against the east wall that `usc/SSC` draws.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; four
  street photographs (`reference/building-photos/usc-SSL/`); a 2024 aerial
  photograph (`reference/building-photos/aerial-batch7-SSL-SSC.png`). The full
  spec is `reference/building-specs/usc-SSL.json`.
- **Measured:** the base's outline, the low roofs (about 3.75 m), the main roof
  (14.7 m), the roof well's floor (13.2 m), the doors' places.
- **Read off the photographs:** the upper box's plan and its underside (5.15 m);
  the sunshades' tops (5.6, 9.5 and 13.4 m) and depth; the windows' sills and
  heads; the service block and the yard's east wall; the lettering on the
  link's north side; the brick's color, by eye. The aerial puts the upper box up
  to 1.5 m further out on each side; the plan drawn is a compromise.
- **Guesses:** the glass 0.6 m behind the brick; 10 panes on the long sides and
  6 on the short ones; the columns' places and size, their brackets and the
  beams between them; the pale band over the low roofs; the parapets' top
  (4.2 m), the top coping (14.95 m), the fascias' foot (3.1 m) and the sunshade
  beams' depth; every door's height and look; the ground-floor panes; the
  lettering on the link's south side, taken to repeat the north's; the north
  wing's east entrance; the yard's south and west walls, wall thickness and
  gate size, and a 1.8 m piece of wall that closes the yard against the library.
- **Unseen sides:** the upper west side (mirrored from the east), most of the
  link's walls, the inside of the yard, the backs of the two east porches.
- **Left out:** the planter and bench walls by the northwest porch, the low
  walls by the northeast one, louvers, pipes, air conditioners and the machinery
  on the service block. The ground is flat and all doors are shut.
- **Walking:** the northwest, northeast and southwest porches are open between
  and behind the columns. The southeast one lies inside the shut service yard.

## Stauffer Science Lecture Hall (`stauffer-lecture.js`)

Replaces the automatic facade of `usc/SLH`. Its south and west walls stand
against Loker Hydrocarbon Institute (`usc/LHI`), which draws what rises above
them.

- **Sources:** USC's footprint and entrance points; an aerial photograph; two
  street photographs from one camera position at the northeast corner. The full
  spec is `reference/building-specs/usc-SLH.json`.
- **Measured:** the outline, 22.5 x 15.53 m on the campus grid with the upper
  floor over the porch; the porch's back wall; the doors' places.
- **Read off the photographs:** the first two north piers, the 3 m east opening,
  the lettering, the striped stone, the plaques, the upright joint, the small
  window, the planter and its number 831, the stair's foot and direction.
- **Shared with Loker:** band 3.55 to 4.25 m, coping 8.3 to 9.2 m, stripes at
  0.77, 1.45, 2.13 and 2.81 m, a header course every 0.4 m, the brick's color.
- **Guesses:** the west wall; the blank upper north wall, hidden by trees; the
  third and fourth north piers, the half pier and the closed wall at the
  porch's west end; the stair's layout and rails; all door sizes; stone joints
  1.5 m apart; the parapet's thickness (0.35 m); the roof equipment's height
  (1.2 m); the planting's layout and its reach into the alcove beside Loker.
- **Left out:** a low planter north of the porch, whose extent is unknown; the
  plaques' wording. Loker's file draws the dark pipe at the back of the alcove.
- **Collision:** the solid ground floor, the piers, lintels and stair; the upper
  floor blocks only from 3.55 m up. The porch is open from the east and north,
  and one can walk under the stair's second flight. The stair is not climbable
  and all doors are shut. The planter's walls are solid and its soil is a walk
  surface at 0.36 m, so the surveyed tree in it stays; its hedges and number
  board are walk surfaces too high to step onto.

## Allan Hancock Foundation (`hancock.js`, `hancock-reliefs.js`)

Replaces the automatic facade of `usc/AHF`. The old facade profile stays as an
unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; seven
  useful street photographs in `reference/building-photos/usc-AHF/` and an aerial
  image; the full list of readings in `reference/building-specs/usc-AHF.json`.
- **Measured:** the plan, the pilasters' places, the doors' places. Roofs: front
  and middle bars 12.6 m, raised center and the block behind it 15.5, tower 20,
  auditorium 9.9, southeast block 8.8, east link 6.7, southwest block 5.0, entry
  strip 4.8.
- **Read off the photographs, to about 0.3 m:** stone bands and thin brick lines,
  all windows on the west front and north end, parapet tops, the portal, the
  relief panels, the lobby (roof 5.2 m, not separated by LiDAR).
- **Reliefs:** original, simplified flat shapes. The bison, the mammoth's tusks
  and the prowling cat follow photographs. The mammoth's body and legs are a
  guess (a tree hides them). The third figure on the north wall is a plain hump,
  and the fourth east panel two plain backs, as their animals cannot be made
  out. Two east panels are blank for the same reason. The cat and the two backs
  are a paler stone than their ground.
- **Guesses:** the windows in both courts, from the west front's rhythm; the
  plain walls there; the south end's windows, copied from the north end;
  all walls above lower roofs, with two windows over the
  southwest block; the terrace (0.75 m) and its end walls; the east landing
  (0.6 m) and steps; the dots on the portal; the windows under the two blank
  panels; the fire escape's place (2 m either way); door sizes; parapet
  thickness (0.24 m); gravel on the roofs.
- **Adjusted:** a small piece between the middle bar and the auditorium has no
  height in any source and is as low as the entry strip; the windows over the
  two one-story bays start 0.15 m higher, to clear them; the west walking slope
  ends at z 56.1, to touch every step.
- **Unseen:** the north court's walls, most of the south court, the southeast
  block's east wall between its bays, nearly all rooftop walls.
- **Left out:** the chevron brickwork under the parapets, a possible fifth relief
  panel behind the lobby, entrance 1481 (no photograph shows a door), handrails,
  the slight slope of the auditorium's roof.
- **Brick:** `hancockBrick`, matched by eye, drawn with courses and mortar.
- **Collision:** closed blocks at the outer faces; the 0.3 m window bays are not
  opened. Both courts, the southwest notch, the terrace and the east steps are
  open; all doors are shut.

## Loker Hydrocarbon Institute (`loker-hydrocarbon.js`)

Replaces the automatic facade of `usc/LHI`. Stauffer Lecture Hall (`usc/SLH`)
stands in its northeast corner; both use the same brick, band, coping, stripe
and header-course heights.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs (`reference/building-photos/usc-LHI/`, `usc-SLH/`); an aerial
  photograph (`aerial-batch7-LHI-SLH.png`). The full spec is
  `reference/building-specs/usc-LHI.json`.
- **Measured:** the plan, on the campus grid; the doors' places; the tops of the
  tower (16.9 m), the pale towers (12.3 m), the back block (12.6 m) and the low
  block (4.2 m); the gable's ridge (14.6 m) and eaves (11.8 m).
- **Read off the photographs, about 0.2 to 0.5 m:** the band (3.55 to 4.25 m)
  and coping (8.3 to 9.2 m); all windows on the south, east and west; the lab's
  projecting bays; the striped portico and its two openings; the tower's bands
  and recessed panels; the porch, posts and curved balcony; the stone doorway;
  the west steps, dock and planters. The brick's color and its dark header
  courses every 0.4 m are by eye.
- **Guesses, unseen sides:** the lab's north wall and its windows, the low
  northeast block, the back block, the tower's north and east faces, the wing's
  north side, the lab's third south bay and the three slots below it.
- **Guesses, details:** the portico's depth and doors; the design of the west
  and east doors; all plain doors' sizes; the west steps' count and landing; the
  dock's depth and stair; the wording and size of the name on the west wall
  (lettering is there, but unreadable); the west planters' depth and all hedge
  heights; the balcony's profile, the porch's north post and flat back wall;
  the rooftop screen; gravel on the flat roofs.
- **Adjusted:** the wing's top floor is set back 0.4 m on the north so its eave
  covers it. The low block ends at z -131.6 all along, which keeps the slot
  beside Stauffer 1.24 m wide; its door is 1.1 m wide to fit its wall. The
  dock's stair is cut into the platform. The wing's planter runs from the tower
  to the wing's corner.
- **Left out:** the inscription over the portico (unreadable; its sunken panel is
  drawn), the equipment boxes by the south wall, USC entrance 2230 beside the
  dock. The ground is flat, though the street lies a little lower.
- **Collision:** closed blocks at the outer face of the walls, planters
  included. The portico, the east doorway, the slot beside Stauffer and the
  ground under the balcony are open. The west steps and the dock's stair are
  walked as slopes. All doors are shut.
- **Trees and grass:** none in the footprint, the portico, the doorway, the
  steps or the dock, and no trees under the balcony.

## Figueroa Building (`figueroa.js`)

Replaces the automatic facade of `usc/FIG`. The facade profile stays as an
unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR; street photographs
  from the southwest, east and north, and an aerial image. The full spec is
  `reference/building-specs/usc-FIG.json`.
- **Measured:** the outline, 19.76 x 18.25 m on the campus grid (its corners
  are up to 3 cm out of square, drawn straight); the parapet's top, 7.3 m; the
  main roof, 6.1 m; the places of the east door and the two west doors.
- **Read off the photographs, to about 0.3-0.5 m:** three upper strip windows on
  the south wall and three wider ones on the east (4.2 to 5.1 m, four lights
  each); the ledge at 3.3 to 3.5 m; the glazed east entrance; the two openings
  at the north wall's west end; the two west windows' places.
- **Guesses:** the ledge's depth (0.35 m); the parapet's thickness (0.3 m); the
  west openings' size and panes; the blank south ground floor behind its hedge;
  the blank middle of the north wall; the lower east side beside the entrance;
  the panes of the north openings; the rooftop units' sizes (places from the
  aerial image, highest top 8.4 m from LiDAR); all colors.
- **Changed for legibility:** the west and north glass is lighter than in the
  photographs, so that its dark frames show.
- **Left out:** the name sign, the downpipe, the darker brick low on the west
  wall, and a low pale slab near the northeast corner that may belong to the
  volleyball court.
- **Brick:** `parksideBrick`, drawn with courses and mortar.
- **Collision:** one closed block at the outer faces; the ledge blocks only from
  3.3 m up. All doors are shut.

## Neely Petroleum & Chemical Engineering Building (`neely.js`)

Replaces the automatic facade of `usc/PCE`.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; an
  aerial photograph (`reference/building-photos/aerial-batch8-PCE.png`); street
  photographs from the south, west-southwest and southeast only
  (`reference/building-photos/usc-PCE/`, `usc-HED/`, `usc-VHE/`). The full spec
  is `reference/building-specs/usc-PCE.json`.
- **Measured:** the outline, 42.8 x 16.5 m on the campus grid; the end walls,
  which stick out 0.3 m past the long ones; the west recess's plan; the doors'
  places; the roof deck (12.9 m) and the stair wing's top (16.1 m).
- **Read off the photographs, about 0.4 m in height and 0.5 m along the walls:**
  the coping (13.7 to 14.2 m); six bays of windows in three rows, sills at 1.55,
  5.65 and 9.75 m; the wing's glass strip (4.4 to 14.9 m) with its rails; the
  entrance under it; the lettering and the louver.
- **Guesses, unseen sides:** the whole north side, whose windows copy the
  south's and whose wing mirrors the south's brick, glass and door; the wing's
  blank east face below about 8 m; the west wall north of x -198, with the
  recess's height (3 m) and its door's size.
- **Guesses, the rest:** how far the piers, coping, white frame, glass and doors
  stand out or back; the parapets' thickness and backs; the box on the main roof
  (edges good to 1 m) and its plain walls; all colors, by eye.
- **Adjusted:** the letters are about 0.15 m tall on the wing and 0.2 m in the
  building's name, so that the lines fit the lengths seen in the photographs.
- **Left out:** two flues and small equipment on the roof; two blue strips
  across it; two thin screen walls off the northwest corner. The ampersand in
  "Petroleum & Chemical Engineering" cannot be read in the photograph and comes
  from the building's name.
- **Walking:** the 4.5 m alley to Vivian Hall and the west recess are open. The
  ground is flat and all doors are shut.

## Stabler Hall (`stabler-hall.js`, `precast-panels.js`)

Replaces the automatic facade of `usc/LJS`, the Laird J. Stabler Memorial Hall.
USC's footprint shows two blocks; the photographs show one building whose upper
floors run unbroken over an open drive-through. The window units are those of
Stauffer Hall and the Ahmanson Center (`precast-panels.js`).

- **Sources:** USC's footprint and entrance points; the LiDAR height; street
  photographs from four directions (`usc-LJS`, `usc-SHS`, `usc-OCW`, `usc-CEM`
  and `usc-RRB` in `reference/building-photos`); an aerial photograph for the roof.
- **Measured:** the outline, the drive-through and its six piers, the slot and
  the southeast recess, the doors' places, the parapet (12.0 m).
- **Read off the photographs:** the window columns and most panel counts (about
  0.2 m), the levels (about 0.3 m), the small ground-floor windows, the white
  door, the plaque, the lettering, the downspout hoods.
- **Adjusted to close the building:** the southeast corner stands 6 cm further
  east, so no slit is left beside the Organic Chemistry Wing; two south pilasters
  are moved west (0.4 m and under 0.1 m) to the edges of the slot and the
  southeast recess instead of standing across them.
- **Guesses:** the east end above the Organic Chemistry Wing (red, no windows)
  and eight panels on each end; the south front's upper window at the slot and
  the panel counts east of the drive-through; its three western windows, read
  through leaves; the upper floors covering both recesses; the drive-through's
  flat soffit and plain walls; the size and color of the doors in there and in
  the recesses; how far bands, pilasters and window units stand out; the ribs'
  waviness; the roof's level, the drum's place north to south and all other
  equipment; all colors. The red panels' material is unknown; it is not brick.
- **Shared walls:** the southeast recess's east side is the Organic Chemistry
  Wing's own wall, and Stabler's east end is drawn only from 6.6 m up. The west
  wall is drawn in full behind the narrow gap to Rapp Hall.
- **Walking:** the drive-through, the slot and the southeast recess are open and
  level. All doors are shut.
- **Left out:** planting, dumpsters, the storage container and its fence, small
  vents and thin roof stacks.

## Marianne and J. Douglas Pardee Tower (`pardee-tower.js`)

Replaces the automatic facade of `usc/PTD`.

- **Sources:** USC's footprint, with its fins and entrance points; LiDAR roof
  heights; an aerial photograph
  (`reference/building-photos/aerial-batch8-PTD.png`); street photographs from
  the north, northeast, northwest, west, southwest and east. The full spec is
  `reference/building-specs/usc-PTD.json`.
- **Measured:** the outline, 68.8 x 20.1 m on the campus grid; the fins of the
  concrete grid, 12 on the south and 9 on the north; the roof decks of the slab
  (22.7 m), the tall shaft (27.9 m) and the wing (6.8 m); most doors' places.
- **Read off the photographs, about 0.4 m:** the parapets of the slab (24.6 m),
  the tall shaft (29.3 m), the lower shaft (26.2 m), the wing (8.4 m) and the
  link (4.4 m); eight window rows 2.7 m apart, the lowest sill at 2.55 m; the
  shafts' windows; the wing's windows, emblem and lettering; the sloping wall of
  the outside stair.
- **Guesses:** the fins', shelves' and parapets' thickness; the plinth's front;
  the tall shaft's east face (z 286, between the photographs' 285.5 and the
  LiDAR's 287); the lower shaft's deck (25 m); the lowest window on the tall
  shaft's north face and on the lower shaft's east one; the blank south faces of
  both shafts; the stair's 24 steps and its landing (4.15 m); the link's deck
  (3.8 m); most doors' sizes and looks, and how the glass is divided; all colors.
- **Unseen sides:** the shafts' south faces and the recess below them, the
  wing's south wall close up, the court beside Marks Tower at ground level, the
  slab's east end below 8 m, the south grid's lowest row.
- **Changed to fit:** the fins stand 3.846 m apart, so that the last one ends
  with the slab; the shafts and the wing start on one line (z 277.52 on the
  campus grid), which evens out a 3 cm step. The link's solid stops 4 to 5 cm
  short of Marks Tower's end wall, and its drawn walls and roof close the gap.
- **Walking:** the entrance recess, the recess between the slab and the wing and
  the court beside Marks Tower are open. The outside stair is not walkable.
- **Left out:** the entrance steps and stepped brick planter, the low curb along
  the north brick, roof equipment, vents, lamps, bike racks, the emblem's small
  caption, the storage door (its wall is unknown) and a higher brick corner that
  one photograph seems to show above the link. The ground is flat and all doors
  are shut.

## Vivian Hall of Engineering (`vivian-hall.js`)

Replaces the automatic facade of `usc/VHE`, which left out the tower.

- **Sources:** USC's footprint, with its nine column outlines and entrance
  points; LiDAR and OpenStreetMap heights; an aerial photograph
  (`reference/building-photos/aerial-batch8-VHE.png`); street photographs from
  the east, southeast and southwest only (`reference/building-photos/usc-VHE/`
  and some taken for its neighbors). The full spec is
  `reference/building-specs/usc-VHE.json`.
- **Measured:** the outlines of both blocks, the annex and the shafts; the
  columns' centers; the blocks' roofs (7.1 m) and the annex's (3.6 m); the
  shafts' top (37.9 m).
- **Read off the photographs, heights to about 0.5 m and places to about 0.7 m:**
  the tower's outline and top (31.05 m); its six window rows, 3.85 m apart, and
  19 bays of 1.52 m on each long side; the beam and soffit (7.1 m); the south
  block's raised box (11.3 m); the platform (0.45 m), three east steps, handrails
  and planters; the lettering on the east beam; the south slot's doors.
- **Guesses:** the north block's raised box except its northeast corner; the
  northwest duct; the west face's glass, copied from the east; the windows' depth
  (0.75 m) and their place in the tower's end bays; the columns' arm width; the
  penthouse's west side, south end and posts; the lean-to's extent and slope; the
  platform's reach to the west and the ramp there; the planters' far ends and
  their hedges (1.0 m); the ceiling lights; every door's size, and its look except
  in the south slot; all colors.
- **Unseen sides:** the north block's north and west walls and most of its roof;
  the tower's north end and west face straight on; most of the south block's
  north wall.
- **Changed to fit:** the tower's ends stand 4 cm farther out, against the
  shafts. The north slot's glazed door is 0.6 m west of its surveyed point,
  inside the slot. The beam runs up to the window grid (7.95 m).
- **Walking:** the platform under the tower is open from side to side, with
  6.65 m of headroom, up the east steps and down the west ramp. The nook beside
  the annex is open. All doors are shut.
- **Left out:** unreadable lettering on the south block, its ladder and pipes, the
  benches, a third handrail, the planters' curved corners, the street sign with
  the building's number, and a white roof west of the tower in the aerial,
  probably an event tent.

## Rapp Engineering Research Building (`rapp-engineering.js`)

Replaces the automatic facade of `usc/RRB`: a lower north block with a cream,
long-windowed front, joined to a taller all-brick south block.

- **Sources:** USC's footprint and entrance points; street photographs
  (`reference/building-photos/usc-RRB/`, with some from `usc-LJS/` and
  `usc-LHI/`); an aerial photograph (`aerial-batch8-RRB.png`). The full spec is
  `reference/building-specs/usc-RRB.json`.
- **Measured:** the plan on the campus grid, the piers and the 1.25 m overhang
  at the southeast, the storage enclosure's plan.
- **Read off the photographs, about 0.3 to 0.7 m:** the heights (8.3 m north,
  10.2 m south, wings 6.7 to 7.3 m; LiDAR gives 7.9 m for the whole building);
  the two window strips; the west glazed strip (1 m); the louvered recess; the
  recessed windows; the shutter and the service door. Roof boxes are placed
  from the aerial (1 m).
- **Guesses, unseen parts:** the porch between the south wings (roofed at
  3.5 m, level floor); the third window over the overhang; the blank walls
  under it and on the south wing.
- **Guesses, details:** the north doors' steps; the west terrace's depth; every
  door's size and look; which panes have blinds; the south and east windows'
  depth (0.7 m) and sloping heads; the fins' heights; the shutter reaching the
  ground; the lettering's wording (its place is clear, its words are not); the
  parapets' thickness; the roof boxes' sizes; brick on the wings' sloping tops.
  The brick's color and its dark header courses every 0.4 m are by eye.
- **Adjusted:** the north doors stand in the nearest window module, up to
  0.45 m from their surveyed points. The southwest wing's west wall is in line
  with the tall wall (5 cm). Beside Stabler Hall the east wall has no
  projecting courses or coping, so the 0.2 m slot stays clear.
- **Left out:** the southeast fence, pipes and greenhouse frame, the steps and
  rails on the south walk, all planting. The ground is flat.
- **Collision:** closed blocks at the outer face of the walls; the shallow
  louver recess is filled. The three bays under the overhang and the south
  porch are open. The west steps and the north doors' steps are walked as
  slopes. All doors are shut.
- **Trees and grass:** none in the footprint, the porch, the overhang, the
  terrace or the steps.

## Sample Hall (`sample-hall.js`)

Replaces the automatic facade of `usc/SKS`, and the simple front and cone that
`tutor.js` used to draw.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs (`reference/building-photos/usc-SKS/`, `reference/tutor/`, and
  some taken for neighboring buildings); an aerial photograph
  (`reference/building-photos/aerial-batch8-SKS.png`). The full spec is
  `reference/building-specs/usc-SKS.json`.
- **Measured:** the plan and its window recesses; the round tower (radius
  11.04 m); the doors' places; the roof deck (19.0 m), front terrace (14.5 m),
  cone, chimney (23.2 m) and the heights of the four rooftop boxes.
- **Read off the photographs, about 0.4 m:** the brick and stone stripes; the
  windows' heights; the plaza front's arches, ledges, colonnade and slatted roof;
  the east portal; the tower's lower bands and slot windows; the south canopy;
  the lettering.
- **Guesses, walls:** the straight west wall and the corner between the tower and
  the south wall are striped brick with one plain door each and no windows; the
  east wall repeats its ground-floor window places on floors 2 and 3 and has an
  even row on the top floor; the tower's four upper brick bands.
- **Guesses, tops and details:** the lantern and finial above 26 m; plain pale
  rooftop boxes, squared off from the LiDAR; the front terrace's side parapets;
  the eave's and parapets' thickness; window panes, recess depths and door sizes;
  all colors.
- **Patterns:** the lattice in the arch heads and the leaves on the carved rings
  are original and simplified.
- **Adjusted:** the highest brick band on the tower is 6 cm lower than its even
  spacing, to stay below the slots' round heads; the imposts are up to 10 cm
  taller, so that the arches rest on them.
- **Left out:** the fenced fig court on the east, planters and hanging signs.
- **Brick:** `sampleBrick`, by eye.
- **Walking:** one closed outline at the ground, with the feet of the columns
  beside the arches. Under the south canopy (3.25 m), under the glass bridge
  (drawn by `tutor.js`) and between the north wall and the pergola the way is
  open. All doors are shut.

## Ronald Tutor Hall of Engineering (`tutor-hall.js`, `tutor-hall-parts.js`)

Replaces the automatic facade of `usc/RTH`. The old facade profile stays as an
unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; five
  street photographs (`reference/building-photos/usc-RTH/`); an aerial
  photograph (`reference/building-photos/aerial-batch8-RTH.png`). The full spec
  is `reference/building-specs/usc-RTH.json`.
- **Measured:** the plan; the doors' places; the roof (24.2 m), the east block
  (27.4 m), the terrace (4.6 m).
- **Read off the photographs:** the parapets (24.7 m on brick, 25.3 m on the
  curve and the stone bay; readings differ by up to 0.7 m); the curve's 0.8 m
  stripes and windows; the stone bands (tops 9.9, 14.7 and 19.5 m); the window
  pairs and the top storey's lights between stone piers; the stone bay's
  overhang (1.2 m north, 1.5 m west, within 0.5 m) and its four bays; the
  stair's four stacks of glass; the porch; the yard's walls.
- **Guesses, ground floor:** the porch's depth, rear piers and front pier size;
  the arcade's piers and the wall between its recorded doors; the north door
  recess (two glazed doors, 3.6 m high, stone round them); every door's look.
- **Guesses, walls:** two columns of narrow windows on the east; the stair glass
  turning 1.4 m round the corner; regular window pairs beside the stone bay,
  where one photograph hints at three closer windows; the narrow last light
  above them; the spacing of the thin brick courses in the stone.
- **Guesses, tops:** the east block's inner edge; the roof plant as two plain
  brick blocks (27.8 and 28.2 m) with three pale squares; the parapets'
  thickness; the route of the rail on the porch roof; all colors.
- **Unseen sides:** the north ground floor under the stone bay, most of the east
  wall, the arcade's back wall, the inside of the yard.
- **Adjusted to close the building:** the porch runs 0.34 m further east to meet
  the terrace; its rear piers stand inside its edge; the curve's small windows
  are 0.35 m further north, each on one flat piece of the arc.
- **Left out:** the porch's steps and planters, entrance 815 (no door is visible
  there), the equipment in the yard and on the roof. The ground is flat and all
  doors are shut.
- **Brick:** `sampleBrick`. The courses run round the curve without a break.
- **Walking:** the west entrance recess, the niche beside it, the porch, the
  arcade and the north door recess are open. The curve, porch, terrace and stone
  bay block only overhead there. The service yard is shut and solid; the shallow
  recess in the east wall is closed. The terrace cannot be reached.
- **Trees and grass:** none in the footprint, the recesses, the porch or the arcade.

## USC Village shops (`village-stores.js`, `village-markets.js`, `village-sign-art.js`)

- **Signs.** Each shop has lettering over its door and a hanging sign on an
  iron bracket, drawn after street photographs: same words, colors, shapes and
  kind of lettering. They are painted by code in `village-sign-art.js`; no
  photograph or logo file is used, and emblems with a figure in them
  (Starbucks, Rock & Reilly's, Yoboseyo!) are simplified stand-ins. Signs marked
  `guess` in `STORES` were hidden or unreadable in the photographs.
- **Changing a tenant:** edit its line in `STORES` and its entry in `ART`.
  Tenants are the Village directory's, winter 2026-27. Left out: FedEx Office and
  Terra Mia Pizzeria (gone), the empty suites, and Big Way Hot Pot (due February 2027).
- **Shopfronts** are gothic arches open to the ground. On the two blocks along
  Hoover each short piece of wall between buttresses has one.
- **Trader Joe's and Target** (`village-markets.js`) have clear fronts with lit
  rooms behind. The shelves, checkouts and mural are made up. The rooms are to
  look into only: the building's outline still blocks walking.
- **Shared parts:** `layers.inside` (rooms with their own steady light, day and
  night) and painted signs, `{ paint, art, size, corners }` in `layers.signs`,
  which share one image (`createPaintedSignMesh` in `signs.js`).

## Fence round the campus (`campus-fence.js`)

Black iron pickets between brick piers with pale caps, on a low curb
(`landmark/campus-fence`): 100 pieces, about 2.7 km. **It is only drawn. It has
no collision, so everyone walks straight through it**, as the user asked.

- **Where it stands** is worked out by `scripts/campus-fence.mjs`, which writes
  `campus-fence-runs.js`: OpenStreetMap's mapped fence on Exposition Boulevard,
  Vermont Avenue and round the south-east corner; elsewhere (Figueroa Street,
  Jefferson Boulevard) the edge of the campus. Open at mapped gates and where
  roads, paths and walking routes cross. Run the script again after changing
  buildings or paths near the edge.
- *Guessed:* the line on Figueroa and Jefferson (street photographs show the
  same fence only in places), heights (piers 2.1 m, pickets 1.8 m) and the 6 m
  between piers, by eye. Gates themselves are not modeled.
- The pickets are drawn as one see-through sheet, so they cast no shadow.

## Stonier Hall (`stonier.js`)

Replaces the automatic facade of `usc/STO`, which stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; an aerial photograph
  (`reference/building-photos/aerial-batch9-STO.png`); street photographs from
  the east, southeast, southwest and west, and one narrow view from the north
  (`reference/building-photos/usc-STO/`). The full spec is
  `reference/building-specs/usc-STO.json`.
- **Measured:** the H-shaped outline, 35.0 x 25.5 m on the campus grid, which the
  aerial matches; the places of the main door and both north doors.
- **Read off the photographs, about 0.5 m:** the eave (10.7 m), the tile crest
  (12.2 m) and the deck (11.4 m); three window rows 3 m apart over a basement row;
  the east wall's paired sashes, door and downpipes; the south fronts' stone base,
  belt, corner blocks, bays and French windows; the frieze; the court's stair.
- **Guesses:** nine evenly spaced window columns on the east wall (the real
  spacing varies from 3.5 to 4.7 m), repeated on the west wall;
  the tiled edge over the link and its brick back; the parapet and cap round the
  north court, and the slope at the northeast corner; the eave's 0.35 m overhang;
  two window columns on each side of the south court; the link's windows and the
  main door's form; the downpipes' places; the corner blocks' sizes; the heights
  of the stair's side walls and piers; all colors.
- **Unseen sides:** the north court, the north ends except a strip at the
  northwest corner, the west wall except its south end, the west wing's wall on
  the south court, and most of the link's south wall (trees).
- **Changed to fit:** the overall height is 12.2 m to the crest, against 11.4 m on
  record. The eave's level underside is at 10.7 m and the tiles start on a 0.15 m
  edge board above it. The ground is flat, so the grey base that grows to over
  2 m toward the north on the real east wall is a 0.4 m plinth here.
- **Walking:** both courts are open. The south court's stair (eight steps, 1.5 m)
  can be climbed to the shut main door, with about 1 m clear on each side of it.
  All doors are shut.
- **Left out:** the lettering and sunken basement door on the east wing's south
  base, rooftop equipment, railings, planters, the house number, and paler panels
  that one photograph suggests round the south fronts' top windows.

## Andrus Gerontology Center (`gerontology.js`)

Replaces the automatic facade of `usc/GER`, Ethel Percy Andrus Gerontology Center.

- **Sources:** USC's footprint, which draws every pier, and its entrance points;
  LiDAR roof heights; five street photographs
  (`reference/building-photos/usc-GER/`); an aerial photograph
  (`reference/building-photos/aerial-batch9-GER.png`). The full spec is
  `reference/building-specs/usc-GER.json`.
- **Measured:** the 60.6 by 42.4 m block, the ground-floor rooms, the court, all
  piers and so the arches' spacing and stepped sides, most doors' places; the
  roofs (slab 12.1 m, main roof 12.4 m, roof box 13.4 m, penthouse 16.9 m).
- **Read off the photographs:** the arches' height, the two-storey slot windows,
  the wall top (11.75 m), the pale soffit, the glazing and doors on the north,
  west and south, the lettering. The domes, wells and the court's brick rim come
  from the aerial.
- **Guesses, court and walks:** the court's upper walls repeat the outside's slots;
  the rim is 0.35 m high; the breezeway has a flat ceiling; every walk's ceiling is
  pale and 3.5 m up; the paving.
- **Guesses, walls:** brick in the ground-floor bays no photograph shows; every
  door's size and look; the soffit's incised rectangles, one to a slot; the
  brick's color, by eye.
- **Guesses, roof:** the wells' depth (1 m) and equipment, the penthouse's and roof
  box's walls, the vent's place, the domes' shape.
- **Unseen sides:** the inside of the court, the west half of the south face; the
  upper west face is seen only at an angle.
- **Adjusted:** the 0.65 m gaps behind the court's north and south piers are filled
  with brick, so nobody gets stuck, and those arches are alcoves. The west doors in
  the 7th and 8th bays stand up to 1.2 m from USC's points, as in the photograph.
- **Left out:** the few steps on the east side, the hedges, the pattern in the
  paving. The ground is flat and all doors are shut.
- **Walking:** the arcade can be walked all the way round, and through the breezeway
  into the court. The walk behind the court's west piers is 0.93 m wide.

## Gwynn Wilson Student Union (`student-union.js`)

Replaces the automatic facade of `usc/STU`. The old facade profile stays as an
unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof planes; street
  photographs (`reference/building-photos/usc-STU/`, `reference/tutor/`, the
  dusk photo in `Additional Source Imagery/TCC images`); an aerial photograph
  (`reference/building-photos/aerial-batch9-STU.png`). The full spec is
  `reference/building-specs/usc-STU.json`.
- **Measured:** the plan; the west doors' and the portal's places; the ring roof
  (16.1 m at the walls, 18.76 m at the ridge, squared up so that it closes); the
  court and its floor (5.9 m).
- **Read off the photographs, about 0.4 m along the walls and 0.5 m in height:**
  the stone fronts' bands, arches, columns and cornice; the windows; the west
  doors; the two chimneys' places; the annex with the bank machines.
- **Guesses, walls:** the court's walls (plain brick, windows about 3 m apart);
  the middle of the south wall's upper floors, and
  the places of the windows above its louvre; the northwest pavilion's upper
  north face, mirrored from the northeast one; two east bays placed by symmetry.
- **Guesses, details:** the east steps (five risers to 0.8 m) and the portal's
  doors; the full wording GWYNN WILSON STUDENT UNION, of which a photograph shows
  only "NN WILSON"; the chimneys' depth and flue tops; the roof stubs; door
  leaves, panes and brackets; all colors.
- **Patterns:** the lattice, the carved blocks and the corner animals are
  original and simplified.
- **Adjusted:** the southeast pavilion's ground windows are up to 0.23 m higher
  and its upper windows 2.75 m apart; the upper arches' rings are 0.6 and 0.42 m
  deep; the attic windows are 0.68 m tall; the portal's recess is straight, 2.7 m
  wide, where the footprint widens to 3.4 m at the front.
- **Left out:** the areaway and rail on the north; a pale box and small red roof
  in the court; bank logos. The Tutor plaza's seating tiers and hedge stay as
  they were, so the west doors show only above them; the real terrace is about
  1.7 m high, with a stair to the arched door.
- **Brick:** `parksideBrick`, by eye.
- **Walking:** closed at the walls. The east steps and portal recess can be
  walked up to the shut doors. The annex is solid. The chimneys block only
  overhead.

## McCarthy Way Structure (`mccarthy-structure.js`)

Replaces the automatic facade of `usc/PSX`. It also absorbs `way/540931883`,
"Mail Stop and Card Services" (`LANDMARK_ABSORBED`): the photographs show
entrance canopies on the garage's west face and no separate building. That name
is no longer announced as a place. Both facade profiles stay as unused
fallbacks.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; ten
  street photographs (`reference/building-photos/usc-PSX/`); an aerial
  photograph (`reference/building-photos/aerial-batch9-PSX.png`). For the west
  canopies, two views in `reference/building-photos/way-540931883/`. The full
  specs are `reference/building-specs/usc-PSX.json` and `way-540931883.json`.
- **Measured:** the outline, 92.9 x 77.6 m on the campus grid, with its corner
  notches, stair fins and proud brick bays; the roof deck (8.55 m); the ramps'
  low ends (5.75 m); the doors' places.
- **Read off the photographs, about 0.2-0.3 m:** two brick bands per deck with a
  slot between them; columns every 2.55 m and joints every 5.09 m on the long
  faces; the white panels; one missing band panel on the north; three vehicle
  openings, 2.35 m high; the signs; the climbing plants; the stairs' layout. The
  stair towers' top (11.7 m) comes from perspective; OpenStreetMap says 12.4 m.
- **Guesses, inside:** the 8 m deep open aisle on every level, its beams, inner
  columns and grey back wall; the vehicle recesses' 5 m depth.
- **Guesses, roof:** the low walls' height (0.9 m), the space under the deck at
  the ramps' low ends, the parking stripes, the lamps' arms and the west poles.
- **Guesses, the rest:** the bands' thickness; the northwest stair, copied from
  the others, and all exact steps; the south face's west part; the east ground
  floor behind the bleachers; the west storefronts; the white panels at E 258.3
  and 299.1; the awning's height and depth; every door's look; all colors.
- **Guesses, the west canopies:** three black barrel vaults, one per surveyed
  door (N 112.3, 121.1 and 127.0); the two northern ones may be one longer
  canopy. Widths (2.6, 3.4 and 3.4 m), depth (3.4-3.5 m), springing (2.6 m),
  crown (3.4 m) and the two thin posts at each front are perspective estimates.
  Their small white lettering cannot be read and is left out.
- **Changed to fit:** the wall behind each stair runs out to the fin's outer
  side. The awning meets the wall at 3.5 m, on brick. The southern roof piers and
  poles share one place, N 112.2.
- **Left out:** parked cars, the bleachers and stadium fence, the gate beside the
  southwest corner, hedges along the street, pipes, and a possible fourth
  vehicle opening at the south face's west end.
- **Walking:** the three vehicle recesses are open; what is above them blocks
  only from 2.35 m up. The outer part of each corner notch is open ground, and
  so is the ground under the west canopies. The stairs are gated, and the decks
  cannot be reached.

## Olin Hall of Engineering (`olin-hall.js`)

Replaces the automatic facade of `usc/OHE`, which drew all five masses 18.3 m
high with windows on every side.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the east, north, west and south
  (`reference/building-photos/usc-OHE/`, and some taken for Biegler Hall, Tutor
  Hall and Hedco). No aerial was found. The full spec is
  `reference/building-specs/usc-OHE.json`.
- **Measured:** the outlines of the two slabs, the two low blocks and the core;
  their roofs (19.7, 5.3 and 23.6 m); the doors' places; the south block's two
  door recesses.
- **Read off the photographs:** floor levels 3.6 m apart from 5.3 m (0.3 m); 24
  bays of fins on each long side (give or take one); the east slab's open
  galleries (outer face to 0.4 m) and the west slab's west fins (0.5 m); the
  north block's 15 panes, the fascias and the canopies' heights (0.3 m); the
  core's glazed south face with railed bridges either side.
- **Guesses:** the east slab's whole east face (copied from the west slab's west
  face) and its south end; the west slab's gallery depth (copied from the east
  slab's); the thickness of fins and floor edges, their chamfers and the gallery
  fins' 0.6 m depth; the posts under every fourth fin; the rails' bars; the slab
  windows' bars, lintels and ground-floor heights; the south block's west and
  north walls and its recesses' 3.4 m heads and pale linings; the core's plain
  brick faces; the bridges' depth; the canopies' far edges; every door's size and
  look; all colors.
- **Changed to fit:** the fins stand 1.63 m apart, so that the end ones finish
  flush with the slabs. The galleries and fin grids reach up to 2.9 m beyond
  USC's outline. The west bridge ends with its slab, 0.32 m short of the core's
  north face.
- **Walking:** the court, the walks under the galleries, the gaps either side of
  the core, the ground under both canopies and the south block's recesses are
  open. All doors are shut. The bays between the outer fins at ground level are
  closed at the fins' face.
- **Left out:** the steps, ramps and low walls at the entrances (the court is
  probably raised about 0.9 m, but its extent is unknown, so the ground is flat);
  the unreadable lettering on the north block's west wall; roof equipment.

## Hedco Neurosciences Building (`hedco-neurosciences.js`)

Replaces the automatic facade of `usc/HNB`, which drew everything 26.3 m tall.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the north, northeast, southeast, south and west. The full
  spec is `reference/building-specs/usc-HNB.json`.
- **Measured:** the outlines of the ground floor and the four towers; the roofs
  of the body (22 m), the towers (26.2 m) and the penthouse (26.1 m); the seven
  doors' places.
- **Read off the photographs, about 0.3 m:** four window bands 4.1 m apart, the
  lowest sill at 5.85 m; the ground floor's glass (0.4 to 3.3 m) and the
  overhang's edge (3.9 m); the flutes (5.6 to 20.8 m), the plain band above them
  and the crown grooves from 22 m; the lower recesses' tops (4.4 m); the lettering.
- **Guesses:** the set-back of the window bands (0.6 m); the depth of the flutes,
  recesses and grooves (0.4 m) and the slopes of their sills and heads; the
  recesses' foot (0.5 m); the south tower's full height, because LiDAR puts most
  of it at 22 m and a photograph shows it as tall as the others; the open gap
  behind the west tower; the plain crowns on the towers' side faces; the brick
  piers at the ground floor's corners; the penthouse's brick walls; the copings;
  all doors' sizes and looks; how the glass is divided; all colors.
- **Unseen sides:** the roof and penthouse, the tower faces toward the body, the
  inside of the gap, part of the west-southwest face's ground floor.
- **Changed to fit:** the floors above run up to 1.5 m into the towers, which
  closes the window bands against them; the ground outline's corners move by up
  to 5 cm; the east tower's outer face has only a recess head above its door,
  like the west tower's, because the surveyed door stands where a full recess
  would be.
- **Walking:** the four entrance notches and the gap behind the west tower are
  open under a ceiling at 3.9 m. The ground is flat and all doors are shut.
- **Left out:** the low brick walls, ramps and rails before the entrances (sizes
  unknown), planting and lamps.

## Pertusati University Bookstore (`bookstore.js`)

Replaces the automatic facade of `usc/BKS`, which stays as an unused fallback.

- **Sources:** USC's footprint, which draws the four front piers, and its entrance
  points; LiDAR roof heights; street photographs from the north, northeast and
  south (`reference/building-photos/usc-BKS/`), and others taken for the Tutor
  Center and HSH. The full spec is `reference/building-specs/usc-BKS.json`.
- **Measured:** the ground floor, the piers, both north doors, the main roof
  (20.9 m) and the west tower's top (24.2 m).
- **Read off the photographs, about 1 m in plan and 0.5 m in height:** the second
  floor (5.8 to 10.8 m) and the upper block standing out over it; the pale band and
  two rows of small arches; the upright bricks at the foot of each brick volume;
  the terrace (1.8 m), its ten steps with a red landing, the sloping wall, the side
  stair and the balustrade; the lettering; the dock's 4.06 m clearance.
- **Guesses:** the east tower as tall as the west one (LiDAR says 20.9 m for that
  piece, but photographs show it above the roof); where brick gives way to glass on
  the second floor's east side; the ground floor's glazing south to the east tower;
  the length of the glazed corner on the west; all glazing bars; the canopy's size;
  the handrails' places; the flat, bare roof; the dock's inner walls; all colors.
- **Unseen sides:** the west wall south of the west tower, the southwest corner, the
  east wall south of the east tower, the terrace south of its balustrade, the roof.
  The walls are plain brick there.
- **Changed to fit:** south of the towers the lower brick is as wide as the upper
  block and runs on to the east tower. The terrace ends at the Tutor Center's west
  walls as `tutor.js` draws them, and its south rail stands against the east tower.
- **Walking:** the broad steps and the side stair climb to the terrace, which runs
  behind the piers and back between the bookstore and the Tutor Center. It closes
  the old way through that gap: its south end has a rail and a 1.8 m drop. The dock
  is open at ground level. The steps' handrails do not block. All doors are shut.
- **Left out:** the planters and bench, the dock's clearance sign, the doors at
  USC's other entrance points, the Tutor Center's door onto the terrace, and
  whatever is behind the sloping wall (it carries a wheelchair sign).

## Corwin D. Denney Research Center (`denney.js`)

Replaces the automatic facade of `usc/DRB`, which left most of the west front
blank and could show only two window rows.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights;
  OpenStreetMap's height; street photographs from the northwest, southwest,
  southeast and north (`reference/building-photos/usc-DRB/`). No aerial was
  used. The full spec is `reference/building-specs/usc-DRB.json`.
- **Measured:** the outline, square to the scene axes; the west and south fins,
  1.22 m deep; the two free-standing piers' plans; the five doors' places; the
  main roof (11.6 m).
- **Read off the photographs, about 0.2 m:** window rows at 1.2 to 2.05, 4.9 to
  5.9 and 8.5 to 9.5 m; the hoods' lips (2.05 and 5.7 m) and where they meet the
  wall (3.3 and 6.95 m); the parapet's foot (9.6 m); the brick base (1.2 m); the
  undivided top story of the north end and of the east block's south side. More loosely: the stacked windows beside the
  north tower, and the lettering's size and place.
- **Guesses:** the middle west tower's height (14 m from OpenStreetMap, which a
  photograph supports; LiDAR gives 11.6); every fin 0.36 m thick, though the
  survey draws some thinner; the north fins' places, copied from the south; five
  fins on each side of the east block; the whole south end, with its deep west
  bay and blank slot; the east block's north side; the flat ends of the west
  wall; the main entrance front's windows and glazed screen; the piers' height
  (3 m); every door's size and look; the windows' depth and divisions; all colors.
- **Unseen sides:** the main entrance front, the south end, the east block's
  north side, the two ends of the west wall, the roof.
- **Changed to fit:** the middle hood's underside rises 0.2 m toward the wall, to
  clear the window heads.
- **Walking:** the bays between the fins (2.05 m clear), both stair-door notches,
  the slots beside all three brick towers, the deep southwest bay and the ground
  round the piers are open. All doors are shut.
- **Left out:** whatever the two piers carry (no photograph shows it); roof
  equipment; the slope outside, which puts the walls' foot about 1.2 m above the
  street (the ground is flat).

## Grace Ford Salvatori Hall (`salvatori-letters.js`)

Replaces the automatic facade of `usc/GFS`, which put columns of slot windows on
every wall. The `usc/GFS` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; the LiDAR height; street
  photographs from five directions (`reference/building-photos/usc-GFS/`, and
  one of `usc-DNI/` for the west stair tower). No aerial was found. The full
  spec is `reference/building-specs/usc-GFS.json`.
- **Measured:** the outlines of the body and the two stair towers; the roof slab's
  top (12.7 m); the doors' places. The roof boxes' top (15.8 m) is
  OpenStreetMap's height.
- **Read off the photographs:** eleven arches on each long front, their crown
  (10.2 m, +/-0.4); the slab's underside (11.6 m, +/-0.4) and its 3.3 m overhang
  on the long sides (+/-0.5); the ribs and the holes over the four notches;
  which walls are glass and which are blank brick; the transoms, by eye; the
  name on the south front (+/-0.3); the roof boxes' z extents (+/-1.5); the
  brick's color, by eye.
- **Fitted:** the arches stand 3.68 m apart (the photographs gave about 3.6), so
  that all eleven bays are equal and the end ones meet the brick blocks.
- **Guesses:** the arcades' faces flush with the blocks (0 to 0.5 m back fits);
  how the notches' side walls divide into glass and brick; the slab's 2 m
  overhang at the ends; the roof boxes' depth, and the east one's east end
  (mirrored); the stair towers' tops, landings and rails; the whole east stair
  tower (copied from the west one); all door sizes.
- **Unseen:** the east end, the southern half of the west end, the roof's top.
- **Doors:** all eleven surveyed entrances are drawn, shut. Entrance 1332 stands
  0.25 m from its point to clear a corner. `src/interiors` uses 61, 978 and 1020:
  their walls and the ground outside them must not move.
- **Walking:** both arcades, the four notches and the gaps to the stair towers are
  open; the landings overhead are for show. The ground is flat, though the real
  arcades stand about 0.75 m up, on five steps.
- **Left out:** the steps, ramps, hand rails, hedges, planters, benches and lamps.

## Downey Way Parking Structure (`downey-structure.js`)

Replaces the automatic facade of `usc/PSA`, a flat box with ribbon windows. The
old facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; six
  street photographs (`reference/building-photos/usc-PSA/`) and one taken for
  the Denney Research Center (`usc-DRB/5-from-E.jpg`). No aerial was found. The
  full spec is `reference/building-specs/usc-PSA.json`.
- **Measured:** the outline, 93.4 x 79.0 m on the campus grid, with its four
  corner notches; the roof deck (18.2 m); the ramps' low ends (15.4 and 15.7 m);
  the doors' places.
- **Read off the photographs:** six levels 3.03 m apart; smooth bands from 0.4 m
  below to 0.8 m above decks 1, 2, 4 and 5 (0.5 m); the ribbed band at deck 3; the
  ribbed fascia up to 20.0 m (0.7 m); columns every 5.53 m on the north face; the
  brick panels' edges on the short faces; the ground floor's bars and curbs; the
  vehicle entrance and its red sign (1 m); the green louvers at the west face's
  north end; the stairs, which stand against the wings' end walls.
- **Guesses, inside:** the 8 m deep open aisle, its beams and dark back wall; the
  vehicle recess's 5 m depth and its two shutters.
- **Guesses, faces:** the south face's columns, taken from the north face; the
  south brick panels, by symmetry; the east face's ground floor south of its
  open north bay, and the curb and two rails that close that bay; how far bands,
  columns, brick and ribs stand in front of each other; the ribs' spacing; the
  louvers' division; the wording DOWNEY WAY PARKING STRUCTURE, of which only the
  end can be read; every door's look; all colors.
- **Guesses, stairs:** the exact steps, posts and level numbers; the low gates at
  the roof; the iron gates' line at the notches' outer edges.
- **Guesses, roof:** the ramps' high ends, the low walls round them (0.9 m), the
  space under the deck at their low ends, the parking stripes.
- **Changed to fit:** four surveyed doors fall on a column and stand just beside
  it (moved 0.03 to 0.76 m). The end columns stand wholly inside the corners.
- **Left out:** LiDAR peaks of 25.9 m near the ramps and 22.8 m at the northeast,
  which no photograph explains; a possible vehicle entrance on the east face;
  dark panels in some south ground bays; one surveyed entrance point on the east
  face near the southeast stair; roof lights, parked cars and planting.
- **Brick:** `pardeeBrick`, by eye.
- **Walking:** only the north vehicle recess is open, 5 m deep in two lanes either
  side of a column and 2.63 m high. The notches are closed at their gates, and the
  decks and stairs cannot be reached.

## Smaller corrections (facade profiles)

These buildings keep the automatic facade; only their profile in
`src/facade-profiles.js` and their height changed.

- **Harris Residence Hall (`usc/HRH`)**: three brick floors with nine windows
  over a pale stone ground floor, a blank pale west end, 13.4 m high from the
  survey (`SURVEY_HEIGHTS`). Photos: `reference/building-photos/usc-HRH/`.
  *Estimated:* floor heights and all colors. *Unseen:* the rear, the east end
  and the low rear wing, which the survey puts at 3.4 m but the profile draws
  full height.
- **Dornsife Neuroscience Imaging Center (`usc/DNI`)**: plain brown-red brick
  8.9 m high (`public/data/heights.json`, from the survey); the east bay is
  pale stone below one dark window band. The cream band and grouped windows
  belong to the pavilion on piers in front of it, which is drawn with the
  Seeley G. Mudd Building. Photos: `reference/building-photos/usc-DNI/`.
  *Guess:* the band's left window. *Unseen:* the south wall.
- **College Academic Services Building (`usc/CAS`)**:
  wall by wall windows from three street photographs
  (`reference/building-photos/usc-CAS/`): wide upper windows over shop glass on
  Trousdale, a thin coping, tan-bronze frames. *Unseen:* the south side; no
  fourth street angle exists. *Known wrong:* the south stretch is really a low
  wing, drawn here at the full height with one false upper window.
- **Joint Educational Project House (`usc/JEP`)** and **Dosan Ahn Chang Ho
  Family House (`usc/AHN`)**:
  sash windows at the places and sizes the photographs show, dark or cream frames
  and quieter trim; the first house's top 5 m is a plain shingle-colored band
  standing in for its roof (`reference/building-photos/usc-JEP/`, `usc-AHN/`). *Known
  wrong:* a facade cannot draw their sloped shingle roofs, dormers or porches. A
  hand build waits for more photo angles; only two are clear.
- **Carson Television Center (`usc/CTV`)**: blank plaster walls with a thin cream
  edge and one short windowed stretch, instead of a full grid of windows
  (`reference/building-photos/usc-CTV/`). A hand build waits for a fourth photo
  angle.
- **Dick Wolf Drama Center (`usc/DAB`)**: plain red brick instead of striped
  stone; single tall arched windows in the nave, one big arch at the porch, and
  windows only on walls the photos show. Three photo directions.
  *Not drawn:* the roofs' different heights and the open arcade; the building
  is still one block.
- **David X. Marks Tennis Stadium (`usc/MTS`)**: walls raised to 5.2 m, the
  parapet's top, with a deeper concrete band. Three photo directions.
  *Not drawn:* the canopy, its masts and the small pavilions.
- **College House (`usc/CLH`)**: tan siding with cream trim, taller windows
  under the eave, and windows on the two narrow bays that had none. Two photo
  directions. *Not drawn:* the hipped roof and the porch.
- **John G. Brooks Memorial Pavilion and Dedeaux Field (`usc/BDF`)**: lowered
  to 3.7 m and drawn as a plain dark screen instead of brick with windows.
  *Provisional:* recent photos show a lane, vehicles and a fence where the
  ballpark's south arm is drawn, so the stands may be gone.
- **Uytengsu Aquatics Center (`usc/UAC`)**: lowered to 7.3 m; the row of false
  arches is gone, leaving six arched windows on the McClintock Avenue range.
  Three photo directions. *Not drawn:* the corner entrance with its open
  arches and lettering, and the taller parts.
- **Lyon Center (`usc/LRC`)**: 17.5 m high (survey) instead of 21.5; brick
  below a concrete band, with plain concrete above. Three photo directions.
  *Not drawn:* the columned overhang, the recessed entrance and the lower
  wings, which stand too tall. *Unseen:* the whole south side, a guess.
- **Facilities Trailer One (`usc/FTO`)**: plain tan walls with a thin dark roof
  edge and one row of small windows on the west side, instead of brick. One
  clear photo direction. *Unseen:* the east and south sides, left blank.
- **Zone Management Trailer (`usc/ZMT`)**: beige panels with a thin dark eave
  instead of brick, with windows on the south side only. One clear photo
  direction. *Not drawn:* the ramp and steps.
- **Jefferson Boulevard Structure (`usc/PSB`)**: open decks between concrete
  columns and bands, brown bars at the walk and brick stair corners instead of
  blank concrete; 11 m high. Three photo directions, all north and west.
  *Not drawn:* the pharmacy, the stairs and the vehicle entrance.
- **Temporary Research Facility (`usc/TRF`)**: tan grooved siding, dark brown
  toward Jefferson, instead of brick; 3.9 m high. Two photo directions. The
  1953 house that OpenStreetMap still places in one trailer is still drawn.

## Davidson Continuing Education Center (`davidson.js`)

Replaces the automatic facade of `usc/DCC`, one flat block 14.2 m high. The
`usc/DCC` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; the LiDAR roof heights; street
  photographs from the southeast, south, southwest, northwest and northeast
  (`reference/building-photos/usc-DCC/`). No aerial was found. The full spec is
  `reference/building-specs/usc-DCC.json`.
- **Measured:** the outline, squared up by about 0.1 m; the places of the slot
  windows, from the notches in USC's outline; the eleven doors' places; the
  height of the wing roofs (LiDAR, 9.1 to 11.6 m) and of the raised middle (13.1
  and 13.8 m).
- **Read off the photographs, about 0.5 m:** the roof's 1.5 m overhang; the three
  west arches (3.9 m wide, crown 7.9 m); the east arches (3.8 m wide, crown 7 m)
  and piers (0.9 m); the slots, 0.8 to 8.6 m up; the lettering's size and place.
- **Guesses:** the wing roofs as one plane falling 5 cm per meter toward the east
  (LiDAR shows several shallow planes); the 0.4 m roof edge; the white eave
  carried across the west arches; the raised middle over the west porch, where
  LiDAR has no reading, and its brick sides and white cap; the west porch's
  ceiling (8.4 m); the east arcade's five equal bays, from one arch and three
  piers; the narrow roof over those piers; the lights beside the east doors; the
  blank north bay; the dark panel in the slots; every door's look but the main
  west ones; the brick color, by eye.
- **Unseen sides:** the roof from above, the north face in detail, the court
  between the east piers and the east doors.
- **Walking:** the west porch, all eight arches, the east court and the ground
  under the eaves are open. All doors are shut.
- **The brick shaft** in the east court is a separate record (`way/406923985`)
  and is not touched. The court is left open to the sky round it.
- **Left out:** the entrance steps, planted banks, planters, plaques and roof
  equipment. The real building stands about 1.5 to 2.5 m above the street; here
  its floor is at ground level (y = 0).

## Physical Education Building (`physical-education.js`)

Replaces the automatic facade of `usc/PED`, which drew one flat-topped block 17.4 m
high with two rows of small arches. The `usc/PED` facade profile stays as an unused
fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the north, south, east-southeast, northeast and southwest
  (`reference/building-photos/usc-PED/`). No aerial was found. The full spec is
  `reference/building-specs/usc-PED.json`.
- **Measured:** the outline and the courtyard; the doors' places; the gyms' top
  (17.4 m), the centre's roof (11.5 m), the wing's ridge (about 15.6 m) and slope.
- **Read off the photographs, about 0.3 m:** the stone base (1.8 m), string course
  (2.6 m) and wide band (4.7 to 5.8 m); the gyms' tall arches (7.6 to 12.1 m, pairs
  6 m apart) and corbels (14.8 to 15.7 m); the centre's parapet (12.2 m), its
  right-hand arch and round windows; the northern half of the west front; the
  north portal.
- **Guesses:** the southern half of the west front and the south portal (mirrored);
  the arcade's middle and left arches (from symmetry), its depth (3 m), ceiling and
  back windows; the west portal's look and its blocks' height; the plain courtyard
  walls; five pairs of arches on each long front and the third arch on each east
  front; the lower windows' places and every window's width; the tile, the flat
  strips behind the wing's ends and the portals' small gable roofs; the outside
  stairs' flights, landings, rails and head doors; the balcony's depth and height;
  the low walls beside doors 913 and 914; the portals' brick patches; all door
  sizes; the brick's color.
- **Unseen:** the west and south portals, the southern half of the west front, the
  courtyard walls, the roof's top.
- **Changed to fit:** the stone bands stop at the centre, where the photograph shows
  plain brick; the courtyard's north edge moves 0.15 m to meet the north gym.
- **Doors:** entrances 838, 913 to 920 and 923 are drawn, shut. `src/interiors` uses
  all of them but 838: their walls and the ground outside must not move. They stand
  at ground level, though the real main-floor doors are up steps.
- **Walking:** the arcade, both round doorways as far as their doors, the west
  portal and the pockets at doors 913 and 914 are open. The outside stairs are for
  show, with a bar across each foot; one can walk under the high ends of the two
  on the east. The courtyard is closed off.
- **Left out:** the steps to the main-floor doors, the arch under the north balcony,
  the courtyard doors (921, 922, 2176), drainpipes, hedges, planters, ramps and the
  pierced low wall on the south.

## Seeley G. Mudd Building (`seeley-mudd.js`)

Replaces the automatic facade of `usc/SGM` and its 51 m OpenStreetMap part, and
draws the Neuroscience Pavilion, whose piers belong to the same USC footprint.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; the
  4th-floor plan (`reference/floor-plans/SGM/`); street photographs in
  `reference/building-photos/usc-SGM/` and `usc-DNI/`. No aerial. The full spec
  is `reference/building-specs/usc-SGM.json`.
- **Measured:** the plan of every block; the roofs (tower 46.0 m, core 51.3 m,
  north block 9.7 m, west bay 9.8 m, link 9.2 m, south blocks 7.8 and 7.5 m); the
  tower's corners, fins and east edge; the pavilion's twelve piers; the doors'
  places.
- **Read off the photographs:** seven window bands 3.95 m apart, heads at 16.0
  to 39.7 m (0.5 m either way); parapets (0.5 m); the north block's cross walls,
  up to 11.7 m (0.4 m); the north wall's low band (0.4 m); both glass fronts
  (0.6 m); the pavilion's heights (0.3 m); the lettering and plaque; 13 panes in
  each band (one either way).
- **Guesses, tower:** the spandrels' projection (1.0 m); the fins' foot
  (13.9 m); the thin slot in the white top; the core's brick; the soffit under
  the east strip (8.8 m).
- **Guesses, low blocks:** the cross walls' thickness (0.4 m), north ends and
  full depth, with flat gravel between them; the plain walls no photograph
  shows (the southeast block's east and north, the link's sides, the backs of
  both slots); recess heads of 3.0 m, except the west bay's; the bars in the
  glass fronts; every door's size and look.
- **Guesses, pavilion:** the south end, west face and roof.
- **Changed to fit:** two shallow door niches beside the west bay follow the
  footprint, so that their doors can be reached. The Imaging Center's east wall
  runs askew, up to 0.87 m behind the pavilion: a filler at its roof height
  closes the wedge, and one inner pier is carried back to the wall. Two doors
  are moved up to 0.2 m along their recess walls.
- **Next door:** the tower's east strip stands over the Dornsife Neuroscience
  Imaging Center (`usc/DNI`), whose 8.9 m roof hides the strip's foot.
- **Brick:** `lokerBrick` for Mudd, `marksBrick` for the pavilion, both by eye.
- **Left out:** the ramp and low walls at the west entrance; the steps and
  slatted fence in the north slot; the wall in front of the west bay; three
  round columns south of the Imaging Center, which suggest a cover nobody has
  photographed; any skylights.
- **Walking:** both slots, all five recesses, the space south of the Imaging
  Center, the ground under the tower's overhang (8.8 m) and under the pavilion
  (3.3 m) are open. The ground is flat and all doors are shut.
- **Trees and grass:** none in the slots, before the glass fronts or under the
  pavilion.

## Ginsburg Hall (`ginsburg.js`)

Replaces the automatic facade of `usc/GCS`, the Dr. Allen and Charlotte Ginsburg
Human-Centered Computation Hall.

- **Sources:** USC's footprint; LiDAR roof height; four street photographs
  (`reference/building-photos/usc-GCS/`, from the SSE, SSW, W and NW). Two more
  there show only the bare steel frame and trees. The full spec is
  `reference/building-specs/usc-GCS.json`.
- **Measured:** the outline, 62.05 x 26.98 m, with a 2.2 m deep notch on each long
  side; the roof (22.1 m). A 0.5 m nick in the west wall is left out.
- **Read off the photographs, about 0.4 m:** brick on the west end and the first
  24.8 m of the street side, with 1.35 x 2.4 m windows in four rows (heads at 8.6,
  12.6, 16.6 and 20.5 m) and one tall window under each column; the white band
  (4.9 to 5.4 m; readings run from 4.6 to 5.7 m); the glass wall set back 2.71 m;
  the open southeast corner with its sign wall, lettering and "1031"; the glass
  bay at the north end of the west face and the loading door under it.
- **Guesses:** the whole northeast side, which repeats the brick, windows and
  band; the east end's window width (1.0 m) and spacing; the fins' spacing (about
  1.5 m) and depth; the bronze lines' heights; the ground-floor glass along the
  street and in the notch; the west bay's panes; the brick panels' margins and
  every recess's depth; the eave's 0.9 m overhang; all colors, by eye.
- **Taken from the outline:** the upper glass follows the 3 m step at the east
  corner, though one photograph looks almost flush there; both notches are open
  from the ground to the sky, though the glass may bridge the street-side one.
- **Left out:** the porch's steps and rails (the ground is flat), the main door's
  place, any further run of the porch to the west, and the boxes on the roof,
  which the LiDAR and a photograph place differently.
- **Brick:** `ginsburgBrick`.
- **Walking:** the corner porch is open on two sides under a 4.9 m soffit, and
  both notches can be entered. The glass corner blocks only overhead. The
  storefront and the loading door are shut.

## Norris Cinema Theatre (`norris-cinema.js`)

Replaces the automatic facade of `usc/NCT`, Eileen L. Norris Cinema Theatre
(Kenneth and Eileen Norris Cinema Center).

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; four
  street photographs (`reference/building-photos/usc-NCT/`). The full spec is
  `reference/building-specs/usc-NCT.json`.
- **Measured:** the walls, the 1.35 m entrance recess, the places of all piers and
  of the four portico columns, their cross-shaped plans (1.2 m across, arms
  0.3 m), and the doors' places.
- **Read off the photographs:** the soffit (9.1 m) and the fascia's top (10.5 m;
  LiDAR gives 10.1 m at the edges and 10.8 m inside, OpenStreetMap's 12.3 m is too
  high); tall slots only in the middle three of seven bays on both long sides; the
  coffered soffit; the copper lantern boxes (3.2 to 4.4 m), one in each notch of a
  pier's or column's cross.
- **Guesses:** the roof's overhang (1.9 m, give or take 0.4); the ribs' and
  coffers' spacing, width and depth; the size and number of the fascia's squares;
  the slots' width (1.9 m); the entrance's width and bars, with one group of three
  leaves across its three surveyed points; every door's size and look; the flat
  gravel roof and its copper rim; all colors, by eye.
- **Unseen sides:** the campus-east end (blank panels and two narrow shut doors
  at USC's entrance points) and most of the south side's east half.
- **Adjusted:** the corner piers' flat part along the wall is 0.64 m long instead
  of about 0.7, to leave room for the door at entrance 147.
- **Left out:** the white planters, the equipment on the roof, a patch LiDAR puts
  at 7.1 m that may be a sunken part of the roof, the wall panels' fine speckle
  and the pictures inside the entrance's glass.
- **Walking:** the portico and the recess are open at ground level. The columns
  block; the piers' 0.44 m arms do not. The roof slab blocks only from 9.1 m up.
  All doors are shut.

## Mark Taper Hall of Humanities (`taper-hall.js`)

Replaces the automatic facade of `usc/THH`, one 20.1 m box with windows on every
wall. The `usc/THH` facade profile stays as an unused fallback. The inside is
`src/interiors/taper.js`.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; USC's
  floor plans (`reference/floor-plans/THH/`); street photographs from five
  directions (`reference/building-photos/usc-THH/`). The full spec is
  `reference/building-specs/usc-THH.json`.
- **Measured:** the three blocks' plans and roofs: main wing 15.4 m, office block
  11.8 m, lecture block 9.5 m; the four boxes on the main roof (18.5 to 19.4 m);
  the doors' places. The colonnade's columns come from the floor plans.
- **Read off the photographs, about 0.3 m (0.4 m on the office block):** four
  window rows in 6.06 m bays; the white ground floor (3.7 m); the pale courses on
  the south end and the lecture block; the office block's white bands (6.6 to 8.3
  and 10.1 to 11.8 m, 1.2 m deep); the colonnade's beams (4.1 to 5.2 m); the
  plaques. The brick is `marksBrick`; colors are by eye.
- **Guesses, main wing:** the end bays; the northwest corner's narrow windows; the
  blank walls above the two lower roofs; the corner pier's cap (16.1 m); how far
  the roof edge stands out; the low north wall, drawn as a closed block.
- **Guesses, office block:** the north end's three bays; the stair tower's height
  (11.8 m) and blank brick; the narrow windows beside it; which way the
  colonnade's L-shaped corners turn.
- **Guesses, lecture block:** the whole east front. Its courses are carried round
  from the north, its south 7.75 m is plain plaster, and the three open entrance
  pockets are 2.9 m high. Also the tall south window's height, and every door's look.
- **Estimate:** the white pergola in the east court (x 217.3 to 226, z -11.2 to
  10.6, beams 3.9 to 5.2 m), worked out from one photograph to about 0.7 m. Its
  inner column rows are made up, and it stops where the photograph does.
- **Unseen sides:** the lecture block's east front and lower north end, the
  office block's north end, the west door close up.
- **Adjusted to fit:** the main wing's first and last east windows are cut short
  to clear the office block's bands and the lecture block. The south end has two
  upper windows, set between its courses as photographed.
- **Doors:** all six stand where `src/interiors/taper.js` has them, shut. They and
  the ground outside them must not move.
- **Walking:** the colonnade, the ground under the overhangs, the entrance
  pockets, the north notch and the pergola are open. Bands and beams block only
  overhead.
- **Left out:** the basement stairs, the herringbone brickwork, benches, hedges,
  planters. The ground is flat.

## Royal Street Parking Structure (`royal-structure.js`)

Replaces the automatic facade of `usc/PSD`, a flat box 27 m high with ribbon
windows. The old facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; six
  street photographs (`reference/building-photos/usc-PSD/`) and two taken for
  neighbors (`usc-MRF/5-from-S.jpg`, `usc-SWC/2-from-S.jpg`). No aerial was
  found. The full spec is `reference/building-specs/usc-PSD.json`.
- **Measured:** the outline on the campus grid with its four corner notches
  (0.1-0.2 m); the columns' places, from small bumps in the footprint; the roof
  deck (17.7 m); the southwest tower's top (26.6 m), which had been taken for the
  whole building's height; the ramps' low ends (about 15.2 m high, 2 m in plan);
  the doors' places.
- **Read off the photographs:** six levels 2.95 m apart; smooth bands at decks 1,
  2, 4 and 5; the ribbed band at deck 3; the ribbed fascia up to 19.2 m (0.7 m);
  one long brick wall between two open bays on each short face; the south ground
  floor's glass and brick between E 237.9 and 265.3 (1 m); the bars over a pale
  base wall on the north and west; the vehicle entrance; the stairs.
- **Guesses, inside:** the open aisle (8 m deep, 5.4 m on the north, where a ramp
  comes close), its beams and dark back wall; the vehicle recess's 5 m depth and
  its shutter.
- **Guesses, faces:** the south ground floor's brick east of E 265.3 and dark
  glass west of 237.9; the east ground floor, taken from the north face; how far
  bands, columns, brick and ribs stand in front of each other; the ribs' spacing;
  every door's look but the glass one at E 259.0; all colors.
- **Guesses, stairs and roof:** the exact steps and posts; the low gates at the
  roof; the ramps' high ends, the low walls round them (0.9 m), the space under
  the deck at their low ends, the parking stripes. That the tower holds the lift
  is recall.
- **Changed to fit:** the short faces' end columns stand flush with the corners
  (moved up to 0.13 m). The ground is flat, though the real street drops toward
  the northwest and the base wall is taller there.
- **Left out:** the walled patio outside the south glass door, whose size is not
  measured; the tenant lettering on that door, which cannot be read reliably;
  anything joining the tower to the decks; roof lights, parked cars and planting.
- **Brick:** `pardeeBrick`, by eye.
- **Walking:** only the north vehicle recess is open, 5 m deep and 2.55 m high.
  The stairs are shut at their own outer edges, where the surveyed doors are, so
  the outer strip of each notch stays open ground. The way between the southwest
  stair and the tower is shut by a gate at each end, though one photograph shows
  people at an open gate there. The decks and stairs cannot be reached.

## Ray R. Irani Hall (`irani-hall.js`)

Replaces the automatic facade of `usc/RRI`.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; four
  street photographs (`reference/building-photos/usc-RRI/`). The full spec is
  `reference/building-specs/usc-RRI.json`.
- **Measured:** the plan; the main roof (18.3 m); the wings' eaves (18.4 m) and
  tile crests (20.8 m); the northwest corner's eave (18.8 m) and crest (21.3 m);
  the west tower (22.1 m); the dock wing (5.4 m); the limestone wing (9.5 m);
  the rooftop plant (21.8 m); the doors' places.
- **Read off the photographs, about 0.5 m:** four rows of windows 3.2 m apart
  with a limestone top story; stone lines every 2.3 m on the towers; the
  parapets of the east tower (21.8 m) and the brick block (21.4 m); the glass
  bay marked 1050 with its fins and canopy; the balcony fronts, from 1.3 m below
  each floor to 0.5 m above it; the two roll-up doors.
- **South wing:** photograph 4 shows it carrying on west over the low dock roof
  to about z -503 on the campus grid, so it has twelve bays like the north wing:
  eight down to the ground and four above the dock.
- **Tile roofs:** one slope along each street side, with hipped ends, because the
  photographs show no gables. The corner's east end is an upright brick
  triangle over the flat roof. Brick walls close the backs.
- **Guesses:** the north wing's west end (a copy of the south wing's); the
  northwest corner's north wall and ground floor; the plain wall behind the
  balconies and the fronts' curve; how far the brick block and the towers reach
  back over the roof; the brick lattice's pattern; three louvered slots; the
  backs of roofs and parapets; every door's size and look.
- **Left out:** the lettering and plaques beside the north doors (not legible);
  the red ladder and one more opening beside the west recess; entrances 834 and
  1340, which no photograph shows. The ground is flat and all doors are shut.
- **Brick:** `iraniBrick`.
- **Walking:** USC's footprint blocks, unchanged, with the north, south and west
  entrance recesses open. The balconies (3.3 m), the canopy (4.05 m) and the
  west recess (4.2 m) are overhead only.

## Montgomery Ross Fisher Building (`montgomery-ross-fisher.js`)

Replaces the automatic facade of `usc/MRF`, the Suzanne Dworak-Peck School of
Social Work.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; five
  street photographs (`reference/building-photos/usc-MRF/`) and two of the
  Social Work Center. The full spec is
  `reference/building-specs/usc-MRF.json`.
- **Measured:** the plan, squared to the campus grid within 0.2 m; the roof deck
  (10.7 m), raised middle roof (11.7 m) and penthouse (14.3 m); the doors'
  places. OpenStreetMap's 16.3 m fits none of these.
- **Read off the photographs:** the brick's top (11.0 m); the concrete boxes'
  faces, ends, underside (3.3 m) and top (12.0 m); ten window bays on the south
  and north, eight on the west and east; both window rows, the dark strips over
  them and the fins; the slot windows and their grey doors; the utility door;
  the columns; the sign, the shield and the planter.
- **Guesses:** the north slot windows and the southeast block's south face,
  copied from the southwest block without its sign; the look of the door in the
  south recess's west side (USC entrance 2106, in no photograph); the depth of
  the slots, columns and parapets; the pane counts on the ground floor; the
  raised roof's sides; the size of the flue and vent box; all colors, the
  brick's (`hancockBrick`) included.
- **Adjusted:** the planter touches the wall, closing a 5 cm slit. The ground
  floor stays on the footprint's line, where the interior's doors are, though on
  the south and east it looks about 1 m deeper in photographs.
- **Walking:** all four recesses are open under the boxes, and one can pass
  behind the two south columns. All doors are shut.
- **Left out:** the benches, the east planters, the number 669, the downpipes,
  and the south front's low terrace (the ground is flat). The deck on the north
  side belongs to the Social Work Center.

## Social Work Center (`social-work-center.js`)

Replaces the automatic facade of `usc/SWC`, one flat block 12.7 m high, and the
solid 5.4 m box of `way/406924019`, which is this building's west balcony and
covered a door. The `usc/SWC` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof planes; street
  photographs from four directions (`reference/building-photos/usc-SWC/`), with
  glimpses in those of `usc-KSH` and `usc-MRF`. No aerial was found. The full
  spec is `reference/building-specs/usc-SWC.json`.
- **Measured:** the outline; the doors' places; the wing's roof (7.9 m); the
  hall's roof, a ridge at 12.85 m falling to 9.75 m at the walls.
- **Read off the photographs, +/-0.4 m in height:** the wing's parapet (8.5 m) and
  the stair tower's top (10.9 m); two rows of windows in five recessed bays; the
  tower's glass slots; the bow's six tall windows over stone panels; the south
  doors, canopy, window and corner slots; the balcony (underside 3.2 m, floor
  4.3 m, rail 5.3 m) and its columns; the lettering.
- **Camera correction:** the photographs' heights read 0.8 to 1.1 m high against
  LiDAR in the north, south and west views, and that much was taken off; 0.4 m
  was taken off in the northeast view.
- **Guesses:** the hall's east face (two glass slots, where the footprint has
  shallow recesses) and its west face (blank but for a door); the wing's south
  windows, copied from the north ones; the bow's lower windows' sills and the
  height of its brick band; the roof's 0.35 m overhang and its edge round the
  bow; the looks of doors 295 and 592; the flat tops of the wing and tower; the
  depth of the ribbed brick; the balcony's south end, which stops just short of
  the building next door.
- **Simplified:** the bow is six flat pieces, one for each window; the canopy, a
  smooth curve in life, is three; the plaque by the doors is blank.
- **Doors:** 235, 592, 979 and 295 are drawn, shut. The surveyed point of 592 is
  2.3 m south of the wing, so its door is drawn on the south wall near the west
  corner. `src/interiors` uses 235, 592 and 979: the ground outside them must
  stay clear.
- **Walking:** open under the balcony and the south canopy. The balcony itself
  cannot be reached.
- **Left out:** the entrance court's lamps, low walls, hedges and paving; a
  possible pale box on the wing's roof; a small tile-roofed structure toward
  Jefferson Boulevard; the ribbed red block that shows over the wing from the
  northeast, which stands farther off, near Waite Phillips Hall.
- **Brick:** `lokerBrick`, by eye; the real one mixes red, salmon and brown.

## Booth Ferris Rehearsal Hall (`booth-ferris.js`)

Replaces the automatic facade of `usc/BMH`, two flat blocks 10.1 m high. The
`usc/BMH` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the south, southwest, northwest, east and west
  (`reference/building-photos/usc-BMH/`), one of the wing from
  `reference/building-photos/usc-RHM/`, and one aerial for the roof's shape. The
  full spec is `reference/building-specs/usc-BMH.json`.
- **Measured:** both outlines; the places of the fourteen doors; the hall's roof
  edge (LiDAR 8.5 m, drawn 8.55) and middle (8.9 m, drawn 8.95); the wing's roof
  (3.7 m).
- **Read off the photographs, about 0.3 m:** the hall's brick top (5.65 m), coping
  (6.0), open gap (to 7.1) and pier tips (9.8); the wing's parapet (4.8); the
  canopy (3.2 to 3.8 m); its first four posts, 6.2 m apart.
- **Guesses:** the wall in the roof gap set back 1.2 m; the fascia 0.3 m outside
  the brick; the piers' lean and widest point; the fifth post, from the others'
  spacing; the canopy round the wing's south and west arms, with two posts; the
  canopy covering the door alcoves; which wing corners are toothed; the size of
  every door and of the notice cases; the look of the wing's doors; the plinth
  (0.3 m, north and northwest faces only); the colors, by eye (the brick is
  Vivian Hall's).
- **Unseen sides:** the wing's court walls and doors close up, the court side of
  its south and west arms, its west end, most of the hall's northeast face and
  the west half of its northwest face.
- **Walking:** the covered walk, the court, its door alcoves and the way between
  the hall and the wing are open. All doors are shut. The canopy blocks only
  overhead.
- **Left out:** the five steps up to the northwest doors (the ground is flat here,
  so those doors stand at y = 0), utility door 2140, the lettering over the south
  door, the soffit lights, fences, bins, chairs and planting.

## Kaprielian Hall (`kaprielian.js`)

Replaces the automatic facade of `usc/KAP`, which was a flat 21.9 m block.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; the
  first-floor plan; street photographs from the southeast, west, northeast and
  north (`reference/building-photos/usc-KAP`). The full spec is
  `reference/building-specs/usc-KAP.json`.
- **Measured:** the outline, 79.9 x 37.45 m; the roof (15.9 m); the two roof
  boxes' heights (20.3 and 18.7 m); the porch and west piers and the canopies'
  outline (8.4 x 2.7 m), from the floor plan.
- **Read off the photographs, about 0.4 m:** the east corners' brick terraces at
  4.0, 7.9 and 11.9 m; the parapet (17.1 m) and its stone band from 15.2 m; the
  upright strips of windows and stone panels about 3.05 m apart; both corner
  portals (columns, bands, arch, stepped top up to 15.0 m) and the name on the
  southeast one; the canopies; the undersides of the porch (5.3 m) and of the
  west beam (6.15 m).
- **Guesses:** the south end and southwest corner, which repeat the north end;
  the wall above the east porch; the strips' places on the west side; the third
  terrace's exact corner (one reading); all depths of recesses, bands and caps;
  the panes; the wedge stones over the arches and the columns' blocks; the
  canopies' lattice and little roofs; the porch's glass width and blank side
  walls; the west beam's depth and the open space behind it; the roof boxes'
  shape and finish; every door's look; all colors.
- **Unseen sides:** the south end, the southwest and northwest corners, the wall
  above the porch, and the west side's ground floor (behind planting).
- **Changed to fit:** the window strips are 1.51 m wide, and their centers move
  by up to 5 cm so that they line up from tier to tier. The west exit door takes
  the place of one ground-floor window.
- **Left out:** a light well by the northwest corner (on the floor plan only),
  the higher ground on the west, planting, plaques, small ornaments on the stone
  band, and any name on the northeast portal, where a tree hides the band.
- **Brick:** `pardeeBrick`, the nearest existing match by eye.
- **Walking:** the porch, the west recess behind its two piers and the ground
  under both canopies are open; the porch roof, west beam and canopies block only
  from their undersides up. All doors are shut.

## Bing Theatre (`bing-theatre.js`)

Replaces the automatic facade of `usc/BIT`, a single 23.2 m block.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; five
  street photographs (`reference/building-photos/usc-BIT/`). The full spec is
  `reference/building-specs/usc-BIT.json`.
- **Measured:** the plan; the stage tower (22.5 m); the annexes (7.8 m south,
  7.5 m north); the lobby roof (5.2 m); the doors' places. The auditorium roof's
  slope comes from LiDAR, lowered to sit behind a level coping (11.8 m at the
  stage to 10.2 m at the front); no photograph shows it.
- **Read off the photographs:** windowless coursed brick on the auditorium; the
  cream coping (11.5-12.2 m) and band (5.6-6.25 m); the overhangs across both
  corner recesses and their hollow curve; the brick wall set back over the
  lobby; the blank plaster tower and annexes with faint joints; the south
  annex's flush door; the number 3500 on the west wall. Colors are by eye.
- **Ground level:** the real ground seems to rise about 1.5 m toward the front.
  Here it is flat, so the coping and band heights are good to about 0.7 m.
- **Guesses:** the lobby front except its north end (glass, bars, two pairs of
  doors, the south end panel); the look of every door but the south annex's; the
  joints' exact places; the parapets' 0.3 m thickness; the flat tops of the
  tower, annexes and lobby.
- **Adjusted:** the auditorium's north half mirrors the south, at most about
  5 cm off the footprint. Curves run through the footprint's corner points; the
  annex corners beside the tower are rounded by eye. The south annex's door
  stands where the photograph shows it, 0.9 m from its surveyed point.
- **Ignored:** a 5 m LiDAR pocket behind the south pier, because a photograph
  shows the pier at full height.
- **Unseen sides:** most of the lobby front, the foot of the tower's west wall,
  the north annex's door, both exit doors beside the annexes, the roofs.
- **Walking:** both corner recesses (soffit 5.6 m) and the gaps beside the
  annexes' round ends are open. All doors are shut.
- **Left out:** the front ramp, steps, handrails, curved brick planter, south
  planter and globe lamps (not measured); the tower's ladder cage; the plaque.

## John Williams Scoring Stage (`scoring-stage.js`)

Replaces the automatic facade of `usc/JWS`, a flat-topped brick block 7.5 m high.
The `usc/JWS` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from four directions (`reference/building-photos/usc-JWS/`, and
  some in `usc-TMC/`, `usc-CTV/` and `usc-RHM/`). The full spec is
  `reference/building-specs/usc-JWS.json`.
- **Measured:** the eight-sided plan; the hipped roof's slopes and ridge (7.45 m);
  the places of the two doors (entrances 154 and 155).
- **Read off the photographs:** blank brick up to a cream frieze (4.88 to 5.06 m);
  the grey fascia and tile edge (to 5.3 m); the cream base, 0.5 m high at the east
  end and 0.15 m at the west; the grey northwest door under a cream panel; the gold
  lettering on the west and southeast walls.
- **Guesses:** the eave's overhang (0.4 m); the doors' set-back (0.1 m), joint lines
  and cream lintel undersides; the base's sloping top on the two long sides; all
  colors, by eye from overcast or shaded photographs. The brick is `scoringBrick`.
- **Unseen sides:** the lower part of the south wall, beside the Music Complex
  (blank brick), and most of the southwest corner wall, whose door is the northwest
  one mirrored.
- **Left out:** the small dark lettering over the southwest door (unreadable), the
  north walk's rise of about 0.5 m, the planting beds, the cream planter and the
  lamps. The sunken court to the west belongs to the Music Complex.
- **Walking:** the whole footprint blocks and both doors are shut. The gap beside
  the Music Complex and the walk beside the television center stay open.

## Raubenheimer Music Faculty Memorial Building (`raubenheimer.js`)

Replaces the automatic facade of `usc/MUS`, which was one flat block 16.2 m high.
The `usc/MUS` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the northwest, east, west and southeast
  (`reference/building-photos/usc-MUS/`), and one of the porch from
  `reference/building-photos/usc-BMH/`. The full spec is
  `reference/building-specs/usc-MUS.json`.
- **Measured:** the outline, 42.7 x 21.2 m without the bays; the window slots'
  places on the two long sides, from notches in the footprint; the places of the
  nine doors; the roofs (LiDAR: tower 16.2 m, west wing 7.7, east wing 7.2).
- **Read off the photographs:** the parapets, about 0.6 m over the roofs; the
  stair bays' tops (17.0 m); the heads of the slots in the wings (6.9 and 7.4 m);
  the grey plinth (0.5 m, north side only); the porch's top (3.6 m; two photos
  give 3.5 and 3.7); the lettering on the north and south faces.
- **Uncertain:** where the tower meets the east wing. It is drawn at z -89.7
  (campus grid), with the slot from there to -88.5, because door 2146 is seen in
  that slot and its surveyed point is z -89.2. LiDAR puts the step near -88 and
  the photographs put the slot near -87, so it may be 1 to 2.5 m off.
- **Guesses:** the recesses in the tower's ends above the wing roofs (about 3 m
  deep, white, two slots each); the middle of the east and west faces, except for
  the doors and one slot; the panes in the slots (1.4 m of dark glass under 2.8 m
  of light glass on each 4.2 m floor); the entrance recess's canopy (2.9 to 3.2 m)
  and glazed double door; the porch's two windows; the size and look of every
  door; the colors, by eye (the brick is Grace Ford Salvatori Hall's).
- **Unseen sides:** most of the west face south of its door, the south entrance
  recess, the tower's end recesses, and the roof.
- **Walking:** the south entrance recess and the porch doorway are open. All doors
  are shut. The canopy and the porch's lintel block only overhead.
- **Left out:** the steps and rail at the west door and the rail by the east doors
  (the ground is flat here), the porch's unreadable lettering, a 1.2 m notch in
  the record's north side that the photographs show as plain brick, rooftop
  equipment, and planting.

## Virginia Ramo Hall of Music (`ramo-hall.js`)

Replaces the automatic facade of `usc/RHM`, one tan block 12.1 m high. The
`usc/RHM` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the north, east, southeast, southwest and northwest
  (`reference/building-photos/usc-RHM/`, with two more crops in `usc-JWS/`). The
  full spec is `reference/building-specs/usc-RHM.json`.
- **Measured:** the outline with every glass slot and its short returns; the
  places of doors 962, 145 and 2143; the roof deck and the glass tops (11.3 m);
  the tops of the panels, brick masses and fins (12.1 m).
- **Read off the photographs, about 0.3 m:** the west stair tower's top (13.6 m;
  OpenStreetMap says 14.6 m, LiDAR 12.1 m); the six bands of glass and the joints
  in the plaster (2.7, 4.4, 6.2, 7.9 and 9.7 m); the west landings with their
  chamfered corners and rails; the lettering, the plaque and the number 830.
- **Guesses:** every stair flight (side, number of steps, where it starts) and the
  floor landings; the east stair above its first landing, and that its well is open
  to the sky; the plaster inside both wells; the upstands' thickness (0.3 m) and
  backs; the tower's roof slab and the thickness of its east wall; all door sizes
  and looks; all colors.
- **Walking:** the ground is level. Both stair wells and the recess at door 962 can
  be entered, with a lane about 1.2 m wide beside the first flight in each well.
  The stairs cannot be climbed: the first flight blocks from the ground up, and the
  rest is overhead only. All doors are shut. The glass slots, 0.16 m deep, count as
  solid.
- **Left out:** doors on the upper landings, rails along the flights, rooftop
  equipment, and the bust, street sign, hedges and lamp on the north side.

## University Club at King Stoops Hall (`university-club.js`)

Replaces the automatic facade of `usc/KSH`, one flat block 7.3 m high. The
`usc/KSH` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the southwest and south (`reference/building-photos/usc-KSH/`);
  Look Around panoramas from the west and south; one low-resolution aerial. The
  full spec is `reference/building-specs/usc-KSH.json`.
- **Measured:** the plan, squared up; the doors' places; the hall's eave (8.2 m)
  and ridge (10.9 m); the cross wing's eave (9.1 m) and ridge (10.9 m).
- **Read off the photographs, about 0.3 to 0.7 m:** the porch's round arch (4.4 m
  wide, crown 6.3 m); the southwest wing's three paired windows and name board;
  the first two upper west pairs; the southeast block's windows; the glass link's
  front; the east wing's first three south pairs; the cross wing's tall arched
  east light; the side steps, planter and ramp.
- **Guesses:** the northwest wing's exact window places (mirrored); the other
  upper west pairs; the hall's south window's width (to 1 m); gables on the hall's
  ends; the low roofs' pitch; the floor's height (1.1 m) and the step counts; the
  brackets' size and spacing; the main door; every plain door's look and size; the
  link's panes; the last two south pairs of the east wing; the ramp's exact place;
  the brick's color, by eye.
- **Unseen sides:** every north side, the east end, the northeast notch and the gap
  north of the link. The hall's north window, the northeast block's windows and
  the east wing's north pairs repeat the south; the cross wing's arched pairs
  follow the hall's upper windows.
- **Walking:** the west steps, landing and porch floor (1.1 m) are open as far as
  the shut main door. The side steps, or the ramp and the walk beside the east
  wing, lead to a landing (1.1 m) at the shut side door. Anything that places
  someone at entrance 976 or 977 must use that height. The gap north of the link
  and the northeast notch are open. All doors are shut.
- **Adjusted:** the ramp's inner edge follows the planter's wall, and the side steps
  run from wall to planter, so no slot is left; a rail closes the walk's east end.
- **Left out:** the carving on the arch, the arches and angled corners inside the
  porch, a small window in the southwest wing's south end, the street number,
  hedges and downpipes. The real ground rises 0.4 to 0.9 m toward the building;
  here it is flat.

## The Music Complex (`music-complex.js`)

Replaces the automatic facade of `usc/TMC`, one flat block 12.4 m high. The
`usc/TMC` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from five directions (`reference/building-photos/usc-TMC/`), with
  glimpses in those of `usc-JWS` and `usc-RHM`. The full spec is
  `reference/building-specs/usc-TMC.json`.
- **Measured:** the plan; the high block's eave (8.2 m) and apex (11.2 m; the map's
  12.4 m does not fit the LiDAR); the flat middle (4.4 m), penthouse (8.6 m) and
  pavilion (3.4 to 5.6 m); the doors' places, including 3714 at the south end of
  the west gallery.
- **Read off the photographs:** the north gallery on timber posts about 6.2 m
  apart, turning the west corner; the cream band, ribbon windows and lettering
  over it; the glazed entrance; the footbridge; the four cream window boxes, the
  door and the balcony on the south; the outside stair at the west end; the
  pavilion's brick, cream bands and dark rail.
- **Guesses:** level 1 at street height (it looks about 0.8 m higher); the garden
  court's depth (3.2 m) and its outline, above all in the northwest; both garden
  stairs' width and foot; the garden wall's doors and windows; the planters; the
  arched tops of the two middle window boxes; the sills behind the gallery's
  parapet; the outside stair's run lengths, its solid base (it is open
  underneath in life) and the brick round its upper door; all colors, by eye.
  The brick is `marksBrick`.
- **Unseen sides:** the west wall south of the outside stair (plain brick), the
  wall behind the west gallery (plain but for its door), the link's south side
  (cream with one door), the flat roofs.
- **Left out:** lamps, benches, trees, handrails, the bolts on the timbers and
  the box on the penthouse roof.
- **Walking:** the galleries and the bridge are decks at street level, open
  underneath. Two stairs lead down to the garden court, which runs on under the
  bridge and the gallery. The outside stair climbs to a shut door on level 2.
  Every door is shut.

## Alice and Eleonore Schoenfeld Symphonic Hall (`schoenfeld-hall.js`)

Replaces the automatic facade of `usc/AES`, a flat-topped plaster block 11 m high.
The `usc/AES` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the northeast, northwest, south and west
  (`reference/building-photos/usc-AES/`, and two in `usc-CTV/`). The full spec is
  `reference/building-specs/usc-AES.json`.
- **Measured:** the plan; the hipped roof's slopes and ridge (10.95 m); the flat
  link to the television center (7.5 m); the places of the doors.
- **Read off the photographs:** blank plaster walls; the cream eave (7.75 to
  8.2 m); the first two joints in the north wall; the north terrace's wall (0.95 m)
  and dark rail (to 1.2 m); the steel deck (4.6 m), its rails, the spiral stair and
  the roof ladder; the cabinet, louver and lights; the lettering on three walls and
  the number 3450 A.
- **Changed to fit:** the terrace is 2.3 m deep. The photographs give 3.1 m, but
  that would cover part of the sidewalk as it is drawn.
- **Guesses:** the eave's overhang (0.35 m); the other three joints, at the same
  spacing; the terrace's gravel top; the link's parapet thickness and roof level;
  which way the stair turns; what the dark panel behind the ladder is; all colors,
  by eye.
- **Unseen sides:** the hall's south wall and the link's west wall, drawn blank with
  shut doors 3721, 157 and 594 from USC's data; the roofs from above; the inside of
  the terrace.
- **Left out:** the dumpsters and bins, the planter with its rail by the recess, the
  globe lamp, bike racks, hedges, the west court's step and the small slopes of the
  ground.
- **Walking:** the footprint, the terrace and the stair block, and all doors are
  shut. The recess under the deck, the east walk and the west court stay open. The
  deck cannot be reached: the stair is too tight for the player.

## Redstone Stages 1 and 2 (`redstone-stages.js`)

Replaces the shared Cinematic Arts style on `usc/SCE`, which gave it arches and
windows it does not have and eaves 1.6 m too high. `cinema.js` still draws the
courtyard and the gateways that meet this building's corners.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; five
  street photographs (`reference/building-photos/usc-SCE/`); the school's site
  plan. The full spec is `reference/building-specs/usc-SCE.json`.
- **Measured:** the plan, 35.0 x 19.0 m with a notched northwest corner; the ridge
  (15.5 m); the places of the four doors (entrances 281, 932, 2392, 2393).
- **Read off the photographs, about 0.3 to 0.5 m:** the red base (0.9 m); the stone
  courses (2.85, 5.2 and 9.05 m); the red frieze with pale diamonds; the eaves
  (tile edge 10.6 m, 1.3 m overhang) with rafters; the two sliding stage doors, their
  rails and stone canopies; the middle bays with a portal and a latticed window; the
  blank arches with the lower course lifted over them; the blank framed panels; the
  medallions, lanterns and downpipes; the number 905.
- **Guesses:** both stage doors and both middle arches shut; the widths of the
  latticed windows (3.0 m south, 2.6 m north); the size of the diamonds and of the
  east wall's stone blocks; the north wall's east half, mirrored from the west;
  all colors, by eye.
- **Simplified:** the real roof breaks at the notch, with a valley; here it runs on
  unbroken over a flat soffit. The canopies' carving is flat panels, the medallions
  are plain rings, and the downpipes go straight up into the soffit.
- **Left out:** hedges, the lane's potted palms, the stage doors' motors, and the
  downpipes at the outer corners.
- **Walking:** the whole footprint blocks and every door is shut. The lane to the
  north and the gap to SCX stay open.

## School of Cinematic Arts, Building D (`cinema-scx.js`)

Replaces the shared Cinematic Arts builder for `usc/SCX` only. That builder drew
one hipped block over the whole footprint; its `usc/SCX` entry in `cinema.js`
stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof planes; street
  photographs from the east, northwest, west and southeast
  (`reference/building-photos/usc-SCX/`). The full spec is
  `reference/building-specs/usc-SCX.json`.
- **Measured:** the outline, 36.5 x 19 m; the places of the ten doors; the main
  roof (11.0 m at the walls, 13.95 at a crest about 6 m in, a sunken flat middle
  at 11.0) and the tower's top (13.9 m).
- **Read off the photographs:** the one-storey yard wall (5.3 m) with three gated
  arches; the red base (0.95 m); the stone bands at 2.85 and 5.1 m; the red frieze
  with diamond joints (9.1 to 10.6 m, on the tower 10.8 to 12.2); the windows,
  blank panels, blind arches, roll-up doors, entrance bays, lanterns, downpipes
  and the number 915.
- **Uncertain:** the tower's depth (7.05 m, give or take 0.5); the middles of the
  yard's arches, which differ by up to 0.9 m between a photograph and USC's
  entrance points (drawn halfway).
- **Guesses:** the yard is open to the sky, paved and empty; the eaves reach out
  0.85 m, as on the neighbours; the walls and plain gravel floor of the well in
  the roof, and its notched northeast corner; the size of the frieze's diamonds;
  the depth of the recesses; the doors' details; the colors, by eye.
- **Unseen sides:** the inside of the yard, the well in the roof, and the lower
  part of the tower's faces toward the yard.
- **Left out:** the fence and gate leaves off the west end, bollards, carts,
  palms, planters, cameras and small notices.
- **Walking:** all doors and gates are shut and the yard cannot be entered. The
  lanes to the north and east and the street to the south stay clear.

## University Religious Center (`religious-center.js`)

Replaces the automatic facade of `usc/URC`, four cream blocks 9.3 m high. The
`usc/URC` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the south, southwest, northwest and east/southeast
  (`reference/building-photos/usc-URC/`), one of the south wing from
  `reference/building-photos/usc-KDC/` and one of the north face from
  `reference/building-photos/usc-MUS/`. The full spec is
  `reference/building-specs/usc-URC.json`.
- **Measured:** the four wings' outlines; the gallery posts' places; the places
  of the fifteen doors; the roofs (LiDAR 7.4 to 7.5 m, drawn 7.4; the old 9.3 m
  was OpenStreetMap's).
- **Read off the photographs, about 0.5 m:** the north face's paired window
  strips and their dark band (2.8 to 3.8 m); the east face's battens; the two
  louvered canopies on white posts and the cream walls closing half of each; the
  deck (3.05 to 3.4 m); the roof screens' tops (8.6 m); the sign's place.
- **Guesses:** all court-facing walls, drawn with the north face's windows and
  without any strip close to a door; the north wing's blank ends; the south
  wing's blank north end; the south half of the east face; the windows' sill
  (0.4 m); how far the deck runs, and the rail in the northwest gap; the stair's
  line and steps; the roof screens' plan; the slats' size and spacing; the look
  of every door but the two in the brick ends; the colors, by eye (the brick is
  Vivian Hall's).
- **Unseen sides:** the court walls, the north wing's two ends, the south half of
  the east wing's east face, the northwest gap, the south wing's north end and
  most of the roof.
- **Left out:** the low steps and ramps up from the street, the sign's smaller
  second line, hedges, planters and furniture.
- **Walking:** the court, the galleries, both south entries, both north gaps and
  the ground under the canopies are open. The stair is closed and cannot be
  climbed. All doors are shut. The deck, the gallery roof and the canopy beams
  block only overhead. The surveyed trees in the court and under the canopies
  stay, unless taller than the canopy over them.

## John McKay Center (`mckay-center.js`)

Replaces the automatic facade of `usc/JMC`, one flat block 13.9 m high. The
`usc/JMC` facade profile stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; street
  photographs from the northeast, north, northwest and southeast, with a distant
  one from the southwest (`reference/building-photos/usc-JMC/`). The full spec
  is `reference/building-specs/usc-JMC.json`.
- **Measured:** the plan, with its notches of 0.4 to 0.6 m filled; the doors'
  places; the wings' roofs (10.0 m) and the pitched roofs' top (15.8 m).
- **Read off the photographs, about 0.5 m:** the wings' brick and stone stripes,
  ledge (6.3 to 6.85 m) and cornice (10.8 m); the pairs of windows, 4.57 m apart;
  the entrance gable with its medallion, four-pane window, stone arch, lanterns
  and lettering; the fifteen steps up to the main floor (2.4 m) and the long
  ramp wall marked 940; the west end's two gables and arched balcony; the east
  gable's eight small windows and brick diamonds; the south gable's coping and
  medallion.
- **Guesses:** the south front below its gable, copied from the north one at
  ground level; the south court's walls and doors; the lower half of the east
  end; the windows on the wings' ends; the looks of all side doors; how far the
  ramp wall stands out (2.2 m) and how the ramp meets the landing; the
  handrail's exact place; the roof tiles; the stone under the west arch; all
  colors.
- **Compromises:** the main roof falls 0.37 m for each meter, though LiDAR reads
  0.42, so that its eaves (13.0 m) and ridge (15.4 m) both hold. The ground is
  flat here; in life it is higher in the south and west.
- **Walking:** the steps, ramp and landing can be walked up to the shut north
  doors; the handrail, walls and hedge block. The south court is open round and
  through the Trojan Sword's arch, which `monuments.js` draws. Every door is shut.
- **Left out:** McClintock Avenue's retaining wall, fence and brick stairs;
  rooftop equipment; the basement and utility doors.

## School of Cinematic Arts, Building C (`cinema-scc.js`)

Replaces the shared Cinematic Arts builder for `usc/SCC` only, which gave it
arches and windows it does not have and eaves 1.8 m too high. Its entry in
`cinema.js` stays as an unused fallback. The building holds two sound stages: the
20th Century Fox Soundstage (south half) and Stage 4 (north half).

- **Sources:** USC's footprint and entrance points; LiDAR roof heights; five
  street photographs (`reference/building-photos/usc-SCC/`) and four of the
  neighbours'; the school's site plan. The full spec is
  `reference/building-specs/usc-SCC.json`.
- **Measured:** the plan, 42.45 x 22.95 m, with the south wing and the entrance bay
  1.75 m forward on the east side; the ridge (16.1 m); the places of the doors at
  entrances 280, 789, 882 and 934.
- **Read off the photographs, about 0.3 to 0.5 m:** the red base (0.9 m); the stone
  courses (2.85, 5.2 and 9.05 m); the red frieze with pale diamonds; the eaves (tile
  edge 10.6 m) with rafters, and their jogs; two sliding stage doors with rails and
  stone canopies; three louvred windows behind a diamond lattice; the blank arches
  and lancets with a course rising over them; the coursed stone; the framed panels;
  the entrance bay with its arch and entablature; the medallions, lantern and
  downpipes; the number 935.
- **Guesses:** all doors shut; the west middle door's surround and panes, and its
  place (x 208.0, between a photograph and USC's entrance 278 at 206.54); the cream
  door at entrance 280, behind a gate; the south ends of the west rail and canopy;
  the second blank arch on the northeast wall; that wall left plain from x 214.3 to
  217; the lower course broken under the arches on the west and northeast walls; the
  entrance bay's base, frieze and sides; the Fox medallion's text (only "20TH CE" can
  be read); the eaves' 1.3 m overhang; the size of the diamonds and stone blocks; the
  depth of the recesses; all colors, by eye.
- **Simplified:** the roof's pitch is 0.46 (LiDAR 0.48 to 0.51), so that both the
  eave and the ridge hold. Carving is flat panels, bosses are plain rings, and the
  downpipes go straight up into the soffit; the one beside the entrance bay stands
  0.12 m north of its place to clear the entablature.
- **Left out:** hedges, palms, the fence and gate off the southeast corner, the fire
  bell, cameras and small notices.
- **Walking:** the footprint blocks and every door is shut. The entrance's arched
  recess (2.1 x 0.7 m) and the recess between the south wing and the entrance bay stay
  open, as do the lane to SCX and the walk to SCB.

## School of Cinematic Arts, Building B (`cinema-scb.js`)

Replaces the shared Cinematic Arts builder for `usc/SCB` only. That builder drew
one hipped block 19.2 m high over the whole footprint; its `usc/SCB` entry in
`cinema.js` stays as an unused fallback.

- **Sources:** USC's footprint and entrance points; LiDAR roof planes; five street
  photographs (`reference/building-photos/usc-SCB/`), one from a balcony to the
  west (`SCA images/images-5.jpg`) and the edges of two taken of its neighbors.
  The full spec is `reference/building-specs/usc-SCB.json`.
- **Measured:** the plan, about 50 x 23 m, with its arcade piers and porches; the
  places of the doors (entrances 531, 2375, 2374, 532, 32, 33, 935, 279); the
  roofs' slopes and levels (west wing's ridge 13.3 m, crest over the east block
  and north tower 17.2 m, south tower's peak 18.6 m).
- **Read off the photographs, about 0.3 m:** the two-storey west wing with arched
  windows; the south tower's portal, balcony, three-part opening and twin arches;
  the north tower's deep arched doorway and toothed corner stones; the
  three-storey east block over an arcade, with a column loggia on top; the blind
  arches, stone courses, red base, 1.2 m eaves with rafters, lanterns and
  downpipes.
- **Changed to fit:** the arcade's arch surrounds are 0.26 m wide and the west
  wing's 0.35 m, so that neighbors do not overlap; the well in the roof has a
  notched southeast corner, to stay inside the crest.
- **Guesses:** the west porch above its plan (arch, ceiling at 4.2 m, tiled roof
  to 5.9 m) and the window over it; the loggia's two eastern bays and its plain
  back wall; one small window in the arcade; the north tower's western blank
  square, behind a tree; plain backs in the tower's upper openings; the well's
  walls and gravel floor; the depth of every recess; the colors, by eye.
- **Simplified:** the arcade's groin vaults are a flat ceiling at 4.45 m; carved
  garlands and leaf panels are plain raised panels; the north door is at street
  level, though it really stands up about four steps with a ramp.
- **Unseen sides:** the west porch and the middle of the bay behind it, the back of
  the loggia, and the well in the roof.
- **Left out:** the street number, potted palms, benches, hedges, lamp posts,
  the gate toward SCA, and any equipment in the roof well.
- **Walking:** the arcade can be walked from end to end and on through the south
  tower's porch; the north door's recess and the west porch are open too. Every
  door is shut, and the loggia and balcony cannot be reached.

## School of Cinematic Arts, main building (`cinema-sca.js`)

Replaces the shared Cinematic Arts builder for `usc/SCA` only: the Steven
Spielberg Building (campus west) and the George Lucas Building (campus east).
`cinema.js` still draws the courtyard between them, its arcades, the south wing
over the passage, the entrance pavilion, the tower and the lane gateways. Its
`usc/SCA` entry stays as an unused fallback.

**The Watt Way (campus-east) front is a mirrored guess.** No photograph shows it.
USC's outline proves the porch, its three doors and the two projecting bays;
everything else there is copied from the west front, without its two side doors.

- **Sources:** USC's footprint, column outlines and entrance points; LiDAR roof
  planes; street photographs (`reference/building-photos/usc-SCA/`, and some in
  `usc-SCE/`, `usc-SCX/` and `usc-SCC/`); three supplied photographs of the court
  and the roofs. The full spec is `reference/building-specs/usc-SCA.json`.
- **Measured:** the plan; the porches' piers; the doors' places; the roofs (20.4 m
  at the walls, 30 degrees, 24.2 m at the top) and the west block's sunken well.
- **Read off the photographs, about 0.3 to 1 m:** the red base (0.9 m); the stone
  courses (2.85, 5.1 and 7.6 m), the lowest lifting over the arches; the red
  frieze with pale diamonds (16.55 to 19.8 m); the eaves with rafters (1.3 m
  overhang); the west porch with three arches; the 34th Street gallery with red
  columns and shells; the set-back court walls with a terrace (7.7 m), a
  balustrade and a pergola; the openings of the west front, the west lane wall
  and the court faces.
- **Other guesses:** the east lane wall, east gallery, east arm and east roof well,
  mirrored from the west; the west front's north bay, mirrored from its south bay;
  the windows at 12.9 m on 34th Street; the chimney's place and height; the shapes
  of the court doors; the depth of every recess; the size of the frieze's diamonds;
  all colors, by eye.
- **Simplified:** both lane walls stand on one line; the roof wells are about 1 m
  narrower than LiDAR's, so that their rims are level; flat panels stand for the
  porches' carved scrolls.
- **Left out:** the inscription over the passage, fences, hedges, palms, lamp posts
  and rooftop equipment.
- **Walking:** both street porches are open through their three arches. Low plinths
  close their side bays and ends. Every door and grille is shut, and the terraces
  cannot be reached. The arcades, the passage and the lanes stay open.

## School of Cinematic Arts, Building I (`interactive-media.js`)

Replaces the shared Cinematic Arts builder for `usc/SCI` only. That builder drew
one hipped block with its eaves at 17.2 m; its `usc/SCI` entry in `cinema.js` stays
as an unused fallback.

- **Sources:** USC's footprint, pier outlines and entrance points; LiDAR roof
  planes; five street photographs (`reference/building-photos/usc-SCI/`) and one
  from the SCB set; the school's site map. The full spec is
  `reference/building-specs/usc-SCI.json`.
- **Measured:** the outline, 71 x 26 m; the porch and arcade piers; the places of
  the doors; the roofs at the wall line: north wing 10.0 m, crossing tower 17.1
  (ridge 20.3), middle wing 15.4 (crests 17.9 with a sunken flat well between),
  south block 16.15 (flat top 18.6).
- **Read off the photographs, about 0.3 m:** the triple-arched porches on both sides
  of the tower, the lettering USC SCHOOL OF CINEMATIC ARTS, the loggia, the arcade
  with its terrace and pergola, the blind arches and pilasters on the west, the
  windows, bands and eaves, the north porch, the walled south yard with two gated
  arches, and the number 3470.
- **Photographs over the spec:** the arcade front has no entablature, and the west
  pilasters end in caps where the arches spring.
- **Guesses:** the corner tower's height (17.8 m at its walls, 19.5 at the peak) and
  its upper windows; the shoulder's roof beside it; the ground floor of the south
  block's east wall; the open arcade bay at x 210.7; the west window at x 249.3; the
  north porch's door; the yard open to the sky, paved and empty, its front at
  x 185.5; the eaves' overhang (1.3 m); gravel in the roof wells; the depth of every
  recess; all colors, by eye.
- **Unseen sides:** most of the south block's east wall, the corner tower above its
  porch, the inside of the yard, the back walls of the north and corner porches, and
  the south half of the arcade.
- **Simplified or left out:** the ground is level, so the four steps, cheek walls,
  handrails and ramp at the west and north porches are missing; carving is plain
  raised plates; the yard wall's curved lift over one arch, the Muybridge statue and
  its planter, fences, hedges, benches, lamps and palms are not drawn.
- **Walking:** the west, east, corner and north porches and the arcade are open at
  street level. Four arcade bays are closed by a low wall, 0.85 m high. All doors
  and the yard's gates are shut, and the terrace cannot be reached.

## Sculptures east of Iovine and Young Hall (`garden-sculptures.js`)

Four pieces on the lawn (`landmark/iovine-young-sculptures`): a steel cone
standing on its point (3.6 m across, 1.3 m high), a mirror-steel ball
(1.7 m), a tall dark leaning stone (3.2 m) and a grey boulder (0.85 m).

- **Sources:** Look Around stop 318 for positions, widths and heights (about
  half a meter); stop 104 agrees on the tall stone to about a meter.
- **Guessed:** the depth of the stone and the boulder. The ball is plain
  pale steel, without reflections.
- **Collision:** each piece blocks; the cone blocks out to its rim.

## Statue models

**Source.** `source-assets/usc-models.glb` (21 MB, git-ignored, never
edited). It was supplied with no author, source, or license information, so
none is claimed here. Its header says it was written by three.js's exporter
and that its coordinates are this app's own (meters, origin at Tommy Trojan).
It is one combined scene, not a single statue:

- **Statues:** 30 figures, each with a pedestal and a position.
- **Monuments:** 10 (Alumni Memorial Pylon, Trojan Column, Gordon Clock, ...).
- **Added towers:** 5. **Site details:** fountains, benches, fences, lamp
  posts, plaque stones, street lights (labelled "positions invented").
- **Tree shapes:** a second scene of 51 shapes.
- 145 meshes, 44 surfaces, 5 small textures.

The figures are smooth, simplified shapes (limbs and bodies like modeling
clay), not scans. The file itself labels each one: "shape checked against a
photo" (11), "from a written description" (9), or "position surveyed; the
look is a stand-in" (10).

**What was used.** Every figure was rendered from front, side, and back
(`reference/screenshots/phase8f/statues-source-*.jpg`) and judged by its
shape, not its name:

| Figure | Recognizable as the named statue? | Used |
|---|---|---|
| Tommy Trojan | Yes: crested helmet, round shield on the left arm, sword in the right hand, stepped bronze base (matches USC's description) | Yes |
| Hecuba | Yes: tall robed woman, one arm outstretched | Yes |
| Neil Armstrong | Yes: suited figure with a backpack holding a helmet at the chest | Yes |
| Traveler | Yes: a horse with no rider, white (USC: bronze with a white patina) | Yes |
| George Tirebiter | Partly: a seated dog. The real one's pose was not confirmed | Yes |
| Douglas Fairbanks | Yes: raised arm with a script, fencing foil at the side (sculptor's description; supplied photos) | Yes |
| The other 24 | Stand-ins, abstract works, or figures I could not check against a photograph | **No**: left in the source file, unplaced |

The monuments, towers, site details, and tree shapes in the file are also
unused; the app already has its own.

**What `npm run statues` does** (`scripts/build-statues.mjs`, no extra
tools): takes each figure without its pedestal, undoes the turn the
source gave it (so every file's front is +z), stands it at the origin, joins duplicated corner points,
removes loose pieces not attached to the body (found: 8 triangles each in
Hecuba and Armstrong, none elsewhere), recomputes smooth shading, and
writes `public/models/<name>.glb` with one plain surface.

**What was and was not corrected.**

- *Shape:* only the loose pieces above. Pose and proportions are exactly
  the source's. No sculpting tool was available, so the simplified faces and
  anatomy remain.
- *Scale:* Tommy Trojan 2.75 m (8 ft figure plus its bronze base), Hecuba
  3.66 m (12 ft), Armstrong 2.44 m (8 ft), Traveler 2.9 m (USC Museums:
  114 in; the source was 2.17 m). Tirebiter and Fairbanks keep the source's
  size (0.68 m, 2.54 m to the raised hand; the sculptor gives 84 in for
  Fairbanks).
- *Surface:* dark bronze for all but Hecuba (green-grey, as in the photos)
  and Traveler (white).
- *Bases:* the file's pedestals are not used. Tommy Trojan, Hecuba, and
  Armstrong stand on the bases already built; Traveler and Tirebiter get
  plain stone plinths at the source's heights (their real bases were not
  seen); Fairbanks stands on the fountain's pedestal.
- *Positions:* Tommy Trojan, Hecuba, Armstrong keep their earlier researched
  spots (the source agrees within 3 m). Traveler, Tirebiter, and Fairbanks
  use the source's positions; Fairbanks matches USC's fountain outline, and
  he faces the courtyard's north pavilion, as the photographs show.
- The earlier on-screen credit for a Sketchfab Tommy Trojan model was
  removed: that model is not the one in use.

Sources for the facts above: Wikipedia (Tommy Trojan, Hecuba, Neil
Armstrong statue, George Tirebiter), USC Libraries "Trojan iconography"
guide, USC News, ronpekar.com, jayhallcarpenter.com. Read as text; no
photograph on those pages could be viewed.

## Reference photos

Every photo listed was opened and looked at. "Reference-only" means it must
not be redistributed.


### Wallis Annenberg Hall (ANN) reference images

All used as references only; none is bundled.

| Image | Source and license | What it establishes |
|---|---|---|
| `Wallis_Annenberg_Hall.jpeg` | Wikimedia Commons, https://commons.wikimedia.org/wiki/File:Wallis_Annenberg_Hall.jpeg, by Linzl, CC BY-SA 4.0 (7 Dec 2015) | The plaza corner: the limestone entrance bay with two tall pointed arches and the lettering, the stone tower bay on the corner, five floors of brick with limestone trim, pointed ground-floor and top-floor windows, grouped windows between, gabled parapet peaks, the building's name and number (3630) |

Also read: USC Today, "USC Annenberg unveils Wallis Annenberg Hall" (https://today.usc.edu/usc-annenberg-unveils-wallis-annenberg-hall/): five floors, 88,000 sq ft, a Collegiate Gothic exterior, beside the bookstore; its photographs are interiors and events (USC Photo, all rights reserved) and were not used.

### Annenberg School for Communication (ASC) reference images

| Image | Source and license | What it establishes |
|---|---|---|
| `USC_Annenberg_School_01.jpg` | Wikimedia Commons, https://commons.wikimedia.org/wiki/File:USC_Annenberg_School_01.jpg, by Joe Mabel, CC BY-SA 3.0 / GFDL (24 Feb 2011) | The main entrance: the white cantilevered box with the school's name, the ribbed white underside, the glazed entrance wall and doors beneath, dark strip windows above with white bands and fins, the planted balcony |
| `USC_Annenberg_School.jpg` | Wikimedia Commons, https://commons.wikimedia.org/wiki/File:USC_Annenberg_School.jpg, by Mchung94, CC BY-SA 4.0 (20 Jun 2025) | The same entrance from the forecourt: the coffered soffit of the box, the proportions of the bands, the brick-paved forecourt, the banner |

Also read: USC Annenberg's history page (https://annenberg.usc.edu/node/64311): A. Quincy Jones, east wing 1976, west wing 1980. A Commons photograph titled "Steven Spielberg Building, USC Annenberg" was found to show the School of Cinematic Arts, not this building, and was not used.

### Michelson Hall (MCB) reference images

Photographs on the architects' project page, HOK, "USC Michelson Hall"
(https://www.hok.com/projects/view/university-of-southern-california-michelson-hall/).
No license is stated; they are the firm's own and are used as references
only, not copied into the project.

| Image | What it establishes |
|---|---|
| `USC-Michelson-Center-Exterior-Arches-Students-Walking` | The entrance screen: three tall pointed brick arches with limestone bands and frames, MICHELSON HALL lettered in the stone above, pointed glazed windows and the glass door behind, the stone base and steps |
| `USC-Michelson-Center-Exterior-Angle` | The whole block from a street corner: four floors, stone base course, tall rectangular windows in stone surrounds, the stone band under the top floor, the row of small round-arched windows, the corbel course and dark overhanging eave, the entrance arches at the end of the long side |
| `USC-Michelson-Center-Exterior-Exterior-Palm-Trees` | The long side: two-story pointed windows at the entrance bay, the window rhythm, the palms and bicycle racks along it |
| `USC-Michelson-Center-Exterior-Arches-1270` | Inside an arch: the brick vault, limestone columns and trefoil tracery (not modeled) |

Also read: USC Today, "USC's Michelson Hall, a hub for biotech research" (https://today.usc.edu/?p=34193): 190,000 sq ft, more than 250,000 handset bricks, Collegiate Gothic, opened November 2017. Wikimedia Commons has no photograph of the building.

### Doheny Memorial Library (DML) reference images

All files viewed. "reference-only" = do not redistribute; never deployed.

| local file | source page URL | creator | license | status | establishes | uncertainties |
|---|---|---|---|---|---|---|
| w1.jpg | https://commons.wikimedia.org/wiki/File:Edward_L._Doheny_Jr._Memorial_Library,_University_of_Southern_California,_Los_Angeles,_California_(62699).jpg | Tichnor Brothers (publisher), c.1935-45 | Public domain | redistributable (PD) | overall massing, wings, stack block | colourised linen postcard illustration, NOT a photograph; colours unreliable |
| w2.jpg | https://commons.wikimedia.org/wiki/File:Doheny_Memorial_Library_of_USC.jpg | EEJCC, 2023 | CC BY-SA 4.0 | redistributable (CC BY-SA 4.0) | straight-on west front, full width incl. both wings | trees hide wing fronts |
| w3.jpg | https://commons.wikimedia.org/wiki/File:Doheny.jpg | Padsquad19, 2007 | CC BY-SA 3.0 | redistributable (CC BY-SA 3.0) | front from Alumni Park axis, south wing return | left half hidden by tree |
| w4.jpg | https://commons.wikimedia.org/wiki/File:Doheny_Library.jpg | Padsquad19, 2007 | CC BY-SA 3.0 | redistributable (CC BY-SA 3.0) | entrance pavilion close-up, steps, statues, 3rd-floor windows, tile frieze | - |
| w5.jpg | https://commons.wikimedia.org/wiki/File:052607-014-DohenyLibrary-USC.jpg | Bobak Ha'Eri, 2007 | CC BY 3.0 | redistributable (CC BY 3.0) | front + south wing from fountain | - |
| w6.jpg | https://commons.wikimedia.org/wiki/File:Dohenylibrary2007.jpg | Bestweekevr, 2007 | CC BY 2.5 | redistributable (CC BY 2.5) | front, small (500 px) | low resolution |
| w7.jpg | https://commons.wikimedia.org/wiki/File:Doheny_south_door_1.jpg | Seauton, 2017 | CC BY 4.0 | redistributable (CC BY 4.0) | south side door: twin arched limestone portals, brick-striped limestone base | detail only |
| w8.jpg | https://commons.wikimedia.org/wiki/File:Doheny_east_door_1.jpg | Seauton, 2017 | CC BY 4.0 | redistributable (CC BY 4.0) | east (rear) door relief + arch, red brick above | detail only; no overall rear view found |
| w9.jpg | https://commons.wikimedia.org/wiki/File:Usc_doheny_main_entrance_education_1.jpg | Seauton, 2017 | CC BY 4.0 | redistributable (CC BY 4.0) | entrance tympanum roundel + mosaics | detail only |
| w10.jpg | https://commons.wikimedia.org/wiki/File:USC_Alumni_Park_-_panoramio.jpg | Bohao Zhao (Panoramio), 2014? | CC BY 3.0 | redistributable (CC BY 3.0) | best straight-on forecourt view: bays, terrace wall, stairs | exact date not checked |
| entrance-02.jpg | https://www.flickr.com/photos/8896423@N04/7553319396 | Kansas Sebastian | CC BY-NC-ND 2.0 | reference-only | sharp colour close-up of centre block: brick/limestone colours, louvred stack openings | - |
| historic-front-1932.jpg | https://waterandpower.org/Museum2/Doheny_Memorial_Library.html | unknown; page credits LA Public Library collection | unknown | reference-only | tree-free front elevation, whole massing 1932 | rights unverified |
| historic-front-elevated-1938.jpg | https://waterandpower.org/Museum2/Doheny_Memorial_Library.html | unknown (archive photo) | unknown | reference-only | elevated front view from Bovard, setbacks of stack block, wing roofs flat | rights unverified |
| historic-courtyard-1932.jpg | https://waterandpower.org/Museum2/Doheny_Memorial_Library.html | unknown (archive photo) | unknown | reference-only | courtyard arcade (brick piers/stone columns) | which courtyard side uncertain |
| aerial-01.jpg | https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer | USGS / USDA NAIP (The National Map) | Public domain (US Gov) | redistributable (PD) | roof plan: all flat cream roofs, wings, SE courtyard, rear garden; north is up, ~0.115 m/px (upsampled from ~0.3 m) | low resolution |

### Bovard Administration Building (ADM) reference images

All files viewed.

| local file | source page URL | creator | license | status | establishes | uncertainties |
|---|---|---|---|---|---|---|
| w1.jpg | https://commons.wikimedia.org/wiki/File:052607-016-BovardHall-USC.jpg | Bobak Ha'Eri, 2007 | CC BY 3.0 | redistributable (CC BY 3.0) | tower east face straight-on, stages, roof cap | lower block hidden by trees |
| w2.jpg | https://commons.wikimedia.org/wiki/File:Bovard_Auditorium_at_dusk,_University_of_Southern_California.jpg | EEJCC, 2021 | CC BY-SA 4.0 | redistributable (CC BY-SA 4.0) | straight-on east front on park axis; tower proportion (H:W ~2.6) | dusk light |
| w3.jpg | https://commons.wikimedia.org/wiki/File:Bovard_Auditorium_side_view.jpg | EEJCC, 2022 | CC0 | redistributable (CC0) | from SE: south end pavilion (3 storeys), tower beyond, Tommy Trojan | - |
| w4.jpg | https://commons.wikimedia.org/wiki/File:Bovard_Hall_across_the_Quad.jpg | Padsquad19, 2007 | CC BY-SA 3.0 | redistributable (CC BY-SA 3.0) | distant view: tower vs main block height | - |
| w5.jpg | https://commons.wikimedia.org/wiki/File:Bovard.jpg | Padsquad19, 2007 | CC BY-SA 3.0 | redistributable (CC BY-SA 3.0) | tower from fountain | redundant with w1 |
| w6.jpg | https://commons.wikimedia.org/wiki/File:USC_Bovard_Auditorium_at_sunset.jpg | EEJCC, 2021 | CC0 | redistributable (CC0) | wing top-floor arcade, tile hipped roof, tower top + statues | which wing (N or S) not determined |
| w7.jpg | https://commons.wikimedia.org/wiki/File:USC_Bovard_Auditorium.jpg | uploader not recorded in metadata (same image as Flickr user greatdegree, https://www.flickr.com/photos/49431238@N07/4607574636) | CC BY-SA 3.0 (Commons) / CC BY-SA 2.0 (Flickr) | redistributable (CC BY-SA) | from NE: tower E+N faces, north link (5 ground arches, top arcade) | author attribution uncertain |
| w8.jpg | https://commons.wikimedia.org/wiki/File:Usc_bovard_tower_sculptures_1.jpg | Seauton, 2024 | CC BY 4.0 | redistributable (CC BY 4.0) | tower top close-up: statues, belfry arcade, corbel table, seal | - |
| w9.jpg | https://commons.wikimedia.org/wiki/File:USC-Bovard-1921.jpg | unknown, c.1921 | Public domain | redistributable (PD) | whole east front composition without trees | 513 px only |
| front-01.jpg | https://www.flickr.com/photos/75683070@N00/21596175621 | Ken Lund, 2015 | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | sharp straight-on tower front, all stages, portal, plaque | tents in foreground |
| tower-oblique-01.jpg | https://www.flickr.com/photos/86454451@N00/2980407358 | zaldoe | CC BY-NC-SA 2.0 | reference-only (NC) | tower + adjoining link wall detail from below | black and white |
| aerial-01.jpg | https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer | USGS / USDA NAIP | Public domain (US Gov) | redistributable (PD) | roof plan: tile-roofed front bar + N and S wings, flat grey auditorium roof behind tower; north up, ~0.115 m/px upsampled | low resolution |

### Ronald Tutor Campus Center (TCC) reference images

All files viewed.

| local file | source page URL | creator | license | status | establishes | uncertainties |
|---|---|---|---|---|---|---|
| w1.jpg | https://commons.wikimedia.org/wiki/File:Ronald_Tutor_Campus_Center_University_of_Southern_California_2019.jpg | Steven Lek, 2019 | CC BY-SA 4.0 | redistributable (CC BY-SA 4.0) | west/rear (street) side, glazed bridge + arched passage to plaza, curved drum wall | exact viewpoint street not confirmed |
| w2.jpg | https://commons.wikimedia.org/wiki/File:Obama_9_(5122293405).jpg | Neon Tommy, 2010 | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | plaza looking south: Sample Hall 3-arch front, west wing arcade, stair + fountain | crowd in foreground |
| w3.jpg | https://commons.wikimedia.org/wiki/File:Usc_sample_hall_campus_center_1.jpg | Seauton, 2024 | CC BY-SA 4.0 | redistributable (CC BY-SA 4.0) | Sample Hall / Epstein Alumni Center arched entrance (non-plaza side) | which facade (S or E) not confirmed |
| plaza-south-01.jpg | https://www.tutorperini.com/projects/education/usc-ronald-tutor-campus-center | Tutor Perini (contractor site) | copyright | reference-only | clean view of Sample Hall front, lantern, west wing, stair | - |
| plaza-pano-01.jpg | https://www.tutorperini.com/projects/education/usc-ronald-tutor-campus-center | Joel Zink for Tutor Perini | copyright | reference-only | wide plaza panorama looking south | wide-angle distortion |
| plaza-north-01.jpg | https://www.acmartin.com/portfolio/ronald-tutor-campus-center-usc | AC Martin (architect) | copyright | reference-only | plaza looking north: west wing left, Student Union right, Bovard beyond | - |
| fountain-01.jpg | https://www.acmartin.com/portfolio/ronald-tutor-campus-center-usc | AC Martin | copyright | reference-only | fountain under the grand stair: limestone wall, mosaic niche, jets | - |
| tower-ne-01.jpg | https://www.flickr.com/photos/75683070@N00/21561175026 | Ken Lund, 2015 | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | north tower pavilion from NE, hipped tile roof, wing behind, sign wall | - |
| tower-north-01.jpg | https://www.flickr.com/photos/75683070@N00/21561172566 | Ken Lund, 2015 | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | north tower pavilion from the north | - |
| wing-east-elevation-01.jpg | https://www.flickr.com/photos/75683070@N00/21596247261 | Ken Lund, 2015 | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | west wing plaza elevation level by level | - |
| stair-01.jpg | https://www.flickr.com/photos/63942498@N04/8763338052 | afrikantraveler, 2013 | CC BY 2.0 | redistributable (CC BY 2.0) | grand stair, railing, brick blend, tower above | saturated colours |
| aerial-01.jpg | https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer | USGS / USDA NAIP | Public domain (US Gov) | redistributable (PD) | roof plan: bar, tower roof, rotunda cone, plaza; north up, ~0.115 m/px upsampled | low resolution |
| aerial-02-campus-context.jpg | same | USGS / USDA NAIP | Public domain (US Gov) | redistributable (PD) | all three buildings in context; north up | low resolution |

### Heritage Hall (HER) reference images

All files are reference-only unless marked redistributable. Never deploy.

| local file | source page | creator | license | status | establishes | uncertainties |
|---|---|---|---|---|---|---|
| front-entrance-night-01.jpg | https://usctrojans.com/facilities/heritage-hall/13 | USC Athletics | (c) USC | reference-only | Main entrance: round-arched colonnade of slender pale piers, 2-storey frameless glass wall behind centre 5 arches, "3501" on fascia, brick behind outer arches | night shot, colours unreliable |
| front-arches-2012-02.jpg | https://commons.wikimedia.org/wiki/File:Calisthenics_outside_Athletics_Hall_-_Campus_of_University_of_Southern_California_-_Los_Angeles,_CA_-_USA_(6787832760).jpg | Adam Jones | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | Daylight colour/texture of piers and arches (off-white rough concrete), "3501", scale vs people | Feb 2012, before the 2013-14 renovation (banners, dark glazing no longer current) |
| courtyard-colonnade-day-03.jpg | https://www.bjsce.com/usc-heritage-hall | BJSCE / project photographer (uncredited) | (c) | reference-only | Daylight oblique: flat cream roof slab with thick rounded edge overhanging, colonnade, salmon brick walls, glazing behind arches, lounge courtyard with shallow pool | which side of building not established (believed the main-entrance plaza) |
| lettering-corner-04.jpg | https://www.waymarking.com/waymarks/WMTWVY_Heritage_Hall_1969_2014_Los_Angeles_CA | bluesnote (Waymarking) | (c) | reference-only | "HERITAGE HALL" metal letters on a brick wall under the roof overhang; flagpoles; planting | 400 px; which corner not established |
| plaques-05.jpg | same | bluesnote | (c) | reference-only | Two plaques (Erected 1969; Rededicated Feb 1 2014) on curved brick at main entrance | 200 px |
| wild-bunch-sculpture-06.jpg | https://commons.wikimedia.org/wiki/File:Sporting_Sculpture_-_Campus_of_University_of_Southern_California_-_Los_Angeles,_CA_-_USA_(6933962189).jpg | Adam Jones | CC BY-SA 2.0 | redistributable (CC BY-SA 2.0) | "The Wild Bunch" bronze (5 football players) on concrete plinth against curved brick wall; brick colour/bond | 2012; exact position after renovation unverified (geotag 34.02255,-118.28679) |
| hall-of-champions-interior-07.jpg | https://today.usc.edu/redefining-the-usc-skyline/ | Chris Shinn / USC | (c) USC | reference-only | Circular 2-storey Hall of Champions, drum-major bronze, Heisman trophies on white/red pedestals, arched glazing | interior |
| interior-looking-out-arches-08.jpg | https://www.foxsports.com/stories/other/heritage-hall-to-reopen-on-usc-campus-after-year-long-facelift | FOX Sports | (c) | reference-only | What is visible through the glass; white columns and round arches from inside | interior, backlit |

### USC Village central plaza reference images

All files are reference-only unless marked redistributable. Never deploy.

| local file | source page | creator | license | status | establishes | uncertainties |
|---|---|---|---|---|---|---|
| plaza-elevated-from-north-01.jpg | https://village.usc.edu/ | USC | (c) USC | reference-only | Whole plaza from the north side looking south: clock tower/McCarthy on right (W), fountain, south building arcade, paving grid, Hecuba in tree grove at left (E) | orientation inferred from skyline + OSM |
| plaza-drone-aerial-02.jpg | https://village.usc.edu/about/ | USC | (c) USC | reference-only | Aerial looking west: pavilion, plaza, fountain, tower, roof forms | 509 px |
| clock-tower-fountain-front-03.jpg | https://educationsnapshots.com/projects/8298/university-of-southern-california-village/ | HED (Harley Ellis Devereaux); photographer per page | (c) | reference-only | McCarthy Honors east facade, tower, fountain basin and jets, paving pattern | - |
| clock-tower-closeup-04.jpg | https://www.usc.edu/life-usc/campus-life/usc-village/ | USC | (c) USC | reference-only | Tower stages, clock, belfry, spire, roof tile | - |
| mccarthy-honors-angled-05.jpg | https://commons.wikimedia.org/wiki/File:McCarthy_Honors_College_-_USC.jpg | EEJCC | CC0 | redistributable (CC0) | Tower and facade from below/angled, arcade, colours in daylight (2023) | - |
| hecuba-overhead-cam-06.jpg | https://village.usc.edu/ (files/2021/04/village.jpeg) | USC Hecuba cam | (c) USC | reference-only | Statue base: bronze drum on 3 circular steps; surrounding paving | 640 px webcam |
| hecuba-pedestal-tower-07.jpg | https://libguides.usc.edu/trojan-iconography/hecuba | USC Photo | (c) USC | reference-only | Drum pedestal reliefs, pose, tower behind | event staging present |
| hecuba-front-08.jpg | https://today.usc.edu/hecuba-queen-of-troy-honored-at-usc-village/ | USC Photo | (c) USC | reference-only | Front view, statue:pedestal proportion, stepped base | 400 px |
| hecuba-closeup-09.jpg | https://libguides.usc.edu/trojan-iconography/hecuba | USC Photo | (c) USC | reference-only | Upper body, patina colour | - |
| terrace-facades-tower-10.jpg | https://educationsnapshots.com/projects/8298/university-of-southern-california-village/ | HED | (c) | reference-only | Facade vocabulary: cream stair towers with pinnacles, balustrade, traceried arcade fanlights | - |
| retail-arcade-11.jpg | https://village.usc.edu/ | USC | (c) USC | reference-only | Ground-floor retail frontage, blade signs, brick piers | - |
| paseo-entry-signs-12.jpg | https://www.usc.edu/life-usc/campus-life/usc-village/ | USC | (c) USC | reference-only | Paseo entrance, monument signs, paving bands, bay windows | which entrance not established |

### McCarthy Quad reference images

All files are reference-only unless marked redistributable. Never deploy.

| local file | source page | creator | license | status | establishes | uncertainties |
|---|---|---|---|---|---|---|
| north-edge-leavey-oaks-01.jpg | https://web.archive.org/web/20170725142632/http://celloexpressions.com/photography/2016/12/university-of-southern-california-university-park-campus-fall-2016/ | Nick Halsey (celloexpressions.com) | (c) | reference-only | North edge: oak row, lamp posts, brick walk, planters, Leavey facade and pool, WPH tower | Dec 2016 |
| east-berm-trees-02.jpg | same | same | (c) | reference-only | East side: double tree row on low berm, concrete walk, parking structure brick | Dec 2016 |
| leavey-pool-looking-west-03.jpg | https://today.usc.edu/best-usc-study-spots-relax-university-park-campus/ | Ed Carreon / USC | (c) USC | reference-only | Leavey reflecting pool (blue tile, Greek-key border), pergola, VKC arcade, WPH | - |
| pool-dusk-across-quad-04.jpg | https://today.usc.edu/12-buildings-on-usc-campus-named-historic-monuments-2/ | USC Photo | (c) USC | reference-only | View from pool across lawn to VKC globe tower; lamp posts, tree planters | dusk |
| west-edge-vkc-wph-05.jpg | https://commons.wikimedia.org/wiki/File:USC_globe_tower_and_Waite_Phillips_Hall.jpg | EEJCC | CC0 | redistributable (CC0) | West edge tree row, lamp piers, lawn, VKC tower and WPH (2021) | exact camera position not established |
| springfest-night-2005-06.jpg | https://commons.wikimedia.org/wiki/File:USCSpringfest2005.JPG | uncredited uploader | Public domain | redistributable (PD) | Elevated view west over the lawn to VKC and WPH; open lawn used for concerts | night, 2005 |
| doheny-north-fountain-07.jpg | cello page above | Nick Halsey | (c) | reference-only | Doheny north facade with octagonal gold-tile fountain and fan palms (south end of quad) | relation to lawn edge not shown |

### Tommy Trojan (Trojan Shrine) reference images

| local file | source page URL | creator | license | reuse | what it establishes | uncertainties |
|---|---|---|---|---|---|---|
| tommy_2024_lchung.jpg | https://commons.wikimedia.org/wiki/File:Tommy_trojan_statue_on_the_USC_campus_-_September_2024.jpg | Lchung9779 | CC0 | redistributable | Front 3/4 view, pose, sword (right hand) and shield (left arm), Greek-key band, Bovard behind | colour-graded photo; pedestal cropped |
| tommy_sunset_eejcc.jpg | https://commons.wikimedia.org/wiki/File:Tommy_Trojan_at_sunset.jpg | EEJCC | CC BY-SA 4.0 | redistributable (attribution, share-alike) | Front view, greaves, crest, bronze rock base, pale pedestal top with Greek key | warm sunset light exaggerates gold colour |
| trojan_shrine_rg998.jpg | https://commons.wikimedia.org/wiki/File:Trojan_shrine.jpg | Rg998 (en.wikipedia) | CC BY-SA 3.0 | redistributable (attribution, share-alike) | Whole monument: 3-step red brick platform, grey rectangular pedestal with plinth, scholars relief on chest-side face, small plaque on statue's right side face; relation to Bovard | 2006 state; pedestal looks greyer than in 2021/2024 photos |
| tommy_closeup_jpenate.jpg | https://commons.wikimedia.org/wiki/File:Tommy_Trojan_statue_closeup.jpg | Jpenate (en.wikipedia) | Public domain | redistributable | Close front view of figure, sword/shield detail, stepped bronze rock base | 2006 |
| tommy_ducttape_fans_bobak.jpg | https://commons.wikimedia.org/wiki/File:120107-LA-USC-UCLA01.jpg | Bobak Ha'Eri | CC BY 3.0 | redistributable (attribution) | Statue wrapped in duct tape for rivalry week; people beside pedestal give scale (pedestal ~1.7x adult height) | scale estimate is mine, not a measurement |
| tommy_1954_twogood_scale.jpg | https://commons.wikimedia.org/wiki/File:Forrest_Twogood_next_to_Tommy_Trojan_1954.jpg | unknown (1954 newspaper) | Public domain (per Commons) | redistributable | Side face under the shield: "THE TROJAN" lettering above a round seal medallion | halftone, low detail; downscaled |
| tommy_2007_bestweekevr.jpg | https://commons.wikimedia.org/wiki/File:Tommytrojan2007.jpg | Bestweekevr (en.wikipedia) | CC BY 2.5 | redistributable (attribution) | Low-angle front with scholars relief | 333x500 only |
| pedestal_relief1_seauton.jpg | https://commons.wikimedia.org/wiki/File:Usc_tommy_1_bas_relief.jpg | Seauton | CC BY-SA 4.0 | redistributable (attribution, share-alike) | Bronze bas-relief: 7 robed figures (scholastic fields) around central figure on altar block | usable as texture source under BY-SA |
| pedestal_relief2_seauton.jpg | https://commons.wikimedia.org/wiki/File:Usc_tommy_2_bas_relief.jpg | Seauton | CC BY-SA 4.0 | redistributable (attribution, share-alike) | Bronze bas-relief: 4 nude athletes (ball, runner, discus etc.), signed Burnham 1930 | which pedestal face it is on not confirmed |
| pedestal_plaque_seauton.jpg | https://commons.wikimedia.org/wiki/File:Usc_tommy_plaque_1.jpg | Seauton | CC BY-SA 4.0 | redistributable (attribution, share-alike) | Virgil plaque, Latin + English text | which face not confirmed (Wikipedia says "reverse") |
| sketchfab_zenith3d_2022_preview.jpg | https://sketchfab.com/3d-models/tommy-trojan-1b2abba398e1496ab5a47a905ea0f7be | zenith_3d | model CC BY 4.0; thumbnail = preview | reference-only | Shows model is a digital sculpt of figure + rock base, NO stone pedestal, untextured grey | geometry accuracy vs real statue unverified |
| sketchfab_zenith3d_old_preview.jpg | https://sketchfab.com/3d-models/tommy-trojan-old-58bc394534294ed3bda591788901b246 | zenith_3d | model CC BY 4.0 | reference-only | Low-poly earlier sculpt (27.5k faces), no pedestal | cruder likeness |
| sketchfab_cobyp_first_preview.jpg | https://sketchfab.com/3d-models/tommy-trojan-first-attempt-0bff08c226a3466db8a2297be52f7be1 | cobyp | model CC BY 4.0 | reference-only | Phone LiDAR scan incl. pedestal; shows relief face + seal-medallion face | statue melted/blobby |
| sketchfab_cobyp_second_preview.jpg | https://sketchfab.com/3d-models/tommy-trojan-second-attempt-0d4624436ddc419a9fe7fd5e1697f5f7 | cobyp | model CC BY 4.0 | reference-only | Phone LiDAR scan incl. pedestal and stepped platform | statue has holes/missing head |

No true back view of the statue was found on Wikimedia Commons.

### Hecuba (USC Village) reference images

No freely licensed photos exist on Wikimedia Commons (searched). All images below are from USC pages: reference-only, do not redistribute.

| local file | source page URL | creator | license | reuse | what it establishes | uncertainties |
|---|---|---|---|---|---|---|
| hecuba_village_plaza.jpg | https://village.usc.edu/?p=4862 | USC (uncredited; Flickr-style filename) | not stated, assume (c) USC | reference-only | Front-right 3/4 view on site: figure, cylindrical bronze drum with relief women and ribbon, clock tower behind-left | unveiling-day staging hides platform |
| hecuba_cam_view.jpg | https://village.usc.edu/?p=4862 (Hecuba Cam still) | USC | assume (c) USC | reference-only | Aerial view: drum on circular 3-step dark stone platform, brick paving with pale paver panels, benches | camera position/compass direction unknown |
| hecuba_evening_usc.jpg | https://www.usc.edu/hecuba-cam/ | USC | assume (c) USC | reference-only | Right-side profile, right arm lowered/outstretched, left hand at chest; tower directly behind | upper body only |
| hecuba_usc_36469243362.jpg | https://www.usc.edu/hecuba-cam/ | USC | assume (c) USC | reference-only | Low-angle front view of figure and drum relief, lip/moulding at drum top | downscaled to 1400 px |
| hecuba_usc_36241865330.jpg | https://www.usc.edu/hecuba-cam/ | USC | assume (c) USC | reference-only | Back view from above: long braid/hair, gown, round drum top | only back, crowd context |
| hecuba_libguide_DSCF4494.jpg | https://libguides.usc.edu/trojan-iconography/hecuba | uncredited on page (likely Gus Ruelas / USC) | assume (c) | reference-only | Close front of upper body: diadem, braids, earrings, bracelet, Greek-key belt, green-brown patina | downscaled to 1400 px |
| hecuba_libguide_DSCF7053A.png | https://libguides.usc.edu/trojan-iconography/hecuba | uncredited (likely Gus Ruelas) | assume (c) | reference-only | Whole bronze (figure + drum) in foundry with workers for scale; figure:drum height about 4:3 | foundry, not on site |
| hecuba_ruelas_DSCF5961.png | https://libguides.usc.edu/trojan-iconography/hecuba | Gus Ruelas, courtesy Christopher Slatoff | (c) | reference-only | Drum relief close-up: life-size woman in high relief wrapped by ribbon; inscription text panel at top of drum | - |
| hecuba_ruelas_DSCF8525.jpg | https://libguides.usc.edu/trojan-iconography/hecuba | Gus Ruelas, courtesy Christopher Slatoff | (c) | reference-only | Installation: circular stepped platform, plaza, clock tower position | statue wrapped |

### Neil Armstrong statue (USC Viterbi) reference images

No photos on Wikimedia Commons (searched). HMDB page https://www.hmdb.org/m.asp?m=234066 has photos (Craig Baker, 2023) but returned HTTP 403 to automated fetch; open it manually in a browser.

| local file | source page URL | creator | license | reuse | what it establishes | uncertainties |
|---|---|---|---|---|---|---|
| armstrong_jonhair_1.jpg | https://www.jonhair.com/copy-of-high-point-university-panther | Jon Hair (sculptor's site) | (c) Jon Hair | reference-only | The installed bronze at USC with sculptor for scale: standing, Apollo suit, bare head, helmet cradled in right arm, left hand on helmet, low concrete slab plinth, brick buildings | taken at installation (2013), landscaping since changed |
| armstrong_jonhair_2.jpg | https://www.jonhair.com/copy-of-high-point-university-panther | Jon Hair | (c) Jon Hair | reference-only | Same sculpture as tan pre-cast pattern (NOT at USC): clearer view of suit details and stance | not the USC site; not bronze colour |
| epstein_plaza_viterbi_mag_fact108.jpg | https://magazine.viterbi.usc.edu/fact/108_epstein-plaza/ | USC Viterbi | (c) USC | reference-only | Epstein Family Engineering Plaza context: brick paving, fountains, red umbrellas, building with "USC Viterbi School of Engineering" sign | statue not visible in this frame |

### "The Trojan Sword" (John McKay Center) reference images

| local file | source page URL | creator | license | reuse | what it establishes | uncertainties |
|---|---|---|---|---|---|---|
| sword_libguide_1.png | https://libguides.usc.edu/trojan-iconography (section "Trojan Sword", 2012) | credited on page to USC Alumni Association Facebook post / TrojanCandy (2012) | (c) | reference-only | Whole setting: white cylindrical column with sword hilt on top, at top of a ramp, in front of a brick-and-stone arch inscribed in Greek "Nous hygies en somati hygiei" | 768 px; exact compass orientation not stated |
| sword_libguide_closeup.jpg | https://libguides.usc.edu/trojan-iconography | TrojanCandy, Aug 2012 (EXIF: Canon G12, 2012-08-17) | (c) | reference-only | Close-up: plaque headed "THE TROJAN SWORD" (dedication to Mark Jackson), gold pommel + ribbed gold grip, silver guard and blade stub, column base lettering "... FAITHFUL SCHO[LARLY] ..." | small plaque text only partly legible |

## Inside buildings

Press E at a door. `src/interiors/index.js` lists the buildings; `npm run check-interiors` walks them all.

- **Taper Hall, floor 1** (`usc/THH`, `src/interiors/taper.js`). The walls, room sizes, room numbers and most
  doors follow USC's floor plan. The look of lecture halls 101 and 102 and of the classrooms is from USC's photographs.
  Guesses: ceiling heights, the lobby's furniture and colors, the lecture halls' slopes, where seats stand (101 has 270;
  USC lists 319), what is in the offices, and how the offices join the hallway. The stairs, elevators and restrooms are shut.
- **Bovard Auditorium** (`bovard.js`): the hall, its 514 seats and the stage follow USC's measured seating and stage plans; the look is from photographs.
  The balconies are seen, not reached. Lobby ends, windows' heights and the stairs doors are guesses.
- **Doheny Library** (`doheny.js`): the main floor, walls from an old floor plan, the reading room and Treasure Room from photographs. The height of
  the entrance pavilion, the 1.55 m climb to it, its desk and the Hall of Honor's contents are guesses.
- **Tutor Campus Center** (`tutor-center.js`): the rotunda and the food court follow photographs (the food court's from about 2010). No plan was found:
  where the two are, what joins them, and which counter is where are guesses, and the rotunda is smaller than in life.
- **Heritage Hall** (`heritage.js`): the lobby as in photographs of 2014 to 2016. Its length and heights are guesses; the trophies may have moved since.
- **Norris Cinema** (`norris-cinema.js`): the 341 seats and the hall's look are real; the rows' layout, the heights and most of the foyer are guesses.
- **Lyon Center** (`lyon.js`): the three-court gym follows a photograph of 2012, the weight room an architect's drawing of 2017. How they connect
  is a guess, and the gym may in life be one floor up.
- **The three dining halls** (`dining-village.js`, `dining-parkside.js`, `dining-evk.js`; furniture in `dining.js`). No floor
  plan was found. The outer walls follow USC's outlines; the look (roof, lamps, banners, windows, tables, counters, colors) is from
  photographs and videos. Guesses: every distance inside, how many tables there are (260, 221 and 150 seats), which food is
  where, ceiling heights, and what is behind the counters. Everybody's Kitchen stands behind its own front doors, in its own building (see "Everybody's Kitchen"); its plan is still a guess.
  The doors outside where the other two are entered are guesses, and each of those is a second interior of its building (`of` in `index.js`).
- **Classroom buildings** (40, `src/interiors/generic.js`): one generic layout, a lobby and a hallway of classrooms, fitted
  into each building's outline at its verified doors. The layouts, room numbers and colors are guesses.
- **Labs, offices, clinics and music buildings** (40, the same file): the same layout, its first two rooms classrooms and the rest what the
  building is mostly for (`use` in `src/interiors/looks.js`, rooms in `work-rooms.js`). Layouts and colors are guesses, and for many so is the use.
- **Residence halls** (16 besides New North), **three apartment buildings and the USC Hotel** (the same file): a lobby, and one upstairs hall of dorm
  rooms by elevator. The layouts are guesses. Colors are from photographs (of an apartment, not a lobby, for the apartments), except where
  `src/interiors/looks.js` does not say `from: 'photo'`.
- **Entrances:** every public door USC surveyed on these buildings that can be walked to goes in, verified for students or not. An interior is smaller than its building, so many lead to
  its nearest door (up to 156 m off in the largest halls); going out by that door leads back to the entrance used.
- **Doors drawn at entrances** (`src/interiors/entrance-doors.js`, spots in `door-spots.js`): about half of those entrances had no door on
  the outside model. Each of them now has a plain one, glass in a bronze frame with a small canopy. That there is an entrance is from USC's
  survey; **the doors' looks, and their exact place within 2 m, are guesses**. An entrance whose building gets a door of its own goes in
  `scripts/entrances-with-doors.json`; then, and after a building's walls move, run `node scripts/build-entrance-doors.mjs`. Six surveyed
  entrances (`open` in that file) stay shut: our model has no wall within 5 m of them. The corner map marks the entrances with tiny white doors.
- **Left out:** buildings with no verified door (College and Honors halls, Hedco Neurosciences, Helena, Regent, the credit union, Financial
  Services) and those with no room big enough for the layout at one (the Religious Center, La Sorbonne, Belaire, Sunset).
- **Students** (`src/interiors/people.js`): they come in at the doors, sit through a class and leave before the hour.
  When rooms are used is made up. Dining halls fill at mealtimes (8, 11 to 2, 5 to 8), people coming and going all through the hour. A campus student seen going in at one of these doors is also there inside, on the way
  to a free seat, the same one for every player; the other students indoors are not the campus's own. Each keeps to a line of their own,
  by one of three ways to their seat (`ways.js`).
