"""Schritt 4: Monumente (Originalentwuerfe). Skelett wird posiert (Zielrichtungen je Knochen), Kleidung + Attribute als SDF,
alles zu einem Bronze-/Granit-Mesh vereinigt. Aufruf: python3 04_statues.py <workdir> <name>"""
import sys, importlib.util, os, numpy as np
sp = importlib.util.spec_from_file_location('tailor', os.path.join(os.path.dirname(__file__), '02_tailor.py')); T = importlib.util.module_from_spec(sp); sp.loader.exec_module(T)
from importlib import reload
L, ss, sm, cone, ell, box, loft, polyz, boxuv, noise, rot = (getattr(T, n) for n in 'L ss sm cone ell box loft polyz boxuv noise rot'.split()); W = sys.argv[1]
def arot(a, b):
    a = a / L(a); b = np.asarray(b, float) / L(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c + 1e-9)
def pose(d, aim, extra={}):
    nm = list(d['bones']); H = d['H']; Tl = d['T']; M = [None] * len(nm)
    ch = {'upperarm_l': 'lowerarm_l', 'lowerarm_l': 'hand_l', 'hand_l': 'middle_01_l', 'thigh_l': 'calf_l', 'calf_l': 'foot_l'}; ch.update({k[:-1] + 'r': v[:-1] + 'r' for k, v in list(ch.items())})
    for i, b in enumerate(nm):
        P = M[d['parent'][i]] if d['parent'][i] >= 0 else np.eye(4); R = np.eye(3)
        if b in aim: v = H[nm.index(ch[b])] - H[i]; R = arot(P[:3, :3] @ v, aim[b]) @ P[:3, :3]; R = P[:3, :3].T @ R
        if b in extra: R = R @ extra[b]
        for f in ('index', 'middle', 'ring', 'pinky'):
            if b.startswith(f) and 'curl' + b[-1] in extra: # Faust
                s = 1 if b[-1] == 'l' else -1; h = H[nm.index('hand_' + b[-1])]; dirv = H[nm.index('middle_01_' + b[-1])] - h; side = H[nm.index('index_01_' + b[-1])] - H[nm.index('pinky_01_' + b[-1])]; ax = side / L(side); an = extra['curl' + b[-1]] * -s * -1; K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); R = np.eye(3) + np.sin(an * s) * K + (1 - np.cos(an)) * K @ K
        A = np.eye(4); A[:3, :3] = R; A[:3, 3] = H[i] - R @ H[i]; M[i] = P @ A
    M = np.array(M); h4 = np.c_[H, np.ones(len(H))]; j = {b: (M[i] @ h4[i])[:3] for i, b in enumerate(nm)}
    w = d['W'] / (d['W'].sum(1)[:, None] + 1e-9); c4 = np.c_[d['co'], np.ones(len(d['co']))]; co = np.einsum('vb,bij,vj->vi', w, M, c4)[:, :3]; return j, co, M, nm
def flesh(d, co, mask):
    keep = np.zeros(len(co), bool); keep[d['g_body']] = 1; keep &= mask; t = np.array([(f[0], f[k], f[k + 1]) for f in d['faces'] if all(keep[i] for i in f) for k in range(1, len(f) - 1)], int); n = np.zeros_like(co); m = np.cross(co[t[:, 1]] - co[t[:, 0]], co[t[:, 2]] - co[t[:, 0]]); [np.add.at(n, t[:, k], m) for k in range(3)]; n /= L(n, axis=1)[:, None] + 1e-9
    u, inv = np.unique(t, return_inverse=True); return co[u], inv.reshape(-1, 3), n[u], np.ones(len(u))
