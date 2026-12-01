"""Step 3: measures every building and rebuilds its roof levels.

For each building record the app draws:
  1. find the half-meter cells inside its outline;
  2. keep cells that look like roof: raised (> 2 m) and smooth (the highest
     and deepest laser returns agree, which foliage and wall edges do not);
  3. large patches at ground level inside the outline are open courtyards;
  4. split the roof into regions that are each one continuous surface
     (a step in height or a change in slope direction starts a new region);
  5. small regions (roof equipment, parapets) are merged into their
     neighbors unless they stand well above them (towers);
  6. each region becomes either a flat roof at its median height or, when
     the points fit a tilted plane well, a sloped roof;
  7. region outlines are traced, simplified, and cut to the building outline.

All heights are above the bare-earth terrain under the building, so they can
be used directly on the app's flat ground.
Output: source-data/cache/reconstruction.json (full detail, with metrics)
"""
import json, sys, time
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse import csgraph
from rasterio import features
from affine import Affine
from shapely.geometry import shape, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid
from grids import Grids, load_records
from common import CACHE

P = dict(  # processing parameters (recorded in the manifest)
    min_roof_height=2.0,       # m above ground for a cell to count as roof
    max_spread=1.0,            # m between highest and deepest return in a roof cell
    courtyard_min_area=30.0,   # m2 of open ground inside an outline to count as a courtyard
    courtyard_min_width=2.5,   # m
    step=0.6,                  # m height jump between neighboring cells that separates regions
    slope_change=0.4,          # cells within half this slope difference (rise per meter) of a common slope form one face
    min_region_area=30.0,      # m2; smaller regions merge into neighbors...
    min_region_share=0.04,     # ...or this share of the building, whichever is smaller
    tower_min_area=9.0,        # m2: a small region is kept anyway if it stands
    tower_min_rise=3.0,        # this many m above its surroundings
    max_regions=14,
    flat_slope=0.08,           # below this rise per meter a roof is drawn flat
    max_slope=0.9,             # steeper than this (42 degrees) is not believed as a roof plane
    plane_min_area=25.0,       # m2 of measured cells needed to trust a tilted plane
    plane_max_rms=0.35,        # m; a sloped roof must fit its plane this well...
    plane_min_explained=0.85,  # ...or the plane must explain this share of the height variation
    plane_loose_rms=0.8,       #    with at most this much scatter (m)
    min_coverage=0.5,          # share of the outline that must show roof evidence
    simplify=1.2,              # m tolerance when simplifying traced region outlines
    simplify_final=0.5,        # m tolerance after cutting regions to the building outline
    terrace_below=0.7,         # if surfaces match fewer than this share of cells within 1 m, try terraces
    terrace_min_area=300.0,    # m2; only for large buildings
    terrace_step=2.0,          # m between terrace levels (more for very tall shapes)
    terrace_max_regions=24,
    min_cells=24,              # outlines smaller than this many cells (6 m2) are not measured
)
CELL_AREA = 0.25


def fill_nearest(values, valid):
    """Copies the nearest valid value into every invalid cell."""
    if valid.all() or not valid.any():
        return values
    idx = ndimage.distance_transform_edt(~valid, return_distances=False, return_indices=True)
    return values[tuple(idx)]


def components(candidates, h, step):
    """Connected groups of candidate cells, where neighbors must also be close in height."""
    rows, cols = h.shape
    index = np.arange(rows * cols).reshape(rows, cols)
    edges = []
    for a, b in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1, :], np.s_[1:, :])):
        ok = candidates[a] & candidates[b] & (np.abs(h[a] - h[b]) < step)
        edges.append(np.column_stack([index[a][ok], index[b][ok]]))
    edges = np.vstack(edges)
    graph = sparse.coo_matrix((np.ones(len(edges), bool), (edges[:, 0], edges[:, 1])), shape=(rows * cols, rows * cols))
    _, labels = csgraph.connected_components(graph, directed=False)
    labels = labels.reshape(rows, cols) + 1
    labels[~candidates] = 0
    return labels


