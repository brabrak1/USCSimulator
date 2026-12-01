#!/bin/sh
# Rebuilds public/data/survey-buildings.json from the survey archives.
# Usage: sh survey/run.sh          (from the project folder)
# The app works without ever running this: the output file is already saved.
set -e
cd "$(dirname "$0")/.."
PY=survey/.venv/bin/python

# 1. Python environment (once)
if [ ! -x "$PY" ]; then
  python3 -m venv survey/.venv
  survey/.venv/bin/pip install -q --upgrade pip
  survey/.venv/bin/pip install -q -r survey/requirements.txt
fi
# 2. Extract the archives (once; the archives themselves are left untouched)
mkdir -p source-data/cache
[ -f source-data/usc-3d/README.md ] || unzip -q -o USC_Campus_3D_Data.zip -d source-data/usc-3d
[ -f source-data/usc-lidar/usc-lidar-2023-24.laz ] || unzip -q -o USC_Campus_LiDAR.zip -d source-data/usc-lidar
# 3. The app's current building records
node survey/export-records.mjs
cd survey
# 4. LiDAR points -> height grids (slow step; skipped when the cached grids are newer than the point cloud)
if [ ! -f ../source-data/cache/lidar_grids.npz ] || [ ../source-data/usc-lidar/usc-lidar-2023-24.laz -nt ../source-data/cache/lidar_grids.npz ]; then
  .venv/bin/python rasterize_lidar.py
fi
# 5-9. Alignment check, reconstruction, runtime file, report, manifest
.venv/bin/python check_alignment.py
.venv/bin/python reconstruct.py
.venv/bin/python export_runtime.py
[ -f ../public/data/aerial-overlay.jpg ] || .venv/bin/python make_aerial_overlay.py
.venv/bin/python report.py > /dev/null
.venv/bin/python manifest.py
.venv/bin/python check_survey.py
