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

def dyn_at(song, b):
    """Per-section dynamic multiplier from song['guideDynamics'], or 1.0."""
    val = 1.0
    for beat, g in song.get('guideDynamics', []):
        if beat <= b + 1e-9: val = g
    return val

def db(gain):  # linear gain multiplier -> dB delta
    return 20.0 * np.log10(max(gain, 1e-4))

def arrange_tusk(song):
    """Layered VSCO backing for Tusk (approved v2 score, no duplicate backing trumpet).
    Structure: 0-8 buildup, 8-40 main tune (1st ending), 40-72 repeat (2nd ending), 72-76 final hits & rest."""
    s = Score(song['beat'], song['beats'], seed=len(song['id']) + 101, tail=TAIL)
    key, parts, total = song['key'], song['parts'], song['beats']
    intro_end, main_start, repeat_start, end_beat = parts[0], parts[1], parts[2], parts[3]
    tune = [(b, [key + x], d, d >= .55) for b, x, d in song['melody']]
    up = lambda n, notes: [(b, [k + n for k in ks], d, a) for b, ks, d, a in notes]
    chords, at = [], 0
    for q, step, d in song['chords']: chords.append((at, key + step, QUALITY[q], d)); at += d

    # Melody guidance without a duplicate backing trumpet (player's trumpet leads).
    # Warm trombones an octave down carry the tune; clarinet adds gentle pitch clarity;
    # violins and piccolo lift the main tune and especially the repeat.
    t_build = [n for n in tune if n[0] < main_start]
    t_main = [n for n in tune if main_start <= n[0] < repeat_start]
    t_rep = [n for n in tune if repeat_start <= n[0] < end_beat]
    t_end = [n for n in tune if n[0] >= end_beat]

    brass(s, 'Trombone', up(-12, t_build), -6.5, 102, 2)
    brass(s, 'Trombone', up(-12, t_main), -4.5, 110, 3)
    brass(s, 'Trombone', up(-12, t_rep), -3.0, 116, 3)
    brass(s, 'Trombone', up(-12, t_end), -3.0, 118, 3)

    s.play('ClarinetSus', t_main, -11.0, 96, players=2, detune=6, loose=.005, lead=.015, rel=.14, pan=-.18, send=.4, stem='winds')
    s.play('ClarinetSus', t_rep, -9.5, 104, players=2, detune=7, loose=.005, lead=.015, rel=.14, pan=-.18, send=.4, stem='winds')
    s.play('ViolinEnsSusVib', up(12, t_main), -6.5, 104, players=4, detune=11, loose=.008, lead=.03, rel=.18, pan=-.35, send=.45, stem='strings')
    s.play('ViolinEnsSusVib', up(12, t_rep), -4.5, 114, players=5, detune=12, loose=.008, lead=.03, rel=.18, pan=-.35, send=.45, stem='strings')
    s.play('ViolinEnsSusVib', up(12, t_end), -4.5, 116, players=5, detune=11, loose=.006, lead=.02, rel=.22, pan=-.35, send=.45, stem='strings')
    s.play('PiccoloSus', [n for n in up(24, t_rep) if n[1][0] <= 98], -16.5, 100, players=1, detune=0, rel=.08, pan=-.12, send=.42, stem='winds')

    # Harmony & groove: slice long chords into 4-beat bars so sustained instruments stay alive and punchy
    for at, root, q, d in chords:
        triad = [near(root + i, 53) for i in q]
        pos = at
        while pos < at + d - 1e-6:
            seg = min(4.0, at + d - pos)
            is_end = pos >= end_beat
            is_rep = pos >= repeat_start
            is_build = pos < main_start
            h_gain = -4.5 if is_build else (0.0 if not is_rep else 1.5)
            vel = 96 if is_build else (106 if not is_rep else 112)
            hold = 2.0 if is_end else seg * .94  # final chord rings cleanly through bar 62
            s.play('ViolaEnsSusVib', [(pos, triad, hold, False)], -9.5 + h_gain, vel, players=2 if is_build else 3, detune=10, lead=.04, rel=.22, pan=.22, send=.45, stem='strings')
            s.play('CelloEnsSusVib', [(pos, [near(root, 41)], hold, False)], -8.0 + h_gain, vel, players=2 if is_build else 3, detune=9, lead=.04, rel=.22, pan=.42, send=.4, stem='strings')
            brass(s, 'FHorn', [(pos, triad, min(hold, 2.0 if is_end else seg * .88), False)], -13.0 + h_gain, vel, 2 if is_build else 3)
            pos += seg
        for i in range(int(d)):
            b = at + i
            if b >= end_beat + 2: break  # bar 62 ends with two hits (72, 73) and rest (74-75)
            strong = b % 2 == 0
            low = near(root + (0 if strong or i == 0 else 7), 31)
            lift = -3.0 if b < main_start else (0.0 if b < repeat_start else 1.2)
            vel = 104 if b < main_start else (112 if b < repeat_start else 118)
            brass(s, 'Tuba', [(b, [low], .68, strong)], -3.5 + lift, vel, 2)
            s.play('ContrabassSpic', [(b, [near(low, 31)], .48, strong)], -6.0 + lift, vel, players=2, detune=8, pan=.45, send=.35, stem='low strings')
            if b < end_beat:
                brass(s, 'FHorn', [(b + .5, triad, .24, False)], -8.0 + lift, max(92, vel - 6), 2)

    # Marching drums: buildup -> main groove -> bigger repeat -> crisp two-hit ending (beats 72 & 73)
    pattern = 'X.xxX.x.X.xxXxxx'
    for b in range(end_beat):
        lift = -3.0 if b < main_start else (0.0 if b < repeat_start else 1.5)
        s.hit(36, b, (-2 if b % 2 == 0 else -5.5) + lift, 108 if b < repeat_start else 116, 0, .3)
        for i in range(4):
            c = pattern[(b % 4) * 4 + i]
            if c != '.':
                base = -5.5 if c == 'X' else -12.5
                s.hit(38, b + i / 4, base + lift, 112 if c == 'X' else 80, .12, .3, .4)
    # Final hits on beats 72 and 73, then silence/ring
    s.hit(36, end_beat, -1.5, 118, 0, .38)
    s.hit(49, end_beat, -2.5, 118, .18, .42)
    s.hit(38, end_beat, -4.0, 118, .12, .35)
    s.hit(36, end_beat + 1, -2.0, 118, 0, .38)
    s.hit(38, end_beat + 1, -4.5, 116, .12, .35)
    # Section cues & swells
    s.swell(main_start, 2, -8)
    s.hit(49, main_start, -3.5, 114, .2, .42)
    s.swell(repeat_start, 2, -6)
    s.hit(49, repeat_start, -2.5, 118, .2, .44)
    return s