def segment(h, inside, p):
    """Splits the roof into regions that are each one flat or evenly tilted surface.

    Every cell gets a slope (how fast the roof rises to the east and to the
    south, measured over a 2.5 m patch). Cells that share the most common
    slope are grouped first, then the next most common, and so on: all flat
    cells at one level, then each face of a pitched roof. Cells on steps and
    ridges, where the slope is meaningless, are handed to the best-fitting
    neighboring region at the end.
    """
    weight = ndimage.uniform_filter(inside.astype(np.float32), 5)
    smooth = ndimage.uniform_filter(np.where(inside, h, 0), 5) / np.maximum(weight, 1e-6)
    gy, gx = np.gradient(smooth, 0.5)
    usable = inside & (weight > 0.99)  # patches that hang over the outline give false slopes
    total = inside.sum() * CELL_AREA
    need = min(p["min_region_area"], max(6.0, total * p["min_region_share"]))
    labels = np.zeros(h.shape, np.int32)
    remaining = usable.copy()
    bins = np.arange(-1.5, 1.5001, 0.08)
    next_label = 1
    for _ in range(24):
        if remaining.sum() * CELL_AREA < need:
            break
        hist, _, _ = np.histogram2d(gx[remaining], gy[remaining], bins=[bins, bins])
        hist = ndimage.uniform_filter(hist, 3)
        ix, iy = np.unravel_index(hist.argmax(), hist.shape)
        px, py = bins[ix] + 0.04, bins[iy] + 0.04
        candidates = remaining & (np.hypot(gx - px, gy - py) < p["slope_change"] / 2)
        candidates = ndimage.binary_opening(candidates, structure=np.ones((3, 3), bool))
        if not candidates.any():
            remaining &= ~(np.hypot(gx - px, gy - py) < p["slope_change"] / 2)
            continue
        comp = components(candidates, h, p["step"])
        ids, counts = np.unique(comp[comp > 0], return_counts=True)
        for i, n in zip(ids, counts):
            area = n * CELL_AREA
            region = comp == i
            keep = area >= need
            if not keep and area >= p["tower_min_area"]:
                # Towers: small, but clearly above what surrounds them
                ring = ndimage.binary_dilation(region, iterations=4) & inside & ~region
                keep = ring.any() and np.median(h[region]) - np.median(h[ring]) >= p["tower_min_rise"]
            if keep:
                labels[region] = next_label
                next_label += 1
        remaining &= ~candidates
    # Second pass for rough roofs (equipment, louvers): what is left is grouped
    # by height alone, so a raised block still becomes its own level. First by
    # continuity (accepted only if the group really is one level), then, for
    # what remains, by 1.5 m height bands, so a tower cannot be chained to the
    # roof below it through stray returns off its walls.
    for banded in (False, True):
        left = inside & (labels == 0)
        if left.sum() * CELL_AREA < p["tower_min_area"]:
            break
        comp = components(left, np.floor(h / 1.5) * 1.5, 0.5) if banded else components(left, h, p["step"])
        ids, counts = np.unique(comp[comp > 0], return_counts=True)
        for i, n in zip(ids, counts):
            if n * CELL_AREA < p["tower_min_area"]:
                continue
            region = ndimage.binary_opening(comp == i, structure=np.ones((3, 3), bool))
            area = region.sum() * CELL_AREA
            if area < p["tower_min_area"]:
                continue
            if not banded and np.subtract(*np.percentile(h[region], [95, 5])) > 2.5:
                continue  # several levels chained together: leave for the banded pass
            keep = area >= need
            if not keep:
                ring = ndimage.binary_dilation(region, iterations=4) & inside & ~region
                keep = ring.any() and np.median(h[region]) - np.median(h[ring]) >= p["tower_min_rise"]
            if keep:
                labels[region] = next_label
                next_label += 1
    if next_label == 1:
        labels[inside] = 1
        return labels, labels.copy()
    # Keep the largest regions if there are too many
    ids, counts = np.unique(labels[labels > 0], return_counts=True)
    if len(ids) > p["max_regions"]:
        for i in ids[np.argsort(-counts)][p["max_regions"]:]:
            labels[labels == i] = 0
        ids = np.unique(labels[labels > 0])
    # Hand every leftover cell to the nearby region whose surface passes closest to it
    rows, cols = np.indices(h.shape)
    best = np.full(h.shape, np.inf, np.float32)
    choice = np.zeros(h.shape, np.int32)
    for i in ids:
        region = labels == i
        A = np.column_stack([cols[region], rows[region], np.ones(region.sum())]).astype(np.float64)
        with np.errstate(all="ignore"):
            coef, *_ = np.linalg.lstsq(A, h[region].astype(np.float64), rcond=None)
        predicted = coef[0] * cols + coef[1] * rows + coef[2]
        distance = ndimage.distance_transform_edt(~region)
        cost = np.abs(h - predicted) + 0.25 * distance + np.where(distance > 16, 1000, 0)
        better = cost < best
        best[better] = cost[better]; choice[better] = i
    far = best >= 1000  # nothing close: just take the nearest region
    if far.any():
        idx = ndimage.distance_transform_edt(labels == 0, return_distances=False, return_indices=True)
        choice[far] = labels[tuple(idx)][far]
    core = labels.copy()
    labels = np.where(labels > 0, labels, choice)
    labels[~inside] = 0
    return labels, core


