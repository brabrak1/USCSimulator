"""The footsteps and landings in public/sounds, made from code (no recordings): small, round, padded pats with no click.
python scripts/make-step-sounds.py [output folder]     needs numpy, and ffmpeg on the path"""
import os, subprocess, sys
import numpy as np

SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/sounds')


def band(x, lo, hi):  # keeps lo..hi Hz, with gentle edges
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / lo) ** 4)), len(x))


def swell(t, rise, fall):  # up smoothly in `rise` seconds, then dying away: the smooth start is what makes it a pat, not a slap
    return np.where(t < rise, 0.5 - 0.5 * np.cos(np.pi * np.minimum(t, rise) / rise), np.exp(-(t - rise) / fall))


def pad(rng, take, length, note, dip, rise, fall, under, puff, lo, hi, puff_rise, puff_fall):
    t = np.arange(int(length * SR)) / SR
    note = note * STEPS[take % len(STEPS)] * rng.uniform(0.985, 1.015)
    pitch = note * (1 + dip * np.exp(-t / 0.016))  # a little "bup": it drops into a round, clear note
    turn = 2 * np.pi * np.cumsum(pitch) / SR
    body = (np.sin(turn) + 0.06 * np.sin(2 * turn)) * swell(t, rise, fall) + under * np.sin(turn / 2) * swell(t, rise * 1.3, fall * 1.2)  # and a soft one an octave under it
    breath = band(rng.standard_normal(len(t)), lo, hi) * swell(t, puff_rise, puff_fall)  # a puff of air, as from a soft slipper
    x = body / np.abs(body).max() + puff * breath / np.abs(breath).max()
    tail = int(0.03 * SR)
    x[-tail:] *= np.linspace(1, 0, tail)
    return x


STEPS = [1, 1.122, 0.944, 1.06, 0.89]  # each take a little higher or lower, so walking bobs along
KINDS = {  # name: (takes, peak level, pad's settings)
    'step-path': (5, 0.26, (0.22, 290, 0.3, 0.013, 0.03, 0.45, 0.05, 300, 1100, 0.016, 0.025)),
    'step-grass': (5, 0.25, (0.24, 235, 0.25, 0.017, 0.032, 0.5, 0.14, 300, 1300, 0.028, 0.038)),
    'land': (2, 0.42, (0.36, 215, 0.45, 0.014, 0.06, 0.6, 0.08, 250, 900, 0.02, 0.05)),
}
os.makedirs(OUT, exist_ok=True)
for name, (takes, peak, settings) in KINDS.items():
    for i in range(1, takes + 1):
        x = pad(np.random.default_rng(1000 * sum(map(ord, name)) + i), i - 1, *settings)
        x *= peak / np.abs(x).max()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '96k', f'{OUT}/{name}-{i}.m4a'],
                       input=x.astype(np.float32).tobytes(), check=True)
        print(f'{name}-{i}')
