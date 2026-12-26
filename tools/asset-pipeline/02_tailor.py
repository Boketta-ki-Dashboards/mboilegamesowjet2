"""Schritt 2: Kleidung als Signed-Distance-Fields modellieren (Originalarbeit), per Marching Cubes
vernetzen, vereinfachen, Gewichte vom Koerper uebertragen, AO + Farben als Vertexfarben backen.
Aufruf: python3 02_tailor.py <workdir>"""
import sys, numpy as np, fast_simplification as fs
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
W = sys.argv[1]
rng = np.random.default_rng(1976)
L = np.linalg.norm
def sm(a, b, k):  # smooth union
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cone(p, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return L(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
def ell(p, c, r):
    r = np.asarray(r, float); q = (p - np.asarray(c, float)) / r; k = L(q, axis=1); return (k - 1) * r.min()
def box(p, c, h, r=0.0, R=None):
    q = p - np.asarray(c, float)
    if R is not None: q = q @ R
    q = np.abs(q) - np.asarray(h, float) + r
    return L(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rot(ax, a):
    c, s = np.cos(a), np.sin(a)
    return np.array({'x': [[1,0,0],[0,c,-s],[0,s,c]], 'y': [[c,0,s],[0,1,0],[-s,0,c]], 'z': [[c,-s,0],[s,c,0],[0,0,1]]}[ax], float)
PH = rng.uniform(0, 6.28, (24, 3)); FR = rng.normal(0, 1, (24, 3))
def noise(p, f, n=10):
    v = np.zeros(len(p))
    for i in range(n): v += np.sin(p @ (FR[i] * f) + PH[i, 0]) * np.sin(p @ (FR[(i + 7) % 24] * f * .73) + PH[i, 1])
    return v / n
def loft(p, prof, cy=0.0, mod=None):
    z = np.array([q[0] for q in prof]); A = np.interp(p[:, 2], z, [q[1] for q in prof]); B = np.interp(p[:, 2], z, [q[2] for q in prof])
    C = np.interp(p[:, 2], z, [q[3] if len(q) > 3 else cy for q in prof]); y = p[:, 1] - C
    k = np.sqrt((p[:, 0] / A) ** 2 + (y / B) ** 2)
    if mod is not None: k = k / (1 + mod(p, np.arctan2(p[:, 0], -y)))
    d = (k - 1) * np.minimum(A, B)
    return np.maximum(d, np.maximum(z[0] - p[:, 2], p[:, 2] - z[-1]))
def polyz(f, lo, hi, res, faces, keep=None):
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / res).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * res for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); V = np.empty(len(G), np.float32)
    for i in range(0, len(G), 400000): V[i:i + 400000] = f(G[i:i + 400000])
    v, t, _, _ = marching_cubes(V.reshape(n), 0.0, spacing=(res,) * 3); v = v + lo; t = t[:, ::-1]
    if len(t) > faces: v, t = fs.simplify(v.astype(np.float32), t.astype(np.int32), 1 - faces / len(t), agg=4)
    v = np.asarray(v, float); e = res * .8; g = np.stack([f(v + d) - f(v - d) for d in np.eye(3) * e], 1); nrm = g / (L(g, axis=1)[:, None] + 1e-9)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    fl = np.einsum('ij,ij->i', np.cross(b - a, c - a), nrm[t].mean(1)) < 0; t = t.copy(); t[fl] = t[fl][:, ::-1]
    ao = np.ones(len(v))
    for h, w in ((.012, .5), (.03, .45), (.07, .4)): ao -= w * np.clip(1 - f(v + nrm * h) / h, 0, 1) * .55
    return v, t, nrm, np.clip(ao, .25, 1)
def boxuv(v, t, n, s):
    fa = np.abs(n[t].mean(1)).argmax(1); key = t * 3 + fa[:, None]; u, inv = np.unique(key.reshape(-1), return_inverse=True)
    vi, ax = u // 3, u % 3; P = v[vi]
    uv = np.where((ax == 0)[:, None], P[:, [1, 2]], np.where((ax == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]])) * s
    return vi, inv.reshape(-1, 3), uv
