"""Schritt 11: Figuren und Denkmal fuer 0.9.1 (Originalarbeit auf CC0-Basisnetzen von MakeHuman/MPFB).
python3 11_polar_models.py <workdir> ghost|man|woman|worker|miner_npc|misha|lenin"""
import sys, os, importlib.util, numpy as np
def imp(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(os.path.dirname(os.path.abspath(__file__)), f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
T = imp('tailor', '02_tailor.py'); W = sys.argv[1]
L, ss, sm, cone, ell, box, loft, polyz, noise, rot, Out = (getattr(T, n) for n in 'L ss sm cone ell box loft polyz noise rot Out'.split())
A = np.array
def smoothmesh(co, faces, mask, n, k=.5):
    import scipy.sparse as sp
    f = A(faces).astype(int); i = np.concatenate([f[:, a] for a in range(4)]); j = np.concatenate([f[:, (a + 1) % 4] for a in range(4)]); G = sp.coo_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), (len(co),) * 2).tocsr(); G.data[:] = 1; D = A(G.sum(1)).reshape(-1, 1) + 1e-9; c = co.copy()
    for _ in range(n): c = c + (G @ c / D - c) * (k * mask[:, None])
    return c
def stretch_arms(d, su, sl, sh):
    """Arme entlang ihrer Achsen verlaengern; Gewichte sorgen fuer weiche Uebergaenge, Gelenke wandern mit."""
    nm = list(d['bones']); H, Tl = d['H'].copy(), d['T'].copy(); w = d['W'] / (d['W'].sum(1)[:, None] + 1e-9); co = d['co']; D = np.zeros_like(co); I = nm.index
    for s in 'lr':
        a, b, c = H[I('upperarm_' + s)], H[I('lowerarm_' + s)], H[I('hand_' + s)]; u, v = (b - a) / L(b - a), (c - b) / L(c - b); e1 = u * L(b - a) * (su - 1); e2 = v * L(c - b) * (sl - 1)
        fu = lambda p: np.outer(np.clip((p - a) @ u, 0, None) * (su - 1), u); fl = lambda p: e1 + np.outer((p - b) @ v * (sl - 1), v); fh = lambda p: e1 + e2 + (p - c) * (sh - 1)
        hand = [i for i, n in enumerate(nm) if n.endswith('_' + s) and n.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')]
        D += w[:, [I('upperarm_' + s)]] * fu(co) + w[:, [I('lowerarm_' + s)]] * fl(co) + w[:, hand].sum(1)[:, None] * fh(co)
        for i in hand: d['T'][i] = Tl[i] + fh(Tl[i][None])[0]; d['H'][i] = H[i] + fh(H[i][None])[0]
        k = I('lowerarm_' + s); d['H'][k] = b + e1; d['T'][k] = c + e1 + e2; d['T'][I('upperarm_' + s)] = b + e1
    d['co'] = co + D; d['j'] = {b: d['H'][i] for i, b in enumerate(nm)}
def warp(d, f):
    for k in ('co', 'H', 'T'): d[k] = f(d[k])
    d['j'] = {b: d['H'][i] for i, b in enumerate(d['bones'])}

# ---------------------------------------------------------------- GEIST: Frau im Kopftuch, viel zu gross, viel zu schmal
def ghost():
    d = T.loadc('female', 2.14); zn0 = d['j']['neck_01'][2]; zh0 = d['j']['head'][2]
    def thin(p):
        q = p.copy(); hd = ss(zh0 - .03, zh0 + .08, p[:, 2]); k = .80 + .02 * hd; q[:, 0] *= k; q[:, 1] = (q[:, 1] - .02) * (.86 - .02 * hd) + .02; q[:, 2] += .055 * ss(zn0 - .02, zh0 + .02, p[:, 2]) + np.clip(p[:, 2] - zh0, 0, None) * .10; return q
    for m in ('m_scream', 'm_grin', 'm_blink'): d[m][:, 0] *= .82
    warp(d, thin); stretch_arms(d, 1.16, 1.24, 1.20)
    hd = np.isin(d['dom'], ['head']); base = d['co'].copy()
    # Verwaschenes Gesicht: Zuege glaetten, Augenhoehlen eindruecken, Wangen einziehen
    d['co'] = smoothmesh(d['co'], d['faces'], hd.astype(float), 9, .55)
    for m in ('m_scream', 'm_grin', 'm_blink'): d[m] = smoothmesh(d[m], d['faces'], hd.astype(float), 7, .5) * (1.75 if m == 'm_scream' else 1)
    eyes = {}
    for s in 'lr':
        P = base[d[f'g_helper_{s}_eye']]; c = (P.min(0) + P.max(0)) / 2; eyes[s] = c; r = L(d['co'] - c - [0, -.012, 0], axis=1); d['co'][hd] += (np.exp(-(r / .024) ** 2)[:, None] * [0, .017, 0])[hd]; ck = c + [np.sign(c[0]) * .012, .012, -.052]; r = L(d['co'] - ck, axis=1); d['co'][hd] += (np.exp(-(r / .026) ** 2)[:, None] * [-np.sign(c[0]) * .008, .008, 0])[hd]
    o = Out(d); j = d['j']; N = o.names; zn, zs, zp, zk = j['neck_01'][2], j['upperarm_l'][2], j['pelvis'][2], j['calf_l'][2]; cy = j['spine_03'][1]; xs = j['upperarm_l'][0]; hem = .10; zw = zp + .20; top = d['co'][d['g_body']][:, 2].max(); hc = A([0, j['head'][1] + .010, top - .105])
    rag = lambda p, a: ss(zw, hem, p[:, 2]) * (.075 * np.sin(a * 6 + 1.1 * np.sin(p[:, 2] * 3.1)) + .035 * np.sin(a * 13 + p[:, 2] * 4)) + .006 * np.sin(p[:, 2] * 38 + a * 4)
    prof = [(hem, .255, .235, cy + .03), (zk, .225, .200, cy + .015), (zp - .1, .178, .148, cy), (zw, .142, .112, cy), (zw + .2, .160, .118, cy), (zs - .08, .172, .118, cy), (zs + .02, .148, .100, cy + .01), (zn + .03, .070, .068, cy + .01)]
    def torso(p):
        t = loft(p, prof, mod=rag)
        for s in (1, -1): t = sm(t, cone(p, (s * .05, cy + .01, zn - .05), (s * (xs + .006), cy + .01, zs + .004), .062, .056), .05)
        a = np.arctan2(p[:, 0], -(p[:, 1] - cy)); tear = hem + .10 + .13 * np.abs(np.sin(a * 3.5 + .7)) * np.abs(np.sin(a * 8.3)) + .05 * np.sin(a * 19); return np.maximum(t, tear - p[:, 2])
    def sleeves(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            a, b, c = j['upperarm_' + s], j['lowerarm_' + s], j['hand_' + s]; w = b + (c - b) * .70; ax = (c - b) / L(c - b); u = (p - w) @ ax; ang = np.arctan2(p[:, 1] - w[1], p[:, 0] - w[0]); r = np.minimum(r, np.maximum(sm(cone(p, a, b, .058, .046), cone(p, b, w, .046, .055), .03) + .003 * np.sin(((p - b) @ ax) * 70), u - .02 * np.sin(ang * 5)))
        return r
    f = lambda p: sm(torso(p), sleeves(p), .035) + .002 * noise(p, 40); CL = A([.040, .043, .050])
    o.add('coat', 'cloth', polyz(f, (-.95, -.42, 0), (.95, .45, zn + .08), .0115, 9000), lambda v, n: CL * (1 + .35 * noise(v, 9) + .2 * noise(v, 30))[:, None] * (.45 + .55 * ss(.0, .9, v[:, 2]))[:, None], 3, T.skirt_rule(N, zp, hem, .5), smooth=4)
    # Kopftuch: tief in die Stirn, faellt ueber Schultern und Ruecken, Knoten unter dem Kinn
    def shawl(p):
        q = p - hc; dome = ell(q, (0, .012, .006), (.092, .118, .128)); jaw = ell(q, (0, .002, -.075), (.082, .100, .105)); t = sm(dome, jaw, .04)
        dr = sm(t, cone(p, (0, cy + .025, zn + .06), (0, cy + .045, zs + .015), .085, .150), .06); tri = np.maximum(ell(p, (0, cy + .085, zs - .10), (.20 - 0, .075, .24)), -(p[:, 1] - cy) + .02); dr = sm(dr, tri, .04)
        a = np.arctan2(p[:, 0], p[:, 1] - cy); dr = dr + .0055 * np.sin(a * 9 + p[:, 2] * 13) * ss(top - .16, zn, p[:, 2])
        shell = np.maximum(dr, -(dr + .012)); face = ell(q, (0, -.105, -.030), (.0595, .10, .094)); shell = np.maximum(shell, -face); shell = np.maximum(shell, zs - .38 - p[:, 2] + .5 * np.abs(p[:, 0])); kn = sm(ell(p, (0, cy - .072, zn + .020), (.022, .020, .020)), sm(cone(p, (0, cy - .074, zn + .02), (.045, cy - .098, zn - .115), .010, .017), cone(p, (0, cy - .074, zn + .02), (-.030, cy - .104, zn - .150), .010, .015), .01), .012); return np.minimum(shell, kn) + .0015 * noise(p, 70)
    o.add('hat', 'cloth', polyz(shawl, (-.30, -.24, zs - .42), (.30, .30, top + .05), .0062, 8000), lambda v, n: A([.095, .092, .094]) * (1 + .4 * noise(v, 16))[:, None], 4, bone=None, rule=lambda v, w: np.eye(len(N))[N.index('head')][None] * ss(zn + .02, zn + .10, v[:, 2])[:, None] + (w * A([n_.startswith(('spine', 'clav', 'neck')) for n_ in N])) / ((w * A([n_.startswith(('spine', 'clav', 'neck')) for n_ in N])).sum(1)[:, None] + 1e-9) * (1 - ss(zn + .02, zn + .10, v[:, 2]))[:, None])
    o.flesh('head', 'skin', T.headmask(d, zn - .04) & (L(d['co'] - hc - [0, -.03, -.05], axis=1) < .225)); o.flesh('hands', 'skin', T.handmask(d), morph=False)
    for s, c in eyes.items():
        V, F = [], []; nu, nv = 14, 10
        for i in range(nv + 1):
            for k in range(nu): t, b = np.pi * i / nv, 2 * np.pi * k / nu; V.append([np.sin(t) * np.cos(b), -np.cos(t), np.sin(t) * np.sin(b)])
        for i in range(nv):
            for k in range(nu): a, b = i * nu + k, i * nu + (k + 1) % nu; F += [(a, b, a + nu), (b, b + nu, a + nu)]
        V = A(V); F = A(F); P = V * .0125 + c + [0, .004, 0]; m = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); fl = np.einsum('ij,ij->i', m, V[F].mean(1)) < 0; F[fl] = F[fl][:, ::-1]; w = np.zeros((len(V), len(N))); w[:, N.index('head')] = 1
        o.parts['eye_' + s] = dict(mat='eye', v=P, t=F, n=V, uv=np.zeros((len(V), 2)), c=np.tile([.75, .8, .82], (len(V), 1)), w=w)
    mc = d['co'][d['g_helper_tongue']]; mo = (mc.min(0) + mc.max(0)) / 2 + [0, .004, .004]; o.add('tongue', 'teeth', polyz(lambda p: ell(p, mo, (.030, .030, .034)), mo - .05, mo + .05, .007, 260), (0, 0, 0), bone='head')
    o.save('ghost')

# ---------------------------------------------------------------- BEWOHNER: vier Typen, wenige Dreiecke
def civ(kind):
    fem = kind == 'woman'; d = T.loadc('female' if fem else 'citizen', 1.60 if fem else 1.75); o = Out(d); j = d['j']; N = o.names; zn, zs, zp, zk = j['neck_01'][2], j['upperarm_l'][2], j['pelvis'][2], j['calf_l'][2]; cy = j['spine_03'][1]; xs = j['upperarm_l'][0]; zw = zp + .13
    longc = kind in ('man', 'woman'); hem = {'man': zk + .02, 'woman': zk - .14, 'worker': zp - .14, 'miner_npc': zp - .17, 'misha': zp - .16}[kind]; g = 1.10 if fem else 1.0; quilt = kind in ('worker', 'misha')
    mod = (lambda p, a: -.030 * np.abs(np.sin(a * 10)) ** 6) if quilt else (lambda p, a: ss(zw, hem, p[:, 2]) * (.045 * np.sin(a * 7 + .7 * np.sin(p[:, 2] * 6)) + .02 * np.sin(a * 15)) + .009 * np.sin(p[:, 2] * 30 + a * 3))
    pr = [(hem, (.29 if longc else .235) * g, (.245 if longc else .185) * g, cy), (max(zp, hem + .05), .240 * g, .190 * g, cy), (zw, .214 * g, .168 * g, cy), (zw + .16, .234 * g, .176 * g, cy), (zs - .09, .234, .160, cy), (zs + .02, .192, .126, cy + .01), (zn + .02, .092, .090, cy + .015)]
    def torso(p):
        t = loft(p, pr, mod=mod)
        for s in (1, -1): t = sm(t, cone(p, (s * .065, cy + .02, zn - .035), (s * (xs + .005), cy + .01, zs + .004), .080, .076), .055)
        fr = p[:, 1] < cy; t = t - np.where(fr, .008 * ss(-.03, -.022, p[:, 0]) * ss(zs + .02, zs - .06, p[:, 2]), 0)
        for s in (1, -1): t = t - np.where(fr, .008 * ss(.075, .069, np.abs(p[:, 0] - s * .125)) * ss(.03, .024, np.abs(p[:, 2] - (zp + .04))), 0)
        return t
    def sleeves(p):
        r = np.full(len(p), 9.)
        for s in 'lr': a, b, c = T.armframe(j, s); ax = (c - b) / L(c - b); h = (p - b) @ ax; q = sm(cone(p, a, b, .082, .068), cone(p, b, c, .068, .058), .03) + .004 * np.sin(h * 80) * np.exp(-(h / .08) ** 2); r = np.minimum(r, np.maximum(q, (p - c) @ ax - .012))
        return r
    def collar(p): q = p - A([0, cy + .010, zn + .018]); q = q @ rot('x', -.24); rr = np.hypot(q[:, 0], q[:, 1]); return np.maximum(np.maximum(np.abs(rr - .094 - .3 * np.clip(.02 - q[:, 2], 0, .1)) - .011, np.abs(q[:, 2]) - .040), np.where(p[:, 1] < cy, .018 - np.abs(p[:, 0]), -1)) - .003
    f = lambda p: np.minimum(sm(torso(p), sleeves(p), .04) + .0018 * noise(p, 50), collar(p)); CL = A(dict(man=(.150, .145, .140), woman=(.165, .140, .130), worker=(.115, .120, .105), miner_npc=(.110, .112, .118), misha=(.050, .078, .165))[kind]); fur = kind in ('man', 'woman')
    def ccol(v, n): k = collar(v) < .006; c = CL * (1 + .18 * noise(v, 20))[:, None]; return np.where(k[:, None] & fur, A([.10, .080, .064]) * (1 + .5 * noise(v, 120))[:, None], c)
    o.add('coat', 'cloth', polyz(f, (-.62, -.42, hem - .03), (.62, .40, zn + .10), .0115, 3600 if longc else 3000), ccol, 3, T.skirt_rule(N, zp, hem - (0 if longc else .2), .72 if longc else .5), smooth=3)
    def trou(p):
        r = np.maximum(ell(p, (0, cy, zp - .01), (.18, .15, .15)), p[:, 2] - zp - .1)
        for s in 'lr': t, k, q = j['thigh_' + s], j['calf_' + s], j['foot_' + s]; r = sm(r, sm(cone(p, t, k, .100, .080), cone(p, k, k + (q - k) * .55, .080, .070), .04), .03)
        return r
    o.add('trousers', 'cloth', polyz(trou, (-.4, -.27, zk - .28), (.4, .27, zp + .12), .015, 900), A([.100, .098, .106]), 3, only=('thigh', 'calf', 'pelvis'), smooth=2)
    felt = kind in ('man', 'woman')
    def boots(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            k, q, b = j['calf_' + s], j['foot_' + s], j['ball_' + s]; a = k + (q - k) * .25; toe = b + (b - q) * A([1, 1, 0]) * .45; e = .012 if felt else 0
            sh = np.maximum(sm(cone(p, a, k + (q - k) * .6, .072 + e, .063 + e), cone(p, k + (q - k) * .6, [q[0], q[1], .09], .063 + e, .053 + e), .03), (p - a) @ ((k - q) / L(k - q))); ft = np.maximum(sm(cone(p, [q[0], q[1] + .035, .045], [b[0], b[1], .045], .048 + e, .050 + e), cone(p, [b[0], b[1], .045], [toe[0], toe[1], .040], .050 + e, .040 + e), .02), -p[:, 2]); r = np.minimum(r, sm(sh, ft, .045))
        return r
    o.add('valenki', 'cloth' if felt else 'leather', polyz(boots, (-.38, -.42, -.01), (.38, .22, zk + .02), .0095, 1500), (lambda v, n: np.where((v[:, 2] < .026)[:, None], [.04, .038, .038], A([.17, .160, .150]))) if felt else (.035, .033, .032), 4, only=('calf', 'foot', 'ball'))
    o.flesh('head', 'skin', T.headmask(d, zn - .065), morph=False); o.flesh('gloves', 'cloth', T.handmask(d), .004, False, (.075, .066, .060) if kind != 'woman' else (.16, .045, .04), 7.0); o.eyes((.22, .27, .30), (.80, .77, .73))
    HV = d['co'][d['g_body']]; top = HV[:, 2].max(); hv = HV[HV[:, 2] > top - .13]; ha = np.abs(hv[:, 0]).max(); hb = (hv[:, 1].max() - hv[:, 1].min()) / 2; hy = (hv[:, 1].max() + hv[:, 1].min()) / 2; C = A([0, hy, top - .056]); fr = lambda p: .0050 * noise(p, 130) + .003 * noise(p, 260, 14)
    ek = lambda q, e=.012: np.sqrt((q[:, 0] / (ha + e)) ** 2 + (q[:, 1] / (hb + e)) ** 2)
    if kind == 'misha':
        # Gestrickte Muetze mit Umschlag
        def hat(p):
            q = (p - C) @ rot('x', .12); a = np.arctan2(q[:, 0], q[:, 1]); dome = np.maximum(ell(q, (0, .006, .004), (ha + .013, hb + .013, .094)), -q[:, 2] - .030); cuff = np.maximum(np.abs(ek(q) - 1.01) * ha - .010, np.abs(q[:, 2] + .004) - .026); return np.minimum(dome, cuff) + .0016 * np.sin(a * 58)
        col = lambda v, n: np.where((np.abs(((v - C) @ rot('x', .12))[:, 2] + .004) < .028)[:, None], [.060, .066, .080], [.040, .046, .060]) * (1 + .2 * noise(v, 90))[:, None]
    elif kind == 'man':
        def hat(p):
            q = (p - C) @ rot('x', .10); k = ek(q); dome = np.maximum(ell(q, (0, .004, -.005), (ha + .012, hb + .012, .086)), -q[:, 2] - .035); fl = np.maximum(np.abs(k - 1.02) * ha - .012, np.abs(q[:, 2] - .016) - np.where(q[:, 1] < -.03, .036, .050)); return np.minimum(dome, fl - .006 + fr(p))
        col = lambda v, n: np.where((ek((v - C) @ rot('x', .10)) > 1.0)[:, None] & (((v - C) @ rot('x', .10))[:, 2] < .068)[:, None], A([.090, .078, .070]) * (1 + .5 * noise(v, 150))[:, None], [.075, .078, .085])
    elif kind == 'woman':
        def hat(p):
            q = p - hc; t = sm(ell(q, (0, .010, .012), (.094, .118, .118)), ell(q, (0, .008, -.070), (.088, .104, .098)), .04); t = sm(t, cone(p, (0, cy + .02, zn + .05), (0, cy + .035, zn - .02), .090, .125), .05) + .004 * np.sin(np.arctan2(p[:, 0], p[:, 1] - cy) * 9 + p[:, 2] * 16); sh = np.maximum(np.maximum(t, -(t + .012)), -ell(q, (0, -.115, -.026), (.066, .10, .088))); return np.minimum(sh, sm(ell(p, (0, cy - .088, zn + .014), (.024, .02, .02)), cone(p, (0, cy - .09, zn + .01), (.05, cy - .135, zn - .10), .010, .018), .012))
        hc = A([0, j['head'][1] + .012, top - .098]); pat = lambda v: (np.abs(np.sin(v[:, 0] * 62 + v[:, 2] * 40)) * np.abs(np.sin(v[:, 2] * 58 - v[:, 0] * 30)) > .62)[:, None]; col = lambda v, n: np.where(pat(v), [.32, .24, .17], [.24, .060, .055]) * (1 + .15 * noise(v, 30))[:, None]
    elif kind == 'worker':
        def hat(p):
            q = (p - C) @ rot('x', .16); k = ek(q, .010); up = np.clip((q[:, 2] + .01) / .05, 0, 1); cr = np.maximum((np.sqrt((q[:, 0] / (ha + .012 + .022 * up)) ** 2 + ((q[:, 1] + .010) / (hb + .014 + .026 * up)) ** 2) - 1) * ha, np.maximum(-.014 - q[:, 2], q[:, 2] - .064 + .25 * np.clip(q[:, 1] + .10, 0, 1) * .0 + .03 * k ** 2)); y = q[:, 1] + hb - .02; vi = np.maximum(np.maximum((np.sqrt((q[:, 0] / (ha * .92)) ** 2 + (np.minimum(y, 0) / .070) ** 2) - 1) * .06, y - .02), np.abs(q[:, 2] + .012 - .42 * y) - .004); return np.minimum(cr, vi) + .0012 * noise(p, 90)
        col = lambda v, n: A([.085, .080, .075]) * (1 + .2 * noise(v, 60))[:, None]
    else:
        def hat(p):
            q = (p - C) @ rot('x', .06); dm = np.maximum(ell(q, (0, .004, -.002), (ha + .020, hb + .024, .100)), -q[:, 2] - .012); br = np.maximum(np.abs(q[:, 2] + .010 + .10 * np.clip(-q[:, 1] - .06, 0, 1)) - .005, (np.sqrt((q[:, 0] / (ha + .040)) ** 2 + ((q[:, 1] + .008) / (hb + .058)) ** 2) - 1) * .12); rib = np.maximum(np.maximum(np.abs(q[:, 0]) - .009, ell(q, (0, .004, -.002), (ha + .027, hb + .031, .107))), -q[:, 2]); la = cone(q, A([0, -hb - .010, .040]), A([0, -hb - .062, .038]), .027, .032); st = np.maximum(np.abs(q[:, 2] - .022) - .007, (np.sqrt((q[:, 0] / (ha + .024)) ** 2 + (q[:, 1] / (hb + .028)) ** 2) - 1) * .1); return np.minimum.reduce([dm, br, rib, la, st])
        col = lambda v, n: np.where((((v - C) @ rot('x', .06))[:, 1] < -hb - .055)[:, None], [.75, .72, .60], np.where((np.abs(((v - C) @ rot('x', .06))[:, 2] - .022) < .009)[:, None], [.05, .045, .04], [.30, .205, .070]))
    o.add('hat', 'cloth', polyz(hat, C - [.19, .22, .26 if fem else .19], C + .19, .0062, 2600), col, 5, bone='head')
    if kind == 'man' or kind == 'worker':
        o.add('scarf', 'cloth', polyz(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 1] - cy - .004) - .082, (p[:, 2] - zn - .036 + .24 * (p[:, 1] - cy)) / 1.3) - .024 + .003 * np.sin(np.arctan2(p[:, 0], p[:, 1] - cy) * 20), (-.15, -.2, zn - .06), (.15, .15, zn + .12), .009, 700), A([.13, .125, .13]) if kind == 'man' else A([.20, .075, .055]), 5, bone='neck_01')
    if kind == 'misha':
        # Weinroter Schal: zweimal um den Hals, ein Ende faellt vorn ueber die Jacke. Aus der Ferne sein Erkennungszeichen
        def scarf(p):
            a = np.arctan2(p[:, 0], p[:, 1] - cy); rr = np.hypot(p[:, 0], p[:, 1] - cy - .004); t = 9 + 0 * a
            for dz, rad, w in ((-.004, .098, .030), (.040, .088, .028)): t = np.minimum(t, np.hypot(rr - rad, (p[:, 2] - zn - dz - .24 * (cy - p[:, 1]) * -.6) / 1.25) - w)
            e = A([.052, cy - .172, zn - .05]); q = (p - e) @ rot('x', .10); end = np.maximum(np.maximum(np.abs(q[:, 0] + .10 * q[:, 2] * .3) - .052, np.abs(q[:, 1] + .02 * np.sin(q[:, 2] * 9)) - .013), np.maximum(q[:, 2] - .06, -q[:, 2] - .34))
            kn = ell(p, (.045, cy - .128, zn - .012), (.052, .034, .046)); return np.minimum(sm(t, kn, .02), end) + .0026 * np.sin(a * 26 + p[:, 2] * 40)
        fringe = lambda v: (v[:, 2] < zn - .345)[:, None]
        o.add('scarf', 'cloth', polyz(scarf, (-.18, -.26, zn - .46), (.18, .16, zn + .12), .0085, 2000), lambda v, n: np.where(fringe(v), A([.30, .05, .06]), A([.36, .035, .055])) * (1 + .25 * np.sin(v[:, 2] * 210) * .5 + .2 * noise(v, 60))[:, None], 5, only=('neck', 'spine'))
    if fem: # Einkaufstasche am Griff der linken Hand
        h = j['middle_01_l'] + (j['middle_01_l'] - j['hand_l']) * .35; bc = h + [0, 0, -.30]
        o.add('bag', 'leather', polyz(lambda p: np.minimum(box(p, bc, (.055, .16, .125), .02) + .006 * np.sin(p[:, 1] * 38), np.maximum(np.hypot(np.hypot(p[:, 1] - bc[1], (p[:, 2] - bc[2] - .10) * .62) - .085, p[:, 0] - bc[0]) - .0075, bc[2] + .10 - p[:, 2])), bc - [.1, .22, .16], bc + [.1, .22, .36], .009, 700), (.085, .055, .038), 4, bone='lowerarm_l')
    if kind == 'miner_npc': o.add('belt', 'leather', polyz(lambda p: np.minimum(np.maximum(torso(p) - .012, np.abs(p[:, 2] - zw + .01) - .026), box(p, (-.17, cy - .13, zw - .03), (.045, .03, .06), .012)), (-.32, -.32, zw - .14), (.32, .32, zw + .06), .009, 900), (.05, .04, .032), 5, only=('spine', 'pelvis'))
    o.save(kind)

