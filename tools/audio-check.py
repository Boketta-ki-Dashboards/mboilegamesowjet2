"""Technische Tonpruefung (ersetzt kein Hoeren): Laenge, Spitze, mittlere Lautheit, Stille, Schleifennaht.
Aufruf: python3 tools/audio-check.py   (braucht ffmpeg, numpy)"""
import glob, json, subprocess, sys, numpy as np
R = 'public/assets/audio/'; SR = 24000; bad = []
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
db = lambda x: 20 * np.log10(max(float(x), 1e-6))
def check(n, x, loop=False, lo=-46):
    pk, rm = np.abs(x).max(), np.sqrt((x ** 2).mean()); w = SR // 20; e = np.sqrt((x[:len(x) // w * w].reshape(-1, w) ** 2).mean(1)); q = (e < 1e-3).mean()
    # Knackt der Uebergang? Der Sprung an der Naht darf nicht groesser sein als normale Spruenge im Klang selbst
    a, b = (int(t * SR) for t in LOOPS[n]['loop']) if loop else (0, 0)
    seam = abs(float(x[b - 1] - x[a])) / np.quantile(np.abs(np.diff(x)), .9995) if loop else 0
    r = []
    if pk > .999: r.append('uebersteuert')
    if db(rm) < lo: r.append('sehr leise')
    if loop and seam > 1: r.append(f'Schleifennaht {seam:.1f}x')
    if loop and q > .15: r.append(f'{q:.0%} Stille')
    print(f'{n:16s} {len(x) / SR:6.1f} s  Spitze {db(pk):6.1f} dB  RMS {db(rm):6.1f} dB  {", ".join(r) or "ok"}'); bad.extend(f'{n}: {k}' for k in r)
LOOPS = json.load(open(R + 'audio.json'))['loops']
for f in sorted(glob.glob(R + '*.mp3')):
    n = f.split('/')[-1][:-4]; check(n, load(f), 'loop' in LOOPS.get(n, {}))
L = []
for S in ('sfx', 'sfx2', 'sfx3', 'sfx4', 'sfx5', 'sfx6', 'sfx7'):
    J = json.load(open(R + S + '.json')); z = load(R + S + '.flac')
    for k, (a, d) in J.items():
        x = z[int(a * SR):int((a + d) * SR)]; pk = np.abs(x).max(); L.append((k, db(pk)))
        if pk < .02 or pk > .9999: bad.append(f'{S} {k}: Spitze {db(pk):.1f} dB')
print(len(L), 'Einzelklaenge, Spitzen von', round(min(p for _, p in L), 1), 'bis', round(max(p for _, p in L), 1), 'dB'); print('\nAuffaellig:', *(bad or ['nichts']), sep='\n  ')