class Out:
    def __init__(s, d): s.d = d; s.parts = {}; b = d['g_body']; s.kd = cKDTree(d['co'][b]); s.bw = d['W'][b]; s.names = list(d['bones'])
    def weights(s, v, rule=None, bone=None, only=None):
        if bone: w = np.zeros((len(v), len(s.names))); w[:, s.names.index(bone)] = 1; return w
        dd, ii = s.kd.query(v, k=8); q = 1 / (dd + 1e-3) ** 2; w = (s.bw[ii] * q[..., None]).sum(1) / q.sum(1)[:, None]
        if only: m = np.array([any(n.startswith(o) for o in only) for n in s.names]); w = w * m
        if rule: w = rule(v, w)
        w /= w.sum(1)[:, None] + 1e-9; return w
    def add(s, name, mat, mesh, col, uvs=2.0, rule=None, bone=None, only=None, smooth=0):
        v, t, n, ao = mesh; w = s.weights(v, rule, bone, only)
        if smooth:
            import scipy.sparse as sp
            i = t[:, [0,1,2,1,2,0]].reshape(-1); j = t[:, [1,2,0,0,1,2]].reshape(-1); A = sp.coo_matrix((np.ones(len(i)), (i, j)), (len(v),) * 2).tocsr(); A.data[:] = 1
            D = np.asarray(A.sum(1)).reshape(-1, 1) + 1e-9
            for _ in range(smooth): w = .5 * w + .5 * (A @ w) / D
        c = np.asarray(col(v, n) if callable(col) else np.tile(col, (len(v), 1)), float) * ao[:, None]
        vi, tt, uv = boxuv(v, t, n, uvs)
        s.parts[name] = dict(mat=mat, v=v[vi], t=tt, n=n[vi], uv=uv, c=np.clip(c[vi], 0, 1), w=w[vi])
    def flesh(s, name, mat, mask, inflate=0.0, morph=True, col=(1, 1, 1), uvs=None):
        d = s.d; co = d['co']; keep = np.zeros(len(co), bool); keep[d['g_body']] = True; keep &= mask
        T, U = [], []
        for f, fu in zip(d['faces'], d['fuv']):
            if all(keep[i] for i in f):
                for k in range(1, len(f) - 1): T.append((f[0], f[k], f[k + 1])); U.append((fu[0], fu[k], fu[k + 1]))
        T = np.array(T, int); U = np.array(U, float); n = np.zeros_like(co)
        # Normalen ueber den ganzen Koerper, damit Schnittkanten glatt bleiben
        for f in d['faces']:
            q = co[list(f)]; m = np.cross(q[1] - q[0], q[2] - q[0]); n[list(f)] += m
        n /= L(n, axis=1)[:, None] + 1e-12
        key = np.concatenate([T.reshape(-1, 1), np.round(U.reshape(-1, 2) * 8192)], 1); u, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        vi = u[:, 0].astype(int); uv = U.reshape(-1, 2)[ix]; v = co[vi] + n[vi] * inflate
        if uvs: uv = np.stack([v[:, 0] + v[:, 1], v[:, 2]], 1) * uvs
        p = dict(mat=mat, v=v, t=inv.reshape(-1, 3), n=n[vi], uv=uv, c=np.tile(np.array(col, float), (len(v), 1)), w=d['W'][vi] / (d['W'][vi].sum(1)[:, None] + 1e-9))
        if morph:
            for m in ('m_scream', 'm_grin', 'm_blink'): p[m] = d[m][vi]
        s.parts[name] = p
    def helper(s, name, mat, g, col, morph=True, scale=1.0):
        d = s.d; keep = np.zeros(len(d['co']), bool); keep[d[g]] = True
        T = [(f[0], f[k], f[k + 1]) for f in d['faces'] if all(keep[i] for i in f) for k in range(1, len(f) - 1)]
        T = np.array(T, int); u, inv = np.unique(T, return_inverse=True); v = d['co'][u]; t = inv.reshape(-1, 3); n = np.zeros_like(v)
        m = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
        for k in range(3): np.add.at(n, t[:, k], m)
        n /= L(n, axis=1)[:, None] + 1e-12; w = np.zeros((len(v), len(s.names))); w[:, s.names.index('head')] = 1
        p = dict(mat=mat, v=v, t=t, n=n, uv=np.zeros((len(v), 2)), c=np.tile(np.array(col, float), (len(v), 1)), w=w)
        if morph:
            for q in ('m_scream', 'm_grin', 'm_blink'): p[q] = d[q][u]
        s.parts[name] = p
    def eyes(s, iris, white):
        d = s.d
        for side in 'lr':
            P = d['co'][d[f'g_helper_{side}_eye']]; c = (P.min(0) + P.max(0)) / 2; r = (P.max(0) - P.min(0))[2] / 2 * 1.0
            V, N, T, C = [], [], [], []; nu, nv = 20, 14
            for i in range(nv + 1):
                a = np.pi * i / nv
                for j in range(nu):
                    b = 2 * np.pi * j / nu; q = np.array([np.sin(a) * np.cos(b), -np.cos(a), np.sin(a) * np.sin(b)]); V.append(c + q * r); N.append(q)
                    C.append((.01, .01, .01) if a < .22 else iris if a < .5 else (iris[0]*.4, iris[1]*.4, iris[2]*.4) if a < .56 else white)
            for i in range(nv):
                for j in range(nu):
                    A = i * nu + j; B = i * nu + (j + 1) % nu; T += [(A, A + nu, B), (B, A + nu, B + nu)]
            V, N, T = np.array(V), np.array(N), np.array(T); w = np.zeros((len(V), len(s.names))); w[:, s.names.index('head')] = 1
            m = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); fl = np.einsum('ij,ij->i', m, N[T].mean(1)) < 0; T[fl] = T[fl][:, ::-1]
            s.parts['eye_' + side] = dict(mat='eye', v=V, t=T, n=N, uv=np.zeros((len(V), 2)), c=np.array(C, float), w=w)
    def save(s, name):
        o = {}
        for k, p in s.parts.items():
            for a, b in p.items(): o[f'{k}|{a}'] = b
        np.savez_compressed(f'{W}/{name}_dressed.npz', bones=s.d['bones'], H=s.d['H'], T=s.d['T'], parent=s.d['parent'], **o)
        print(name, {k: (len(p['v']), len(p['t'])) for k, p in s.parts.items()}, 'tris', sum(len(p['t']) for p in s.parts.values()))