def terraces(h, inside, band, p):
    """Labels cells by height band (every `band` meters), like contour lines."""
    stepped = np.floor(h / band) * band
    comp = components(inside, stepped, band / 2)
    ids, counts = np.unique(comp[comp > 0], return_counts=True)
    need = min(p["min_region_area"], max(6.0, inside.sum() * CELL_AREA * p["min_region_share"]))
    keep = ids[counts * CELL_AREA >= need]
    if len(keep) > p["terrace_max_regions"]:
        keep = ids[np.argsort(-counts)][: p["terrace_max_regions"]]
    if not len(keep):
        return inside.astype(np.int32)
    kept = np.isin(comp, keep)
    idx = ndimage.distance_transform_edt(~kept, return_distances=False, return_indices=True)
    labels = comp[tuple(idx)]
    labels[~inside] = 0
    return labels


def fit_plane(x, z, h):
    """Least-squares plane h = c + a*x + b*z, refit once without outliers. Returns (a, b, c, rms)."""
    A = np.column_stack([x, z, np.ones_like(x)]).astype(np.float64)
    h = h.astype(np.float64)
    # (numpy on macOS prints harmless floating-point warnings for this product)
    with np.errstate(all="ignore"):
        coef, *_ = np.linalg.lstsq(A, h, rcond=None)
        res = h - A @ coef
        ok = np.abs(res) < max(0.3, 2 * res.std())
        if ok.sum() >= 12:
            coef, *_ = np.linalg.lstsq(A[ok], h[ok], rcond=None)
            res = h[ok] - A[ok] @ coef
    return float(coef[0]), float(coef[1]), float(coef[2]), float(np.sqrt((res ** 2).mean()))


def clean(geom):
    """Repairs a shape if simplifying tangled it, and keeps only its areas."""
    if not geom.is_valid:
        geom = make_valid(geom)
    if geom.geom_type == "GeometryCollection":
        geom = unary_union([x for x in geom.geoms if x.geom_type in ("Polygon", "MultiPolygon")])
    return geom


def to_rings(geom):
    rings = []
    for poly in (geom.geoms if hasattr(geom, "geoms") else [geom]):
        if poly.is_empty or poly.geom_type != "Polygon" or poly.area < 3:
            continue
        rings.append([np.round(np.asarray(poly.exterior.coords)[:-1], 2).tolist()] +
                     [np.round(np.asarray(r.coords)[:-1], 2).tolist() for r in poly.interiors if Polygon(r).area >= 2])
    return rings


