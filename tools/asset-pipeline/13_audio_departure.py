"""Schritt 13: Klaenge fuer 0.11/0.12: Abfahrten, Geist, Zusatzkampagne, Alltagsgegenstaende. Alles original synthetisiert,
keine Aufnahmen, keine Stimmen. python3 13_audio_departure.py <tmp> <public/assets/audio>"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
TMP, OUT = sys.argv[1:3]
os.makedirs(TMP, exist_ok=True)
SR = 44100
R = np.random.default_rng(11012)
T = lambda d: np.arange(int(d * SR)) / SR


def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x


def fade(x, a=.004, b=.05):
    x = x.copy(); n, m = min(len(x), max(1, int(a * SR))), min(len(x), max(1, int(b * SR)))
    x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m)
    return x


norm = lambda x, p=.9: x / (np.abs(x).max() + 1e-9) * p
nz = lambda d: R.normal(0, 1, int(d * SR))
env = lambda d, a, dec: np.minimum(T(d) / a, 1) * np.exp(-np.maximum(T(d) - a, 0) / dec)


def ir(d, dec, hi):
    n = int(d * SR); return filt(R.normal(0, 1, n) * np.exp(-np.arange(n) / SR / dec), 120, hi) / np.sqrt(n * .02)


IRS, IRB = ir(1.2, .3, 5000), ir(4, 1.4, 2400)


def rev(x, w, I, d=None):
    y = fftconvolve(x, I); q = np.zeros(len(y)); q[:len(x)] = x; q = q + w * norm(y, np.abs(x).max())
    return q[:int(d * SR)] if d else q


def mix(d, *L):
    y = np.zeros(int(d * SR))
    for x, t, g in L:
        i = int(t * SR); m = min(len(x), len(y) - i)
        if m > 0: y[i:i + m] += x[:m] * g
    return y


def slow(d, rate, lo, hi):
    n = int(d * rate) + 3; return np.interp(np.linspace(0, n - 1.01, int(d * SR)), np.arange(n), R.uniform(lo, hi, n))


def modes(d, M):
    t = T(d); return sum(np.sin(2 * np.pi * f * t + p) * np.exp(-t / q) * a for f, q, a, p in M)


tick = lambda d, f, q, g=.3: modes(d, [(f, q, 1, 0), (f * 2.31, q * .6, .5, 1), (f * 4.1, q * .4, .3, 2)]) + g * filt(nz(d), 1500, 9000) * env(d, .0005, .006)
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
S = {}
# --- Geist: kurzes Einatmen am Bildrand, ein einzelner dumpfer Schlag beim Zitat
d = .62; t = T(d)
S['gh_inhale'] = fade(norm(filt(nz(d), 500, 4200) * (t / d) ** 1.7 * (1 + .3 * slow(d, 18, -1, 1)) + .35 * filt(nz(d), 1800, 2600, 4) * (t / d) ** 2.5, .8), .02, .03)
S['gh_thud'] = fade(norm(rev(modes(1.2, [(41, .34, 1.6, 0), (63, .22, .8, 1), (97, .1, .35, 0)]) + .25 * filt(nz(1.2), 40, 260) * env(1.2, .002, .07), .5, IRB, 2.6), .92), .002, 1.1)
# --- Abfahrt
hiss = lambda d, a, q: (filt(nz(d), 1700, 11000) + .4 * filt(nz(d), 500, 2400)) * env(d, a, q)
S['brake_air'] = fade(norm(mix(1.5, (hiss(1.1, .012, .3), 0, 1), (hiss(.3, .01, .06), 1.02, .5), (filt(nz(.4), 80, 500) * env(.4, .01, .1), 0, .6)), .72), .003, .3)
S['door_fold'] = fade(norm(mix(1.35, (hiss(.35, .02, .08), 0, .6), (tick(.3, 210, .05), .3, .5), (tick(.35, 150, .07), .74, 1), (hiss(.3, .02, .07), .86, .4)), .75), .003, .2)
bell = modes(1.1, [(1040, .42, 1, 0), (2112, .3, .5, 1), (3190, .16, .3, 2), (4890, .08, .18, 0)])
S['tram_bell'] = fade(norm(rev(mix(1.7, (bell, 0, 1), (bell, .26, .9)), .35, IRB, 2.6), .8), .001, .8)
# --- Zusatzkampagne
def jingle(d, n):
    return mix(d, *[(modes(.35, [(R.uniform(2300, 5200), R.uniform(.03, .09), 1, 0), (R.uniform(5200, 8200), .03, .5, 1)]), R.uniform(0, d - .3), R.uniform(.3, 1)) for _ in range(n)])
S['keys'] = fade(norm(jingle(.75, 15), .7), .002, .1)
S['lock_turn'] = norm(rev(mix(1.0, (tick(.16, 620, .02), 0, .5), (tick(.2, 340, .035), .22, .8), (tick(.4, 170, .07), .5, 1)), .25, IRS, 1.4), .8)
d = .95; t = T(d); S['curtain'] = fade(norm(filt(nz(d), 700, 6500) * np.sin(np.pi * t / d) ** .6 * (1 + .35 * slow(d, 30, -1, 1)) + mix(d, *[(tick(.05, 3100 + 90 * i, .008, .1), .05 + i * .07, .35) for i in range(12)]), .6), .02, .12)
ring = np.zeros(int(2.4 * SR)); h = modes(.5, [(1480, .2, 1, 0), (3010, .13, .6, 1), (4720, .07, .4, 0)]); i = 0.
while i < 1.7: a = int(i * SR); ring[a:a + len(h)] += h[:len(ring) - a] * R.uniform(.7, 1); i += .055
S['cabin_bell'] = fade(norm(rev(ring, .45, IRB, 3.4), .82), .001, .8)
S['fuse_in'] = norm(mix(.8, (tick(.2, 480, .03), 0, .7), (tick(.35, 240, .06), .19, 1), (filt(nz(.4), 90, 130, 4) * env(.4, .05, .2), .25, .5)), .75)
S['lever'] = fade(norm(rev(mix(1.3, (filt(nz(.5), 200, 1500) * np.linspace(.2, 1, int(.5 * SR)) * (1 + .6 * np.sign(np.sin(2 * np.pi * 19 * T(.5)))), 0, .3), (tick(.6, 96, .16), .5, 1.2)), .45, IRS, 1.9), .85), .01, .4)
# Fallblattanzeige: viele kleine Klappen, erst dicht, dann einzeln
L = []; q = 0.
while q < 1.75: L.append((tick(.045, R.uniform(900, 1700), .006, .5), q, R.uniform(.35, 1))); q += R.uniform(.011, .024) * (1 + 1.8 * (q / 1.75) ** 4)
S['flap_board'] = fade(norm(rev(mix(2.0, *L), .3, IRB, 2.8), .75), .003, .6)
S['punch'] = norm(mix(.42, (tick(.12, 740, .015), 0, .6), (tick(.3, 260, .04), .09, 1)), .7)
gong = lambda f: modes(1.6, [(f, .6, 1, 0), (f * 2, .4, .35, 1), (f * 3.01, .2, .15, 0)])
S['gong'] = fade(norm(rev(mix(3.0, (gong(587), 0, 1), (gong(440), .55, 1), (gong(494), 1.1, 1)), .8, IRB, 4.6), .7), .004, 1.4)
S['crate'] = fade(norm(rev(mix(1.1, (modes(.9, [(52, .16, 1.6, 0), (118, .12, 1, 1), (265, .07, .7, 0)]), 0, 1), (filt(nz(.5), 200, 2600) * env(.5, .002, .06), 0, .5), (tick(.2, 330, .04), .14, .4)), .6, IRB, 2.8), .92), .002, .9)
S['hook'] = fade(norm(rev(mix(1.1, (tick(.9, 420, .22, .15), 0, 1), (tick(.6, 610, .12, .1), .13, .5)), .5, IRB, 2.4), .75), .002, .7)
# Rollladen: Ketten und Lamellen, unten ein Schlag
d = 3.3; t = T(d); L = [(tick(.09, R.uniform(300, 520), .018, .4), i * .062, R.uniform(.5, 1)) for i in range(50)]
S['shutter'] = fade(norm(rev(mix(3.6, *L, (filt(nz(d), 300, 3000) * (.35 + .1 * slow(d, 9, -1, 1)), 0, .3), (modes(.8, [(88, .15, 1.6, 0), (205, .1, 1, 1), (610, .05, .6, 0)]), 3.05, 2.2)), .35, IRS, 4.0), .85), .02, .5)
d = 1.1; t = T(d); S['paper_wrap'] = fade(norm(filt(nz(d), 900, 9000) * np.clip(slow(d, 26, -.6, 1), 0, 1) ** 1.5 * np.sin(np.pi * t / d) ** .5, .6), .01, .1)
# --- Alltag
S['coin'] = norm(mix(.9, (modes(.6, [(4350, .16, 1, 0), (6900, .1, .6, 1), (9400, .05, .3, 0)]), 0, .8), (tick(.1, 900, .012), .24, .7), (tick(.2, 420, .03), .33, .8)), .65)
d = 3.4; t = T(d); drip = filt(nz(d), 350, 5200) * (1 + .4 * slow(d, 34, -1, 1)); g = ph(260 + 620 * (t / d) ** 1.6 + 26 * np.sin(2 * np.pi * 7 * t))
S['water_fill'] = fade(norm(mix(3.9, (tick(.25, 180, .05), 0, .8), (fade(.5 * drip + .5 * np.sin(g) * (1 + .4 * slow(d, 16, -1, 1)), .15, .25), .25, .7), (tick(.2, 300, .04), 3.6, .5)), .6), .003, .2)
S['bin_lid'] = fade(norm(rev(mix(1.0, (tick(.8, 280, .12, .3), 0, 1), (tick(.5, 390, .08, .2), .11, .5)), .35, IRS, 1.7), .75), .002, .4)
S['switch'] = norm(mix(.3, (tick(.08, 1500, .006), 0, .7), (tick(.12, 700, .012), .03, 1)), .5)
d = 1.9; t = T(d); S['radio_tune'] = fade(norm(filt(nz(d), 300, 3400) * (.35 + .25 * slow(d, 8, -1, 1)) + .4 * np.sin(ph(600 + 900 * np.sin(t * 3.1) ** 2)) * np.clip(slow(d, 7, -1, 1), 0, 1), .5), .02, .2)
S['bike_bell'] = fade(norm(mix(1.1, (modes(.9, [(2350, .3, 1, 0), (4760, .18, .5, 1), (7100, .08, .25, 0)]), 0, 1), (modes(.9, [(2350, .3, 1, 0), (4760, .18, .5, 1)]), .13, .8)), .6), .001, .3)
S['mirror_creak'] = fade(norm(rev(filt(np.sign(np.sin(ph(np.linspace(300, 190, int(.7 * SR)) * (1 + .03 * slow(.7, 30, -1, 1))))), 300, 2600) * np.sin(np.pi * T(.7) / .7) ** .7, .4, IRS, 1.4), .4), .02, .3)
# sfx4 gehoert zu jedem Kapitel, sfx5 laedt nur die Zusatzkampagne. 32 kHz genuegen: ueber 14 kHz liegt hier fast nichts
BASE = ('gh_inhale', 'gh_thud', 'brake_air', 'door_fold', 'tram_bell', 'hook', 'crate', 'coin', 'water_fill', 'bin_lid', 'switch', 'radio_tune', 'bike_bell')


def pack(name, keys):
    off, J, buf, sr = 0, {}, [], 32000
    for k in keys:
        x = resample_poly(fade(np.asarray(S[k], float), .001, .012), 320, 441); J[k] = [round(off / sr, 5), round(len(x) / sr, 5)]; pad = np.zeros(int(.03 * sr)); buf += [x, pad]; off += len(x) + len(pad)
    sf.write(f'{OUT}/{name}.flac', np.clip(np.concatenate(buf), -.99, .99).astype(np.float32), sr, subtype='PCM_16')
    json.dump(J, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':')); print(name, len(J), round(off / sr, 1), 's', os.path.getsize(f'{OUT}/{name}.flac') // 1024, 'KB')


pack('sfx4', BASE)
pack('sfx5', [k for k in S if k not in BASE])


# --- Abfahrten: je zehn Sekunden vom Anlassen bis in die Ferne. Entfernung = leiser und dumpfer
def away(x, d, t0=5.2):
    t = T(d); k = np.clip((t - t0) / (d - t0), 0, 1); near, far = x, filt(x, None, 700)
    return (near * (1 - k) + far * k) * (1 - .82 * k ** 1.2)


def diesel(d, F, rough=.5, cyl=3):
    """Zuendfolge mit Oberwellen, unregelmaessigen Zylindern und Ansauggeraeusch; F = Drehfrequenz der Zuendungen in Hz"""
    p = ph(F); y = sum(np.sin(p * k + k * .7) * a for k, a in enumerate((1, .85, .6, .5, .38, .3, .22, .16, .12, .09), 1))
    y *= 1 + rough * .5 * np.sin(p / cyl + .4) + .15 * slow(d, 14, -1, 1)
    knock = filt(nz(d), 700, 4200) * np.clip(np.sin(p), 0, 1) ** 6
    return np.tanh(y * .5) + .5 * knock + .16 * filt(nz(d), 180, 1400) * (F / F.max())


def gears(d, idle, tops, t0):
    t = T(d); f = np.full(len(t), float(idle)); a = t0
    for top, dur in tops:
        m = (t >= a) & (t < a + dur); f[m] = idle * 1.25 + (top - idle * 1.25) * ((t[m] - a) / dur) ** .8; a += dur
        m = (t >= a) & (t < a + .28); f[m] = np.interp(t[m], [a, a + .28], [top, idle * 1.6]); a += .28
    f[t >= a] = np.clip(idle * 1.6 + (t[t >= a] - a) * idle * .35, 0, tops[-1][0]); return np.convolve(np.pad(f, 1500, 'edge'), np.ones(3001) / 3001, 'same')[1500:-1500]


D = 10.0; t = T(D); C = {}
C['ride_bus'] = away(filt(diesel(D, gears(D, 27, [(62, 1.5), (70, 2.0), (72, 2.4)], .5)), 34, 5200) + .16 * filt(nz(D), 60, 500) * np.clip((t - 1) / 6, 0, 1), D)
C['ride_truck'] = away(filt(diesel(D, gears(D, 22, [(48, 1.3), (56, 1.8), (60, 2.2)], .6), .85, 4), 30, 4200) + .2 * filt(nz(D), 60, 700) * np.clip((t - 1) / 6, 0, 1) + mix(D, *[(tick(.2, 260 + 40 * (i % 3), .03), 1.2 + i * .83, .25) for i in range(9)]), D)
C['ride_car'] = away(filt(diesel(D, gears(D, 34, [(104, 1.4), (112, 1.8), (118, 2.4)], .5), .3, 2), 50, 6000) * .9 + .14 * filt(nz(D), 80, 900) * np.clip((t - 1) / 5, 0, 1), D)
v = np.clip((t - .5) / 5.5, 0, 1) ** .9
hum = sum(np.sin(ph(46 + 300 * v) * k) * a for k, a in ((1, 1), (2, .5), (3, .42), (5, .2)))
clack = lambda j: mix(D, *j)
J1 = []; x, q = 0., .6
while q < D - .3: sp = .4 + 7 * np.interp(q, t, v); J1 += [(tick(.14, 190, .03, .4), q, .55), (tick(.14, 210, .03, .4), min(D - .3, q + 1.5 / max(sp, 1.5)), .5)]; q += 11 / max(sp, 1.6)
C['ride_tram'] = away(mix(D, (norm(filt(hum, 60, 3000)) * (.25 + .75 * v), 0, .55), (norm(filt(nz(D), 90, 900)) * v, 0, .4), (clack(J1), 0, .8), (norm(rev(mix(1.7, (bell, 0, 1), (bell, .26, .9)), .3, IRB, 2.6)), .1, .4)), D)
hum = sum(np.sin(ph(38 + 210 * v) * k) * a for k, a in ((1, 1), (2, .7), (3, .5), (4, .3), (6, .2)))
horn = sum(np.sin(2 * np.pi * f * T(1.3)) * np.minimum(T(1.3) / .05, 1) * np.clip((1.3 - T(1.3)) / .25, 0, 1) for f in (370, 466, 740))
C['ride_train'] = away(mix(D, (norm(filt(hum, 40, 2600)) * (.2 + .8 * v), 0, .5), (norm(filt(nz(D), 60, 800)) * v, 0, .5), (clack(J1), 0, .9), (clack(J1), .22, .7), (norm(rev(norm(horn), .8, IRB, 3)), .05, .45)), D)
wash = filt(nz(D), 140, 2400) * (.5 + .5 * np.sin(2 * np.pi * .38 * t) ** 2)
H = sum(np.sin(2 * np.pi * f * T(1.9)) * a for f, a in ((131, 1), (262, .7), (393, .5), (524, .3), (655, .2))) * np.minimum(T(1.9) / .12, 1) * np.clip((1.9 - T(1.9)) / .4, 0, 1)
C['ride_ferry'] = away(mix(D, (norm(filt(diesel(D, np.interp(t, [0, 1.2, 5, D], [9, 9, 17, 18]), .7, 2), 28, 1500)), 0, .7), (norm(wash) * np.clip(t / 4, .15, 1), 0, .42), (norm(rev(np.tanh(H), .9, IRB, 4)), .15, .5)), D, 6.5)
for k, x in C.items():
    sf.write(f'{TMP}/{k}.wav', fade(norm(x, .82), .05, 1.2).astype(np.float32), SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/{k}.wav', '-ac', '1', '-b:a', '64k', f'{OUT}/{k}.mp3'], check=True)


# --- Schleifen: Seilbahnwinde und Hafenkran, nahtlos durch Ueberblendung
def loop(k, y, d):
    n, x = int(.5 * SR), y; z = x[:int(d * SR)].copy(); w = np.linspace(0, 1, n); z[:n] = z[:n] * w + x[int(d * SR):int(d * SR) + n] * (1 - w)
    sf.write(f'{TMP}/{k}.wav', norm(np.tile(z, 2), .6).astype(np.float32), SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/{k}.wav', '-ac', '1', '-b:a', '64k', f'{OUT}/{k}.mp3'], check=True); return d


d = 6.0; t = T(d + .6); f = np.full(len(t), 50.)
winch = sum(np.sin(ph(f) * k) * a for k, a in ((1, 1), (2, .7), (3, .3), (6, .35), (12, .15))) + .5 * filt(nz(d + .6), 200, 1600) * (1 + .5 * np.sin(2 * np.pi * 3 * t)) + mix(d + .6, *[(tick(.1, 520, .015), i * .3333, .5) for i in range(19)])
loop('loop_winch', winch, d)
crane = sum(np.sin(ph(f * .8) * k) * a for k, a in ((1, 1), (2, .5), (4, .5), (7, .25))) + .6 * filt(nz(d + .6), 120, 900) * (1 + .4 * np.sin(2 * np.pi * 2 * t)) + mix(d + .6, *[(tick(.16, 230, .03), i * .5, .8) for i in range(13)])
loop('loop_crane', crane, d)
A = json.load(open(f'{OUT}/audio.json'))
for k in ('loop_winch', 'loop_crane'): A['loops'][k] = {'loop': [3.2, 9.2]}
json.dump(A, open(f'{OUT}/audio.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: os.path.getsize(f'{OUT}/{k}.mp3') // 1024 for k in [*C, 'loop_winch', 'loop_crane']})
