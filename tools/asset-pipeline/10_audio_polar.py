"""Schritt 10: Klangpaket 0.9.1 (Polar Night). Alles original synthetisiert, ausser Metall/Holz (CC0, siehe Schritt 8) und den
Piper-Stimmen aus Schritt 9. Schreibt sfx2.flac/json und die sechs Sirenen; bestehende Dateien bleiben unveraendert.
python3 10_audio_polar.py <oga-ordner> <stimmen> <tmp> <public/assets/audio>"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
O, VOX, TMP, OUT = sys.argv[1:5]; os.makedirs(TMP, exist_ok=True)
SR = 44100; R = np.random.default_rng(91976); T = lambda d: np.arange(int(d * SR)) / SR; W = f'{O}/100-cc0-metal-and-wood-sfx/100-CC0-wood-metal-SFX/'
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x
def load(p):
    x, r = sf.read(p); x = x.mean(1) if x.ndim > 1 else x
    if r != SR: g = np.gcd(r, SR); x = resample_poly(x, SR // g, r // g)
    return x
def fade(x, a=.004, b=.05): x = x.copy(); n, m = min(len(x), max(1, int(a * SR))), min(len(x), max(1, int(b * SR))); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def trim(x, th=.02): e = np.abs(x); i = np.nonzero(e > th * e.max())[0]; return fade(x[max(0, i[0] - 180):min(len(x), i[-1] + 2200)], .002, .03)
def norm(x, p=.9): return x / (np.abs(x).max() + 1e-9) * p
def speed(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x)
nz = lambda d: R.normal(0, 1, int(d * SR))
def env(d, a, dec): t = T(d); return np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / dec)
def ir(d, dec, hi): n = int(d * SR); return filt(R.normal(0, 1, n) * np.exp(-np.arange(n) / SR / dec), 120, hi) / np.sqrt(n * .02)
IRS, IRB, IRH = ir(1.6, .4, 4500), ir(5, 1.5, 2400), ir(.9, .22, 5200)
def rev(x, w, I): y = fftconvolve(x, I); d = np.zeros(len(y)); d[:len(x)] = x; return d + w * norm(y, np.abs(x).max())
def mix(d, *L):
    y = np.zeros(int(d * SR))
    for x, t, g in L: i = int(t * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
    return y
def slow(d, rate, lo, hi): n = int(d * rate) + 3; return np.interp(np.linspace(0, n - 1.01, int(d * SR)), np.arange(n), R.uniform(lo, hi, n))
def osc(f, k=(1,), g=(1,)): p = 2 * np.pi * np.cumsum(f) / SR; return sum(np.sin(p * a) * b for a, b in zip(k, g))
wood = lambda n: norm(trim(load(W + n + '.ogg')))
S = {}
# --- Rufe und Funk. Zwei Sprecher, tiefer gestimmt; der Funk ist eng, uebersteuert und bricht ein
def voice(v, k, f=.93): return norm(filt(trim(speed(load(f'{VOX}/{v}_{k}.wav'), f), .03), 90, 7500))
def shout(x): y = np.tanh(filt(x, 180, 5200) * 2.6); return norm(rev(y, .42, IRB)[:len(y) + int(1.3 * SR)], .92)
def static(d, g=1): return filt(nz(d), 700, 4200) * slow(d, 9, .35, 1) * g
def click(): return mix(.09, (filt(nz(.02), 500, 5000) * env(.02, .0005, .004), 0, 1), (np.sin(2 * np.pi * 1650 * T(.05)) * env(.05, .001, .012), .004, .35))
def radio(x, g=.06, tail=.22):
    d = len(x) / SR + .28 + tail; n = int(d * SR); y = np.zeros(n); i = int(.2 * SR); y[i:i + len(x)] = np.tanh(filt(x, 480, 2700, 4) * 3.4)
    drop = 1 - .7 * (np.interp(np.arange(n), np.linspace(0, n, int(d * 14) + 2), R.uniform(0, 1, int(d * 14) + 2)) > .9); y = y * drop + static(d, g)[:n]; c = click(); y[:len(c)] += c * .8; y[-len(c):] += c * .9
    s = static(.16, .3); y[-len(s) - 300:-300] += s; return fade(norm(filt(y, 380, 3400), .8), .002, .02)
for i, v in enumerate(('denis', 'dmitri')):
    for k in ('stoyat', 'stoy'): S[f'say_{k}_{i}'] = shout(voice(v, k, .9 - .03 * i))
    for k in ('on_zdes', 'podezd', 'vizhu', 'ne_upusti', 'dvor'): S[f'rad_{k}_{i}'] = radio(voice(v, k))
# Unverstaendlicher Verkehr: Silben umsortiert, damit nie ein bestimmter Satz auffaellt
for i in range(4):
    x = voice(('denis', 'dmitri')[i % 2], f'mur{i}', .96); n = int(.17 * SR); c = [fade(x[a:a + n], .01, .02) for a in range(0, len(x) - n, n)]; R.shuffle(c); S[f'rad_static_{i}'] = radio(filt(np.concatenate(c[:9]), 600, 1900) * .8, .16, .3)
# --- Ausruestung, Mantel, Messer, Atem
for i in range(4): S[f'gear_{i}'] = norm(mix(.32, (filt(speed(wood(f'keys_0{i % 5 + 1}'), .82 + .07 * i)[:int(.2 * SR)], 700, 7000), 0, .8), (sum(np.sin(2 * np.pi * f * T(.2)) * np.exp(-T(.2) / d) for f, d in ((1870 + 90 * i, .03), (2930, .02), (4110, .012))), .015, .16)), .5)
def cloth(d, n):
    y = np.zeros(int(d * SR))
    for _ in range(n): l = R.uniform(.05, .16); g = filt(nz(l), R.uniform(250, 700), R.uniform(1800, 4200)) * np.sin(np.pi * T(l) / l) ** 2 * R.uniform(.2, 1); a = R.integers(0, max(1, len(y) - len(g))); y[a:a + len(g)] += g
    return y
for i in range(3): S[f'coat_{i}'] = fade(norm(cloth(.5, 9), .5), .02, .1)
t = T(1.1); S['knife_draw'] = norm(rev(mix(1.2, (filt(nz(.42), 2600, 9000) * np.linspace(.15, 1, int(.42 * SR)) ** 2, 0, .30), (sum(np.sin(2 * np.pi * f * (1 + .012 * t) * t) * np.exp(-t / d) for f, d in ((3120, .34), (4710, .26), (6480, .17), (2230, .2))), .38, .34), (filt(nz(.05), 1500, 8000) * env(.05, .001, .01), .39, .8)), .25, IRS)[:int(1.7 * SR)], .85)
def breath(d, a, f, rough=0): x = nz(d); e = np.sin(np.pi * np.clip(T(d) / d, 0, 1) ** a) ** 1.5; y = sum(filt(x, q * .82, q * 1.2) * g for q, g in ((f, 1), (f * 2.4, .5), (f * 4.6, .22))); return y * e * (1 + rough * np.sin(2 * np.pi * 34 * T(d)))
S['mil_stun'] = norm(mix(1.7, (breath(.35, .5, 330, .8), 0, 1.3), (norm(filt(voice('denis', 'stoy', .62)[:int(.32 * SR)], 90, 1500)), .03, .7), (breath(.8, .7, 230, .7), .5, .9), (cloth(.6, 12), .1, .3)), .9)
for i in range(3): S[f'mil_pant_{i}'] = norm(mix(1.15, (breath(.45, .8, 300 + 30 * i, .5), 0, 1), (breath(.55, .6, 215 + 18 * i, .7), .5, 1.2)), .75)
# --- Trillerpfeife der Miliz, Telefon, Schaukel, Tueren
t = T(1.15); f = 2750 + 120 * np.sin(2 * np.pi * 34 * t) + 60 * np.sin(2 * np.pi * 5 * t); S['whistle'] = norm(rev(fade(osc(f, (1, 2), (1, .22)) * (.62 + .38 * np.sin(2 * np.pi * 34 * t)) + filt(nz(1.15), 2200, 5200) * .25, .03, .12), .9, IRB)[:int(3.2 * SR)], .7)
def ring(d=1.0):
    y = np.zeros(int((d + .9) * SR))
    for i in range(int(d * 24)):
        g = sum(np.sin(2 * np.pi * f * T(.8) + i) * np.exp(-T(.8) / q) * a for f, q, a in (((1040, .30, 1), (2590, .16, .5), (4380, .08, .25)) if i % 2 else ((1235, .28, 1), (3080, .15, .5), (5120, .07, .25)))); a = int(i / 24 * SR); y[a:a + len(g)] += g * R.uniform(.8, 1)
    return y
S['phone'] = norm(rev(filt(ring(), 700, 6500), .3, IRH)[:int(2.2 * SR)], .75)
for i in range(3):
    d = .9 + .2 * i; t = T(d); f = (620 + 110 * i) * (1 + .16 * np.sin(2 * np.pi * (.62 + .1 * i) * t + i) + .03 * slow(d, 12, -1, 1)); S[f'swing_{i}'] = norm(filt(osc(f, (1, 2.01, 3.02, 4.6), (1, .6, .4, .2)) * np.clip(slow(d, 22, -.4, 1), 0, 1) * np.sin(np.pi * t / d), 400, 5200), .42)
S['door_slam'] = norm(rev(mix(.9, (speed(wood('wood_hit_01'), .6), 0, 1), (speed(wood('metal_close_01'), .8), .02, .35), (np.sin(2 * np.pi * 61 * T(.3)) * env(.3, .003, .07), 0, 1)), .8, IRB)[:int(3 * SR)], .85)
S['locker_creak'] = norm(filt(osc(slow(2.2, 5, 240, 420), (1, 2, 3.01, 5.2), (1, .7, .5, .3)) * np.clip(slow(2.2, 26, -.5, 1), 0, 1) * np.sin(np.pi * T(2.2) / 2.2), 300, 4600), .5)
S['handle_slow'] = norm(mix(1.5, (filt(osc(slow(1.0, 9, 520, 880), (1, 2.02, 3.4), (1, .5, .4)) * np.clip(slow(1.0, 40, -.6, 1), 0, 1), 400, 6000), 0, .3), (wood('lock_open_01'), .95, 1)), .75)
S['shoulder'] = norm(mix(.7, (filt(nz(.12), 120, 1500) * env(.12, .003, .025), 0, 1), (np.sin(2 * np.pi * 78 * T(.2)) * env(.2, .003, .05), 0, 1), (cloth(.4, 9), .02, .35)), .9)
# --- Auto, Lautsprecher, Radio, Dampf, sterbende Lampe
d = 7.5; t = T(d); rpm = np.interp(t, [0, .9, 1.0, 1.5, 3.2, 4.0, 5.6, 7.5], [9, 10, 26, 19, 21, 34, 30, 38]); ph = np.cumsum(rpm * 2) / SR; eng = np.sin(2 * np.pi * ph) + .6 * np.sin(4 * np.pi * ph + 1) + .5 * np.sin(6 * np.pi * ph) + (ph % 1 < .22) * filt(nz(d), 80, 900) * 1.4
star = np.sin(2 * np.pi * 9 * t) ** 2 * filt(nz(d), 200, 1800) * (t < .95) * 1.6; S['car'] = fade(norm(rev(filt(eng * np.interp(t, [0, .95, 1.1, 7.5], [0, 0, 1, .55]) + star, 45, 1300), .7, IRB)[:int(8.5 * SR)], .75), .1, 1.8)
x = np.concatenate([voice(('denis', 'dmitri')[i % 2], f'mur{i}', .84) for i in (3, 1, 4)]); n = int(.23 * SR); c = [fade(x[a:a + n], .015, .03) for a in range(0, len(x) - n, n)]; R.shuffle(c); y = np.tanh(filt(np.concatenate(c[:20]), 520, 1700, 4) * 3); S['speaker'] = fade(norm(rev(mix(5.4, (y, .5, 1), (np.sin(2 * np.pi * 440 * T(.35)) * env(.35, .01, .2), 0, .35), (static(5.2, .05), 0, 1)), 1.3, IRB)[:int(6.5 * SR)], .7), .02, 1.2)
S['radio_hiss'] = fade(norm(filt(static(5, .7) + osc(slow(5, 1.4, 700, 2100), (1,), (.16,)) * slow(5, 3, 0, 1) + .5 * np.interp(np.arange(5 * SR), np.arange(len(y)), y, right=0) * slow(5, 2, 0, 1), 350, 3600), .5), .3, .8)
S['steam'] = fade(norm(filt(nz(3.4), 1400, 8200) * slow(3.4, 4, .5, 1), .38), .7, 1.2)
S['lamp_die'] = norm(mix(1.5, (sum(filt(nz(.05), 1200, 9000) * env(.05, .0006, .008) for _ in range(1)), 0, 1), *[(filt(nz(.04), 1500, 9000) * env(.04, .0006, .006), a, R.uniform(.3, .9)) for a in (.09, .15, .31, .38, .62)], (np.sign(np.sin(2 * np.pi * 100 * T(.7))) * env(.7, .01, .16) * .16, 0, 1), (np.sin(2 * np.pi * np.linspace(1900, 1300, int(.9 * SR)) * T(.9)) * env(.9, .3, .15) * .10, .4, 1)), .6)
# --- Sichtkontakt: eigene Varianten je Anlass
def cl(fr, d, a, dec, dr=0):
    t = T(d); y = 0
    for k, f in enumerate(fr): y = y + osc(f * (1 + dr * t + .004 * np.sin(2 * np.pi * (4.2 + k * .37) * t)), (1, 2, 3, 5), (1, .5, .33, .2)) / len(fr)
    return y * np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / dec)
S['look_first'] = norm(rev(mix(2.8, (cl((208, 220, 311, 330), 2.6, .9, .7, .01), 0, .8), (cl((51.9, 55), 2.6, .5, 1.0), 0, 1.1), (filt(nz(2.2), 3000, 7500) * env(2.2, .85, .12), 0, .12)), .6, IRB)[:int(4.4 * SR)], .82)
S['look_turn'] = norm(rev(mix(1.6, (cl((277, 294, 415, 440), 1.4, .006, .28, -.05), 0, 1), (speed(wood('metal_hit_04'), .5), 0, .5), (np.sin(2 * np.pi * 52 * T(.6)) * env(.6, .003, .18), 0, 1.1)), .5, IRB)[:int(2.8 * SR)], .88)
S['look_close'] = norm(np.tanh(1.6 * norm(rev(mix(1.5, (cl((370, 392, 554, 587, 740), 1.3, .003, .3, .04), 0, 1), (filt(nz(.25), 300, 5000) * env(.25, .002, .05), 0, .8), (np.sin(2 * np.pi * 44 * T(.9)) * env(.9, .003, .26), 0, 1.3)), .35, IRS)[:int(2.1 * SR)])), .95)
S['look_again'] = norm(rev(mix(2.0, (cl((165, 175, 233), 1.8, .16, .5, .015), 0, 1), (speed(wood('metal_sheet_05'), .42), .05, .35)), .6, IRB)[:int(3.2 * SR)], .74)
# --- Geist: menschliches Material, bis zur Unkenntlichkeit gedehnt
h = lambda i, f: norm(filt(speed(voice('dmitri', f'mur{i}', 1), f), 120, 5000))
hum = lambda d, f: sum(np.sin(2 * np.pi * np.cumsum(slow(d, 1.1, q * .985, q * 1.015)) / SR + i) for i, q in enumerate((f, f * 1.06, f * 1.5, f * 2.12)))
S['gh_appear'] = fade(norm(rev(mix(3.2, (hum(3.0, 58) * np.sin(np.pi * T(3) / 3) ** 2, 0, .25), (breath(2.4, 1.3, 380), .3, .35)), 1.0, IRB)[:int(5 * SR)], .5), .4, 1.6)
z = breath(1.7, 1.9, 520, .25); S['gh_notice'] = norm(mix(1.8, (z * np.linspace(.2, 1.2, len(z)), 0, .9), (osc(np.geomspace(190, 760, int(1.7 * SR)), (1, 1.06, 1.5), (1, 1, .6)) * np.linspace(0, 1, int(1.7 * SR)) ** 3, 0, .16), (np.sin(2 * np.pi * 38 * T(1.7)) * np.linspace(0, 1, int(1.7 * SR)) ** 2, 0, .5)), .72)
def scream(d, f0, f1):
    t = T(d); f = f0 + (f1 - f0) * (1 - np.exp(-t * 6)); y = 0
    for k in range(6): y = y + np.sign(osc(f * (1 + .017 * k) * (1 + .05 * np.sin(2 * np.pi * (23 + 7 * k) * t))))
    return filt(y + 2.6 * nz(d), 380, 4200)
S['gh_rush'] = norm(np.tanh(2 * norm(mix(1.2, (scream(1.1, 260, 980) * np.linspace(.15, 1, int(1.1 * SR)) ** 1.5, 0, 1), (speed(h(3, .7), 1)[:int(1.1 * SR)], 0, .5)))), .82)
S['gh_hit'] = norm(np.tanh(2.1 * norm(rev(mix(1.9, (scream(1.3, 1150, 540) * env(1.3, .003, .34), 0, 1), (np.sin(2 * np.pi * np.cumsum(60 - 26 * T(1.3) / 1.3) / SR) * env(1.3, .003, .4), 0, 1.6), (speed(wood('wood_cracking_02'), .7), .02, .6), (breath(.9, .4, 300, .9), .35, 1.1)), .4, IRS)[:int(2.4 * SR)])), .97)
S['gh_gone'] = fade(norm(rev(mix(2.4, (breath(2.0, .45, 420), 0, 1), (hum(2.2, 87) * np.exp(-T(2.2) / .6), 0, .12)), .9, IRB)[:int(4 * SR)], .5), .02, 1.4)
for i in range(2): S[f'shaken_{i}'] = norm(mix(1.7, (breath(.55, .8, 690 + 60 * i) * (1 + .5 * np.sin(2 * np.pi * 7.5 * T(.55))), 0, .9), (breath(.75, .6, 480 + 40 * i) * (1 + .5 * np.sin(2 * np.pi * 6.5 * T(.75))), .68, 1)), .5)
# --- Zwei weitere toedliche Schreckmomente, damit sich keiner sofort wiederholt
def scr(d, f0, f1, vib): t = T(d); f = f0 + (f1 - f0) * (1 - np.exp(-t * 9)); y = sum(np.sign(osc(f * (1 + .013 * k) * (1 + .03 * np.sin(2 * np.pi * (vib + 5 * k) * t)))) for k in range(5)); return filt(y + 1.6 * nz(d), 450, 5000) * np.minimum(t / .005, 1) * np.exp(-np.maximum(t - .5, 0) / .22)
S['scare_behind'] = norm(np.tanh(2 * norm(mix(1.9, (scr(1.5, 480, 1180, 27), .05, .9), (speed(wood('metal_slam_01'), .85), 0, .8), (np.sin(2 * np.pi * np.cumsum(66 - 30 * T(1.3) / 1.3) / SR) * env(1.3, .003, .35), 0, 1.5), (breath(.8, .5, 260, .9), .25, .9)))), .98)
S['scare_stairs'] = norm(np.tanh(2 * norm(rev(mix(1.8, (scr(1.4, 760, 1290, 37), 0, .8), (scr(1.4, 505, 700, 21), .02, .7), (wood('metal_falling_01'), .1, .6), (np.sin(2 * np.pi * np.cumsum(80 - 40 * T(1.2) / 1.2) / SR) * env(1.2, .003, .3), 0, 1.4)), .45, IRH)[:int(2.2 * SR)])), .98)
off = 0; J = {}; buf = []
for k, x in S.items(): x = np.asarray(x, float); x = fade(x, .001, .012); J[k] = [round(off / SR, 5), round(len(x) / SR, 5)]; pad = np.zeros(int(.03 * SR)); buf += [x, pad]; off += len(x) + len(pad)
sf.write(f'{OUT}/sfx2.flac', np.concatenate(buf).astype(np.float32), SR, subtype='PCM_16'); json.dump(J, open(f'{OUT}/sfx2.json', 'w'), separators=(',', ':'))
# --- Sirenen: Lochscheibenmodell (Motorsirene) mit Anlauf, Auslauf, Luftgeraeusch und Gleichlaufschwankung
def rotor(f, air=.18, h=(1, .62, .5, .3, .22, .12)): d = len(f) / SR; n = int(d * SR); f = f[:n] * (1 + .0035 * slow(d, 6, -1, 1)[:n]); y = osc(f, range(1, len(h) + 1), h); return np.tanh(y * .9) + air * filt(nz(d)[:n], 400, 3200) * (.6 + .4 * np.sign(osc(f)))
def wail(d, lo, hi, per, up=.45): t = T(d); u = (t % per) / per; k = np.where(u < up, 1 - np.exp(-4.2 * u / up), np.exp(-2.6 * (u - up) / (1 - up))); return lo + (hi - lo) * k
def enc(name, x, br='64k'): sf.write(f'{TMP}/{name}.wav', x.astype(np.float32), SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/{name}.wav', '-ac', '1', '-b:a', br, f'{OUT}/{name}.mp3'], check=True)
enc('sir_far', fade(norm(rev(filt(rotor(wail(17, 260, 690, 5.6)), 150, 1100), 1.6, IRB)[:int(18 * SR)], .7), 2.5, 4))
enc('sir_near', fade(norm(rev(filt(rotor(wail(11, 300, 820, 3.4)), 190, 3400), .5, IRB)[:int(11.5 * SR)], .8), 1.6, 2.2))
t = T(10); two = np.where((t % 1.5) < .75, 415, 554) * 1.0; two = np.convolve(two, np.ones(900) / 900, 'same'); enc('sir_pass', fade(norm(rev(filt(rotor(two, .1, (1, .7, .55, .35, .3, .2, .12)), 260, 3000), .6, IRB)[:int(10.4 * SR)], .8), .8, 2))
t = T(12); f = np.interp(t, [0, 3.4, 8.2, 12], [40, 1, 1, .32]); f = 38 + 382 * np.where(t < 3.4, 1 - np.exp(-t * 1.1), np.where(t < 8.2, 1, np.exp(-(t - 8.2) * .42))); enc('sir_plant', fade(norm(rev(filt(rotor(f) + .6 * rotor(f * 1.19), 90, 1900), 1.2, IRB)[:int(13 * SR)], .8), .3, 2.5))
y = np.zeros(int(10 * SR)); hit = sum(np.sin(2 * np.pi * f * T(.9)) * np.exp(-T(.9) / q) * a for f, q, a in ((640, .34, 1), (1498, .22, .7), (2460, .12, .5), (3890, .07, .3))); i = 0.
while i < 8.6: a = int(i * SR); y[a:a + len(hit)] += hit * R.uniform(.75, 1); i += .094 + R.uniform(-.004, .004)
enc('sir_bell', fade(norm(rev(filt(y, 350, 4200), .9, IRB)[:int(10.2 * SR)], .7), .02, 1.6))
f1 = 60 + 380 * np.minimum(1, 1 - np.exp(-T(26) * .8)) * (1 - .24 * np.clip(np.sin(2 * np.pi * T(26) / 8.6 - 1), 0, 1)); f2 = 60 + 470 * np.minimum(1, 1 - np.exp(-np.maximum(0, T(26) - 2.2) * .7)) * (1 - .3 * np.clip(np.sin(2 * np.pi * T(26) / 7.1 + .6), 0, 1))
enc('sir_final', fade(norm(rev(filt(rotor(f1) + .8 * rotor(f2) * np.clip(T(26) / 4, 0, 1), 110, 2800), .9, IRB)[:int(27 * SR)], .85), .5, 4), '80k')
print('sfx2', len(J), round(off / SR, 1), 's', os.path.getsize(f'{OUT}/sfx2.flac') // 1024, 'KB')
