"""Schritt 20: Klaenge fuer 0.17: Tasche und Gegenstaende, Telefon, Schrankausbruch, fallende Hindernisse, Zielerfassung auf der
Karte, Treppenhaus und drei neue Staedte. Alles original synthetisiert, keine Aufnahmen und keine Stimmen. Schreibt sfx8.flac/json.
python3 20_audio_last.py <tmp> <public/assets/audio>"""
import sys, os, json, numpy as np
from scipy.signal import resample_poly
TMP, OUT = sys.argv[1:3]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '13_audio_departure.py')).read()
exec(src[:src.index("# --- Geist")])
R = np.random.default_rng(17017)
S = {}
hump = lambda d, p=.6: np.sin(np.pi * np.clip(T(d) / d, 0, 1)) ** p
cloth = lambda d, lo=260, hi=3600, r=16: filt(nz(d), lo, hi) * hump(d) * np.clip(slow(d, r, -.3, 1), 0, 1)
clack = lambda f, g=1: mix(.16, (tick(.05, f, .006, .7), 0, g), (modes(.14, [(f * 1.9, .03, .5, 0), (f * 3.1, .018, .3, 1)]), .001, g * .8))
def bits(d, n, a, b, lo, hi, dec=.03, g=.6):
    """Splitter: viele kurze helle Teilchen, erst dicht, dann vereinzelt"""
    return mix(d, *[(modes(.16, [(R.uniform(lo, hi), R.uniform(dec * .5, dec), 1, 0), (R.uniform(hi, hi * 1.7), dec * .4, .5, 1)]), a + (b - a) * R.random() ** 1.8, R.uniform(.15, 1) * g) for _ in range(n)])