def arrange_conquest(song):
    """Layered VSCO backing for Conquest v3 (no duplicate backing trumpet).
    Structure (from march.js / guideDynamics):
      0-4   lead-in (bar 5)               - restrained mf
      4-20  opening theme (bars 6-9)      - mf (guideDynamics 0.75)
      20-40 longer build (bars 19-23)     - f  (guideDynamics 1.00)
      40-72 FULL theme return (25-32)     - ff (guideDynamics 1.35) <-- CLIMAX
      72-80 final held note & rest (37-38)- majestic landing, clean release."""
    s = Score(song['beat'], song['beats'], seed=len(song['id']) + 203, tail=TAIL)
    key, parts, total = song['key'], song['parts'], song['beats']
    open_start, build_start, climax_start, end_beat = parts[1], parts[2], parts[3], parts[4]
    tune = [(b, [key + x], d, d >= .55) for b, x, d in song['melody']]
    up = lambda n, notes: [(b, [k + n for k in ks], d, a) for b, ks, d, a in notes]
    chords, at = [], 0
    for q, step, d in song['chords']: chords.append((at, key + step, QUALITY[q], d)); at += d

    # Helper: orchestral arc gain + velocity strictly following mf -> f -> ff climax (beat 40) -> majestic ending
    def section_of(b):
        if b < build_start: return 'mf'
        if b < climax_start: return 'f'
        if b < end_beat: return 'ff'
        return 'end'
    # Combine guideDynamics ratio with a balanced orchestral swell (velocity, players, doubling)
    # so mf -> f -> ff climax (beat 40) stays clearly audible after normalization without making
    # the opening too faint under the player's trumpet.
    ARC = {
        'mf':  dict(gain=-0.6 + db(dyn_at(song, 4)),  vel=92,  players=2, strings_gain=-1.2),
        'f':   dict(gain= 0.0 + db(dyn_at(song, 20)), vel=106, players=3, strings_gain= 0.0),
        'ff':  dict(gain= 0.8 + db(dyn_at(song, 40)), vel=118, players=4, strings_gain= 1.2),
        'end': dict(gain= 0.4 + db(dyn_at(song, 40)), vel=116, players=4, strings_gain= 0.8),
    }

    # Melody guide (NO backing trumpet so the player's trumpet stays front and center).
    # Split per dynamic section so velocity, players, and orchestral doubling rise at beat 20 and surge at beat 40!
    for sec, notes in (
        ('mf',  [n for n in tune if n[0] < build_start]),
        ('f',   [n for n in tune if build_start <= n[0] < climax_start]),
        ('ff',  [n for n in tune if climax_start <= n[0] < end_beat]),
        ('end', [n for n in tune if n[0] >= end_beat]),
    ):
        if not notes: continue
        a = ARC[sec]
        # Warm trombones an octave below (capped smoothly at E4/F4 register by natural VSCO range)
        brass(s, 'Trombone', up(-12, notes), -5.5 + a['gain'], a['vel'], max(2, a['players'] - 1))
        # Subtle clarinet guide in written register for clear pitch center without trumpet clash
        s.play('ClarinetSus', notes, -10.5 + a['gain'] * .9, max(82, a['vel'] - 10), players=2, detune=6, loose=.005, lead=.015, rel=.16, pan=-.16, send=.42, stem='winds')
        # Violins: enter gently on opening theme, widen on build, soar on ff theme return!
        v_notes = [n for n in notes if n[0] >= open_start]
        if v_notes:
            s.play('ViolinEnsSusVib', v_notes, -6.0 + a['strings_gain'], a['vel'], players=a['players'] + (1 if sec == 'ff' else 0), detune=12, loose=.009, lead=.035, rel=.2, pan=-.36, send=.48, stem='strings')
        # Upper woodwind crown enters at the build and blossoms at the ff climax (beat 40)
        if sec == 'f':
            s.play('FluteSusVib', [n for n in notes if n[1][0] <= 86], -13.0 + a['gain'], 102, players=2, detune=7, lead=.02, rel=.15, pan=-.22, send=.45, stem='winds')
        elif sec in ('ff', 'end'):
            s.play('FluteSusVib', [n for n in up(12, notes) if n[1][0] <= 94], -11.5 + a['gain'], 114, players=2, detune=8, lead=.02, rel=.18, pan=-.22, send=.46, stem='winds')
            s.play('PiccoloSus', [n for n in up(12, notes) if n[1][0] <= 96], -14.5 + a['gain'], 112, players=1, detune=0, lead=.015, rel=.12, pan=-.08, send=.45, stem='winds')

    # Harmony & bass: slice long chords into 4-beat segments so sustained samples stay rich and match section dynamics
    for at, root, q, d in chords:
        triad = [near(root + i, 53) for i in q]
        pos = at
        while pos < at + d - 1e-6:
            seg = min(4.0, at + d - pos)
            sec = section_of(pos)
            a = ARC[sec]
            hold = 4.6 if sec == 'end' else seg * .94  # final chord holds with the 4.5-beat final note and fades cleanly
            s.play('ViolaEnsSusVib', [(pos, triad, hold, False)], -9.5 + a['strings_gain'], a['vel'], players=max(2, a['players'] - 1), detune=10, lead=.04, rel=.26, pan=.22, send=.48, stem='strings')
            s.play('CelloEnsSusVib', [(pos, [near(root, 41)], hold, False)], -8.0 + a['strings_gain'], a['vel'], players=max(2, a['players'] - 1), detune=9, lead=.04, rel=.26, pan=.4, send=.44, stem='strings')
            brass(s, 'FHorn', [(pos, triad, min(hold, 4.4 if sec == 'end' else seg * .9), False)], -11.0 + a['gain'], a['vel'], max(2, a['players'] - 1))
            # Extra low-brass weight during the ff climax and ending (NEVER quiet on beat 40!)
            if sec in ('ff', 'end'):
                brass(s, 'Trombone', [(pos, [near(root + i, 43) for i in q[:2]], min(hold, 4.4 if sec == 'end' else seg * .88), sec == 'end')], -7.5 + a['gain'], a['vel'], 2)
            if sec == 'end': break  # hold the single final chord through 4.5 beats, then let the r:3.5 rest decay cleanly
            pos += seg

        for i in range(int(d)):
            b = at + i
            if b >= end_beat + 1: break  # ending beat 72 lands with one broad bass chord, no chugging during release
            sec = section_of(b)
            a = ARC[sec]
            strong = b % 2 == 0
            low = near(root + (0 if strong or i == 0 else 7), 31)
            dur = 4.2 if b == end_beat else (.82 if strong else .65)
            brass(s, 'Tuba', [(b, [low], dur, strong or b == end_beat)], -3.5 + a['gain'], a['vel'], 2 if sec == 'mf' else 3)
            s.play('ContrabassSpic' if b < end_beat else 'ContrabassSusVB', [(b, [near(low, 31)], .55 if b < end_beat else 4.2, strong)], -6.0 + a['strings_gain'], a['vel'], players=2 if sec == 'mf' else 3, detune=8, pan=.45, send=.38, stem='low strings')
            # Off-beat horn fanfare pulse grows through the build and drives the ff return (skipped on final hold)
            if b < end_beat and b >= open_start:
                brass(s, 'FHorn', [(b + .5, triad, .26, False)], -8.5 + a['gain'], max(80, a['vel'] - 6), 2 if sec == 'mf' else 3)
            # Timpani tracks the written chord root during the build, ff climax, and final landing
            if (sec in ('f', 'ff') and b % 2 == 0) or b == end_beat:
                t_key = near(root, 41)
                t_dur = 2.5 if b == end_beat else 1.2
                t_gain = -3.5 if b == end_beat else (-6.5 + (2.5 if sec == 'ff' else 0.0))
                s.play('Timpani', [(b, [t_key], t_dur, sec == 'ff' or b == end_beat)], t_gain, a['vel'], players=1, detune=0, pan=-.28, send=.48, stem='perc')

    # Percussion: restrained mf march -> building f drive -> thunderous ff climax at beat 40 -> clean beat-72 landing
    pattern = 'X.xxX.x.X.xxXxxx'
    for b in range(end_beat):
        sec = section_of(b)
        a = ARC[sec]
        bd_gain = -4.5 if sec == 'mf' else (-1.0 if sec == 'f' else 2.2)
        sn_lift = -5.0 if sec == 'mf' else (-1.2 if sec == 'f' else 2.0)
        if b < open_start:
            # Bar 5 lead-in: light pickup pulse on beat 0 and snare build into beat 4
            if b == 0: s.hit(36, 0, -5.0, 96, 0, .35)
            if b >= 2:
                for i in range(4): s.hit(38, b + i / 4, -13.0 + (b - 2) * 2.0 + i * .5, 76 + i * 8, .1, .32, .35)
            continue
        s.hit(36, b, (-2.5 if b % 2 == 0 else -6.0) + bd_gain, max(86, a['vel'] - 4), 0, .34)
        for i in range(4):
            c = pattern[(b % 4) * 4 + i]
            if c != '.':
                if sec == 'mf' and c == 'x' and i % 2 == 1: continue  # airier snare in mf opening
                base = -5.5 if c == 'X' else -12.5
                s.hit(38, b + i / 4, base + sn_lift, min(124, a['vel'] if c == 'X' else max(68, a['vel'] - 28)), .12, .32, .4)

    # Transition swells & crashes aligned to the actual musical landmarks (NOT beat 76!)
    s.hit(49, open_start, -8.5, 92, .2, .45)        # gentle arrival on opening theme
    s.swell(build_start, 2, -6.5)                    # build starts at beat 20
    s.hit(49, build_start, -4.5, 108, .2, .46)
    s.swell(climax_start, 3, -3.5)                   # BIG cymbal swell into the ff theme return at beat 40
    s.hit(49, climax_start, -0.5, 124, .2, .5)
    s.hit(36, climax_start, 1.5, 124, 0, .4)
    # Final landing right on beat 72 (the 4.5-beat held note), then ring cleanly into silence
    s.swell(end_beat, 2.5, -4.5)
    s.hit(49, end_beat, -1.0, 122, .2, .5)
    s.hit(36, end_beat, 1.0, 122, 0, .42)
    return s

QUALITY = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 10), 'dim': (0, 3, 6)}
def arrange(song):
    if song['id'] == 'tusk': return arrange_tusk(song)
    if song['id'] == 'conquest': return arrange_conquest(song)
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
