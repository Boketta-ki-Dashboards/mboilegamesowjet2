"""Schritt 17: Klaenge der Ueberwachung fuer 0.13. Alles original synthetisiert, keine Aufnahmen, keine Stimmen.
Schreibt sfx6.flac/json und den Leerlauf des Dienstwagens. python3 17_audio_state.py <tmp> <public/assets/audio>"""
import sys, os, re, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
TMP, OUT = sys.argv[1:3]
# Werkzeuge aus Schritt 13 uebernehmen, ohne dessen Klaenge neu zu schreiben
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '13_audio_departure.py')).read()
exec(src[:src.index("# --- Geist")])
exec(src[src.index("def diesel("):src.index("def gears(")])
exec(src[src.index("def loop("):src.index("d = 6.0; t = T(d + .6)")])
R = np.random.default_rng(13076)
S = {}
# Lederschuhe auf Asphalt: harter Absatz, dann die Sohle
for i in range(5):
    h = tick(.12, R.uniform(330, 430), .012, .5); s = filt(nz(.14), 900, 5200) * env(.14, .006, .028); lo = modes(.14, [(R.uniform(95, 125), .03, 1, 0)])
    S[f'shoe_{i}'] = fade(norm(rev(mix(.34, (h, 0, .8), (lo, 0, .7), (s, R.uniform(.055, .08), .45), (tick(.08, R.uniform(620, 760), .006, .4), .07, .25)), .12, IRS, .34), .7), .001, .08)
# Mantel und Stoff
for i in range(3):
    d = R.uniform(.34, .5); t = T(d); S[f'mantle_{i}'] = fade(norm(filt(nz(d), 260, 3200) * np.sin(np.pi * t / d) ** .8 * (1 + .5 * slow(d, 24, -1, 1)), .5), .02, .1)
for i in range(3):
    # Ruck am Stoff: anspannen, knarzende Naht, dumpfer Koerper
    d = .36; t = T(d); S[f'tug_{i}'] = fade(norm(filt(nz(d), 400, 4600) * np.clip(1 - t / d, 0, 1) ** 1.6 * (1 + .7 * np.sign(np.sin(2 * np.pi * R.uniform(60, 95) * t))) + 1.1 * modes(d, [(R.uniform(70, 96), .06, 1, 0)]), .75), .002, .12)
# Papier, Akte, Mappe
for i in range(3):
    d = R.uniform(.5, .75); t = T(d); S[f'rustle_{i}'] = fade(norm(filt(nz(d), 1400, 9500) * np.clip(slow(d, 30, -.5, 1), 0, 1) ** 1.4 * np.sin(np.pi * t / d) ** .5, .5), .01, .1)
for i in range(2):
    d = .46; t = T(d); S[f'page_{i}'] = fade(norm(filt(nz(d), 900, 8000) * ((t / d) ** 1.4 * (1 - t / d) ** .5) * (1 + .4 * slow(d, 40, -1, 1)) + mix(d, (tick(.05, 1500, .006, .8), d - .09, .25)), .5), .02, .04)
S['folder'] = fade(norm(mix(1.0, (tick(.07, 2100, .007, .3), 0, .6), (tick(.07, 1850, .007, .3), .17, .6), (filt(nz(.5), 200, 1800) * np.sin(np.pi * T(.5) / .5) * (1 + .6 * slow(.5, 45, -1, 1)), .26, .5), (S['rustle_0'], .5, .5)), .55), .002, .12)
# Waehlscheibe: Aufziehen und Ruecklauf mit Impulsen, zweimal; Hoerer
def dial(n):
    up = .05 + n * .035; back = n * .1; L = [(filt(nz(up), 1500, 6000) * .4, 0, .4), (tick(.05, 900, .006), up, .7)]
    for k in range(n): L.append((tick(.045, 1250, .005, .4), up + .06 + k * .1, .55))
    return mix(up + back + .22, *L, (filt(nz(back + .05), 700, 3600) * .3, up + .04, .3), (tick(.06, 700, .008), up + back + .08, .8))