def loadc(n, height):
    z = np.load(f'{W}/{n}.npz', allow_pickle=True); d = {k: z[k] for k in z.files}; s = height / d['co'][d['g_body']][:, 2].max()
    for k in ('co', 'H', 'T', 'm_scream', 'm_grin', 'm_blink'): d[k] = d[k] * s
    d['j'] = {b: d['H'][i] for i, b in enumerate(d['bones'])}; d['jt'] = {b: d['T'][i] for i, b in enumerate(d['bones'])}
    dom = d['W'].argmax(1); nm = np.array(list(d['bones'])); d['dom'] = nm[dom]; return d
def headmask(d, zcut): return (np.isin(d['dom'], ['head', 'neck_01', 'spine_03', 'clavicle_l', 'clavicle_r'])) & (d['co'][:, 2] > zcut) & ((d['co'][:, 2] > zcut + .055) | (np.abs(d['co'][:, 0]) < .058))
def handmask(d): return np.array([n.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb', 'lowerarm')) for n in d['dom']])
def armframe(j, s): return j['upperarm_' + s], j['lowerarm_' + s], j['hand_' + s]
def skirt_rule(names, zhip, zhem, k=.75):
    tl, tr, pe, cl, cr = (names.index(n) for n in ('thigh_l', 'thigh_r', 'pelvis', 'calf_l', 'calf_r'))
    def r(v, w):
        w = w.copy(); a = ss(zhip + .04, zhip - .12, v[:, 2]); q = ss(zhip, zhem, v[:, 2]); side = ss(-.13, .13, v[:, 0]); legs = [names.index(n) for n in names if n[:5] in ('thigh', 'calf_', 'foot_', 'ball_')]
        n = np.zeros_like(w); n[:, pe] = 1 - k * q; n[:, tl] = k * q * side; n[:, tr] = k * q * (1 - side); return w * (1 - a)[:, None] + n * a[:, None]
    return r

# ---------------------------------------------------------------- MILIZ
def militia():
    d = loadc('militia', 1.93); o = Out(d); j = d['j']; N = o.names
    zn = j['neck_01'][2]; zs = j['upperarm_l'][2]; zp = j['pelvis'][2]; zk = j['calf_l'][2]; hem = zk - .10
    zw = zp + .16; xs = j['upperarm_l'][0]; cy = j['spine_03'][1]
    fold = lambda p, a: ss(zw, hem, p[:, 2]) * (.05 * np.sin(a * 9 + .6 * np.sin(p[:, 2] * 7)) + .022 * np.sin(a * 17 + 1.3)) + .008 * np.sin(p[:, 2] * 46 + a * 3) * ss(.10, 0, np.abs(p[:, 2] - zw))
    prof = [(hem, .335, .285, cy - .005), (zk + .1, .315, .262, cy), (zp - .05, .262, .205, cy), (zw, .212, .158, cy), (zw + .16, .236, .168, cy - .005), (zs - .10, .246, .160, cy), (zs + .02, .205, .128, cy + .01), (zn + .03, .10, .095, cy + .015)]
    def torso(p):
        t = loft(p, prof, mod=fold)
        for s in (1, -1): t = sm(t, cone(p, (s * .07, cy + .02, zn - .03), (s * (xs + .012), cy + .012, zs + .012), .082, .074), .05)
        fr = p[:, 1] < cy  # vorne: Knopfleiste, Revers
        edge = ss(.004, -.004, p[:, 0] + .085) * 0 + ss(-.092, -.084, p[:, 0]) * ss(zs + .02, zs - .08, p[:, 2]); t = t - np.where(fr, .007 * edge, 0)
        lap = ss(.012, 0, np.abs(p[:, 0]) - (.035 + .30 * np.clip(p[:, 2] - (zw + .20), 0, .3))) * ss(zw + .19, zw + .21, p[:, 2]) * ss(zn - .0, zn - .05, p[:, 2]); t = t - np.where(fr, .010 * lap, 0)
        vent = np.exp(-(p[:, 0] / .010) ** 2) * ss(zw - .1, zw - .2, p[:, 2]); return t + np.where(~fr, .018 * vent, 0)
    def sleeves(p, extra=0.0):
        r = np.full(len(p), 9.)
        for s in 'lr':
            a, b, c = armframe(j, s); w = c + (c - b) * .02
            ax = (c - b) / L(c - b); h = (p - b) @ ax; wr = .0035 * np.sin(h * 95) * np.exp(-(h / .07) ** 2)
            q = sm(cone(p, a, b, .083, .068), cone(p, b, w, .068, .060), .03) + wr; u = ((p - w) @ ax); q = np.maximum(q, u - .015)
            cuff = np.maximum(cone(p, b, w, .074, .069), np.maximum(u - .012, -u - .11)); r = np.minimum(r, np.minimum(q, cuff))
        return r - extra
    coat = lambda p: sm(torso(p), sleeves(p), .035) + .0014 * noise(p, 60)
    def collar(p):
        q = p - np.array([0, cy + .010, zn + .040]); q = q @ rot('x', -.30); rr = np.hypot(q[:, 0], q[:, 1]); front = ss(-.02, -.085, q[:, 1])
        hh = .046 - .010 * front; d1 = np.maximum(np.abs(rr - (.094 + .42 * np.clip(hh * .55 - q[:, 2], -.02, .1))) - .009, np.abs(q[:, 2]) - hh); gap = .010 - np.abs(p[:, 0]); return np.maximum(d1, np.where(p[:, 1] < cy, gap, -1)) - .003
    lo, hi = (-.62, -.42, hem - .03), (.62, .40, zn + .13)
    CL = np.array([.150, .162, .200]); full = lambda p: np.minimum(coat(p), collar(p))
    M = polyz(full, lo, hi, .0085, 15000)
    piping = lambda v, n: np.where((np.abs(v[:, 0] + .087) < .006)[:, None] & (v[:, 1] < cy)[:, None] & (v[:, 2] < zs - .05)[:, None] & (v[:, 2] > hem)[:, None], [.34, .035, .035], CL * (1 + .10 * noise(v, 25))[:, None])
    o.add('coat', 'cloth', M, piping, 3.0, skirt_rule(N, zp, hem), smooth=3)
    tor = lambda p: torso(p) + .0014 * noise(p, 60)
    belt = lambda p: np.maximum(tor(p) - .009, np.abs(p[:, 2] - zw + .015 * 0) - .026)
    nv = np.array([.62, 0, .78]); nv /= L(nv); pc = np.array([0, 0, (zs + zw) / 2 + .02])
    strap = lambda p: np.maximum.reduce([tor(p) - .0075, np.abs((p - pc) @ nv) - .015, zw - p[:, 2], -(p[:, 2] - zw), p[:, 2] - zs - .11])
    o.add('belt', 'leather', polyz(lambda p: np.minimum(belt(p), strap(p)), (-.3, -.3, zw - .06), (.3, .3, zn + .05), .006, 5200), (.055, .040, .030), 5, only=('spine', 'pelvis', 'clav'))
    fy = lambda x, z: next((y for y in np.arange(-.40, 0, .0015) if tor(np.array([[x, y, z]]))[0] < 0), -.2)
    bt = [(x, z) for z in np.linspace(zw + .24, zw - .30, 6) if abs(z - zw) > .03 for x in (-.055, .075)]
    BT = [np.array([x, fy(x, z) - .004, z]) for x, z in bt]; bk = np.array([0, fy(0, zw) - .012, zw])
    def metal(p):
        r = np.minimum.reduce([ell(p, c, (.0115, .006, .0115)) for c in BT]); b = np.maximum(box(p, bk, (.034, .005, .027), .004), -box(p, bk, (.022, .02, .016), .002)); st = box(p, bk + [0, 0, 0], (.004, .006, .024), .002); return np.minimum(r, np.minimum(b, st))
    o.add('metal', 'metal', polyz(metal, (-.12, -.36, zw - .36), (.12, -.05, zw + .30), .0035, 3600), (.62, .47, .18), 4, only=('spine', 'pelvis', 'thigh'))
    # Schulterstuecke
    def boards(p):
        r = np.full(len(p), 9.)
        for s in (1, -1):
            c = np.array([s * (xs * .66), cy + .016, zs + .094]); R = rot('y', s * .30); r = np.minimum(r, box(p, c, (.062, .026, .005), .004, R))
        return r
    def bcol(v, n):
        k = np.abs(v[:, 1] - cy - .016); return np.where((k > .021)[:, None], [.42, .04, .04], np.where((k < .004)[:, None], [.5, .06, .05], [.16, .17, .21]))
    o.add('boards', 'cloth', polyz(boards, (-.26, -.1, zs), (.26, .14, zs + .17), .004, 1500), bcol, 4, only=('clav', 'spine_03'))
    # Hose + Stiefel
    def boots(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            k, f, b = j['calf_' + s], j['foot_' + s], j['ball_' + s]; a = k + (f - k) * .22; toe = b + (b - f) * np.array([1, 1, 0]) * .55; fl = np.array([f[0], f[1] + .035, .038])
            shaft = np.maximum(sm(cone(p, a, k + (f - k) * .62, .073, .064), cone(p, k + (f - k) * .62, [f[0], f[1], .085], .064, .052), .02), (p - a) @ ((k - f) / L(k - f)) - .0) + .003 * np.sin(p[:, 2] * 70) * ss(.26, .1, p[:, 2])
            foot = sm(cone(p, fl, [b[0], b[1], .042], .045, .046), cone(p, [b[0], b[1], .04], [toe[0], toe[1], .036], .046, .036), .02); foot = np.maximum(foot, .012 - p[:, 2])
            sole = np.maximum(sm(cone(p, [fl[0], fl[1], .012], [b[0], b[1], .012], .046, .051), cone(p, [b[0], b[1], .012], [toe[0], toe[1], .012], .051, .040), .01), np.maximum(p[:, 2] - .017, -p[:, 2])); heel = np.maximum(cone(p, [fl[0], fl[1], 0], [fl[0], fl[1], .03], .043, .043), np.maximum(p[:, 2] - .03, -p[:, 2]))
            r = np.minimum(r, np.minimum(sm(shaft, foot, .035), np.minimum(sole, heel)))
        return r
    o.add('boots', 'leather', polyz(boots, (-.36, -.40, -.01), (.36, .20, zk + .02), .0065, 6500), (.030, .029, .030), 5, only=('calf', 'foot', 'ball'))
    def trou(p):
        r = np.full(len(p), 9.)
        for s in 'lr': t, k, f = j['thigh_' + s], j['calf_' + s], j['foot_' + s]; r = np.minimum(r, sm(cone(p, t, k, .10, .078), cone(p, k, k + (f - k) * .35, .080, .066), .04))
        return r
    o.add('trousers', 'cloth', polyz(trou, (-.4, -.25, zk - .2), (.4, .25, zp + .1), .012, 1800), (.085, .092, .125), 3, only=('thigh', 'calf', 'pelvis'))
    # Kopf + Haende
    top = d['co'][d['g_body']][:, 2].max(); hc = np.array([0, j['head'][1] + .012, top - .095])
    o.flesh('head', 'skin', headmask(d, zn - .075)); o.flesh('gloves', 'leather', handmask(d), .0036, False, (.030, .028, .029), 7.0)
    o.eyes((.55, .62, .66), (.80, .76, .70)); o.helper('teeth_u', 'teeth', 'g_helper_upper_teeth', (.50, .43, .30)); o.helper('teeth_l', 'teeth', 'g_helper_lower_teeth', (.46, .39, .27)); mc = d['co'][d['g_helper_tongue']]; mo = (mc.min(0) + mc.max(0)) / 2 + [0, .012, 0]; o.add('tongue', 'cloth', polyz(lambda p: ell(p, mo, (.024, .020, .026)), mo - .034, mo + .034, .004, 500), (.002, .001, .001), 2, bone='head')
    # Schirmmuetze (Furaschka)
    HV = d['co'][d['g_body']]; hv = HV[HV[:, 2] > top - .13]; ha = np.abs(hv[:, 0]).max() + .006; hb = (hv[:, 1].max() - hv[:, 1].min()) / 2 + .006; hy = (hv[:, 1].max() + hv[:, 1].min()) / 2
    C = np.array([0, hy, top - .050]); R = rot('x', .11)
    loc = lambda p: (p - C) @ R
    def band(q, z0, z1, g=0.0): k = np.sqrt((q[:, 0] / (ha + g)) ** 2 + (q[:, 1] / (hb + g)) ** 2); return np.maximum((k - 1) * ha, np.maximum(z0 - q[:, 2], q[:, 2] - z1))
    def crown(p):
        q = loc(p); up = np.clip((q[:, 2] - .020) / .045, 0, 1); fl = .036 * np.sin(up * np.pi / 2) ; a, b = ha + fl, hb + fl * 1.0; h = .078 + .030 * ss(.06, -.12, q[:, 1]); k = np.sqrt((q[:, 0] / a) ** 2 + (q[:, 1] / b) ** 2)
        side = (k - 1) * ha; topz = h - .018 * np.clip(k, 0, 1.2) ** 2; return sm(np.maximum(side, np.maximum(.024 - q[:, 2], q[:, 2] - topz)), np.full(len(p), 9.), .001) - .004 + .0012 * noise(p, 90)
    o.add('cap', 'cloth', polyz(crown, C - .20, C + .20, .0038, 6000), CL * 1.0, 4, bone='head')
    o.add('capband', 'cloth', polyz(lambda p: band(loc(p), -.022, .026, .006), C - .17, C + .17, .0030, 3600), lambda v, n: np.where((loc(v)[:, 2] < -.017)[:, None], [.10, .10, .12], [.40, .030, .035]), 6, bone='head')
    def visor(p):
        q = loc(p); y = q[:, 1] + hb - .018; k = np.sqrt((q[:, 0] / (ha - .006)) ** 2 + (np.minimum(y, 0) / .066) ** 2); zz = -.020 + .62 * y + 2.6 * (q[:, 0] ** 2) * -1.0
        return np.maximum(np.maximum((k - 1) * .06, y - .02), np.abs(q[:, 2] - zz) - .0032)
    o.add('visor', 'leather', polyz(visor, C + [-.12, -.24, -.12], C + [.12, 0, .03], .0024, 3400), (.012, .012, .014), 6, bone='head')
    ck = C + np.array([0, -hb - .006, .002]) @ R.T; ck2 = C + np.array([0, -hb - .024, .052]) @ R.T
    def cock(p):
        q = (p - ck) @ R; e = ell(q, (0, 0, 0), (.017, .005, .021)); a = np.arctan2(q[:, 0], q[:, 2]); rr = np.hypot(q[:, 0], q[:, 2]); st = np.maximum(rr - (.0095 + .0045 * np.cos(5 * a)), np.abs(q[:, 1] + .004) - .0035)
        cord = np.maximum(np.abs(band(loc(p), -.024, -.015, .010)), 0) - .0016; cord = np.where(loc(p)[:, 1] < -.02, cord, 9); return np.minimum(np.minimum(e, st), cord)
    o.add('cockade', 'metal', polyz(cock, C + [-.14, -.18, -.06], C + [.14, 0, .06], .0020, 4200), lambda v, n: np.where((np.hypot(((v - ck) @ R)[:, 0], ((v - ck) @ R)[:, 2]) < .0105)[:, None] & (((v - ck) @ R)[:, 1] < -.004)[:, None], [.55, .03, .03], [.66, .50, .20]), 4, bone='head')
    # Haaransatz unter der Muetze
    o.save('militia')

# ---------------------------------------------------------------- BUERGER
def citizen():
    d = loadc('citizen', 1.76); o = Out(d); j = d['j']; N = o.names
    zn = j['neck_01'][2]; zs = j['upperarm_l'][2]; zp = j['pelvis'][2]; zk = j['calf_l'][2]; hem = zp - .13; xs = j['upperarm_l'][0]; cy = j['spine_03'][1]; zw = zp + .13
    quilt = lambda p, a: -.034 * np.abs(np.sin(a * 11)) ** 6 * 1.0 * ss(hem, hem + .05, p[:, 2]) + .012 * np.sin(p[:, 2] * 30 + 2 * np.sin(a * 3)) * .5
    prof = [(hem, .238, .190, cy - .01), (hem + .03, .246, .198, cy - .01), (zp, .240, .192, cy - .012), (zw, .222, .176, cy - .012), (zw + .16, .240, .180, cy - .012), (zs - .09, .240, .165, cy), (zs + .02, .195, .128, cy + .01), (zn + .02, .095, .092, cy + .012)]
    def torso(p):
        t = loft(p, prof, mod=quilt)
        for s in (1, -1): t = sm(t, cone(p, (s * .07, cy + .02, zn - .035), (s * (xs + .005), cy + .01, zs + .002), .084, .080), .055)
        fr = p[:, 1] < cy; t = t - np.where(fr, .010 * ss(.034, .028, np.abs(p[:, 0] - .012)) * ss(zn, zn - .05, p[:, 2]), 0)
        for s in (1, -1): t = t - np.where(fr, .008 * ss(.075, .069, np.abs(p[:, 0] - s * .125)) * ss(.075, .069, np.abs(p[:, 2] - (zp + .015))), 0)
        return t
    def sleeves(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            a, b, c = armframe(j, s); ax1 = (b - a) / L(b - a); ax = (c - b) / L(c - b); e1 = np.cross(ax, [0, 1, 0]); e1 /= L(e1); e2 = np.cross(ax, e1); ang = np.arctan2((p - b) @ e1, (p - b) @ e2); q = sm(cone(p, a, b, .089, .076), cone(p, b, c, .077, .062), .03)
            h = (p - b) @ ax; q = q + .0075 * np.abs(np.sin(ang * 4)) ** 6 + .004 * np.sin(h * 80) * np.exp(-(h / .08) ** 2); u = (p - c) @ ax; r = np.minimum(r, np.minimum(np.maximum(q, u + .004), np.maximum(cone(p, b, c, .060, .054), np.maximum(u - .012, -u - .05))))
        return r
    def collar(p): q = p - np.array([0, cy + .010, zn + .010]); q = q @ rot('x', -.22); rr = np.hypot(q[:, 0], q[:, 1]); return np.maximum(np.abs(rr - .088) - .010, np.abs(q[:, 2]) - .034) - .003
    f = lambda p: np.minimum(sm(torso(p), sleeves(p), .04) + .0018 * noise(p, 55), collar(p))
    CL = np.array([.125, .122, .098]); o.add('coat', 'cloth', polyz(f, (-.62, -.42, hem - .03), (.62, .36, zn + .08), .0078, 16000), lambda v, n: CL * (1 + .16 * noise(v, 22))[:, None], 3.0, skirt_rule(N, zp, hem - .25, .5), smooth=3)
    fy = lambda x, z: next((y for y in np.arange(-.40, 0, .0015) if torso(np.array([[x, y, z]]))[0] < 0), -.2)
    B = [np.array([.012, fy(.012, z) - .004, z]) for z in np.linspace(zs - .06, hem + .08, 6)]
    o.add('buttons', 'leather', polyz(lambda p: np.minimum.reduce([ell(p, c, (.012, .006, .012)) for c in B]), (-.03, -.36, hem), (.05, -.08, zs + .02), .004, 900), (.06, .045, .035), 4, only=('spine', 'pelvis', 'thigh'))
    def scarf(p):
        q = (p - np.array([0, cy + .004, zn + .046])) @ rot('x', -.24); a = np.arctan2(q[:, 0], q[:, 1]); rr = np.hypot(q[:, 0], q[:, 1]) - .078; t1 = np.sqrt(rr ** 2 + ((q[:, 2] - .008 * np.sin(a * 2)) / 1.35) ** 2) - .026; k = np.array([.03, cy - .105, zn + .01])
        return sm(t1 + .0045 * np.sin(a * 26 + q[:, 2] * 60), ell(p, k, (.026, .018, .030)), .02) + .002 * noise(p, 80)
    o.add('scarf', 'cloth', polyz(scarf, (-.15, -.2, zn - .06), (.15, .15, zn + .13), .0055, 3600), lambda v, n: np.array([.26, .075, .06]) * (.85 + .3 * (np.sin(np.arctan2(v[:, 0], v[:, 1] - cy) * 26) > 0))[:, None], 5, bone='neck_01')
    def trou(p):
        r = np.maximum(ell(p, (0, cy, zp - .01), (.20, .165, .16)), p[:, 2] - zp - .1)
        for s in 'lr': t, k, g = j['thigh_' + s], j['calf_' + s], j['foot_' + s]; r = sm(r, sm(cone(p, t, k, .108, .086), cone(p, k, k + (g - k) * .45, .088, .080), .04) + .0035 * np.sin(p[:, 2] * 55) * np.exp(-((p[:, 2] - zk) / .09) ** 2), .03)
        return r
    o.add('trousers', 'cloth', polyz(trou, (-.4, -.27, zk - .25), (.4, .27, zp + .12), .009, 5200), lambda v, n: np.array([.115, .112, .118]) * (1 + .15 * noise(v, 18))[:, None], 3, only=('thigh', 'calf', 'pelvis'), smooth=2)
    def val(p):
        r = np.full(len(p), 9.)
        for s in 'lr':
            k, g, b = j['calf_' + s], j['foot_' + s], j['ball_' + s]; a = k + (g - k) * .18; toe = b + (b - g) * np.array([1, 1, 0]) * .45
            sh = np.maximum(sm(cone(p, a, k + (g - k) * .6, .088, .078), cone(p, k + (g - k) * .6, [g[0], g[1], .10], .078, .070), .03), (p - a) @ ((k - g) / L(k - g))); ft = np.maximum(sm(cone(p, [g[0], g[1] + .03, .055], [b[0], b[1], .055], .060, .062), cone(p, [b[0], b[1], .053], [toe[0], toe[1], .05], .062, .052), .02), -p[:, 2])
            r = np.minimum(r, sm(sh, ft, .05) + .0025 * noise(p, 40))
        return r
    o.add('valenki', 'cloth', polyz(val, (-.38, -.42, -.01), (.38, .22, zk + .02), .0075, 6000), lambda v, n: np.where((v[:, 2] < .028)[:, None], [.05, .045, .045], np.array([.20, .185, .17]) * (1 + .2 * noise(v, 14))[:, None]), 4, only=('calf', 'foot', 'ball'))
    o.flesh('head', 'skin', headmask(d, zn - .07)); o.flesh('gloves', 'cloth', handmask(d), .0032, False, (.105, .085, .07), 7.0)
    o.eyes((.20, .27, .30), (.84, .81, .77)); o.helper('teeth_u', 'teeth', 'g_helper_upper_teeth', (.6, .55, .45)); o.helper('teeth_l', 'teeth', 'g_helper_lower_teeth', (.55, .5, .4))
    top = d['co'][d['g_body']][:, 2].max(); HV = d['co'][d['g_body']]; hv = HV[HV[:, 2] > top - .13]; ha = np.abs(hv[:, 0]).max(); hb = (hv[:, 1].max() - hv[:, 1].min()) / 2; hy = (hv[:, 1].max() + hv[:, 1].min()) / 2; C = np.array([0, hy, top - .056])
    fur = lambda p: .0050 * noise(p, 130) + .0032 * noise(p, 260, 14)
    def ush(p):
        q = (p - C) @ rot('x', .10); dome = np.maximum(ell(q, (0, .004, -.005), (ha + .012, hb + .012, .084)), -q[:, 2] - .035); k = np.sqrt((q[:, 0] / (ha + .012)) ** 2 + (q[:, 1] / (hb + .012)) ** 2)
        front = np.maximum(np.maximum(np.abs(k - 1) * ha - .010, np.abs(q[:, 2] - .014) - .034), q[:, 1] + .035); sides = np.maximum(np.maximum(np.abs(k - 1.02) * ha - .011, np.abs(q[:, 2] - .014) - .044), np.abs(q[:, 0]) * -1 + .055); back = np.maximum(np.maximum(np.abs(k - 1) * ha - .010, np.abs(q[:, 2] - .002) - .042), -q[:, 1] + .03)
        w = np.minimum.reduce([front, sides, back]) - .007; return np.minimum(dome, w + fur(p))
    def ucol(v, n):
        q = (v - C) @ rot('x', .10); k = np.sqrt((q[:, 0] / (ha + .012)) ** 2 + (q[:, 1] / (hb + .012)) ** 2); return np.where((k > 1.0)[:, None] & (q[:, 2] < .066)[:, None], np.array([.155, .118, .088]) * (1 + .5 * noise(v, 150))[:, None], [.11, .105, .095])
    o.add('hat', 'cloth', polyz(ush, C - .19, C + .19, .0044, 9000), ucol, 5, bone='head')
    o.save('citizen')
if __name__ == '__main__': {'militia': militia, 'citizen': citizen}[sys.argv[2]]()
