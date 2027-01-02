"""Schritt 9: Milizstimmen mit Piper (Modelle ru_RU-denis und ru_RU-dmitri, Aufnahmen CC0; siehe docs/ASSET_LICENSES.md).
python3 09_voices.py <ordner mit onnx-modellen> <ausgabe>"""
import sys, wave
from piper import PiperVoice, SynthesisConfig
D, OUT = sys.argv[1:3]
SAY = {'stoyat': 'Стоять!', 'stoy': 'Стой!', 'on_zdes': 'Он здесь.', 'podezd': 'Проверить подъезд.', 'vizhu': 'Вижу его!', 'ne_upusti': 'Не упусти его!', 'dvor': 'Третий двор. Проверить.'}
MUR = ['Второй, второй, я первый. Приём.', 'Район пустой. Продолжаю обход.', 'Свет в третьем корпусе. Проверяю.', 'Гражданин, не оборачивайтесь.', 'Девять. Повторяю, девять.']
for v in ('denis', 'dmitri'):
    P = PiperVoice.load(f'{D}/ru_RU-{v}-medium.onnx')
    def one(k, t, l):
        with wave.open(f'{OUT}/{v}_{k}.wav', 'wb') as w: P.synthesize_wav(t, w, syn_config=SynthesisConfig(length_scale=l, noise_scale=.6, noise_w_scale=.4))
    for k, t in SAY.items(): one(k, t, .92 if t.endswith('!') else 1.02)
    for i, t in enumerate(MUR): one(f'mur{i}', t, 1.0)