def body(j, hem, skirt=(.29, .25), chest=1.0, wide=0.0, folds=.05, waist=(.215, .16)):
    zn, zs, zp = j['neck_01'][2], (j['upperarm_l'][2] + j['upperarm_r'][2]) / 2, j['pelvis'][2]; cy = j['spine_03'][1]; xs = .185; zw = zp + .15
    pr = [(hem, *skirt, cy), (max(zp - .05, hem + .02), .25, .20, cy), (zw, *waist, cy), (zw + .17, .24 * chest, .17 * chest, cy), (zs - .08, .245, .165, cy), (zs + .02, .20, .125, cy), (zn + .03, .095, .09, cy + .01)]
    f = lambda p, a: ss(zw, hem, p[:, 2]) * (folds * np.sin(a * 7 + p[:, 2] * 2) + folds * .4 * np.sin(a * 15)) + .010 * np.sin(p[:, 2] * 30 + a * 3)
    def g(p):
        t = loft(p, pr, mod=f)
        for s in 'lr': a = j['upperarm_' + s]; t = sm(t, cone(p, (np.sign(a[0]) * .07, cy + .01, zn - .03), a, .085, .082), .05)
        return t
    return g, cy, zw, zn, zs, zp
def sleeve(j, ra=.080, rb=.066, rc=.058):
    def g(p):
        r = np.full(len(p), 9.)
        for s in 'lr': a, b, c = j['upperarm_' + s], j['lowerarm_' + s], j['hand_' + s]; ax = (c - b) / L(c - b); r = np.minimum(r, np.maximum(sm(cone(p, a, b, ra, rb), cone(p, b, c, rb, rc), .03), (p - c) @ ax - .01) + .004 * np.sin(((p - b) @ ax) * 70) * np.exp(-(((p - b) @ ax) / .09) ** 2))
        return r
    return g
