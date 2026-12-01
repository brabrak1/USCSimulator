"""Step 2: checks that building outlines land on the LiDAR roofs.

For several well-separated areas, the app's footprints are slid around in
half-meter steps and compared with where the LiDAR actually shows smooth
raised surfaces (roofs). If the coordinate conversion is right, the best fit
is at (or within about a meter of) zero shift everywhere. A constant offset
would mean a datum problem; offsets that change across the map would mean a
rotation or scale problem.
Writes source-data/cache/alignment.json
"""
import json
import numpy as np
from grids import Grids, load_records
from common import CACHE

AREAS = {  # scene meters: x0, x1, z0, z1 (z grows southward)
    "central campus": (-150, 300, -200, 250),
    "USC Village (north)": (-120, 150, -680, -380),
    "west campus (engineering)": (-560, -250, -150, 250),
    "Coliseum / Exposition Park (south)": (-350, 300, 400, 900),
    "northeast neighborhood": (200, 560, -950, -600),
}
STEPS = np.arange(-12, 13)  # in half-meter cells: -6 m .. +6 m

def main():
    g = Grids()
    roof = (g.low > 2.5) & (g.spread < 1.0)  # raised and smooth: roof-like
    records = [r for r in load_records() if not r["renderOnly"]]
    out = {}
    for name, (x0, x1, z0, z1) in AREAS.items():
        chosen = [r for r in records if x0 < r["polygons"][0][0][0][0] < x1 and z0 < r["polygons"][0][0][0][1] < z1]
        if not chosen:
            continue
        score = np.zeros((len(STEPS), len(STEPS)))
        for r in chosen:
            w = g.window_for(r["polygons"], pad=16)
            sub = roof[w[0]:w[1], w[2]:w[3]]
            for i, dr in enumerate(STEPS):
                for j, dc in enumerate(STEPS):
                    m = g.mask(r["polygons"], w, shift=(dc, dr))
                    score[i, j] += (m & sub).sum() - (m & ~sub).sum()
        i, j = np.unravel_index(score.argmax(), score.shape)
        # shift in meters: east positive, north positive (rows grow southward)
        best = dict(east=float(STEPS[j] * g.cell), north=float(-STEPS[i] * g.cell))
        zero = score[len(STEPS) // 2, len(STEPS) // 2]
        out[name] = dict(buildings=len(chosen), best_shift_m=best, score_at_zero_vs_best=round(float(zero / score.max()), 4))
        print(f"{name:38s} {len(chosen):4d} buildings  best shift east {best['east']:+.1f} m, north {best['north']:+.1f} m  (zero shift scores {zero/score.max():.1%} of best)")
    json.dump(out, open(CACHE / "alignment.json", "w"), indent=1)

if __name__ == "__main__":
    main()