# ---------------------------------------------------------------- LENIN
def lenin():
    P = imp('statues_src', '04_statues.py') if False else None
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '04_statues.py')).read(); ns = {'__file__': os.path.abspath(__file__), '__name__': 'x'}; exec(src[:src.index('def build(name):')], ns); pose, fleshf, sleeve = ns['pose'], ns['flesh'], ns['sleeve']
    d = T.loadc('citizen', 1.82); nm = list(d['bones']); H = d['H']; I = nm.index
    def ik(s, tgt, pole):
        a = H[I('upperarm_' + s)]; l1, l2 = L(H[I('lowerarm_' + s)] - a), L(H[I('hand_' + s)] - H[I('lowerarm_' + s)]); v = tgt - a; D = min(L(v), l1 + l2 - .004); v = v / L(v); x = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = np.sqrt(max(0, l1 * l1 - x * x)); q = A(pole, float); q = q - v * (q @ v); q /= L(q); e = v * x + q * h; return e / L(e), (v * D - e) / L(v * D - e)
    zn, zs = H[I('neck_01')][2], H[I('upperarm_l')][2]; cy = H[I('spine_03')][1]
    lu, ll = ik('l', A([.215, cy - .195, zs - .165]), (.8, .5, -.6)); ax = H[I('middle_01_r')] - H[I('hand_r')]; ax = ax / L(ax); K = A([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); an = 1.15; Rh = np.eye(3) + np.sin(an) * K + (1 - np.cos(an)) * K @ K
    aim = dict(thigh_l=(.020, -.17, -1), calf_l=(.0, .10, -1), thigh_r=(-.045, .10, -1), calf_r=(-.03, .14, -1), upperarm_r=(-.50, -.80, -.12), lowerarm_r=(-.36, -.92, .10), hand_r=(-.28, -.95, .14), upperarm_l=lu, lowerarm_l=ll, hand_l=(-.84, -.16, .42)); ex = {'curll': 1.35, 'hand_r': Rh, 'curlr': .16, 'head': rot('z', -.24) @ rot('x', -.05), 'neck_01': rot('z', -.08)}
    j, co, M, _ = pose(d, aim, ex); zp = j['pelvis'][2]; zw = zp + .15; xs = .185; body = co[d['g_body']]; top = body[:, 2].max(); zk = j['calf_l'][2]; hem = zk - .02
    wind = lambda p: p - ss(zw, hem, p[:, 2])[:, None] ** 1.6 * A([.055, .105, 0])
    fold = lambda p, a: ss(zw + .05, hem, p[:, 2]) * (.055 * np.sin(a * 6 + 1.4 * np.sin(p[:, 2] * 3.3 + 1)) + .026 * np.sin(a * 13 + 2 * np.sin(p[:, 2] * 4.1))) + .006 * np.sin(p[:, 2] * 27 + a * 3)
    pr = [(hem, .345, .300, cy + .01), (zp - .10, .285, .232, cy), (zw, .240, .184, cy), (zw + .17, .256, .188, cy), (zs - .09, .254, .176, cy), (zs + .02, .205, .134, cy + .005), (zn + .03, .104, .098, cy + .012)]
    def outer(p):
        q = wind(p); t = loft(q, pr, mod=fold)
        for s in 'lr': a = j['upperarm_' + s]; t = sm(t, cone(p, (np.sign(a[0]) * .07, cy + .012, zn - .028), a, .088, .087), .05)
        return t
    gapw = lambda z: np.interp(z, [hem, zp - .1, zw, zw + .18, zs - .02, zn], [.185, .125, .072, .070, .062, .045])
    def coat(p):
        q = wind(p); o = outer(p); fr = q[:, 1] < cy + .01; op = np.abs(q[:, 0] - .012) - gapw(p[:, 2]); shell = np.maximum(o, -(o + .024)); shell = np.where(fr, np.maximum(shell, -op), shell)
        # Revers: breiter Umschlag mit Einschnitt, dazu Kragen, Taschenklappen und Knoepfe
        lw = .092 * ss(zw + .06, zw + .20, p[:, 2]) + .004; notch = np.abs(p[:, 2] - (zs - .055) - .35 * (op - .05)) - .006; lap = np.maximum.reduce([np.abs(o - .010) - .008, -op, op - lw, zw + .05 - p[:, 2], p[:, 2] - zn + .01]); lap = np.maximum(lap, -np.where(op > .035, notch, 9)); shell = np.where(fr, np.minimum(shell, lap), shell)
        for s in (1, -1): shell = np.minimum(shell, np.maximum(np.where(fr, np.abs(o - .006) - .008, 9), np.maximum(np.abs(np.abs(q[:, 0]) - .20) - .062, np.abs(p[:, 2] - zp - .01 + .12 * (np.abs(q[:, 0]) - .2)) - .030)))
        return shell
    sl = sleeve(j, .090, .074, .064)
    def cuffs(p):
        r = np.full(len(p), 9.)
        for s in 'lr': b, c = j['lowerarm_' + s], j['hand_' + s]; ax = (c - b) / L(c - b); u = (p - c) @ ax; r = np.minimum.reduce([r, np.maximum(cone(p, b, c, .078, .072), np.maximum(u - .004, -u - .085)), np.maximum(cone(p, b, c, .048, .046), np.maximum(u - .028, -u))])
        return r
    pi = [(zp - .16, .200, .150, cy), (zw, .178, .134, cy), (zw + .17, .198, .146, cy), (zs - .06, .200, .140, cy), (zs + .02, .170, .110, cy), (zn + .02, .076, .076, cy + .006)]
    def inner(p):
        t = loft(p, pi, mod=lambda p, a: .010 * np.sin(p[:, 2] * 34 + 2 * np.sin(a * 2)) * ss(zw + .2, zw - .1, p[:, 2])); fr = p[:, 1] < cy; v = np.abs(p[:, 0]) - .30 * np.clip(p[:, 2] - (zw + .20), 0, .3); vest = np.where(fr, .013 * ss(-.004, .004, v), 0) # Westenausschnitt
        edge = np.where(fr, .004 * ss(.003, -.001, np.abs(p[:, 0] + .006)) * (p[:, 2] < zw + .21), 0); return t + .013 - vest + edge
    def tie(p): w = np.interp(p[:, 2], [zw + .18, zs - .02, zs + .015], [.034, .019, .024]); return np.maximum.reduce([inner(p) - .012, np.abs(p[:, 0]) - w, zw + .18 - p[:, 2], p[:, 2] - zs - .035, p[:, 1] - cy])
    def shirt(p): q = p - A([0, cy + .006, zn + .012]); q = q @ rot('x', -.24); rr = np.hypot(q[:, 0], q[:, 1]); return np.maximum(np.maximum(np.abs(rr - .072 - .16 * np.clip(.018 - q[:, 2], 0, .1)) - .009, np.abs(q[:, 2]) - .030), np.where(q[:, 1] < 0, .55 * np.clip(.020 - q[:, 2], 0, .06) - np.abs(q[:, 0]) + .003, -1))
    def coll(p): q = p - A([0, cy + .012, zn - .004]); q = q @ rot('x', -.34); rr = np.hypot(q[:, 0], q[:, 1]); return np.maximum(np.maximum(np.abs(rr - .100 - .55 * np.clip(.022 - q[:, 2], 0, .1)) - .011, np.abs(q[:, 2]) - .042), -q[:, 1] - .030)
    def legs(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            t, k, f, b = (j[n + s] for n in ('thigh_', 'calf_', 'foot_', 'ball_')); gz = f[2]; q = sm(cone(p, t, k, .100, .076), cone(p, k, f + [0, 0, -.01], .076, .072), .04); h = (p - k) @ ((f - k) / L(f - k)); q = q + .005 * np.sin(h * 60) * np.exp(-(h / .10) ** 2) + .006 * np.sin(p[:, 2] * 75) * ss(.20, .10, p[:, 2]); fr = (p[:, 0] - (k[0] + (f[0] - k[0]) * np.clip(h / L(f - k), -1.2, 1))); q = q - .009 * np.exp(-(fr / .010) ** 2) * (p[:, 1] < k[1])
            z0 = b[2] - .045; toe = b + (b - f) * A([1, 1, 0]) * .52; ft = sm(cone(p, [f[0], f[1] + .030, z0 + .050], [b[0], b[1], z0 + .046], .044, .049), cone(p, [b[0], b[1], z0 + .042], [toe[0], toe[1], z0 + .036], .049, .034), .02); ft = np.maximum(ft, z0 + .014 - p[:, 2]); so = np.maximum(sm(cone(p, [f[0], f[1] + .035, z0], [b[0], b[1], z0], .046, .054), cone(p, [b[0], b[1], z0], [toe[0], toe[1], z0], .054, .040), .01), np.abs(p[:, 2] - z0 - .006) - .008); r = np.minimum(r, np.minimum(sm(q, ft, .012), so))
        return r
    sb = [A([.004 + .0, 0, z]) for z in np.linspace(zw + .17, zw - .08, 5)]; fy = lambda f, x, z: next((y for y in np.arange(-.45, .1, .002) if f(A([[x, y, z]]))[0] < 0), 0)
    BT = [A([b[0], fy(inner, b[0], b[2]) - .002, b[2]]) for b in sb] + [A([x, fy(coat, x, z) - .003, z]) for z in (zw + .02, zw - .14, zw - .30) for x in (.150, -.125)]
    btn = lambda p: np.minimum.reduce([ell(p, c, (.010 if i < 5 else .015, .007, .010 if i < 5 else .015)) for i, c in enumerate(BT)])
    small = lambda p: np.minimum.reduce([tie(p), shirt(p), btn(p)]); big = lambda p: np.minimum.reduce([sm(coat(p), sl(p), .022), cuffs(p), coll(p)]) + .0012 * noise(p, 45)
    lo = [body[:, 0].min() - .12, body[:, 1].min() - .12, min(-.03, j['ball_l'][2] - .07, j['ball_r'][2] - .07)]; hi = [body[:, 0].max() + .20, .62, zn + .10]
    PA = [polyz(big, lo, hi, .0095, 8800), polyz(lambda p: np.minimum(inner(p), legs(p)), [-.36, -.46, lo[2]], [.36, .40, zn + .05], .0105, 3200), polyz(small, [-.24, -.40, zw - .36], [.24, .05, zn + .07], .0052, 1900)]
    # --- Kopf: kahler Schaedel, hohe Stirn, breite Wangenknochen, Schnauz- und Kinnbart, Haarkranz
    hi_ = I('head'); Mh = M[hi_]; Mi = np.linalg.inv(Mh); c0 = d['co'].copy(); bd = c0[d['g_body']]; t0 = bd[:, 2].max(); hd = d['dom'] == 'head'; hs = c0[hd & (c0[:, 2] > t0 - .13)]; hc = A([0, (hs[:, 1].max() + hs[:, 1].min()) / 2, t0 - .10]); face = hs[:, 1].min()
    eyec = {s: (c0[d[f'g_helper_{s}_eye']].min(0) + c0[d[f'g_helper_{s}_eye']].max(0)) / 2 for s in 'lr'}; ze = eyec['l'][2]
    n0 = np.zeros_like(c0); fa = A(d['faces']).astype(int); mm = np.cross(c0[fa[:, 1]] - c0[fa[:, 0]], c0[fa[:, 2]] - c0[fa[:, 0]]); [np.add.at(n0, fa[:, k], mm) for k in range(4)]; n0 /= L(n0, axis=1)[:, None] + 1e-9
    mid = c0[hd & (np.abs(c0[:, 2] - ze - .045) < .012)]; fr_a = np.abs(mid[:, 0]).max(); fr_b = (mid[:, 1].max() - mid[:, 1].min()) / 2; hc = A([0, (mid[:, 1].max() + mid[:, 1].min()) / 2, hc[2]])
    def sculpt(p):
        q = p.copy(); dz = p[:, 2] - ze; a = np.arctan2(np.abs(p[:, 0]), -(p[:, 1] - hc[1])); k = np.sqrt((p[:, 0] / fr_a) ** 2 + ((p[:, 1] - hc[1]) / fr_b) ** 2)
        # Haarkranz: Schlaefen bis Nacken, dicht am Schaedel; die Ohren bleiben frei
        zt = np.interp(a, [1.2, 1.5, 2.2, np.pi], [.028, .052, .050, .034]); zb = np.interp(a, [1.2, 1.45, 1.9, 2.3, np.pi], [.004, -.012, .010, -.055, -.075]); m = ss(1.22, 1.42, a) * ss(zt + .008, zt - .006, dz) * ss(zb - .008, zb + .006, dz) * ss(1.16, 1.05, k); q += n0 * (m * (.0085 + .0022 * np.sin(p[:, 2] * 210 + a * 14)))[:, None]
        up = ss(.03, .13, dz); q[:, 0] *= 1.055 + .085 * ss(.0, .06, dz) - .02 * ss(-.05, -.10, dz); q[:, 2] += .004 * up; q[:, 1] -= .010 * ss(.022, .070, dz) * ss(hc[1], face, p[:, 1]) - .010 * ss(.02, .07, dz) * ss(hc[1], hc[1] + .09, p[:, 1])
        for s in 'lr':
            sg = np.sign(eyec[s][0]); c = eyec[s] + [sg * .014, .008, -.028]; g = np.exp(-(L((p - c) / [1.2, 1, .8], axis=1) / .022) ** 2)[:, None]; q += g * [sg * .0065, -.0045, 0]; b = eyec[s] + [sg * .006, -.012, .019]; q += np.exp(-(L((p - b) / [1.8, 1, .7], axis=1) / .011) ** 2)[:, None] * [0, -.0052, -.0016]
            lid = eyec[s] + [0, -.012, .008]; q += np.exp(-(L((p - lid) / [1.8, 1, .55], axis=1) / .009) ** 2)[:, None] * [0, -.0015, -.0022]
        return q
    jaw = c0[hd & (np.abs(c0[:, 0]) < .012) & (c0[:, 1] < face + .035)]; mouth = (c0[d['g_helper_tongue']].min(0) + c0[d['g_helper_tongue']].max(0)) / 2; ch = jaw[(jaw[:, 2] < mouth[2] - .022)]; chin = ch[ch[:, 1].argmin()] if len(ch) else mouth + [0, -.04, -.05]; lip = jaw[(np.abs(jaw[:, 2] - mouth[2] - .006) < .012)]; lipy = lip[:, 1].min() if len(lip) else face + .012; zl = mouth[2] + .016
    strand = lambda p, a, b=170: .0016 * np.sin(p[:, 0] * b + p[:, 2] * a + 2 * np.sin(p[:, 2] * 60)) + .0010 * noise(p, 190)
    beard = lambda p: sm(sm(ell(p, chin + [0, .008, -.010], (.027, .021, .026)), cone(p, chin + [0, .002, -.014], chin + [0, -.007, -.036], .018, .007), .012), ell(p, chin + [0, .013, .012], (.037, .015, .015)), .010) + strand(p, 12)
    def must(p): r = np.full(len(p), 9.); [None for _ in ()]; q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return np.maximum(sm(cone(q, [.004, lipy - .004, zl + .006], [.022, lipy + .003, zl + .000], .0066, .0066), cone(q, [.022, lipy + .003, zl + .000], [.033, lipy + .013, zl - .014], .0064, .0050), .006), .0012 - np.abs(p[:, 0])) + strand(p, 90, 60)
    HS = 1.07; hj = c0[hd][:, 2].min(); grow = lambda v: v + (v - A([0, hc[1], hj])) * (HS - 1) * ss(hj, hj + .06, v[:, 2])[:, None]; tf = lambda v: (np.c_[grow(v), np.ones(len(v))] @ Mh.T)[:, :3]; tn = lambda n: n @ Mh[:3, :3].T; HP = []
    for f, b0, b1, r, n in ((beard, chin - [.06, .06, .09], chin + [.06, .06, .05], .0028, 1000), (must, A([-.055, lipy - .03, zl - .03]), A([.055, lipy + .04, zl + .03]), .0022, 800)): v, t, nn, ao = polyz(f, b0, b1, r, n); HP.append((tf(v), t, tn(nn), ao))
    # Augaepfel mit gebohrter Pupille, damit der Blick auch aus der Naehe steht
    for s in 'lr':
        e = c0[d[f'g_helper_{s}_eye']]; c = eyec[s]; r = (e.max(0) - e.min(0))[2] / 2 * .95; dr = A([0, -1., .0]); f = lambda p, c=c, r=r: np.maximum(np.maximum(L(p - c, axis=1) - r, -(np.abs(L(np.cross(p - c, dr), axis=1) - r * .50) - r * .045) if False else -9.), -np.maximum(L(np.cross(p - c, dr), axis=1) - r * .24, (p - c) @ dr * -1 + r * .72)); v, t, nn, ao = polyz(f, c - r - .004, c + r + .004, .0016, 260); HP.append((tf(v), t, tn(nn), ao))
    co2 = d['co'].copy(); msk = np.isin(d['dom'], ['head', 'neck_01', 'spine_03']); co2[msk] = sculpt(co2)[msk]; co2[hd] = grow(co2[hd]); d2 = dict(d); w = d['W'] / (d['W'].sum(1)[:, None] + 1e-9); co2 = np.einsum('vb,bij,vj->vi', w, M, np.c_[co2, np.ones(len(co2))])[:, :3]
    dm = A(d['dom']); hm = msk & (co2[:, 2] > j['neck_01'][2] - .03); hh = A([str(n).startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) for n in dm]); import fast_simplification as fs; from scipy.spatial import cKDTree
    for m, k in ((hm, .46), (hh, .50)):
        v, t, n, ao = fleshf(d, co2, m); v2, t2 = fs.simplify(v.astype(np.float32), t.astype(np.int32), k) if k else (v, t); n = n[cKDTree(v).query(v2)[1]]; f = lambda p: np.minimum(big(p), 9); HP.append((v2, t2, n, np.clip(1 - .45 * np.clip(1 - f(v2 + n * .03) / .03, 0, 1), .35, 1)))
    # Augenhoehlen, Mundwinkel und Bartansatz dunkler: die Patina sammelt sich in Vertiefungen
    v, t, n, ao = HP[-2]; e = np.stack([tf(eyec[s][None])[0] for s in 'lr']); k = np.minimum(L(v - e[0], axis=1), L(v - e[1], axis=1)); HP[-2] = (v, t, n, ao * (1 - .45 * np.exp(-(k / .017) ** 2)))
    V, F, NN, AO, o = [], [], [], [], 0
    for v, t, n, ao in PA + HP: V.append(v); F.append(t + o); NN.append(n); AO.append(ao); o += len(v)
    V, F, NN, AO = map(np.concatenate, (V, F, NN, AO)); vi, tt, uv = T.boxuv(V, F, NN, 1.5); np.savez_compressed(f'{W}/statue_lenin.npz', v=V[vi], t=tt, n=NN[vi], uv=uv, ao=AO[vi]); print('lenin', len(vi), len(tt), V.min(0).round(2), V.max(0).round(2), [len(p[1]) for p in PA + HP])
if __name__ == '__main__':
    k = sys.argv[2]; {'ghost': ghost, 'lenin': lenin}.get(k, lambda: civ(k))()
