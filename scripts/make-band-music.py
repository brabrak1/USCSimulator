"""Makes the marching band's music, public/sounds/band/*.m4a, from the notes in src/minigames/march.js.

It is played by the sampler of the Destroy UCLA project (local-audio/title-music/orch.py) with the
recorded instruments of VSCO 2 Community Edition (Versilian Studios, CC0). Nothing here is a recording
of the band. For each song: the band, its tune kept soft so that the player's trumpet leads, and once for
all of them: single trumpet notes, one per pitch, a half step apart (trumpet.m4a, SPACING seconds each).

Encoding to AAC shifts the sound a little, by an amount that depends on the browser, so every file
starts with a click at CLICK seconds, by which sfx.js finds its place; the music begins at LEAD.

    uv run --with numpy,scipy,soundfile,pyloudnorm scripts/make-band-music.py [song id ...] [trumpet]
"""
import json, os, subprocess, sys
import numpy as np
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.environ.get('DESTROY_UCLA', os.path.expanduser('~/Desktop/DestroyUCLA')) + '/local-audio/title-music')
from orch import *  # Score, SR
from scipy.ndimage import maximum_filter1d, uniform_filter1d
import pyloudnorm

OUT = f'{ROOT}/public/sounds/band'
CLICK, LEAD, TAIL = .05, .5, 2.2
LOW, HIGH, SPACING = 60, 84, 3.4  # the trumpet notes: C4 to C6
SEAT = {'Trumpet': dict(pan=.15, send=.3), 'FHorn': dict(pan=-.4, send=.5), 'Trombone': dict(pan=.35, send=.35), 'Tuba': dict(pan=.1, send=.3)}

def songs():
    js = "import('%s/src/minigames/march.js').then(m=>console.log(JSON.stringify(m.SONGS)))" % ROOT
    return json.loads(subprocess.check_output(['node', '-e', js]))
def near(k, low):  # the note k in the octave from `low` up
    return low + (k - low) % 12

def brass(s, kind, notes, gain, vel=112, players=3):  # held notes ring, short ones are tongued
    held, short = [n for n in notes if n[2] * s.spb > .32], [n for n in notes if n[2] * s.spb <= .32]
    if held:
        s.play(kind + 'Sus', held, gain, vel, players=players, detune=9, lead=.02, rel=.2, **SEAT[kind])
        s.play(kind + 'Stac', held, gain - 3, vel, players=max(1, players - 1), detune=7, loose=.006, short=.26, **SEAT[kind])
    if short: s.play(kind + 'Stac', short, gain + 1, vel, players=players, detune=7, loose=.006, short=.15, rel=.07, **SEAT[kind])