S['dial'] = fade(norm(mix(3.4, (dial(4), 0, 1), (dial(7), .85, 1), (dial(3), 2.25, 1)), .6), .002, .1)
S['receiver'] = fade(norm(mix(.5, (tick(.2, 520, .03, .4), 0, 1), (modes(.4, [(2300, .12, .3, 0)]), .02, .4), (tick(.1, 340, .02), .1, .6)), .6), .001, .1)
# Autotuer und Gardine
S['car_open'] = fade(norm(rev(mix(.9, (tick(.1, 780, .012, .5), 0, .7), (tick(.2, 240, .04), .05, .8), (filt(nz(.4), 300, 1400) * np.linspace(1, .2, int(.4 * SR)) * (1 + .5 * np.sin(2 * np.pi * 27 * T(.4))), .1, .18)), .3, IRS, 1.3), .7), .001, .3)
S['car_close'] = fade(norm(rev(mix(1.0, (modes(.6, [(74, .1, 1.8, 0), (151, .07, 1, 1), (333, .03, .5, 0)]), .02, 1), (tick(.2, 460, .025, .6), .03, .5), (filt(nz(.2), 200, 2500) * env(.2, .002, .03), 0, .6)), .45, IRB, 2.2), .88), .001, .6)
d = .62; t = T(d); S['drape'] = fade(norm(filt(nz(d), 600, 5200) * np.sin(np.pi * t / d) ** .7 * (1 + .3 * slow(d, 28, -1, 1)) + mix(d, *[(tick(.04, 2900 + 120 * i, .007, .1), .03 + i * .06, .3) for i in range(9)]), .5), .01, .08)
# Tuerspalt: langes, leises Scharnier
d = 1.1; t = T(d); S['hinge'] = fade(norm(rev(filt(np.sign(np.sin(ph(np.interp(t, [0, .5, d], [150, 215, 170]) * (1 + .04 * slow(d, 26, -1, 1))))), 260, 2400) * np.sin(np.pi * t / d) ** .8, .5, IRS, 1.8), .45), .03, .4)
# Koerper: Losreissen, Sturz auf Schnee und Stein, gepresster Atem
S['break_free'] = fade(norm(mix(.9, (filt(nz(.4), 500, 6500) * np.clip(1 - T(.4) / .4, 0, 1) ** 1.3 * (1 + np.sign(np.sin(2 * np.pi * 110 * T(.4)))) * .6, 0, .9), (modes(.5, [(62, .09, 1.6, 0), (128, .05, .8, 1)]), .06, 1.2), (tick(.05, 1700, .006), .12, .3), (S['mantle_1'], .2, .7)), .88), .001, .2)
S['fall_snow'] = fade(norm(mix(1.1, (modes(.5, [(48, .1, 1.7, 0), (92, .07, .9, 1)]), .02, 1), (filt(nz(.7), 300, 3600) * env(.7, .01, .13) * (1 + .5 * slow(.7, 50, -1, 1)), .02, .7), (S['mantle_0'], .3, .5)), .85), .002, .3)
S['fall_stone'] = fade(norm(rev(mix(1.1, (modes(.5, [(58, .07, 1.7, 0), (131, .05, 1, 1), (290, .03, .4, 0)]), .02, 1), (tick(.2, 380, .02, .7), .09, .5), (filt(nz(.4), 400, 4200) * env(.4, .003, .05), .03, .5), (S['mantle_2'], .3, .5)), .25, IRS, 1.4), .88), .002, .3)
for i in range(3):
    d = .52; t = T(d); f1, f2 = R.uniform(480, 620), R.uniform(1250, 1500); n = nz(d)
    S[f'strain_{i}'] = fade(norm((filt(n, f1 * .8, f1 * 1.25, 4) + .7 * filt(n, f2 * .85, f2 * 1.2, 4) + .25 * filt(n, 2600, 5200)) * np.minimum(t / .03, 1) * np.clip(1 - t / d, 0, 1) ** .8 * (1 + .25 * slow(d, 22, -1, 1)), .55), .01, .08)
