"""Step 5: compares everything and writes the reports.

  * matches the county building outlines (2008-2020) to the app's buildings by
    overlap, allowing one-to-many and many-to-one;
  * flags conflicts: buildings with little roof in the 2023-24 LiDAR, county
    outlines the app has no building for, and big height disagreements;
  * checks the tree inventory against the LiDAR canopy;
  * writes survey/REPORT.md (summary), source-data/reports/building-lookup.json
    (one row per building) and source-data/reports/conflicts.json.
County outlines are used only for these comparisons; none are copied into the app.
"""
import json, re
from collections import Counter, defaultdict
import numpy as np
from rasterio import features
from affine import Affine
from shapely.geometry import shape, Polygon
from shapely.validation import make_valid
from scipy import ndimage
from grids import Grids, load_records
from common import CACHE, SRC, COUNTY, PUBLIC, ROOT, BBOX, lonlat_to_scene, scene_to_utm
from export_runtime import HAND_BUILT, decide

MATCH_SHARE = 0.3   # overlap, as a share of either outline, that counts as a match
HEIGHT_CONFLICT = 5.0  # m difference between county and LiDAR heights worth a look


def label_grid(g, polygons_by_index):
    """Paints outline number i+1 into a grid (later outlines overwrite earlier ones)."""
    shapes = []
    for i, polygons in polygons_by_index:
        for rings in polygons:
            px = [g.scene_ring_to_pixel(r) for r in rings]
            poly = make_valid(Polygon(px[0], px[1:]))
            if not poly.is_empty:
                shapes.append((poly, i + 1))
    return features.rasterize(shapes, out_shape=(g.height, g.width), transform=Affine.identity(), dtype="int32")