# --- Tasche: Segeltuch, zwei Metallverschluesse
d = .72; S['bag_open'] = fade(norm(mix(d, (clack(1450), 0, .8), (clack(1620), .09, .7), (cloth(.55), .12, 1)), .6), .001, .1)
d = .6; S['bag_close'] = fade(norm(mix(d, (cloth(.38, 220, 2800), 0, 1), (clack(1320), .36, .9), (clack(1500), .45, .9)), .6), .004, .08)
d = .34; S['item_pick'] = fade(norm(mix(d, (cloth(.24, 400, 4200, 24), 0, .8), (clack(980), .13, .5)), .55), .002, .06)
d = .3; S['item_no'] = fade(norm(mix(d, (modes(.2, [(146, .05, 1, 0), (219, .03, .6, 1)]), 0, 1), (modes(.2, [(123, .06, 1, 0)]), .11, .9)), .45), .002, .06)
d = .5; S['item_drop'] = fade(norm(mix(d, (cloth(.2), 0, .5), (modes(.25, [(170, .03, 1, 0), (540, .02, .5, 1)]), .2, 1), (tick(.06, 700, .01, .5), .33, .5)), .6), .002, .08)
# --- Gebrauchen: jedes klingt nach dem, was es ist
d = 1.1; S['use_battery'] = fade(norm(mix(d, (clack(900), 0, .8), (filt(nz(.2), 900, 5000) * hump(.2), .14, .35), (modes(.2, [(310, .04, 1, 0), (1240, .02, .5, 1)]), .36, .8), (modes(.2, [(350, .04, 1, 0), (1420, .02, .5, 1)]), .55, .8), (clack(1180), .86, 1)), .6), .001, .08)
d = 1.35; S['use_cell50'] = fade(norm(mix(d, (clack(820), 0, .8), (modes(.25, [(240, .05, 1, 0), (980, .02, .5, 1)]), .3, 1), (modes(.25, [(262, .05, 1, 0), (1100, .02, .5, 1)]), .62, 1), (clack(1100), .98, 1), (np.sin(ph(np.interp(T(.28), [0, .28], [300, 620]))) * .12 * hump(.28), 1.04, .7)), .6), .001, .1)
crunch = lambda d: filt(nz(d), 700, 6200) * np.clip(slow(d, 62, -.9, 1), 0, 1) ** 1.6 * hump(d, .5)
d = 1.5; S['use_ration'] = fade(norm(mix(d, (filt(nz(.4), 1700, 9000) * np.clip(slow(.4, 40, -.4, 1), 0, 1) * hump(.4), 0, .6), (crunch(.24), .46, 1), (crunch(.22), .78, .8), (crunch(.2), 1.06, .7)), .5), .004, .15)
gulp = lambda f: np.sin(ph(np.interp(T(.17), [0, .07, .17], [f, f * .62, f * 1.25]))) * hump(.17, .8) + .3 * filt(nz(.17), 200, 900) * hump(.17)
d = 1.9; S['use_tonic'] = fade(norm(mix(d, (modes(.3, [(2350, .05, 1, 0), (3900, .03, .5, 1)]), 0, .5), (filt(nz(.22), 1800, 9000) * env(.22, .004, .05), .05, .55), (gulp(210), .5, 1), (gulp(196), .84, 1), (gulp(188), 1.16, .9), (modes(.35, [(1980, .07, 1, 0), (3300, .03, .5, 1)]), 1.58, .5)), .55), .002, .12)
d = 1.6; shake = mix(.7, *[(filt(nz(.07), 1300, 7000) * hump(.07), q, .8) for q in (0, .1, .21, .31, .42, .53)])
S['use_protein'] = fade(norm(mix(d, (shake, 0, .8), (gulp(178), .8, 1), (gulp(168), 1.16, 1)), .5), .004, .15)
d = .9; t = T(.62); S['use_cracker'] = fade(norm(mix(d, (filt(nz(.09), 2400, 9500) * env(.09, .002, .03), 0, .8), (filt(nz(.62), 1500, 9000) * (.35 + .65 * np.clip(slow(.62, 48, -.2, 1), 0, 1)) * np.clip(t / .05, 0, 1), .1, .6)), .5), .001, .2)
d = .8; S['use_pradio'] = fade(norm(mix(d, (clack(1500), 0, .8), (filt(nz(.5), 900, 5200) * (.4 + .6 * np.clip(slow(.5, 22, -.2, 1), 0, 1)) * hump(.5, .4), .14, .7)), .5), .001, .12)
d = 1.0; S['use_felt'] = fade(norm(mix(d, (cloth(.42, 180, 2000, 11), 0, 1), (cloth(.4, 180, 2200, 12), .48, .9)), .5), .01, .12)
d = 2.0; S['use_thermos'] = fade(norm(mix(d, (filt(nz(.34), 900, 4200) * (1 + .7 * np.sin(2 * np.pi * 21 * T(.34))) * hump(.34), 0, .5), (filt(nz(.7), 500, 3600) * np.interp(T(.7), [0, .08, .6, .7], [0, 1, .8, 0]) * (1 + .4 * slow(.7, 30, -1, 1)), .46, .6), (gulp(190), 1.3, 1), (gulp(182), 1.62, .9)), .5), .006, .15)
# --- Ablenkung
d = .45; S['cracker_land'] = fade(norm(mix(d, (tick(.06, 900, .01, .6), 0, 1), (tick(.06, 1100, .009, .5), .13, .6), (tick(.05, 1250, .008, .5), .21, .35), (filt(nz(.24), 2200, 9000) * .3, .2, .5)), .5), .0008, .1)
d = 1.7; bang = np.tanh(3.2 * mix(.5, (filt(nz(.4), 90, 9500) * env(.4, .0006, .045), 0, 1), (modes(.4, [(74, .1, 1.3, 0), (128, .07, .8, 1)]), 0, 1)))
S['cracker_bang'] = fade(norm(rev(mix(d, (bang, 0, 1), (bang[: int(.2 * SR)], .11, .45), (bang[: int(.16 * SR)], .19, .28)), .55, IRB, d), .95), .0003, .5)
d = 2.6; t = T(d); tune = sum(np.sin(ph(np.interp(t, [0, .5, .9, d], [900, 2400, 1300, 1300]) * (1 + .01 * slow(d, 9, -1, 1))) * k) / k for k in (1, 2)) * np.interp(t, [0, .05, .9, 1, d], [0, .5, .35, 0, 0])
mel = np.zeros(len(t))
for i, m in enumerate([7, 5, 4, 5, 7, 12, 11, 9]): a = int((1.0 + i * .19) * SR); n = min(int(.24 * SR), len(t) - a); u = np.arange(max(0, n)) / SR; mel[a:a + n] += sum(np.sin(2 * np.pi * 330 * 2 ** (m / 12) * k * u) / k ** 1.3 for k in range(1, 6)) * np.exp(-u * 5)
S['pradio_on'] = fade(norm(np.tanh(1.6 * filt(mix(d, (clack(1500), 0, .8)) + tune * .5 + mel * .8 + .16 * nz(d), 380, 3600)), .6), .001, .3)
# --- Telefon
d = 1.0; S['phone_rip'] = fade(norm(mix(d, (filt(nz(.3), 400, 4200) * hump(.3) * (1 + .6 * slow(.3, 90, -1, 1)), 0, .8), (tick(.1, 520, .012, .9), .31, 1.2), (modes(.5, [(1870, .16, .7, 0), (2790, .1, .5, 1)]), .33, .6), (filt(nz(.24), 900, 5200) * env(.24, .002, .05), .32, .8), (tick(.07, 900, .01, .5), .62, .4)), .75), .003, .2)
d = 1.9; S['phone_smash'] = fade(norm(rev(mix(d, (tick(.14, 260, .02, .9), 0, 1.2), (filt(nz(.3), 500, 7000) * env(.3, .0006, .05), 0, 1), (modes(1.3, [(1900, .5, .7, 0), (2870, .34, .5, 1), (4300, .2, .3, 0)]), .004, .6), (bits(1.1, 22, .03, .95, 900, 3400), 0, .8), (modes(.3, [(150, .05, 1, 0)]), .34, .6)), .3, IRS, d), .92), .0004, .4)
# --- Schrankausbruch: Tuer fliegt auf, trifft, Koerper faellt
d = 1.7; S['burst_door'] = fade(norm(np.tanh(1.5 * rev(mix(d, (modes(1.1, [(94, .2, 1.6, 0), (186, .16, 1.2, 1), (377, .12, .9, 0), (840, .08, .5, 1), (1610, .05, .35, 0)]), 0, 1.2), (filt(nz(.5), 300, 7500) * env(.5, .0008, .07), 0, 1), (tick(.14, 210, .03, .9), .17, 1.2), (modes(.9, [(131, .16, 1, 0), (452, .1, .6, 1), (1270, .07, .4, 0)]), .2, .8), (bits(.9, 8, .3, 1.1, 1200, 3200, .05), 0, .4)), .32, IRS, d)), .97), .0003, .4)
d = 1.2; S['body_fall'] = fade(norm(mix(d, (cloth(.22, 200, 2400), 0, .5), (modes(.35, [(62, .08, 1.5, 0), (104, .05, .9, 1)]), .2, 1.3), (filt(nz(.2), 120, 1700) * env(.2, .002, .04), .2, 1), (modes(.3, [(78, .06, 1, 0)]), .38, .8), (cloth(.5, 240, 2800), .44, .5)), .85), .004, .2)
# --- Umgestossenes
d = 1.6; S['top_wood'] = fade(norm(rev(mix(d, (filt(nz(.3), 200, 1500) * hump(.3) * (1 + .5 * slow(.3, 50, -1, 1)), 0, .5), (modes(.5, [(126, .07, 1.3, 0), (288, .05, .8, 1), (560, .03, .5, 0)]), .3, 1.2), (filt(nz(.2), 300, 5200) * env(.2, .001, .04), .3, .8), *[(tick(.09, R.uniform(300, 900), .018, .7), q, R.uniform(.3, .8)) for q in (.48, .6, .67, .83, 1.02)]), .2, IRB, d), .9), .004, .35)
d = 2.0; S['top_metal'] = fade(norm(rev(mix(d, (modes(.9, [(212, .22, 1, 0), (467, .18, .9, 1), (981, .12, .6, 0), (1730, .07, .4, 1)]), .24, 1.1), (filt(nz(.25), 500, 7000) * env(.25, .0008, .05), .24, .8), (modes(.7, [(236, .15, .8, 0), (530, .12, .7, 1), (1150, .08, .4, 0)]), .62, .7), (modes(.5, [(251, .1, .6, 0), (560, .08, .5, 1)]), .86, .45), (filt(nz(.7), 700, 3800) * np.clip(slow(.7, 24, -.5, 1), 0, 1), .9, .25)), .35, IRB, d), .9), .002, .5)
d = 1.9; S['top_glass'] = fade(norm(rev(mix(d, (modes(.3, [(160, .05, 1, 0)]), .22, .8), (filt(nz(.2), 2500, 10500) * env(.2, .0006, .04), .22, .8), (bits(1.5, 46, .22, 1.5, 2100, 5200, .07), 0, 1)), .2, IRB, d), .85), .002, .4)
d = .9; S['top_light'] = fade(norm(mix(d, (cloth(.5, 250, 3200), 0, .8), (tick(.08, 640, .014, .6), .34, .8), (tick(.07, 820, .012, .5), .5, .5)), .6), .006, .2)
d = .8; S['kick_wood'] = fade(norm(rev(mix(d, (modes(.35, [(112, .05, 1.4, 0), (243, .035, .8, 1)]), 0, 1.2), (filt(nz(.14), 300, 5600) * env(.14, .0008, .03), 0, 1), (bits(.5, 7, .06, .4, 500, 1400, .03), 0, .5)), .22, IRB, d), .92), .0005, .2)
d = 1.1; t = T(d); S['scrape'] = fade(norm(filt(nz(d), 260, 2600) * hump(d, .5) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 27 * t + 2 * np.sin(5 * t)))) + .25 * filt(np.sign(np.sin(ph(np.interp(t, [0, d], [88, 71])))), 120, 1400) * hump(d), .65), .03, .15)
# --- Zielerfassung: Laufschlitten, Raste, Aufreissen, Bestaetigung. Feinmechanik, kein Synthesizerklang
def rail(d, f0, f1, g=1):
    t = T(d); rate = np.interp(t, [0, d * .35, d], [18, 46, 9]); k = (np.cumsum(rate) / SR) % 1
    return (filt(nz(d), 900, 6800) * np.exp(-k * 9) * .8 + .22 * filt(np.sin(ph(np.interp(t, [0, d], [f0, f1]))), 200, 4000)) * np.interp(t, [0, .04, d * .8, d], [0, 1, .7, 0]) * g
