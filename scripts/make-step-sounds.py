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


def rustle(rng, t, n, lo, hi, first, last):  # dry leaves: the same, but each a scrap of noise rather than a note
    grains = np.zeros(len(t))
    for at in rng.uniform(first, last, n):
        grains = np.maximum(grains, rng.uniform(0.2, 1) * swell(t, at, 0.003, rng.uniform(0.003, 0.009)))
    return peak(band(rng.standard_normal(len(t)), lo, hi) * grains)


# Each ground has its own shape as well as its own note, so they are told apart at once:
def concrete(rng, t, p):  # a tiny bubble, "pip": it rises rather than hits, swelling in and out, with a breath of air round it
    pitch = p ** 0.45 * (350 + 150 * (1 - np.exp(-t / 0.035)))  # low, a small rise, and takes close in pitch: it is heard hundreds of times
    x = np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.where(t < 0.024, np.sin(np.pi / 2 * np.clip(t / 0.024, 0, 1)) ** 2, np.exp(-(t - 0.024) / 0.018))
    return peak(x) + 0.14 * brush(rng, t, 1200, 3000, 0, 0.03, 0.035)


def brick(rng, t, p):  # a hollow, high "tok-tok": heel, then toe
    def tok(hz):
        return note(t, hz, 0.12, 0.006, 0.013, [(1.74, 0.45), (2.9, 0.16)], 0)
    late = int(0.075 * SR)
    toe = np.concatenate([np.zeros(late), tok(760 * p)[:-late]])
    return tok(610 * p) + 0.6 * toe


def asphalt(rng, t, p):  # a short gritty scuff, "tsch", over a low pat
    grit = np.repeat(rng.uniform(0.15, 1, len(t) // 150 + 1), 150)[:len(t)]  # uneven, as small stones are
    grit = np.convolve(grit, np.hanning(120) / np.hanning(120).sum(), 'same')
    return 0.5 * note(t, 190 * p, 0.2, 0.01, 0.02, [], 0.3) + 0.8 * peak(brush(rng, t, 900, 2600, 0.004, 0.016, 0.026) * grit)


def dirt(rng, t, p):  # a deep thud, then crumbling: "dup-krr"
    return 0.8 * note(t, 135 * p, 0.6, 0.014, 0.04, [(2, 0.25)], 0.3) + 0.75 * crumbs(rng, t, 34, 350, 1000, 0.03, 0.2) + 0.25 * brush(rng, t, 250, 800, 0.03, 0.03, 0.05)


def leaves(rng, t, p):  # hardly a note: a long, crisp crackle
    return 0.18 * note(t, 210 * p, 0.25, 0.017, 0.028, [], 0.5) + 0.9 * rustle(rng, t, 15, 2400, 4600, 0.0, 0.25)


def grass(rng, t, p):  # one long, open swish that flows through: low, then airy, then settling, "fwshhh"
    x = np.zeros(len(t))
    for lo, hi, at, rise, fall, gain in ((500, 1300, 0, 0.07, 0.06, 0.5), (1100, 2600, 0.02, 0.09, 0.07, 0.8), (2200, 5000, 0.05, 0.1, 0.08, 0.6), (900, 2200, 0.16, 0.09, 0.07, 0.3)):
        u = np.clip((t - at) / rise, 0, None)
        x += gain * peak(band(rng.standard_normal(len(t)), lo * p, hi * p)) * np.where(u < 1, np.sin(np.pi / 2 * u) ** 2, np.exp(-np.clip(t - at - rise, 0, None) / fall))
    return x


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
    'step-concrete': (concrete, 5, 0.2, -34.5), 'step-brick': (brick, 5, 0.2, -28), 'step-asphalt': (asphalt, 5, 0.22, -28),
    'step-dirt': (dirt, 5, 0.3, -28.5), 'step-leaves': (leaves, 5, 0.34, -29), 'step-grass': (grass, 5, 0.46, -30),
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
