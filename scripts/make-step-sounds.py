"""The footsteps and landings in public/sounds, made from code (no recordings): small, round, padded pats with no click.
Built the way Destroy UCLA builds its steps (scripts/game-sounds.py there): each ground is a tiny struck block, the sole
on it, and what lies loose on it, and every take is made equally loud so that only the game's mix decides.
python scripts/make-step-sounds.py [output folder]     needs numpy, and ffmpeg on the path"""
import os, subprocess, sys
import numpy as np

SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/sounds')


def band(x, lo, hi):  # keeps lo..hi Hz, with gentle edges
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / lo) ** 4)), len(x))


def peak(x):
    return x / np.abs(x).max()


def swell(t, at, rise, fall):  # from `at`, up smoothly in `rise` seconds, then dying away: the smooth start is what makes it a pat, not a slap
    u = t - at
    return np.where(u < 0, 0, np.where(u < rise, 0.5 - 0.5 * np.cos(np.pi * np.clip(u, 0, rise) / rise), np.exp(-(u - rise) / fall)))


def note(t, hz, dip, rise, fall, tones, under):  # a little "bup": it drops into a round note, with the block's own higher tones and one an octave under
    turn = 2 * np.pi * np.cumsum(hz * (1 + dip * np.exp(-t / 0.016))) / SR
    x = np.sin(turn) * swell(t, 0, rise, fall) + under * np.sin(turn / 2) * swell(t, 0, rise * 1.3, fall * 1.2)
    for k, (ratio, gain) in enumerate(tones):
        x += gain * np.sin(ratio * turn) * swell(t, 0, rise, fall / (1.4 + 0.5 * k))
    return peak(x)


def brush(rng, t, lo, hi, at, rise, fall):  # the sole rubbing on it
    return peak(band(rng.standard_normal(len(t)), lo, hi) * swell(t, at, rise, fall))


def crumbs(rng, t, n, lo, hi, first, last):  # grains or leaves shifting underfoot
    x = np.zeros(len(t))
    for at in np.sort(rng.uniform(first, last, n)):
        x += rng.uniform(0.3, 1) * np.sin(2 * np.pi * rng.uniform(lo, hi) * (t - at)) * swell(t, at, 0.002, rng.uniform(0.003, 0.008))
    return peak(x)


def concrete(rng, t, p):  # smooth and round
    return note(t, 290 * p, 0.3, 0.012, 0.03, [(2, 0.06)], 0.45) + 0.06 * brush(rng, t, 400, 1300, 0, 0.014, 0.022)


def brick(rng, t, p):  # a hollower, woodier "tok", and the toe a moment after the heel
    return note(t, 350 * p, 0.22, 0.008, 0.02, [(1.74, 0.34), (2.9, 0.12)], 0.25) + 0.3 * np.roll(note(t, 400 * p, 0.2, 0.008, 0.013, [(1.74, 0.3)], 0), int(0.05 * SR)) * (t >= 0.05) + 0.08 * brush(rng, t, 700, 2200, 0, 0.008, 0.014)


def asphalt(rng, t, p):  # lower and flatter, with a little grit
    return note(t, 230 * p, 0.25, 0.011, 0.024, [(1.6, 0.08)], 0.4) + 0.2 * brush(rng, t, 600, 2200, 0.004, 0.014, 0.024) + 0.08 * crumbs(rng, t, 9, 1200, 2600, 0.01, 0.075)


def dirt(rng, t, p):  # a deep soft pat, and earth crumbling
    return note(t, 180 * p, 0.35, 0.015, 0.03, [], 0.5) + 0.26 * brush(rng, t, 250, 900, 0.006, 0.02, 0.034) + 0.2 * crumbs(rng, t, 16, 450, 1300, 0.015, 0.12)


def leaves(rng, t, p):  # a padded foot in low plants: mostly rustle
    return 0.7 * note(t, 210 * p, 0.25, 0.017, 0.028, [], 0.5) + 0.34 * brush(rng, t, 900, 3000, 0, 0.022, 0.03) + 0.24 * brush(rng, t, 1100, 3400, 0.06, 0.022, 0.03) + 0.16 * crumbs(rng, t, 14, 1300, 3000, 0.01, 0.14)


def grass(rng, t, p):  # a soft pat and a double brush
    return note(t, 235 * p, 0.25, 0.017, 0.032, [], 0.5) + 0.2 * brush(rng, t, 400, 1700, 0, 0.022, 0.03) + 0.12 * brush(rng, t, 500, 2000, 0.05, 0.022, 0.032)


def land(rng, t, p):  # both feet down
    return note(t, 215 * p, 0.45, 0.014, 0.06, [(2, 0.06)], 0.6) + 0.08 * brush(rng, t, 250, 900, 0, 0.02, 0.05)


def heard(x):  # how loud the loudest 50 ms sound to an ear (A-weighted), in dB
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    a = 1.2589 * 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2))
    y = np.fft.irfft(np.fft.rfft(x) * a, len(x)) ** 2
    w = int(0.05 * SR)
    return 10 * np.log10(np.convolve(y, np.ones(w) / w).max())


STEPS = [1, 1.122, 0.944, 1.06, 0.89]  # each take a little higher or lower, so walking bobs along
KINDS = {  # name: (how, takes, seconds, loudness)
    'step-concrete': (concrete, 5, 0.22, -27.3), 'step-brick': (brick, 5, 0.22, -28), 'step-asphalt': (asphalt, 5, 0.22, -28),
    'step-dirt': (dirt, 5, 0.26, -28.5), 'step-leaves': (leaves, 5, 0.28, -29), 'step-grass': (grass, 5, 0.26, -28.7),
    'land': (land, 2, 0.36, -24.7),
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, (make, takes, seconds, loud) in KINDS.items():
        for i in range(takes):
            rng = np.random.default_rng(1000 * sum(map(ord, name)) + i)
            t = np.arange(int(seconds * SR)) / SR
            x = make(rng, t, STEPS[i % len(STEPS)] * rng.uniform(0.985, 1.015))
            tail = int(0.03 * SR)
            x[-tail:] *= np.linspace(1, 0, tail)
            x *= 10 ** ((loud - heard(x)) / 20)
            assert np.abs(x).max() < 0.9, name
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '96k', f'{OUT}/{name}-{i + 1}.m4a'],
                           input=x.astype(np.float32).tobytes(), check=True)
        print(name)