def merge_neighbors(parts, tolerance=0.4, slope_tolerance=0.08):
    """Joins touching regions that are really one surface: flat regions within
    `tolerance` meters of each other, or tilted regions on the same plane."""
    geoms = [clean(unary_union([make_valid(Polygon(r[0], r[1:])) for r in q["polygons"]])) for q in parts]
    def same(i, j):
        a, b = parts[i], parts[j]
        if ("plane" in a) != ("plane" in b):
            return False
        if "plane" not in a:
            return abs(a["h"] - b["h"]) < tolerance
        (ax, az, ac), (bx, bz, bc) = a["plane"], b["plane"]
        c = geoms[j].centroid
        return abs(ax - bx) < slope_tolerance and abs(az - bz) < slope_tolerance and abs((ac + ax * c.x + az * c.y) - (bc + bx * c.x + bz * c.y)) < tolerance
    group = list(range(len(parts)))
    def find(i):
        while group[i] != i:
            group[i] = group[group[i]]; i = group[i]
        return i
    for i in range(len(parts)):
        for j in range(i + 1, len(parts)):
            if same(i, j) and geoms[i].buffer(0.6).intersects(geoms[j]):
                group[find(i)] = find(j)
    merged = {}
    for i in range(len(parts)):
        merged.setdefault(find(i), []).append(i)
    out = []
    for members in merged.values():
        if len(members) == 1:
            out.append(parts[members[0]]); continue
        area = sum(parts[i]["area"] for i in members)
        mean = lambda key: sum(key(parts[i]) * parts[i]["area"] for i in members) / area
        rings = to_rings(clean(unary_union([geoms[i].buffer(0.35) for i in members]).buffer(-0.35).simplify(0.5)))
        if not rings:
            out.extend(parts[i] for i in members); continue
        part = dict(area=round(area, 1), h=round(mean(lambda q: q["h"]), 2), rms=round(max(parts[i]["rms"] for i in members), 3), polygons=rings)
        if "plane" in parts[members[0]]:
            part.update(plane=[round(mean(lambda q: q["plane"][k]), 4 if k < 2 else 3) for k in range(3)],
                        slope=round(mean(lambda q: q["slope"]), 3),
                        lo=min(parts[i]["lo"] for i in members), hi=max(parts[i]["hi"] for i in members))
        out.append(part)
    return out


