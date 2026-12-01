"""Writes survey/manifest.json: what went in, how it was processed, what came out."""
import hashlib, json, platform, sys
from datetime import date
import numpy, scipy, shapely, pyproj, rasterio, laspy
from common import ROOT, SRC, CACHE, PUBLIC, DATUM_SHIFT_EAST, DATUM_SHIFT_NORTH, M_PER_DEG_LAT, M_PER_DEG_LON, ORIGIN_LAT, ORIGIN_LON
import reconstruct, export_runtime, report

def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()

def entry(path, **extra):
    return dict(file=str(path.relative_to(ROOT)), bytes=path.stat().st_size, sha256=sha(path), **extra)

def main():
    try:
        import lazrs; lazrs_version = getattr(lazrs, "__version__", "0.7.0")
    except Exception: lazrs_version = None
    inputs = []
    for name in ("USC_Campus_3D_Data.zip", "USC_Campus_LiDAR.zip"):
        if (ROOT / name).exists(): inputs.append(entry(ROOT / name, role="original archive (kept intact, not committed)"))
    notes = {
        "usc-buildings-2020.geojson": dict(source="County of Los Angeles / LARIAC building outlines, public 2020 release", crs="WGS84 longitude/latitude", dates="per-outline DATE_: 2008 (1,915), 2014 (112), 2017 (84), 2020 (184)", units="height_m = meters above ground; HEIGHT/ELEV in feet", use="comparison and conflict flagging only; no county outline is copied into the app", terms="https://egis-lacounty.hub.arcgis.com/pages/terms-of-use"),
        "usc-terrain-2023-24-usgs-0.5m.tif": dict(source="USGS 3DEP bare-earth terrain, project CA_LosAngeles_B23", crs="EPSG:6340 NAD83(2011) / UTM zone 11N; heights NAVD88 meters (EPSG:5703)", dates="2023-24", resolution_m=0.5, nodata=-999999.0, use="ground elevation under each building", terms="US Government work, public domain; credit USGS 3DEP"),
        "usc-aerial-2024-naip-rgb.tif": dict(source="USDA NAIP tile ca_m_3411862_se_11_060_20240506", crs="EPSG:6340", dates="2024-05-06", resolution_m=0.6, use="alignment checks, diagnostics, optional overlay (public/data/aerial-overlay.jpg)", terms="US Government work, public domain; credit USDA NAIP"),
        "usc-lidar-2023-24.laz": dict(source="USGS 3DEP LiDAR point cloud, work unit CA_LosAngeles_1_B23 (public Entwine distribution), cropped", crs="EPSG:6340 horizontal; NAVD88 meters vertical", dates="2023-24", points=54111353, las="1.4, point format 1 (no color), scale 0.01 m, offsets 380448 / 3764100 / 0", classes="1 unclassified (roofs and vegetation) 30,832,231; 2 ground 22,844,052; 7 low noise 102,491; 17 bridge deck 329,949; 18 high noise 2,630", use="roof heights and shapes, canopy check", terms="US Government work, public domain; credit USGS 3DEP"),
    }
    for folder in ("usc-3d", "usc-lidar"):
        for path in sorted((SRC / folder).glob("*")):
            inputs.append(entry(path, **notes.get(path.name, dict(role="source documentation"))))
    outputs = [entry(PUBLIC / "survey-buildings.json", made_by="reconstruct.py + export_runtime.py", contains="roof levels and heights derived from USGS LiDAR and terrain, on the app's own USC/OpenStreetMap outlines"),
               entry(ROOT / "survey" / "REPORT.md", made_by="report.py")]
    if (PUBLIC / "aerial-overlay.jpg").exists():
        outputs.append(entry(PUBLIC / "aerial-overlay.jpg", made_by="make_aerial_overlay.py", contains="NAIP 2024 photo resampled to the app's map area at its native 0.6 m"))
    manifest = dict(
        generated=str(date.today()),
        coordinates=dict(
            survey="EPSG:6340 NAD83(2011) / UTM zone 11N, meters; vertical NAVD88 meters (EPSG:5703)",
            scene=f"x east, z south, meters from Tommy Trojan ({ORIGIN_LAT}, {ORIGIN_LON}); x = dLon * {M_PER_DEG_LON:.3f}, z = -dLat * {M_PER_DEG_LAT:.0f} (src/projection.js)",
            horizontal="scene -> longitude/latitude by inverting the app's formula; longitude/latitude -> UTM with pyproj (EPSG:4326 -> EPSG:6340); then a constant datum correction",
            datum_correction_m=dict(east=DATUM_SHIFT_EAST, north=DATUM_SHIFT_NORTH, basis="measured in five separated areas by check_alignment.py"),
            vertical="heights are LiDAR elevation minus bare-earth terrain elevation in the same 0.5 m cell, i.e. meters above local ground; the app's ground stays flat at y = 0",
            raster_convention="GeoTIFF pixel-is-area; row 0 is the north edge; a cell's value applies to its whole 0.5 m square; outlines are tested at cell centers",
        ),
        parameters=dict(reconstruct=reconstruct.P, detail_min_share_within_1m=export_runtime.DETAIL_MIN_WITHIN,
                        county_match_overlap_share=report.MATCH_SHARE, height_conflict_m=report.HEIGHT_CONFLICT, lidar_grid_cell_m=0.5),
        tools=dict(python=sys.version.split()[0], platform=platform.platform(), numpy=numpy.__version__, scipy=scipy.__version__, shapely=shapely.__version__,
                   pyproj=pyproj.__version__, proj=pyproj.proj_version_str, rasterio=rasterio.__version__, gdal=rasterio.__gdal_version__, laspy=laspy.__version__, lazrs=lazrs_version),
        inputs=inputs, outputs=outputs,
        not_committed=["source-data/ (extracted sources, cache, diagnostics, reports)", "*.zip", "survey/.venv/"],
    )
    json.dump(manifest, open(ROOT / "survey" / "manifest.json", "w"), indent=1)
    print("survey/manifest.json written")

if __name__ == "__main__":
    main()