d = .86; S['tgt_slide'] = fade(norm(mix(d, (rail(.5, 210, 330), 0, 1), (clack(1250), .42, .5), (rail(.42, 240, 390), .4, 1), (clack(1400), .8, .6)), .45), .004, .04)
d = .3; S['tgt_lock'] = fade(norm(mix(d, (clack(1120), 0, 1), (clack(1680), .045, .9), (modes(.24, [(520, .05, .7, 0)]), .002, .6)), .6), .0006, .08)
d = .62; t = T(d); S['tgt_rip'] = fade(norm(mix(d, (filt(nz(.44), 500, 8200) * np.interp(T(.44), [0, .3, .44], [.1, 1, 0]) * (1 + .5 * slow(.44, 80, -1, 1)), 0, .8), (modes(.3, [(92, .08, 1.2, 0), (186, .05, .7, 1)]), .36, 1.2), (clack(900), .38, .7)), .6), .01, .1)
d = .5; S['tgt_ok'] = fade(norm(filt(mix(d, (np.sin(2 * np.pi * 880 * T(.11)) * hump(.11, .3), 0, .8), (np.sin(2 * np.pi * 1174 * T(.2)) * hump(.2, .3), .15, .8)) + .03 * nz(d), 400, 3200), .35), .004, .08)
# --- Treppenhaus: schwere Schuhe auf Terrazzo, langer Hall, von aussen gehoert
for i in range(3):
    d = .9; S[f'stair_{i}'] = fade(norm(filt(rev(mix(d, (tick(.09, R.uniform(300, 380), .016, .8), 0, 1), (modes(.2, [(R.uniform(140, 170), .04, 1, 0)]), 0, .8), (filt(nz(.07), 900, 4200) * hump(.07), .1, .35)), .9, IRB, d), 90, 2400), .55), .001, .35)
