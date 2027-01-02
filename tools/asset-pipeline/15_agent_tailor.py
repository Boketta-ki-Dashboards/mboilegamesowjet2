"""Schritt 14b: Ermittler. Langer dunkler Mantel mit Revers, Anzug, Hemd, Krawatte, Lederhandschuhe, Halbschuhe und drei Kopfbedeckungen.
Eigene Kleidung als Distanzfelder wie in 02_tailor.py; Kopf und Haende stammen vom vorhandenen Buerger (CC0-Basisnetz).
python3 15_agent_tailor.py <workdir mit man.json, citizen.json>"""
import sys, os, json, importlib.util, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def imp(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(os.path.dirname(os.path.abspath(__file__)), f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
T = imp('tailor', '02_tailor.py'); W = sys.argv[1]; A = np.array
L, ss, sm, cone, ell, box, loft, polyz, noise, rot, Out = (getattr(T, n) for n in 'L ss sm cone ell box loft polyz noise rot Out'.split())
J = json.load(open(f'{W}/man.json')); Z = json.load(open(f'{W}/citizen.json')); names = [b['name'] for b in J['bones']]; nb = len(names)
def dense(p, bones):
    m = [names.index(b['name']) if b['name'] in names else 0 for b in bones]; w = np.zeros((len(p['v']), nb))
    for k in range(4): np.add.at(w, (np.arange(len(w)), A([m[q[k]] for q in p['j']])), A(p['w'])[:, k])
    return w / (w.sum(1)[:, None] + 1e-9)
def part(src, node): return next(p for p in src['parts'] if p['node'] == node)
B = part(J, 'B_cloth'); S = part(Z, 'H_skin'); E = part(Z, 'H_eye')
co = np.concatenate([A(B['v']), A(S['v'])]); WW = np.concatenate([dense(B, J['bones']), dense(S, Z['bones'])]); H = A([b['h'] for b in J['bones']])
d = dict(co=co, g_body=np.arange(len(co)), W=WW, bones=names, H=H, T=H, parent=A([b['parent'] for b in J['bones']]))
j = {b: H[i] for i, b in enumerate(names)}; o = Out(d); N = names
zn, zs, zp, zk = j['neck_01'][2], j['upperarm_l'][2], j['pelvis'][2], j['calf_l'][2]; cy = j['spine_03'][1]; xs = j['upperarm_l'][0]; zw = zp + .15; hem = zk - .17
fold = lambda p, a: ss(zw, hem, p[:, 2]) * (.040 * np.sin(a * 6 + .5 * np.sin(p[:, 2] * 5)) + .014 * np.sin(a * 13)) + .004 * np.sin(p[:, 2] * 26 + a * 2)
pr = [(hem, .262, .212, cy + .01), (zk + .05, .240, .195, cy), (zp - .04, .222, .176, cy), (zw, .196, .150, cy), (zw + .16, .218, .162, cy), (zs - .08, .226, .156, cy), (zs + .02, .194, .124, cy + .012), (zn + .01, .090, .088, cy + .018)]
fz = lambda z: ss(zw + .06, zn - .01, z)                       # Breite des Ausschnitts
def body(p, e=0.):
    t = loft(p, pr, mod=fold)
    for s in (1, -1): t = sm(t, cone(p, (s * .060, cy + .02, zn - .040), (s * (xs + .012), cy + .01, zs + .012), .072, .072), .05)
    return t + e
def vee(p, grow=0.): return np.maximum(np.abs(p[:, 0]) - (.012 + .070 * fz(p[:, 2])) - grow, np.maximum(p[:, 1] - cy + .03, zw + .05 - p[:, 2]))
def sleeves(p):
    r = np.full(len(p), 9.)
    for s in 'lr': a, b, c = T.armframe(j, s); ax = (c - b) / L(c - b); h = (p - b) @ ax; q = sm(cone(p, a, b, .080, .064), cone(p, b, c, .064, .056), .03) + .003 * np.sin(h * 74) * np.exp(-(h / .08) ** 2); q = np.minimum(q, np.maximum(q - .005, np.abs((p - c) @ ax + .045) - .034)); r = np.minimum(r, np.maximum(q, (p - c) @ ax - .004))
    return r
def coat(p):
    t = body(p); fr = p[:, 1] < cy
    t = t - np.where(fr, .009 * ss(-.052, -.044, p[:, 0]) * ss(zw + .10, zw + .04, p[:, 2]), 0)              # uebereinandergeschlagene Vorderkante
    for s in (1, -1): t = t - np.where(fr, .008 * ss(.080, .074, np.abs(p[:, 0] - s * .125)) * ss(.032, .026, np.abs(p[:, 2] - (zp + .05) - .12 * s * (p[:, 0] - s * .125))), 0)
    t = np.maximum(sm(t, sleeves(p), .035), -np.maximum(vee(p), -(t + .055)))
    # Revers: zwei Klappen, die flach auf der Brust liegen, unten spitz, oben breit
    for s in (1, -1):
        u = s * p[:, 0] - (.010 + .070 * fz(p[:, 2])); w = .012 + .070 * ss(zw + .03, zn - .10, p[:, 2]); notch = .030 * ss(.012, 0, np.abs(p[:, 2] - (zn - .085)))
        lap = np.maximum(np.maximum(-u - .004, u - w + notch), np.maximum(np.abs(body(p) - .010) - .0075, np.maximum(zw + .05 - p[:, 2], p[:, 2] - zn + .035))); lap = np.maximum(lap, p[:, 1] - cy + .02); t = np.minimum(t, lap)
    q = (p - A([0, cy + .016, zn + .010])) @ rot('x', -.30); rr = np.hypot(q[:, 0], q[:, 1] * .96); cl = np.maximum(np.maximum(np.abs(rr - .094 - .40 * np.clip(.030 - q[:, 2], 0, .1)) - .009, np.abs(q[:, 2]) - .044), np.where(p[:, 1] < cy - .035, .062 - np.abs(p[:, 0]), -1))
    return np.minimum(t, cl) + .0010 * noise(p, 46)
CO = A([.036, .038, .046])
def ccol(v, n):
    c = CO * (1 + .10 * noise(v, 24))[:, None]; k = np.zeros(len(v), bool)
    for i in range(4): k |= (L(v - A([.030, 0, zw + .02 - i * .115]), axis=1, keepdims=False) < 9) & (np.hypot(v[:, 0] - .022, v[:, 2] - (zw + .015 - i * .115)) < .0125) & (v[:, 1] < cy)
    return np.where(k[:, None], [.012, .012, .013], c)
o.add('coat', 'cloth', polyz(coat, (-.62, -.42, hem - .03), (.62, .40, zn + .10), .0088, 7600), ccol, 3, T.skirt_rule(N, zp, hem, .70), smooth=3)
# Anzugjacke und Hemd im Ausschnitt
suit = lambda p: np.maximum(np.maximum(np.abs(body(p) + .020) - .007, vee(p, .03)), -(np.abs(p[:, 0]) - .010 - .040 * ss(zw + .08, zn - .02, p[:, 2])))
o.add('suit', 'cloth', polyz(suit, (-.17, -.30, zw), (.17, cy, zn + .03), .0062, 900), A([.062, .062, .070]), 4, smooth=2)
shirt = lambda p: np.maximum(np.abs(body(p) + .031) - .006, vee(p, .02))
ring = lambda p: (lambda q: np.maximum(np.maximum(np.abs(np.hypot(q[:, 0], q[:, 1]) - .066 - .12 * np.clip(.02 - q[:, 2], 0, .1)) - .0045, np.abs(q[:, 2]) - .024), np.where(q[:, 1] < 0, .012 - np.abs(q[:, 0]) - .30 * np.clip(-q[:, 2] - .002, 0, 1), -1)))((p - A([0, cy - .012, zn + .012])) @ rot('x', -.20))
o.add('shirt', 'cloth', polyz(lambda p: np.minimum(shirt(p), ring(p)), (-.16, -.30, zw), (.16, .12, zn + .06), .0056, 1500), A([.24, .24, .23]), 4, smooth=2)
yt = lambda z: np.interp(z, [zw, zw + .16, zs - .08, zs + .02, zn - .01], [cy - .150, cy - .162, cy - .156, cy - .122, cy - .080]) + .024
def tie(p):
    w = .018 + .016 * ss(zn - .03, zw + .08, p[:, 2]); k = np.maximum(np.maximum(np.abs(p[:, 0]) - w, np.abs(p[:, 1] - yt(p[:, 2])) - .008), np.maximum(p[:, 2] - zn + .012, zw + .04 - p[:, 2])); return np.minimum(k, ell(p, (0, yt(A([zn - .015]))[0] - .004, zn - .012), (.020, .016, .021)))
o.add('tie', 'cloth', polyz(tie, (-.06, -.30, zw), (.06, .02, zn + .03), .0050, 500), lambda v, n: np.where((np.sin((v[:, 0] + v[:, 2]) * 150) > .72)[:, None], [.17, .15, .13], [.115, .014, .018]), 4, smooth=1)
def trou(p):
    r = np.full(len(p), 9.)
    for s in 'lr': k, q = j['calf_' + s], j['foot_' + s]; e = [q[0], q[1] + .012, .055]; r = np.minimum(r, np.maximum(np.maximum(cone(p, k, e, .078, .068) - .003 * np.sin(p[:, 2] * 60) * ss(.22, .08, p[:, 2]), p[:, 2] - zk + .02), .052 - p[:, 2] - .10 * (p[:, 1] - q[1])))
    return r
o.add('trousers', 'cloth', polyz(trou, (-.34, -.16, 0), (.34, .16, zk + .02), .0098, 900), A([.046, .046, .052]), 3, only=('calf', 'foot'), smooth=2)
def shoes(p):
    r = np.full(len(p), 9.)
    for s in 'lr':
        q, b = j['foot_' + s], j['ball_' + s]; f = (b - q) * A([1, 1, 0]); f = f / L(f); g = A([-f[1], f[0], 0]); u = (p - q) @ f; v = (p - q) @ g; z = p[:, 2]
        half = np.interp(u, [-.09, -.06, .02, .12, .19, .235], [.018, .034, .036, .046, .036, .012]); top = np.interp(u, [-.09, -.04, .03, .08, .15, .235], [.082, .092, .100, .076, .054, .034])
        up = np.maximum(np.maximum(np.sqrt((v / half) ** 2 + (np.clip(z - .024, 0, 1) / np.maximum(top - .024, .008)) ** 2) - 1, 0) * .0 + (np.sqrt((v / half) ** 2 + (np.clip(z - .024, 0, 1) / np.maximum(top - .024, .008)) ** 2) - 1) * .028, .012 - z); sole = np.maximum(np.abs(v) - half - .004, np.maximum(z - .016 - .008 * (u < -.02), -z)); r = np.minimum(r, np.maximum(np.minimum(up, sole), np.maximum(-u - .09, u - .238)))
    return r
o.add('shoes', 'leather', polyz(shoes, (-.36, -.34, -.012), (.36, .16, .13), .0062, 1500), lambda v, n: np.where((v[:, 2] < .017)[:, None], [.020, .017, .015], [.030, .028, .028]), 4, only=('foot', 'ball'))
# Haende: zusammenhaengende Stuecke des vorhandenen Handschuhs, jetzt schwarzes Leder
t = A(B['t']).reshape(-1, 3); v = A(B['v']); key = np.round(v * 4000).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); e = inv[t]; n = inv.max() + 1
_, lab = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (n, n)), directed=False); lab = lab[inv]; w = dense(B, J['bones']); hand = [i for i, q in enumerate(names) if q.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')]
for i in np.unique(lab):
    m = lab == i
    if m.sum() > 60 and w[m][:, hand].sum(1).mean() > .55:
        ix = -np.ones(len(v), int); ix[m] = np.arange(m.sum()); tt = ix[t]; tt = tt[(tt >= 0).all(1)]
        o.parts[f'glove{i}'] = dict(mat='leather', v=v[m] + A(B['n'])[m] * .002, n=A(B['n'])[m], t=tt, c=np.tile([.034, .031, .031], (m.sum(), 1)) * (.7 + .3 * np.clip(A(B['n'])[m][:, 2:3], -1, 1)), w=w[m])
for nm, p, mat in (('head', S, 'skin'), ('eyes', E, 'eye')): o.parts[nm] = dict(mat=mat, v=A(p['v']), n=A(p['n']), t=A(p['t']).reshape(-1, 3), c=A(p['c']), w=dense(p, Z['bones']))
# Kopfbedeckungen: Filzhut, Persianermuetze, Schirmmuetze
hv = A(S['v']); top = hv[:, 2].max(); hv = hv[hv[:, 2] > top - .13]; ha = np.abs(hv[:, 0]).max(); hb = (hv[:, 1].max() - hv[:, 1].min()) / 2; hy = (hv[:, 1].max() + hv[:, 1].min()) / 2; C = A([0, hy, top - .060])
def fedora(p):
    q = (p - C) @ rot('x', .07); z = q[:, 2]; k = ss(.0, .115, z); r = np.sqrt((q[:, 0] / (ha + .011 - .012 * k)) ** 2 + (q[:, 1] / (hb + .012 - .016 * k)) ** 2); crease = .030 * np.exp(-(q[:, 0] / .030) ** 2) * ss(-.12, .02, -q[:, 1] * 0 + .02) + .020 * np.exp(-((np.abs(q[:, 0]) - .052) / .022) ** 2) * ss(.02, -.08, q[:, 1]); crown = np.maximum((r - 1) * ha, np.maximum(z - .116 + crease, -z - .012)); rb = np.sqrt((q[:, 0] / (ha + .070)) ** 2 + (q[:, 1] / (hb + .072)) ** 2); brim = np.maximum(np.abs(z + .008 - .030 * np.clip(rb - .55, 0, 1) * (q[:, 0] / .15) ** 2 + .020 * np.clip(-q[:, 1] - .08, 0, 1) * 4) - .0040, (rb - 1) * .12); return np.minimum(crown, brim)
band = lambda v: (np.abs(((v - C) @ rot('x', .07))[:, 2] - .014) < .013)[:, None] & (np.sqrt((((v - C) @ rot('x', .07))[:, 0] / (ha + .02)) ** 2 + (((v - C) @ rot('x', .07))[:, 1] / (hb + .02)) ** 2) < 1.08)[:, None]
def papakha(p):
    q = (p - C) @ rot('x', .10); k = np.sqrt((q[:, 0] / (ha + .014)) ** 2 + (q[:, 1] / (hb + .016)) ** 2); return np.maximum((k - 1 - .06 * ss(0, .1, q[:, 2])) * ha, np.maximum(q[:, 2] - .092 + .35 * np.abs(q[:, 0]) * .3, -q[:, 2] - .022)) + .0040 * noise(p, 150) + .0022 * noise(p, 290, 14)
def cap(p):
    q = (p - C) @ rot('x', .14); up = np.clip((q[:, 2] + .01) / .05, 0, 1); cr = np.maximum((np.sqrt((q[:, 0] / (ha + .012 + .024 * up)) ** 2 + ((q[:, 1] + .010) / (hb + .014 + .028 * up)) ** 2) - 1) * ha, np.maximum(-.014 - q[:, 2], q[:, 2] - .062 + .9 * (np.hypot(q[:, 0], q[:, 1]) ** 2))); y = q[:, 1] + hb - .02; vi = np.maximum(np.maximum((np.sqrt((q[:, 0] / (ha * .92)) ** 2 + (np.minimum(y, 0) / .062) ** 2) - 1) * .06, y - .02), np.abs(q[:, 2] + .012 - .42 * y) - .004); return np.minimum(cr, vi)
for nm, f, col in (('hat0', fedora, lambda v, n: np.where(band(v), [.010, .010, .011], A([.050, .048, .052]) * (1 + .1 * noise(v, 50))[:, None])), ('hat1', papakha, lambda v, n: A([.030, .029, .031]) * (1 + .6 * noise(v, 160))[:, None]), ('hat2', cap, lambda v, n: A([.055, .052, .050]) * (1 + .12 * noise(v, 60))[:, None])): o.add(nm, 'cloth', polyz(f, C - [.21, .24, .06], C + [.21, .24, .15], .0052, 2400), col, 5, bone='head')
# Aktentasche mit Buegel und zwei Schloessern, haengt an der linken Hand
bc = A([0, 0, 0.])
case = lambda p: np.minimum(np.minimum(box(p, (0, 0, -.205), (.036, .195, .130), .014), np.maximum(box(p, (0, 0, -.140), (.040, .197, .072), .012), -(p[:, 2] + .215 + .0 * p[:, 1]))), np.maximum(np.hypot(np.hypot(p[:, 1] / 1.25, p[:, 2] + .070) - .052, p[:, 0]) - .0075, -.075 - p[:, 2]))
cv, ct, cn, ao = polyz(case, (-.07, -.23, -.36), (.07, .23, .02), .0062, 1100); lk = (np.abs(np.abs(cv[:, 1]) - .10) < .016) & (np.abs(cv[:, 2] + .205) < .020) & (np.abs(cv[:, 0]) > .034)
o.parts['case'] = dict(mat='leather', v=cv, n=cn, t=ct, c=np.where(lk[:, None], [.42, .36, .20], [.075, .042, .026]) * ao[:, None], w=np.zeros((len(cv), nb)))
out = {}
for k, p in o.parts.items():
    i = np.argsort(-p['w'], 1)[:, :4]; q = np.take_along_axis(p['w'], i, 1); q = q / (q.sum(1)[:, None] + 1e-9); out[k] = dict(mat=p['mat'], v=np.round(p['v'], 5).tolist(), n=np.round(p['n'], 4).tolist(), c=np.round(np.clip(p['c'], 0, 1), 4).tolist(), t=p['t'].reshape(-1).tolist(), j=i.tolist(), w=np.round(q, 4).tolist())
json.dump(out, open(f'{W}/agent.json', 'w')); print({k: (len(p['v']), len(p['t']) // 3) for k, p in out.items()}, sum(len(p['t']) // 3 for p in out.values()))
