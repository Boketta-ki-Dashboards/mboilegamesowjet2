"""Kartengrundlage fuer den Atlas der Missionsauswahl.

Kuesten und Grenzen: Natural Earth 1:50 Mio. (gemeinfrei), bezogen aus dem npm-Paket world-atlas 2.0.2 (ISC).
Der Stand von 1976 entsteht hier: 15 Republiken werden zur Sowjetunion, dazu Tschechoslowakei, Jugoslawien und die
innerdeutsche Grenze. Die Krim gehoerte 1976 zur Ukrainischen SSR; die heutige Linie bei Perekop entfaellt deshalb.
Fluesse, Bahnstrecken und Gebirge sind von Hand aus Laenge und Breite gesetzt, Hoehenlinien daraus gerechnet.

  python3 tools/atlas-geo.py <countries-50m.json> src/ui/atlas-geo.json
"""
import json, math, sys
import numpy as np

SU = {'Russia', 'Ukraine', 'Belarus', 'Moldova', 'Lithuania', 'Latvia', 'Estonia', 'Georgia', 'Armenia', 'Azerbaijan', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan'}
CS = {'Czechia', 'Slovakia'}
YU = {'Serbia', 'Croatia', 'Slovenia', 'Bosnia and Herz.', 'Macedonia', 'Montenegro', 'Kosovo'}
# Flaechentreue Kegelprojektion, Einheit 10 km, y nach unten
P1, P2, L0, F0, R = math.radians(47), math.radians(62), 66.0, math.radians(56), 637.1
N = (math.sin(P1) + math.sin(P2)) / 2
C = math.cos(P1) ** 2 + 2 * N * math.sin(P1)
RH = lambda p: R * math.sqrt(max(0, C - 2 * N * math.sin(p))) / N
R0 = RH(F0)


def proj(lon, lat):
    if lon < -100:
        lon += 360
    t = N * math.radians(lon - L0)
    r = RH(math.radians(lat))
    return r * math.sin(t), -(R0 - r * math.cos(t))


def dp(p, tol):
    if len(p) < 3:
        return p
    a, b = np.array(p[0]), np.array(p[-1])
    d = b - a
    l = np.hypot(*d)
    q = np.array(p[1:-1]) - a
    e = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / l if l > 1e-9 else np.hypot(q[:, 0], q[:, 1])
    i = int(e.argmax())
    if e[i] < tol:
        return [p[0], p[-1]]
    return dp(p[: i + 2], tol)[:-1] + dp(p[i + 1 :], tol)


def pack(p, k=10):
    """Ganzzahlen in Zehnteln, erste Stelle absolut, danach Schritte"""
    o, x, y = [], 0, 0
    for a, b in p:
        u, v = round(a * k), round(b * k)
        if o and u == x and v == y:
            continue
        o += [u - x, v - y]
        x, y = u, v
    return o


t = json.load(open(sys.argv[1]))
S, T = t['transform']['scale'], t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0
    o = []
    for q in a:
        x += q[0]
        y += q[1]
        o.append((x * S[0] + T[0], y * S[1] + T[1]))
    arcs.append(o)
own = {}
polys = {}
for g in t['objects']['countries']['geometries']:
    n = g['properties']['name']
    for p in [g['arcs']] if g['type'] == 'Polygon' else g.get('arcs', []):
        for ring in p:
            for i in ring:
                own.setdefault(i if i >= 0 else ~i, set()).add(n)
        polys.setdefault(n, []).append(p[0])


def near(pts):
    return any((lon > -12 or lon < -165) and 30 < lat < 83 for lon, lat in pts)


coast, state, rep = [], [], []
for i, a in enumerate(arcs):
    o = own.get(i, set())
    if not o or not near(a):
        continue
    u = {('SU' if n in SU else 'CS' if n in CS else 'YU' if n in YU else 'DE' if n == 'Germany' else n) for n in o}
    line = [proj(*q) for q in a if q[1] < 86]
    if len(line) < 2:
        continue
    if len(o) == 1:
        coast.append(dp(line, 0.28))
    elif len(u) > 1:
        state.append(dp(line, 0.3))
    elif u == {'SU'}:
        mx = sum(q[0] for q in a) / len(a)
        my = sum(q[1] for q in a) / len(a)
        if 33 < mx < 35 and 45.7 < my < 46.4:
            continue
        rep.append(dp(line, 0.35))
# Innerdeutsche Grenze und West-Berlin als Punkt
state.append([proj(*q) for q in [(10.9, 53.95), (10.75, 53.6), (10.6, 53.35), (11.3, 53.05), (11.5, 52.95), (10.95, 52.85), (10.95, 52.4), (11.0, 52.1), (10.6, 51.9), (10.6, 51.55), (9.95, 51.35), (10.2, 50.95), (10.05, 50.6), (10.45, 50.35), (10.95, 50.35), (11.4, 50.45), (11.95, 50.35), (12.15, 50.3)]])
# Landflaechen: alle Ringe im Ausschnitt
land = []
for n, P in polys.items():
    for r in P:
        ring = []
        for i in r:
            s = arcs[i] if i >= 0 else arcs[~i][::-1]
            ring += s if not ring else s[1:]
        if not near(ring):
            continue
        q = [proj(lon, max(8, min(85, lat))) for lon, lat in ring]
        xs, ys = [a for a, _ in q], [b for _, b in q]
        if max(xs) - min(xs) < 0.8 and max(ys) - min(ys) < 0.8:
            continue
        land.append((1 if n in SU else 0, dp(q, 0.28)))
RIV = {
    'Волга': (3, [(32.5, 57.2), (34.3, 56.3), (35.9, 56.85), (38.9, 57.9), (41, 57.75), (44, 56.35), (47.5, 56.15), (49.1, 55.7), (48.4, 54.3), (49.4, 53.4), (48.6, 53), (46, 51.5), (45.3, 50), (44.5, 48.7), (46.1, 47.6), (47.9, 46.2)]),
    'Кама': (2, [(53.5, 60), (56.2, 59.6), (56.2, 58), (54, 56.8), (51.5, 55.6), (49.3, 55.3)]),
    'Ока': (1, [(36, 52.6), (36.3, 54.5), (38.8, 55.1), (39.8, 54.7), (41.8, 55.5), (44, 56.3)]),
    'Дон': (2, [(38.2, 53.9), (39, 52.5), (39.2, 51.2), (41, 50), (43.5, 48.8), (42.2, 47.7), (39.7, 47.2)]),
    'Днепр': (2, [(33.5, 55.8), (32, 54.8), (30.4, 53.9), (30.9, 52.3), (30.5, 50.45), (32.1, 49.4), (34.6, 48.6), (35.1, 47.85), (33.4, 46.7), (32, 46.55)]),
    'Днестр': (1, [(24, 49.3), (26.5, 48.6), (28.8, 47.8), (29.6, 46.8), (30.4, 46.2)]),
    'Нева': (1, [(31, 59.95), (30.3, 59.93)]),
    'Сев. Двина': (2, [(46.3, 60.75), (45, 62), (42.5, 63.3), (40.7, 64.5)]),
    'Печора': (2, [(58.5, 62), (57.2, 64), (57, 65.1), (54, 65.5), (52.5, 66.8), (53.5, 67.7), (54.3, 68.3)]),
    'Урал': (2, [(59, 54.3), (58.6, 51.3), (55.1, 51.7), (51.4, 51.2), (51.9, 48.5), (51.9, 47)]),
    'Обь': (3, [(85.2, 52.4), (83.7, 53.4), (82.9, 55), (82, 57.5), (76.5, 61), (69.5, 61.2), (65.5, 63.5), (66.5, 66.5), (71, 66.6)]),
    'Иртыш': (2, [(84, 47.8), (80.3, 50.4), (77, 52.3), (73.4, 55), (70, 57.8), (68.3, 58.2), (69, 61)]),
    'Енисей': (3, [(94.4, 51.7), (91.5, 53.7), (92.9, 56), (92.5, 58.5), (90, 61.6), (88, 65.8), (86.3, 67.5), (86, 69.4), (83, 71.6)]),
    'Ангара': (2, [(104.8, 51.9), (102.7, 56.1), (101.5, 58), (97.5, 58.3), (93, 58.1)]),
    'Лена': (3, [(107, 54), (108, 57.5), (114.9, 60.4), (120.4, 60.4), (129.7, 62), (126, 64.5), (123.5, 67.8), (126.7, 71), (127, 72.6)]),
    'Колыма': (2, [(148, 62), (151, 62.5), (152, 65.5), (154, 67.3), (161, 69)]),
    'Амур': (3, [(121, 53.3), (127.5, 50.2), (131, 47.7), (135, 48.5), (137, 50.5), (140.6, 53)]),
    'Сырдарья': (2, [(71, 41), (69.3, 40.3), (68.2, 41.9), (66, 44.5), (62.1, 45.9), (61, 46.1)]),
    'Амударья': (2, [(69, 37.2), (66.5, 37.3), (63.5, 39), (60.5, 41.6), (59.4, 43.5)]),
    'Терек': (1, [(44.5, 42.65), (44.68, 43.05), (44.2, 43.7), (45.7, 43.45), (46.8, 43.75), (47.5, 43.7)]),
    'Кура': (1, [(43.5, 41.7), (44.8, 41.7), (46.5, 41), (48.9, 39.5)]),
    'Дунай': (2, [(10, 48.4), (13.4, 48.6), (16.4, 48.2), (18.9, 47.8), (18.9, 45.9), (20.5, 44.8), (22.6, 44), (26, 43.9), (28, 45.2), (29.6, 45.2)]),
    'Влтава': (1, [(14.3, 48.9), (14.4, 50.08), (14.47, 50.35), (13.9, 50.75), (13.7, 51.05), (12.3, 51.9), (11.7, 52.9), (9.9, 53.5)]),
    'Висла': (1, [(19.9, 50.05), (21.7, 50.7), (21, 52.25), (18.7, 53), (18.9, 54.3)]),
    'Мзымта': (1, [(40.3, 43.65), (39.95, 43.42)]),
    'Томь': (1, [(88, 53.7), (86, 55.3), (84.9, 56.6)]),
}
RAIL = [
    [(37.6, 55.75), (39.7, 54.6), (45, 53.2), (50.1, 53.2), (56, 54.7), (61.4, 55.2), (65.3, 55.4), (73.4, 55), (82.9, 55), (92.9, 56), (104.3, 52.3), (107.6, 51.8), (113.5, 52), (121, 54), (127.5, 50.3), (135.1, 48.5), (131.9, 43.1)],
    [(37.6, 55.75), (44, 56.3), (49.7, 58.6), (56.2, 58), (60.6, 56.85), (65.5, 57.15), (73.4, 55)],
    [(37.6, 55.75), (35.9, 56.9), (32, 58.5), (30.3, 59.93)],
    [(30.3, 59.93), (32.3, 60), (34.3, 61.8), (34, 64.5), (32.5, 67.1), (33.1, 68.97)],
    [(37.6, 55.75), (39.9, 59.2), (40.8, 61.5), (46.6, 61.2), (53.7, 63.5), (57, 65.1), (60.5, 66), (63.9, 67.5)],
    [(37.6, 55.75), (36.2, 54.5), (34.4, 53.25), (30.5, 50.45), (24, 49.85), (18, 49.6), (14.43, 50.08)],
    [(30.5, 50.45), (29.3, 48), (30.72, 46.48)],
    [(37.6, 55.75), (37.6, 54.2), (36.2, 50), (39.7, 47.23), (39.1, 45), (39.72, 43.6), (41.5, 42.2), (44.8, 41.7)],
    [(39.1, 45), (43, 44.1), (44.68, 43.03), (45.7, 43.32), (47.5, 42.98), (49.9, 40.4)],
    [(39.7, 47.23), (44.5, 48.7), (46, 51.5)],
    [(50.1, 53.2), (55.1, 51.8), (61.6, 47), (65.5, 44.8), (69.25, 41.3)],
    [(82.9, 55), (80.3, 50.4), (76.9, 43.3), (69.25, 41.3)],
    [(86.2, 69.4), (88.2, 69.33)],
]
# Gebirge: Kammlinie, Breite in Einheiten, Hoehe
RIDGE = [
    ([(59, 51), (58.5, 54), (59, 57), (59.5, 61), (62, 65), (66, 68)], 16, 1.0),
    ([(38, 44.6), (41, 43.5), (43, 43.1), (45, 42.7), (47.5, 41.6)], 9, 2.2),
    ([(43, 41.3), (45, 40.3), (46.5, 39.3)], 10, 1.5),
    ([(18, 49.3), (21, 49.2), (24, 48.3), (25.5, 46.6), (24, 45.5), (22.8, 45)], 9, 1.4),
    ([(7, 45.6), (10, 46.6), (13, 47.2)], 9, 2.2),
    ([(16, 44.5), (19, 43.2), (21, 42)], 9, 1.3),
    ([(13, 50.6), (15.5, 50.8), (17, 50.2)], 5, 0.8),
    ([(13, 49), (14, 48.7)], 5, 0.8),
    ([(68, 39), (71, 38.6), (74, 38), (78, 36)], 15, 2.6),
    ([(70.5, 42), (74.5, 42.4), (78, 42.6), (82, 42.6), (87, 43)], 13, 2.3),
    ([(83, 49), (87, 50), (92, 50.5), (97, 51.5)], 16, 1.9),
    ([(94, 53), (100, 52.5), (104, 51)], 12, 1.3),
    ([(108, 55), (114, 56.5), (120, 57.5), (128, 56), (133, 55)], 16, 1.4),
    ([(130, 64), (129, 67), (128, 70)], 13, 1.4),
    ([(138, 62), (142, 65), (147, 68)], 17, 1.6),
    ([(150, 62), (156, 63), (163, 66), (172, 67)], 16, 1.2),
    ([(135, 45.5), (137.5, 48), (140, 51)], 12, 1.0),
    ([(158, 53), (160, 56)], 10, 1.6),
    ([(91, 74), (98, 74), (105, 75)], 13, 0.8),
    ([(90, 69), (96, 69.5)], 14, 0.9),
    ([(8, 61), (13, 65), (19, 68)], 12, 1.4),
    ([(33, 67.8), (35, 67.7)], 7, 0.8),
    ([(30, 40), (36, 40.8), (41, 40.8)], 12, 1.4),
    ([(50, 36.4), (54, 36.5)], 9, 2),
]
# Hoehenfeld und Linien
x0, x1, y0, y1, st = -420, 620, -380, 420, 3.0
xs, ys = np.arange(x0, x1, st), np.arange(y0, y1, st)
X, Y = np.meshgrid(xs, ys)
H = np.zeros_like(X)
rng = np.random.default_rng(1976)
for line, w, h in RIDGE:
    p = [proj(*q) for q in line]
    d2 = np.full_like(X, 1e9)
    for (ax, ay), (bx, by) in zip(p, p[1:]):
        vx, vy = bx - ax, by - ay
        u = np.clip(((X - ax) * vx + (Y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
        d2 = np.minimum(d2, (X - ax - u * vx) ** 2 + (Y - ay - u * vy) ** 2)
    H = np.maximum(H, h * np.exp(-d2 / (2 * (w * 0.62) ** 2)))
nz = sum(rng.uniform(0.3, 1) * np.sin(X * rng.uniform(0.02, 0.22) * rng.choice([-1, 1]) + Y * rng.uniform(0.02, 0.22) + rng.uniform(0, 6.3)) for _ in range(14)) / 9
H = H * (1 + 0.55 * nz) + 0.1 * nz


def contour(level):
    seg = {}
    pts = {}

    def cut(i, j, k, l):
        a, b = H[j, i], H[l, k]
        u = (level - a) / (b - a)
        key = (i, j, k, l)
        pts[key] = (xs[i] + (xs[k] - xs[i]) * u, ys[j] + (ys[l] - ys[j]) * u)
        return key

    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            c = [H[j, i] > level, H[j, i + 1] > level, H[j + 1, i + 1] > level, H[j + 1, i] > level]
            if all(c) or not any(c):
                continue
            e = []
            if c[0] != c[1]:
                e.append(cut(i, j, i + 1, j))
            if c[1] != c[2]:
                e.append(cut(i + 1, j, i + 1, j + 1))
            if c[2] != c[3]:
                e.append(cut(i, j + 1, i + 1, j + 1))
            if c[3] != c[0]:
                e.append(cut(i, j, i, j + 1))
            for a, b in zip(e[::2], e[1::2]):
                seg.setdefault(a, []).append(b)
                seg.setdefault(b, []).append(a)
    out, done = [], set()
    for s in list(seg):
        if s in done:
            continue
        line = [s]
        done.add(s)
        for rev in (0, 1):
            cur = line[-1] if not rev else line[0]
            while True:
                n = [q for q in seg[cur] if q not in done]
                if not n:
                    break
                cur = n[0]
                done.add(cur)
                line.append(cur) if not rev else line.insert(0, cur)
        if len(line) > 7:
            q = [pts[k] for k in line]
            if line[0] in seg[line[-1]]:
                q.append(q[0])
            out.append(dp(q, 0.25))
    return out


def smooth(p, n=5):
    o = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for k in range(n):
            t_ = k / n
            o.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t_ + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t_ * t_ + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t_**3) for j in (0, 1)))
    return o + [p[-1]]


def wind(p, k):
    """Fluesse maeandern leicht"""
    o = []
    for i, (x, y) in enumerate(p):
        o.append((x + k * math.sin(i * 1.9 + x * 0.3) * 0.5, y + k * math.cos(i * 2.3 + y * 0.3) * 0.5) if 0 < i < len(p) - 1 else (x, y))
    return o


out = {
    'land': [[s, pack(p)] for s, p in land],
    'coast': [pack(p) for p in coast],
    'state': [pack(p) for p in state],
    'rep': [pack(p) for p in rep],
    'rivers': [[n, w, pack(dp(wind(smooth([proj(*q) for q in p], 7), 1.3), 0.12))] for n, (w, p) in RIV.items()],
    'rail': [pack(dp(smooth([proj(*q) for q in p], 4), 0.15)) for p in RAIL],
    'iso': [[i, pack(l)] for i, v in enumerate((0.35, 0.65, 0.95, 1.3, 1.7)) for l in contour(v)],
}
s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
open(sys.argv[2], 'w').write(s)
print({k: len(v) for k, v in out.items()}, len(s) // 1024, 'KB')
for n, q in {'Prag': (14.42, 50.09), 'Moskau': (37.62, 55.75), 'Magadan': (150.8, 59.57), 'Wladiwostok': (131.9, 43.12), 'Workuta': (64.05, 67.5), 'Taschkent': (69.25, 41.3)}.items():
    print(n, [round(v, 1) for v in proj(*q)])
