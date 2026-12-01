# Survey pipeline

Turns the two survey archives into measurements of the buildings the app
already draws: `public/data/survey-buildings.json` (roof levels and heights)
and `survey/REPORT.md`.

**The survey is reference material. It is not drawn by default.** The
automatic roof reconstruction was tried campus-wide and looked worse than the
existing buildings in places (it removed a modeled tower and cut stepped
surfaces through a hand-built roof), so the app's buildings come from the
USC/OpenStreetMap data and the hand-built landmarks, as before. A building
uses the survey only if its id is listed in `src/config.js`:

- `SURVEY_HEIGHTS`: use the measured height only. Shape, roof, and towers stay.
- `SURVEY_ROOFS`: draw the measured roof levels (this replaces towers and
  parts on that building, so look at it first).

Heights set in `heights.json`, override outlines, and hand-built landmarks
always win. Do not fill these lists from the report's confidence labels.
The file is only downloaded by visitors when one of the lists is not empty.

## Run it

```
sh survey/run.sh        # or: npm run survey
```

The first run sets up a private Python environment in `survey/.venv`
(packages in `requirements.txt`), extracts the archives into `source-data/`,
and takes about a minute. Later runs reuse the cached LiDAR grids and take
about half a minute. `npm run check` runs the survey checks too.

One exception to "not drawn by default": `export_village.py` writes
`src/landmarks/village-courtyards.js`, the courtyard decks and clock tower
position for the five USC Village blocks, which the Village model uses. That
was reviewed building by building (see `LANDMARKS.md`).

## Where things are

| What | Where | In Git? |
|---|---|---|
| Original archives (untouched) | `USC_Campus_3D_Data.zip`, `USC_Campus_LiDAR.zip` | no |
| Extracted sources and their notes | `source-data/usc-3d/`, `source-data/usc-lidar/` | no |
| Cached height grids, per-building results | `source-data/cache/` | no |
| Per-building lookup, conflict list | `source-data/reports/` | no |
| Diagnostic pictures (`python diagnose.py usc/DML ...`) | `source-data/diagnostics/` | no |
| Measurements the app can opt in to | `public/data/survey-buildings.json` | yes |
| Optional aerial overlay (open the app with `?aerial`) | `public/data/aerial-overlay.jpg` | yes |
| Summary of results | `survey/REPORT.md` | yes |
| Inputs, checksums, settings, tool versions, outputs | `survey/manifest.json` | yes |

## Steps

1. `export-records.mjs` writes the app's current building records (its USC over
   OpenStreetMap choice), so the survey measures exactly what the app draws.
2. `rasterize_lidar.py` streams the 54 million points in chunks into 0.5 m
   grids on the terrain raster's own grid: highest return, deepest last
   return, point counts. Noise classes 7 and 18 are dropped.
3. `check_alignment.py` slides the outlines against the LiDAR roofs in five
   separated areas to confirm the coordinate conversion.
4. `reconstruct.py` measures each building (see the comments at its top).
5. `export_runtime.py` keeps what is trustworthy and writes the app's file.
6. `report.py` matches county outlines, lists conflicts, checks trees, and
   writes `REPORT.md`. `manifest.py` records provenance. `check_survey.py` tests the result.

## Coordinates

- Survey data: NAD83(2011) / UTM zone 11N (EPSG:6340), heights NAVD88 meters.
- The app: meters east (x) and south (z) of Tommy Trojan, using its own
  simple formula (`src/projection.js`). These are not quite true meters (about
  0.3% off north-south), and the survey grid is turned 0.7 degrees from the
  app's axes, so nothing is converted by subtracting an origin. Every point
  goes scene -> longitude/latitude (the app's formula, inverted) -> UTM (pyproj).
- A constant 1.0 m eastward correction is then applied. It was measured, not
  assumed: with no correction, outlines in all five test areas sat 0.5 to 1.5 m
  west of the LiDAR roofs and 0 m north or south. That is the size expected
  from the difference between NAD83(2011) and the GPS datum of the app's data.
- Heights are LiDAR elevation minus bare-earth terrain in the same cell:
  meters above the ground under each building. The app's ground stays flat.

## What the data cannot do

- The LiDAR has no "building" class. Class 1 mixes roofs and trees. Roofs are
  told apart by being inside a known outline and by the deepest laser return
  staying high; trees over open ground let some pulses through.
- There is no color in the point cloud, so no facade or roof textures come from it.
- 0.5 m cells cannot resolve chimneys, railings, statues, or ornament.
- A building is only measured where the app already has an outline. Where the
  outline leaves out an open ground floor (Bovard's tower base), the part above it is missed.
- The Coliseum's seating bowl sits on shaped earth that the survey classes as
  ground, so only its rim rises above the app's flat ground.
- County outlines date from 2008 to 2020 and carry no USC codes. They are used
  to compare and flag, never copied into the app.
