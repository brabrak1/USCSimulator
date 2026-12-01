"""Shared paths and coordinate conversions for the survey pipeline.

Three coordinate systems are involved:
  * survey:  NAD83(2011) / UTM zone 11N (EPSG:6340), meters east/north; heights NAVD88 meters
  * lon/lat: WGS84 degrees (what the app's GeoJSON files use)
  * scene:   the app's local meters (src/projection.js): x east, z SOUTH, origin at Tommy Trojan

Scene <-> lon/lat is the app's own simple formula, copied here exactly.
lon/lat <-> survey is done with pyproj (a proper map-projection library).
NAD83(2011) and WGS84 differ by about a meter in California depending on the
realization and epoch; pyproj treats them as equal here (no time-dependent
shift), so alignment is CHECKED against the data in check_alignment.py rather
than assumed.
"""
from pathlib import Path
import math
import numpy as np
from pyproj import Transformer

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source-data"
CACHE = SRC / "cache"
PUBLIC = ROOT / "public" / "data"
TERRAIN = SRC / "usc-3d" / "usc-terrain-2023-24-usgs-0.5m.tif"
AERIAL = SRC / "usc-3d" / "usc-aerial-2024-naip-rgb.tif"
COUNTY = SRC / "usc-3d" / "usc-buildings-2020.geojson"
LAZ = SRC / "usc-lidar" / "usc-lidar-2023-24.laz"

# Must match src/config.js
ORIGIN_LAT, ORIGIN_LON = 34.0205678, -118.2854346
BBOX = dict(north=34.0290, south=34.0125, west=-118.2920, east=-118.2800)
# The app's projection constants (src/projection.js). These are the app's own
# approximation of meters per degree; scene "meters" therefore differ from true
# meters by a fraction of a percent, which is why every conversion goes through
# longitude/latitude instead of subtracting a survey origin.
M_PER_DEG_LAT = 110540.0
M_PER_DEG_LON = 111320.0 * math.cos(ORIGIN_LAT * math.pi / 180)

_to_utm = Transformer.from_crs("EPSG:4326", "EPSG:6340", always_xy=True)
_to_lonlat = Transformer.from_crs("EPSG:6340", "EPSG:4326", always_xy=True)


def lonlat_to_scene(lon, lat):
    return (np.asarray(lon) - ORIGIN_LON) * M_PER_DEG_LON, -(np.asarray(lat) - ORIGIN_LAT) * M_PER_DEG_LAT


def scene_to_lonlat(x, z):
    return ORIGIN_LON + np.asarray(x) / M_PER_DEG_LON, ORIGIN_LAT - np.asarray(z) / M_PER_DEG_LAT


# Measured by check_alignment.py: in all five test areas the LiDAR roofs sit
# about 1.0 m east (and 0 m north) of where the app's outlines convert to.
# That is the size and direction expected from treating NAD83(2011) and WGS84
# as the same datum, so it is applied as one constant correction.
DATUM_SHIFT_EAST, DATUM_SHIFT_NORTH = 1.0, 0.0


def scene_to_utm(x, z):
    lon, lat = scene_to_lonlat(x, z)
    e, n = _to_utm.transform(lon, lat)
    return np.asarray(e) + DATUM_SHIFT_EAST, np.asarray(n) + DATUM_SHIFT_NORTH


def utm_to_scene(e, n):
    lon, lat = _to_lonlat.transform(np.asarray(e) - DATUM_SHIFT_EAST, np.asarray(n) - DATUM_SHIFT_NORTH)
    return lonlat_to_scene(lon, lat)