# Zwei Maenner reden hinter der Ecke, unverstaendlich: nur Tonfall durch Formanten, keine Woerter
d = 6.0; t = T(d); y = np.zeros(len(t)); q = .1
while q < d - .6:
    low = R.random() < .5; L = R.uniform(.09, .2); m = int(L * SR); a = int(q * SR); f0 = (98 if low else 128) * (1 + .12 * np.sin(np.linspace(0, 3, m))) * R.uniform(.92, 1.1); p = ph(f0); v = sum(np.sin(p * k) / k ** 1.1 for k in range(1, 16)); F1, F2 = R.uniform(300, 700), R.uniform(850, 1500)
    y[a:a + m] += (filt(v, F1 * .7, F1 * 1.35) + .5 * filt(v, F2 * .8, F2 * 1.2)) * np.sin(np.pi * np.arange(m) / m) ** .6 * R.uniform(.5, 1); q += L + (R.uniform(.3, .8) if R.random() < .16 else R.uniform(.01, .06))
S['murmur'] = fade(norm(rev(filt(y, 110, 1500), .35, IRS, d), .5), .05, .05)
# Entferntes Funkgespraech: dieselbe Art Tonfall, schmalbandig, verrauscht, mit Sprechtaste
def talk(d, base):
    y = np.zeros(int(d * SR)); q = .02
    while q < d - .25:
        L = R.uniform(.07, .16); m = int(L * SR); a = int(q * SR); p = ph(np.full(m, base * R.uniform(.9, 1.15))); v = sum(np.sin(p * k) / k ** .9 for k in range(1, 18)); F1, F2 = R.uniform(400, 800), R.uniform(1100, 2100); y[a:a + m] += (filt(v, F1 * .75, F1 * 1.3) + .8 * filt(v, F2 * .8, F2 * 1.2)) * np.sin(np.pi * np.arange(m) / m) ** .5; q += L + R.uniform(.01, .07)
    return norm(y, 1)
for i, b in enumerate((104, 137)):
    d = 3.4; body = np.tanh(2.2 * filt(talk(d - .6, b), 420, 2700)); S[f'radio_far_{i}'] = fade(norm(mix(d, (tick(.05, 1900, .004, .9), 0, .5), (filt(nz(.18), 600, 5000), .02, .4), (body, .22, .6), (filt(nz(d - .5), 500, 3200) * (.5 + .3 * slow(d - .5, 12, -1, 1)), .2, .1), (filt(nz(.22), 600, 5000), d - .34, .5), (tick(.05, 1500, .004, .9), d - .1, .5)), .5), .002, .02)
off, J, buf, sr = 0, {}, [], 32000
for k, x in S.items():
    x = resample_poly(fade(np.asarray(x, float), .001, .012), 320, 441); J[k] = [round(off / sr, 5), round(len(x) / sr, 5)]; pad = np.zeros(int(.03 * sr)); buf += [x, pad]; off += len(x) + len(pad)
sf.write(f'{OUT}/sfx6.flac', np.clip(np.concatenate(buf), -.99, .99).astype(np.float32), sr, subtype='PCM_16')
json.dump(J, open(f'{OUT}/sfx6.json', 'w'), separators=(',', ':')); print(len(J), round(off / sr, 1), 's', os.path.getsize(f'{OUT}/sfx6.flac') // 1024, 'KB')
# Leerlauf des Vierzylinders: tief, leicht unrund, mit Kipphebeln und Auspuff
d = 6.0; n = d + .6; f = np.full(int(n * SR), 25.0) * (1 + .012 * slow(n, 3, -1, 1)); m = filt(diesel(n, f, .42, 4), 28, 2600) * .8 + mix(n, *[(tick(.03, 2100 + 160 * (i % 4), .004, .5), i * .08, .09 + .04 * (i % 4 == 0)) for i in range(80)]) + .12 * filt(nz(n), 60, 260)
loop('loop_volga', m, d)
A = json.load(open(f'{OUT}/audio.json')); A['loops']['loop_volga'] = {'loop': [3.2, 9.2]}; json.dump(A, open(f'{OUT}/audio.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('loop_volga', os.path.getsize(f'{OUT}/loop_volga.mp3') // 1024, 'KB')
