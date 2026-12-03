"""Writes src/landmarks/village-courtyards.js: for the five USC Village blocks
around the plaza, where the upper floors stand and where the open courtyard
decks are, plus the measured position of the clock tower's spire.

This is a deliberate, reviewed use of the survey for these five buildings
only (see LANDMARKS.md). USC's outlines give each block as one solid shape;
the LiDAR shows large flat areas about 6 m up inside each one (the courtyards
on top of the shops), which the solid shape hides.
Run: survey/.venv/bin/python survey/export_village.py
"""
import json
import numpy as np
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid
from grids import Grids, load_records
from common import CACHE, ROOT

BLOCKS = ["usc/MHC", "usc/CIC", "usc/CRC", "usc/NBC", "usc/MRC"]
DECK_BELOW = 10.0     # roof regions lower than this are courtyard decks, not building
MIN_DECK = 100.0      # m2; smaller low areas are ignored
MIN_WING = 3.0        # m; upper-floor slivers thinner than this are dropped
WING_BELOW = 17.5     # upper roofs lower than this are four-story wings (about 16 m), not the 19-20 m main roofs
ROOF_ABOVE = 21.0     # roof parts higher than this are gables, stair heads and the tower, not the main roof


def polygons(geom):
    geom = make_valid(geom)
    parts = geom.geoms if hasattr(geom, "geoms") else [geom]
    return [p for p in parts if p.geom_type == "Polygon" and p.area > 20]


def rings(poly):
    r = lambda ring: [[round(x, 1), round(z, 1)] for x, z in list(ring.coords)[:-1]]
    return [r(poly.exterior)] + [r(i) for i in poly.interiors if Polygon(i).area > 20]


def low_piece(g, rings):
    """True for a small piece of footprint whose LiDAR roof is below DECK_BELOW."""
    if Polygon(rings[0]).area >= MIN_DECK:
        return False
    w = g.window_for([rings], pad=0)
    top = g.top[w[0]:w[1], w[2]:w[3]]
    values = top[~np.isnan(top)]
    return values.size > 0 and float(np.median(values)) < DECK_BELOW


def main():
    records = {r["id"]: r for r in load_records()}
    recon = {b["id"]: b for b in json.load(open(CACHE / "reconstruction.json"))["buildings"]}
    g = Grids()
    out = {}
    for rid in BLOCKS:
        pieces = [p for p in records[rid]["polygons"] if Polygon(p[0]).area > 30]
        footprint = unary_union([make_valid(Polygon(p[0], p[1:])) for p in pieces])
        # Small detached pieces that the LiDAR shows are low (the garage stair and
        # lift kiosks beside Cowlings and Ilium, about 7 m under a canopy) are
        # one-story; without this they were too small to count as a deck and
        # became five-story towers.
        tall = unary_union([make_valid(Polygon(p[0], p[1:])) for p in pieces if not low_piece(g, p)])
        low = [make_valid(Polygon(r[0], r[1:])) for part in recon[rid]["parts"] if part["h"] < DECK_BELOW for r in part["polygons"]]
        decks = unary_union(low).buffer(0.8).buffer(-0.8).intersection(footprint)
        decks = unary_union([p for p in polygons(decks) if p.area >= MIN_DECK])
        upper = tall.difference(decks).buffer(-MIN_WING / 2).buffer(MIN_WING / 2, join_style=2).intersection(tall).simplify(1.2)
        upper = unary_union(polygons(upper))
        decks = footprint.difference(upper.buffer(0.05))
        # The upper floors are not all one height: some wings stop a floor
        # lower (about 16 m against the 19-20 m main roofs). Split those off,
        # then give every piece the area-weighted height of the roofs over it.
        roof_parts = [(make_valid(Polygon(r[0], r[1:])), part["h"]) for part in recon[rid]["parts"]
                      if DECK_BELOW <= part["h"] < ROOF_ABOVE for r in part["polygons"]]
        wings = unary_union([poly for poly, h in roof_parts if h < WING_BELOW])
        levels = []
        for piece in polygons(upper):
            low = piece.intersection(wings.buffer(0.8).buffer(-0.8)) if not wings.is_empty else Polygon()
            low = unary_union([p for p in polygons(low.buffer(-MIN_WING / 2).buffer(MIN_WING / 2, join_style=2).intersection(piece).simplify(1.2)) if p.area >= MIN_DECK])
            levels += polygons(low) + polygons(piece.difference(low.buffer(0.05)).simplify(1.2)) if not low.is_empty else [piece]
        levels = [p for p in levels if p.area >= MIN_DECK]
        def top_of(piece):
            weights = [(poly.intersection(piece).area, h) for poly, h in roof_parts]
            total = sum(a for a, _ in weights)
            return round(sum(a * h for a, h in weights) / total, 1) if total > 1 else None
        upper = unary_union(levels)
        heights = [part["h"] for part in recon[rid]["parts"] if part["h"] < DECK_BELOW and part["area"] >= MIN_DECK]
        out[rid] = dict(deck=round(float(np.mean(heights)), 1) if heights else None,
                        upper=[rings(p) for p in levels], tops=[top_of(p) for p in levels], decks=[rings(p) for p in polygons(decks.simplify(0.8))])
        print(rid, "footprint", round(footprint.area), "upper", round(upper.area), "tops", out[rid]["tops"], "decks", [round(p.area) for p in polygons(decks) if p.area >= MIN_DECK], "deck height", out[rid]["deck"])

    # The clock tower: the highest LiDAR returns over McCarthy Honors College
    rec = records["usc/MHC"]
    w = g.window_for(rec["polygons"], pad=10)
    top = g.top[w[0]:w[1], w[2]:w[3]]
    tall = np.nan_to_num(top, nan=0) > 26  # only the tower rises this far above the 19 m roofs
    rr, cc = np.nonzero(tall)
    x, z = g.pixel_to_scene(w[2] + cc + 0.5, w[0] + rr + 0.5)
    heights = top[tall]
    peak = int(np.argmax(heights))
    tower = dict(x=round(float(np.median(x)), 1), z=round(float(np.median(z)), 1), cells=int(tall.sum()),
                 spread=[round(float(np.ptp(x)), 1), round(float(np.ptp(z)), 1)], highest=round(float(heights.max()), 1),
                 peak=[round(float(x[peak]), 1), round(float(z[peak]), 1)])
    print("clock tower:", tower)

    text = ("// GENERATED by survey/export_village.py from the 2023-24 LiDAR survey. Do not edit by hand.\n"
            "// For each USC Village block: `upper` = where the upper floors stand, `decks` = the open\n"
            "// courtyards on top of the ground-floor shops, `deck` = their height in meters.\n"
            "// Outlines are [[outer ring, ...hole rings], ...] in scene meters ([x, z] pairs).\n"
            f"export const VILLAGE_COURTYARDS = {json.dumps(out, separators=(',', ':'))};\n\n"
            "// Where the LiDAR's highest returns over McCarthy Honors College are: the clock tower\n"
            f"export const VILLAGE_TOWER_MEASURED = {json.dumps(tower)};\n")
    (ROOT / "src" / "landmarks" / "village-courtyards.js").write_text(text)
    print("wrote src/landmarks/village-courtyards.js", len(text), "bytes")

if __name__ == "__main__":
    main()
