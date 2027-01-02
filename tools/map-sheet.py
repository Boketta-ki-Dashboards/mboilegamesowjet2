"""Zeichnet die Lageplaene aus tools/map-data.ts: python3 tools/map-sheet.py <ordner> <stadt...>"""
import json, math, sys
from PIL import Image, ImageDraw, ImageFont

d, *nums = sys.argv[1:]
try:
    F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
except OSError:
    F = ImageFont.load_default()
for n in nums:
    m = json.load(open(f'{d}/map-{n}.json'))
    xs = [q[0] for q in m['nodes']]
    zs = [q[2] for q in m['nodes']]
    x0, x1, z0, z1 = min(xs) - 14, max(xs) + 14, min(zs) - 14, max(zs) + 14
    k = 1100 / max(x1 - x0, z1 - z0)
    P = lambda x, z: ((x - x0) * k, (z - z0) * k)
    im = Image.new('RGB', (int((x1 - x0) * k), int((z1 - z0) * k)), '#20242a')
    g = ImageDraw.Draw(im)
    for x, y, z, w in m['nodes']:
        a, c = P(x, z)
        t = max(0, min(1, (y + 3) / 14))
        col = (70, 110, 190) if w else (int(120 + 110 * t), int(120 + 90 * t), int(110 + 40 * t))
        s = k * 0.3
        g.rectangle([a - s, c - s, a + s, c + s], fill=col)
    for x, z, hx, hz, c, s, y0, y1, see in m['boxes']:
        pts = [P(x + a * hx * c + e * hz * s, z - a * hx * s + e * hz * c) for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        g.polygon(pts, outline='#a06a30' if see else '#000000', fill=None if see else '#15171b')
    for q in range(-90, 100, 10):
        a, _ = P(q, 0)
        _, c = P(0, q)
        g.line([a, 0, a, im.height], fill='#4a5058' if q else '#8a9098')
        g.line([0, c, im.width, c], fill='#4a5058' if q else '#8a9098')
        g.text((a + 2, 1), str(q), fill='#ffffff', font=F)
        g.text((1, c + 1), str(q), fill='#ffffff', font=F)
    dot = lambda q, r, col: g.ellipse([P(*q)[0] - r, P(*q)[1] - r, P(*q)[0] + r, P(*q)[1] + r], fill=col)
    for q in m['lamps']: dot(q, 2, '#ffe070')
    for q in m['patrol']: dot(q, 3, '#ff9020')
    for x, _, z in m['lockers']: dot((x, z), 4, '#30e060')
    for x, _, z, *_ in m['posters']: dot((x, z), 4, '#ff3030')
    for q in m['vaults']: dot(q, 4, '#ff60ff')
    for t, x, z in m['devices']: g.text(P(x, z), t, fill='#60ffff', font=F)
    dot(m['spawn'], 6, '#00d0ff')
    dot(m['exit'], 6, '#ff00a0')
    for t, x, z in m['labels']: g.text(P(x - 4, z), t, fill='#ffffff', font=F)
    g.text((40, im.height - 18), f"{n} {m['name']}", fill='#ffff80', font=F)
    im.save(f'{d}/map-{n}.png')
