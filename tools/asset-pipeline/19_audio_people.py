"""Schritt 19: Klaenge fuer 0.16: Bahnhof, Wohnungen, Durchsuchen, Schrankgeist, Menge. Alles original synthetisiert, keine
Aufnahmen und keine Stimmen: Gespraeche sind reiner Tonfall ohne Woerter. Schreibt sfx7.flac/json.
python3 19_audio_people.py <tmp> <public/assets/audio>"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
TMP, OUT = sys.argv[1:3]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '13_audio_departure.py')).read()
exec(src[:src.index("# --- Geist")])
R = np.random.default_rng(16076)
S = {}
def babble(d, pitch, gap=.05, hush=0):
    """Tonfall ohne Woerter: kurze stimmhafte Silben mit wandernden Formanten"""
    y = np.zeros(int(d * SR)); q = .03
    while q < d - .28 - hush:
        L = R.uniform(.07, .19); m = int(L * SR); a = int(q * SR)
        p = ph(pitch * R.uniform(.88, 1.16) * (1 + .1 * np.sin(np.linspace(0, 3, m)))); v = sum(np.sin(p * k) / k ** 1.05 for k in range(1, 16))
        F1, F2 = R.uniform(330, 760), R.uniform(900, 1900)
        y[a:a + m] += (filt(v, F1 * .72, F1 * 1.34) + .6 * filt(v, F2 * .8, F2 * 1.2)) * np.sin(np.pi * np.arange(m) / m) ** .55 * R.uniform(.5, 1)
        q += L + (R.uniform(.25, .7) if R.random() < .15 else R.uniform(.01, gap))
    return y
# --- Schrankgeist: Naegel auf Blech, Fluestern ohne Worte, aufspringende Tuer
for i in range(3):
    d = R.uniform(.7, 1.0); t = T(d); f = np.interp(t, [0, d], [R.uniform(1700, 2300), R.uniform(1200, 1600)])
    S[f'scratch_{i}'] = fade(norm(rev(filt(nz(d), 1500, 7000) * np.clip(slow(d, 55, -.6, 1), 0, 1) ** 1.5 * np.sin(np.pi * t / d) ** .5 + .35 * np.sin(ph(f * (1 + .02 * slow(d, 60, -1, 1)))) * np.clip(slow(d, 38, -.8, 1), 0, 1), .3, IRS, 1.1), .5), .02, .15)
for i in range(3):
    d = R.uniform(1.3, 1.8); t = T(d); y = np.zeros(len(t)); q = .05
    while q < d - .25:
        L = R.uniform(.06, .17); m = int(L * SR); a = int(q * SR); n = nz(L)[:m]; F1, F2 = R.uniform(500, 1100), R.uniform(1500, 2900)
        y[a:a + len(n)] += (.7 * filt(n, F1 * .8, F1 * 1.25) + filt(n, F2 * .85, F2 * 1.2) + .4 * filt(n, 3800, 7500)) * np.sin(np.pi * np.arange(len(n)) / len(n)) ** .7 * R.uniform(.5, 1); q += L + R.uniform(.02, .12)
    S[f'whisp_{i}'] = fade(norm(rev(y, .45, IRS, d), .55), .03, .2)
d = 1.3; S['locker_burst'] = fade(norm(rev(mix(d, (modes(.9, [(118, .16, 1.5, 0), (247, .13, 1.1, 1), (412, .1, .8, 0), (893, .07, .5, 1), (1730, .05, .3, 0)]), 0, 1.2), (tick(.1, 520, .02, .8), .004, .9), (modes(.5, [(166, .1, 1, 0), (610, .06, .6, 1)]), .13, .7), (filt(nz(.5), 700, 6500) * env(.5, .002, .07), 0, .7)), .35, IRS, 1.6), .92), .001, .4)
d = 1.9; t = T(d)
S['gh_closet'] = fade(norm(np.tanh(1.5 * mix(d, (S['locker_burst'], 0, .8), (filt(nz(1.1), 240, 1900) * np.minimum(T(1.1) / .05, 1) * np.clip(1 - T(1.1) / 1.1, 0, 1) ** .7 * (1 + .6 * slow(1.1, 34, -1, 1)), .05, 1), (np.sin(ph(np.interp(T(1.2), [0, .09, 1.2], [190, 610, 230]) * (1 + .05 * slow(1.2, 27, -1, 1)))) * np.clip(1 - T(1.2) / 1.2, 0, 1) ** 1.2, .04, .45), (modes(1.2, [(41, .35, 1.6, 0), (63, .22, 1, 1)]), .03, 1.1))), .95), .001, .5)
# Drei weitere Ansaetze fuer den Angriff im Freien, damit sich keiner einpraegt
for i, (a, b, c) in enumerate([(150, 520, 170), (260, 380, 120), (90, 700, 300)]):
    d = 1.5; t = T(d); vib = 1 + .06 * slow(d, 19 + 6 * i, -1, 1)
    v = sum(np.sin(ph(np.interp(t, [0, .11, d], [a, b, c]) * vib) * k) / k ** 1.2 for k in range(1, 9))
    S[f'gh_wail_{i}'] = fade(norm(np.tanh(1.3 * (filt(v, 260, 2600) * np.minimum(t / .03, 1) * np.clip(1 - t / d, 0, 1) ** 1.3 + .6 * filt(nz(d), 500, 5200) * env(d, .01, .2) + .9 * modes(d, [(47 + 5 * i, .3, 1.4, 0)]))), .92), .002, .5)
# --- Menge
def crowd(d, stop):
    y = sum(np.roll(babble(d, p, .04, d - stop), int(R.uniform(0, .2) * SR)) * R.uniform(.5, 1) for p in (96, 118, 141, 188, 214, 233)); t = T(d); k = min(len(y), len(t)); return y[:k] * np.clip((stop - t[:k]) / .07, 0, 1)
S['crowd_stop'] = fade(norm(rev(filt(crowd(4.2, 3.4), 140, 2600), .3, IRS, 4.2), .55), .25, .1)
d = .8; t = T(d); S['gasp'] = fade(norm(rev(sum(np.roll(filt(nz(d), f, f * 2.6) * np.sin(np.pi * np.clip(t / R.uniform(.3, .45), 0, 1)) ** .8, int(R.uniform(0, .13) * SR)) for f in (620, 780, 900, 1080, 1300)), .35, IRS, .8), .6), .02, .2)
# --- Wohnung: hinter Tueren und Waenden (Daempfung kommt im Spiel dazu)
S['talk_wall_0'] = fade(norm(filt(babble(5.5, 112) + .8 * np.roll(babble(5.5, 196), int(.9 * SR)), 100, 1400), .5), .1, .2)
S['talk_wall_1'] = fade(norm(filt(np.tanh(1.8 * babble(4.2, 148, .02)) + np.roll(babble(4.2, 232, .02), int(.35 * SR)), 120, 1800), .6), .05, .2)
d = 6.5; t = T(d); mel = np.zeros(len(t))
for i, m in enumerate([0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, 0]): a = int(i * .46 * SR); n = min(int(.6 * SR), len(t) - a); u = np.arange(max(0, n)) / SR; mel[a:a + n] += sum(np.sin(2 * np.pi * 262 * 2 ** (m / 12) * k * u) / k ** 1.7 for k in range(1, 7)) * np.exp(-u * 3.2)
S['tv_wall'] = fade(norm(filt(np.tanh(1.4 * (mel * .5 + 1.1 * babble(d, 126, .03) * np.clip(slow(d, .6, -.3, 1.2), 0, 1) + .05 * nz(d))), 240, 3000), .5), .2, .4)
for i in range(2):
    S[f'dishes_{i}'] = fade(norm(rev(mix(1.6, *[(modes(.35, [(R.uniform(1900, 3100), .07, 1, 0), (R.uniform(3600, 5200), .04, .5, 1), (R.uniform(700, 1100), .03, .5, 0)]), R.uniform(0, 1.2), R.uniform(.25, .9)) for _ in range(7)], (filt(nz(1.4), 1800, 7000) * .12 * np.clip(slow(1.4, 9, -1, 1), 0, 1), .1, .6)), .3, IRS, 1.8), .45), .002, .3)
d = 4.6; t = T(d); S['pipes'] = fade(norm(filt(nz(d), 220, 1500) * np.interp(t, [0, .3, 3.4, 3.7, d], [0, 1, .9, .1, 0]) * (1 + .25 * slow(d, 14, -1, 1)) + mix(d, (modes(.6, [(143, .12, 1, 0), (312, .07, .6, 1)]), 3.55, 1.6), (modes(.5, [(139, .1, 1, 0)]), 3.86, .9)), .5), .1, .4)
S['key_ring'] = fade(norm(mix(1.1, *[(modes(.2, [(R.uniform(3200, 5200), .035, 1, 0), (R.uniform(5600, 8200), .02, .7, 1)]), q, R.uniform(.3, 1)) for q in np.sort(R.uniform(0, .7, 13))], (tick(.08, 1900, .012, .6), .86, .8), (tick(.08, 1300, .016, .6), .97, .9)), .5), .001, .1)
S['clock_tick'] = fade(norm(mix(.3, (tick(.05, 2100, .004, .4), 0, 1), (modes(.2, [(860, .03, .4, 0)]), .002, .5)), .5), .001, .05)
# --- Durchsuchen
for i in range(2):
    d = 1.15; t = T(d); S[f'drawer_{i}'] = fade(norm(mix(d, (filt(nz(.5), 180, 1500) * np.sin(np.pi * T(.5) / .5) ** .6 * (1 + .5 * slow(.5, 60, -1, 1)), 0, .8), (modes(.3, [(R.uniform(150, 190), .05, 1.2, 0), (R.uniform(380, 460), .03, .5, 1)]), .46, .9), *[(tick(.05, R.uniform(700, 2600), .01, .4), R.uniform(.55, 1), R.uniform(.15, .5)) for _ in range(7)]), .6), .01, .12)
d = 1.3; t = T(d); S['rummage'] = fade(norm(filt(nz(d), 300, 4200) * np.clip(slow(d, 11, -.5, 1), 0, 1) ** 1.2 + mix(d, *[(tick(.06, R.uniform(500, 1800), .012, .4), R.uniform(0, 1.1), R.uniform(.2, .5)) for _ in range(8)]), .5), .03, .15)
# --- Handgemenge
d = .9; S['stumble'] = fade(norm(mix(d, (filt(nz(.28), 250, 3000) * np.sin(np.pi * T(.28) / .28), 0, .8), (modes(.3, [(88, .05, 1, 0)]), .2, 1), (filt(nz(.22), 300, 3400) * np.sin(np.pi * T(.22) / .22), .3, .8), (filt(nz(.4), 500, 5000) * np.clip(1 - T(.4) / .4, 0, 1), .45, .5)), .75), .002, .15)
d = 1.0; t = T(d); S['get_up'] = fade(norm(filt(nz(d), 260, 3400) * np.sin(np.pi * t / d) ** .7 * (1 + .5 * slow(d, 17, -1, 1)) + mix(d, (modes(.3, [(96, .05, .8, 0)]), .62, .8)), .55), .02, .15)
# --- Bahnhof
def wheels(d, f0):
    t = T(d); y = filt(nz(d), 300, 2600) * .4 * (1 + .3 * slow(d, 16, -1, 1)); q = .02
    while q < d - .05: y += mix(d, (tick(.045, R.uniform(700, 1300), .007, .5), q, R.uniform(.5, .9))); q += 1 / f0 * R.uniform(.9, 1.1)
    return y * np.interp(t, [0, .4, d - .5, d], [0, 1, 1, 0])
S['suitcase'] = fade(norm(wheels(3.6, 7.5), .5), .05, .3)
d = 4.2; t = T(d); sq = np.sin(ph(np.interp(t, [0, 2.6, d], [2350, 2050, 1500]) * (1 + .006 * slow(d, 40, -1, 1)))) + .6 * np.sin(ph(np.interp(t, [0, 2.6, d], [3520, 3100, 2300])))
S['train_brake'] = fade(norm(rev(sq * np.interp(t, [0, .8, 2.8, 3.5, d], [0, .55, .8, .15, 0]) * np.clip(slow(d, 9, .3, 1), 0, 1) + filt(nz(d), 90, 900) * np.interp(t, [0, 2.8, d], [1, .6, 0]) * .8 + mix(d, (filt(nz(.9), 900, 7000) * np.clip(1 - T(.9) / .9, 0, 1) ** 1.4, 3.2, .9)), .5, IRB, d), .7), .1, .4)
S['train_door'] = fade(norm(rev(mix(1.5, (filt(nz(.6), 700, 5000) * np.clip(1 - T(.6) / .6, 0, 1), 0, .5), (filt(nz(.7), 150, 1100) * np.sin(np.pi * T(.7) / .7), .2, .7), (modes(.5, [(84, .09, 1.5, 0), (173, .06, .9, 1), (420, .03, .4, 0)]), .92, 1.1)), .4, IRB, 1.5), .75), .01, .4)
for i, p in enumerate((158, 205)):
    # Durchsage: Gong, dann Tonfall durch einen alten Trichterlautsprecher, in der Halle verhallt
    d = 5.6; g = mix(d, *[(modes(1.4, [(f, .5, 1, 0), (f * 2.01, .25, .35, 1)]), q, .7) for f, q in ((523, 0), (659, .34), (784, .68))])
    S[f'announce_{i}'] = fade(norm(rev(g * .8 + mix(d, (np.tanh(2.4 * filt(babble(3.7, p, .03), 380, 3000)), 1.5, .8)), .75, IRB, d), .6), .005, .5)
S['engine_far'] = fade(norm(filt(sum(np.sin(ph(np.interp(T(6.0), [0, 3, 6], [31, 36, 27]) * (1 + .02 * slow(6.0, 5, -1, 1))) * k) / k for k in range(1, 14)) + .5 * nz(6.0), 40, 420) * np.interp(T(6.0), [0, 2.6, 6], [0, 1, 0]) ** 1.3, .6), .2, .6)
# --- Alltag auf der Strasse (world/places, gameplay/everyday): Arbeit, Tiere, Gegend
for i in range(2):
    d = .95; S[f'shovel_{i}'] = fade(norm(mix(d, (filt(nz(.36), 900, 6500) * np.sin(np.pi * T(.36) / .36) ** .7 * (1 + .6 * slow(.36, 70, -1, 1)), 0, .8), (modes(.3, [(R.uniform(900, 1200), .05, .5, 0), (R.uniform(2100, 2600), .03, .35, 1)]), .03, .5), *[(tick(.05, R.uniform(300, 1100), .012, .5), R.uniform(.5, .8), R.uniform(.2, .6)) for _ in range(9)]), .6), .002, .1)
    d = .5; S[f'hammer_{i}'] = fade(norm(rev(mix(d, (tick(.09, R.uniform(420, 560), .012, .9), 0, 1), (modes(.35, [(R.uniform(1500, 1900), .05, .7, 0), (R.uniform(3100, 3700), .03, .4, 1), (150, .04, .9, 0)]), .001, .7)), .22, IRS, .5), .75), .0008, .15)
    d = 1.05; t = T(d); S[f'saw_{i}'] = fade(norm(filt(nz(d), 700, 5200) * (np.sin(np.pi * np.clip(t / .46, 0, 1)) ** .8 + .8 * np.sin(np.pi * np.clip((t - .52) / .48, 0, 1)) ** .8) * (1 + .55 * np.sign(np.sin(2 * np.pi * R.uniform(52, 66) * t))), .5), .01, .06)
    d = .7; S[f'chop_{i}'] = fade(norm(rev(mix(d, (tick(.12, R.uniform(190, 240), .02, .8), 0, 1), (filt(nz(.16), 700, 5200) * env(.16, .001, .03), 0, .7), (modes(.3, [(R.uniform(420, 520), .04, .6, 0)]), .12, .5), (tick(.07, R.uniform(600, 800), .012, .5), .3, .35)), .25, IRB, .9), .8), .0008, .2)
    d = .62; t = T(d); S[f'sweep_{i}'] = fade(norm(filt(nz(d), 1800, 9000) * np.sin(np.pi * t / d) ** 1.1 * (1 + .4 * slow(d, 60, -1, 1)), .42), .02, .08)
    d = .55; S[f'beat_{i}'] = fade(norm(rev(mix(d, (modes(.4, [(R.uniform(88, 110), .06, 1.3, 0), (R.uniform(190, 230), .04, .6, 1)]), 0, 1), (filt(nz(.12), 500, 4200) * env(.12, .001, .02), 0, .7)), .35, IRB, .9), .8), .001, .2)
def reed(m, L):
    """Ein Ton der Harmonika: zwei leicht verstimmte Zungen"""
    u = T(L); f = 220 * 2 ** (m / 12); return sum(np.sin(2 * np.pi * f * (1 + q) * k * u) / k ** 1.15 for q in (-.0022, .0026) for k in range(1, 11)) * np.minimum(u / .03, 1) * np.minimum((L - u) / .05, 1)
for i, (tune, bass) in enumerate([([(0, 2), (3, 1), (7, 1), (8, 2), (7, 2), (5, 1), (3, 1), (2, 2), (3, 4)], [-12, -17, -14, -12]), ([(7, 1), (5, 1), (4, 1), (5, 3), (0, 1), (4, 1), (2, 1), (0, 2), (-3, 1), (0, 4)], [-12, -10, -15, -12])]):
    beat = .36; d = sum(n for _, n in tune) * beat + .4; L = []; q = 0
    for m, n in tune: L.append((reed(m, n * beat * .98), q, .5)); q += n * beat
    for k in range(int((d - .4) / (4 * beat))): b0 = bass[k % 4]; L += [(reed(b0, beat * 1.2), k * 4 * beat, .5)] + [(reed(b0 + j, beat * .7), k * 4 * beat + r * beat, .16) for r in (1, 2, 3) for j in (12, 15 if i == 0 else 16, 19)]
    S[f'bayan_{i}'] = fade(norm(filt(rev(mix(d, *L), .25, IRB, d), 120, 5200), .5), .02, .3)
d = 2.6; S['flock'] = fade(norm(mix(d, *[(filt(nz(.09), 500, 5200) * env(.09, .006, .02), q, R.uniform(.2, 1) * max(.15, 1 - q / 2.6)) for q in np.sort(R.uniform(0, 2.3, 70))]), .6), .004, .6)
for i in range(2):
    d = 1.7; L = []
    for k in range(3 + i): u = T(.34); f = np.interp(u, [0, .06, .34], [820, 1260 + 90 * i, 900 - 60 * k]); L.append((sum(np.sin(ph(f) * h) / h ** .9 for h in range(1, 8)) * np.sin(np.pi * u / .34) ** .6 * (1 + .25 * slow(.34, 60, -1, 1)), k * .4, 1 - k * .2))
    S[f'gull_{i}'] = fade(norm(filt(rev(mix(d, *L), .5, IRB, d), 500, 6000), .5), .01, .4)
    d = 1.5; L = []
    for k in range(3): u = T(.26); L.append(((filt(np.sign(np.sin(ph(np.interp(u, [0, .26], [430 + 40 * i, 360])))), 600, 3400) + .5 * filt(nz(.26), 900, 3000)) * np.sin(np.pi * u / .26) ** .5, k * .42 + (.06 if k == 2 else 0), 1 - .15 * k))
    S[f'crow_{i}'] = fade(norm(rev(mix(d, *L), .5, IRB, d), .5), .005, .4)
    d = 1.9; L = []
    for k, q in enumerate([0, .33, 1.02][: 3 - i] + ([.9] if i else [])): u = T(.2); f = np.interp(u, [0, .04, .2], [330, 520 - 60 * i, 260]); L.append(((filt(sum(np.sin(ph(f) * h) / h ** .7 for h in range(1, 14)), 350, 2600) + .4 * filt(nz(.2), 500, 3000)) * env(.2, .008, .06), q, 1))
    S[f'dog_{i}'] = fade(norm(rev(mix(d, *L), .75, IRB, d), .5), .004, .5)
d = 1.5; S['wheel_tap'] = fade(norm(rev(modes(1.4, [(1180, .5, 1, 0), (2310, .3, .5, 1), (3890, .16, .3, 0), (420, .1, .4, 0)]) + mix(1.4, (tick(.05, 900, .006, .8), 0, .6)), .3, IRB, 1.5), .6), .0005, .5)
d = 2.4; S['glasses'] = fade(norm(rev(mix(d, *[(modes(.6, [(R.uniform(2300, 3900), .14, 1, 0), (R.uniform(4700, 6800), .06, .5, 1)]), q, R.uniform(.3, 1)) for q in np.sort(R.uniform(0, 1.7, 8))]), .2, IRS, d), .4), .001, .4)
d = 4.2; t = T(d); S['crickets'] = fade(norm(sum(np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * r * t + i), 0, 1) ** 3 * np.clip(np.sin(2 * np.pi * .9 * t + i * 1.7), -.2, 1).clip(0) for i, (f, r) in enumerate(((4300, 28), (4720, 31), (3980, 24)))), .3), .4, .6)
d = 5.2; t = T(d); S['rail_far'] = fade(norm(rev(filt(nz(d), 60, 600) * np.sin(np.pi * t / d) ** 1.4 * .7 + mix(d, *[(modes(.25, [(110, .05, 1, 0), (260, .03, .5, 1)]), q + o, .5 * np.sin(np.pi * q / d)) for q in np.arange(.2, 4.8, .78) for o in (0, .13)]), .6, IRB, d), .6), .3, .8)
d = 3.2; S['chain'] = fade(norm(rev(mix(d, *[(modes(.25, [(R.uniform(1300, 2300), .04, 1, 0), (R.uniform(2900, 4100), .02, .5, 1)]), q, R.uniform(.2, .9)) for q in np.sort(R.uniform(0, 2.7, 34))]), .5, IRB, d), .45), .02, .5)
d = 4.8; t = T(d); S['wires'] = fade(norm(sum(np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * .3 * t + i)) * np.clip(slow(d, .8, -.2, 1), 0, 1) for i, f in enumerate((212, 318.5, 427, 641))) + .8 * filt(nz(d), 250, 900) * np.clip(slow(d, .7, -.1, 1), 0, 1), .4), .7, .9)
d = 3.6; S['bell_far'] = fade(norm(rev(mix(d, *[(modes(2.2, [(392, .7, 1, 0), (786, .4, .6, 1), (1130, .25, .4, 0), (196, .8, .5, 0)]), q, .8) for q in (0, 1.2)]), .8, IRB, d), .5), .003, .9)
d = 1.5; t = T(d); S['camera'] = fade(norm(mix(d, (tick(.05, 1900, .006, .8), 0, .9), (tick(.05, 1500, .006, .8), .05, .6), (np.sin(ph(np.interp(T(1.2), [0, 1.2], [2600, 7800]))) * .08 * np.sin(np.pi * T(1.2) / 1.2), .12, .5)), .5), .0005, .1)
d = 1.1; t = T(d); S['car_horn'] = fade(norm(rev(np.tanh(1.8 * filt(sum(np.sin(2 * np.pi * f * k * t) / k for f in (372, 468) for k in range(1, 9)), 250, 3200)) * ((t < .28) | ((t > .42) & (t < .95))), .4, IRB, d + .6)[:int(d * SR)], .7), .004, .2)
off, J, buf, sr = 0, {}, [], 24000
for k, x in S.items():
    x = resample_poly(fade(np.asarray(x, float), .001, .012), 80, 147); J[k] = [round(off / sr, 5), round(len(x) / sr, 5)]; pad = np.zeros(int(.03 * sr)); buf += [x, pad]; off += len(x) + len(pad)
# 13 statt 16 Bit: rund 78 dB Umfang reichen fuer Einzelklaenge und sparen ein Drittel der Datei
pcm = (np.clip(np.round(np.clip(np.concatenate(buf), -.99, .99) * 4096), -4096, 4095) * 8).astype('<i2')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-lpc_type', 'cholesky', '-lpc_passes', '4', f'{OUT}/sfx7.flac'], input=pcm.tobytes(), check=True)
json.dump(J, open(f'{OUT}/sfx7.json', 'w'), separators=(',', ':')); print(len(J), round(off / sr, 1), 's', os.path.getsize(f'{OUT}/sfx7.flac') // 1024, 'KB')
