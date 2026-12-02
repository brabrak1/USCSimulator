"""Writes src/landmarks/coliseum-shape.js: the Los Angeles Memorial Coliseum's
measured shape, from the 2023-24 LiDAR in the Coliseum data pack
(source-data/coliseum-2026-12-02, git-ignored; see LANDMARKS.md).

The bowl is partly shaped earth below the street, so its shape is read
directly from the last-return surface (not the ground model minus terrain,
which removes it). From the middle of the field, rays are cast every 1.25
degrees; along each ray:
  * the field edge: where the surface leaves the field level for good;
  * the seating rake: heights at 16 points from the field edge up to the top
    row, which ends where the surface either drops away (the outer wall) or
    jumps up (the tower on the south side, the peristyle at the east end);
  * the outer wall: where the surface comes back down to the street;
  * on the south side, the tower's top height and back face.
Each is smoothed round the bowl. Heights are meters above the street
(the pack's reference street level, 55.008 m NAVD88).
Run: survey/.venv/bin/python survey/export_coliseum.py
"""
import json
import numpy as np
from common import ROOT, utm_to_scene, scene_to_utm

PACK = ROOT / "source-data" / "coliseum-2026-12-02"
STREET = 55.008          # m NAVD88: the pack's reference street level
E0, N0, CELL = 380821.0, 3764671.0, 0.5
ANGLES = 288             # rays round the bowl
STEP = 0.5               # m along each ray
SAMPLES = 16             # points along the seating rake


