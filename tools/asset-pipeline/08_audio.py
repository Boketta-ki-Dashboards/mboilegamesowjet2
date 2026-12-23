"""Schritt 8: Audio. CC0-Aufnahmen schneiden/normalisieren, alles Uebrige original synthetisieren (numpy),
Funkstimmen mit espeak-ng (Originaltexte), Walzer aus legacy/original-game.html (Komposition N. Boketta) neu instrumentieren.
python3 08_audio.py <oga-ordner> <tmp> <public/assets/audio>"""
import sys, os, glob, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
from concurrent.futures import ThreadPoolExecutor
O, TMP, OUT = sys.argv[1:4]; os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
SR = 44100; R = np.random.default_rng(1976); T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x, axis=0)
    return x
def load(p):
    x, r = sf.read(p); x = x.mean(1) if x.ndim > 1 else x
    if r != SR: g = np.gcd(r, SR); x = resample_poly(x, SR // g, r // g)
    return x
def trim(x, th=.02, pre=.004, post=.05):
    e = np.abs(x); i = np.nonzero(e > th * e.max())[0]; a = max(0, i[0] - int(pre * SR)); b = min(len(x), i[-1] + int(post * SR)); return fade(x[a:b].copy(), .001, .02)
def fade(x, a=.005, b=.05):
    n, m = max(1, int(a * SR)), max(1, int(b * SR)); n = min(n, len(x)); m = min(m, len(x)); x = x.copy(); s = (slice(None),) + (None,) * (x.ndim - 1); x[:n] *= np.linspace(0, 1, n)[s]; x[-m:] *= np.linspace(1, 0, m)[s]; return x
def norm(x, p=.9): return x / (np.abs(x).max() + 1e-9) * p
def rmsn(x, r=.12): y = x / (np.sqrt((x ** 2).mean()) + 1e-9) * r; return np.tanh(y * 1.05) / 1.05
def speed(x, f): i = np.arange(0, len(x) - 1, f); return np.interp(i, np.arange(len(x)), x)
def nz(d): return R.normal(0, 1, int(d * SR))
def env(d, a, dec): t = T(d); return np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / dec)
def ir(d, dec, hi=4500, stereo=False): n = int(d * SR); x = R.normal(0, 1, (n, 2) if stereo else n) * (np.exp(-np.arange(n) / SR / dec)[:, None] if stereo else np.exp(-np.arange(n) / SR / dec)); return filt(x, 120, hi) / np.sqrt(n * .02)
IRS = ir(2.8, .7); IRB = ir(5, 1.5, 2600)
def rev(x, w=.3, I=None): I = IRS if I is None else I; y = fftconvolve(x, I)[:len(x) + len(I) // 2]; d = np.zeros(len(y)); d[:len(x)] = x; return d + w * norm(y, np.abs(x).max())
def mix(d, *L):
    y = np.zeros(int(d * SR))
    for x, t, g in L: i = int(t * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
    return y
S = {}
# --- Schritte (Aufnahmen)
sn = sorted(glob.glob(f'{O}/42-snow-and-gravel-footsteps/**/*.*', recursive=True)); sn = [f for f in sn if f.endswith(('.wav', '.ogg', '.flac'))]
snow = [f for f in sn if 'gravel' not in os.path.basename(f).lower()] or sn
for i, f in enumerate(snow[:: max(1, len(snow) // 12)][:12]): S[f'step_snow_{i}'] = norm(filt(trim(load(f)), 60, 9000), .8)
fz = sorted(glob.glob(f'{O}/fantozzis*/**/*.ogg', recursive=True)); st = [f for f in fz if 'stone' in f.lower()] or fz
for i, f in enumerate(st[:6]): x = trim(load(f)); S[f'step_stone_{i}'] = norm(x, .75); w = norm(x, .5); s = filt(nz(.22), 900, 7000) * env(.22, .02, .05) * .30; S[f'step_wet_{i}'] = norm(mix(.42, (w, 0, 1), (s, .02, .8), (filt(nz(.1), 300, 1800) * env(.1, .01, .03), .05, .3)), .75)
ms = sorted(glob.glob(f'{O}/metal-footsteps*/**/*.*', recursive=True)); ms = [f for f in ms if f.endswith(('.wav', '.ogg', '.flac'))]
for i, f in enumerate(ms[:6]):
    x = trim(load(f)); t = T(.5); r = sum(np.sin(2 * np.pi * fr * (1 + .02 * i) * t) * np.exp(-t / dc) for fr, dc in ((212, .10), (387, .08), (611, .06), (1033, .04), (1420, .03))); S[f'step_metal_{i}'] = norm(mix(.55, (norm(x), 0, .8), (r * .12, .004, 1)), .8)
W = f'{O}/100-cc0-metal-and-wood-sfx/100-CC0-wood-metal-SFX/'
for i in range(5): x = trim(load(W + f'wood_hit_0{i + 1}.ogg')); S[f'step_wood_{i}'] = norm(mix(.35, (filt(norm(x), None, 1800), 0, .6), (np.sin(2 * np.pi * 88 * T(.14)) * env(.14, .003, .035), 0, .6), (norm(load(st[i % len(st)]))[:int(.2 * SR)], 0, .25)), .7)
for i in range(5): x = speed(trim(load(st[i % len(st)])), .78); S[f'step_enemy_{i}'] = norm(mix(.6, (norm(filt(x, None, 3800)), 0, .9), (np.sin(2 * np.pi * (62 - 14 * T(.2) / .2) * T(.2)) * env(.2, .004, .05), 0, .9), (norm(trim(load(W + 'keys_0%d.ogg' % (i + 1))))[:int(.12 * SR)], .02, .05)), .9)
for i in range(5): S[f'step_enemy_snow_{i}'] = norm(mix(.7, (speed(S[f'step_snow_{i * 2 % 12}'], .80), 0, 1), (np.sin(2 * np.pi * 55 * T(.2)) * env(.2, .006, .05), 0, .6)), .9)
D = f'{O}/door-open-door-close-set/**/qubodup-Door'
def g1(p): return sorted(glob.glob(p, recursive=True))[0]
for i, n in enumerate(('Open02', 'Open05', 'Open07')): S[f'door_open_{i}'] = norm(trim(load(g1(D + n + '.flac')), .01), .8)
for i, n in enumerate(('Close02', 'Close05', 'Close08')): S[f'door_close_{i}'] = norm(trim(load(g1(D + n + '.flac')), .01), .9)
S['locker_open'] = norm(trim(load(W + 'metal_open_01.ogg'), .01), .8); S['locker_close'] = norm(trim(load(W + 'metal_close_01.ogg'), .01), .85); S['locker_rip'] = norm(mix(1.3, (norm(trim(load(W + 'metal_slam_01.ogg'))), 0, 1), (norm(load(W + 'metal_sheet_03.ogg')), .05, .6), (norm(load(W + 'metal_hit_02.ogg')), .1, .5)), .95)
S['handle'] = norm(trim(load(W + 'lock_open_01.ogg'), .01), .7)
for i, n in enumerate(('metal_hit_01', 'metal_falling_01', 'metal_sheet_05', 'wood_cracking_02')): x = norm(trim(load(W + n + '.ogg'))); S[f'far_clank_{i}'] = norm(rev(filt(speed(x, .7), 80, 1500), 1.6, IRB)[:int(3.6 * SR)], .7)
S['knock'] = norm(rev(mix(1.6, *[(norm(trim(load(W + f'wood_hit_0{k + 1}.ogg'))), k * .33, .9) for k in range(3)]), .35)[:int(2 * SR)], .8)
# --- Papier, Lampe
def paper(d, n, lo=1500, hi=9000):
    y = np.zeros(int(d * SR))
    for _ in range(n): a = R.uniform(0, d * .85); l = R.uniform(.004, .05); g = filt(nz(l), lo * R.uniform(.6, 1.6), hi) * env(l, .001, l / 3) * R.uniform(.1, 1); i = int(a * SR); m = min(len(g), len(y) - i); y[i:i + m] += g[:m]
    return y
S['paper_tear'] = norm(mix(1.0, (filt(nz(.55), 1200, 8000) * (np.linspace(.3, 1, int(.55 * SR)) * (1 + .7 * np.sign(np.sin(2 * np.pi * 47 * T(.55) ** 1.2)))) * env(.55, .02, .6), .05, .35), (paper(.95, 90), 0, .8)), .8)
S['map_open'] = norm(paper(.75, 130, 900, 6500), .6); S['map_close'] = norm(paper(.5, 90, 900, 6000), .5)
ck = lambda f, d: np.sin(2 * np.pi * f * T(.05)) * env(.05, .0008, d)
S['lamp_on'] = norm(mix(.16, (ck(2100, .004), 0, .7), (ck(620, .010), .012, .8), (filt(nz(.03), 2000) * env(.03, .001, .004), .0, .3)), .55); S['lamp_off'] = norm(mix(.14, (ck(1500, .005), 0, .7), (ck(430, .012), .010, .8)), .5)
t = T(1.4); S['stun'] = norm(mix(1.8, (np.sin(2 * np.pi * np.cumsum(1400 + 5200 * np.exp(-t * 7)) / SR) * np.exp(-t * 3.2), 0, .30), (filt(nz(.5), 400, 9000) * env(.5, .002, .07), 0, 1), (np.sin(2 * np.pi * (70 - 30 * t / 1.4) * t) * np.exp(-t * 5), 0, .9)), .9)
S['fuse'] = norm(mix(.9, (filt(nz(.25), 1500, 9000) * env(.25, .001, .03), 0, 1), (np.sign(np.sin(2 * np.pi * 100 * T(.5))) * env(.5, .01, .1) * .2, .05, 1)), .7)
# --- Atem, Herz
def breath(d, a, f, w=.5, rough=0): x = nz(d); e = np.sin(np.pi * np.clip(T(d) / d, 0, 1) ** a) ** 1.5; y = sum(filt(x, q * .82, q * 1.2) * g for q, g in ((f, 1), (f * 2.4, .5), (f * 4.6, .22))); return y * e * (1 + rough * np.sin(2 * np.pi * 34 * T(d)))
for i in range(3): S[f'breath_{i}'] = norm(mix(2.3, (breath(.95, .8, 620 + 40 * i), 0, .8), (breath(1.15, .6, 430 + 30 * i), 1.05, 1)), .45)
for i in range(3): S[f'breath_run_{i}'] = norm(mix(1.1, (breath(.42, .8, 760 + 50 * i), 0, .8), (breath(.5, .6, 520 + 40 * i), .46, 1)), .55)
for i in range(2): S[f'breath_enemy_{i}'] = norm(mix(3.0, (breath(1.2, .8, 260 + 30 * i, rough=.6), 0, 1), (breath(1.6, .5, 190 + 20 * i, rough=.8), 1.25, 1.2)), .8)
hb = lambda f, g: np.sin(2 * np.pi * (f - 12 * T(.24) / .24) * T(.24)) * env(.24, .008, .05) * g
S['heart'] = norm(mix(.7, (hb(58, 1), 0, 1), (hb(50, .7), .20, 1), (filt(nz(.05), 80, 400) * env(.05, .004, .01), 0, .1)), .95)
# --- Stinger
def cl(fr, d, a, dec, dr=0, saw=True):
    t = T(d); y = 0
    for k, f in enumerate(fr): ph = 2 * np.pi * np.cumsum(f * (1 + dr * t + .004 * np.sin(2 * np.pi * (4.2 + k * .37) * t))) / SR; y = y + (np.sin(ph) + (.5 * np.sin(2 * ph) + .33 * np.sin(3 * ph) + .2 * np.sin(5 * ph) if saw else 0)) / len(fr)
    return y * np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / dec)
S['look_0'] = norm(rev(mix(2.2, (cl((311, 329, 466, 493, 698), 2.0, .5, .5), 0, .7), (filt(nz(2.0), 2500, 6000) * env(2.0, .5, .3), 0, .10), (cl((55, 58.3), 2.0, .1, .9), .2, .8)), .5)[:int(3.6 * SR)], .8)
S['look_1'] = norm(rev(mix(2.0, (cl((233, 247, 370, 392), 1.8, .02, .6, -.03), 0, .8), (norm(speed(trim(load(W + 'metal_sheet_02.ogg')), .45)), 0, .5)), .6)[:int(3.4 * SR)], .8)
S['look_2'] = norm(rev(mix(2.4, (cl((880, 932, 1244), 2.2, .9, .3, .02, False), 0, .4), (cl((65.4, 69.3, 98), 2.2, .3, .8), 0, 1)), .5)[:int(3.6 * SR)], .8)
S['alert'] = norm(rev(mix(1.6, (cl((110, 116.5, 164.8, 174.6), 1.5, .01, .45), 0, 1), (np.sin(2 * np.pi * 46 * T(.8)) * env(.8, .004, .25), 0, 1.2), (filt(nz(.3), 200, 3000) * env(.3, .002, .05), 0, .5)), .4)[:int(2.6 * SR)], .95)
for i, b in enumerate((49, 46.2, 43.7)): S[f'stage_{i}'] = norm(rev(mix(3.2, (cl((b, b * 1.5, b * 2.02, b * 2.83), 3.0, .03, 1.1), 0, 1), (norm(speed(trim(load(W + 'metal_hit_04.ogg')), .32)), 0, .35)), .7, IRB)[:int(5.2 * SR)], .8)
def scr(d, f0, f1):
    t = T(d); f = f0 + (f1 - f0) * (1 - np.exp(-t * 9)); y = 0
    for k in range(5): y = y + np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .013 * k) * (1 + .03 * np.sin(2 * np.pi * (31 + 5 * k) * t))) / SR))
    y = filt(y + 1.6 * nz(d), 500, 5200); return y * np.minimum(t / .006, 1) * np.exp(-np.maximum(t - .55, 0) / .22)