def reconstruct(g, record, p=P):
    polygons = record["polygons"]
    w = g.window_for(polygons, pad=6)
    inside = g.mask(polygons, w)
    out = dict(id=record["id"], cells=int(inside.sum()))
    if inside.sum() < p["min_cells"]:
        return dict(out, method="fallback", reason="outline too small to measure or outside the survey")
    sl = np.s_[w[0]:w[1], w[2]:w[3]]
    low, top, spread, count = g.low[sl], g.top[sl], g.spread[sl], g.count[sl]
    terrain = g.terrain[sl]
    # Roof evidence: even the deepest laser return is well above the ground.
    # (Under a tree with no roof below, some pulses reach the ground instead.)
    roof = inside & np.isfinite(low) & (low > p["min_roof_height"])
    # "Smooth" roof cells, where highest and deepest returns agree, are the
    # trustworthy ones for measuring a surface. The rest are roof under
    # foliage, roof edges, or rooftop equipment.
    smooth_roof = roof & (spread < p["max_spread"])
    canopy = roof & ~smooth_roof
    ground = inside & np.isfinite(low) & (low < 1.5)
    width = max(1, int(round(p["courtyard_min_width"] / 0.5)))
    court = ndimage.binary_opening(ground, structure=np.ones((width, width), bool))
    lab, n = ndimage.label(court)
    if n:
        sizes = ndimage.sum(court, lab, np.arange(1, n + 1)) * CELL_AREA
        court = np.isin(lab, 1 + np.flatnonzero(sizes >= p["courtyard_min_area"]))
        court = ndimage.binary_dilation(court, iterations=1) & ground  # win back the rim lost by opening
    built = inside & ~court
    coverage = roof.sum() / max(built.sum(), 1)
    out.update(points=int(count[inside].sum()), coverage=round(float(coverage), 3),
               ground=round(float(np.median(terrain[inside])), 2),
               ground_range=round(float(np.ptp(terrain[inside])), 2),
               courtyard_m2=round(float(court.sum() * CELL_AREA), 1),
               under_foliage=round(float(canopy.sum() / max(inside.sum(), 1)), 3),
               smooth=round(float(smooth_roof.sum() / max(roof.sum(), 1)), 3))
    if built.sum() < p["min_cells"] or coverage < p["min_coverage"]:
        reason = "little or no roof found inside the outline (demolished, under construction, open structure, or hidden by trees)"
        return dict(out, method="fallback", reason=reason)

    h = fill_nearest(np.where(roof, low, 0).astype(np.float32), roof)
    h = np.where(roof, h, ndimage.median_filter(h, 3))
    rr, cc = np.nonzero(built)
    sx, sz = g.pixel_to_scene(w[2] + cc + 0.5, w[0] + rr + 0.5)
    X = np.zeros(h.shape); Z = np.zeros(h.shape); X[rr, cc] = sx; Z[rr, cc] = sz
    footprint = clean(unary_union([make_valid(Polygon(r[0], r[1:])) for r in polygons]))

    def build(labels, core, allow_planes):
        """Turns labeled regions into roof parts. Returns (parts, rms, share within 1 m)."""
        # Let every region spill a little past the outline so cutting to the
        # outline afterwards leaves crisp edges and no gaps
        grown = ndimage.binary_dilation(built, iterations=3) & ~court
        idx = ndimage.distance_transform_edt(labels == 0, return_distances=False, return_indices=True)
        spill = np.where(grown, labels[tuple(idx)], 0).astype(np.int32)
        parts, residual = [], []
        for i in np.unique(labels[built]):
            region = labels == i
            # The surface is measured from the region's clean core (cells grouped
            # by slope), not from the step and ridge cells handed to it afterwards
            measured = (core == i) & smooth_roof
            if measured.sum() < 12:
                measured = (core == i) & roof
            if measured.sum() < 12:
                measured = region & roof
            if measured.sum() < 4:
                measured = region
            hh = h[measured]
            part = dict(area=round(float(region.sum() * CELL_AREA), 1), h=round(float(np.median(hh)), 2))
            a, b, c, rms = fit_plane(X[measured], Z[measured], hh)
            slope = float(np.hypot(a, b))
            # A tilted roof is accepted when the points fit the plane closely, or
            # (for big roofs with dormers and equipment) when the plane explains
            # nearly all of the height variation
            explained = 1 - rms ** 2 / max(float(hh.var()), 1e-6)
            fits = rms <= p["plane_max_rms"] or (explained >= p["plane_min_explained"] and rms <= p["plane_loose_rms"])
            every = region & roof
            if allow_planes and p["flat_slope"] <= slope <= p["max_slope"] and fits and measured.sum() * CELL_AREA >= p["plane_min_area"]:
                part.update(plane=[round(a, 4), round(b, 4), round(c, 3)], slope=round(slope, 3), rms=round(rms, 3),
                            lo=round(float(np.percentile(hh, 1)), 2), hi=round(float(np.percentile(hh, 99)), 2))
                residual.append(h[every] - np.clip(c + a * X[every] + b * Z[every], part["lo"] - 0.5, part["hi"] + 0.5))
            else:
                part["rms"] = round(float(np.sqrt(((hh - np.median(hh)) ** 2).mean())), 3)
                residual.append(h[every] - np.median(hh))
            # Trace this region's outline (pixel corners -> scene meters) and cut it to the building outline
            shapes = [shape(s) for s, v in features.shapes((spill == i).astype(np.uint8), mask=spill == i, transform=Affine.identity()) if v == 1]
            polys = []
            for poly in shapes:
                def to_scene(ring):
                    a2 = np.asarray(ring.coords)
                    x, z = g.pixel_to_scene(w[2] + a2[:, 0], w[0] + a2[:, 1])
                    return np.column_stack([x, z])
                polys.append(Polygon(to_scene(poly.exterior), [to_scene(r) for r in poly.interiors]))
            # Simplified once as traced, and again after cutting to the building
            # outline (which brings back every small jog of that outline)
            geom = make_valid(make_valid(unary_union(polys).buffer(0.2).simplify(p["simplify"])).intersection(footprint)).simplify(p["simplify_final"])
            geom = clean(geom)
            rings = to_rings(geom)
            if rings:
                part["polygons"] = rings
                parts.append(part)
        if not parts:
            return [], 99.0, 0.0
        res = np.concatenate(residual)
        return merge_neighbors(parts), float(np.sqrt((res ** 2).mean())), float((np.abs(res) < 1.0).mean())

    labels, core = segment(h, built, p)
    parts, rms, within = build(labels, core, True)
    shape_kind = "surfaces"
    # Curved or very broken roofs (stadium bowls, domes) do not split into flat
    # and tilted surfaces. For those, fall back to level terraces a fixed
    # height apart, which follow any shape to within about a meter.
    if within < p["terrace_below"] and built.sum() * CELL_AREA >= p["terrace_min_area"]:
        band = max(p["terrace_step"], float(np.ptp(h[roof])) / (p["terrace_max_regions"] - 4))
        stepped = terraces(h, built, band, p)
        t_parts, t_rms, t_within = build(stepped, stepped, False)
        if t_parts and t_within > within + 0.1:
            parts, rms, within, shape_kind = t_parts, t_rms, t_within, "terraces"
    if not parts:
        return dict(out, method="fallback", reason="no usable roof region")
    parts.sort(key=lambda q: -q["area"])
    heights = np.array([q["h"] for q in parts]); areas = np.array([q["area"] for q in parts])
    main = float(heights[np.argsort(-areas)][0])
    detailed = len(parts) > 1 or "plane" in parts[0]
    smooth = out["smooth"]
    confidence = ("high" if coverage >= 0.8 and within >= 0.9 and smooth >= 0.7 else
                  "medium" if coverage >= 0.65 and within >= 0.75 and smooth >= 0.4 else "low")
    out.update(within_1m=round(within, 3), method="levels" if detailed else "height", shape=shape_kind, confidence=confidence, rms=round(rms, 3),
               levels=len(parts), sloped=sum("plane" in q for q in parts),
               height=round(float(max(q.get("hi", q["h"]) for q in parts)), 2), top=round(float(np.percentile(h[roof], 99.5)), 2), main_height=round(main, 2), parts=parts)
    return out


def main():
    g = Grids()
    records = load_records()
    only = set(sys.argv[1:])
    results, start = [], time.time()
    for n, record in enumerate(records):
        if only and record["id"] not in only:
            continue
        if record["renderOnly"]:
            continue  # towers and parts drawn on top of a footprint: the footprint itself is measured
        try:
            results.append(reconstruct(g, record))
        except Exception as error:  # one bad outline must not stop the rest
            results.append(dict(id=record["id"], method="fallback", reason=f"processing error: {error}"))
        if sys.stderr.isatty(): print(f"\r{n + 1}/{len(records)}  {time.time() - start:4.0f}s", end="", file=sys.stderr)
    if only:
        print(json.dumps([{k: v for k, v in r.items() if k != "parts"} | {"parts": [{k: v for k, v in q.items() if k != "polygons"} for q in r.get("parts", [])]} for r in results], indent=1))
        return
    json.dump(dict(parameters=P, buildings=results), open(CACHE / "reconstruction.json", "w"))
    from collections import Counter
    print("\n", Counter((r["method"], r.get("confidence")) for r in results))

if __name__ == "__main__":
    main()
