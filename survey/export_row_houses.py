"""Writes src/landmarks/row-house-blocks.js: for each house along West 28th
Street (and the Moon apartments behind them on 27th), the building as a few
level-topped boxes, from the county/USC footprint and the 2023-24 LiDAR.

How: the footprint is filled with half-meter cells in campus-grid meters
(x north, z east: the street runs along z). Each cell gets the roof height
the LiDAR measured there (the highest last return, which reaches a roof under
overhanging trees). Cells are sorted into one-story (lower than LOW) and main
parts; then the largest rectangles that fit each part are taken until little
is left. Each rectangle records its eave (low percentile), its top (high
percentile) and how much of it slopes, so a pitched roof can be told from a
flat one. Small jogs in the footprint are left out.

This is a reviewed, deliberate use of the survey for these buildings only (see
LANDMARKS.md); the result is checked against the aerial photo by eye.
Run: survey/.venv/bin/python survey/export_row_houses.py
"""
import json, math
import numpy as np
from shapely.geometry import Polygon, Point
from shapely.validation import make_valid
from grids import Grids, load_records
from common import ROOT

HOUSES = ["way/426628705", "way/426628698", "usc/DCF", "usc/AEP", "way/426628684", "way/426628675",
          "way/408307246", "way/408307258", "usc/LCA", "way/408307244", "way/426628697", "usc/SCF",
          "way/426628691", "way/426628674", "usc/SAM", "way/426628692", "way/426628676",
          "way/426628802", "way/1146410861"]
CELL = 0.5          # m
LOW = 4.6           # m: roofs lower than this are one story
MIN_SIDE = 2.0      # m: narrower rectangles are left out
MIN_AREA = 9.0      # m2
LEFT = 0.08         # stop when less than this share of a part is uncovered
MAX_BOXES = 7
SLOPE = 0.22        # rise per meter above which a cell counts as sloping
A = 1.0814
C, S = math.cos(A), math.sin(A)


def to_scene(gx, gz):
    return gx * C + gz * S, -gx * S + gz * C


def to_grid(x, z):
    return x * C - z * S, x * S + z * C


def largest_rectangle(mask):
    """(area, r0, r1, c0, c1) of the largest all-True rectangle (rows r0..r1-1)."""
    rows, cols = mask.shape
    heights = np.zeros(cols, int)
    best = (0, 0, 0, 0, 0)
    for r in range(rows):
        heights = np.where(mask[r], heights + 1, 0)
        stack = []
        for c in range(cols + 1):
            h = heights[c] if c < cols else 0
            start = c
            while stack and stack[-1][1] >= h:
                start, sh = stack.pop()
                area = sh * (c - start)
                if area > best[0]:
                    best = (area, r - sh + 1, r + 1, start, c)
            stack.append((start, h))
    return best


def main():
    records = {r["id"]: r for r in load_records()}
    g = Grids()
    cover = g.zlast_max - g.terrain
    out = {}
    for rid in HOUSES:
        rec = records[rid]
        polys = [make_valid(Polygon(p[0], p[1:])) for p in rec["polygons"]]
        grid_pts = [to_grid(x, z) for poly in rec["polygons"] for x, z in poly[0]]
        gx0 = math.floor(min(p[0] for p in grid_pts)) - 1; gx1 = math.ceil(max(p[0] for p in grid_pts)) + 1
        gz0 = math.floor(min(p[1] for p in grid_pts)) - 1; gz1 = math.ceil(max(p[1] for p in grid_pts)) + 1
        nx, nz = int((gx1 - gx0) / CELL), int((gz1 - gz0) / CELL)
        inside = np.zeros((nx, nz), bool)
        height = np.full((nx, nz), np.nan)
        for i in range(nx):
            for j in range(nz):
                gx, gz = gx0 + (i + 0.5) * CELL, gz0 + (j + 0.5) * CELL
                x, z = to_scene(gx, gz)
                if not any(p.contains(Point(x, z)) for p in polys):
                    continue
                inside[i, j] = True
                col, row = g.scene_ring_to_pixel([[x, z]])[0]
                r, c = int(row), int(col)
                if 0 <= r < cover.shape[0] and 0 <= c < cover.shape[1]:
                    v = cover[r, c]
                    if not np.isfinite(v) or v < 0.5:
                        v = g.top[r, c]
                    height[i, j] = v if np.isfinite(v) else np.nan
        # Fill gaps with the median of the building, smooth a little
        filled = np.where(np.isnan(height), np.nanmedian(height[inside]), height)
        k = np.ones((3, 3)) / 9
        pad = np.pad(filled, 1, mode="edge")
        smooth = sum(pad[a:a + nx, b:b + nz] * k[a, b] for a in range(3) for b in range(3))
        gx_, gz_ = np.gradient(smooth, CELL)
        slope = np.hypot(gx_, gz_) > SLOPE
        low = inside & (smooth < LOW)
        main_part = inside & ~low
        boxes = []
        for name, part in (("main", main_part), ("low", low)):
            todo = part.copy()
            total = part.sum()
            while len(boxes) < MAX_BOXES and todo.sum() > max(LEFT * total, MIN_AREA / CELL ** 2):
                area, r0, r1, c0, c1 = largest_rectangle(todo)
                if (r1 - r0) * CELL < MIN_SIDE or (c1 - c0) * CELL < MIN_SIDE or area * CELL ** 2 < MIN_AREA:
                    break
                todo[r0:r1, c0:c1] = False
                h = filled[r0:r1, c0:c1]
                boxes.append(dict(part=name,
                                  x0=round(gx0 + r0 * CELL, 2), x1=round(gx0 + r1 * CELL, 2),
                                  z0=round(gz0 + c0 * CELL, 2), z1=round(gz0 + c1 * CELL, 2),
                                  eave=round(float(np.percentile(h, 15)), 1), mid=round(float(np.percentile(h, 50)), 1),
                                  top=round(float(np.percentile(h, 95)), 1),
                                  sloping=round(float(slope[r0:r1, c0:c1].mean()), 2)))
        covered = sum((b["x1"] - b["x0"]) * (b["z1"] - b["z0"]) for b in boxes)
        out[rid] = boxes
        print(rid, "footprint", round(float(inside.sum()) * CELL ** 2), "m2; boxes", len(boxes), "cover", round(covered), "m2:",
              "; ".join(f'{b["part"]} {b["x1"]-b["x0"]:.1f}x{b["z1"]-b["z0"]:.1f} eave {b["eave"]} top {b["top"]} slope {b["sloping"]}' for b in boxes))
    text = ("// GENERATED by survey/export_row_houses.py from the county/USC footprints and the 2023-24\n"
            "// LiDAR survey. Do not edit by hand. For each house: boxes in campus-grid meters (x north,\n"
            "// z east), with the roof's eave, middle and top heights measured over each box (meters above\n"
            "// the ground) and the share of it that slopes. part: 'main' or 'low' (one story).\n"
            f"export const ROW_HOUSE_BLOCKS = {json.dumps(out, separators=(',', ':'))};\n")
    (ROOT / "src" / "landmarks" / "row-house-blocks.js").write_text(text)
    print("wrote src/landmarks/row-house-blocks.js", len(text), "bytes")


if __name__ == "__main__":
    main()
