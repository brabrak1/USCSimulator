"""Draws side-by-side checks for chosen buildings: aerial photo with outlines,
LiDAR heights, and the rebuilt roof model. Images go to source-data/diagnostics/.
Usage: python diagnose.py usc/DML usc/ADM ...   (after reconstruct.py)
"""
import json, sys
import numpy as np
import rasterio
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from grids import Grids, load_records
from common import CACHE, SRC, AERIAL, scene_to_utm

def main():
    g = Grids()
    records = {r["id"]: r for r in load_records()}
    results = {r["id"]: r for r in json.load(open(CACHE / "reconstruction.json"))["buildings"]}
    out = SRC / "diagnostics"; out.mkdir(exist_ok=True)
    aerial = rasterio.open(AERIAL)
    for rid in sys.argv[1:]:
        rec, res = records[rid], results[rid]
        w = g.window_for(rec["polygons"], pad=30)
        ext = [g.transform.c + w[2] * 0.5, g.transform.c + w[3] * 0.5, g.transform.f - w[1] * 0.5, g.transform.f - w[0] * 0.5]  # E0, E1, N0, N1
        fig, axes = plt.subplots(1, 3, figsize=(18, 6.5))
        win = rasterio.windows.from_bounds(ext[0], ext[2], ext[1], ext[3], aerial.transform)
        img = np.moveaxis(aerial.read(window=win, boundless=True), 0, -1)
        axes[0].imshow(img, extent=ext); axes[0].set_title(f"{rid} {rec.get('name') or ''}\naerial photo (May 2024) with the app's outline")
        low = g.low[w[0]:w[1], w[2]:w[3]]
        vmax = max(8, res.get("height", 10) + 2)
        im = axes[1].imshow(low, extent=ext, cmap="viridis", vmin=0, vmax=vmax); axes[1].set_title("LiDAR: height above ground (m)")
        plt.colorbar(im, ax=axes[1], fraction=0.046)
        axes[2].set_facecolor("#222"); axes[2].set_xlim(ext[0], ext[1]); axes[2].set_ylim(ext[2], ext[3]); axes[2].set_aspect("equal")
        cmap = plt.get_cmap("viridis")
        for part in res.get("parts", []):
            for rings in part["polygons"]:
                e, n = scene_to_utm(*np.array(rings[0]).T)
                color = cmap(min(1, part["h"] / vmax))
                axes[2].fill(e, n, color=color, ec="red" if "plane" in part else "white", lw=1.2)
                axes[2].text(np.mean(e), np.mean(n), f"{part['h']:.1f}" + ("/" if "plane" in part else ""), color="w", fontsize=7, ha="center")
        axes[2].set_title(f"model: {res['method']} {res.get('confidence','')} levels={res.get('levels','-')} sloped={res.get('sloped','-')}\ncoverage={res.get('coverage')} within1m={res.get('within_1m')}  {res.get('reason','')[:60]}")
        for ax in axes[:2]:
            for rings in rec["polygons"]:
                for ring in rings:
                    e, n = scene_to_utm(*np.array(ring + [ring[0]]).T)
                    ax.plot(e, n, color="yellow" if ax is axes[0] else "red", lw=1)
        fig.tight_layout(); name = rid.replace("/", "_") + ".png"
        fig.savefig(out / name, dpi=70); plt.close(fig); print(out / name)

if __name__ == "__main__":
    main()