S['jumpscare'] = norm(np.tanh(2.0 * norm(mix(1.9, (scr(1.5, 620, 1480), 0, .9), (scr(1.5, 410, 890), .01, .7), (np.sin(2 * np.pi * np.cumsum(72 - 34 * T(1.3) / 1.3) / SR) * env(1.3, .003, .35), 0, 1.4), (norm(trim(load(W + 'metal_slam_01.ogg'))), 0, .9), (norm(speed(load(W + 'metal_sheet_01.ogg'), .5)), .08, .5)))), .98)
S['grab'] = norm(mix(.5, (filt(nz(.2), 150, 1800) * env(.2, .004, .04), 0, 1), (np.sin(2 * np.pi * 70 * T(.2)) * env(.2, .003, .05), 0, 1)), .85)
S['exit_open'] = norm(rev(mix(2.2, (norm(load(W + 'metal_close_01.ogg')), 0, .8), (cl((98, 146.8, 196), 2, .2, .8), .1, .5)), .8, IRB)[:int(4.5 * SR)], .85)
# --- UI
S['ui_focus'] = norm(ck(900, .006), .18); S['ui_ok'] = norm(mix(.3, (ck(520, .012), 0, 1), (paper(.22, 20), .02, .5)), .4); S['ui_back'] = norm(mix(.2, (ck(330, .014), 0, 1), (ck(250, .014), .05, .7)), .35); S['ui_err'] = norm(np.sign(np.sin(2 * np.pi * 110 * T(.16))) * env(.16, .004, .06), .25); S['battery'] = norm(mix(.45, (norm(trim(load(W + 'keys_02.ogg')))[:int(.2 * SR)], 0, .6), (ck(1300, .01), .16, .8), (ck(700, .012), .26, .8)), .55)
# --- Sprite schreiben
off = 0; J = {}; buf = []
for k, x in S.items(): x = np.asarray(x, float); J[k] = [round(off / SR, 5), round(len(x) / SR, 5)]; pad = np.zeros(int(.03 * SR)); buf += [x, pad]; off += len(x) + len(pad)
sf.write(f'{OUT}/sfx.flac', np.concatenate(buf).astype(np.float32), SR, subtype='PCM_16'); json.dump(J, open(f'{OUT}/sfx.json', 'w'), separators=(',', ':'))
# --- Loops: Kopf 0.25 s + Periode + 0.25 s; Laufzeit setzt loopStart/loopEnd
PR = .25
def loop(name, d, f, br='96k'):
    x = f(d + 3.0); n = int(d * SR); m = int(3.0 * SR); y = x[:n].copy(); w = np.linspace(0, 1, m)[:, None]; y[:m] = x[:m] * np.sqrt(w) + x[n:n + m] * np.sqrt(1 - w); y = norm(y, .8); p = int(PR * SR); z = np.concatenate([y[-p:], y, y[:p]]); enc(name, z, br); META[name] = dict(loop=[PR, PR + d])
