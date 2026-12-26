"""Schritt 1 (Blender 4.2 LTS headless + MPFB 2, CC0-Basismesh):
erzeugt die nackten Grundkoerper fuer Buerger und Miliz und schreibt Geometrie,
Gewichte, Gelenke und Gesichts-Morphs als .npz fuer Schritt 2.
Aufruf: blender -b --python 01_extract_humans.py -- <ausgabeordner>"""
import bpy, sys, os, numpy as np
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
out = sys.argv[sys.argv.index('--') + 1]
os.makedirs(out, exist_ok=True)
TD = LocationService.get_mpfb_data('targets')

def macro(**k):
    d = TargetService.get_default_macro_info_dict()
    d['race'] = {'asian': 0.08, 'caucasian': 0.92, 'african': 0.0}
    d.update(k); return d

CHARS = {
  'militia': dict(macro=macro(gender=1.0, age=0.72, muscle=0.5, weight=0.36, height=0.74, proportions=0.55),
    t={'cheek/l-cheek-volume-decr':.95,'cheek/r-cheek-volume-decr':.95,'cheek/l-cheek-bones-incr':.8,'cheek/r-cheek-bones-incr':.8,
       'cheek/l-cheek-inner-decr':.8,'cheek/r-cheek-inner-decr':.8,
       'eyes/l-eye-bag-incr':.8,'eyes/r-eye-bag-incr':.8,'eyes/l-eye-push1-in':.55,'eyes/r-eye-push1-in':.55,'eyes/l-eye-push2-in':.5,'eyes/r-eye-push2-in':.5,
       'eyes/l-eye-scale-incr':.25,'eyes/r-eye-scale-incr':.25,'head/head-scale-vert-incr':.35,'head/head-fat-decr':.8,
       'chin/chin-width-incr':.3,'chin/chin-prominent-incr':.45,
       'expression/units/caucasian/eyebrows-left-down':.45,'expression/units/caucasian/eyebrows-right-down':.45,
       'expression/units/caucasian/mouth-compression':.35}),
  'citizen': dict(macro=macro(gender=1.0, age=0.58, muscle=0.5, weight=0.52, height=0.52, proportions=0.5),
    t={'cheek/l-cheek-bones-incr':.3,'cheek/r-cheek-bones-incr':.3,'eyes/l-eye-bag-incr':.4,'eyes/r-eye-bag-incr':.4}),
  'female': dict(macro=macro(gender=0.0, age=0.5, muscle=0.5, weight=0.5, height=0.5, proportions=0.6), t={}),
}
MORPHS = {
  'scream': {'expression/units/caucasian/mouth-open':1.35,'expression/units/caucasian/eye-left-opened-up':1.0,'expression/units/caucasian/eye-right-opened-up':1.0,
             'expression/units/caucasian/mouth-retraction':.6,'expression/units/caucasian/eyebrows-left-inner-up':.35,'expression/units/caucasian/nose-compression':.5},
  'grin': {'expression/units/caucasian/mouth-corner-puller':1.0,'expression/units/caucasian/mouth-retraction':.8,'expression/units/caucasian/mouth-parling':.6},
  'blink': {'expression/units/caucasian/eye-left-closure':1.0,'expression/units/caucasian/eye-right-closure':1.0},
}
def path(t):
    for e in ('.target.gz', '.target'):
        p = os.path.join(TD, t + e)
        if os.path.exists(p): return p
    print('MISSING TARGET', t); return None
def evalco(o):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    kb = o.data.shape_keys.key_blocks
    base = np.array([v.co for v in kb[0].data]); co = base.copy()
    for k in kb[1:]:
        if abs(k.value) > 1e-6: co += k.value * (np.array([v.co for v in k.data]) - base)
    return co
def load(o, t, v):
    p = path(t)
    if not p: return
    TargetService.load_target(o, p, weight=v, name='x_' + t.replace('/', '_'))
only = sys.argv[sys.argv.index('--') + 2:]
for name, c in CHARS.items():
    if only and name not in only: continue
    bpy.ops.wm.read_homefile(use_empty=True)
    b = HumanService.create_human(macro_detail_dict=c['macro'])
    for t, v in c['t'].items(): load(b, t, v)
    rig = HumanService.add_builtin_rig(b, 'game_engine')
    co = evalco(b); me = b.data
    zmin = co[[v.index for v in me.vertices if any(b.vertex_groups[g.group].name == 'body' for g in v.groups)]][:, 2].min()
    names = [x.name for x in rig.data.bones]; bi = {n: i for i, n in enumerate(names)}
    W = np.zeros((len(co), len(names)), np.float32); grp = {}
    for v in me.vertices:
        for g in v.groups:
            n = b.vertex_groups[g.group].name
            if n in bi: W[v.index, bi[n]] = g.weight
            elif n == 'body' or n.startswith('helper'): grp.setdefault(n, []).append(v.index)
    morphs = {}
    for mn, ts in MORPHS.items():
        ks = []
        for t, v in ts.items():
            before = len(me.shape_keys.key_blocks); load(b, t, v)
            ks += list(range(before, len(me.shape_keys.key_blocks)))
        morphs['m_' + mn] = evalco(b) - co
        for k in ks: me.shape_keys.key_blocks[k].value = 0
    uv = me.uv_layers.active.data
    faces, fuv = [], []
    for p in me.polygons:
        faces.append(list(p.vertices)); fuv.append([tuple(uv[l].uv) for l in p.loop_indices])
    H = np.array([rig.data.bones[n].head_local for n in names]); T = np.array([rig.data.bones[n].tail_local for n in names])
    par = np.array([bi[rig.data.bones[n].parent.name] if rig.data.bones[n].parent else -1 for n in names])
    co[:, 2] -= zmin; H[:, 2] -= zmin; T[:, 2] -= zmin
    np.savez_compressed(f'{out}/{name}.npz', co=co, W=W, faces=np.array(faces, dtype=object), fuv=np.array(fuv, dtype=object), bones=np.array(names), H=H, T=T, parent=par,
        **morphs, **{'g_' + k.replace('-', '_'): np.array(v) for k, v in grp.items()})
    print('EXPORT', name, co.shape, 'height', co[grp['body']][:, 2].max())
