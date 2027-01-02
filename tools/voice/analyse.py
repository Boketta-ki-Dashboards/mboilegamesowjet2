"""Misst die Hoerbeispiele fuer das Casting. Messen ist nicht Anhoeren: Die Zahlen sagen, wie tief, schnell, lebhaft und sauber
eine Stimme ist, nicht, ob sie gefaellt.

  python3 tools/voice/analyse.py            alle Beispiele: Stimmlage, Lebhaftigkeit, Tempo, Pausen, Tonqualitaet, Stimmabdruck
  python3 tools/voice/analyse.py --clips    fertige Aufnahmen gegen ihren Text pruefen: falsch gesprochene oder abgeschnittene Zeilen
  python3 tools/voice/analyse.py --text     Vorauswahl (.voice-cache/liste.json): Spracherkennung, also Verstaendlichkeit und Wortlaut

Braucht: numpy, soundfile, praat-parselmouth, onnxruntime, faster-whisper und zwei freie Modelle in .voice-cache/modelle:
  sig_bak_ovr.onnx  DNSMOS P.835, github.com/microsoft/DNS-Challenge (Tonqualitaet, 1 bis 5)
  sprecher.onnx     WeSpeaker ResNet34-LM, huggingface.co/Wespeaker (Stimmabdruck, um Rollen auseinanderzuhalten)
"""
import json, os, subprocess, sys
from multiprocessing import Pool
import numpy as np

C = os.environ.get('VOICE_CACHE', '.voice-cache')
SR = 16000


def load(i, sr=SR):
    """Beide Hoerbeispiele hintereinander, je hoechstens 20 Sekunden"""
    a = []
    for p in (f'{C}/previews/{i}.mp3', f'{C}/previews/{i}-2.mp3'):
        if os.path.exists(p):
            r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-t', '20', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
            a.append(np.frombuffer(r.stdout, np.float32).astype(np.float64))
    return np.concatenate(a)


_s = {}


def onnx(name):
    if name not in _s:
        import onnxruntime as ort

        o = ort.SessionOptions()
        o.intra_op_num_threads = 1
        o.log_severity_level = 3
        _s[name] = ort.InferenceSession(f'{C}/modelle/{name}', o, providers=['CPUExecutionProvider'])
    return _s[name]


def dnsmos(x):
    n = int(9.01 * SR)
    while len(x) < n:
        x = np.append(x, x)
    s, R = onnx('sig_bak_ovr.onnx'), []
    for a in range(0, len(x) - n + 1, 3 * SR):
        R.append(s.run(None, {s.get_inputs()[0].name: x[None, a : a + n].astype(np.float32)})[0][0])
        if len(R) >= 4:
            break
    a, b, c = np.mean(R, 0)
    # Kennlinien aus dem Originalskript
    return (
        np.polyval([-0.08397278, 1.22083953, 0.0052439], a),
        np.polyval([-0.13166888, 1.60915514, -0.39604546], b),
        np.polyval([-0.06766283, 1.11546468, 0.04602535], c),
    )


