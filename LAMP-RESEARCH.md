# Streetlamp location research

Research note for SPEC.md Phase 13 (night fixtures). Written 2026-12-01.
**Status: research only. No lamp has been placed, no data imported, and no
placement method has been chosen. The choice is waiting for review.**

Rule this note serves: lamps go where real lamps are. Nothing is scattered
at random or spaced evenly to fill a route. Where there is no evidence, the
area stays unresolved.

## 1. What the project has today (checked against the saved files)

| Finding | Checked result |
|---|---|
| Paths tagged `lit=yes` | 125 of 902 segments in `public/data/paths.geojson`, 11.2 km in total (87 footways, 29 cycleways, 7 pedestrian ways, 2 flights of steps) |
| Roads tagged `lit=yes` | 33 of 449 segments in `public/data/roads.geojson`, 7.2 km |
| Other `lit` tags | 2 plazas and 4 green areas `lit=yes` |
| What `lit=yes` means | The route is illuminated. It says nothing about where a pole stands, how many there are, or what kind |
| Saved lamp-location layer | None. No file in `public/data/` holds lamp points |
| Lamp geometry in the app | Tutor Campus Center plaza only: 7 posts in one row, 7 m apart (`src/landmarks/tutor-plaza.js`). Decorative, no light. Their spacing was estimated, not located (see section 4) |

## 2. Fixture families (kept separate everywhere below)

1. **Campus pedestrian lamps**: USC's own post lanterns along walks and plazas. Photos show at least two kinds: a single lantern on a fluted post (Tutor plaza) and a two-lantern post (McCarthy Quad).
2. **Municipal streetlights**: City of Los Angeles poles on public streets (roadway "cobra head" poles and shorter decorative pedestrian poles).
3. **Bollard lights**: low posts. OpenStreetMap has 17 bollards in the area, none marked as lit. The Tutor plaza bollards in the photos are not visibly lit.
4. **Building-mounted fixtures**: wall lanterns, arcade and soffit lights, cornice lighting (all visible in the Tutor plaza twilight photo).
5. **Athletic floodlights**: tall masts at the track and fields. No source below lists them.

## 3. Sources examined

Small samples only were fetched: service listings, one 872-record query, one
OpenStreetMap query. Nothing was added to the project.

### 3.1 USC Facilities GIS (`fpmgis.usc.edu`)
- Public folder `USC_FPM`: 58 services (29 layers, each as a map and a feature service). **None is a lighting, pole, or electrical layer.** `SiteFurniture` (1,005 records) holds benches, water containers, and one fireplace only.
- USC's basemap tiles list these layers: athletic lines, buildings, fences, fountains, hand rails, landscape, parcels, parking lines, site features, site furniture, **stairs**, pavement, structures, pools, **walls**, water. No lighting layer. (Stairs, hand rails, and walls are a lead for SPEC Phase 10, not for lamps.)
- A folder named `Utilities` exists and answers "Token Required". Its contents are unknown. It was not accessed, and nothing here assumes it holds lighting.
- Documents: USC's Facility Design Guidelines (2024), the University Park Campus Planning and Design Guidelines (2022), and the City's University Park Specific Plan appendices describe lighting intent (one consistent decorative campus standard; pedestrian fixtures along the back of the curb between street trees). They are rules for design, not a record of where poles are.
- **Not found:** any public campus lighting plan, site electrical drawing, or construction drawing with pole positions.

### 3.2 OpenStreetMap
- Queried 2026-12-01 for the whole campus box: `highway=street_lamp`, `light_source`, `man_made=lamp/floodlight/utility_pole/mast`, `tower:type=lighting`, `power=pole`, `barrier=bollard`.
- **Result: 0 lamp or lighting features of any kind.** 17 bollards. So there are also no height, direction, or fixture tags to use.