def main():
    g = np.load(PACK / "derived-3d" / "surface-grids.npz")
    surface = g["last_return"].astype(float)
    surface[~np.isfinite(surface)] = np.nan
    surface -= STREET

    def height(x, z):
        e, n = scene_to_utm(x, z)
        c = ((np.asarray(e) - E0) / CELL).astype(int)
        r = ((N0 - np.asarray(n)) / CELL).astype(int)
        ok = (r >= 0) & (r < surface.shape[0]) & (c >= 0) & (c < surface.shape[1])
        out = np.full(np.shape(c), np.nan)
        out[ok] = surface[r[ok], c[ok]]
        return out

    # The field: everything more than 11 m below the street; its middle and long axis
    rows, cols = np.nonzero(surface < -11.0)
    x, z = utm_to_scene(E0 + (cols + 0.5) * CELL, N0 - (rows + 0.5) * CELL)
    cx, cz = float(x.mean()), float(z.mean())
    w, v = np.linalg.eigh(np.cov(np.vstack([x - cx, z - cz])))
    ax = v[:, np.argmax(w)]
    if ax[0] > 0:
        ax = -ax  # angle 0 points west, 90 north, 180 east, 270 south
    axis = float(np.arctan2(ax[1], ax[0]))
    field = float(np.median(surface[rows, cols]))
    L = np.array([np.cos(axis), np.sin(axis)])
    W = np.array([-np.sin(axis), np.cos(axis)])

    rs = np.arange(0, 210, STEP)
    out = []
    for k in range(ANGLES):
        a = 2 * np.pi * k / ANGLES
        d = L * np.cos(a) + W * np.sin(a)
        h = height(cx + d[0] * rs, cz + d[1] * rs)
        good = ~np.isnan(h)
        h = np.interp(rs, rs[good], h[good])  # gaps (no returns) filled from either side
        smooth = np.convolve(np.pad(h, 2, mode="edge"), np.ones(5) / 5, mode="valid")
        # Field edge: the surface stays above the field from here and climbs 3 m within 12 m
        n = len(rs)
        i_in = None
        # (a temporary stage or tent on the field is flat and ends: the seats keep climbing,
        # at least 9 m within 30 m, and never come back down to the field)
        for i in range(20, n - 70):
            if np.all(smooth[i:i + 60] > field + 0.8) and smooth[i + 60] > smooth[i] + 9:
                i_in = i
                break
        # Top of the seating: stop where the surface jumps up (a wall face) or falls away
        top, i_top = smooth[i_in], i_in
        for i in range(i_in + 1, n - 2):
            if smooth[i + 2] - smooth[i] > 3.0 or smooth[i] < top - 4.0:
                break
            if smooth[i] >= top:
                top, i_top = smooth[i], i
        kind = "wall"
        beyond = smooth[i_top + 1:i_top + 60]
        if beyond.size and beyond.max() > top + 5:
            kind = "tall"  # the tower or the peristyle stands behind the top row
        # Outer face: back down to within 3 m of the street, past anything tall
        i_out = i_top
        tall_top = None
        start = i_top + 1
        if kind == "tall":
            start = i_top + 1 + int(np.argmax(beyond))  # past the tallest point behind the top row
        for i in range(start, n):
            if smooth[i] < 3.0:
                i_out = i
                break
        if kind == "tall":
            tall_top = float(np.percentile(smooth[i_top + 1:i_out], 90))
        prof = [round(float(np.interp(rs[i_in] + (rs[i_top] - rs[i_in]) * t, rs, smooth)), 2) for t in np.linspace(0, 1, SAMPLES)]
        out.append(dict(r_in=float(rs[i_in]), r_top=float(rs[i_top]), r_out=float(rs[i_out]), top=float(top), kind=kind, tall=tall_top, prof=prof))

    # Smooth round the bowl (a running median, then a mean)
    def roundsmooth(vals, width=7):
        vals = np.asarray(vals, float)
        pad = np.concatenate([vals[-width:], vals, vals[:width]])
        med = np.array([np.median(pad[i:i + 2 * width + 1]) for i in range(len(vals))])
        pad = np.concatenate([med[-2:], med, med[:2]])
        return np.convolve(pad, np.ones(5) / 5, mode="valid")
    # The field edge is a smooth curve: smoothed harder than the rest (the wall round the field
    # is a continuous curve; the measured edge wobbles where tents or the apron's edge confuse it)
    r_in = roundsmooth(roundsmooth([o["r_in"] for o in out], 12), 12)
    r_top = roundsmooth([o["r_top"] for o in out])
    r_out = roundsmooth([o["r_out"] for o in out])
    top = roundsmooth([o["top"] for o in out])
    prof = np.array([o["prof"] for o in out])
    prof = np.stack([roundsmooth(prof[:, j]) for j in range(SAMPLES)], axis=1)
    tall = [o["tall"] for o in out]

    result = dict(
        center=[round(cx, 2), round(cz, 2)], axis=round(axis, 5), field=round(field, 2),
        angles=ANGLES,
        rIn=[round(float(v), 2) for v in r_in], rTop=[round(float(v), 2) for v in r_top], rOut=[round(float(v), 2) for v in r_out],
        top=[round(float(v), 2) for v in top],
        profile=[[round(float(v), 2) for v in row] for row in prof],
        tall=[None if t is None else round(t, 1) for t in tall],
    )
    text = ("// GENERATED by survey/export_coliseum.py from the 2023-24 LiDAR in the Coliseum data pack.\n"
            "// Do not edit by hand. Scene meters; heights above the street (55.008 m NAVD88).\n"
            "// angle k: direction (cos a) * axis + (sin a) * across, a = 2 pi k / angles; 0 = west, 90 = north,\n"
            "// 180 = east, 270 = south. rIn: field edge; rTop: top row; rOut: back to street level;\n"
            "// profile: seat heights at 16 points from rIn to rTop; tall: height of the tower or peristyle behind.\n"
            f"export const COLISEUM_SHAPE = {json.dumps(result, separators=(',', ':'))};\n")
    (ROOT / "src" / "landmarks" / "coliseum-shape.js").write_text(text)
    print("center", result["center"], "axis deg", round(np.degrees(axis), 2), "field", result["field"])
    for k in range(0, ANGLES, 24):
        print(f"{360 * k / ANGLES:5.0f} deg  in {r_in[k]:6.1f}  top {r_top[k]:6.1f} ({top[k]:5.1f} m)  out {r_out[k]:6.1f}  {out[k]['kind']} {tall[k]}")
    print("wrote", len(text), "bytes")


if __name__ == "__main__":
    main()
