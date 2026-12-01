"""Focused checks on the survey pipeline and its output. Run by `npm run check`.
Needs the source data for the first group; the output checks always run.
"""
import json, math, re, sys
import numpy as np
from shapely.geometry import Polygon
from shapely.validation import make_valid
from shapely.ops import unary_union
from common import ROOT, CACHE, PUBLIC, TERRAIN, LAZ, BBOX, ORIGIN_LAT, ORIGIN_LON, M_PER_DEG_LAT, M_PER_DEG_LON, lonlat_to_scene, scene_to_utm, utm_to_scene

passed = failed = 0
def check(name, ok, detail=""):
    global passed, failed
    passed += bool(ok); failed += not ok
    print(f"  {'ok  ' if ok else 'FAIL'} {name}{'' if ok else '  -> ' + str(detail)}")

# --- coordinates and units ---
js = (ROOT / "src" / "projection.js").read_text(); cfg = (ROOT / "src" / "config.js").read_text()
lat = float(re.search(r"METERS_PER_DEG_LAT = (\d+)", js)[1]); lon = float(re.search(r"METERS_PER_DEG_LON = (\d+)", js)[1])
o = re.search(r"ORIGIN = \{ lat: ([-\d.]+), lon: ([-\d.]+)", cfg)
check("pipeline uses the app's projection constants and origin",
      lat == M_PER_DEG_LAT and abs(lon * math.cos(math.radians(ORIGIN_LAT)) - M_PER_DEG_LON) < 1e-9 and float(o[1]) == ORIGIN_LAT and float(o[2]) == ORIGIN_LON)
x = np.array([-500.0, 0.0, 400.0]); z = np.array([-900.0, 0.0, 800.0])
bx, bz = utm_to_scene(*scene_to_utm(x, z))
check("scene -> survey -> scene returns the same point (under 1 mm)", np.abs(bx - x).max() < 1e-3 and np.abs(bz - z).max() < 1e-3)
e, n = scene_to_utm(0.0, 0.0)
check("Tommy Trojan lands inside the survey rectangle", 380448 < e < 382104 and 3764100 < n < 3766260, (e, n))
e2, n2 = scene_to_utm(0.0, -1000.0)
check("scene north is survey north (z is south-positive, not flipped)", n2 - n > 990 and abs(e2 - e) < 20, (e2 - e, n2 - n))

if TERRAIN.exists() and LAZ.exists():
    import rasterio, laspy
    with rasterio.open(TERRAIN) as r:
        check("terrain raster: 0.5 m cells, UTM 11N, expected bounds, NoData -999999",
              r.res == (0.5, 0.5) and tuple(r.bounds) == (380448.0, 3764100.0, 382104.0, 3766260.0) and r.nodata == -999999.0 and "UTM zone 11N" in r.crs.to_wkt())
    with laspy.open(LAZ) as f:
        check("point cloud: 54,111,353 points, centimeter precision, UTM 11N + NAVD88",
              f.header.point_count == 54111353 and list(f.header.scales) == [0.01, 0.01, 0.01] and "UTM zone 11N" in f.header.parse_crs().to_wkt())
    grids = np.load(CACHE / "lidar_grids.npz")
    classes = dict(grids["classes"].tolist())
    check("point classes match the documentation (1, 2, 7, 17, 18 only; no building class)", set(classes) == {1, 2, 7, 17, 18} and classes[2] == 22844052, classes)
    align = json.load(open(CACHE / "alignment.json"))
    worst = max(max(abs(a["best_shift_m"]["east"]), abs(a["best_shift_m"]["north"])) for a in align.values())
    check(f"outlines sit on LiDAR roofs within 1 m in all {len(align)} test areas", worst <= 1.0, {k: v["best_shift_m"] for k, v in align.items()})
    recon = {b["id"]: b for b in json.load(open(CACHE / "reconstruction.json"))["buildings"]}
    # Heights are meters above local ground, not feet and not elevations above sea level
    known = {"usc/DML": (22.8, 1.5), "usc/WPH": (43.9, 4.0), "usc/ADM": (34.1, 2.5)}  # OpenStreetMap's measured heights
    for rid, (expected, tolerance) in known.items():
        top = recon[rid].get("top")
        check(f"{rid} top is {expected} m above ground within {tolerance} m (got {top})", top is not None and abs(top - expected) <= tolerance)
    grounds = [b["ground"] for b in recon.values() if "ground" in b]
    check("ground elevations under buildings are plausible NAVD88 values (45-70 m)", 45 < min(grounds) and max(grounds) < 70, (min(grounds), max(grounds)))
else:
    print("  (source data not present: skipping the checks that need it)")

# --- the file the app loads ---
path = PUBLIC / "survey-buildings.json"
out = json.load(open(path))["buildings"]
records = {r["id"]: r for r in json.load(open(CACHE / "records.json"))} if (CACHE / "records.json").exists() else None
check("runtime file is under 1 MB", path.stat().st_size < 1_000_000, path.stat().st_size)
x0, z0 = lonlat_to_scene(BBOX["west"], BBOX["north"]); x1, z1 = lonlat_to_scene(BBOX["east"], BBOX["south"])
bad = []
for rid, b in out.items():
    if not (1.5 <= b["h"] <= 150): bad.append((rid, "height", b["h"]))
    for part in b.get("parts", []):
        if "p" in part:
            if not (part["lo"] <= part["hi"] and math.hypot(part["p"][0], part["p"][1]) <= 0.95): bad.append((rid, "plane", part["p"]))
        elif not (1.5 <= part["h"] <= 150): bad.append((rid, "part height", part["h"]))
        for rings, flags in zip(part["r"], part["e"]):
            for ring, flag in zip(rings, flags):
                pts = np.array(ring).reshape(-1, 2)
                if len(pts) < 3 or len(flag) != len(pts) or not np.isfinite(pts).all(): bad.append((rid, "ring", len(pts)))
            if Polygon(np.array(rings[0]).reshape(-1, 2)).area < 1: bad.append((rid, "area"))
check("every measured height, plane, and outline is well formed", not bad, bad[:5])
if records:
    check("every measured building is one the app draws, and none is a tower or part", all(rid in records and not records[rid]["renderOnly"] for rid in out))
    from export_runtime import HAND_BUILT
    check("hand-built landmarks are not replaced", not (set(out) & HAND_BUILT))
    outside = []
    for rid, b in out.items():
        if "parts" not in b: continue
        foot = unary_union([make_valid(Polygon(r[0], r[1:])) for r in records[rid]["polygons"]]).buffer(1.0)
        for part in b["parts"]:
            for rings in part["r"]:
                shell, *holes = [np.array(r).reshape(-1, 2) for r in rings]
                poly = make_valid(Polygon(shell, holes))
                if poly.difference(foot).area > 2: outside.append(rid)
    check("measured roof regions stay inside their building's outline (courtyards stay open)", not outside, outside[:5])
    if (CACHE / "reconstruction.json").exists():
        recon = {b["id"]: b for b in json.load(open(CACHE / "reconstruction.json"))["buildings"]}
        check("buildings without reliable evidence are left to the app's ordinary drawing", all(rid not in out for rid, b in recon.items() if b["method"] == "fallback"))
        covered = [recon[rid]["coverage"] for rid in out]
        check("nothing is drawn from less than half an outline of roof evidence", min(covered) >= 0.5, min(covered))
print(f"{passed} survey checks passed" + (f", {failed} FAILED" if failed else "."))
sys.exit(1 if failed else 0)