# --- Staedte: Prag, Ordschonikidse, Grosny
d = 6.0; t = T(d); roll = filt(nz(d), 90, 900) * np.sin(np.pi * t / d) ** 1.6
S['tram_far'] = fade(norm(rev(roll + .35 * np.sin(ph(np.interp(t, [0, 2.6, 4, d], [190, 430, 420, 210]))) * np.sin(np.pi * t / d) ** 2 + .5 * mix(d, *[(modes(.18, [(R.uniform(260, 340), .04, 1, 0), (R.uniform(800, 1000), .02, .4, 1)]), q, np.sin(np.pi * q / d)) for q in np.arange(.4, 5.4, .62)], (modes(.9, [(1560, .3, 1, 0), (3120, .15, .4, 1)]), 1.4, .8), (modes(.9, [(1560, .3, 1, 0), (3120, .15, .4, 1)]), 1.72, .7)), .6, IRB, d), .55), .4, .9)
d = 6.4; S['bells_old'] = fade(norm(rev(mix(d, *[(modes(3.2, [(f, 1.1, 1, 0), (f * 2.0, .6, .5, 1), (f * 2.76, .4, .4, 0), (f * .5, 1.3, .6, 1), (f * 5.4, .15, .2, 0)]), q, g) for f, q, g in ((349, 0, 1), (294, 1.1, .9), (349, 2.2, .9), (262, 3.3, 1))]), .8, IRB, d), .5), .003, 1.2)
d = 5.6; t = T(d); S['river_far'] = fade(norm(filt(nz(d), 220, 2600) * (.6 + .4 * slow(d, 3, -1, 1)) + .7 * filt(nz(d), 60, 320) * (.6 + .4 * slow(d, 2, -1, 1)), .4), 1.1, 1.3)
d = 5.4; t = T(d); S['flare_far'] = fade(norm(filt(nz(d), 45, 420) * np.clip(slow(d, 5, .2, 1), 0, 1) ** 1.3 + .25 * filt(nz(d), 500, 2400) * np.clip(slow(d, 11, -.4, 1), 0, 1), .5), .9, 1.3)
d = 6.0; t = T(d); beat = (np.cumsum(np.full(len(t), 1 / 1.5)) / SR) % 1
S['pump_far'] = fade(norm(rev(mix(d, *[(modes(.5, [(86, .12, 1.2, 0), (171, .08, .7, 1)]), q, 1) for q in (.2, 1.7, 3.2, 4.7)], *[(filt(nz(.6), 200, 1400) * hump(.6), q, .35) for q in (.75, 2.25, 3.75)], *[(modes(.3, [(740, .07, .6, 0), (1180, .04, .4, 1)]), q, .35) for q in (1.1, 2.6, 4.1)]), .6, IRB, d), .5), .05, .8)
off, J, buf, sr = 0, {}, [], 24000
for k, x in S.items():
    x = resample_poly(fade(np.asarray(x, float), .001, .012), 80, 147); J[k] = [round(off / sr, 5), round(len(x) / sr, 5)]; pad = np.zeros(int(.03 * sr)); buf += [x, pad]; off += len(x) + len(pad)
# 12 Bit Umfang genuegen fuer kurze Einzelklaenge und halten das Paket klein
pcm = (np.clip(np.round(np.clip(np.concatenate(buf), -.99, .99) * 2048), -2048, 2047) * 16).astype('<i2')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-lpc_type', 'cholesky', '-lpc_passes', '4', f'{OUT}/sfx8.flac'], input=pcm.tobytes(), check=True)
json.dump(J, open(f'{OUT}/sfx8.json', 'w'), separators=(',', ':')); print(len(J), round(off / sr, 1), 's', os.path.getsize(f'{OUT}/sfx8.flac') // 1024, 'KB')
