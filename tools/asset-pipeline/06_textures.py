"""Schritt 6: Poly-Haven-CC0-Materialien (1k) und MakeHuman-CC0-Skins nach WebP fuer die Laufzeit.
Aufruf: python3 06_textures.py <ph/tex-ordner> <workdir> <public/assets/textures>"""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src, work, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
BIGN = {'snow_02', 'snow_field_aerial', 'asphalt_02', 'asphalt_snow'}
def one(t):
    d = os.path.join(src, t); r = [t]
    for k, size, q in (('diff', 1024, 74), ('nor', 1024 if t in BIGN else 512, 82), ('arm', 512, 70)):
        p = f'{d}/{k}.jpg'
        if not os.path.exists(p): r.append('-' + k); continue
        im = Image.open(p).convert('RGB')
        if im.width != size: im = im.resize((size, size), Image.LANCZOS)
        im.save(f'{out}/{t}_{k}.webp', quality=q, method=5)
    return ' '.join(r)
with ThreadPoolExecutor(4) as ex: res = list(ex.map(one, sorted(os.listdir(src))))
for n, s in (('militia', 2048), ('citizen', 1024)):
    Image.open(f'{work}/{n}_skin.png').convert('RGB').resize((s, s), Image.LANCZOS).save(f'{out}/skin_{n}.webp', quality=80, method=5)
print(len(res), [r for r in res if '-' in r], sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