def fbank(x):
    x = x * 32768
    n, h, N = 400, 160, 512
    F = np.lib.stride_tricks.sliding_window_view(x, n)[::h].copy()
    F -= F.mean(1, keepdims=True)
    F = np.concatenate([F[:, :1] * 0.03, F[:, 1:] - 0.97 * F[:, :-1]], 1) * np.hamming(n)
    P = np.abs(np.fft.rfft(F, N)) ** 2
    mel = lambda f: 1127 * np.log(1 + f / 700)
    e = np.linspace(mel(20), mel(SR / 2), 82)
    m = mel(np.arange(N // 2 + 1) * SR / N)
    W = np.maximum(0, np.minimum((m[None] - e[:-2, None]) / (e[1:-1] - e[:-2])[:, None], (e[2:, None] - m[None]) / (e[2:] - e[1:-1])[:, None]))
    L = np.log(np.maximum(P @ W.T, 1.19e-7))
    return (L - L.mean(0)).astype(np.float32)


def one(i):
    import parselmouth
    from parselmouth.praat import call

    try:
        x = load(i)
        d = len(x) / SR
        if d < 1:
            return i, None
        snd = parselmouth.Sound(x, SR)
        f = snd.to_pitch_ac(time_step=0.01, pitch_floor=60, pitch_ceiling=420).selected_array['frequency']
        v = f[f > 0]
        st = 12 * np.log2(v / np.median(v))
        fr = np.lib.stride_tricks.sliding_window_view(x, 400)[::160]
        db = 10 * np.log10(np.mean(fr**2, 1) + 1e-10)
        top = np.percentile(db, 95)
        on = db > top - 30
        # Silbenkerne: Gipfel der geglaetteten Lautstaerke in stimmhaften Abschnitten
        g = np.convolve(db, np.hanning(9) / np.hanning(9).sum(), 'same')
        k = [q for q in range(3, len(g) - 3) if g[q] == g[q - 3 : q + 4].max() and g[q] > top - 22 and q < len(f) and f[max(0, q - 2) : q + 3].max() > 0]
        syl, last = 0, -99
        for q in k:
            if last < 0 or (q - last > 7 and g[q] - g[last:q].min() > 1.5):
                syl += 1
                last = q
        # Pausen ab einer Viertelsekunde
        p, run = [], 0
        for q in on:
            run = 0 if q else run + 1
            if run == 25:
                p.append(1)
        speech = on.mean() * d
        h = call(snd.to_harmonicity_cc(), 'Get mean', 0, 0)
        y = load(i, 44100)
        S = np.abs(np.fft.rfft(y[: len(y) // 4096 * 4096].reshape(-1, 4096) * np.hanning(4096))) ** 2
        S = S.mean(0)
        fq = np.arange(len(S)) * 44100 / 4096
        lo = S[(fq > 80) & (fq < 1000)].sum()
        hi = S[(fq > 1000) & (fq < 5000)].sum()
        E = 10 * np.log10(S + 1e-12)
        bw = fq[np.where(E > E.max() - 75)[0][-1]]
        sig, bak, ovr = dnsmos(x)
        s = onnx('sprecher.onnx')
        e = s.run(None, {s.get_inputs()[0].name: fbank(x)[None]})[0][0]
        return i, {
            'dur': round(d, 1),
            'f0': round(float(np.median(v))),
            'f0lo': round(float(np.percentile(v, 10))),
            'f0hi': round(float(np.percentile(v, 90))),
            'live': round(float((np.percentile(st, 90) - np.percentile(st, 10))), 1),
            'syl': round(syl / max(speech, 0.5), 2),
            'pause': round(len(p) / d * 10, 1),
            'dyn': round(float(np.percentile(db[on], 95) - np.percentile(db[on], 20)), 1),
            'floor': round(float(top - np.percentile(db, 3)), 1),
            'hnr': round(h, 1),
            'warm': round(float(10 * np.log10(lo / hi)), 1),
            'bw': round(float(bw)),
            'clip': int((np.abs(y) > 0.997).sum()),
            'sig': round(float(sig), 2),
            'bak': round(float(bak), 2),
            'mos': round(float(ovr), 2),
            'emb': [round(float(q), 4) for q in e / np.linalg.norm(e)],
        }
    except Exception as e:  # eine kaputte Datei darf die Reihe nicht abbrechen
        return i, {'error': type(e).__name__ + ': ' + str(e)[:80]}


def text(i):
    global W
    if 'W' not in globals():
        from faster_whisper import WhisperModel

        W = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1)
    s, info = W.transcribe(load(i).astype(np.float32)[: 28 * SR], beam_size=1, vad_filter=False)
    s = list(s)
    if not s:
        return i, None
    n = sum(len(q.tokens) for q in s)
    t = ' '.join(q.text.strip() for q in s)
    return i, {
        'lang': info.language,
        'langp': round(info.language_probability, 3),
        'sure': round(float(np.exp(sum(q.avg_logprob * len(q.tokens) for q in s) / n)), 3),
        'text': t,
        'syl': round(sum(c in 'аеёиоуыэюя' for c in t.lower()) / max(0.5, sum(q.end - q.start for q in s)), 2),
    }


def clip(q):
    global W
    import difflib, re

    if 'W' not in globals():
        from faster_whisper import WhisperModel

        W = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1)
    i, ru, p = q
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32)
    s, _ = W.transcribe(np.concatenate([np.zeros(SR // 4, np.float32), x, np.zeros(SR // 2, np.float32)]), language='ru', beam_size=5)
    t = ' '.join(k.text.strip() for k in s)
    n = lambda z: re.sub('[^а-я]', '', z.lower().replace('ё', 'е'))
    syl = sum(c in 'аеёиоуыэюя' for c in ru.lower()) / max(0.3, len(x) / SR - 0.18)
    return i, round(difflib.SequenceMatcher(None, n(ru), n(t)).ratio(), 2), round(syl, 1), ru, t


def clips():
    A = 'public/assets/audio'
    have = json.load(open(f'{A}/voice.json'))['clips']
    L = [(l['id'], l['ru'], f'{A}/voice/{l["id"]}.mp3') for l in json.load(open('src/story/lines.json'))['lines'] if l['id'] in have]
    if not L:
        return print('Noch keine Aufnahmen vorhanden.')
    bad, K = 0, []
    with Pool(int(os.environ.get('P', os.cpu_count() or 2))) as pool:
        for i, k, syl, ru, t in pool.imap(clip, L):
            w = [m for m, c in (('Wortlaut', k < 0.8), ('sehr langsam', syl < 2), ('sehr schnell', syl > 8.5)) if c]
            bad += bool(w)
            K.append((k, i, ru, t))
            if w or len(L) < 12:
                print(f'{i:11} {k:.2f} {syl:4} Silben/s  {", ".join(w) or "ok":14} soll: {ru} | erkannt: {t}')
    print(f'{len(L)} Aufnahmen geprueft, {sum(k == 1 for k, *_ in K)} buchstabengetreu erkannt, {bad} bitte gezielt anhoeren')
    for k, i, ru, t in sorted(K)[:20]:
        if k < 1:
            print(f'  {i:11} {k:.2f} soll: {ru} | erkannt: {t}')


if __name__ == '__main__' and '--clips' in sys.argv:
    clips()
elif __name__ == '__main__':
    tx = '--text' in sys.argv
    out = f'{C}/{"text" if tx else "messung"}.json'
    have = json.load(open(out)) if os.path.exists(out) else {}
    ids = json.load(open(f'{C}/liste.json')) if tx else [v['voice_id'] for v in json.load(open(f'{C}/kandidaten.json'))['voices']]
    two = lambda i: 1 + os.path.exists(f'{C}/previews/{i}-2.mp3')
    ids = [i for i in ids if not have.get(i) or 'error' in have[i] or have[i].get('n', 1) != two(i)]
    lim = next((int(a.split('=')[1]) for a in sys.argv if a.startswith('--max=')), 10**6)
    with Pool(int(os.environ.get('P', os.cpu_count() or 2))) as pool:
        for n, (i, r) in enumerate(pool.imap_unordered(text if tx else one, ids[:lim])):
            have[i] = r and {**r, 'n': two(i)}
            if n % 40 == 39:
                json.dump(have, open(out, 'w'), ensure_ascii=False)
    json.dump(have, open(out, 'w'), ensure_ascii=False)
    print(len(ids[:lim]), 'gemessen,', len(have), 'gesamt, Fehler:', [(k, v) for k, v in have.items() if not v or 'error' in v][:5])