QUALITY = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 10), 'dim': (0, 3, 6)}
def arrange(song):
    s = Score(song['beat'], song['beats'], seed=len(song['id']), tail=TAIL)
    key, split, hymn, parts, total = song['key'], song['split'], song.get('hymn'), song['parts'], song['beats']
    off = 2 / 3 if split == 3 else .5
    tune = [(b, [key + x], d, d >= .55) for b, x, d in song['melody']]
    up = lambda n, notes: [(b, [k + n for k in ks], d, a) for b, ks, d, a in notes]
    last = parts[-1]  # everyone plays from here
    chords, at = [], 0
    for q, step, d in song['chords']: chords.append((at, key + step, QUALITY[q], d)); at += d
    # The tune, softly under the player's trumpet: trombones an octave below, then with violins above
    brass(s, 'Trombone', up(-12, tune), -5, 108, 2)
    brass(s, 'Trumpet', tune, -9, 100, 2)
    violins = up(12 if key < 68 else 0, tune)
    s.play('ViolinEnsSusVib', [n for n in violins if n[0] >= (0 if hymn else parts[1])], -6, 104, players=4, detune=12, lead=.05, rel=.2, pan=-.35, send=.45, stem='strings')
    s.play('PiccoloSus', [n for n in up(24 if key < 68 else 12, tune) if n[0] >= last and n[1][0] <= 98], -17, 96, players=1, rel=.08, pan=-.1, stem='winds')
    # Harmony: strings and horns hold it, tubas and basses walk, horns answer off the beat
    for at, root, q, d in chords:
        triad = [near(root + i, 53) for i in q]
        s.play('ViolaEnsSusVib', [(at, triad, d * .97, False)], -9, 100, players=2, detune=10, lead=.05, rel=.25, pan=.2, send=.45, stem='strings')
        s.play('CelloEnsSusVib', [(at, [near(root, 41)], d * .97, False)], -8, 102, players=2, detune=9, lead=.05, rel=.25, pan=.4, send=.4, stem='strings')
        brass(s, 'FHorn', [(at, triad, d * .92, False)], -9 if hymn else -13, 100, 2)
        for i in range(int(d)):
            b = at + i; strong = b % 2 == 0; low = near(root + (0 if strong or i == 0 else 7), 31)
            if not hymn or strong or i == 0: brass(s, 'Tuba', [(b, [low], .7 if not hymn else 1.6, strong)], -3, 112, 2)
            s.play('ContrabassSpic' if not hymn else 'ContrabassSusVB', [(b, [near(low, 31)], .5 if not hymn else .95, strong)], -6, 108, players=2, detune=8, pan=.45, send=.35, stem='low strings')
            if not hymn: brass(s, 'FHorn', [(b + off, triad, .25, False)], -7, 108, 2)
    # Drums
    if hymn:
        for b in range(0, total, 8): s.hit(36, b, -8, 90, 0, .5)
        for p in parts[1:] + [total - 4]: s.swell(p, 3, -10); s.hit(49, p, -9, 96, .2, .5)
    else:
        pattern = {3: 'X.xx.xX.xXxx', 2: 'X.xxX.x.X.xxXxxx'}[split]; n = 3 if split == 3 else 4
        for b in range(total):
            quiet = b >= total - 3  # the last chord rings alone
            if quiet: continue
            s.hit(36, b, -2 if b % 2 == 0 else -6, 112, 0, .3)
            for i in range(n):
                c = pattern[(b % 4) * n + i]
                if c != '.': s.hit(38, b + i / n, (-5 if c == 'X' else -12) - (2 if b < parts[1] else 0), 112 if c == 'X' else 78, .1, .3, .4)
        for p in parts: s.hit(49, p, -4, 112, .2, .4)
        for p in parts[1:]: s.swell(p, 2, -9)
        for k in (36, 49): s.hit(k, total - 4, -2, 118, .1, .4)
    return s

def level(x, lufs):  # to a loudness, with the peaks held down
    m = pyloudnorm.Meter(SR); x = x * 10 ** ((lufs - m.integrated_loudness(x)) / 20)
    for _ in range(2):
        g = np.minimum(1, .8 / np.maximum(maximum_filter1d(np.abs(x).max(1), 481), 1e-9)); x = x * uniform_filter1d(g, 481)[:, None]
    return x
def save(name, x, kbps):
    os.makedirs(OUT, exist_ok=True); lead = np.zeros((int(LEAD * SR), x.shape[1]))
    i = int(CLICK * SR); lead[i:i + 96] = .8 * np.sin(np.arange(96) / SR * 2 * np.pi * 3000)[:, None]
    wav = f'{OUT}/{name}.wav'; sf.write(wav, np.vstack([lead, x]), SR, subtype='PCM_16')
    subprocess.check_call(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', str(kbps * 1000), '-q', '127', wav, f'{OUT}/{name}.m4a']); os.remove(wav)
    print(name, f'{len(x) / SR:.1f} s', f'{os.path.getsize(f"{OUT}/{name}.m4a") / 1e3:.0f} kB', 'peak', round(float(np.abs(x).max()), 2), flush=True)

def trumpet():
    n = int(SPACING * SR); out = np.zeros((n * (HIGH - LOW + 1), 1))
    for i, k in enumerate(range(LOW, HIGH + 1)):
        s = Score(60, SPACING - .3, seed=k, tail=.3); brass(s, 'Trumpet', [(0, [k], SPACING - .35, True)], 0, 118, 2)
        y = (s.dry + s.hall() * .5)[:n - 200].mean(1); y *= .5 / np.abs(y).max(); y[-2400:] *= np.linspace(1, 0, 2400); out[i * n:i * n + len(y), 0] = y
    save('trumpet', out, 64)

if __name__ == '__main__':
    want = sys.argv[1:]
    for song in songs():
        if want and song['id'] not in want: continue
        s = arrange(song); x = s.dry + s.hall(); x = sosfilt(butter(2, 35, 'high', fs=SR, output='sos'), x, axis=0)
        x = level(x, -17); k = int(1.0 * SR); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; assert np.isfinite(x).all(); save(song['id'], x, 112)
    if not want or 'trumpet' in want: trumpet()
