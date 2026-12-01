"""Optional: resamples the aerial photo onto the app's map area so it can be
laid over the ground for inspection (open the app with ?aerial in the address).
Each output pixel is converted scene -> survey coordinates and takes the
nearest photo pixel; nothing is sharpened or enlarged (0.6 m per pixel, as shot).
Output: public/data/aerial-overlay.jpg
"""
import numpy as np
import rasterio
from PIL import Image
from common import AERIAL, PUBLIC, BBOX, lonlat_to_scene, scene_to_utm

STEP = 0.6  # scene meters per output pixel (the photo's own resolution)

def main():
    x0, z0 = lonlat_to_scene(BBOX["west"], BBOX["north"])
    x1, z1 = lonlat_to_scene(BBOX["east"], BBOX["south"])
    xs = np.arange(float(x0) + STEP / 2, float(x1), STEP)
    zs = np.arange(float(z0) + STEP / 2, float(z1), STEP)
    X, Z = np.meshgrid(xs, zs)
    e, n = scene_to_utm(X.ravel(), Z.ravel())
    with rasterio.open(AERIAL) as r:
        rgb = r.read()
        col = np.floor((e - r.transform.c) / r.transform.a).astype(int).clip(0, r.width - 1)
        row = np.floor((r.transform.f - n) / -r.transform.e).astype(int).clip(0, r.height - 1)
    image = np.moveaxis(rgb[:, row, col].reshape(3, len(zs), len(xs)), 0, -1)
    path = PUBLIC / "aerial-overlay.jpg"
    Image.fromarray(image).save(path, quality=72, optimize=True)
    print(f"{path.name}: {len(xs)} x {len(zs)} px, {path.stat().st_size/1024:.0f} KB")

if __name__ == "__main__":
    main()