def enc(name, z, br='96k'): sf.write(f'{TMP}/{name}.wav', z.astype(np.float32), SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/{name}.wav', '-b:a', br, f'{OUT}/{name}.mp3'], check=True)
META = {}
def st2(f): return np.stack([f(), f()], 1)
def slow(d, rate, lo, hi): n = int(d * rate) + 3; return np.interp(np.linspace(0, n - 1.01, int(d * SR)), np.arange(n), R.uniform(lo, hi, n))
def wind(d, base=(180, 900), howl=.35, g=(.35, 1.0)):
    def one(): x = nz(d); y = filt(x, 60, base[0]) * 1.6 + filt(x, base[0], base[1]) * slow(d, .5, *g); h = sum(np.sin(2 * np.pi * np.cumsum(slow(d, .7, f * .9, f * 1.12)) / SR) * slow(d, .35, 0, 1) ** 3 for f in (310, 415, 540)); return y / 2 + howl * filt(h * (1 + .4 * nz(d)), 200, 1200) * .12
    return st2(one)
def rain(d):
    def one():
        y = filt(nz(d), 1800, 9000) * .16 + filt(nz(d), 200, 1200) * .10
        for _ in range(int(d * 16)): i = R.integers(0, int((d - .1) * SR)); f = R.uniform(900, 3800); l = T(.05); y[i:i + len(l)] += np.sin(2 * np.pi * f * l * (1 + 3 * l)) * np.exp(-l / .008) * R.uniform(.02, .16)
        return y
    return st2(one)
def sea(d): return st2(lambda: filt(nz(d), 80, 900) * (slow(d, .16, .1, 1) ** 2) * .9 + filt(nz(d), 900, 4200) * (slow(d, .16, 0, 1) ** 4) * .25)
def hum(d, f=50, g=.3): t = T(d); return st2(lambda: sum(np.sin(2 * np.pi * f * k * t + R.uniform(0, 6)) * a for k, a in ((1, 1), (2, .8), (3, .3), (4, .35), (6, .15), (8, .1))) * g * slow(d, .3, .8, 1) + filt(nz(d), 40, 260) * .5)
def machine(d):
    x = hum(d, 49.7, .16); t = T(d); c = filt(nz(d), 200, 1600) * (np.maximum(0, np.sin(2 * np.pi * t * (96 / 60) * 1)) ** 8) * .35; return x + np.stack([c, np.roll(c, 900)], 1)
def bed(L): return lambda d: sum(f(d) * g for f, g in L)
loop('amb_snow', 26, bed([(wind, 1)])); loop('amb_blizz', 22, bed([(lambda d: wind(d, (240, 1500), .7, (.6, 1.4)), 1)])); loop('amb_rain', 20, bed([(rain, 1), (lambda d: wind(d, (140, 500), .05), .25)])); loop('amb_sea', 26, bed([(sea, 1), (lambda d: wind(d, (200, 1000), .3), .45)])); loop('amb_industry', 20, bed([(machine, 1), (lambda d: wind(d, (160, 700), .1), .35)])); loop('amb_city', 24, bed([(lambda d: hum(d, 50, .03), 1), (lambda d: wind(d, (120, 420), .12, (.3, .8)), .7)])); loop('amb_indoor', 16, bed([(lambda d: hum(d, 50, .10), 1)]), '64k'); loop('lampbuzz', 6, bed([(lambda d: hum(d, 100, .3), 1)]), '64k')
# Spannung / Verfolgung
def drone(root):
    def f(d): t = T(d); return st2(lambda: sum(np.sin(2 * np.pi * np.cumsum(slow(d, .2, r * .995, r * 1.006)) / SR + R.uniform(0, 6)) * slow(d, .18, .1, 1) * a for r, a in ((root, 1), (root * 1.0595, .5), (root * 1.498, .6), (root * 2.01, .35), (root * 2.83, .18), (root * 4.04, .07))) + filt(nz(d), 100, 500) * .12)
    return f
loop('mus_tension', 32, drone(41.2)); loop('mus_dread', 28, lambda d: drone(36.7)(d) + .35 * np.stack([filt(cl((587, 622, 830), d, 6, 9e9, 0, False) * slow(d, .3, 0, 1) ** 2, 300, 3000)] * 2, 1))
def chase(d):
    y = np.zeros((int(d * SR), 2)); b = .4; n = int(d / b); drum = norm(np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-T(.35) * 26)) / SR) * env(.35, .002, .10)); tk = filt(nz(.06), 2500, 8000) * env(.06, .001, .012)
    seq = [41.2, 41.2, 43.7, 41.2, 49, 46.2, 43.7, 41.2]
    for i in range(n):
        q = int(i * b * SR); a = drum * (1 if i % 4 in (0, 3) else .55); m = min(len(a), len(y) - q); y[q:q + m] += a[:m, None] * .9; f = seq[(i // 4) % 8] * 2; s = cl((f, f * 1.0595, f * 2), .38, .005, .12); m = min(len(s), len(y) - q); y[q:q + m] += s[:m, None] * np.array([.34, .28]); h = int((i + .5) * b * SR); m = min(len(tk), max(0, len(y) - h)); y[h:h + m] += tk[:m, None] * np.array([.05, .11])
    pad = st2(lambda: filt(cl((329, 349, 493, 523), d, 1, 9e9) * slow(d, .6, .2, 1), 200, 2600)); return y + .22 * pad
x = chase(12.8 + .5); n = int(12.8 * SR); p = int(PR * SR); y = norm(x[:n], .85); enc('mus_chase', np.concatenate([y[-p:], y, y[:p]]), '112k'); META['mus_chase'] = dict(loop=[PR, PR + 12.8])
# --- «Вальс полярной ночи» (Komposition: Niklas Boketta, aus dem Originalspiel portiert)
BEAT = .92; BAR = BEAT * 3; mf = lambda m: 440 * 2 ** ((m - 69) / 12)
BASS = [45, 45, 50, 45, 41, 50, 40, 45, 45, 45, 50, 43]; FIFTH = [52, 52, 57, 52, 48, 57, 47, 52, 52, 52, 57, 50]
MEL = [[69,0,2],[72,2,1],[71,3,1],[69,4,2],[67,6,1],[69,7,2],[64,9,3],[65,12,1],[69,13,2],[72,15,1],[76,16,2],[74,18,1],[72,19,2],[71,21,1],[69,22,3],[67,24,1],[64,25,1],[65,26,1],[69,27,2],[71,29,1],[74,30,2],[76,32,1],[77,33,2],[76,35,1],[74,36,2],[72,38,1],[71,39,2],[69,41,4]]
def pluck(f, d, br=.5):
    from scipy.signal import lfilter
    N = int(SR / f); n = int(d * SR); b = filt(R.uniform(-1, 1, N), None, 3000 + 6000 * br); x = np.zeros(n); x[:N] = b; dc = .996; a = np.zeros(N + 2); a[0] = 1; a[N] = -dc * .5; a[N + 1] = -dc * .5; return fade(lfilter([1], a, x), .001, .05)
def bow(f, d, g=1): t = T(d); ph = 2 * np.pi * np.cumsum(f * (1 + .005 * np.sin(2 * np.pi * 4.8 * t) * np.minimum(t / .6, 1))) / SR; y = sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 9)); return filt(y * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5, 120, 2200) * g
def waltz():
    L = BAR * 14; y = np.zeros(int((L + 4) * SR)); a = lambda x, t, g: y.__setitem__(slice(int(t * SR), int(t * SR) + len(x)), y[int(t * SR):int(t * SR) + len(x)] + x * g)
    for b in range(14):
        t0 = b * BAR; B = BASS[b % 12]; a(pluck(mf(B - 12), 2.2, .1), t0, .55)
        for k in (1, 2): [a(pluck(mf(m), 1.0, .3), t0 + k * BEAT, .13) for m in (B + 12, FIFTH[b % 12] + 12)]
        a(bow(mf(B), BAR * 1.05), t0, .045); a(bow(mf(FIFTH[b % 12]), BAR * 1.05), t0, .035)
    for m, t, l in MEL:
        d = l * BEAT; n = max(1, int(d / .115)); [a(pluck(mf(m), .5, .55), t * BEAT + k * .115, .30 * (1 if k == 0 else .5 + .15 * (k % 2))) for k in range(n)]; a(bow(mf(m), d * 1.05), t * BEAT, .10)
    return y