def legs(j, r0=.10, r1=.075, r2=.07, boot=False, flare=0.0):
    def g(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            t, k, f, b = j['thigh_' + s], j['calf_' + s], j['foot_' + s], j['ball_' + s]; toe = b + (b - f) * np.array([1, 1, 0]) * .5; q = sm(cone(p, t, k, r0, r1), cone(p, k, f + [0, 0, .02], r1, r2 + flare), .04)
            ft = np.maximum(sm(cone(p, f * [1, 1, 0] + [0, .03, .04], b * [1, 1, 0] + [0, 0, .042], .046, .05), cone(p, b * [1, 1, 0] + [0, 0, .04], toe * [1, 1, 0] + [0, 0, .036], .05, .038), .02), -p[:, 2]); r = np.minimum(r, sm(q, ft, .03))
            if boot: a = k + (f - k) * .15; r = np.minimum(r, np.maximum(cone(p, a, f, .080, .062), (p - a) @ ((k - f) / L(k - f))))
        return r
    return g
def rod(p, a, b, r): return cone(p, a, b, r, r)
def grip(j, s): return j['hand_' + s] + (j['middle_01_' + s] - j['hand_' + s]) * .95
def load(n, h): return T.loadc(n, h)
def build(name):
    D = np.array
    male = name not in ('kolkhoznitsa', 'rodina'); d = load('citizen' if male else 'female', 1.85 if male else 1.78); fdn = {'thigh_l': (.10, .02, -1), 'thigh_r': (-.10, -.02, -1), 'calf_l': (.05, .02, -1), 'calf_r': (-.05, .04, -1)}; hr = []; Z = lambda j: d['co'][d['g_body']][:, 2].max()
    aim = dict(fdn); ex = {}; res = .013; lo, hi = [-1.0, -1.0, -.02], [1.0, .8, 2.75]; faces = 9000
    if name == 'lenin':
        aim.update(upperarm_r=(-.55, -.80, .22), lowerarm_r=(-.38, -.90, .20), hand_r=(-.35, -.92, .12), upperarm_l=(.42, .02, -.9), lowerarm_l=(-.18, -.72, .45), hand_l=(-.6, -.55, .4)); ex = {'curll': 1.2}
        j, co, M, nm = pose(d, aim, ex); g, cy, zw, zn, zs, zp = body(j, j['calf_l'][2] + .02, (.33, .29), 1.02, 0, .06, (.225, .17)); sl = sleeve(j, .088, .072, .064); lg = legs(j); top = co[d['g_body']][:, 2].max(); hx = j['head']
        def coat(p):
            q = sm(g(p), sl(p), .04); fr = p[:, 1] < cy; op = np.abs(p[:, 0]) - (.02 + .16 * ss(zw, zp - .5, p[:, 2])); q = q + np.where(fr, .035 * ss(.02, -.02, op) * ss(zw + .10, zw - .05, p[:, 2]), 0); lap = ss(.012, 0, np.abs(p[:, 0]) - (.03 + .42 * np.clip(p[:, 2] - (zw + .06), 0, .28))); return q - np.where(fr, .016 * lap * ss(zw + .04, zw + .07, p[:, 2]) * ss(zn + .0, zn - .06, p[:, 2]), 0)
        chin = co[(np.array(d['dom']) == 'head') & (co[:, 2] < top - .20)]; ch = chin[chin[:, 1].argmin()]
        def x(p): return np.minimum.reduce([coat(p), lg(p), np.maximum(np.abs(np.hypot(p[:, 0], p[:, 1] - cy - .008) - .082) - .012, np.abs(p[:, 2] - zn - .005) - .03)])
        hr = [polyz(lambda p: np.minimum(sm(ell(p, ch + [0, .010, -.014], (.026, .026, .040)), ell(p, ch + [0, .016, .018], (.034, .02, .02)), .01) + .002 * noise(p, 120), ell(p, ch + [0, .006, .062], (.036, .012, .010))), ch - .1, ch + .12, .005, 700)]
    elif name == 'miner':
        aim.update(upperarm_r=(-.50, -.25, -.85), lowerarm_r=(.15, -.75, .65), hand_r=(.1, -.6, .8), upperarm_l=(.55, .05, -.85), lowerarm_l=(.12, -.35, -.92), hand_l=(0, -.2, -1), thigh_l=(.16, -.22, -.95), calf_l=(.04, .15, -1)); ex = {'curlr': 1.4, 'curll': .8}
        j, co, M, nm = pose(d, aim, ex); g, cy, zw, zn, zs, zp = body(j, j['pelvis'][2] - .16, (.25, .20), 1.06, 0, .02, (.23, .175)); sl = sleeve(j); lg = legs(j, .108, .088, .078, True); top = co[d['g_body']][:, 2].max(); hc = D([co[d['g_body']][co[d['g_body']][:, 2] > top - .1][:, 0].mean(), co[d['g_body']][co[d['g_body']][:, 2] > top - .1][:, 1].mean(), top - .06]); G = grip(j, 'r')
        def helm(p): q = p - hc; dm = np.maximum(ell(q, (0, 0, .0), (.105, .128, .105)), -q[:, 2] - .01); br = np.maximum(np.abs(q[:, 2] + .008) - .006, (np.sqrt((q[:, 0] / .128) ** 2 + (q[:, 1] / .165) ** 2) - 1) * .12); rg = np.maximum(np.abs(q[:, 0]) - .010, ell(q, (0, 0, 0), (.115, .138, .115))); rg = np.maximum(rg, -q[:, 2]); la = cone(p, hc + [0, -.115, .045], hc + [0, -.165, .045], .030, .034); return np.minimum.reduce([dm, br, rg, la])
        s0, s1 = G + D([.18, .28, .18]) * 1.4, G - D([.18, .28, .18]) * 1.1; dr = (s0 - s1) / L(s0 - s1); pk = np.cross(dr, [1, 0, 0]); pk /= L(pk)
        def tool(p): c = s0; q = p - c; t = q @ pk; bend = c + pk * t[:, None] * 1 - dr * (np.abs(t)[:, None] ** 2 * .6); dd = L(p - bend, axis=1) - np.interp(np.abs(t), [0, .30], [.030, .006]); return np.minimum(rod(p, s0, s1, .018), np.maximum(dd, np.abs(t) - .30))
        def x(p): return np.minimum.reduce([sm(g(p), sl(p), .04), lg(p), helm(p), tool(p), np.maximum(g(p) - .012, np.abs(p[:, 2] - zw + .02) - .03)])
    elif name == 'worker':
        aim.update(upperarm_r=(-.45, -.25, .86), lowerarm_r=(.10, -.20, .97), hand_r=(.1, -.1, 1), upperarm_l=(.62, .1, -.78), lowerarm_l=(-.25, -.45, -.85), hand_l=(-.4, -.4, -.8), thigh_r=(-.18, .20, -.96), thigh_l=(.14, -.24, -.95), calf_l=(.03, .12, -1)); ex = {'curlr': 1.4, 'curll': 1.2}
        j, co, M, nm = pose(d, aim, ex); g, cy, zw, zn, zs, zp = body(j, j['pelvis'][2] - .05, (.235, .19), 1.08, 0, .012, (.22, .17)); sl = sleeve(j, .082, .064, .050); lg = legs(j, .108, .088, .080, True); G = grip(j, 'r'); a, b = G + [-.02, -.02, -.22], G + [.05, -.02, .40]; R = rot('y', .1)
        def x(p):
            ap = np.maximum(np.maximum(g(p) - .012, p[:, 1] - cy + .05), np.maximum(np.abs(p[:, 0]) - .15, p[:, 2] - zs + .10)); ap2 = np.maximum(box(p, (0, cy - .19 - .03, zp - .22), (.17, .02, .25), .015, rot('x', -.08)), -9); return np.minimum.reduce([sm(g(p), sl(p), .04), lg(p), ap, ap2, rod(p, a, b, .019), box(p, b, (.115, .048, .052), .008, R), np.maximum(g(p) - .015, np.abs(p[:, 2] - zw + .03) - .028)])
    elif name == 'sailor':
        aim.update(upperarm_r=(-.40, -.55, -.35), lowerarm_r=(.50, -.45, .74), hand_r=(.55, -.1, .7), upperarm_l=(.52, .06, -.85), lowerarm_l=(.10, -.30, -.95), hand_l=(0, -.1, -1), thigh_l=(.20, .0, -.98), thigh_r=(-.20, .0, -.98)); ex = {'curll': .9}
        j, co, M, nm = pose(d, aim, ex); g, cy, zw, zn, zs, zp = body(j, j['pelvis'][2] - .10, (.235, .19), 1.03, 0, .015, (.21, .165)); sl = sleeve(j); lg = legs(j, .105, .088, .095, False, .025); B = co[d['g_body']]; top = B[:, 2].max(); h = B[B[:, 2] > top - .1]; hc = D([h[:, 0].mean(), h[:, 1].mean(), top - .045])
        an = D([.52, -.02, 0.0])
        def cap(p): q = p - hc; k = np.sqrt((q[:, 0] / .092) ** 2 + (q[:, 1] / .112) ** 2); bnd = np.maximum((k - 1) * .09, np.abs(q[:, 2]) - .028); cr = np.maximum((np.sqrt((q[:, 0] / .128) ** 2 + (q[:, 1] / .146) ** 2) - 1) * .12, np.abs(q[:, 2] - .042) - .018) - .006; rb = np.minimum(box(q, (.035, .16, -.10), (.014, .008, .12), .004, rot('x', .25)), box(q, (-.035, .165, -.09), (.014, .008, .11), .004, rot('x', .35))); return np.minimum.reduce([bnd, cr, rb])
        def anch(p): q = p - an; s = rod(p, an + [0, 0, .06], an + [0, 0, .92], .024); st = rod(p, an + [-.0, -.22, .80], an + [0, .22, .80], .018); r = np.abs(np.hypot(q[:, 1], q[:, 2] - .97) - .055); r = np.hypot(r, q[:, 0]) - .015; arc = np.hypot(np.hypot(q[:, 1], q[:, 2] - .36) - .30, q[:, 0]) - .028; arc = np.maximum(arc, q[:, 2] - .30); fl = np.minimum(ell(q, (0, .28, .27), (.02, .06, .08)), ell(q, (0, -.28, .27), (.02, .06, .08))); return np.minimum.reduce([s, st, r, arc, fl])
        def x(p):
            col = np.maximum(np.maximum(g(p) - .014, cy + .02 - p[:, 1]), np.maximum(np.abs(p[:, 0]) - .17, zs - .16 - p[:, 2])); return np.minimum.reduce([sm(g(p), sl(p), .04), lg(p), cap(p), anch(p), col])
    elif name == 'soldier':
        aim.update(upperarm_r=(-.30, -.42, -.85), lowerarm_r=(.20, -.75, .62), hand_r=(.3, -.5, .8), upperarm_l=(.32, -.40, -.85), lowerarm_l=(-.35, -.80, .30), hand_l=(-.4, -.6, .6)); ex = {'curlr': 1.4, 'curll': 1.4, 'head': rot('x', .32)}
        j, co, M, nm = pose(d, aim, ex); g, cy, zw, zn, zs, zp = body(j, j['calf_l'][2] - .05, (.34, .30), 1.03, 0, .07, (.22, .165)); sl = sleeve(j, .086, .070, .062); lg = legs(j, .1, .08, .07, True); B = co[d['g_body']]; top = B[:, 2].max(); h = B[B[:, 2] > top - .1]; hc = D([h[:, 0].mean(), h[:, 1].mean() + .005, top - .065]); a, b = D([-.02, grip(j, 'r')[1] - .01, 0.02]), D([-.02, grip(j, 'r')[1] - .01, 2.35])
        def x(p):
            q = (p - hc) @ rot('x', .28); hm = np.maximum(ell(q, (0, 0, 0), (.112, .135, .112)), -q[:, 2] - .035); hm = np.minimum(hm, np.maximum(ell(q, (0, 0, -.02), (.125, .152, .05)), np.abs(q[:, 2] + .03) - .008)); w = p[:, 2]; fx = p[:, 0] - (.0 + .15 * ss(2.2, 1.0, w)) ; flag = np.maximum.reduce([np.abs(p[:, 1] - a[1] - .045 * np.sin(p[:, 0] * 26 + w * 5) * ss(-.02, .12, p[:, 0])) - .014, -p[:, 0] - .02, p[:, 0] - .34 + .16 * np.sin(w * 3), w - 2.22, 1.05 - w + p[:, 0] * .8]); cape = np.maximum.reduce([np.abs(g(p) - .05) - .012, cy + .03 - p[:, 1], j['calf_l'][2] - w, w - zs - .02])
            tip = np.maximum(ell(p, b + [0, 0, .06], (.045, .012, .09)), -9); return np.minimum.reduce([sm(g(p), sl(p), .04), lg(p), hm, rod(p, a, b, .020), flag * .7, tip, cape * .8, np.maximum(g(p) - .012, np.abs(w - zw) - .026)])
    elif name in ('kolkhoznitsa', 'rodina'):
        if name == 'kolkhoznitsa': aim.update(upperarm_r=(-.45, -.35, .80), lowerarm_r=(.20, -.25, .95), hand_r=(.2, -.2, 1), upperarm_l=(.40, -.35, -.80), lowerarm_l=(-.35, -.85, .25), hand_l=(-.7, -.5, .2)); ex = {'curll': 1.0, 'curlr': 1.0}
        else: aim.update(upperarm_r=(-.55, -.10, .82), lowerarm_r=(-.38, -.10, .92), hand_r=(-.38, -.1, .92), upperarm_l=(.90, .10, .20), lowerarm_l=(.95, -.05, .12), hand_l=(1, 0, .1), thigh_r=(-.12, -.32, -.93), thigh_l=(.12, .25, -.95)); ex = {'curlr': 1.4}
        j, co, M, nm = pose(d, aim, ex); mv = name == 'rodina'; g, cy, zw, zn, zs, zp = body(j, .10 if mv else j['calf_l'][2] - .16, (.36, .42) if mv else (.30, .26), .95, 0, .10, (.165, .13)); sl = sleeve(j, .062, .050, .044); lg = legs(j, .09, .06, .045); B = co[d['g_body']]; top = B[:, 2].max(); h = B[B[:, 2] > top - .1]; hc = D([h[:, 0].mean(), h[:, 1].mean(), top - .075]); G = grip(j, 'r')
        def x(p):
            w = p[:, 2]; bust = np.minimum(ell(p, (.075, cy - .125, zs - .10), (.075, .07, .075)), ell(p, (-.075, cy - .125, zs - .10), (.075, .07, .075))); parts = [sm(sm(g(p), bust, .04), sl(p), .03), lg(p)]
            if mv:
                dr = D([-.38, -.1, .92]); dr = dr / L(dr); q = (p - G); t = q @ dr; s = q - t[:, None] * dr; ax = np.cross(dr, [0, 1, 0]); ax /= L(ax); u = np.abs(s @ ax); v = L(s - (s @ ax)[:, None] * ax, axis=1); bl = np.maximum.reduce([u - np.interp(t, [.1, 1.25, 1.42], [.045, .036, .0]), v - .010, .08 - t, t - 1.42]); parts += [bl, np.maximum.reduce([u - .13, v - .018, np.abs(t - .10) - .018]), rod(p, G - dr * .1, G + dr * .1, .018)]
                sc = np.maximum.reduce([np.abs(p[:, 1] - cy - .16 - .35 * np.clip(p[:, 0] + .15, 0, 1) - .05 * np.sin(p[:, 0] * 14 + w * 6)) - .014, -p[:, 0] - .12, p[:, 0] - .85, np.abs(w - zs - .02 + .10 * p[:, 0]) - .17]); parts.append(sc * .7); parts.append(sm(ell(p, hc + [0, .03, .0], (.092, .115, .105)), ell(p, hc + [.08, .16, -.05], (.08, .13, .07)), .05) + .006 * np.sin(p[:, 2] * 90))
            else:
                k = ell(p, hc + [0, .018, .010], (.094, .112, .108)); k = np.maximum(k, -(p[:, 1] - hc[1] + .075)); parts += [k, ell(p, hc + [0, .13, -.06], (.045, .05, .04)), np.maximum(np.maximum(g(p) - .012, p[:, 1] - cy + .02), np.maximum(np.abs(p[:, 0]) - .16, w - zw))]
                c = D([.30, cy - .30, zs - .20]); ax = D([-.25, .10, .95]); ax /= L(ax); q = p - c; t = q @ ax; r = L(q - t[:, None] * ax, axis=1); a = np.arctan2(q[:, 0], q[:, 1]); rad = np.interp(t, [-.42, 0, .30, .46], [.10, .045, .10, .13]); parts.append(np.maximum(r - rad * (1 + .10 * np.sin(a * 11)) - .012 * np.sin(t * 110) * (t > .22), np.abs(t) - .46))
                R = L((p - G) @ np.eye(3)[:, [0, 2]] - D([.10, .13]), axis=1); ang = np.arctan2((p - G)[:, 2] - .13, (p - G)[:, 0] - .10); parts += [np.maximum(np.maximum(np.abs(R - .15) - np.interp(ang, [-2.6, 1.6], [.014, .004]), np.abs(p[:, 1] - G[1]) - .007), np.where((ang > 2.0) | (ang < -2.7), .05, -1)), rod(p, G + [0, 0, -.10], G + [0, 0, .06], .018)]
            return np.minimum.reduce(parts)
    dm = np.array(d['dom']); zcut = j['neck_01'][2] - .02; hm = np.isin(dm, ['head', 'neck_01', 'spine_03']) & (co[:, 2] > zcut); hd = np.array([str(n).startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) for n in dm])
    bb = co[d['g_body']]; lo = [min(-.75, bb[:, 0].min() - .15), min(-.8, bb[:, 1].min() - .2), -.02]; hi = [max(.75, bb[:, 0].max() + .25), .75, max(bb[:, 2].max() + .15, 2.55 if name != 'rodina' else 3.6)]
    if name == 'rodina': lo[0] = -1.3; hi[0] = 1.2
    M0 = polyz(x, lo, hi, res, faces); P = [M0, flesh(d, co, hm), flesh(d, co, hd)] + hr; import fast_simplification as fs
    V = []; TT = []; NN = []; A = []; o = 0
    for i, (v, t, n, ao) in enumerate(P):
        if i in (1, 2):
            v2, t2 = fs.simplify(v.astype(np.float32), t.astype(np.int32), .55 if i == 1 else .72); from scipy.spatial import cKDTree; k = cKDTree(v).query(v2)[1]; v, t, n = v2, t2, n[k]; ao = np.clip(1 - .5 * np.clip(1 - x(v + n * .03) / .03, 0, 1), .3, 1)
        V.append(v); TT.append(t + o); NN.append(n); A.append(ao); o += len(v)
    V, TT, NN, A = map(np.concatenate, (V, TT, NN, A)); vi, tt, uv = boxuv(V, TT, NN, 1.5); np.savez_compressed(f'{W}/statue_{name}.npz', v=V[vi], t=tt, n=NN[vi], uv=uv, ao=A[vi]); print(name, len(vi), len(tt), V.min(0).round(2), V.max(0).round(2))
build(sys.argv[2])
