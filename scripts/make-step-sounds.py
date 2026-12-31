"""The footsteps and landings in public/sounds, made from code (no recordings): soft, rounded thumps with no click.
python scripts/make-step-sounds.py [output folder]     needs numpy, and ffmpeg on the path"""
import os, subprocess, sys
import numpy as np

SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/sounds')


def band(x, lo, hi):  # keeps lo..hi Hz, with gentle edges
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / lo) ** 4)), len(x))


def swell(t, rise, fall):  # up smoothly in `rise` seconds, then dying away: the smooth start is what makes it a thump, not a slap
    return np.where(t < rise, 0.5 - 0.5 * np.cos(np.pi * np.minimum(t, rise) / rise), np.exp(-(t - rise) / fall))


def thump(rng, length, start, end, rise, fall, brush, lo, hi, brush_rise, brush_fall):
    t = np.arange(int(length * SR)) / SR
    p = rng.uniform(0.92, 1.08)
    pitch = p * (end + (start - end) * np.exp(-t / 0.03))  # a dull note sinking as the foot settles
    turn = 2 * np.pi * np.cumsum(pitch) / SR
    body = (np.sin(turn) + 0.18 * np.sin(2 * turn)) * swell(t, rise, fall)
    rub = band(rng.standard_normal(len(t)), lo, hi * p) * swell(t, brush_rise, brush_fall)  # the sole on the ground
    x = body / np.abs(body).max() + brush * rub / np.abs(rub).max()
    tail = int(0.03 * SR)
    x[-tail:] *= np.linspace(1, 0, tail)
    return x


KINDS = {  # name: (takes, peak level, thump's settings)
    'step-path': (5, 0.62, (0.24, 185, 105, 0.009, 0.034, 0.16, 180, 850, 0.012, 0.03)),
    'step-grass': (5, 0.5, (0.26, 150, 90, 0.014, 0.036, 0.34, 250, 1500, 0.026, 0.045)),
    'land': (2, 0.85, (0.4, 165, 78, 0.008, 0.065, 0.2, 150, 800, 0.014, 0.06)),
}
os.makedirs(OUT, exist_ok=True)
for name, (takes, peak, settings) in KINDS.items():
    for i in range(1, takes + 1):
        x = thump(np.random.default_rng(1000 * sum(map(ord, name)) + i), *settings)
        x *= peak / np.abs(x).max()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '96k', f'{OUT}/{name}-{i}.m4a'],
                       input=x.astype(np.float32).tobytes(), check=True)
        print(f'{name}-{i}')
