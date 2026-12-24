"""Schritt 12: Klaenge der Stadtregeln fuer 0.10.0. Alles original synthetisiert, keine Aufnahmen, keine Stimmen.
Schreibt sfx3.flac/json und das Schiffshorn. python3 12_audio_cities.py <tmp> <public/assets/audio>"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
TMP, OUT = sys.argv[1:3]
os.makedirs(TMP, exist_ok=True)
SR = 44100
R = np.random.default_rng(10100)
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


IRS, IRB = ir(1.4, .34, 4600), ir(5, 1.6, 2200)


def rev(x, w, I):
    y = fftconvolve(x, I); d = np.zeros(len(y)); d[:len(x)] = x
    return d + w * norm(y, np.abs(x).max())


def mix(d, *L):
    y = np.zeros(int(d * SR))
    for x, t, g in L:
        i = int(t * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
    return y


def slow(d, rate, lo, hi):
    n = int(d * rate) + 3; return np.interp(np.linspace(0, n - 1.01, int(d * SR)), np.arange(n), R.uniform(lo, hi, n))


def modes(d, M):
    t = T(d); return sum(np.sin(2 * np.pi * f * t + p) * np.exp(-t / q) * a for f, q, a, p in M)


S = {}
# Ventil: trockenes Quietschen des Handrads in drei Zuegen, dann bricht der Dampf aus
def squeal(d, f0, f1):
    t = T(d); f = np.linspace(f0, f1, len(t)) * (1 + .02 * np.sin(2 * np.pi * 31 * t) + .012 * slow(d, 40, -1, 1))
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) * .4
    return filt(y, 500, 5200) * np.sin(np.pi * t / d) ** .7 * (1 + .4 * slow(d, 60, -1, 1))


S['valve_turn'] = norm(rev(mix(1.35, (squeal(.34, 620, 760), 0, .5), (squeal(.36, 660, 830), .42, .55), (squeal(.3, 700, 900), .86, .5), (modes(.3, [(310, .06, 1, 0), (845, .04, .6, 1), (1710, .03, .4, 2)]), 1.1, .5)), .35, IRS)[:int(1.6 * SR)], .75)
def hiss(d, a, dec): return (filt(nz(d), 1700, 11000) + .5 * filt(nz(d), 500, 2400)) * env(d, a, dec) * (1 + .22 * slow(d, 26, -1, 1))
S['steam_burst'] = fade(norm(mix(3.4, (hiss(3.4, .05, 1.1), 0, 1), (filt(nz(.5), 60, 320) * env(.5, .01, .12), 0, 1.6)), .85), .003, .7)
for i in range(2): S[f'steam_jet_{i}'] = fade(norm(hiss(3.1, .35, 1.5), .55), .3, 1.1)
# Werksglocke: elektrischer Schlaghammer, etwa zwei Sekunden
hit = modes(.8, [(712, .3, 1, 0), (1658, .2, .65, .4), (2744, .11, .45, 1), (4320, .06, .28, 2)])
y = np.zeros(int(3.1 * SR)); i = 0.
while i < 2.0: a = int(i * SR); y[a:a + len(hit)] += hit[:len(y) - a] * R.uniform(.72, 1); i += .071 + R.uniform(-.003, .003)
S['works_bell'] = fade(norm(rev(y, .5, IRB)[:int(4.2 * SR)], .85), .002, 1.1)
# Stempeluhr: Hebel, Schlag, kurzes Ding
S['clock_punch'] = norm(rev(mix(1.1, (modes(.12, [(190, .03, 1, 0), (520, .02, .6, 1)]) + .3 * filt(nz(.12), 900, 6000) * env(.12, .001, .02), 0, .9), (modes(.2, [(130, .05, 1.2, 0), (410, .03, .7, 1), (980, .02, .4, 0)]), .17, 1), (modes(.8, [(1320, .28, 1, 0), (2650, .16, .4, 1), (3990, .08, .2, 0)]), .19, .42)), .25, IRS)[:int(1.5 * SR)], .8)
# Lose Leitung im Wind: Peitschen und Summen
for i, f in enumerate((92, 118, 141)):
    d = .9; t = T(d); w = filt(nz(d), 900, 7000) * np.exp(-((t - .12) / .035) ** 2) + .5 * filt(nz(d), 700, 5000) * np.exp(-((t - .34 - .05 * i) / .05) ** 2)
    S[f'wire_whip_{i}'] = fade(norm(rev(w + .28 * modes(d, [(f * 9, .16, 1, 0), (f * 14.2, .1, .6, 1), (f * 21.5, .07, .4, 2)]), .3, IRB)[:int(1.5 * SR)], .7), .004, .4)
# Boe: ansteigendes Rauschen mit Pfeifton an der Hauskante
d = 4.2; t = T(d); e = np.sin(np.pi * np.clip(t / d, 0, 1) ** .7) ** 1.6
S['gust_rush'] = fade(norm((filt(nz(d), 140, 1500) + .35 * filt(nz(d), 620 , 820, 4) * (1 + .5 * slow(d, 5, -1, 1))) * e, .8), .1, .8)
# Tor faellt zu: Laufschiene, schwerer Anschlag, Riegel
roll = filt(nz(1.0), 90, 900) * np.linspace(.25, 1, int(1.0 * SR)) * (1 + .5 * np.sign(np.sin(2 * np.pi * 13 * T(1.0))))
slam = modes(1.4, [(58, .3, 1.6, 0), (121, .24, 1, 1), (236, .18, .8, 0), (487, .12, .5, 2), (1130, .06, .3, 0)]) + .5 * filt(nz(1.4), 100, 3000) * env(1.4, .001, .04)
S['gate_shut'] = fade(norm(rev(mix(2.9, (roll, 0, .35), (slam, 1.0, 1), (modes(.3, [(640, .05, 1, 0), (1480, .03, .6, 1)]), 1.62, .4)), .6, IRB)[:int(4.6 * SR)], .92), .02, 1.4)
S['door_heavy'] = fade(norm(rev(mix(1.9, (squeal(.7, 210, 300), 0, .22), (slam, .72, 1)), .8, IRB)[:int(4 * SR)], .9), .02, 1.3)
# Bustuer: Druckluft und Falttuer
S['bus_door'] = fade(norm(mix(1.3, (hiss(.5, .02, .12), 0, .8), (modes(.3, [(150, .06, 1, 0), (390, .04, .6, 1), (870, .02, .3, 0)]), .42, .8), (hiss(.4, .03, .1), .7, .5)), .7), .003, .2)
# Hafenlicht: Relais vor dem Horn, drei Schlaege
S['relay'] = norm(mix(1.4, *[(modes(.09, [(980, .012, 1, 0), (2300, .008, .6, 1)]) + .2 * filt(nz(.09), 1500, 9000) * env(.09, .0005, .006), .42 * k, 1) for k in range(3)]), .55)
# Papier: Wachplan, Fahrschein; Stempel
S['stamp'] = norm(rev(mix(.5, (modes(.3, [(84, .05, 1.4, 0), (176, .04, .8, 1), (420, .02, .4, 0)]), .02, 1), (filt(nz(.08), 600, 6000) * env(.08, .001, .015), .02, .4)), .18, IRS)[:int(.7 * SR)], .85)
off = 0; J = {}; buf = []
for k, x in S.items():
    x = fade(np.asarray(x, float), .001, .012); J[k] = [round(off / SR, 5), round(len(x) / SR, 5)]; pad = np.zeros(int(.03 * SR)); buf += [x, pad]; off += len(x) + len(pad)
sf.write(f'{OUT}/sfx3.flac', np.concatenate(buf).astype(np.float32), SR, subtype='PCM_16')
json.dump(J, open(f'{OUT}/sfx3.json', 'w'), separators=(',', ':'))
# Schiffshorn: zwei tiefe Membranen, sechseinhalb Sekunden, so lang wie die Regel
d = 6.5; t = T(d)
def membrane(f):
    p = 2 * np.pi * np.cumsum(f * (1 + .004 * slow(d, 4, -1, 1)) * (1 - .06 * np.exp(-t * 5))) / SR
    return sum(np.sin(p * k) * a for k, a in enumerate((1, .8, .62, .5, .36, .26, .18, .12), 1))
e = np.minimum(1, t / .35) * np.where(t > d - .7, np.clip((d - t) / .7, 0, 1), 1)
x = np.tanh((membrane(74) + .8 * membrane(111)) * .55) * e + .05 * filt(nz(d), 200, 1800) * e
sf.write(f'{TMP}/horn_ship.wav', fade(norm(rev(filt(x, 50, 2400), .9, IRB)[:int(9.2 * SR)], .88), .02, 2.2).astype(np.float32), SR)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/horn_ship.wav', '-ac', '1', '-b:a', '64k', f'{OUT}/horn_ship.mp3'], check=True)
print('sfx3', len(J), round(off / SR, 1), 's', os.path.getsize(f'{OUT}/sfx3.flac') // 1024, 'KB; horn', os.path.getsize(f'{OUT}/horn_ship.mp3') // 1024, 'KB')