wz = waltz(); wz = norm(rev(wz, .35, ir(2.4, .8))[:len(wz)], .8); c = np.zeros(len(wz)); idx = R.integers(0, len(c), int(len(c) / SR * 9)); c[idx] = R.uniform(-1, 1, len(idx)); c = filt(c, 900, 7000) * .5 + nz(len(c) / SR)[:len(c)] * .0025
enc('mus_waltz', np.stack([wz + c, np.roll(wz, 340) + c], 1) * .8, '112k'); META['mus_waltz'] = dict(loop=[0.05, len(wz) / SR - .1])
gr = norm(rev(filt(np.tanh(speed(wz, .985) * 2.2), 380, 2600, 3), .5)[:int(24 * SR)] + 2.5 * c[:int(24 * SR)], .8); enc('gramophone', fade(gr, 1.5, 3), '64k')
fin = np.zeros(int(46 * SR)); [fin.__setitem__(slice(int(i * 5.6 * SR), int(i * 5.6 * SR) + int(7 * SR)), fin[int(i * 5.6 * SR):int(i * 5.6 * SR) + int(7 * SR)] + sum(bow(mf(m), 7, .5) for m in ch)) for i, ch in enumerate(((45, 57, 60, 64), (41, 57, 60, 65), (38, 57, 62, 65), (40, 56, 59, 64), (45, 57, 64, 69), (43, 55, 62, 67), (45, 57, 61, 64)))]
enc('mus_finale', fade(norm(rev(fin, .6, IRB)[:len(fin)], .8), .5, 4), '96k')
# --- Sirene, Nebelhorn, Zug
sr = load(f'{O}/storm-siren/storm_3_siren.ogg'); sr = sr[:int(16 * SR)]; enc('siren_far', fade(norm(rev(filt(sr, 150, 1300), 1.4, IRB)[:int(18 * SR)], .7), 1.5, 5), '64k')
t = T(9); f = 520 + 180 * np.sin(2 * np.pi * .27 * t - 1.2); y = sum(np.sin(2 * np.pi * k * np.cumsum(f) / SR) / k for k in (1, 2, 3, 5)); enc('siren_near', fade(norm(rev(filt(y, 250, 2600), .8, IRB)[:int(10 * SR)], .7), 1.2, 3), '64k')
t = T(4); y = sum(np.sin(2 * np.pi * 92 * k * t * (1 - .01 * t)) / k for k in range(1, 9)); enc('foghorn', fade(norm(rev(filt(y * np.minimum(t / .3, 1) * np.minimum((4 - t) / .8, 1), 60, 700), 1.3, IRB)[:int(7 * SR)], .8), .1, 2), '64k')
d = 14; t = T(d); y = np.zeros(len(t)); [y.__setitem__(slice(int(a * SR), int(a * SR) + int(.2 * SR)), y[int(a * SR):int(a * SR) + int(.2 * SR)] + filt(nz(.2), 60, 900) * env(.2, .004, .04)) for i in range(16) for a in (i * .85 + .1, i * .85 + .27) if a < d - .3]; hrn = sum(np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) for f in (233, 311, 370)) * (((t > 1) & (t < 2.2)) | ((t > 2.8) & (t < 5.0))); enc('train', fade(norm(rev(filt(y * 1.5 + filt(hrn * .14, 150, 900), 50, 1500), 1.0, IRB)[:int(15 * SR)], .8) * np.sin(np.pi * np.linspace(.05, .97, int(15 * SR))), .5, 2), '64k')
# --- Stimmen
VO = {
 'intro01': 'Внимание. Говорит Воркута. Московское время — двадцать три часа двенадцать минут. Ночная смена не вышла на поверхность. Девять плакатов исчезли. Просьба к гражданам: не открывать двери.',
 'intro02': 'Внимание. Говорит Норильск. Трубы сегодня не дымят. Девять плакатов исчезли. Свет подаётся по расписанию. Не смотрите на свет.',
 'intro03': 'Внимание всем судам. Говорит Мурманск. Маяк отвечает не нашим голосом. Девять плакатов исчезли.',
 'intro04': 'Говорит Ленинград. Во дворах слышны шаги. Это ваши шаги. Девять плакатов исчезли. Повторяю. Это ваши шаги.',
 'intro05': 'Говорит Волгоград. На площади горит один фонарь. Под фонарём никого нет. Девять плакатов исчезли.',
 'intro06': 'Говорит Свердловск. Вторая смена, займите рабочие места. Первая смена не вернулась. Девять плакатов исчезли.',
 'intro07': 'Говорит Новосибирск. Представление отменяется. Зрителей просят оставаться на местах. Девять плакатов исчезли.',
 'intro08': 'Говорит Магадан. Дальше дороги нет. Девять плакатов исчезли. Держитесь ближе к фонарям.',
 'intro09': 'Говорит Владивосток. Туман поднимается по лестнице. Девять плакатов исчезли. Не спускайтесь один.',
 'intro10': 'Говорит Москва. Говорит Москва. Восемьдесят один плакат возвращён. Осталось девять. Архив открыт. Вас ждут.',
 'exit': 'Все девять. Выход открыт. Идите к выходу. Не оборачивайтесь.',
 'mid6': 'Шесть. Он знает ваше имя. Продолжайте.',
 'finale': 'Девяносто. Расследование закончено. Гражданин, посмотрите на последний плакат. На нём — вы.'}
