"""Loads the terrain raster and the LiDAR height grids, and turns building
outlines (scene meters) into masks on that grid.

Pixel convention (GeoTIFF "area" rasters): pixel (row, col) covers
east  [west + col*cell, west + (col+1)*cell) and
north (north - (row+1)*cell, north - row*cell]; row 0 is the NORTH edge.
"""
import json
import numpy as np
import rasterio
from rasterio import features
from affine import Affine
from shapely.geometry import Polygon
from common import TERRAIN, CACHE, scene_to_utm, utm_to_scene


class Grids:
    def __init__(self):
        with rasterio.open(TERRAIN) as r:
            self.terrain = r.read(1)
            self.transform = r.transform
            self.nodata = r.nodata
        g = np.load(CACHE / "lidar_grids.npz")
        self.zmax, self.zlast_min, self.zlast_max = g["zmax"], g["zlast_min"], g["zlast_max"]
        self.count, self.multi = g["count"], g["multi"]
        self.cell = self.transform.a
        self.height, self.width = self.terrain.shape
        has = self.count > 0
        # Heights above the bare-earth terrain (so everything is ground-relative)
        self.top = np.where(has, self.zmax - self.terrain, np.nan).astype(np.float32)          # highest return
        self.low = np.where(np.isfinite(self.zlast_min), self.zlast_min - self.terrain, np.nan).astype(np.float32)  # deepest return
        # Spread between highest and deepest return in a cell: near 0 on a roof
        # or pavement, large in foliage and on wall edges
        self.spread = (self.top - self.low).astype(np.float32)

    def to_pixel(self, e, n):
        return (np.asarray(e) - self.transform.c) / self.cell, (self.transform.f - np.asarray(n)) / self.cell

    def scene_ring_to_pixel(self, ring):
        a = np.asarray(ring, float)
        e, n = scene_to_utm(a[:, 0], a[:, 1])
        col, row = self.to_pixel(e, n)
        return np.column_stack([col, row])

    def window_for(self, polygons, pad=6):
        """Pixel window (r0, r1, c0, c1) around scene polygons, clipped to the grid."""
        pts = np.vstack([self.scene_ring_to_pixel(rings[0]) for rings in polygons])
        c0, r0 = np.floor(pts.min(0)).astype(int) - pad
        c1, r1 = np.ceil(pts.max(0)).astype(int) + pad
        return max(r0, 0), min(r1, self.height), max(c0, 0), min(c1, self.width)

    def mask(self, polygons, window, shift=(0.0, 0.0)):
        """Cells whose CENTER lies inside the polygons (holes respected). shift in pixels (col, row)."""
        r0, r1, c0, c1 = window
        if r1 <= r0 or c1 <= c0:
            return np.zeros((0, 0), bool)
        shapes = []
        for rings in polygons:
            px = [self.scene_ring_to_pixel(r) + np.array(shift) - np.array([c0, r0]) for r in rings]
            poly = Polygon(px[0], px[1:])
            if not poly.is_valid:
                poly = poly.buffer(0)
            if not poly.is_empty:
                shapes.append(poly)
        if not shapes:
            return np.zeros((r1 - r0, c1 - c0), bool)
        return features.rasterize(shapes, out_shape=(r1 - r0, c1 - c0), transform=Affine.identity(), dtype="uint8").astype(bool)

    def pixel_to_scene(self, col, row):
        e = self.transform.c + np.asarray(col) * self.cell
        n = self.transform.f - np.asarray(row) * self.cell
        return utm_to_scene(e, n)


def load_records():
    return json.load(open(CACHE / "records.json"))
