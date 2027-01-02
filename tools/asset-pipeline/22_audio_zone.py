"""Schritt 22: Klaenge zum Nachtrag 0.17: Messgeraet, Maske, Schaukel und loses Blech (Prypjat), das Aufbrechen der versiegelten Akte
(Kasan) und die Fahrt der Aerosani (Omsk). Alles original synthetisiert, keine Aufnahmen, keine Stimmen. Schreibt sfx9.flac/json und
ride_sled.mp3.
python3 22_audio_zone.py <tmp> <public/assets/audio>"""
import sys, os, json, subprocess, numpy as np
from scipy.signal import resample_poly
TMP, OUT = sys.argv[1:3]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '13_audio_departure.py')).read()
exec(src[:src.index("# --- Geist")])
R = np.random.default_rng(21086)
S = {}
hump = lambda d, p=.6: np.sin(np.pi * np.clip(T(d) / d, 0, 1)) ** p
# --- Zaehlrohr: Entladung als kurzer heller Klick durch einen kleinen Lautsprecher, darunter das Gehaeuse
def click(f=3100, g=1.):
    return mix(.03, (filt(nz(.012), 1500, 9000) * env(.012, .00015, .0022), 0, g), (modes(.028, [(f, .004, .8, 0), (f * .42, .006, .5, 1)]), .0002, g * .7))
S['geiger_0'] = fade(norm(click(3100), .55), .0002, .01)
S['geiger_1'] = fade(norm(mix(.085, (click(3000), 0, 1), (click(3240), .027, .8), (click(2900), .058, .7)), .55), .0002, .012)
S['geiger_2'] = fade(norm(mix(.16, *[(click(R.uniform(2800, 3400)), q + R.uniform(0, .006), R.uniform(.6, 1)) for q in np.arange(0, .13, .0125)]), .6), .0002, .015)
# --- Atem durch eine Gasmaske: Ventil, enger Filter, dumpfer Koerper; aus einem und aus laesst das Ventil schnappen
def breath(din, gap, dout, f):
    a = filt(nz(din), 320, 2100) * hump(din, .8) * (1 + .3 * slow(din, 11, -1, 1)) + .5 * filt(nz(din), f, f * 1.9) * hump(din)
    b = filt(nz(dout), 180, 1150) * np.interp(T(dout), [0, .07, dout * .5, dout], [0, 1, .6, 0]) + .35 * filt(np.sign(np.sin(ph(np.full(len(T(dout)), 41.) * (1 + .05 * slow(dout, 9, -1, 1))))), 90, 620) * hump(dout, .5) * np.clip(slow(dout, 7, -.2, 1), 0, 1)
    v = mix(.08, (tick(.06, 420, .01, .6), 0, 1), (filt(nz(.05), 700, 3200) * env(.05, .001, .012), 0, .5))
    return mix(din + gap + dout + .1, (a, 0, .8), (v, din + gap * .3, .5), (b, din + gap, 1), (v, din + gap + dout - .05, .3))
d = 2.1; S['mask_breath_0'] = fade(norm(rev(breath(.78, .12, 1.0, 520), .18, IRS, d), .6), .01, .15)
d = 2.7; S['mask_breath_1'] = fade(norm(rev(mix(d, (breath(.5, .07, .5, 600), 0, .8), (breath(.58, .1, .7, 470), 1.2, 1)), .2, IRS, d), .6), .01, .15)
# --- Schaukel: trockenes Lager, hin lauter als zurueck
def creak(d, f0, f1):
    t = T(d); f = np.interp(t, [0, d * .4, d], [f0, f1, f0 * .86]) * (1 + .02 * slow(d, 24, -1, 1))
    return (filt(np.sign(np.sin(ph(f))) * np.clip(slow(d, 46, -.3, 1), 0, 1), 380, 3800) + .4 * np.sin(ph(f * 2.02))) * hump(d, .7)
d = 3.4; S['swing_0'] = fade(norm(rev(mix(d, (creak(.72, 410, 620), .05, 1), (creak(.6, 380, 300), 1.5, .6), (tick(.1, 300, .02, .4), .74, .3)), .5, IRB, d), .5), .01, .8)
d = 3.2; S['swing_1'] = fade(norm(rev(mix(d, (creak(.55, 520, 700), 0, .8), (creak(.8, 340, 470), 1.25, 1)), .5, IRB, d), .5), .01, .8)
# --- Loses Blech im Wind: flattert an, schlaegt zwei-, dreimal
def sheet(f, hits, d):
    L = [(modes(.7, [(f, .16, 1, 0), (f * 1.63, .13, .8, 1), (f * 2.41, .09, .6, 0), (f * 4.1, .05, .35, 1)]) + .5 * np.pad(filt(nz(.12), 600, 6500) * env(.12, .0008, .03), (0, int(.7 * SR) - int(.12 * SR))), q, g) for q, g in hits]
    w = filt(nz(d), 180, 1700) * np.clip(slow(d, 17, -.5, 1), 0, 1) * np.interp(T(d), [0, hits[0][0], d], [.3, 1, 0])
    return rev(mix(d, (w, 0, .3), *L), .45, IRB, d)
