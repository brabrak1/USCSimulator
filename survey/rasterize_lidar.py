"""Step 1: stream the LiDAR points into 0.5 m height grids (the spatial index).

The 54 million points never sit in memory at once: they are read in chunks
and reduced to a few numbers per half-meter cell, on exactly the same grid as
the terrain raster. Output: source-data/cache/lidar_grids.npz

Per cell:
  zmax       highest point (any return)                    -> tree tops, roof tops
  zlast_min  lowest "last return" (deepest the laser got)  -> roof under foliage, ground
  zlast_max  highest last return
  count      number of points
  multi      number of points that belong to pulses with several returns
             (foliage splits a pulse into several returns; a roof does not)
Noise classes 7 and 18 are left out. Class 2 (ground) and class 1
(unclassified: roofs AND vegetation) and 17 (bridge deck) are kept.
"""
import sys, time
import numpy as np
import laspy, rasterio
from common import LAZ, TERRAIN, CACHE

CHUNK = 3_000_000

def main():
    with rasterio.open(TERRAIN) as r:
        width, height, t = r.width, r.height, r.transform
    west, north, cell = t.c, t.f, t.a
    size = width * height
    zmax = np.full(size, -np.inf, np.float32)
    zlast_min = np.full(size, np.inf, np.float32)
    zlast_max = np.full(size, -np.inf, np.float32)
    count = np.zeros(size, np.uint16)
    multi = np.zeros(size, np.uint16)
    classes = {}
    start = time.time(); done = 0
    with laspy.open(LAZ) as f:
        total = f.header.point_count
        for chunk in f.chunk_iterator(CHUNK):
            cls = np.asarray(chunk.classification)
            for c, n in zip(*np.unique(cls, return_counts=True)): classes[int(c)] = classes.get(int(c), 0) + int(n)
            keep = (cls != 7) & (cls != 18)
            x = np.asarray(chunk.x)[keep]; y = np.asarray(chunk.y)[keep]; z = np.asarray(chunk.z)[keep].astype(np.float32)
            col = np.floor((x - west) / cell).astype(np.int64)
            row = np.floor((north - y) / cell).astype(np.int64)
            ok = (col >= 0) & (col < width) & (row >= 0) & (row < height)
            idx = (row[ok] * width + col[ok]); z = z[ok]
            rn = np.asarray(chunk.return_number)[keep][ok]; nr = np.asarray(chunk.number_of_returns)[keep][ok]
            np.maximum.at(zmax, idx, z)
            last = rn == nr
            np.minimum.at(zlast_min, idx[last], z[last])
            np.maximum.at(zlast_max, idx[last], z[last])
            count += np.bincount(idx, minlength=size).clip(0, 65535).astype(np.uint16)
            multi += np.bincount(idx[nr > 1], minlength=size).clip(0, 65535).astype(np.uint16)
            done += len(cls)
            print(f"\r{done/total:6.1%}  {time.time()-start:5.0f}s", end="", file=sys.stderr)
    shape = (height, width)
    CACHE.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(CACHE / "lidar_grids.npz", zmax=zmax.reshape(shape), zlast_min=zlast_min.reshape(shape),
                        zlast_max=zlast_max.reshape(shape), count=count.reshape(shape), multi=multi.reshape(shape),
                        classes=np.array(sorted(classes.items())))
    print(f"\npoints read: {done:,}; classes: {classes}; empty cells: {(count==0).mean():.2%}; mean points per cell: {count.mean():.1f}")

if __name__ == "__main__":
    main()