WH = {'wh_stop': 'стой', 'wh_docs': 'ваши документы', 'wh_see': 'я тебя вижу', 'wh_nine': 'девять', 'wh_behind': 'сзади', 'wh_home': 'иди домой'}
def esp(txt, f, v, s, p): subprocess.run(['espeak-ng', '-v', v, '-s', str(s), '-p', str(p), '-w', f, txt], check=True); return load(f)
def vo(kv):
    k, txt = kv; x = esp(txt, f'{TMP}/{k}.wav', 'ru', 118, 22); x = np.concatenate([np.zeros(int(.9 * SR)), x, np.zeros(int(.7 * SR))]); x = np.tanh(filt(norm(x), 420, 2700, 4) * 3.2); rr = np.random.default_rng(len(k) * 7 + sum(map(ord, k))); n = len(x); h = filt(rr.normal(0, 1, n), 500, 3500) * .05; h[:int(.5 * SR)] *= 3; f = 1 - .55 * (np.interp(np.arange(n), np.linspace(0, n, 40), rr.uniform(0, 1, 40)) > .86); t = np.arange(n) / SR; w = .035 * np.sin(2 * np.pi * (940 + 60 * np.sin(2 * np.pi * .31 * t)) * t); enc('vo_' + k, fade(norm(x * f + h + w, .85), .02, .2), '56k'); return k, round(n / SR, 2)
with ThreadPoolExecutor(4) as ex: vd = dict(ex.map(vo, VO.items()))
for k, txt in WH.items(): x = esp(txt, f'{TMP}/{k}.wav', 'ru+whisper', 105, 15); x = filt(norm(speed(x, .92)), 250, 6500); enc(k, fade(norm(rev(np.concatenate([x, np.zeros(SR // 2)]), .8), .7), .01, .3), '64k')
json.dump(dict(loops=META, voice={k: dict(text=VO[k], dur=d) for k, d in vd.items()}), open(f'{OUT}/audio.json', 'w'), ensure_ascii=False, indent=0)
print('sprite', len(J), round(off / SR, 1), 's; total KB', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024)
