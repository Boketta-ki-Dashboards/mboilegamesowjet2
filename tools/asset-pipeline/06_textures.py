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
# Helligkeits-/Farbabgleich einzelner Fassadenmaterialien (Zielmittelwert 0..1 in sRGB, Restsaettigung)
import numpy as np
LOOK = {'box_profile_metal_sheet': (.50, .10), 'yellow_plaster_02': (.70, .75), 'worn_plaster_wall': (.66, .8), 'plastered_wall_02': (.68, .8), 'grey_plaster_02': (.62, .6), 'blue_plaster_weathered': (.60, .9), 'large_sandstone_blocks': (.64, .8), 'white_bricks': (.64, .7), 'marble_01': (.62, .7), 'granite_tile': (.48, .5), 'concrete_wall_006': (.56, .5), 'rough_concrete': (.52, .5), 'painted_plaster_wall': (.70, .5), 'peeling_painted_wall': (.6, .6), 'red_brick_03': (.42, .75), 'rusty_corrugated_iron': (.42, .5), 'wood_peeling_paint_weathered': (.5, .5), 'concrete_pavers': (.46, .5), 'square_concrete_pavers': (.46, .5), 'cobblestone_floor_04': (.42, .5), 'brown_mud_02': (.36, .6), 'gravel_floor': (.42, .5)}
for t, (m, s) in LOOK.items():
    a = np.asarray(Image.open(f'{src}/{t}/diff.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS), float) / 255; g = a.mean(2, keepdims=True); a = g + (a - g) * s; a = a / a.mean() * m
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{out}/{t}_diff.webp', quality=74, method=5)