def main():
    g = Grids()
    records = load_records()
    results = {b["id"]: b for b in json.load(open(CACHE / "reconstruction.json"))["buildings"]}
    footprints = [r for r in records if not r["renderOnly"]]
    x0, z0 = lonlat_to_scene(BBOX["west"], BBOX["north"]); x1, z1 = lonlat_to_scene(BBOX["east"], BBOX["south"])

    # County outlines, converted lon/lat -> scene the same way the app's data is
    county = []
    for f in json.load(open(COUNTY))["features"]:
        geom = f["geometry"]
        polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
        scene = [[np.column_stack(lonlat_to_scene(*np.array(ring).T[:2])).tolist() for ring in poly] for poly in polys]
        cx, cz = np.mean(scene[0][0], axis=0)
        county.append(dict(id=f["properties"]["BLD_ID"], date=str(f["properties"]["DATE_"])[:4], height=f["properties"]["height_m"],
                           polygons=scene, in_scene=bool(x0 <= cx <= x1 and z0 <= cz <= z1)))
    in_scene = [c for c in county if c["in_scene"]]

    rec_grid = label_grid(g, list(enumerate(r["polygons"] for r in footprints)))
    cty_grid = label_grid(g, [(i, c["polygons"]) for i, c in enumerate(county)])
    both = (rec_grid > 0) & (cty_grid > 0)
    pairs, counts = np.unique(np.column_stack([rec_grid[both], cty_grid[both]]), axis=0, return_counts=True)
    rec_area = np.bincount(rec_grid.ravel(), minlength=len(footprints) + 1)
    cty_area = np.bincount(cty_grid.ravel(), minlength=len(county) + 1)
    rec_to_cty, cty_to_rec = defaultdict(list), defaultdict(list)
    for (ri, ci), n in zip(pairs, counts):
        if n / rec_area[ri] >= MATCH_SHARE or n / cty_area[ci] >= MATCH_SHARE:
            rec_to_cty[ri - 1].append(ci - 1); cty_to_rec[ci - 1].append(ri - 1)

    # County outlines with no app building: is there roof in the LiDAR?
    roof = np.isfinite(g.low) & (g.low > 2.0)
    conflicts = dict(app_buildings_with_little_roof=[], county_outlines_without_app_building=[], height_disagreements=[], other=[])
    county_index = {id(c): i for i, c in enumerate(county)}
    unmatched_standing = unmatched_gone = 0
    for i, c in enumerate(county):
        if not c["in_scene"] or i in cty_to_rec:
            continue
        cells = cty_grid == i + 1
        area = cells.sum() * 0.25
        share = float(roof[cells].mean()) if cells.any() else 0.0
        if area >= 40 and share >= 0.6:
            unmatched_standing += 1
            cx, cz = np.mean(c["polygons"][0][0], axis=0)
            conflicts["county_outlines_without_app_building"].append(dict(county_id=c["id"], date=c["date"], area_m2=round(area), county_height=c["height"],
                                                                       lidar_height=round(float(np.median(g.low[cells & roof])), 1), scene_x=round(float(cx)), scene_z=round(float(cz))))
        else:
            unmatched_gone += 1

    lookup, shapes_count = [], Counter()
    category = Counter()
    for i, r in enumerate(footprints):
        b = results.get(r["id"], dict(method="fallback", reason="not processed"))
        matched = [county[j] for j in rec_to_cty.get(i, [])]
        hand = r["id"] in HAND_BUILT
        kind = decide(b)
        how = ("hand-built landmark (survey used to check it)" if hand else
               "measured roof levels" if kind == "L" else "measured height, simple roof" if kind == "H" else "unchanged fallback")
        category[how] += 1
        row = dict(id=r["id"], code=r.get("code"), name=r.get("name"), source=r["source"], drawn_as=how,
                   confidence=b.get("confidence"), method=b.get("method"), shape=b.get("shape"), reason=b.get("reason"),
                   height_before=r["height"], height_measured=b.get("height"), top=b.get("top"), main_height=b.get("main_height"), levels=b.get("levels"), sloped=b.get("sloped"),
                   ground_elevation_navd88=b.get("ground"), ground_range=b.get("ground_range"), lidar_points=b.get("points"),
                   coverage=b.get("coverage"), smooth_share=b.get("smooth"), within_1m=b.get("within_1m"), rms=b.get("rms"),
                   courtyard_m2=b.get("courtyard_m2"), under_foliage=b.get("under_foliage"),
                   county_ids=[c["id"] for c in matched], county_dates=sorted({c["date"] for c in matched}),
                   county_heights=[c["height"] for c in matched],
                   parts_drawn_on_top=[x["id"] for x in records if x.get("partOf") == r["id"]])
        lookup.append(row)
        if b.get("method") == "fallback" and "little or no roof" in b.get("reason", ""):
            conflicts["app_buildings_with_little_roof"].append({k: row[k] for k in ("id", "code", "name", "coverage", "under_foliage", "county_dates")})
        elif b.get("method") == "fallback":
            conflicts["other"].append({k: row[k] for k in ("id", "name", "reason")})
        if len(matched) == 1 and len(cty_to_rec[county.index(matched[0])]) == 1 and b.get("height") and matched[0]["height"]:
            diff = b["main_height"] - matched[0]["height"]
            if abs(diff) >= HEIGHT_CONFLICT:
                conflicts["height_disagreements"].append(dict(id=r["id"], name=r.get("name"), lidar_main_height=b["main_height"], county_height=matched[0]["height"], county_date=matched[0]["date"]))

    relation = Counter()
    for i in range(len(footprints)):
        cs = rec_to_cty.get(i, [])
        if not cs: relation["app building with no county outline"] += 1
        elif len(cs) > 1: relation["one app building = several county outlines"] += 1
        elif len(cty_to_rec[cs[0]]) > 1: relation["several app buildings = one county outline"] += 1
        else: relation["one to one"] += 1

    # Trees: LiDAR canopy top within 2.5 m of each inventory tree vs the recorded height class
    trees = json.load(open(PUBLIC / "usc-trees.geojson"))["features"]
    canopy = ndimage.maximum_filter(np.nan_to_num(g.top, nan=0.0), size=11)  # 5 m window
    tree_stats = Counter(); deltas = []
    for t in trees:
        m = re.match(r"\s*(\d+)\s*-\s*(\d+)", str(t["properties"].get("height", "")))
        if not m or "vacant" in str(t["properties"].get("species", "")).lower():
            continue
        lon, lat = t["geometry"]["coordinates"][:2]
        e, n = scene_to_utm(*lonlat_to_scene(lon, lat))
        col, row_ = g.to_pixel(e, n)
        col, row_ = int(col), int(row_)
        if not (0 <= row_ < g.height and 0 <= col < g.width):
            continue
        top = float(canopy[row_, col]); lo, hi = int(m[1]) * 0.3048, int(m[2]) * 0.3048
        if top < 2: tree_stats["no canopy found (removed, very young, or misplaced)"] += 1
        elif top < lo - 2: tree_stats["shorter than its recorded class"] += 1
        elif top > hi + 2: tree_stats["taller than its recorded class (or under a taller neighbor or building)"] += 1
        else: tree_stats["within its recorded class (2 m tolerance)"] += 1
        deltas.append(top - (lo + hi) / 2)

    out = SRC / "reports"; out.mkdir(exist_ok=True)
    json.dump(lookup, open(out / "building-lookup.json", "w"), indent=1)
    json.dump(conflicts, open(out / "conflicts.json", "w"), indent=1)
    alignment = json.load(open(CACHE / "alignment.json"))
    conf = Counter((row["drawn_as"], row["confidence"]) for row in lookup)
    terr = sum(1 for row in lookup if row["shape"] == "terraces" and row["drawn_as"] == "measured roof levels")
    runtime = json.load(open(PUBLIC / "survey-buildings.json"))["buildings"]
    L = []
    L.append("# Survey reconstruction report\n\nGenerated by `survey/run.sh`. Do not edit by hand.\n")
    L.append("## Alignment (after the coordinate conversion)\n\nBest remaining shift of the app's outlines against LiDAR roofs, per area. Zero means the outlines already sit on the roofs.\n")
    L.append("| Area | Buildings | East (m) | North (m) |\n|---|---|---|---|")
    for name, a in alignment.items():
        L.append(f"| {name} | {a['buildings']} | {a['best_shift_m']['east']:+.1f} | {a['best_shift_m']['north']:+.1f} |")
    L.append("\n## Buildings\n")
    L.append(f"- Building records in the app: **{len(records)}** = {len(footprints)} footprints + {len(records) - len(footprints)} towers/parts drawn on top of a footprint.")
    L.append("- What the survey could support for each footprint. **None of this is drawn by default**: the app only uses the survey for buildings listed in `SURVEY_HEIGHTS` or `SURVEY_ROOFS` in `src/config.js`, after a person has reviewed them. The confidence labels are the pipeline's own estimate and are not a reason to opt a building in.")
    for how in ("measured roof levels", "measured height, simple roof", "hand-built landmark (survey used to check it)", "unchanged fallback"):
        by = ", ".join(f"{conf[(how, c)]} {c}" for c in ("high", "medium", "low") if conf[(how, c)])
        L.append(f"  - {how}: **{category[how]}**" + (f" (confidence: {by})" if by else ""))
    L.append(f"- Roof regions available: {sum(len(v.get('parts', [])) for v in runtime.values())}, of which {sum(1 for v in runtime.values() for p in v.get('parts', []) if 'p' in p)} are tilted planes. {terr} buildings use level terraces because their roofs are curved or too broken for flat and tilted surfaces.")
    L.append(f"- Towers/parts from OpenStreetMap that WOULD be replaced if their building were opted in to survey roof levels (review each one first; this is how the Medicine Crow Center lost its tower): {sum(1 for r in records if r['renderOnly'] and r.get('partOf') in runtime and 'parts' in runtime[r['partOf']])}.")
    L.append(f"- Newly added buildings: **0**. County outlines are not copied into the app (see conflicts below).\n")
    L.append("## County outlines (2008-2020) against the app's buildings\n")
    L.append(f"- County outlines in the file: {len(county)}; inside the app's map area: {len(in_scene)}.")
    L.append(f"- County outlines matched to an app building: **{sum(1 for i, c in enumerate(county) if c['in_scene'] and i in cty_to_rec)}**.")
    for k, v in relation.most_common():
        L.append(f"  - {k}: {v}")
    L.append(f"- County outlines with no app building: {unmatched_standing} still show a roof in the 2023-24 LiDAR (possible missing buildings, listed in conflicts.json); {unmatched_gone} show no roof or are tiny (sheds, demolished).")
    L.append("\n## Conflicts needing a human look\n")
    L.append(f"- App buildings with little or no roof in the LiDAR: **{len(conflicts['app_buildings_with_little_roof'])}** (kept as they were, not deleted).")
    L.append(f"- County outlines with a standing roof but no app building: **{len(conflicts['county_outlines_without_app_building'])}**.")
    L.append(f"- Buildings where LiDAR and county heights differ by {HEIGHT_CONFLICT:.0f} m or more (one-to-one matches only): **{len(conflicts['height_disagreements'])}**.")
    L.append(f"- Other (too small to measure, outside the survey): {len(conflicts['other'])}.")
    L.append("\nNamed campus buildings among them:\n")
    for c in conflicts["app_buildings_with_little_roof"]:
        if c.get("code"):
            L.append(f"- {c['code']} {c['name']}: roof found over {c['coverage']:.0%} of the outline")
    L.append("\n## Landmarks: survey measurements, for reference only\n\nHand-built landmark models keep their photo-based dimensions. These numbers are evidence to weigh, not corrections that were applied.\n\n| Building | Height before (m) | Highest roof region (m) | Highest LiDAR roof returns (m) | LiDAR main roof (m) | Roof regions | Tilted | Courtyard (m2) | Match within 1 m | Drawn as |\n|---|---|---|---|---|---|---|---|---|---|")
    by_id = {row["id"]: row for row in lookup}
    for rid in ("usc/DML", "usc/ADM", "usc/LVL", "usc/TCC", "usc/MHC", "usc/CIC", "usc/CRC", "usc/NBC", "usc/MRC", "usc/HER", "usc/CLS"):
        row = by_id.get(rid)
        if row:
            L.append(f"| {row['code']} {row['name'][:40]} | {row['height_before']} | {row['height_measured']} | {row['top']} | {row['main_height']} | {row['levels']} | {row['sloped']} | {row['courtyard_m2']} | {row['within_1m']} | {row['drawn_as']} |")
    L.append("\n## Trees: inventory against LiDAR canopy\n")
    total = sum(tree_stats.values())
    L.append(f"{total} inventory trees with a recorded height class were compared with the highest LiDAR return within 2.5 m. Nothing in the tree data was changed.\n")
    for k, v in tree_stats.most_common():
        L.append(f"- {k}: {v} ({v / total:.0%})")
    L.append(f"\nMedian difference, LiDAR minus the middle of the recorded class: {np.median(deltas):+.1f} m.")
    (ROOT / "survey" / "REPORT.md").write_text("\n".join(L) + "\n")
    print("\n".join(L))

if __name__ == "__main__":
    main()