d = 2.6; S['sheet_flap_0'] = fade(norm(sheet(171, [(.35, 1), (.56, .5), (1.3, .7)], d), .6), .03, .7)
d = 2.9; S['sheet_flap_1'] = fade(norm(sheet(138, [(.2, .6), (.95, 1), (1.12, .6), (1.24, .35)], d), .6), .03, .8)
# --- Versiegelte Akte: Siegellack bricht, Band faellt, schwere Mappe oeffnet, darunter ein tiefer Ton aus der Ferne
d = 4.6; t = T(d)
crack = mix(.5, (filt(nz(.09), 1100, 9000) * env(.09, .0003, .012), 0, 1), (modes(.2, [(760, .02, .8, 0), (1900, .01, .5, 1)]), 0, .9), *[(modes(.08, [(R.uniform(1400, 4200), .008, .6, 0)]), .05 + R.random() * .3, R.uniform(.1, .4)) for _ in range(14)])
page = filt(nz(.9), 500, 7200) * np.interp(T(.9), [0, .5, .8, .9], [.05, .7, 1, 0]) * (.5 + .5 * np.clip(slow(.9, 60, -1, 1), 0, 1))
low = sum(np.sin(2 * np.pi * f * t + p) * a for f, p, a in ((49, 0, 1), (73.5, 1, .7), (98.3, 2, .45), (147.4, .5, .22), (196.4, 3, .12))) * np.interp(t, [0, .9, 1.5, d], [0, .15, 1, 0]) ** 1.3
bellk = modes(3.2, [(196, 1.3, 1, 0), (392.6, .8, .5, 1), (541, .5, .4, 0), (98, 1.5, .6, 1), (1060, .2, .2, 0)])
S['unseal'] = fade(norm(rev(mix(d, (crack, 0, 1), (filt(nz(.5), 300, 3400) * hump(.5) * np.clip(slow(.5, 20, -.3, 1), 0, 1), .3, .5), (page, .62, .8), (modes(.5, [(84, .1, 1.4, 0), (168, .06, .7, 1)]), 1.5, 1.1), (low, 0, .5), (bellk, 1.52, .55)), .5, IRB, d), .85), .0006, 1.2)
off, J, buf, sr = 0, {}, [], 24000
for k, x in S.items():
    x = resample_poly(fade(np.asarray(x, float), .0004, .01), 80, 147); J[k] = [round(off / sr, 5), round(len(x) / sr, 5)]; pad = np.zeros(int(.03 * sr)); buf += [x, pad]; off += len(x) + len(pad)
pcm = (np.clip(np.round(np.clip(np.concatenate(buf), -.99, .99) * 2048), -2048, 2047) * 16).astype('<i2')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-lpc_type', 'cholesky', '-lpc_passes', '4', f'{OUT}/sfx9.flac'], input=pcm.tobytes(), check=True)
json.dump(J, open(f'{OUT}/sfx9.json', 'w'), separators=(',', ':')); print(len(J), round(off / sr, 1), 's', os.path.getsize(f'{OUT}/sfx9.flac') // 1024, 'KB')
# --- Aerosani: Sternmotor mit Luftschraube. Der Blattdurchgang schlaegt tief, darueber Auspuff, Fahrtwind und das Zischen der Kufen
i0, i1 = src.index("# --- Abfahrten:"), src.index("D = 10.0; t = T(D); C = {}"); exec(src[i0:i1])
D = 10.0; t = T(D); F = gears(D, 23, [(58, 1.7), (66, 2.0), (71, 2.6)], .4)
prop = filt(np.sign(np.sin(ph(F * .92))) * .6 + np.sin(ph(F * .92) * 2) * .5, 40, 900) * (1 + .35 * np.sin(ph(F * .23)))
v = np.clip((t - 1.2) / 5.5, 0, 1)
ski = filt(nz(D), 900, 6400) * v ** 1.2 * (.6 + .4 * np.clip(slow(D, 9, -1, 1), 0, 1))
x = away(mix(D, (norm(diesel(D, F, .8, 5)), 0, .6), (norm(prop), 0, .75), (norm(filt(nz(D), 160, 2600)) * (.25 + .75 * F / F.max()), 0, .35), (norm(ski), 0, .3)), D)
import soundfile as sf
sf.write(f'{TMP}/ride_sled.wav', fade(norm(x, .82), .05, 1.2).astype(np.float32), SR)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/ride_sled.wav', '-ac', '1', '-b:a', '64k', f'{OUT}/ride_sled.mp3'], check=True)
print('ride_sled', os.path.getsize(f'{OUT}/ride_sled.mp3') // 1024, 'KB')