### 3.3 City of Los Angeles, Bureau of Street Lighting
- Layer "Street Lights": https://maps.lacity.org/lahub/rest/services/Bureau_of_Street_Lighting/MapServer/0 (about 222,000 points citywide; no login).
- **872 records fall inside the campus box.** Fields: city light id, status (810 "AsBuilt", 62 "Energized"), last plan number, post type (48 kinds here; the commonest are the roadway pole CD953C, 263, and a 15 ft decorative pole, 135), and lamp wattage for up to six lamps.
- **Coverage (checked by mapping all 872):** public streets only: Vermont, Jefferson, Exposition, Figueroa, Hoover, 37th Street, McClintock north of Jefferson, and the residential streets north of the Village. **None stands inside the main campus** (the pedestrian area between Jefferson, Figueroa, Exposition, and Vermont). 79 are "Soffit" lights (under a bridge or overhang, not poles).
- Overlap with what OpenStreetMap calls lit: a city light lies within 25 m of 54% of the lit road length and 32% of the lit path length. The rest, mostly campus interior, has no city record.
- **How the coordinates were made:** not stated in the layer. The status and plan-number fields suggest points drawn from as-built plans, which is my inference, not a published statement. **No positional accuracy is published.**
- **Date:** the layer carries no per-record dates and no stated update schedule. The federal catalog copy lists a 2026 metadata date and "unknown" data date.

### 3.4 Street-level imagery
- **Mapillary:** photos are CC BY-SA 4.0 (already the project's rule). It also offers "map features": points for street lights and other objects, positioned by triangulating the same object across several geotagged photos. Mapillary states that accuracy depends on the photos' own location accuracy and on how many photos see the object; **it publishes no error figure.** Access needs a free account token. The project has none (there is no `.env`), so **campus coverage was not checked.** Because most of the campus interior is closed to cars, sparse coverage is likely; that is a guess until checked.
- **KartaView:** its public API did not answer from this machine. **Not evaluated.**
- **Google Street View:** not examined. The project already rules out scraping it, and Google's terms restrict extracting map data from its imagery. Not proposed as a position source.
- **USC's own photographs and virtual tour:** not surveyed systematically. They would show fixture types but carry no reliable camera positions.

### 3.5 Aerial photo and LiDAR already in the project
- **Aerial (2024, 0.6 m per pixel):** a lamp post is about a quarter of a pixel wide. Poles cannot be identified.
- **LiDAR (2023-24, about 15 points per square meter):** tested rather than assumed. A simple pole finder (a thin, tall, isolated column of points) was run at 246 city light records on Jefferson, Figueroa, and the Village streets, and at 244 control spots 12 m away from them.

  | | Pole-like column within 1 m | within 2 m | within 3 m |
  |---|---|---|---|
  | At city records (246) | 20 (8%) | 65 (26%) | 101 (41%) |
  | At control spots (244) | 13 (5%) | 33 (14%) | 48 (20%) |

  In a 200 m stretch of Trousdale the same finder reported 875 "poles", almost all of them tree trunks and wall edges.
  **Conclusion:** this LiDAR cannot find lamp posts by itself with a simple method, and it cannot confirm a record to better than a few meters. Records do beat controls about two to one, which fits "city points are near real poles" but measures nothing precise. A better detector might do more; that is unproven.

### 3.6 Existing project photographs
- **Tutor plaza twilight photo** (`Additional Source Imagery/TCC images/882-1-Twilight-court-...jpg`): at least 9 single-lantern posts in a row on the west side and more on the east side, wall lanterns on the Student Union, a lantern on a stone pier by the stair, cornice lighting on the Campus Center.
- **McCarthy Quad dusk photo** (`reference/mccarthy-quad/pool-dusk-across-quad-04.jpg`): two-lantern posts around the quad, 4 clearly visible.
- These identify fixture types well. For position they give rows and counts relative to paving bands and building corners in two places only.

## 4. Small sample: Tutor Campus Center plaza

- **Sample:** one plaza, one photograph, compared with the app.
- **Fixture type:** the app's post-and-lantern shape matches the photo's single-lantern posts. Correct type, by eye.
- **Completeness:** the app has 7 posts in one row. The photo shows at least 9 on the west side and a second row on the east. **The app's set is incomplete.**
- **Position:** the app's posts sit every 7 m by estimate. They were not located one by one, so their positions do not meet the accuracy rule and should be redone with whatever method is approved.
- **Limit:** this is one place with unusually good photographs. It says nothing about how well any method works across campus.

## 5. Options compared

"Surveyed" = measured on the ground; "mapped" = drawn onto a map or plan by someone; "inferred" = worked out from pictures or other indirect evidence. Error ranges are given only where something supports them.

| # | Source / workflow | Covers | Fixture types | Coordinates | Horizontal error | Completeness | Age | Effort | Access, cost, reuse | Evidence | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | [City street light layer](https://maps.lacity.org/lahub/rest/services/Bureau_of_Street_Lighting/MapServer/0) | Public streets around campus and the Village; nothing inside the main campus | Municipal only (roadway and decorative poles, soffit lights) | Mapped (probably from as-built plans; my inference) | **Unknown.** Not published. My checks neither confirm nor rule out errors of a few meters | Probably high for city-owned lights on those streets (city's working inventory); not verified | Undated | Low: one small download, a type table, spot checks | Free, no login. Reuse terms not stated on the layer; confirm the City's open-data terms before shipping | 872 records mapped; median 7.6 m from road centerlines (curbside); LiDAR test above | Coverage: high. Position: low until validated |
| B | [USC Facilities GIS, public layers](https://fpmgis.usc.edu/server/rest/services/USC_FPM) | Whole campus | None | n/a | n/a | No lighting data | n/a | n/a | Free | Service list read in full | High (that it has none) |
| C | USC Facilities records on request (lighting or site electrical layer, site plans) | Unknown; would be campus interior if it exists | Unknown; likely campus pedestrian lamps and building fixtures | Unknown; possibly surveyed or drafted | Unknown | Unknown | Unknown | Low for you to ask; unknown wait | Needs USC's permission; reuse terms to be agreed | Only that a token-protected `Utilities` folder exists | Unknown |
| D | [OpenStreetMap](https://www.openstreetmap.org/) as it stands | Whole area | None mapped | n/a | n/a | 0 lamps | Queried 2026-12-01 | n/a | ODbL | Query above | High (that it has none) |
| E | Field mapping by a person on campus: walk a route, mark each lamp on a printed or phone copy of the app's own map relative to path edges and building corners, photograph it | Wherever walked; realistic for priority areas first | All five families, identified on sight | Mapped against the project's own map | No published figure. Placement relative to mapped features about 2 m away is plausibly good to 1-2 m; that is my estimate and must be checked by having two passes of the same stretch compared | As complete as the walk; gaps are known and listed | Today | Highest: my rough guess is an hour or two per priority area | Free; your own observations, no license limits. Could also be contributed to OpenStreetMap | General survey practice; no test done yet | Medium, pending a two-pass trial |
| F | Phone GPS point at each lamp | Wherever walked | All | Surveyed, consumer grade | Typically several meters, worse beside tall buildings and under trees (general knowledge about phones, not measured here) | As E | Today | Medium | Free | None measured here | Low for position by itself; useful only as a rough check on E |
| G | [Mapillary](https://www.mapillary.com/developer/api-documentation) map features, then checked by eye in the photos | Where photos exist; campus interior unknown, likely thin | Street lights as one class; no campus/municipal split | Inferred (triangulated from several photos) | **Unknown.** Mapillary publishes none | Unknown | Varies by photo | Medium: token, download points, review each | Free token; photos CC BY-SA 4.0; terms for the derived points to be confirmed | Mapillary's own description of the method | Low until coverage is checked |
| H | Manual placement from geolocated street photos (Mapillary or your own), two or more views per lamp | Where at least two photos see the lamp | All, by eye | Inferred | Unknown; depends on camera position error (several meters for phone photos) unless tied to mapped landmarks | Limited by coverage and by trees hiding poles | Varies | High | As G | None measured | Low to medium |
| I | AI detection in photos, then human review and positioning | As the photo source | Prone to confusing lamps with signs, flag poles, cameras | Inferred | Unknown; no better than H, since detection gives a direction, not a place | Unknown; misses hidden poles, repeats the same pole from several photos | Varies | Medium to high | As the photo source | None | Low |
| J | Existing project photographs | Tutor plaza, McCarthy Quad | Types very clear | Inferred from paving bands and corners | A few lamps per photo, perhaps 1-2 m where paving bands are modeled (my estimate) | Two places only | 2010s | Low | Already held; provenance per LANDMARKS.md; not shipped | Section 4 | Medium for those places only |
| K | Aerial photo | Whole area | None visible | n/a | n/a | Cannot see poles | 2024 | n/a | Held | 0.6 m pixels | High (not usable) |
| L | LiDAR alone | Whole area | None reliably | n/a | n/a | Cannot separate poles from trees | 2023-24 | n/a | Held | Test in 3.5 | High (not usable alone) |

### How each workable approach puts a pole base on the map
- **A:** the record's own coordinates, converted with the app's normal projection. Then validated (below).
- **C:** as A if coordinates are supplied; if only drawings, positions are read off the drawing against building corners already in the app.
- **E:** the person standing at the pole reads its place against things already on the app's map (path edge, building corner, tree, fountain) and marks it. No camera geometry is involved, which is its main strength.
- **G, H, I:** a photo gives a direction from the camera to the lamp, not a distance. A position needs two or more photos from different places, or one photo plus a mapped landmark at the pole's foot (a path edge or paving band it visibly stands on). Each has to cope with camera-position error, unknown viewing direction in ordinary photos, poles hidden by trees, the same pole seen in many photos (duplicates to merge), and lamps added or removed between photo dates. **One panorama alone cannot give an accurate position.**

### Accuracy, completeness, and identification, kept apart
| | Position | Completeness | Correct fixture type |
|---|---|---|---|
| A, city layer | Unknown, needs validation | Likely high on public streets; zero inside campus | Good: post type and wattage are recorded |
| E, field mapping | Likely the best available for the interior; unmeasured | Known and controllable | Best: seen in person |
| G-I, imagery | Unknown, probably worst | Unknown | Fair; needs review |
| J, project photos | Fair, two places | Two places | Very good |

## 6. Recommendation (pending your review)

**Preferred: combine records with on-the-ground checking, area by area.**
1. **Ask USC Facilities** whether an exterior lighting layer or site lighting plan can be shared (option C). It costs one email and could settle the campus interior outright.
2. **Public streets:** use the City layer (A) after a validation pass: locate 20-30 of its poles independently (field marks or two-view photos), spread over at least three streets, and measure the differences. Import only if those differences are acceptable to you; record the measured figure.
3. **Campus interior:** field mapping (E) in priority order: Trousdale Parkway and Hahn Plaza, Tutor plaza, McCarthy Quad and Alumni Park, USC Village plaza, then other lit routes. Start with one trial stretch walked twice to measure how repeatable the marks are.
4. **Everything else stays unresolved**, drawn with no lamps, and listed as unresolved.

**Alternatives:** (i) City layer for the streets only, interior left dark except hand-verified plazas; (ii) Mapillary features plus review (G), worth a look only after a token shows real interior coverage; (iii) photos-only placement for the two plazas with good pictures (J) as a first demonstration.

**Not recommended:** AI detection as the main method, LiDAR or aerial detection, Google Street View, and any even-spacing fill.

### Validation still needed before any import
- City layer: the 20-30 pole comparison above; reuse terms.
- Field mapping: two-pass repeatability on one stretch.
- Mapillary: coverage inside campus; terms for derived points.

## 7. Sources
- USC Facilities GIS service list: https://fpmgis.usc.edu/server/rest/services/USC_FPM
- USC Facility Design Guidelines (2024): https://fpm.usc.edu/wp-content/uploads/2024/07/USC-Facility-Design-Guidelines-30JUL24-1.pdf
- University Park Campus Planning and Design Guidelines (2022): https://fpm.usc.edu/wp-content/uploads/2023/03/Adopted-UPC-Design-Guidelines-12052022.pdf
- University Park Specific Plan, Streetscape Plan appendix: https://planning.lacity.gov/eir/usc/Exhibits/Appendix_B_Streetscape%20Plan.pdf
- City of Los Angeles street light layer: https://maps.lacity.org/lahub/rest/services/Bureau_of_Street_Lighting/MapServer/0
- City "Streetlight locations" catalog record: https://catalog.data.gov/dataset/streetlight-locations
- Mapillary, types of map data: https://help.mapillary.com/hc/en-us/articles/360003021152-Types-of-map-data
- Mapillary, point features announcement: https://blog.mapillary.com/update/2019/01/23/updating-maps-with-cameras-42-new-point-features.html
- Mapillary API documentation: https://www.mapillary.com/developer/api-documentation
- Google Maps Platform policies (geodata extraction): https://developers.google.com/maps/documentation/tile/policies
- OpenStreetMap via Overpass, queried 2026-12-01.
